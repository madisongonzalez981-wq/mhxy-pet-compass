import type { PetListing } from "../types.ts";

export interface CbgLinkParts {
  serverId: string;
  orderSn: string;
  canonicalUrl: string;
}

export class CbgLinkError extends Error {
  constructor(
    message: string,
    public readonly code: "INVALID_URL" | "EXPIRED" | "NOT_PET" | "UPSTREAM",
  ) {
    super(message);
  }
}

const OFFICIAL_HOSTS = new Set(["xyq-m.cbg.163.com", "xyq.cbg.163.com"]);
const SPECIAL_SKILLS = [
  "须弥真言", "善恶有报", "力劈华山", "壁垒击破", "观照万象", "出其不意",
  "净台妙谛", "风起龙游", "欣欣向荣", "凝光炼彩", "灵能激发", "法术防御",
];
const COMMON_SKILLS = [
  "高级魔之心", "魔之心", "高级法术暴击", "法术暴击", "高级法术波动", "法术波动",
  "高级敏捷", "敏捷", "高级神佑复生", "神佑复生", "高级连击", "连击", "高级必杀", "必杀",
  "高级偷袭", "偷袭", "高级夜战", "夜战", "高级吸血", "吸血", "高级防御", "防御",
  "高级强壮", "强壮", "高级反震", "反震", "高级招架", "招架", "高级幸运", "幸运",
  "泰山压顶", "水漫金山", "地狱烈火", "奔雷咒", "上古灵符", "八凶法阵",
];

const normalizedKey = (key: string) => key.toLowerCase().replace(/[\s_\-:：]/g, "");
const numeric = (value: unknown) => {
  const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
};

