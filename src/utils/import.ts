import type { Aptitudes, PetListing } from "../types";

const aliases: Record<string, string> = {
  名称: "name",
  召唤兽: "name",
  造型: "model",
  等级: "level",
  技能: "skills",
  特殊技能: "specialSkills",
  成长: "growth",
  攻资: "attackAptitude",
  防资: "defenseAptitude",
  体资: "healthAptitude",
  法资: "manaAptitude",
  速资: "speedAptitude",
  躲闪资质: "dodgeAptitude",
  气血: "hp",
  攻击: "attack",
  法伤: "magicDamage",
  速度: "speed",
  内丹: "innerCores",
  进阶: "advancementLevel",
  特性: "trait",
  套装: "setBonus",
  售价: "price",
  价格: "price",
  链接: "url",
};

const number = (value: unknown, fallback = 0) => {
  const parsed = Number(String(value ?? "").replace(/[¥￥,元级]/g, ""));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const list = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  return String(value ?? "")
    .split(/[|、，,;/]/)
    .map((item) => item.trim())
    .filter(Boolean);
};

const uniqueId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `manual-${Date.now()}-${Math.random().toString(16).slice(2)}`;

function normalizedObject(raw: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [aliases[key.trim()] ?? key.trim(), value]),
  );
}

function normalize(rawInput: Record<string, unknown>): PetListing {
  const raw = normalizedObject(rawInput);
  const nestedAptitudes = (raw.aptitudes ?? {}) as Partial<Aptitudes>;
  const nestedStats = (raw.stats ?? {}) as Record<string, unknown>;
  const advancement = (raw.advancement ?? {}) as Record<string, unknown>;
  const traitValue = raw.trait;
  const id = String(raw.id ?? uniqueId());
  const name = String(raw.name ?? "未命名召唤兽");
  const model = String(raw.model ?? name);
  const url = String(raw.url ?? "");

  return {
    id,
    name,
    model,
    level: number(raw.level),
    skills: list(raw.skills),
    specialSkills: list(raw.specialSkills),
    growth: number(raw.growth, 1.2),
    aptitudes: {
      attack: number(nestedAptitudes.attack ?? raw.attackAptitude),
      defense: number(nestedAptitudes.defense ?? raw.defenseAptitude),
      health: number(nestedAptitudes.health ?? raw.healthAptitude),
      mana: number(nestedAptitudes.mana ?? raw.manaAptitude),
      speed: number(nestedAptitudes.speed ?? raw.speedAptitude),
      dodge: number(nestedAptitudes.dodge ?? raw.dodgeAptitude),
    },
    stats: {
      hp: number(nestedStats.hp ?? raw.hp),
      attack: number(nestedStats.attack ?? raw.attack),
      magicDamage: number(nestedStats.magicDamage ?? raw.magicDamage),
      speed: number(nestedStats.speed ?? raw.speed),
    },
    innerCores: Array.isArray(raw.innerCores)
      ? (raw.innerCores as PetListing["innerCores"])
      : list(raw.innerCores).map((name) => ({ name, level: 5 })),
    advancement: {
      enabled: Boolean(advancement.enabled ?? number(raw.advancementLevel) > 0),
      level: number(advancement.level ?? raw.advancementLevel),
      spirit: number(advancement.spirit, undefined as unknown as number) || undefined,
    },
    trait:
      traitValue && typeof traitValue === "object"
        ? (traitValue as PetListing["trait"])
        : traitValue
          ? { name: String(traitValue) }
          : undefined,
    equipment: Array.isArray(raw.equipment) ? (raw.equipment as PetListing["equipment"]) : [],
    setBonus: raw.setBonus ? String(raw.setBonus) : undefined,
    price: number(raw.price),
    url,
    source: "import",
    capturedAt: String(raw.capturedAt ?? new Date().toISOString()),
  };
}

function parseDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"') {
      current += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === delimiter && !quoted) {
      result.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }
  result.push(current.trim());
  return result;
}

function parseDelimited(text: string): PetListing[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const headers = parseDelimitedLine(lines[0], delimiter);
  return lines.slice(1).map((line) => {
    const values = parseDelimitedLine(line, delimiter);
    return normalize(Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
  });
}

function parseKeyValue(text: string): PetListing[] {
  const raw: Record<string, unknown> = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([^:：]+)\s*[:：]\s*(.*)\s*$/);
    if (match) raw[match[1]] = match[2];
  }
  if (Object.keys(raw).length === 0) throw new Error("未识别到字段，请使用 JSON、CSV/TSV 或“字段：值”格式");
  return [normalize(raw)];
}

export function parseListings(text: string): PetListing[] {
  const clean = text.trim();
  if (!clean) throw new Error("请先粘贴召唤兽数据");
  if (clean.startsWith("{") || clean.startsWith("[")) {
    const parsed = JSON.parse(clean) as Record<string, unknown> | Record<string, unknown>[];
    return (Array.isArray(parsed) ? parsed : [parsed]).map(normalize);
  }
  const firstLine = clean.split(/\r?\n/, 1)[0];
  if ((firstLine.includes("\t") || firstLine.includes(",")) && /名称|name|造型|model/.test(firstLine)) {
    return parseDelimited(clean);
  }
  return parseKeyValue(clean);
}

export const IMPORT_TEMPLATE = `名称：新宝宝\n造型：画魂\n等级：119\n技能：高级魔之心|高级法术暴击|泰山压顶|高级敏捷\n特殊技能：须弥真言\n成长：1.264\n攻资：1100\n防资：1300\n体资：4200\n法资：2600\n速资：1350\n躲闪资质：1250\n气血：1880\n攻击：980\n法伤：1360\n速度：340\n内丹：摧心浪|灵光|静岳\n进阶：110\n特性：瞬法\n套装：高级神佑复生\n售价：599\n链接：https://xyq.cbg.163.com/`;
