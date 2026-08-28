import { describe, expect, it } from "vitest";
import { classifyPet } from "../src/domain/classifier";
import { samplePets } from "../src/data/sample-pets";

describe("classifyPet", () => {
  it.each([
    ["xumi-01", "xumi"],
    ["magic-01", "task-magic"],
    ["resmagic-01", "resistant-magic"],
    ["blood-01", "blood-attack"],
    ["allout-01", "all-out"],
    ["resist-01", "resistant-attack"],
    ["shane-01", "shane"],
    ["lipi-01", "lipi"],
    ["barrier-01", "barrier"],
    ["speed-01", "speed-blood"],
    ["tank-01", "tank"],
    ["diting-01", "diting"],
  ] as const)("recognizes %s as %s", (id, expected) => {
    const pet = samplePets.find((item) => item.id === id)!;
    expect(classifyPet(pet).primary).toBe(expected);
  });

  it("keeps secondary attack-role tags on special pets", () => {
    const pet = samplePets.find((item) => item.id === "barrier-01")!;
    expect(classifyPet(pet).tags).toContain("resistant-attack");
  });

  it("prioritizes guanzhao over xumi on diting", () => {
    const pet = samplePets.find((item) => item.id === "diting-01")!;
    const result = classifyPet(pet);
    expect(result.primary).toBe("diting");
    expect(result.tags).toContain("xumi");
  });
});