function decodeText(value: string) {
  return value
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function jsonish(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const text = value.trim();
  if (!(text.startsWith("{") || text.startsWith("["))) return value;
  try {
    return JSON.parse(text);
  } catch {
    return value;
  }
}

function walk(value: unknown, visit: (key: string, value: unknown) => void, seen = new Set<unknown>()) {
  const parsed = jsonish(value);
  if (!parsed || typeof parsed !== "object" || seen.has(parsed)) return;
  seen.add(parsed);
  if (Array.isArray(parsed)) {
    parsed.forEach((item) => walk(item, visit, seen));
    return;
  }
  for (const [key, child] of Object.entries(parsed as Record<string, unknown>)) {
    visit(key, child);
    walk(child, visit, seen);
  }
}

function findValue(payload: unknown, aliases: string[]): unknown {
  const wanted = new Set(aliases.map(normalizedKey));
  let result: unknown;
  walk(payload, (key, value) => {
    if (result === undefined && wanted.has(normalizedKey(key)) && value !== null && value !== "") result = value;
  });
  return result;
}

function allText(payload: unknown) {
  const parts: string[] = [];
  walk(payload, (key, value) => {
    if (typeof value === "string" || typeof value === "number") parts.push(`${key}：${decodeText(String(value))}`);
  });
  return parts.join("\n");
}

function labeledNumber(text: string, labels: string[]) {
  for (const label of labels) {
    const match = text.match(new RegExp(`${label}\\s*[:：=]?\\s*(\\d+(?:\\.\\d+)?)`, "i"));
    if (match) return Number(match[1]);
  }
  return 0;
}

function valueNumber(payload: unknown, text: string, aliases: string[], labels = aliases) {
  return numeric(findValue(payload, aliases)) || labeledNumber(text, labels);
}

function extractNamedList(value: unknown): string[] {
  const parsed = jsonish(value);
  if (Array.isArray(parsed)) {
    return parsed.flatMap((item) => {
      if (typeof item === "string") return item.split(/[|、，,;/]/);
      if (item && typeof item === "object") {
        const object = item as Record<string, unknown>;
        return [object.name, object.skill_name, object.skillName, object.技能名称].filter(Boolean).map(String);
      }
      return [];
    });
  }
  return typeof parsed === "string" ? parsed.split(/[|、，,;/]/) : [];
}

function unique(items: string[]) {
  return [...new Set(items.map((item) => decodeText(item).trim()).filter(Boolean))];
}

function extractSkills(payload: unknown, text: string) {
  const ordinary: string[] = [];
  const special: string[] = [];
  walk(payload, (key, value) => {
    const normalized = normalizedKey(key);
    if (!/skill|jineng|技能/.test(normalized)) return;
    const target = /special|teshu|特殊/.test(normalized) ? special : ordinary;
    target.push(...extractNamedList(value));
  });
  SPECIAL_SKILLS.forEach((skill) => text.includes(skill) && special.push(skill));
  COMMON_SKILLS.forEach((skill) => text.includes(skill) && ordinary.push(skill));
  const specialSet = new Set(unique(special));
  return {
    specialSkills: [...specialSet],
    skills: unique(ordinary).filter((skill) => !specialSet.has(skill)),
  };
}

function normalizePrice(value: unknown) {
  const price = numeric(value);
  if (!price) return 0;
  const raw = String(value ?? "");
  if (/元|¥|￥/.test(raw)) return Math.round(price);
  return price >= 10000 ? Math.round(price / 100) : Math.round(price);
}

export function parseCbgEquipUrl(input: string): CbgLinkParts {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new CbgLinkError("请输入完整的藏宝阁商品链接", "INVALID_URL");
  }
  if (url.protocol !== "https:" || !OFFICIAL_HOSTS.has(url.hostname)) {
    throw new CbgLinkError("只支持 xyq.cbg.163.com 官方商品链接", "INVALID_URL");
  }
  const pathMatch = url.pathname.match(/\/equip\/(\d+)\/([^/?#]+)/i);
  const serverId = pathMatch?.[1] ?? url.searchParams.get("serverid") ?? url.searchParams.get("server_id") ?? "";
  const orderSn = pathMatch?.[2] ?? url.searchParams.get("ordersn") ?? url.searchParams.get("order_sn") ?? "";
  if (!serverId || !orderSn) throw new CbgLinkError("没有从链接中识别到服务器和商品编号", "INVALID_URL");
  return {
    serverId,
    orderSn,
    canonicalUrl: `https://xyq-m.cbg.163.com/cgi/mweb/equip/${serverId}/${orderSn}`,
  };
}

export function parseCbgPayload(payload: unknown, link: CbgLinkParts): PetListing {
  const status = numeric(findValue(payload, ["status"]));
  const message = String(findValue(payload, ["msg", "message", "error_msg"]) ?? "");
  if (status === 0 && message) {
    const expired = /过期|不存在|下架|售出/.test(message);
    throw new CbgLinkError(expired ? `该商品已失效：${message}` : `藏宝阁暂时无法读取：${message}`, expired ? "EXPIRED" : "UPSTREAM");
  }

  const text = allText(payload);
  const { skills, specialSkills } = extractSkills(payload, text);
  const name = String(findValue(payload, ["summon_name", "pet_name", "equip_name", "display_name", "name", "召唤兽名称"]) ?? "藏宝阁召唤兽");
  const model = String(findValue(payload, ["summon_model", "pet_model", "shape_name", "model", "造型", "召唤兽造型"]) ?? name);
  const level = valueNumber(payload, text, ["summon_level", "pet_level", "level"], ["等级"]);
  const rawPrice = findValue(payload, ["price_desc", "selling_price", "sale_price", "price", "售价"]);
  const price = normalizePrice(rawPrice);
  const growth = valueNumber(payload, text, ["growth", "chengzhang"], ["成长"]);
  const aptitudes = {
    attack: valueNumber(payload, text, ["attack_aptitude", "attack_zizhi", "attackaptitude"], ["攻击资质", "攻资"]),
    defense: valueNumber(payload, text, ["defense_aptitude", "defence_aptitude", "defense_zizhi"], ["防御资质", "防资"]),
    health: valueNumber(payload, text, ["health_aptitude", "physical_aptitude", "health_zizhi"], ["体力资质", "体资"]),
    mana: valueNumber(payload, text, ["mana_aptitude", "magic_aptitude", "mana_zizhi"], ["法力资质", "法资"]),
    speed: valueNumber(payload, text, ["speed_aptitude", "speed_zizhi"], ["速度资质", "速资"]),
    dodge: valueNumber(payload, text, ["dodge_aptitude", "dodge_zizhi"], ["躲闪资质", "躲资"]),
  };
  const stats = {
    hp: valueNumber(payload, text, ["hp", "health", "qixue"], ["气血"]),
    attack: valueNumber(payload, text, ["attack", "attack_value", "shanghai"], ["攻击"]),
    magicDamage: valueNumber(payload, text, ["magic_damage", "magicdamage", "spell_damage", "fashang"], ["法伤", "法术伤害"]),
    speed: valueNumber(payload, text, ["speed", "speed_value", "sudu"], ["速度"]),
  };
  const hasPetData = level > 0 && price > 0 && (
    skills.length + specialSkills.length > 0 || Object.values(aptitudes).some(Boolean) || Object.values(stats).some(Boolean)
  );
  if (!hasPetData) {
    throw new CbgLinkError("链接可以访问，但未识别到完整召唤兽属性；它可能不是召唤兽商品，或页面字段已变化", "NOT_PET");
  }

  const advancementLevel = valueNumber(payload, text, ["advancement_level", "jinjie_level"], ["进阶等级", "进阶"]);
  const traitName = String(findValue(payload, ["trait_name", "characteristic", "trait", "特性"]) ?? "").trim();
  return {
    id: `cbg-${link.serverId}-${link.orderSn}`,
    name,
    model,
    level,
    skills,
    specialSkills,
    growth: growth || 1.2,
    aptitudes,
    stats,
    innerCores: extractNamedList(findValue(payload, ["inner_cores", "inner_core", "neidan", "内丹"]))
      .map((core) => ({ name: core, level: 5 })),
    advancement: { enabled: advancementLevel > 0, level: advancementLevel },
    trait: traitName ? { name: traitName } : undefined,
    equipment: [],
    setBonus: String(findValue(payload, ["set_bonus", "suit_skill", "套装"]) ?? "") || undefined,
    price,
    url: link.canonicalUrl,
    source: "import",
    capturedAt: new Date().toISOString(),
  };
}
