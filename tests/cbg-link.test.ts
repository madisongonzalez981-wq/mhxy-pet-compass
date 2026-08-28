import { describe, expect, it } from "vitest";
import { CbgLinkError, parseCbgEquipUrl, parseCbgPayload } from "../src/utils/cbg-link";

const link = parseCbgEquipUrl("https://xyq-m.cbg.163.com/cgi/mweb/equip/982/202608271700113-982-UOXBPKAJITAJ?from_shareid=demo");

describe("藏宝阁链接导入", () => {
  it("extracts the server and order number from an official share URL", () => {
    expect(link.serverId).toBe("982");
    expect(link.orderSn).toBe("202608271700113-982-UOXBPKAJITAJ");
    expect(link.canonicalUrl).not.toContain("from_shareid");
  });

  it("rejects lookalike or non-official hosts", () => {
    expect(() => parseCbgEquipUrl("https://example.com/cgi/mweb/equip/982/demo")).toThrow("只支持");
  });

  it("maps a public detail payload into the complete scoring model", () => {
    const pet = parseCbgPayload({
      status: 1,
      equip: {
        equip_name: "青瓷·链接须弥",
        summon_model: "画魂",
        price: 59900,
        equip_detail: JSON.stringify({
          summon_level: 119,
          growth: 1.271,
          attack_aptitude: 1120,
          defense_aptitude: 1330,
          health_aptitude: 4200,
          mana_aptitude: 2690,
          speed_aptitude: 1390,
          dodge_aptitude: 1280,
          hp: 1860,
          attack_value: 980,
          magic_damage: 1368,
          speed_value: 352,
          skill_list: ["高级魔之心", "高级法术暴击", "泰山压顶"],
          special_skill_list: ["须弥真言"],
          advancement_level: 110,
          trait_name: "瞬法",
        }),
      },
    }, link);
    expect(pet.name).toBe("青瓷·链接须弥");
    expect(pet.level).toBe(119);
    expect(pet.price).toBe(599);
    expect(pet.specialSkills).toContain("须弥真言");
    expect(pet.stats.magicDamage).toBe(1368);
    expect(pet.aptitudes.mana).toBe(2690);
  });

  it("reports expired listings without fabricating an estimate", () => {
    try {
      parseCbgPayload({ status: 0, status_code: "ERR", msg: "该商品信息已过期" }, link);
      throw new Error("expected parser to fail");
    } catch (reason) {
      expect(reason).toBeInstanceOf(CbgLinkError);
      expect((reason as CbgLinkError).code).toBe("EXPIRED");
    }
  });
});
