import { describe, expect, it } from "vitest";
import { IMPORT_TEMPLATE, parseListings } from "../src/utils/import";

describe("parseListings", () => {
  it("parses Chinese key-value text", () => {
    const [pet] = parseListings(IMPORT_TEMPLATE);
    expect(pet.model).toBe("画魂");
    expect(pet.specialSkills).toContain("须弥真言");
    expect(pet.stats.magicDamage).toBe(1360);
    expect(pet.price).toBe(599);
  });

  it("parses JSON with nested stats", () => {
    const [pet] = parseListings(JSON.stringify({
      name: "测试",
      model: "画魂",
      level: 119,
      price: 500,
      stats: { hp: 1800, attack: 900, magicDamage: 1300, speed: 320 },
      aptitudes: { attack: 1000, defense: 1200, health: 4000, mana: 2500, speed: 1300, dodge: 1200 },
    }));
    expect(pet.stats.speed).toBe(320);
    expect(pet.aptitudes.mana).toBe(2500);
  });

  it("parses CSV headers and skill lists", () => {
    const [pet] = parseListings("名称,造型,等级,技能,特殊技能,法伤,速度,售价\n测试须弥,画魂,119,高级魔之心|泰山压顶,须弥真言,1350,330,599");
    expect(pet.skills).toHaveLength(2);
    expect(pet.specialSkills).toEqual(["须弥真言"]);
  });
});
