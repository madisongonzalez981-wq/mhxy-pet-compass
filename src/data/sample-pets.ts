import type { Aptitudes, PetEquipment, PetListing, PetStats } from "../types";

const attackSkills = ["高级连击", "高级必杀", "高级偷袭", "高级夜战", "高级吸血"];
const spellSkills = ["高级魔之心", "高级法术暴击", "高级敏捷", "泰山压顶"];

const equipment = (attack = 0, magicDamage = 0, setBonus?: string): PetEquipment[] => [
  { slot: "项圈", name: "示例项圈", stats: { 速度: 24, 灵力: magicDamage ? 18 : 0 } },
  { slot: "铠甲", name: "示例铠甲", stats: { 气血: 88, 防御: 38 } },
  { slot: "护腕", name: "示例护腕", stats: { 伤害: attack, 灵力: magicDamage }, skill: setBonus },
];

interface Seed {
  id: string;
  name: string;
  model: string;
  level?: number;
  price: number;
  skills: string[];
  specialSkills?: string[];
  stats: PetStats;
  growth?: number;
  aptitudes?: Partial<Aptitudes>;
  setBonus?: string;
  trait?: string;
}

function makePet(seed: Seed): PetListing {
  const isSpell = seed.stats.magicDamage >= 1000 || seed.specialSkills?.some((skill) => ["须弥真言", "观照万象"].includes(skill)) || false;
  return {
    id: seed.id,
    name: seed.name,
    model: seed.model,
    level: seed.level ?? 119,
    skills: seed.skills,
    specialSkills: seed.specialSkills ?? [],
    growth: seed.growth ?? 1.264,
    aptitudes: {
      attack: isSpell ? 1120 : 1480,
      defense: 1330,
      health: 4200,
      mana: isSpell ? 2540 : 1840,
      speed: 1320,
      dodge: 1280,
      ...seed.aptitudes,
    },
    stats: seed.stats,
    innerCores: isSpell
      ? [{ name: "摧心浪", level: 5 }, { name: "灵光", level: 5 }, { name: "静岳", level: 5 }]
      : [{ name: "舍身击", level: 5 }, { name: "迅敏", level: 5 }, { name: "连环", level: 5 }],
    advancement: { enabled: true, level: 110, spirit: 82 },
    trait: seed.trait ? { name: seed.trait } : undefined,
    equipment: equipment(isSpell ? 0 : 42, isSpell ? 36 : 0, seed.setBonus),
    setBonus: seed.setBonus,
    price: seed.price,
    url: `https://example.com/cbg/${seed.id}`,
    source: "sample",
    capturedAt: "2026-08-28T00:00:00.000Z",
  };
}

