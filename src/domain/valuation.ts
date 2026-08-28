import { classifyPet } from "./classifier";
import { scorePet } from "./scoring";
import type { EvaluatedPet, PetCategory, PetListing, ValuationResult } from "../types";

const BASELINES: Record<PetCategory, number> = {
  xumi: 620,
  "task-magic": 360,
  "resistant-magic": 520,
  "blood-attack": 420,
  "all-out": 360,
  "resistant-attack": 560,
  "speed-blood": 450,
  tank: 380,
  diting: 2200,
  shane: 900,
  lipi: 1250,
  barrier: 720,
  general: 300,
};

const roundTen = (value: number) => Math.max(10, Math.round(value / 10) * 10);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function featureDistance(target: EvaluatedPet, peer: EvaluatedPet): number {
  const a = target.listing;
  const b = peer.listing;
  const categoryPenalty = target.classification.primary === peer.classification.primary ? 0 : 0.65;
  const level = Math.min(1, Math.abs(a.level - b.level) / 40);
  const score = Math.min(1, Math.abs(target.score.total - peer.score.total) / 35);
  const relevantStat = ["xumi", "task-magic", "resistant-magic", "diting"].includes(target.classification.primary)
    ? "magicDamage"
    : ["speed-blood"].includes(target.classification.primary)
      ? "speed"
      : ["tank"].includes(target.classification.primary)
        ? "hp"
        : "attack";
  const output = Math.min(1, Math.abs(a.stats[relevantStat] - b.stats[relevantStat]) / 500);
  const speed = Math.min(1, Math.abs(a.stats.speed - b.stats.speed) / 220);
  const model = a.model === b.model ? 0 : 0.08;
  return categoryPenalty + level * 0.15 + score * 0.35 + output * 0.25 + speed * 0.12 + model;
}

function weightedMedian(values: Array<{ value: number; weight: number }>): number {
  const sorted = [...values].sort((a, b) => a.value - b.value);
  const total = sorted.reduce((sum, item) => sum + item.weight, 0);
  let cursor = 0;
  for (const item of sorted) {
    cursor += item.weight;
    if (cursor >= total / 2) return item.value;
  }
  return sorted.at(-1)?.value ?? 0;
}

export function valuatePet(target: EvaluatedPet, population: EvaluatedPet[]): ValuationResult {
  const peers = population
    .filter((candidate) => candidate.listing.id !== target.listing.id)
    .map((candidate) => ({ candidate, distance: featureDistance(target, candidate) }))
    .filter(({ candidate, distance }) =>
      candidate.classification.primary === target.classification.primary && distance < 0.82,
    )
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 6);

  let estimate: number;
  if (peers.length > 0) {
    estimate = weightedMedian(
      peers.map(({ candidate, distance }) => ({
        value:
          candidate.listing.price *
          ((target.score.total + 35) / (candidate.score.total + 35)) *
          clamp((target.listing.level + 40) / (candidate.listing.level + 40), 0.86, 1.16),
        weight: 1 / Math.max(0.08, distance),
      })),
    );
  } else {
    estimate = BASELINES[target.classification.primary] * (0.52 + target.score.total / 100);
  }

  estimate = roundTen(estimate);
  const confidence: ValuationResult["confidence"] = peers.length >= 4 ? "高" : peers.length >= 2 ? "中" : "低";
  const range = confidence === "高" ? 0.1 : confidence === "中" ? 0.16 : 0.24;
  const valueIndex = Math.round((estimate / Math.max(1, target.listing.price)) * 100);
  const undervaluedPercent = Math.round(((estimate - target.listing.price) / Math.max(1, estimate)) * 100);
  return {
    estimate,
    low: roundTen(estimate * (1 - range)),
    high: roundTen(estimate * (1 + range)),
    comparableCount: peers.length,
    confidence,
    valueIndex,
    undervaluedPercent,
  };
}

export function evaluateListings(listings: PetListing[]): EvaluatedPet[] {
  const scored = listings.map((listing) => {
    const classification = classifyPet(listing);
    return {
      listing,
      classification,
      score: scorePet(listing, classification),
      valuation: {} as ValuationResult,
    };
  });
  return scored.map((target) => ({ ...target, valuation: valuatePet(target, scored) }));
}
