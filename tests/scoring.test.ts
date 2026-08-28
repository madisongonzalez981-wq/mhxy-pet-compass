import { describe, expect, it } from "vitest";
import { classifyPet } from "../src/domain/classifier";
import { scorePet } from "../src/domain/scoring";
import { samplePets } from "../src/data/sample-pets";

describe("scorePet", () => {
  it("scores every listing on a 0-100 scale", () => {
    for (const pet of samplePets) {
      const score = scorePet(pet, classifyPet(pet));
      expect(score.total).toBeGreaterThanOrEqual(0);
      expect(score.total).toBeLessThanOrEqual(100);
      expect(score.breakdown.reduce((sum, row) => sum + row.maxPoints, 0)).toBe(100);
    }
  });

  it("rewards a finished xumi over an entry-level one", () => {
    const finished = samplePets.find((item) => item.id === "xumi-05")!;
    const entry = samplePets.find((item) => item.id === "xumi-04")!;
    expect(scorePet(finished, classifyPet(finished)).total).toBeGreaterThan(
      scorePet(entry, classifyPet(entry)).total,
    );
  });

  it.each([
    ["magic-01", "法系技能组"],
    ["resmagic-01", "防御资质"],
    ["speed-01", "速度资质"],
    ["tank-01", "体力资质"],
    ["diting-01", "观照万象"],
  ])("uses a dedicated scorecard for %s", (id, expectedRow) => {
    const pet = samplePets.find((item) => item.id === id)!;
    const score = scorePet(pet, classifyPet(pet));
    expect(score.breakdown.map((row) => row.label)).toContain(expectedRow);
  });
});
