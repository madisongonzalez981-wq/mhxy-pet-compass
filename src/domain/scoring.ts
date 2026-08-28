import { allSkills, hasSkill } from "./classifier";
import type {
  ClassificationResult,
  PetListing,
  ScoreBreakdown,
  ScoreResult,
} from "../types";

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const scaled = (value: number, low: number, high: number, max: number) =>
  Math.round(clamp((value - low) / (high - low)) * max);

function skillPoints(pet: PetListing, groups: string[][], max: number): number {
  const hit = groups.filter((group) => hasSkill(pet, group)).length;
  return Math.round((hit / groups.length) * max);
}

function item(label: string, points: number, maxPoints: number, note: string): ScoreBreakdown {
  return { label, points: Math.min(maxPoints, Math.max(0, Math.round(points))), maxPoints, note };
}

function extras(pet: PetListing, max: number): number {
  const core = Math.min(1, pet.innerCores.length / 4);
  const equipment = Math.min(1, pet.equipment.length / 3);
  const advancement = pet.advancement.enabled ? Math.min(1, pet.advancement.level / 110) : 0;
  return Math.round(((core + equipment + advancement) / 3) * max);
}

function scoreXumi(pet: PetListing): ScoreBreakdown[] {
  const hasLargeSpell = hasSkill(pet, ["泰山压顶", "地狱烈火", "水漫金山", "奔雷咒", "大法"]);
  return [
    item("核心特殊技能", hasSkill(pet, ["须弥真言"]) ? 22 : 0, 22, "须弥真言是流派前提"),
    item("高级魔之心", hasSkill(pet, ["高级魔之心"]) ? 13 : hasSkill(pet, ["魔之心"]) ? 7 : 0, 13, "高魔心直接放大法伤"),
    item("群体法术", hasLargeSpell ? 10 : 0, 10, "任务清场需要大法"),
    item("法术暴击", hasSkill(pet, ["高级法术暴击"]) ? 8 : hasSkill(pet, ["法术暴击"]) ? 5 : 0, 8, "高级法暴优先"),
    item("敏捷技能", hasSkill(pet, ["高级敏捷"]) ? 5 : hasSkill(pet, ["敏捷"]) ? 3 : 0, 5, "影响出手顺序"),
    item("法伤面板", scaled(pet.stats.magicDamage, 1050, 1450, 18), 18, `${pet.stats.magicDamage} 法伤`),
    item("速度面板", scaled(pet.stats.speed, 230, 390, 12), 12, `${pet.stats.speed} 速度`),
    item("生存能力", scaled(pet.stats.hp, 1300, 2200, 5), 5, `${pet.stats.hp} 气血`),
    item("成长与法资", Math.round((scaled(pet.growth, 1.16, 1.28, 2) + scaled(pet.aptitudes.mana, 1900, 2800, 2))), 4, `${pet.growth.toFixed(3)} 成长 / ${pet.aptitudes.mana} 法资`),
    item("内丹与装备", extras(pet, 3), 3, "按内丹、进阶与三件宠装计分"),
  ];
}

function scoreMagic(pet: PetListing, classification: ClassificationResult): ScoreBreakdown[] {
  const isResistant = classification.primary === "resistant-magic";
  const largeSpell = ["泰山压顶", "地狱烈火", "水漫金山", "奔雷咒", "大法"];
  if (isResistant) {
    return [
      item("法伤面板", scaled(pet.stats.magicDamage, 950, 1400, 20), 20, `${pet.stats.magicDamage} 法伤`),
      item("气血面板", scaled(pet.stats.hp, 2200, 3900, 20), 20, `${pet.stats.hp} 气血`),
      item("防御资质", scaled(pet.aptitudes.defense, 1200, 1600, 15), 15, `${pet.aptitudes.defense} 防资`),
      item("法系技能组", skillPoints(pet, [["魔之心"], ["法术暴击"], ["法术波动"], largeSpell], 20), 20, "魔心、法暴、法波与群法"),
      item("生存技能", skillPoints(pet, [["神佑复生"], ["防御", "招架"], ["法术防御", "幸运"]], 10), 10, "站场与抗性技能"),
      item("成长与法资", scaled(pet.growth, 1.16, 1.3, 4) + scaled(pet.aptitudes.mana, 1900, 2900, 4), 8, "底子质量"),
      item("内丹与装备", extras(pet, 7), 7, "成品度"),
    ];
  }
  return [
    item("法系技能组", skillPoints(pet, [["魔之心"], ["法术暴击"], ["法术波动"], ["法术连击"], largeSpell], 24), 24, "任务法宠核心技能"),
    item("法伤面板", scaled(pet.stats.magicDamage, 900, 1400, 25), 25, `${pet.stats.magicDamage} 法伤`),
    item("速度面板", scaled(pet.stats.speed, 180, 380, 15), 15, `${pet.stats.speed} 速度`),
    item("气血面板", scaled(pet.stats.hp, 1400, 2800, 10), 10, `${pet.stats.hp} 气血`),
    item("成长与法资", scaled(pet.growth, 1.16, 1.3, 5) + scaled(pet.aptitudes.mana, 1900, 2900, 5), 10, "底子质量"),
    item("生存技能", skillPoints(pet, [["神佑复生"], ["反震"], ["感知", "驱鬼"]], 8), 8, "任务容错与功能性"),
    item("内丹与装备", extras(pet, 8), 8, "成品度"),
  ];
}

