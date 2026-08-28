import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, filterPets, sortPets } from "../src/domain/filter";
import { evaluateListings } from "../src/domain/valuation";
import { samplePets } from "../src/data/sample-pets";

describe("filters and sorting", () => {
  const evaluated = evaluateListings(samplePets);

  it("supports the 109 xumi workflow", () => {
    const result = filterPets(evaluated, {
      ...DEFAULT_FILTERS,
      maxLevel: 119,
      maxPrice: 700,
      requireXumi: true,
      minSpeed: 300,
      minMagicDamage: 1250,
      requiredSkills: ["魔之心"],
    });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((item) => item.classification.primary === "xumi")).toBe(true);
  });

  it("enforces bargain-mode defaults", () => {
    const result = filterPets(evaluated, { ...DEFAULT_FILTERS, bargainMode: true });
    expect(result.every((item) => item.score.total >= 75)).toBe(true);
    expect(result.every((item) => item.valuation.undervaluedPercent >= 12)).toBe(true);
  });

  it("sorts value index descending", () => {
    const result = sortPets(evaluated, "value");
    expect(result[0].valuation.valueIndex).toBeGreaterThanOrEqual(result.at(-1)!.valuation.valueIndex);
  });
});
