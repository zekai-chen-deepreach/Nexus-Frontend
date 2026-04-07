"use client";

import { useState, useMemo, useRef, useCallback, useEffect } from "react";

/* ------------------------------------------------------------------ */
/*  Icons                                                             */
/* ------------------------------------------------------------------ */

function IconUpload() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function IconQ() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function IconSort({ active, dir }: { active: boolean; dir: "asc" | "desc" }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="inline-block ml-0.5">
      <path d="M5 1L8 4H2L5 1Z" fill={active && dir === "asc" ? "var(--text-primary)" : "var(--text-placeholder)"} />
      <path d="M5 9L2 6H8L5 9Z" fill={active && dir === "desc" ? "var(--text-primary)" : "var(--text-placeholder)"} />
    </svg>
  );
}

function IconArrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function IconChevron({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className={`transition-transform duration-200 ${open ? "" : "rotate-180"}`}>
      <polyline points="18 15 12 9 6 15" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Data                                                              */
/* ------------------------------------------------------------------ */

const criteria = [
  { title: "Image Sharpness", desc: "Checks whether the footage is clear and in focus around the hands. Blurry or out-of-focus frames make it harder to learn precise hand movements.", metric: "sharp_z ≥ −1.5", tag: "QUALITY" },
  { title: "Hand Detection", desc: "Checks whether hands are consistently visible and recognizable. Frames where hands are uncertain or more than two hands are detected are flagged.", metric: "conf ≥ 0.4 · ratio ≥ 0.7", tag: "DETECTION" },
  { title: "Camera Motion", desc: "Checks whether the camera stays steady. Excessive shaking, panning, or sudden repositioning makes footage harder to use for training.", metric: "flow ≤ 100 px/frame", tag: "STABILITY" },
  { title: "Hand Speed", desc: "Checks whether hand movements are smooth and controlled. Overly fast or jerky motions reduce the training value of the footage.", metric: "speed ≤ 3.0 m/s", tag: "DYNAMICS" },
  { title: "Face Detection", desc: "Checks every frame for visible faces. If any face is detected, the video scores zero — footage with visible faces cannot be used for training.", metric: "no face detected", tag: "PRIVACY" },
  { title: "Hand Position", desc: "Checks whether the hands appear within the usable area of the frame. Hands near the edges are often partially cut off or occluded.", metric: "y / H ≤ 0.75", tag: "GEOMETRY" },
];

const lbRows = [
  { overall: 1,  sharpness: 2,  detection: 1,  stability: 3,  dynamics: 2,  duration: null, price: null },
  { overall: 2,  sharpness: 1,  detection: 5,  stability: 1,  dynamics: 4,  duration: null, price: null },
  { overall: 3,  sharpness: 7,  detection: 2,  stability: 2,  dynamics: 1,  duration: null, price: null },
  { overall: 4,  sharpness: 3,  detection: 8,  stability: 6,  dynamics: 3,  duration: null, price: null },
  { overall: 5,  sharpness: 9,  detection: 3,  stability: 4,  dynamics: 7,  duration: null, price: null },
  { overall: 6,  sharpness: 4,  detection: 6,  stability: 9,  dynamics: 5,  duration: null, price: null },
  { overall: 7,  sharpness: 5,  detection: 4,  stability: 7,  dynamics: 11, duration: null, price: null },
  { overall: 8,  sharpness: 11, detection: 7,  stability: 5,  dynamics: 6,  duration: null, price: null },
  { overall: 9,  sharpness: 6,  detection: 12, stability: 8,  dynamics: 9,  duration: null, price: null },
  { overall: 10, sharpness: 8,  detection: 9,  stability: 14, dynamics: 8,  duration: null, price: null },
  { overall: 11, sharpness: 14, detection: 10, stability: 10, dynamics: 10, duration: null, price: null },
  { overall: 12, sharpness: 10, detection: 11, stability: 11, dynamics: 15, duration: null, price: null },
  { overall: 13, sharpness: 12, detection: 15, stability: 12, dynamics: 12, duration: null, price: null },
  { overall: 14, sharpness: 13, detection: 13, stability: 13, dynamics: 13, duration: null, price: null },
  { overall: 15, sharpness: 15, detection: 14, stability: 15, dynamics: 14, duration: null, price: null },
];

type LBKey = "overall" | "sharpness" | "detection" | "stability" | "dynamics" | "duration" | "price";

const lbCols: { key: LBKey; label: string; tip: string }[] = [
  { key: "overall", label: "Overall", tip: "Weighted composite quality score" },
  { key: "sharpness", label: "Sharpness", tip: "Image sharpness (Laplacian Z)" },
  { key: "detection", label: "Detection", tip: "Hand detection confidence" },
  { key: "stability", label: "Stability", tip: "Camera motion score" },
  { key: "dynamics", label: "Dynamics", tip: "Hand speed quality" },
  { key: "duration", label: "Duration (K hrs)", tip: "Total dataset duration in thousands of hours" },
  { key: "price", label: "Price $/hr", tip: "Cost per hour of video data" },
];

const CELL_BG: Record<number, string> = {
  1: "rgba(234,179,8,0.32)",
  2: "rgba(163,163,168,0.28)",
  3: "rgba(217,119,6,0.28)",
};

function rankCellBg(val: number | null): string | undefined {
  if (val !== null && val in CELL_BG) return CELL_BG[val];
  return undefined;
}

function RankTd({ val, small }: { val: number | null; last?: boolean; small?: boolean }) {
  const bg = rankCellBg(val);
  const border = "border-r border-border-faint";
  const px = small ? "px-3" : "px-4";
  if (val === null) {
    return (
      <td className={`${px} py-3 ${border}`}>
        <span className="tt">
          <span className="text-text-placeholder/40 hover:text-text-muted transition-colors cursor-help"><IconQ /></span>
          <span className="tt-content">Pending</span>
        </span>
      </td>
    );
  }
  return (
    <td className={`${px} py-3 ${border}`} style={bg ? { background: bg } : undefined}>
      <span className="font-[var(--font-mono)] text-[13px] text-text-primary tabular-nums">{val}</span>
    </td>
  );
}

/* ------------------------------------------------------------------ */
/*  Filter sidebar panel                                              */
/* ------------------------------------------------------------------ */

/* Collapsible filter section */
function FilterSection({ icon, label, open, toggle, children }: {
  icon: React.ReactNode; label: string; open: boolean; toggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="border-b border-border-faint last:border-b-0">
      <button onClick={toggle} className="w-full flex items-center justify-between px-4 py-3 text-[13px] font-medium text-text-primary hover:bg-surface-primary transition-colors">
        <span className="flex items-center gap-2">{icon}{label}</span>
        <IconChevron open={open} />
      </button>
      {open && <div className="px-4 pb-3">{children}</div>}
    </div>
  );
}

/* Range slider helper */
function RangeFilter({ min, max, value, onChange, prefix, suffix }: {
  min: number; max: number; value: [number, number]; onChange: (v: [number, number]) => void; prefix?: string; suffix?: string;
}) {
  return (
    <div className="space-y-2">
      <input type="range" min={min} max={max} value={value[1]} onChange={(e) => onChange([value[0], Number(e.target.value)])}
        className="w-full h-1 bg-border-medium rounded-none appearance-none cursor-pointer accent-cta-bg" />
      <div className="flex justify-between text-[11px]">
        <span className="text-text-muted">Min<br /><span className="font-[var(--font-mono)] text-text-secondary">{prefix}{value[0]}{suffix}</span></span>
        <span className="text-text-muted text-right">Max<br /><span className="font-[var(--font-mono)] text-text-secondary">{prefix}{value[1]}{suffix}</span></span>
      </div>
    </div>
  );
}

function FilterPanel({ license, setLicense, rankBy, setRankBy, viewAs, setViewAs,
  scoreRange, setScoreRange, priceRange, setPriceRange, durationRange, setDurationRange,
}: {
  license: string; setLicense: (v: string) => void;
  rankBy: string; setRankBy: (v: string) => void;
  viewAs: string; setViewAs: (v: string) => void;
  scoreRange: [number, number]; setScoreRange: (v: [number, number]) => void;
  priceRange: [number, number]; setPriceRange: (v: [number, number]) => void;
  durationRange: [number, number]; setDurationRange: (v: [number, number]) => void;
}) {
  const [o1, s1] = useState(true);
  const [o2, s2] = useState(true);
  const [o3, s3] = useState(true);
  const [o4, s4] = useState(true);
  const [o5, s5] = useState(true);
  const [o6, s6] = useState(true);

  const iconLicense = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
  const iconRank = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>;
  const iconView = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>;
  const iconScore = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg>;
  const iconPrice = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
  const iconDuration = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;

  const tabBtn = (opts: string[], val: string, set: (v: string) => void) => (
    <div className="flex rounded-none border border-border-medium overflow-hidden">
      {opts.map((o) => (
        <button key={o} onClick={() => set(o)}
          className={`flex-1 py-1.5 text-[12px] font-medium transition-colors ${val === o ? "bg-surface-tertiary text-text-primary" : "bg-surface-secondary text-text-muted hover:text-text-secondary"}`}>
          {o === "Ranking" ? <span className="inline-flex items-center gap-1"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="9" y2="18"/></svg>{o}</span> :
           o === "Pareto" ? <span className="inline-flex items-center gap-1"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>{o}</span> :
           o}
        </button>
      ))}
    </div>
  );

  return (
    <div className="border border-border-medium rounded-none bg-surface-secondary shadow-[2px_2px_0px_var(--shadow-color)]">
      <FilterSection icon={iconView} label="View as" open={o1} toggle={() => s1(!o1)}>
        {tabBtn(["Ranking", "Pareto"], viewAs, setViewAs)}
      </FilterSection>
      <FilterSection icon={iconLicense} label="License Type" open={o2} toggle={() => s2(!o2)}>
        <div className="space-y-2">
          {["All", "Open Source", "Proprietary"].map((opt) => (
            <label key={opt} className="flex items-center gap-2.5 cursor-pointer group">
              <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${license === opt ? "border-cta-bg" : "border-border-strong group-hover:border-text-muted"}`}>
                {license === opt && <span className="w-2 h-2 rounded-full bg-cta-bg" />}
              </span>
              <span className="text-[13px] text-text-secondary">{opt}</span>
            </label>
          ))}
        </div>
      </FilterSection>
      <FilterSection icon={iconRank} label="Rank by" open={o3} toggle={() => s3(!o3)}>
        {tabBtn(["Datasets", "Sources"], rankBy, setRankBy)}
      </FilterSection>
      <FilterSection icon={iconScore} label="Score Range" open={o4} toggle={() => s4(!o4)}>
        <RangeFilter min={0} max={100} value={scoreRange} onChange={setScoreRange} />
      </FilterSection>
      <FilterSection icon={iconPrice} label="Price Range" open={o5} toggle={() => s5(!o5)}>
        <RangeFilter min={0} max={100} value={priceRange} onChange={setPriceRange} prefix="$" />
      </FilterSection>
      <FilterSection icon={iconDuration} label="Duration Range" open={o6} toggle={() => s6(!o6)}>
        <RangeFilter min={0} max={50} value={durationRange} onChange={setDurationRange} suffix=" K hrs" />
      </FilterSection>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Pareto frontier chart — lmarena style                             */
/* ------------------------------------------------------------------ */

/* All 15 datasets on the frontier — irregular zigzag */
const frontierPts = [
  { price: 48,   score: 97, label: "Dataset A" },
  { price: 32,   score: 94, label: "Dataset B" },
  { price: 20,   score: 96, label: "Dataset C" },
  { price: 14,   score: 91, label: "Dataset D" },
  { price: 9,    score: 89, label: "Dataset E" },
  { price: 7,    score: 92, label: "Dataset F" },
  { price: 4.5,  score: 86, label: "Dataset G" },
  { price: 3,    score: 83, label: "Dataset H" },
  { price: 2,    score: 85, label: "Dataset I" },
  { price: 1.4,  score: 79, label: "Dataset J" },
  { price: 0.9,  score: 81, label: "Dataset K" },
  { price: 0.6,  score: 75, label: "Dataset L" },
  { price: 0.4,  score: 77, label: "Dataset M" },
  { price: 0.25, score: 70, label: "Dataset N" },
  { price: 0.18, score: 68, label: "Dataset O" },
];

/* Extra scattered points — background noise around the arc */
const scatterPts = [
  { price: 38, score: 91 }, { price: 35, score: 86 }, { price: 28, score: 84 },
  { price: 25, score: 80 }, { price: 20, score: 78 }, { price: 18, score: 82 },
  { price: 16, score: 74 }, { price: 14, score: 80 }, { price: 13, score: 71 },
  { price: 11, score: 77 }, { price: 10, score: 70 }, { price: 9,  score: 74 },
  { price: 7.5,score: 76 }, { price: 7,  score: 68 }, { price: 6.5,score: 72 },
  { price: 6,  score: 65 }, { price: 5,  score: 70 }, { price: 4.5,score: 66 },
  { price: 3.8,score: 74 }, { price: 3.2,score: 68 }, { price: 3,  score: 62 },
  { price: 2.5,score: 71 }, { price: 2.2,score: 65 }, { price: 2,  score: 60 },
  { price: 1.8,score: 70 }, { price: 1.4,score: 63 }, { price: 1.2,score: 58 },
  { price: 1,  score: 66 }, { price: 0.9,score: 60 }, { price: 0.8,score: 55 },
  { price: 0.6,score: 62 }, { price: 0.5,score: 52 }, { price: 0.4,score: 57 },
  { price: 42, score: 89 }, { price: 32, score: 78 }, { price: 17, score: 68 },
  { price: 8,  score: 62 }, { price: 3.5,score: 56 }, { price: 1.1,score: 50 },
  { price: 0.45,score: 46 }, { price: 26, score: 73 }, { price: 6,  score: 58 },
];

function ParetoChart() {
  const W = 600, H = 380, PAD = 52, PADR = 12, PADT = 16, PADB = 48;
  const xTicks = [50, 20, 10, 5, 2, 1, 0.50, 0.20];
  const yTicks = [50, 60, 70, 80, 90, 100];
  const logMin = Math.log10(0.15), logMax = Math.log10(60);
  const yMin = 44, yMax = 102;

  const toX = (price: number) => PAD + ((Math.log10(price) - logMax) / (logMin - logMax)) * (W - PAD - PADR);
  const toY = (score: number) => PADT + ((yMax - score) / (yMax - yMin)) * (H - PADT - PADB);

  // Direct line connecting all frontier points (not step — shows the zigzag)
  const linePath = () => {
    const pts = frontierPts;
    let d = `M ${PAD},${toY(pts[0].score)}`;
    d += ` L ${toX(pts[0].price)},${toY(pts[0].score)}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${toX(pts[i].price)},${toY(pts[i].score)}`;
    }
    d += ` L ${W - PADR},${toY(pts[pts.length - 1].score)}`;
    return d;
  };

  const [hover, setHover] = useState<string | null>(null);

  // Color palette for scatter (muted tones like lmarena)
  const scatterColors = ["#c0bdad", "#b8a88a", "#a0a0a0", "#c4a960", "#d4a07a", "#8ab0a0", "#b07878"];

  return (
    <div className="border border-border-medium bg-surface-secondary shadow-[2px_2px_0px_var(--shadow-color)]">
      <div className="px-5 pt-4 pb-2 border-b border-border-faint">
        <p className="text-[14px] font-semibold text-text-primary">Pareto Frontier</p>
        <p className="text-[12px] text-text-muted">Dataset quality at each price point</p>
      </div>

      <div className="flex">
        {/* Chart */}
        <div className="flex-1 p-4 min-w-0">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
            {/* Y grid */}
            {yTicks.map((v) => (
              <g key={`gy${v}`}>
                <line x1={PAD} y1={toY(v)} x2={W - PADR} y2={toY(v)} stroke="var(--border-faint)" strokeWidth="1" />
                <text x={PAD - 8} y={toY(v) + 4} textAnchor="end" fontSize="10" fill="var(--text-placeholder)">{v}</text>
              </g>
            ))}
            {/* X grid */}
            {xTicks.map((v) => (
              <g key={`gx${v}`}>
                <line x1={toX(v)} y1={PADT} x2={toX(v)} y2={H - PADB} stroke="var(--border-faint)" strokeWidth="1" />
                <text x={toX(v)} y={H - PADB + 16} textAnchor="middle" fontSize="10" fill="var(--text-placeholder)">${v >= 1 ? v : v.toFixed(2)}</text>
              </g>
            ))}
            {/* Axes */}
            <line x1={PAD} y1={PADT} x2={PAD} y2={H - PADB} stroke="var(--border-medium)" strokeWidth="1" />
            <line x1={PAD} y1={H - PADB} x2={W - PADR} y2={H - PADB} stroke="var(--border-medium)" strokeWidth="1" />
            <text x={W / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--text-muted)">Price per hour ($/hr)</text>
            <text x={14} y={H / 2} textAnchor="middle" fontSize="11" fill="var(--text-muted)" transform={`rotate(-90, 14, ${H / 2})`}>Quality Score</text>

            {/* Frontier step-line */}
            <path d={linePath()} fill="none" stroke="#2e7d32" strokeWidth="2.5" strokeLinejoin="round" />

            {/* Scatter points (anonymous) */}
            {scatterPts.map((p, i) => (
              <rect key={`s${i}`} x={toX(p.price) - 4} y={toY(p.score) - 4} width="8" height="8"
                fill={scatterColors[i % scatterColors.length]} opacity="0.7"
                className="hover:opacity-100 transition-opacity cursor-pointer" />
            ))}

            {/* Frontier points — non-hovered first, hovered last for z-order */}
            {frontierPts.filter((p) => p.label !== hover).map((p) => {
              const cx = toX(p.price), cy = toY(p.score);
              return (
                <g key={p.label} onMouseEnter={() => setHover(p.label)} onMouseLeave={() => setHover(null)} className="cursor-pointer">
                  <rect x={cx - 9} y={cy - 9} width="18" height="18" rx="2"
                    fill="var(--surface-secondary)" stroke="#2e7d32" strokeWidth="2" />
                  <text x={cx} y={cy - 14} textAnchor="middle" fontSize="9" fontWeight="500" fill="var(--text-secondary)">
                    {p.label.replace("Dataset ", "")}
                  </text>
                </g>
              );
            })}
            {/* Hovered frontier point rendered last (on top) — pure SVG tooltip */}
            {hover && frontierPts.filter((p) => p.label === hover).map((p) => {
              const cx = toX(p.price), cy = toY(p.score);
              const tipW = 130, tipH = 38;
              const tipX = cx - tipW / 2, tipY = cy + 16;
              return (
                <g key={p.label} onMouseEnter={() => setHover(p.label)} onMouseLeave={() => setHover(null)} className="cursor-pointer">
                  <rect x={cx - 9} y={cy - 9} width="18" height="18" rx="2"
                    fill="var(--surface-secondary)" stroke="#2e7d32" strokeWidth="2.5" />
                  <rect x={tipX} y={tipY} width={tipW} height={tipH} rx="8"
                    fill="var(--surface-sunken)" stroke="var(--border-medium)" strokeWidth="1" />
                  <text x={cx} y={tipY + 15} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--text-primary)">
                    {p.label}
                  </text>
                  <text x={cx} y={tipY + 29} textAnchor="middle" fontSize="10" fill="var(--text-muted)">
                    {p.score} pts · ${p.price}/hr
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right legend */}
        <div className="w-[210px] shrink-0 border-l border-border-faint hidden md:block">
          <div className="px-3 py-3 border-b border-border-faint">
            <p className="text-[12px] font-semibold text-text-primary">Pareto Frontier Datasets</p>
            <p className="text-[10px] text-text-muted">Top performers for their cost</p>
          </div>
          <div className="divide-y divide-border-faint max-h-[320px] overflow-y-auto">
            {frontierPts.map((p, i) => (
              <div key={p.label}
                className={`px-3 py-2 flex items-center justify-between transition-colors cursor-default ${hover === p.label ? "bg-surface-primary" : "hover:bg-surface-primary"}`}
                onMouseEnter={() => setHover(p.label)} onMouseLeave={() => setHover(null)}>
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-text-primary truncate">{p.label}</p>
                  <p className="text-[10px] text-text-placeholder">${p.price}/hr</p>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="font-[var(--font-mono)] text-[13px] font-semibold text-text-primary tabular-nums">{p.score}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


/* ------------------------------------------------------------------ */
/*  Page                                                              */
/* ------------------------------------------------------------------ */

export default function Home() {
  const [drag, setDrag] = useState(false);
  const [sk, setSk] = useState<LBKey>("overall");
  const [sd, setSd] = useState<"asc" | "desc">("asc");

  // Filter states
  const [license, setLicense] = useState("All");
  const [rankBy, setRankBy] = useState("Datasets");
  const [viewAs, setViewAs] = useState("Ranking");
  const [scoreRange, setScoreRange] = useState<[number, number]>([0, 100]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100]);
  const [durationRange, setDurationRange] = useState<[number, number]>([0, 50]);

  // Upload states
  type Scores = { composite: number; sharpness: number; detection: number; face: number; stability: number; speed: number; position: number };
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [queuePosition, setQueuePosition] = useState<number>(0); // 0 = running, >1 = waiting
  const [scores, setScores] = useState<Scores | null>(null);
  const [barsAnimated, setBarsAnimated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // When scores arrive, start bars at 0 then animate to target on next frame
  useEffect(() => {
    if (scores) {
      setBarsAnimated(false);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setBarsAnimated(true));
      });
      return () => cancelAnimationFrame(id);
    } else {
      setBarsAnimated(false);
    }
  }, [scores]);

  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

  const handleFile = useCallback((file: File) => {
    setUploadError(null);
    setScores(null);
    setQueuePosition(0);
    if (file.size > MAX_FILE_SIZE) {
      setUploadError(`File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max 50 MB.`);
      return;
    }
    if (!file.type.startsWith("video/")) {
      setUploadError("Please upload a video file (MP4, AVI, MOV).");
      return;
    }
    setUploadFile(file);
    setProcessing(true);
    setProgress(0);

    // Probe video duration + resolution locally to estimate scoring time
    const estimateAndUpload = async () => {
      let durationSec = 0;
      let pixelCount = 1920 * 1080; // assume 1080p as worst case
      let videoWidth = 0;
      let videoHeight = 0;
      try {
        const url = URL.createObjectURL(file);
        const video = document.createElement("video");
        video.preload = "metadata";
        video.src = url;
        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => reject();
          setTimeout(reject, 3000);
        });
        durationSec = video.duration || 0;
        if (video.videoWidth && video.videoHeight) {
          videoWidth = video.videoWidth;
          videoHeight = video.videoHeight;
          pixelCount = videoWidth * videoHeight;
        }
        URL.revokeObjectURL(url);
      } catch {
        durationSec = file.size / (1024 * 1024) / 0.5;
      }

      // Reject videos above 1080p
      const MAX_PIXELS = 1920 * 1080;
      if (videoWidth && videoHeight && pixelCount > MAX_PIXELS) {
        setProcessing(false);
        setUploadFile(null);
        setUploadError(`Resolution too high (${videoWidth}×${videoHeight}). Max supported is 1080p (1920×1080).`);
        return;
      }

      // Scoring rate empirically measured on g4dn.xlarge:
      //   720p (0.92 MP): ~1.6x realtime
      //   1080p (2.07 MP): ~4.2x realtime
      // Roughly proportional to pixel count: rate ≈ 1.0 + 1.6 * MP
      const megapixels = pixelCount / 1_000_000;
      const baseRate = 1.0 + 1.6 * megapixels;
      const longVideoBonus = durationSec > 15 ? (durationSec - 15) * 0.04 : 0;
      const rate = baseRate + longVideoBonus;
      const estimatedScoringMs = Math.max(10000, durationSec * rate * 1000);

      // Two-step upload: presigned URL → direct PUT to S3 → commit
      let jobId = "";
      try {
        // 1. Get presigned upload URL
        const presignRes = await fetch("/api/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: file.name,
            contentType: file.type || "video/mp4",
          }),
        });
        if (!presignRes.ok) {
          const err = await presignRes.json().catch(() => ({}));
          throw new Error(err.error || `Failed to get upload URL (${presignRes.status})`);
        }
        const { upload_url, s3_key, s3_bucket } = await presignRes.json();

        // 2. PUT the file directly to S3 (bypasses Vercel 4.5 MB body limit)
        const putRes = await fetch(upload_url, {
          method: "PUT",
          headers: { "Content-Type": file.type || "video/mp4" },
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(`Upload to S3 failed (${putRes.status})`);
        }

        // 3. Commit: tell the scoring server to start the job
        const commitRes = await fetch("/api/score/commit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ s3_bucket, s3_key, filename: file.name }),
        });
        if (!commitRes.ok) {
          const err = await commitRes.json().catch(() => ({}));
          throw new Error(err.error || `Failed to start scoring (${commitRes.status})`);
        }
        const submitData = await commitRes.json();
        jobId = submitData.job_id;
        setQueuePosition(submitData.queue_position || 0);
      } catch (e) {
        setProcessing(false);
        setUploadError(e instanceof Error ? e.message : "Failed to submit job.");
        return;
      }

      // Poll status
      let scoringStartTime = 0;
      let scoringInterval: ReturnType<typeof setInterval> | null = null;

      const startScoringRamp = () => {
        if (scoringInterval) return;
        scoringStartTime = Date.now();
        scoringInterval = setInterval(() => {
          const elapsed = Date.now() - scoringStartTime;
          const k = 3;
          const ratio = elapsed / estimatedScoringMs;
          const p = 99 * (1 - Math.exp(-k * ratio));
          setProgress(Math.min(99, Math.round(p)));
        }, 300);
      };

      const stopScoringRamp = () => {
        if (scoringInterval) {
          clearInterval(scoringInterval);
          scoringInterval = null;
        }
      };

      const pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`/api/status/${jobId}`, { cache: "no-store" });
          if (!res.ok) {
            clearInterval(pollInterval);
            stopScoringRamp();
            setProcessing(false);
            setUploadError(`Status check failed (${res.status})`);
            return;
          }
          const data = await res.json();

          if (data.state === "queued") {
            setQueuePosition(data.queue_position || 0);
            stopScoringRamp();
            setProgress(0);
          } else if (data.state === "running") {
            setQueuePosition(0);
            startScoringRamp();
          } else if (data.state === "done") {
            clearInterval(pollInterval);
            stopScoringRamp();
            setQueuePosition(0);
            setProgress(100);
            setTimeout(() => {
              setProcessing(false);
              setScores(data.result as Scores);
            }, 400);
          } else if (data.state === "error") {
            clearInterval(pollInterval);
            stopScoringRamp();
            setProcessing(false);
            setUploadError(data.error || "Scoring failed.");
          }
        } catch {
          // network blip — keep trying
        }
      }, 1000);
    };

    estimateAndUpload();
  }, []);

  const toggle = (k: LBKey) => {
    if (sk === k) setSd(sd === "asc" ? "desc" : "asc");
    else { setSk(k); setSd("asc"); }
  };

  const sorted = useMemo(() => {
    const copy = [...lbRows];
    copy.sort((a, b) => {
      const av = a[sk], bv = b[sk];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return sd === "asc" ? av - bv : bv - av;
    });
    return copy;
  }, [sk, sd]);

  return (
    <div className="flex flex-col min-h-screen">

      {/* NAV */}
      <nav className="fixed top-0 w-full z-50 bg-surface-primary/90 backdrop-blur-md border-b border-border-faint">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-5 h-[52px]">
          <a href="/" className="flex items-center">
            <img src="/nexus-logo.svg" alt="Nexus" style={{ height: 75 }} className="w-auto" />
          </a>
          <div className="flex items-center gap-5">
            {["Criteria", "Demo", "Leaderboard"].map((s) => (
              <a key={s} href={`#${s.toLowerCase()}`} className="text-[13px] text-text-tertiary hover:text-text-primary transition-colors hidden md:inline">
                {s}
              </a>
            ))}
            <a href="#demo" className="btn-cta flex items-center gap-1.5 px-4 py-1.5 rounded-none bg-cta-bg text-cta-text text-[13px] font-medium border border-cta-bg">
              Try it <IconArrow />
            </a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="pt-[68px] pb-14 px-5 bg-surface-primary">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="animate-fade-up opacity-0 stagger-1 text-[2.5rem] md:text-[3.2rem] font-bold leading-[1.1] tracking-[-0.035em] text-text-primary mb-4">
            Ego-Centric Video<br />
            <span className="text-text-muted">Quality Scoring</span>
          </h1>
          <p className="animate-fade-up opacity-0 stagger-2 text-[15px] text-text-tertiary leading-relaxed max-w-md mx-auto mb-8">
            Automated scoring for ego-centric video datasets — sharpness, hand detection, camera stability, and motion quality for robot pretraining.
          </p>
          <div className="animate-fade-up opacity-0 stagger-3 flex items-center justify-center gap-3">
            <a href="#demo" className="btn-cta inline-flex items-center gap-2 px-5 py-2.5 rounded-none bg-cta-bg text-cta-text text-sm font-medium border border-cta-bg">
              Score your video <IconArrow />
            </a>
            <a href="#leaderboard" className="btn-secondary inline-flex items-center gap-2 px-5 py-2.5 rounded-none border border-border-medium text-text-secondary text-sm font-medium bg-surface-secondary">
              Leaderboard
            </a>
          </div>
        </div>
      </header>

      {/* CRITERIA */}
      <section id="criteria" className="py-14 px-5 bg-surface-primary">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl font-semibold tracking-[-0.02em] mb-1 text-text-primary">Scoring Criteria</h2>
          <p className="text-[13px] text-text-tertiary mb-8">Six per-frame quality gates — all must pass (conjunction).</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {criteria.map((c, i) => (
              <div
                key={c.title}
                className={`card-pi rounded-none bg-surface-secondary p-5 cursor-default animate-fade-up opacity-0 stagger-${i + 1}`}
              >
                <span className="inline-block px-2 py-0.5 rounded-none text-[10px] font-semibold uppercase tracking-[0.06em] text-text-muted bg-surface-primary border border-border-faint mb-3">
                  {c.tag}
                </span>
                <h3 className="text-[14px] font-semibold text-text-primary mb-1">{c.title}</h3>
                <p className="text-[12.5px] text-text-tertiary leading-[1.6]">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DEMO */}
      <section id="demo" className="py-14 px-5 bg-surface-primary">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl font-semibold tracking-[-0.02em] mb-1 text-text-primary">Score a Video</h2>
          <p className="text-[13px] text-text-tertiary mb-8">Upload an ego-centric video clip for quality assessment.</p>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Upload */}
            <div className="lg:col-span-3">
              <input ref={fileInputRef} type="file" accept="video/*" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
              <div
                className={`rounded-none border-2 border-dashed min-h-[300px] flex flex-col items-center justify-center gap-3 transition-all cursor-pointer ${
                  drag
                    ? "border-cta-bg bg-surface-tertiary"
                    : "border-border-medium bg-surface-secondary hover:border-border-strong hover:shadow-[3px_3px_0px_var(--shadow-color)]"
                }`}
                onClick={() => !processing && fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault(); setDrag(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFile(f);
                }}
              >
                {processing ? (
                  <>
                    <div className="text-text-muted animate-pulse-slow"><IconUpload /></div>
                    {queuePosition > 0 ? (
                      <>
                        <p className="text-sm font-medium text-text-primary">Waiting in queue</p>
                        <p className="text-[11px] text-text-muted">{uploadFile?.name}</p>
                        <p className="text-[12px] text-text-tertiary mt-1">
                          <span className="font-[var(--font-mono)] font-semibold text-text-primary">{queuePosition}</span>
                          {" "}
                          {queuePosition === 1 ? "video" : "videos"} ahead of you
                        </p>
                        <p className="text-[11px] text-text-placeholder mt-1 italic">Your video will be processed shortly</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-text-primary">Uploading...</p>
                        <p className="text-[11px] text-text-muted">{uploadFile?.name}</p>
                        <div className="w-48 mt-2">
                          <div className="h-1.5 bg-surface-sunken rounded-none overflow-hidden">
                            <div className="h-full bg-cta-bg rounded-none transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
                          </div>
                          <p className="text-[11px] text-text-muted text-center mt-1 font-[var(--font-mono)] tabular-nums">{progress}%</p>
                        </div>
                      </>
                    )}
                  </>
                ) : uploadFile && scores ? (
                  <>
                    <div className="text-accent">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                    </div>
                    <p className="text-sm font-medium text-text-primary">{uploadFile.name}</p>
                    <p className="text-[11px] text-text-muted">{(uploadFile.size / 1024 / 1024).toFixed(1)} MB · Scored</p>
                    <button onClick={(e) => { e.stopPropagation(); setUploadFile(null); setScores(null); setUploadError(null); }}
                      className="btn-secondary mt-2 px-4 py-1.5 rounded-none border border-border-medium text-text-secondary text-[12px] font-medium bg-surface-primary hover:bg-surface-secondary transition-colors">
                      Upload another
                    </button>
                  </>
                ) : (
                  <>
                    <div className={`transition-colors ${drag ? "text-cta-bg" : "text-text-placeholder"}`}><IconUpload /></div>
                    <p className="text-sm text-text-tertiary">Drag & drop a video file</p>
                    <p className="text-[11px] text-text-placeholder">or click to browse · MP4, AVI, MOV · max 50 MB · up to 1080p</p>
                    <button onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                      className="btn-cta mt-2 px-5 py-2 rounded-none bg-cta-bg text-cta-text text-[13px] font-medium border border-cta-bg">
                      Select File
                    </button>
                    {uploadError && (
                      <p className="text-[11px] text-red-600 mt-2">{uploadError}</p>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Score */}
            <div className="lg:col-span-2">
              <div className="card-pi rounded-none bg-surface-secondary min-h-[300px] flex flex-col items-center justify-center gap-4 p-5">
                <div className="relative">
                  <svg width="100" height="100" viewBox="0 0 100 100" className="-rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border-medium)" strokeWidth="5" />
                    {scores && scores.composite > 0 && (
                      <circle cx="50" cy="50" r="40" fill="none"
                        stroke="var(--cta-bg)"
                        strokeWidth="5" strokeLinecap="round"
                        strokeDasharray="251"
                        strokeDashoffset={barsAnimated ? 251 * (1 - scores.composite / 100) : 251}
                        style={{ transition: "stroke-dashoffset 1.5s cubic-bezier(0.2, 0.8, 0.2, 1)" }} />
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-2xl font-bold tabular-nums ${scores ? "text-text-primary" : "text-text-placeholder"}`}>
                      {scores ? scores.composite : "—"}
                    </span>
                    <span className="text-[10px] text-text-muted">/100</span>
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-[11px] font-semibold text-text-secondary uppercase tracking-[0.08em]">Composite Score</p>
                  <p className="text-[11px] text-text-placeholder mt-0.5">
                    {processing ? "Analyzing..." : scores ? "Analysis complete" : "Upload a video to score"}
                  </p>
                  {scores && scores.face === 0 && (
                    <p className="mt-2 text-[13px] font-semibold text-text-primary italic">Human Face Detected!</p>
                  )}
                </div>
                <div className="w-full space-y-2">
                  {[
                    { l: "Sharpness", k: "sharpness" as const },
                    { l: "Detection", k: "detection" as const },
                    { l: "Stability", k: "stability" as const },
                    { l: "Hand Speed", k: "speed" as const },
                    { l: "Position", k: "position" as const },
                  ].map((s) => (
                    <div key={s.l} className="flex items-center gap-2">
                      <span className="text-[11px] text-text-muted w-[68px] text-right">{s.l}</span>
                      <div className="flex-1 h-1.5 bg-surface-sunken rounded-none overflow-hidden">
                        {scores && (
                          <div
                            className="h-full rounded-none bg-cta-bg"
                            style={{
                              width: barsAnimated ? `${scores[s.k]}%` : "0%",
                              transition: "width 1.2s cubic-bezier(0.2, 0.8, 0.2, 1)",
                            }}
                          />
                        )}
                      </div>
                      <span className={`font-[var(--font-mono)] text-[11px] tabular-nums w-6 text-right ${scores ? "text-text-tertiary" : "text-text-placeholder"}`}>
                        {scores ? scores[s.k] : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LEADERBOARD */}
      <section id="leaderboard" className="py-14 px-5 bg-surface-primary">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-xl font-semibold tracking-[-0.02em] mb-2 text-text-primary">Dataset Leaderboard</h2>
          <div className="flex items-center gap-4 text-[12px] text-text-muted mb-4">
            <span className="flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
            <span className="flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.855z"/></svg>
              <span className="tt"><span className="text-text-placeholder hover:text-text-muted cursor-help"><IconQ /></span><span className="tt-content">Coming soon</span></span> evaluations
            </span>
            <span className="flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>
              <span className="tt"><span className="text-text-placeholder hover:text-text-muted cursor-help"><IconQ /></span><span className="tt-content">Coming soon</span></span> datasets
            </span>
          </div>
          <p className="text-[13px] text-text-tertiary mb-5">
            Scroll to the right to see full stats of each dataset &nbsp;
            <span className="inline-flex items-center gap-2 text-[11px] text-text-muted">
              <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-sm" style={{ background: CELL_BG[1] }} /> First Place</span>
              <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-sm" style={{ background: CELL_BG[2] }} /> Second Place</span>
              <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-sm" style={{ background: CELL_BG[3] }} /> Third Place</span>
            </span>
          </p>

          <div className="flex gap-4 items-start">
            {/* Filter sidebar */}
            <div className="hidden lg:block w-[220px] shrink-0">
              <FilterPanel
                license={license} setLicense={setLicense}
                rankBy={rankBy} setRankBy={setRankBy}
                viewAs={viewAs} setViewAs={setViewAs}
                scoreRange={scoreRange} setScoreRange={setScoreRange}
                priceRange={priceRange} setPriceRange={setPriceRange}
                durationRange={durationRange} setDurationRange={setDurationRange}
              />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {viewAs === "Pareto" ? (
                <ParetoChart />
              ) : (<>
              <div className="rounded-none border border-border-medium overflow-hidden shadow-[2px_2px_0px_var(--shadow-color)]">
                <div className="overflow-x-auto bg-surface-secondary">
                  <table className="lb-table w-full text-[13px]">
                    <thead>
                      <tr className="border-b border-border-medium" style={{ background: "var(--surface-tertiary)" }}>
                        <th className="text-left px-4 py-2.5 text-[11px] font-medium text-text-secondary border-r border-border-faint w-[180px] min-w-[180px]">Dataset</th>
                        {lbCols.map((c, ci) => {
                          const isSmall = c.key === "duration" || c.key === "price";
                          return (
                            <th key={c.key} onClick={() => toggle(c.key)} className={`text-left py-2.5 text-[11px] font-medium text-text-secondary cursor-pointer select-none hover:text-text-primary transition-colors whitespace-nowrap border-r border-border-faint ${isSmall ? "px-3 w-[90px]" : "px-4"}`}>
                              <span className="tt">
                                {c.label}<IconSort active={sk === c.key} dir={sd} />
                                <span className="tt-content">{c.tip}</span>
                              </span>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((r, i) => {
                        const keys = ["overall","sharpness","detection","stability","dynamics","duration","price"] as const;
                        return (
                          <tr key={i} className="border-b border-border-faint last:border-b-0" style={{ background: "var(--surface-secondary)" }}>
                            <td className="px-4 py-3 border-r border-border-faint w-[180px] min-w-[180px]">
                              <span className="tt">
                                <span className="text-text-placeholder hover:text-text-muted transition-colors cursor-help"><IconQ /></span>
                                <span className="tt-content">Name TBD — evaluation in progress</span>
                              </span>
                            </td>
                            {keys.map((k, ki) => (
                              <RankTd key={k} val={r[k]} last={ki === keys.length - 1} small={k === "duration" || k === "price"} />
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="text-[11px] text-text-placeholder mt-3 text-center">Nexus v0.1 — evaluations in progress.</p>
              </>)}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-border-faint bg-surface-primary">
        <div className="max-w-5xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/nexus-logo.svg" alt="Nexus" style={{ height: 75 }} className="w-auto" />
            <span className="text-[11px] text-text-muted">&copy; 2026 DeepReach</span>
            <span className="text-[11px] text-border-strong">&middot;</span>
            <span className="text-[10px] text-text-placeholder font-[var(--font-mono)] tracking-wider">v0.1</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