function scoreBloodUtility(pet: PetListing, classification: ClassificationResult): ScoreBreakdown[] {
  if (classification.primary === "speed-blood") {
    return [
      item("速度面板", scaled(pet.stats.speed, 420, 1000, 30), 30, `${pet.stats.speed} 速度`),
      item("气血面板", scaled(pet.stats.hp, 3000, 6500, 25), 25, `${pet.stats.hp} 气血`),
      item("速度资质", scaled(pet.aptitudes.speed, 1100, 1600, 10), 10, `${pet.aptitudes.speed} 速资`),
      item("防御资质", scaled(pet.aptitudes.defense, 1100, 1600, 8), 8, `${pet.aptitudes.defense} 防资`),
      item("生存技能组", skillPoints(pet, [["神佑复生"], ["敏捷"], ["防御", "招架"], ["反震"], ["隐身"]], 17), 17, "高敏、生存与功能技能"),
      item("成长", scaled(pet.growth, 1.15, 1.3, 5), 5, pet.growth.toFixed(3)),
      item("内丹与装备", extras(pet, 5), 5, "成品度"),
    ];
  }
  return [
    item("气血面板", scaled(pet.stats.hp, 3600, 7500, 30), 30, `${pet.stats.hp} 气血`),
    item("体力资质", scaled(pet.aptitudes.health, 3500, 6000, 15), 15, `${pet.aptitudes.health} 体资`),
    item("防御资质", scaled(pet.aptitudes.defense, 1100, 1650, 15), 15, `${pet.aptitudes.defense} 防资`),
    item("生存技能组", skillPoints(pet, [["神佑复生"], ["防御", "招架"], ["反震"], ["幸运"], ["隐身", "法术防御"]], 25), 25, "纯血宠核心生存技能"),
    item("成长", scaled(pet.growth, 1.15, 1.3, 8), 8, pet.growth.toFixed(3)),
    item("内丹与装备", extras(pet, 7), 7, "成品度"),
  ];
}

function scoreDiting(pet: PetListing): ScoreBreakdown[] {
  const activeSpells = [["泰山压顶"], ["地狱烈火"], ["水漫金山"], ["奔雷咒"], ["上古灵符"], ["善恶有报", "壁垒击破"]];
  return [
    item("观照万象", hasSkill(pet, ["观照万象"]) ? 25 : 0, 25, "谛听核心特殊技能"),
    item("主动技能覆盖", skillPoints(pet, activeSpells, 20), 20, "观照可触发的主动技能数量"),
    item("输出增益", hasSkill(pet, ["须弥真言", "出其不意", "高级魔之心"]) ? 10 : 0, 10, "须弥、出其不意或高魔心"),
    item("法伤面板", scaled(pet.stats.magicDamage, 1050, 1550, 15), 15, `${pet.stats.magicDamage} 法伤`),
    item("速度面板", scaled(pet.stats.speed, 200, 500, 10), 10, `${pet.stats.speed} 速度`),
    item("气血面板", scaled(pet.stats.hp, 1400, 3000, 5), 5, `${pet.stats.hp} 气血`),
    item("成长与法资", scaled(pet.growth, 1.18, 1.3, 4) + scaled(pet.aptitudes.mana, 2100, 3000, 4), 8, "底子质量"),
    item("内丹与装备", extras(pet, 5), 5, "成品度"),
    item("特性", pet.trait?.name ? 2 : 0, 2, pet.trait?.name ?? "无特性"),
  ];
}

