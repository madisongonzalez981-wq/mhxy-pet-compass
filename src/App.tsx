import { useEffect, useMemo, useState } from "react";
import { samplePets } from "./data/sample-pets";
import { DEFAULT_FILTERS, filterPets, sortPets } from "./domain/filter";
import { evaluateListings } from "./domain/valuation";
import { IMPORT_TEMPLATE, parseListings } from "./utils/import";
import {
  CATEGORY_LABELS,
  type EvaluatedPet,
  type FilterState,
  type PetCategory,
  type PetListing,
  type SortKey,
} from "./types";

const STORAGE_KEY = "ling-shou-compass-imports-v1";
const FAVORITES_KEY = "ling-shou-compass-favorites-v1";
const categories = Object.keys(CATEGORY_LABELS) as PetCategory[];
const money = (value: number) => `¥${value.toLocaleString("zh-CN")}`;

const XUMI_109_PRESET: FilterState = {
  ...DEFAULT_FILTERS,
  maxPrice: 700,
  maxLevel: 119,
  requireXumi: true,
  minSpeed: 300,
  minMagicDamage: 1250,
  requiredSkills: ["魔之心"],
  minScore: 75,
};

const BLOOD_ATTACK_109_PRESET: FilterState = {
  ...DEFAULT_FILTERS,
  categories: ["blood-attack"],
  maxPrice: 650,
  maxLevel: 119,
  minScore: 70,
};

const MAGIC_109_PRESET: FilterState = {
  ...DEFAULT_FILTERS,
  categories: ["task-magic", "resistant-magic"],
  maxPrice: 650,
  maxLevel: 119,
  minMagicDamage: 1100,
  minScore: 70,
};

const SPEED_BLOOD_PRESET: FilterState = {
  ...DEFAULT_FILTERS,
  categories: ["speed-blood"],
  maxPrice: 800,
  maxLevel: 119,
  minSpeed: 600,
  minScore: 70,
};

function readStoredPets(): PetListing[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? (JSON.parse(value) as PetListing[]) : [];
  } catch {
    return [];
  }
}

function readStoredFavorites(): string[] {
  try {
    const value = localStorage.getItem(FAVORITES_KEY);
    return value ? (JSON.parse(value) as string[]) : [];
  } catch {
    return [];
  }
}

