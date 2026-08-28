export type PetCategory =
  | "xumi"
  | "task-magic"
  | "resistant-magic"
  | "blood-attack"
  | "all-out"
  | "resistant-attack"
  | "speed-blood"
  | "tank"
  | "diting"
  | "shane"
  | "lipi"
  | "barrier"
  | "general";

export type EquipmentSlot = "项圈" | "铠甲" | "护腕";

export interface Aptitudes {
  attack: number;
  defense: number;
  health: number;
  mana: number;
  speed: number;
  dodge: number;
}

export interface PetStats {
  hp: number;
  attack: number;
  magicDamage: number;
  speed: number;
}

export interface InnerCore {
  name: string;
  level: number;
}

export interface PetEquipment {
  slot: EquipmentSlot;
  name?: string;
  stats: Record<string, number>;
  skill?: string;
}

export interface PetListing {
  id: string;
  name: string;
  model: string;
  level: number;
  skills: string[];
  specialSkills: string[];
  growth: number;
  aptitudes: Aptitudes;
  stats: PetStats;
  innerCores: InnerCore[];
  advancement: {
    enabled: boolean;
    level: number;
    spirit?: number;
  };
  trait?: {
    name: string;
    effect?: string;
  };
  equipment: PetEquipment[];
  setBonus?: string;
  price: number;
  url: string;
  source?: "sample" | "manual" | "import";
  capturedAt?: string;
}

export interface ClassificationResult {
  primary: PetCategory;
  tags: PetCategory[];
  confidence: number;
  reasons: string[];
}

export interface ScoreBreakdown {
  label: string;
  points: number;
  maxPoints: number;
  note: string;
}

export interface ScoreResult {
  total: number;
  breakdown: ScoreBreakdown[];
  strengths: string[];
  warnings: string[];
}

export interface ValuationResult {
  estimate: number;
  low: number;
  high: number;
  comparableCount: number;
  confidence: "高" | "中" | "低";
  valueIndex: number;
  undervaluedPercent: number;
}

export interface EvaluatedPet {
  listing: PetListing;
  classification: ClassificationResult;
  score: ScoreResult;
  valuation: ValuationResult;
}

export interface FilterState {
  query: string;
  categories: PetCategory[];
  minPrice: number;
  maxPrice: number;
  minLevel: number;
  maxLevel: number;
  requireXumi: boolean;
  minSpeed: number;
  minMagicDamage: number;
  requiredSkills: string[];
  minUndervalued: number;
  minScore: number;
  bargainMode: boolean;
}

export type SortKey =
  | "value"
  | "score"
  | "price-low"
  | "price-high"
  | "speed"
  | "magicDamage";

export const CATEGORY_LABELS: Record<PetCategory, string> = {
  xumi: "须弥法宠",
  "task-magic": "任务法宠",
  "resistant-magic": "耐法",
  "blood-attack": "任务血攻",
  "all-out": "全力攻宠",
  "resistant-attack": "耐攻",
  "speed-blood": "配速血宠",
  tank: "纯血宠",
  diting: "谛听",
  shane: "善恶",
  lipi: "力劈",
  barrier: "壁垒",
  general: "通用任务宠",
};
