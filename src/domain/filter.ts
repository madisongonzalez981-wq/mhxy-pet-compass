import { hasSkill } from "./classifier";
import type { EvaluatedPet, FilterState, SortKey } from "../types";

export const DEFAULT_FILTERS: FilterState = {
  query: "",
  categories: [],
  minPrice: 0,
  maxPrice: 3000,
  minLevel: 0,
  maxLevel: 180,
  requireXumi: false,
  minSpeed: 0,
  minMagicDamage: 0,
  requiredSkills: [],
  minUndervalued: -100,
  minScore: 0,
  bargainMode: false,
};

export function filterPets(items: EvaluatedPet[], filters: FilterState): EvaluatedPet[] {
  const query = filters.query.trim().toLowerCase();
  const effectiveMinScore = filters.bargainMode ? Math.max(filters.minScore, 75) : filters.minScore;
  const effectiveUndervalued = filters.bargainMode
    ? Math.max(filters.minUndervalued, 12)
    : filters.minUndervalued;

  return items.filter((item) => {
    const pet = item.listing;
    const searchable = [pet.name, pet.model, ...pet.skills, ...pet.specialSkills].join(" ").toLowerCase();
    return (
      (!query || searchable.includes(query)) &&
      (filters.categories.length === 0 || filters.categories.includes(item.classification.primary)) &&
      pet.price >= filters.minPrice &&
      pet.price <= filters.maxPrice &&
      pet.level >= filters.minLevel &&
      pet.level <= filters.maxLevel &&
      (!filters.requireXumi || item.classification.tags.includes("xumi")) &&
      pet.stats.speed >= filters.minSpeed &&
      pet.stats.magicDamage >= filters.minMagicDamage &&
      filters.requiredSkills.every((skill) => hasSkill(pet, [skill])) &&
      item.valuation.undervaluedPercent >= effectiveUndervalued &&
      item.score.total >= effectiveMinScore
    );
  });
}

export function sortPets(items: EvaluatedPet[], sort: SortKey): EvaluatedPet[] {
  return [...items].sort((a, b) => {
    switch (sort) {
      case "score":
        return b.score.total - a.score.total;
      case "price-low":
        return a.listing.price - b.listing.price;
      case "price-high":
        return b.listing.price - a.listing.price;
      case "speed":
        return b.listing.stats.speed - a.listing.stats.speed;
      case "magicDamage":
        return b.listing.stats.magicDamage - a.listing.stats.magicDamage;
      default:
        return b.valuation.valueIndex - a.valuation.valueIndex || b.score.total - a.score.total;
    }
  });
}