export const samplePets: PetListing[] = [
  makePet({ id: "xumi-01", name: "青瓷·高速须弥", model: "画魂", price: 599, skills: [...spellSkills, "高级神佑复生"], specialSkills: ["须弥真言"], stats: { hp: 1860, attack: 980, magicDamage: 1368, speed: 352 }, growth: 1.271, aptitudes: { mana: 2690, speed: 1390 } }),
  makePet({ id: "xumi-02", name: "墨羽·任务须弥", model: "泪妖", price: 680, skills: ["高级魔之心", "高级法术暴击", "奔雷咒", "高级神佑复生"], specialSkills: ["须弥真言"], stats: { hp: 2010, attack: 930, magicDamage: 1395, speed: 326 }, growth: 1.276, aptitudes: { mana: 2750 } }),
  makePet({ id: "xumi-03", name: "云岚·敏须弥", model: "画魂", price: 760, skills: [...spellSkills, "高级法术波动", "高级神佑复生"], specialSkills: ["须弥真言"], stats: { hp: 1940, attack: 965, magicDamage: 1422, speed: 381 }, growth: 1.279, aptitudes: { mana: 2810, speed: 1435 }, trait: "瞬法" }),
  makePet({ id: "xumi-04", name: "听雨·平价须弥", model: "吸血鬼", price: 470, skills: ["魔之心", "法术暴击", "水漫金山", "敏捷"], specialSkills: ["须弥真言"], stats: { hp: 1710, attack: 990, magicDamage: 1268, speed: 304 }, growth: 1.248, aptitudes: { mana: 2380 } }),
  makePet({ id: "xumi-05", name: "流萤·成品须弥", model: "日游神", price: 880, skills: [...spellSkills, "高级法术波动", "高级神佑复生", "高级感知"], specialSkills: ["须弥真言"], stats: { hp: 2170, attack: 920, magicDamage: 1460, speed: 365 }, growth: 1.283, aptitudes: { mana: 2880, speed: 1440 }, trait: "瞬法" }),

  makePet({ id: "blood-01", name: "赤焰·五技能血攻", model: "鬼将", price: 450, skills: attackSkills, stats: { hp: 3028, attack: 1776, magicDamage: 640, speed: 242 }, growth: 1.264, aptitudes: { attack: 1422, defense: 1310 }, setBonus: "高级连击" }),
  makePet({ id: "blood-02", name: "山君·任务血攻", model: "狂豹", price: 520, skills: [...attackSkills, "高级强力"], stats: { hp: 3260, attack: 1815, magicDamage: 620, speed: 268 }, growth: 1.272, aptitudes: { attack: 1505, defense: 1350 }, trait: "争锋" }),
  makePet({ id: "blood-03", name: "夜枭·耐用血攻", model: "吸血鬼", price: 390, skills: ["高级连击", "必杀", "偷袭", "夜战", "吸血"], stats: { hp: 3140, attack: 1695, magicDamage: 610, speed: 226 }, growth: 1.251, aptitudes: { attack: 1440, defense: 1340 } }),
  makePet({ id: "blood-04", name: "金甲·高攻血宠", model: "机关兽", price: 610, skills: [...attackSkills, "高级强力", "高级神佑复生"], stats: { hp: 3380, attack: 1860, magicDamage: 635, speed: 254 }, growth: 1.281, aptitudes: { attack: 1530, defense: 1360 }, trait: "争锋" }),

  makePet({ id: "allout-01", name: "破军·全力", model: "鬼将", price: 380, skills: [...attackSkills, "高级强力"], stats: { hp: 2380, attack: 1950, magicDamage: 590, speed: 281 }, growth: 1.268, aptitudes: { attack: 1535, defense: 1260 } }),
  makePet({ id: "allout-02", name: "长风·高速全力", model: "狂豹", price: 460, skills: [...attackSkills, "高级敏捷"], stats: { hp: 2460, attack: 1995, magicDamage: 600, speed: 334 }, growth: 1.276, aptitudes: { attack: 1560, speed: 1410 } }),
  makePet({ id: "allout-03", name: "玄铁·平价全力", model: "吸血鬼", price: 290, skills: ["高级连击", "必杀", "偷袭", "夜战", "吸血"], stats: { hp: 2210, attack: 1865, magicDamage: 580, speed: 248 }, growth: 1.249, aptitudes: { attack: 1480 } }),

  makePet({ id: "resist-01", name: "镇岳·耐攻", model: "机关兽", price: 680, skills: ["高级必杀", "高级偷袭", "高级夜战", "高级吸血", "高级防御", "高级神佑复生"], stats: { hp: 3580, attack: 1720, magicDamage: 610, speed: 215 }, growth: 1.278, aptitudes: { attack: 1490, defense: 1540, health: 4680 }, trait: "护盾" }),
  makePet({ id: "resist-02", name: "苍岩·任务耐攻", model: "狂豹", price: 590, skills: ["高级必杀", "高级偷袭", "高级夜战", "高级吸血", "高级防御"], stats: { hp: 3370, attack: 1685, magicDamage: 600, speed: 236 }, growth: 1.269, aptitudes: { attack: 1465, defense: 1505 } }),
  makePet({ id: "resist-03", name: "松烟·入门耐攻", model: "吸血鬼", price: 480, skills: ["必杀", "高级偷袭", "夜战", "吸血", "高级防御"], stats: { hp: 3190, attack: 1610, magicDamage: 595, speed: 204 }, growth: 1.255, aptitudes: { attack: 1430, defense: 1460 } }),

  makePet({ id: "shane-01", name: "裁云·善恶", model: "画魂", price: 980, skills: ["高级必杀", "高级偷袭", "高级夜战", "高级吸血", "高级神佑复生"], specialSkills: ["善恶有报"], stats: { hp: 3050, attack: 1820, magicDamage: 650, speed: 268 }, growth: 1.279, aptitudes: { attack: 1530 }, trait: "争锋" }),
  makePet({ id: "shane-02", name: "照影·善恶", model: "泪妖", price: 820, skills: ["高级必杀", "高级偷袭", "高级夜战", "吸血"], specialSkills: ["善恶有报"], stats: { hp: 2870, attack: 1750, magicDamage: 645, speed: 251 }, growth: 1.266, aptitudes: { attack: 1485 } }),

  makePet({ id: "lipi-01", name: "断岳·力劈", model: "鬼将", price: 1380, skills: ["高级必杀", "高级偷袭", "高级夜战", "高级吸血", "高级强力"], specialSkills: ["力劈华山"], stats: { hp: 3180, attack: 1905, magicDamage: 625, speed: 244 }, growth: 1.283, aptitudes: { attack: 1570 }, trait: "争锋" }),
  makePet({ id: "lipi-02", name: "问锋·力劈", model: "狂豹", price: 1190, skills: ["高级必杀", "高级偷袭", "高级夜战", "吸血"], specialSkills: ["力劈华山"], stats: { hp: 2940, attack: 1840, magicDamage: 615, speed: 232 }, growth: 1.274, aptitudes: { attack: 1525 } }),

  makePet({ id: "barrier-01", name: "砺金·壁垒", model: "机关兽", price: 760, skills: ["高级必杀", "高级偷袭", "高级夜战", "高级吸血", "高级防御"], specialSkills: ["壁垒击破"], stats: { hp: 3460, attack: 1765, magicDamage: 605, speed: 218 }, growth: 1.28, aptitudes: { attack: 1500, defense: 1510 }, trait: "护盾" }),
  makePet({ id: "barrier-02", name: "青锋·壁垒", model: "吸血鬼", price: 640, skills: ["高级必杀", "高级偷袭", "夜战", "高级吸血"], specialSkills: ["壁垒击破"], stats: { hp: 3210, attack: 1705, magicDamage: 598, speed: 229 }, growth: 1.267, aptitudes: { attack: 1470, defense: 1445 } }),

  makePet({ id: "magic-01", name: "星河·任务法宠", model: "画魂", price: 360, skills: ["高级魔之心", "高级法术暴击", "高级法术波动", "高级法术连击", "泰山压顶"], stats: { hp: 2180, attack: 920, magicDamage: 1285, speed: 305 }, growth: 1.263, aptitudes: { mana: 2580 } }),
  makePet({ id: "magic-02", name: "霜华·平价法宠", model: "泪妖", price: 290, skills: ["魔之心", "高级法术暴击", "法术波动", "水漫金山", "高级神佑复生"], stats: { hp: 2320, attack: 905, magicDamage: 1218, speed: 286 }, growth: 1.251, aptitudes: { mana: 2470 } }),
  makePet({ id: "magic-03", name: "雷音·高速法宠", model: "日游神", price: 430, skills: ["高级魔之心", "高级法术暴击", "高级法术波动", "高级法术连击", "奔雷咒", "高级敏捷"], stats: { hp: 2260, attack: 890, magicDamage: 1326, speed: 352 }, growth: 1.272, aptitudes: { mana: 2690, speed: 1400 } }),

  makePet({ id: "resmagic-01", name: "玄霜·耐法", model: "画魂", price: 610, skills: ["高级魔之心", "高级法术暴击", "泰山压顶", "高级防御", "高级神佑复生", "高级幸运"], stats: { hp: 3260, attack: 880, magicDamage: 1240, speed: 238 }, growth: 1.277, aptitudes: { mana: 2660, defense: 1510, health: 4700 } }),
  makePet({ id: "resmagic-02", name: "静岳·任务耐法", model: "泪妖", price: 520, skills: ["高级魔之心", "法术暴击", "水漫金山", "高级防御", "高级神佑复生"], stats: { hp: 3050, attack: 900, magicDamage: 1186, speed: 252 }, growth: 1.266, aptitudes: { mana: 2550, defense: 1470 } }),
  makePet({ id: "resmagic-03", name: "青岚·入门耐法", model: "吸血鬼", price: 440, skills: ["魔之心", "高级法术暴击", "地狱烈火", "高级防御", "高级幸运"], stats: { hp: 2870, attack: 930, magicDamage: 1145, speed: 229 }, growth: 1.254, aptitudes: { mana: 2460, defense: 1425 } }),

  makePet({ id: "speed-01", name: "追风·配速血宠", model: "雾中仙", price: 460, skills: ["高级敏捷", "高级神佑复生", "高级防御", "高级反震", "高级隐身"], stats: { hp: 4080, attack: 1060, magicDamage: 720, speed: 648 }, growth: 1.271, aptitudes: { health: 4890, defense: 1480, speed: 1510 } }),
  makePet({ id: "speed-02", name: "流光·高速配速", model: "凤凰", price: 590, skills: ["高级敏捷", "高级神佑复生", "高级防御", "高级反震", "高级幸运", "高级隐身"], stats: { hp: 4250, attack: 1010, magicDamage: 740, speed: 782 }, growth: 1.278, aptitudes: { health: 5050, defense: 1520, speed: 1560 }, trait: "闪现" }),
  makePet({ id: "speed-03", name: "惊鸿·千速血宠", model: "净瓶女娲", price: 720, skills: ["高级敏捷", "高级神佑复生", "高级防御", "高级反震", "高级幸运", "高级隐身"], stats: { hp: 4380, attack: 980, magicDamage: 760, speed: 915 }, growth: 1.282, aptitudes: { health: 5180, defense: 1540, speed: 1590 }, trait: "闪现" }),

  makePet({ id: "tank-01", name: "磐石·纯血宠", model: "龙龟", price: 390, skills: ["高级神佑复生", "高级防御", "高级反震", "高级幸运", "高级法术防御"], stats: { hp: 5480, attack: 1080, magicDamage: 690, speed: 285 }, growth: 1.268, aptitudes: { health: 5420, defense: 1550 } }),
  makePet({ id: "tank-02", name: "山海·高血站场", model: "蚌精", price: 470, skills: ["高级神佑复生", "高级防御", "高级反震", "高级幸运", "高级招架", "高级隐身"], stats: { hp: 6120, attack: 1020, magicDamage: 680, speed: 246 }, growth: 1.275, aptitudes: { health: 5740, defense: 1580 }, trait: "护盾" }),
  makePet({ id: "tank-03", name: "不动·入门血宠", model: "龟丞相", price: 310, skills: ["高级神佑复生", "防御", "高级反震", "高级幸运", "高级隐身"], stats: { hp: 4980, attack: 1110, magicDamage: 665, speed: 271 }, growth: 1.252, aptitudes: { health: 5150, defense: 1460 } }),

  makePet({ id: "diting-01", name: "万象·观照谛听", model: "谛听", price: 2380, skills: ["高级魔之心", "高级法术暴击", "泰山压顶", "地狱烈火", "水漫金山", "奔雷咒"], specialSkills: ["观照万象", "须弥真言"], stats: { hp: 2380, attack: 920, magicDamage: 1495, speed: 428 }, growth: 1.286, aptitudes: { mana: 2920, speed: 1480 }, trait: "瞬法" }),
  makePet({ id: "diting-02", name: "四海·任务谛听", model: "谛听", price: 1960, skills: ["高级魔之心", "高级法术暴击", "泰山压顶", "地狱烈火", "水漫金山", "上古灵符"], specialSkills: ["观照万象", "出其不意"], stats: { hp: 2210, attack: 940, magicDamage: 1430, speed: 396 }, growth: 1.279, aptitudes: { mana: 2850, speed: 1450 } }),
];
