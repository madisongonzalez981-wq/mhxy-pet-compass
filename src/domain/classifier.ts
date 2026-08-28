import type { ClassificationResult, PetCategory, PetListing } from "../types";

const includesAny = (values: string[], needles: string[]) =>
  needles.some((needle) => values.some((value) => value.includes(needle)));

export function allSkills(pet: PetListing): string[] {
  return [...new Set([...pet.skills, ...pet.specialSkills, pet.setBonus ?? ""].filter(Boolean))];
}

export function hasSkill(pet: PetListing, names: string[]): boolean {
  return includesAny(allSkills(pet), names);
}

export function classifyPet(pet: PetListing): ClassificationResult {
  const skills = allSkills(pet);
  const tags: PetCategory[] = [];
  const reasons: string[] = [];
  const add = (category: PetCategory, reason: string) => {
    if (!tags.includes(category)) tags.push(category);
    reasons.push(reason);
  };

  if (includesAny(skills, ["须弥真言"])) add("xumi", "含须弥真言");
  if (includesAny(skills, ["观照万象"])) add("diting", "含观照万象");
  if (includesAny(skills, ["善恶有报"])) add("shane", "含善恶有报");
  if (includesAny(skills, ["力劈华山"])) add("lipi", "含力劈华山");
  if (includesAny(skills, ["壁垒击破"])) add("barrier", "含壁垒击破");

  const attackCore = ["连击", "必杀", "偷袭", "夜战", "吸血"].filter((name) =>
    includesAny(skills, [name]),
  ).length;
  const magicCore = ["魔之心", "法术暴击", "法术波动", "法术连击", "泰山压顶", "地狱烈火", "水漫金山", "奔雷咒"].filter((name) =>
    includesAny(skills, [name]),
  ).length;
  const isAttackPet = pet.stats.attack >= 1450 || attackCore >= 3;
  const isMagicPet = pet.stats.magicDamage >= 1050 || magicCore >= 3;
  const isLowOffense = pet.stats.attack < 1450 && pet.stats.magicDamage < 1050;

  if (!includesAny(skills, ["须弥真言", "观照万象"]) && isMagicPet) {
    if (
      pet.stats.hp >= 2500 &&
      (pet.aptitudes.defense >= 1380 || includesAny(skills, ["防御", "招架", "法术防御"]))
    ) {
      add("resistant-magic", "法伤合格且气血、防资达到耐法区间");
    } else {
      add("task-magic", "法伤与法系技能组达到任务法宠区间");
    }
  }

  if (isLowOffense && pet.stats.speed >= 500 && pet.stats.hp >= 3500) {
    add("speed-blood", "高速度、高气血且不承担主要输出");
  }
  if (isLowOffense && pet.stats.hp >= 4500) {
    add("tank", "高气血、低输出，符合纯血站场定位");
  }

  if (
    isAttackPet &&
    pet.stats.hp >= 2700 &&
    (pet.aptitudes.defense >= 1380 || includesAny(skills, ["防御", "招架"]))
  ) {
    add("resistant-attack", "气血与防资达到耐攻区间");
  }
  if (isAttackPet && pet.stats.hp >= 2700 && attackCore >= 3) {
    add("blood-attack", "攻宠核心技能完整且气血达标");
  }
  if (isAttackPet && pet.stats.attack >= 1780 && pet.stats.hp < 2900) {
    add("all-out", "高攻击、低生存投入，符合全力特征");
  }

  const specialPriority: PetCategory[] = ["diting", "xumi", "shane", "lipi", "barrier"];
  const primary =
    specialPriority.find((category) => tags.includes(category)) ??
    (["resistant-magic", "task-magic", "speed-blood", "tank", "resistant-attack", "blood-attack", "all-out"] as PetCategory[]).find((category) =>
      tags.includes(category),
    ) ??
    "general";

  if (tags.length === 0) {
    tags.push("general");
    reasons.push("未命中特殊流派，按通用任务宠处理");
  }

  const confidence = Math.min(98, primary === "general" ? 58 : 76 + Math.min(18, reasons.length * 5));
  return { primary, tags, confidence, reasons };
}