function downloadListings(items: PetListing[]) {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `灵兽罗盘数据-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function RangeField({
  label,
  value,
  onChange,
  suffix,
  min = 0,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  min?: number;
  max?: number;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="number-box">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(event) => onChange(Number(event.target.value) || 0)}
        />
        {suffix && <em>{suffix}</em>}
      </span>
    </label>
  );
}

function ScoreRing({ value }: { value: number }) {
  return (
    <div className={`score-ring ${value >= 85 ? "excellent" : value >= 70 ? "good" : "fair"}`} style={{ "--score": value } as React.CSSProperties}>
      <strong>{value}</strong>
      <span>评分</span>
    </div>
  );
}

function DetailPanel({
  item,
  onClose,
  isFavorite,
  onToggleFavorite,
  onDelete,
}: {
  item: EvaluatedPet;
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onDelete?: () => void;
}) {
  const { listing: pet, score, valuation, classification } = item;
  return (
    <div className="drawer-backdrop" role="presentation" onMouseDown={onClose}>
      <aside className="detail-drawer" role="dialog" aria-modal="true" aria-label={`${pet.name}详情`} onMouseDown={(event) => event.stopPropagation()}>
        <button className="close-button" onClick={onClose} aria-label="关闭">×</button>
        <div className="drawer-kicker">{CATEGORY_LABELS[classification.primary]} · 识别置信度 {classification.confidence}%</div>
        <h2>{pet.name}</h2>
        <p className="drawer-subtitle">{pet.model} · {pet.level}级 · 成长 {pet.growth.toFixed(3)}</p>

        <div className="valuation-card">
          <div><span>挂牌价</span><strong>{money(pet.price)}</strong></div>
          <div><span>模型估价</span><strong>{money(valuation.estimate)}</strong></div>
          <div><span>估价区间</span><strong>{money(valuation.low)}–{money(valuation.high)}</strong></div>
          <div><span>参考可靠度</span><strong>{valuation.confidence} · {valuation.comparableCount} 个相似样本</strong></div>
        </div>

        <section className="drawer-section">
          <div className="section-heading"><h3>评分拆解</h3><span>{score.total}/100</span></div>
          <div className="breakdown-list">
            {score.breakdown.map((row) => (
              <div className="breakdown-row" key={row.label}>
                <div><span>{row.label}</span><small>{row.note}</small></div>
                <div className="progress"><i style={{ width: `${(row.points / row.maxPoints) * 100}%` }} /></div>
                <b>{row.points}/{row.maxPoints}</b>
              </div>
            ))}
          </div>
        </section>

        <section className="drawer-section">
          <h3>技能与特殊能力</h3>
          <div className="skill-cloud">
            {pet.specialSkills.map((skill) => <span className="skill special" key={skill}>{skill}</span>)}
            {pet.skills.map((skill) => <span className="skill" key={skill}>{skill}</span>)}
            {pet.setBonus && <span className="skill set">套装 · {pet.setBonus}</span>}
          </div>
        </section>

        <section className="drawer-section">
          <h3>资质与成品度</h3>
          <div className="aptitude-grid">
            <span>攻击资质 <b>{pet.aptitudes.attack}</b></span><span>防御资质 <b>{pet.aptitudes.defense}</b></span>
            <span>体力资质 <b>{pet.aptitudes.health}</b></span><span>法力资质 <b>{pet.aptitudes.mana}</b></span>
            <span>速度资质 <b>{pet.aptitudes.speed}</b></span><span>躲闪资质 <b>{pet.aptitudes.dodge}</b></span>
            <span>进阶等级 <b>{pet.advancement.enabled ? pet.advancement.level : "未进阶"}</b></span><span>特性 <b>{pet.trait?.name ?? "无"}</b></span>
          </div>
        </section>

        <div className="drawer-actions">
          <button className={isFavorite ? "secondary-action active" : "secondary-action"} onClick={onToggleFavorite}>{isFavorite ? "★ 已加入收藏" : "☆ 加入收藏"}</button>
          {onDelete && <button className="danger-action" onClick={() => window.confirm(`确定移除“${pet.name}”的本地记录吗？`) && onDelete()}>移除本地记录</button>}
        </div>
        <div className="drawer-note">估价仅依据当前导入样本和规则模型，不代表真实成交价。购买前请复核技能、属性、宠装与商品状态。</div>
        {pet.url && <a className="primary-action full" href={pet.url} target="_blank" rel="noreferrer">打开商品链接 ↗</a>}
      </aside>
    </div>
  );
}

function ImportDialog({
  onClose,
  onImport,
}: {
  onClose: () => void;
  onImport: (items: PetListing[]) => void;
}) {
  const [text, setText] = useState(IMPORT_TEMPLATE);
  const [error, setError] = useState("");
  const submit = () => {
    try {
      const items = parseListings(text);
      if (items.some((item) => !item.price || !item.level)) throw new Error("等级和售价必须大于 0");
      onImport(items);
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "导入失败");
    }
  };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="import-modal" role="dialog" aria-modal="true" aria-label="导入召唤兽" onMouseDown={(event) => event.stopPropagation()}>
        <button className="close-button" onClick={onClose} aria-label="关闭">×</button>
        <div className="drawer-kicker">本地解析，不上传账号信息</div>
        <h2>导入召唤兽</h2>
        <p>支持 JSON 数组、CSV/TSV，或下面这种“字段：值”文本。可把商品链接一起保存，系统不会请求未授权接口。</p>
        <textarea aria-label="召唤兽数据" value={text} onChange={(event) => { setText(event.target.value); setError(""); }} spellCheck={false} />
        {error && <div className="error-message">{error}</div>}
        <div className="modal-actions"><button className="ghost-button" onClick={() => setText(IMPORT_TEMPLATE)}>恢复模板</button><button className="primary-action" onClick={submit}>解析并加入列表</button></div>
      </section>
    </div>
  );
}

function LinkEstimateBox({
  onImport,
  onManualImport,
}: {
  onImport: (pet: PetListing) => void;
  onManualImport: () => void;
}) {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<{ type: "idle" | "loading" | "error" | "success"; message: string }>({ type: "idle", message: "" });
  const submit = async () => {
    if (!url.trim()) {
      setStatus({ type: "error", message: "请先粘贴藏宝阁召唤兽商品链接" });
      return;
    }
    setStatus({ type: "loading", message: "正在读取该商品的公开详情…" });
    try {
      const response = await fetch(`/api/cbg-link?url=${encodeURIComponent(url.trim())}`);
      const result = await response.json() as { pet?: PetListing; notice?: string; error?: string };
      if (!response.ok || !result.pet) throw new Error(result.error || "没有读取到召唤兽数据");
      setStatus({ type: "success", message: result.notice || "读取成功，已加入本地估价列表" });
      onImport(result.pet);
    } catch (reason) {
      setStatus({ type: "error", message: reason instanceof Error ? reason.message : "链接读取失败" });
    }
  };
  return (
    <section className="link-estimator" id="link-estimate" aria-label="链接估价">
      <div className="link-estimator-copy"><span className="eyebrow">一键估价</span><h2>粘贴藏宝阁链接，直接评分估价</h2><p>仅访问这一条官方分享商品，不携带登录信息，也不会批量扫描。失效、登录受限或非召唤兽链接会停止读取。</p></div>
      <div className="link-estimator-form">
        <label><span>藏宝阁商品链接</span><div><input id="cbg-link-input" aria-label="藏宝阁商品链接" value={url} onChange={(event) => { setUrl(event.target.value); setStatus({ type: "idle", message: "" }); }} placeholder="https://xyq-m.cbg.163.com/cgi/mweb/equip/…" /><button onClick={submit} disabled={status.type === "loading"}>{status.type === "loading" ? "读取中…" : "读取并估价"}</button></div></label>
        {status.type !== "idle" && <div className={`link-status ${status.type}`} role="status">{status.message}{status.type === "error" && <button onClick={onManualImport}>改用手动导入</button>}</div>}
      </div>
    </section>
  );
}

export default function App() {
  const [customPets, setCustomPets] = useState<PetListing[]>(readStoredPets);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(readStoredFavorites);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortKey>("value");
  const [viewMode, setViewMode] = useState<"all" | "custom" | "favorites">("all");
  const [selected, setSelected] = useState<EvaluatedPet | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(customPets)), [customPets]);
  useEffect(() => localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds)), [favoriteIds]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && (setSelected(null), setShowImport(false));
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const evaluated = useMemo(() => evaluateListings([...samplePets, ...customPets]), [customPets]);
  const viewPool = useMemo(
    () => evaluated.filter((item) => viewMode === "all" || (viewMode === "custom" ? item.listing.source === "import" : favoriteIds.includes(item.listing.id))),
    [evaluated, favoriteIds, viewMode],
  );
  const visible = useMemo(() => sortPets(filterPets(viewPool, filters), sort), [viewPool, filters, sort]);
  const bargains = evaluated.filter((item) => item.valuation.undervaluedPercent >= 12 && item.score.total >= 75);
  const averageIndex = Math.round(evaluated.reduce((sum, item) => sum + item.valuation.valueIndex, 0) / evaluated.length);
  const update = <K extends keyof FilterState>(key: K, value: FilterState[K]) => setFilters((current) => ({ ...current, [key]: value }));
  const toggleCategory = (category: PetCategory) => update("categories", filters.categories.includes(category) ? filters.categories.filter((item) => item !== category) : [...filters.categories, category]);
  const addImported = (items: PetListing[]) => setCustomPets((current) => {
    const incoming = items.map((item) => ({ ...item, source: "import" as const }));
    const incomingIds = new Set(incoming.map((item) => item.id));
    const incomingUrls = new Set(incoming.map((item) => item.url).filter(Boolean));
    return [...incoming, ...current.filter((item) => !incomingIds.has(item.id) && (!item.url || !incomingUrls.has(item.url)))];
  });
  const toggleFavorite = (id: string) => setFavoriteIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const applyPreset = (preset: FilterState) => {
    setFilters(preset);
    setSort("value");
    setViewMode("all");
    document.getElementById("market")?.scrollIntoView?.({ behavior: "smooth" });
  };
  const deleteImported = (id: string) => {
    setCustomPets((current) => current.filter((item) => item.id !== id));
    setFavoriteIds((current) => current.filter((item) => item !== id));
    setSelected(null);
  };
  const importFromLink = (pet: PetListing) => {
    const next = [pet, ...customPets.filter((item) => item.id !== pet.id && (!pet.url || item.url !== pet.url))];
    setCustomPets(next);
    setFilters(DEFAULT_FILTERS);
    setViewMode("custom");
    const item = evaluateListings([...samplePets, ...next]).find((candidate) => candidate.listing.id === pet.id);
    if (item) setSelected(item);
  };

  return (
    <div className={filters.bargainMode ? "app bargain-active" : "app"}>
      <header className="topbar">
        <div className="brand"><span className="brand-mark">灵</span><div><strong>灵兽罗盘</strong><small>藏宝阁召唤兽估价与筛选</small></div></div>
        <nav><a href="#market">市场</a><a href="#method">估价说明</a><button className="import-button" onClick={() => setShowImport(true)}>＋ 导入商品</button></nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">109 五开 · 任务宠选购台</span>
            <h1>把几百只宝宝，<br /><em>缩成真正值得看的几只。</em></h1>
            <p>自动识别须弥、普通法宠、耐法、血攻、全力、耐攻、配速、纯血与特殊召唤兽。每种流派单独评分，再按同类样本估价。</p>
            <div className="hero-actions"><button className="primary-action" onClick={() => document.getElementById("market")?.scrollIntoView({ behavior: "smooth" })}>开始筛选</button><button className="text-action" onClick={() => { document.getElementById("link-estimate")?.scrollIntoView({ behavior: "smooth" }); window.setTimeout(() => document.getElementById("cbg-link-input")?.focus(), 350); }}>粘贴链接估价 →</button></div>
          </div>
          <div className="hero-orbit" aria-hidden="true"><div className="orbital-ring ring-one" /><div className="orbital-ring ring-two" /><div className="compass-core"><span>性价比</span><strong>{Math.max(...evaluated.map((item) => item.valuation.valueIndex))}</strong><small>当前最高指数</small></div><i className="spark s1" /><i className="spark s2" /><i className="spark s3" /></div>
        </section>

        <section className="summary-grid" aria-label="数据概览">
          <div><span>已分析商品</span><strong>{evaluated.length}</strong><small>含 {customPets.length} 条自有数据</small></div>
          <div><span>捡漏候选</span><strong>{bargains.length}</strong><small>评分 ≥75 且低估 ≥12%</small></div>
          <div><span>市场均值</span><strong>{averageIndex}</strong><small>性价比指数 · 100为正常</small></div>
          <div><span>估价方式</span><strong className="method-label">同类近邻</strong><small>规则评分 + 加权中位数</small></div>
        </section>

        <LinkEstimateBox onImport={importFromLink} onManualImport={() => setShowImport(true)} />

        <section className="quick-start" aria-label="快捷方案">
          <div><span className="eyebrow">快捷方案</span><h2>按常用目标直接开始</h2><p>预设只改变筛选条件，不会修改你的导入数据。</p></div>
          <div className="quick-actions">
            <button onClick={() => applyPreset(XUMI_109_PRESET)}><i>法</i><span><b>109 五开须弥</b><small>≤700 · 速度≥300 · 法伤≥1250</small></span></button>
            <button onClick={() => applyPreset(BLOOD_ATTACK_109_PRESET)}><i>攻</i><span><b>109 任务血攻</b><small>≤650 · 评分≥70</small></span></button>
            <button onClick={() => applyPreset(MAGIC_109_PRESET)}><i>灵</i><span><b>普通法宠 / 耐法</b><small>≤650 · 法伤≥1100 · 评分≥70</small></span></button>
            <button onClick={() => applyPreset(SPEED_BLOOD_PRESET)}><i>速</i><span><b>高速配速血宠</b><small>≤800 · 速度≥600 · 评分≥70</small></span></button>
            <button onClick={() => setShowImport(true)}><i>＋</i><span><b>导入藏宝阁商品</b><small>JSON、表格或复制文本</small></span></button>
            <button disabled={customPets.length === 0} onClick={() => downloadListings(customPets)}><i>↓</i><span><b>导出我的数据</b><small>{customPets.length ? `${customPets.length} 条本地记录` : "暂无可导出记录"}</small></span></button>
          </div>
        </section>

        <section className="workspace" id="market">
          <button className="mobile-filter-button" onClick={() => setSidebarOpen((value) => !value)}>☷ 筛选条件</button>
          <aside className={`filters ${sidebarOpen ? "open" : ""}`}>
            <div className="filter-title"><div><span>筛选器</span><small>{visible.length} / {viewPool.length} 只符合</small></div><button onClick={() => setFilters(DEFAULT_FILTERS)}>重置</button></div>
            <label className="search-box"><span>⌕</span><input aria-label="搜索召唤兽" placeholder="名称、造型或技能" value={filters.query} onChange={(event) => update("query", event.target.value)} /></label>

            <div className="filter-group"><h3>流派</h3><div className="category-chips">{categories.filter((category) => category !== "general").map((category) => <button key={category} className={filters.categories.includes(category) ? "active" : ""} onClick={() => toggleCategory(category)}>{CATEGORY_LABELS[category]}</button>)}</div></div>

            <div className="filter-group"><h3>价格与等级</h3><div className="two-columns"><RangeField label="最低价" value={filters.minPrice} onChange={(value) => update("minPrice", value)} suffix="元" /><RangeField label="预算上限" value={filters.maxPrice} onChange={(value) => update("maxPrice", value)} suffix="元" /></div><div className="two-columns"><RangeField label="最低等级" value={filters.minLevel} onChange={(value) => update("minLevel", value)} max={180} /><RangeField label="最高等级" value={filters.maxLevel} onChange={(value) => update("maxLevel", value)} max={180} /></div></div>

            <div className="filter-group"><h3>任务门槛</h3><label className="switch-row"><span><b>须弥真言必选</b><small>只保留须弥法宠</small></span><input type="checkbox" checked={filters.requireXumi} onChange={(event) => update("requireXumi", event.target.checked)} /><i /></label><RangeField label="最低速度" value={filters.minSpeed} onChange={(value) => update("minSpeed", value)} /><RangeField label="最低法伤" value={filters.minMagicDamage} onChange={(value) => update("minMagicDamage", value)} /><label className="field"><span>必须包含技能</span><input className="plain-input" placeholder="高魔心, 高法暴" value={filters.requiredSkills.join(",")} onChange={(event) => update("requiredSkills", event.target.value.split(/[,，]/).map((value) => value.trim()).filter(Boolean))} /></label></div>

            <div className="filter-group"><h3>价值要求</h3><RangeField label="最低评分" value={filters.minScore} onChange={(value) => update("minScore", value)} suffix="分" max={100} /><RangeField label="最低低估" value={filters.minUndervalued} onChange={(value) => update("minUndervalued", value)} suffix="%" min={-100} max={90} /></div>

            <button className={`bargain-toggle ${filters.bargainMode ? "active" : ""}`} onClick={() => update("bargainMode", !filters.bargainMode)} aria-pressed={filters.bargainMode}><span>◇</span><div><b>捡漏模式</b><small>自动启用 75分 / 低估12% 门槛</small></div><i>{filters.bargainMode ? "ON" : "OFF"}</i></button>
          </aside>

          <div className="market-panel">
            <div className="market-head"><div><span className="eyebrow">实时结果</span><h2>{filters.bargainMode ? "捡漏候选" : "召唤兽市场"}</h2><p>估价始终使用全部样本；这里可以只看导入或收藏商品。</p></div><div className="market-controls"><div className="view-tabs" aria-label="数据范围"><button className={viewMode === "all" ? "active" : ""} onClick={() => setViewMode("all")}>全部</button><button className={viewMode === "custom" ? "active" : ""} onClick={() => setViewMode("custom")}>我的 {customPets.length}</button><button className={viewMode === "favorites" ? "active" : ""} onClick={() => setViewMode("favorites")}>收藏 {favoriteIds.length}</button></div><label>排序<select aria-label="排序方式" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}><option value="value">性价比优先</option><option value="score">评分优先</option><option value="price-low">价格从低到高</option><option value="price-high">价格从高到低</option><option value="speed">速度优先</option><option value="magicDamage">法伤优先</option></select></label></div></div>

            <div className="pet-table" role="table" aria-label="召唤兽估价列表">
              <div className="table-header" role="row"><span>召唤兽</span><span>核心面板</span><span>挂牌 / 估价</span><span>性价比</span><span>综合评分</span><span /></div>
              {visible.map((item) => {
                const pet = item.listing;
                return <article className="pet-row" role="row" key={pet.id}>
                  <div className="pet-identity"><div className={`pet-avatar cat-${item.classification.primary}`}><span>{pet.model.slice(0, 1)}</span></div><div><div className="pet-name"><strong>{pet.name}</strong>{pet.source === "import" && <i>已导入</i>}<button className={favoriteIds.includes(pet.id) ? "favorite-button active" : "favorite-button"} aria-label={`${favoriteIds.includes(pet.id) ? "取消收藏" : "收藏"} ${pet.name}`} onClick={() => toggleFavorite(pet.id)}>{favoriteIds.includes(pet.id) ? "★" : "☆"}</button></div><span>{pet.model} · {pet.level}级 · {CATEGORY_LABELS[item.classification.primary]}</span><div className="mini-skills">{pet.specialSkills.slice(0, 2).map((skill) => <b key={skill}>{skill}</b>)}{pet.skills.slice(0, 3).map((skill) => <em key={skill}>{skill.replace("高级", "高")}</em>)}</div></div></div>
                  <div className="stat-stack"><span><small>气血</small><b>{pet.stats.hp}</b></span><span><small>攻击</small><b>{pet.stats.attack}</b></span><span><small>法伤</small><b>{pet.stats.magicDamage}</b></span><span><small>速度</small><b>{pet.stats.speed}</b></span></div>
                  <div className="price-stack"><strong>{money(pet.price)}</strong><span>估 {money(item.valuation.estimate)}</span><small>{item.valuation.confidence}置信 · {item.valuation.comparableCount} 个近邻</small></div>
                  <div className={`value-badge ${item.valuation.valueIndex >= 115 ? "hot" : item.valuation.valueIndex < 95 ? "cold" : ""}`}><strong>{item.valuation.valueIndex}</strong><span>性价比指数</span><small>{item.valuation.undervaluedPercent > 0 ? `低估 ${item.valuation.undervaluedPercent}%` : `溢价 ${Math.abs(item.valuation.undervaluedPercent)}%`}</small></div>
                  <ScoreRing value={item.score.total} />
                  <button className="detail-button" onClick={() => setSelected(item)}>详情 <span>→</span></button>
                </article>;
              })}
              {visible.length === 0 && <div className="empty-state"><span>∅</span><h3>没有符合条件的召唤兽</h3><p>试着降低评分、速度或低估比例，或者关闭捡漏模式。</p><button onClick={() => setFilters(DEFAULT_FILTERS)}>清空筛选</button></div>}
            </div>
          </div>
        </section>

        <section className="method-section" id="method"><span className="eyebrow">方法与边界</span><h2>它怎么判断一只宝宝值不值？</h2><div className="method-grid"><article><i>01</i><h3>先识别流派</h3><p>特殊技能优先，结合气血、攻击、防资和技能组识别任务定位，避免须弥和攻宠共用一把尺。</p></article><article><i>02</i><h3>再做规则评分</h3><p>须弥重点看须弥、高魔心、大法、法伤与速度；攻宠则转向攻击、生存、技能组和底子。</p></article><article><i>03</i><h3>最后找同类估价</h3><p>寻找类别、等级、面板和评分接近的商品，用相似度加权中位数估价，减少单个异常价影响。</p></article></div><div className="method-disclaimer"><b>链接读取边界</b><p>链接估价只请求你主动粘贴的藏宝阁官方分享商品公开详情，不携带账号 Cookie、不批量扫描，也不绕过登录或验证码。页面失效或读取受限时请改用手动导入。</p></div></section>
      </main>

      <footer><div className="brand"><span className="brand-mark">灵</span><div><strong>灵兽罗盘</strong><small>买之前，先让数据说话。</small></div></div><span>本工具与网易、梦幻西游及藏宝阁无隶属或合作关系。</span></footer>
      {selected && <DetailPanel item={selected} onClose={() => setSelected(null)} isFavorite={favoriteIds.includes(selected.listing.id)} onToggleFavorite={() => toggleFavorite(selected.listing.id)} onDelete={selected.listing.source === "import" ? () => deleteImported(selected.listing.id) : undefined} />}
      {showImport && <ImportDialog onClose={() => setShowImport(false)} onImport={addImported} />}
    </div>
  );
}
