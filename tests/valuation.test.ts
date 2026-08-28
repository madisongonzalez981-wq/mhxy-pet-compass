import { describe, expect, it } from "vitest";
import { evaluateListings } from "../src/domain/valuation";
import { samplePets } from "../src/data/sample-pets";

describe("evaluateListings", () => {
  const evaluated = evaluateListings(samplePets);

  it("uses comparable listings and returns a price range", () => {
    const target = evaluated.find((item) => item.listing.id === "xumi-01")!;
    expect(target.valuation.comparableCount).toBeGreaterThan(0);
    expect(target.valuation.low).toBeLessThan(target.valuation.estimate);
    expect(target.valuation.high).toBeGreaterThan(target.valuation.estimate);
  });

  it("computes value index as estimate divided by asking price", () => {
    const target = evaluated[0];
    expect(target.valuation.valueIndex).toBe(
      Math.round((target.valuation.estimate / target.listing.price) * 100),
    );
  });

  it("does not use a listing as its own comparable", () => {
    const single = evaluateListings([samplePets[0]])[0];
    expect(single.valuation.comparableCount).toBe(0);
    expect(single.valuation.confidence).toBe("低");
  });
});