function scoreSpecialAttack(pet: PetListing, classification: ClassificationResult): ScoreBreakdown[] {
  const specialName = classification.primary === "shane" ? "善恶有报" : classification.primary === "lipi" ? "力劈华山" : "壁垒击破";
  return [
    item("特殊技能", hasSkill(pet, [specialName]) ? 22 : 0, 22, specialName),
    item("攻击面板", scaled(pet.stats.attack, 1450, 2050, 20), 20, `${pet.stats.attack} 攻击`),
    item("气血面板", scaled(pet.stats.hp, 1900, 3600, 12), 12, `${pet.stats.hp} 气血`),
    item("攻宠技能组", skillPoints(pet, [["必杀"], ["偷袭"], ["夜战"], ["吸血"], ["连击"]], 20), 20, "必杀、偷袭、夜战、吸血、连击"),
    item("成长与攻资", scaled(pet.growth, 1.18, 1.3, 5) + scaled(pet.aptitudes.attack, 1250, 1600, 5), 10, `${pet.growth.toFixed(3)} 成长 / ${pet.aptitudes.attack} 攻资`),
    item("速度", scaled(pet.stats.speed, 150, 360, 5), 5, `${pet.stats.speed} 速度`),
    item("内丹与装备", extras(pet, 6), 6, "成品度加分"),
    item("特性", pet.trait?.name ? 5 : 0, 5, pet.trait?.name ?? "无特性"),
  ];
}

function scoreAttack(pet: PetListing, classification: ClassificationResult): ScoreBreakdown[] {
  const isResistant = classification.primary === "resistant-attack";
  const isAllOut = classification.primary === "all-out";

  if (isResistant) {
    return [
      item("攻击面板", scaled(pet.stats.attack, 1350, 1900, 20), 20, `${pet.stats.attack} 攻击`),
      item("防御资质", scaled(pet.aptitudes.defense, 1200, 1600, 15), 15, `${pet.aptitudes.defense} 防资`),
      item("气血面板", scaled(pet.stats.hp, 2200, 3900, 15), 15, `${pet.stats.hp} 气血`),
      item("攻宠技能组", skillPoints(pet, [["必杀"], ["偷袭"], ["夜战"], ["吸血"], ["防御", "招架"]], 25), 25, "兼顾输出与抗性"),
      item("成长与攻资", scaled(pet.growth, 1.18, 1.3, 5) + scaled(pet.aptitudes.attack, 1250, 1600, 5), 10, "底子质量"),
      item("宠装与内丹", extras(pet, 8), 8, "成品度"),
      item("速度", scaled(pet.stats.speed, 130, 330, 7), 7, `${pet.stats.speed} 速度`),
    ];
  }

  return [
    item("攻击面板", scaled(pet.stats.attack, 1450, isAllOut ? 2150 : 1950, 30), 30, `${pet.stats.attack} 攻击`),
    item("气血面板", scaled(pet.stats.hp, isAllOut ? 1500 : 2200, isAllOut ? 2900 : 3700, 15), 15, `${pet.stats.hp} 气血`),
    item("攻宠技能组", skillPoints(pet, [["连击"], ["必杀"], ["偷袭"], ["夜战"], ["吸血"]], 30), 30, "五项任务攻宠核心技能"),
    item("成长与攻资", scaled(pet.growth, 1.18, 1.3, 6) + scaled(pet.aptitudes.attack, 1250, 1600, 6), 12, "底子质量"),
    item("速度", scaled(pet.stats.speed, 130, 350, 5), 5, `${pet.stats.speed} 速度`),
    item("宠装与内丹", extras(pet, 8), 8, "成品度"),
  ];
}

export function scorePet(pet: PetListing, classification: ClassificationResult): ScoreResult {
  const breakdown =
    classification.primary === "diting"
      ? scoreDiting(pet)
      : classification.primary === "xumi"
      ? scoreXumi(pet)
      : ["task-magic", "resistant-magic"].includes(classification.primary)
        ? scoreMagic(pet, classification)
        : ["speed-blood", "tank"].includes(classification.primary)
          ? scoreBloodUtility(pet, classification)
      : ["shane", "lipi", "barrier"].includes(classification.primary)
        ? scoreSpecialAttack(pet, classification)
        : scoreAttack(pet, classification);
  const total = Math.min(100, breakdown.reduce((sum, row) => sum + row.points, 0));
  const skills = allSkills(pet);
  const strengths = breakdown
    .filter((row) => row.points / row.maxPoints >= 0.82)
    .slice(0, 3)
    .map((row) => row.label);
  const warnings = breakdown
    .filter((row) => row.points / row.maxPoints < 0.45)
    .slice(0, 3)
    .map((row) => `${row.label}偏弱`);
  if (skills.length < 4) warnings.unshift("技能数量较少");
  return { total, breakdown, strengths, warnings: [...new Set(warnings)].slice(0, 3) };
}
