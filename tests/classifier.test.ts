import { describe, expect, it } from "vitest";
import { classifyPet } from "../src/domain/classifier";
import { samplePets } from "../src/data/sample-pets";

describe("classifyPet", () => {
  it.each([
    ["xumi-01", "xumi"],
    ["blood-01", "blood-attack"],
    ["allout-01", "all-out"],
    ["resist-01", "resistant-attack"],
    ["shane-01", "shane"],
    ["lipi-01", "lipi"],
    ["barrier-01", "barrier"],
  ] as const)("recognizes %s as %s", (id, expected) => {
    const pet = samplePets.find((item) => item.id === id)!;
    expect(classifyPet(pet).primary).toBe(expected);
  });

  it("keeps secondary attack-role tags on special pets", () => {
    const pet = samplePets.find((item) => item.id === "barrier-01")!;
    expect(classifyPet(pet).tags).toContain("resistant-attack");
  });
});
