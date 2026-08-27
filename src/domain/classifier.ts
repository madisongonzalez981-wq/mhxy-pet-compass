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
  if (includesAny(skills, ["善恶有报"])) add("shane", "含善恶有报");
  if (includesAny(skills, ["力劈华山"])) add("lipi", "含力劈华山");
  if (includesAny(skills, ["壁垒击破"])) add("barrier", "含壁垒击破");

  const attackCore = ["连击", "必杀", "偷袭", "夜战", "吸血"].filter((name) =>
    includesAny(skills, [name]),
  ).length;
  const isAttackPet = pet.stats.attack >= 1450 || attackCore >= 3;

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

  const specialPriority: PetCategory[] = ["xumi", "shane", "lipi", "barrier"];
  const primary =
    specialPriority.find((category) => tags.includes(category)) ??
    (["resistant-attack", "blood-attack", "all-out"] as PetCategory[]).find((category) =>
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
