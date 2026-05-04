import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Database, BarChart3, Wrench, Gauge } from 'lucide-react';

const numberFmt = (v, decimals = 0) =>
  Number(v || 0).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const PIE_CX = 100;
const PIE_CY = 100;
const PIE_R_OUT = 94;
const PIE_R_IN = 50;

function piePolar(cx, cy, r, deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function pieDonutPath(cx, cy, rOut, rIn, d0, d1) {
  const sweep = d1 - d0;
  if (sweep < 0.02) return '';
  const p1 = piePolar(cx, cy, rOut, d0);
  const p2 = piePolar(cx, cy, rOut, d1);
  const p3 = piePolar(cx, cy, rIn, d1);
  const p4 = piePolar(cx, cy, rIn, d0);
  const large = sweep > 180 ? 1 : 0;
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOut} ${rOut} 0 ${large} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rIn} ${rIn} 0 ${large} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

function branchBreakdownRows(branches) {
  if (!branches || typeof branches !== 'object') return [];
  return Object.entries(branches)
    .map(([name, info]) => ({
      name: String(name || '-'),
      sum: Number(info?.sum || 0),
      count: Number(info?.count || 0),
    }))
    .filter((r) => r.sum > 0)
    .sort((a, b) => b.sum - a.sum);
}

/** สี slice — ขยายได้เมื่อมีประเภทจาก Type_Master มากกว่าพาเลต */
const PIE_COLOR_PALETTE = [
  '#eab308',
  '#7c3aed',
  '#2563eb',
  '#14b8a6',
  '#ef4444',
  '#f97316',
  '#ec4899',
  '#22c55e',
  '#f59e0b',
  '#06b6d4',
  '#a855f7',
  '#64748b',
];

function pieSliceColor(index) {
  if (index >= 0 && index < PIE_COLOR_PALETTE.length) return PIE_COLOR_PALETTE[index];
  const hue = (index * 53) % 360;
  return `hsl(${hue} 62% 50%)`;
}

function AnimatedNumber({ value, start, decimals = 0, prefix = '', suffix = '', durationMs = 950 }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!start) return;
    const target = Number(value || 0);
    const startAt = performance.now();
    let rafId = 0;

    const tick = (ts) => {
      const t = Math.min(1, (ts - startAt) / durationMs);
      const eased = 1 - (1 - t) ** 3;
      setDisplay(target * eased);
      if (t < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, start, durationMs]);

  return `${prefix}${numberFmt(display, decimals)}${suffix}`;
}

function BigCard({ title, value, sub, icon: Icon, index = 0, decimals = 0, prefix = '', suffix = '' }) {
  const [counterOn, setCounterOn] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    setCounterOn(false);
    const t = setTimeout(() => setCounterOn(true), 340 + index * 130);
    return () => clearTimeout(t);
  }, [value, index]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1], delay: index * 0.09 }}
      whileHover={{ y: -3, scale: 1.01 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative min-w-0 w-full overflow-hidden rounded-2xl border p-4 md:p-5"
      style={{
        borderColor: 'rgba(37, 99, 235, 0.42)',
        background: 'linear-gradient(180deg, rgba(0,31,77,0.5) 0%, rgba(2,6,23,0.78) 100%)',
        boxShadow: hovered
          ? 'inset 0 1px 0 rgba(255,255,255,0.16), 0 20px 40px rgba(2,6,23,0.55), 0 0 0 1px rgba(96,165,250,0.4), 0 0 22px rgba(56,189,248,0.25)'
          : 'inset 0 1px 0 rgba(255,255,255,0.12), 0 18px 38px rgba(2,6,23,0.5)',
        minHeight: '150px',
        transition: 'box-shadow 260ms ease',
      }}
    >
      <span className="absolute right-3 top-3 rounded-lg border border-blue-300/30 bg-blue-950/40 p-1 text-blue-200">
        <Icon size={12} />
      </span>

      <div className="flex h-full flex-col items-center justify-center text-center">
        <p className="text-[11px] md:text-[12px] font-black uppercase tracking-[0.14em] text-blue-200/95">{title}</p>
        <p
          className="mt-3 min-w-0 text-[26px] md:text-[30px] leading-[1.05] font-black text-white tracking-tight break-words"
          style={{ textShadow: hovered ? '0 0 18px rgba(255,255,255,0.38)' : 'none', transition: 'text-shadow 220ms ease' }}
        >
          <AnimatedNumber value={value} start={counterOn} decimals={decimals} prefix={prefix} suffix={suffix} />
        </p>
        <p
          className="mt-3 max-w-[96%] text-[9px] md:text-[10px] leading-relaxed font-semibold text-slate-300 break-words"
          style={{ textShadow: hovered ? '0 0 10px rgba(148,163,184,0.5)' : 'none', transition: 'text-shadow 220ms ease' }}
        >
          {sub}
        </p>
      </div>
    </motion.div>
  );
}

const BRANCH_CHART_ORDER = ['FK', 'FR', 'FP', 'BP', 'FC', 'FD'];

function sortBranchProfitRows(rows) {
  return [...rows].sort((a, b) => {
    const ia = BRANCH_CHART_ORDER.indexOf(a.branch);
    const ib = BRANCH_CHART_ORDER.indexOf(b.branch);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return String(a.branch).localeCompare(String(b.branch), 'th');
  });
}

function axisMoneyShort(n) {
  const v = Math.abs(Number(n) || 0);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}K`;
  return String(Math.round(v));
}

function BranchProfitComboChart({ salesSummary = [], isSummaryLoading = false }) {
  const barGlowId = useId().replace(/\W/g, '_');
  const rows = useMemo(() => {
    if (!Array.isArray(salesSummary) || salesSummary.length === 0) return [];
    return sortBranchProfitRows(
      salesSummary.map((s) => ({
        branch: String(s.branch ?? '').trim() || '-',
        sales: Number(s.total_sales || 0),
        cost: Number(s.total_cost || 0),
        profit: Number(s.profit || 0),
        pct: Number(s.profit_percent || 0),
      })),
    );
  }, [salesSummary]);

  const [hoverIdx, setHoverIdx] = useState(null);
  const [tip, setTip] = useState({ x: 0, y: 0 });
  const wrapRef = useRef(null);

  const W = 520;
  const H = 340;
  const ml = 64;
  const mr = 54;
  const mt = 40;
  const mb = 58;
  const iw = W - ml - mr;
  const ih = H - mt - mb;
  const baseY = mt + ih;

  const maxProfit = Math.max(...rows.map((r) => r.profit), 0);
  const yMax = Math.max(maxProfit * 1.12, 1);
  const maxPct = Math.max(...rows.map((r) => r.pct), 5) * 1.12;

  const n = Math.max(rows.length, 1);
  const colW = iw / n;
  const barW = Math.min(colW * 0.52, 48);

  const yForProfit = (p) => baseY - (Math.max(0, p) / yMax) * ih;
  const yForPct = (p) => baseY - (Math.max(0, Math.min(p, maxPct)) / maxPct) * ih;

  const tickCount = 4;

  const linePoints = rows.map((r, i) => {
    const cx = ml + (i + 0.5) * colW;
    const cy = yForPct(r.pct);
    return `${cx},${cy}`;
  });
  const linePointsStr = linePoints.join(' ');

  const updateTip = (e) => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  if (isSummaryLoading && rows.length === 0) {
    return (
      <div className="flex min-h-[240px] items-center justify-center text-sm font-semibold text-slate-400">
        กำลังโหลดข้อมูลกำไรตามสาขา…
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 px-4 text-center">
        <p className="text-sm font-bold text-slate-400">ยังไม่มีข้อมูลสรุปยอดขายอะไหล่ตามสาขา</p>
        <p className="max-w-[320px] text-[11px] font-semibold leading-relaxed text-slate-500">
          ใช้ข้อมูลเดียวกับแท็บยอดขายอะไหล่ (ยอดหลังหักส่วนลด − ทุนขาย ต่อสาขา)
        </p>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative w-full px-0.5" onMouseLeave={() => setHoverIdx(null)}>
      <div className="mb-5 flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <h4 className="min-w-0 flex-1 text-left text-[17px] font-black leading-tight tracking-tight text-white sm:text-[19px] md:text-[21px]">
          กำไร (บาท) แยกตามสาขา
        </h4>
        <div className="flex shrink-0 flex-wrap items-center justify-start gap-x-5 gap-y-2 text-[11px] font-bold text-slate-300 sm:justify-end md:text-[12px]">
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3 w-3 shrink-0 rounded-sm bg-emerald-500 shadow-[0_0_10px_rgba(34,197,94,0.55)]" />
            กำไร (บาท)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="relative inline-flex h-3 w-8 items-center">
              <span className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.55)]" />
              <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-200 bg-sky-500" />
            </span>
            อัตรากำไร (%)
          </span>
        </div>
      </div>
      <p className="mb-4 text-[10px] font-semibold leading-relaxed text-slate-500 md:text-[11px]">
        ยอดขายอะไหล่หลังหักส่วนลด − ทุนขาย ต่อสาขา · แท่ง = กำไร · เส้น = % กำไรต่อยอดขาย
      </p>

      <svg
        className="mx-auto block w-full max-w-[520px] select-none"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="กำไรและอัตรากำไรแยกตามสาขา"
      >
        <defs>
          <filter id={barGlowId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2" result="bb" />
            <feMerge>
              <feMergeNode in="bb" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {Array.from({ length: tickCount + 1 }, (_, i) => {
          const y = baseY - (i / tickCount) * ih;
          const lhs = (yMax * i) / tickCount;
          const rhs = (maxPct * i) / tickCount;
          return (
            <g key={`grid-${i}`}>
              <line x1={ml} y1={y} x2={W - mr} y2={y} stroke="rgba(148,163,184,0.18)" strokeDasharray="4 5" strokeWidth="1" />
              <text x={ml - 8} y={y + 4} textAnchor="end" className="fill-slate-500" style={{ fontSize: '10px', fontWeight: 700 }}>
                {axisMoneyShort(lhs)}
              </text>
              <text x={W - mr + 6} y={y + 4} textAnchor="start" className="fill-slate-500" style={{ fontSize: '10px', fontWeight: 700 }}>
                {`${rhs.toFixed(0)}%`}
              </text>
            </g>
          );
        })}

        <text x={ml - 10} y={mt - 10} textAnchor="end" className="fill-slate-400" style={{ fontSize: '9px', fontWeight: 800 }}>
          บาท
        </text>
        <text x={W - mr + 10} y={mt - 10} textAnchor="start" className="fill-slate-400" style={{ fontSize: '9px', fontWeight: 800 }}>
          %
        </text>

        {rows.map((r, i) => {
          const cx = ml + (i + 0.5) * colW;
          const x = cx - barW / 2;
          const y = yForProfit(r.profit);
          const h = baseY - y;
          const hovered = hoverIdx === i;
          return (
            <g key={`bar-col-${i}-${r.branch}`}>
              <rect
                x={ml + i * colW}
                y={mt}
                width={colW}
                height={ih}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={(e) => {
                  setHoverIdx(i);
                  updateTip(e);
                }}
                onMouseMove={(e) => {
                  setHoverIdx(i);
                  updateTip(e);
                }}
              />
              <g
                transform={`translate(${cx}, ${baseY}) scale(${hovered ? 1.05 : 1}) translate(${-cx}, ${-baseY})`}
                style={{ transition: 'transform 0.18s ease-out' }}
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(h, 0)}
                  rx={5}
                  fill="#22c55e"
                  stroke={hovered ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.12)'}
                  strokeWidth={hovered ? 2 : 0.6}
                  filter={hovered ? `url(#${barGlowId})` : undefined}
                  style={{ transition: 'stroke-width 0.18s ease, filter 0.18s ease' }}
                />
              </g>
              <text x={cx} y={baseY + 26} textAnchor="middle" className="fill-slate-200" style={{ fontSize: '12px', fontWeight: 900 }}>
                {r.branch}
              </text>
            </g>
          );
        })}

        {rows.length > 0 && (
          <polyline
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePointsStr}
            style={{ filter: 'drop-shadow(0 0 6px rgba(56,189,248,0.45))' }}
          />
        )}
        {rows.map((r, i) => {
          const cx = ml + (i + 0.5) * colW;
          const cy = yForPct(r.pct);
          return (
            <g key={`pt-${i}-${r.branch}`}>
              <circle cx={cx} cy={cy} r={hoverIdx === i ? 7 : 5} fill="#0ea5e9" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" />
            </g>
          );
        })}
        {rows.map((r, i) => {
          const cx = ml + (i + 0.5) * colW;
          const yb = yForProfit(r.profit);
          const cy = yForPct(r.pct);
          const upper = Math.min(yb, cy);
          const blockY = Math.max(mt + 14, upper - 26);
          return (
            <text
              key={`stack-lbl-${i}-${r.branch}`}
              x={cx}
              y={blockY}
              textAnchor="middle"
              style={{ fontSize: '10px', fontWeight: 900 }}
            >
              <tspan x={cx} className="fill-white">
                {numberFmt(r.profit, 2)}
              </tspan>
              <tspan x={cx} dy="12" className="fill-sky-300" style={{ fontSize: '9px', fontWeight: 900 }}>
                {r.pct.toFixed(2)}%
              </tspan>
            </text>
          );
        })}
      </svg>

      {hoverIdx !== null && rows[hoverIdx] && (() => {
        const r = rows[hoverIdx];
        const mw = 240;
        const left = Math.max(8, Math.min(tip.x + 12, (wrapRef.current?.clientWidth || 400) - mw - 8));
        const top = Math.max(8, Math.min(tip.y + 12, 220));
        return (
          <div
            className="pointer-events-none absolute z-30 rounded-xl border border-slate-500/50 bg-slate-950/95 px-3 py-2.5 text-left shadow-[0_12px_40px_rgba(2,6,23,0.75)] backdrop-blur-sm"
            style={{ left, top, width: mw, maxWidth: 'min(260px, calc(100% - 16px))' }}
          >
            <div className="text-[13px] font-black text-white">สาขา {r.branch}</div>
            <div className="mt-2 space-y-1 border-t border-slate-600/50 pt-2 text-[11px] font-semibold text-slate-300">
              <div className="flex justify-between gap-2">
                <span>ยอดขาย (หักส่วนลด)</span>
                <span className="shrink-0 text-white">{numberFmt(r.sales, 2)} บาท</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>ราคาทุนขาย</span>
                <span className="shrink-0 text-slate-200">{numberFmt(r.cost, 2)} บาท</span>
              </div>
              <div className="flex justify-between gap-2 text-emerald-300">
                <span>กำไร</span>
                <span className="shrink-0 font-black">{numberFmt(r.profit, 2)} บาท</span>
              </div>
              <div className="flex justify-between gap-2 text-sky-300">
                <span>อัตรากำไร</span>
                <span className="shrink-0 font-black">{r.pct.toFixed(2)}%</span>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default function DashboardPage({
  inventorySummary = [],
  typesSummary = [],
  salesTypesSummary = [],
  salesSummary = [],
  isStockLoading = false,
  isSalesTypesLoading = false,
  isSummaryLoading = false,
}) {
  const stockValue = inventorySummary.reduce((sum, x) => sum + Number(x.ford_value || x.total_value || 0), 0);
  const stockItems = inventorySummary.reduce((sum, x) => sum + Number(x.item_count || 0), 0);

  const byTypeTotal = salesTypesSummary.reduce((sum, x) => sum + Number(x.total || 0), 0);
  const byTypeService = salesTypesSummary.reduce((sum, x) => sum + Number(x.service || 0), 0);
  const byTypeStore = salesTypesSummary.reduce((sum, x) => sum + Number(x.storefront || 0), 0);

  const salesTotal = salesSummary.reduce((sum, x) => sum + Number(x.total_sales || 0), 0);
  const salesCost = salesSummary.reduce((sum, x) => sum + Number(x.total_cost || 0), 0);
  const salesProfit = salesSummary.reduce((sum, x) => sum + Number(x.profit || 0), 0);
  const profitPct = salesTotal > 0 ? (salesProfit / salesTotal) * 100 : 0;

  const stockMonth = salesCost > 0 ? stockValue / salesCost : 0;
  // GET /types → Type_Master (name, id) + มูลค่ารวม/รายสาขา — ชื่อบนแผนภูมิ = คอลัมน์ name จาก Type_Master เท่านั้น
  const pieRows = useMemo(
    () =>
      typesSummary
        .map((t) => ({
          id: t.id,
          name: String(t.name ?? '').trim() || '-',
          value: Number(t.total_sum || 0),
          branches: t.branches && typeof t.branches === 'object' ? t.branches : {},
        }))
        .filter((x) => x.value > 0)
        .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'th')),
    [typesSummary],
  );

  const pieTotal = pieRows.reduce((s, r) => s + r.value, 0);
  const pieDataKey = pieRows.map((r) => `${r.name}:${r.value}`).join('|');

  const [pieReveal, setPieReveal] = useState(0);
  useEffect(() => {
    if (pieRows.length === 0 || pieTotal <= 0) {
      setPieReveal(1);
      return;
    }
    setPieReveal(0);
    const startAt = performance.now();
    const durationMs = 1200;
    let raf = 0;
    const tick = (ts) => {
      const t = Math.min(1, (ts - startAt) / durationMs);
      const eased = 1 - (1 - t) ** 2.6;
      setPieReveal(eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pieDataKey, pieTotal]);

  const pieSlices = useMemo(() => {
    if (pieRows.length === 0 || pieTotal <= 0) return [];
    let start = 0;
    return pieRows.map((row, idx) => {
      const v = Number(row.value);
      const deg = (v / pieTotal) * 360;
      const end = start + deg;
      const mid = start + deg / 2;
      const pct = (v / pieTotal) * 100;
      const slice = { ...row, idx, start, end, mid, pct, deg };
      start = end;
      return slice;
    });
  }, [pieRows, pieTotal]);

  const pieGlowFilterId = useId().replace(/\W/g, '_');
  const pieChartRef = useRef(null);
  const [pieBox, setPieBox] = useState({ w: 286, h: 286 });
  const [hoverSliceIdx, setHoverSliceIdx] = useState(null);
  const [pieTooltip, setPieTooltip] = useState({ x: 0, y: 0 });

  useLayoutEffect(() => {
    const el = pieChartRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (cr?.width) setPieBox({ w: cr.width, h: cr.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setHoverSliceIdx(null);
    setPieTooltip({ x: 0, y: 0 });
  }, [pieDataKey]);

  const updatePieTooltipPos = (e) => {
    const el = pieChartRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPieTooltip({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <section
      className="w-full overflow-x-clip px-4 sm:px-6"
      style={{ minHeight: 'calc(100vh - 56px)', display: 'flex', justifyContent: 'center' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full"
        style={{ maxWidth: '1320px', paddingTop: '40px', paddingBottom: '56px' }}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <BigCard
            title="สต็อกคงเหลือ"
            value={stockValue}
            decimals={2}
            prefix="฿"
            sub={`รวม ${numberFmt(stockItems)} รายการ`}
            icon={Database}
            index={0}
          />
          <BigCard
            title="ยอดขายแยกประเภท"
            value={byTypeTotal}
            decimals={2}
            prefix="฿"
            sub={`ศูนย์บริการ ฿${numberFmt(byTypeService, 2)} | หน้าร้าน ฿${numberFmt(byTypeStore, 2)}`}
            icon={BarChart3}
            index={1}
          />
          <BigCard
            title="ยอดขายอะไหล่"
            value={salesTotal}
            decimals={2}
            prefix="฿"
            sub={`กำไรรวม ฿${numberFmt(salesProfit, 2)} (${profitPct.toFixed(2)}%)`}
            icon={Wrench}
            index={2}
          />
          <BigCard
            title="สต็อก MONTH"
            value={stockMonth}
            decimals={2}
            suffix=" เดือน"
            sub={`FORD ฿${numberFmt(stockValue, 2)} | ต้นทุนขาย ฿${numberFmt(salesCost, 2)}`}
            icon={Gauge}
            index={3}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[0.95fr_1.05fr]" style={{ paddingTop: '25px' }}>
          <div
            className="relative min-w-0 w-full overflow-hidden rounded-2xl border"
            style={{
              borderColor: 'rgba(37, 99, 235, 0.42)',
              background: 'linear-gradient(180deg, rgba(0,31,77,0.42) 0%, rgba(2,6,23,0.76) 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 18px 38px rgba(2,6,23,0.45)',
              minHeight: '450px',
            }}
          >
            <div
              className="box-border w-full max-w-full"
              style={{
                paddingTop: 'clamp(24px, 4vw, 44px)',
                paddingBottom: 'clamp(24px, 3.5vw, 40px)',
                paddingLeft: 'clamp(16px, 3vw, 36px)',
                paddingRight: 'clamp(16px, 3vw, 36px)',
              }}
            >
              <BranchProfitComboChart salesSummary={salesSummary} isSummaryLoading={isSummaryLoading} />
            </div>
          </div>
          <div
            className="relative min-w-0 w-full overflow-hidden rounded-2xl border"
            style={{
              borderColor: 'rgba(37, 99, 235, 0.42)',
              background: 'linear-gradient(180deg, rgba(0,31,77,0.42) 0%, rgba(2,6,23,0.76) 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 18px 38px rgba(2,6,23,0.45)',
              minHeight: '450px',
            }}
          >
            <div
              className="box-border w-full max-w-full"
              style={{
                paddingTop: 'clamp(28px, 4.5vw, 52px)',
                paddingBottom: 'clamp(32px, 4vw, 48px)',
                paddingLeft: 'clamp(20px, 3.2vw, 40px)',
                paddingRight: 'clamp(20px, 3.2vw, 40px)',
              }}
            >
              <h3
                className="mb-8 text-center text-[19px] font-black leading-tight tracking-tight text-white sm:text-[21px] md:mb-10 md:text-[24px] lg:text-[27px]"
                style={{ marginTop: 0 }}
              >
                สัดส่วนมูลค่าสต็อกคงเหลือตามประเภทสินค้า
              </h3>
              <div className="mx-auto flex w-full max-w-[920px] flex-col items-center justify-start gap-8 px-2 pb-3 pt-1 sm:px-4 md:flex-row md:justify-center md:gap-10 md:px-6 md:pb-5 md:pt-4 min-h-[420px] md:min-h-[460px]">
                <div className="flex shrink-0 items-center justify-center py-2 pl-1 pr-1 md:py-3 md:pl-2 md:pr-2">
                  <div
                    ref={pieChartRef}
                    className="relative h-[286px] w-[286px] md:h-[324px] md:w-[324px]"
                    onMouseLeave={() => setHoverSliceIdx(null)}
                  >
                    <svg
                      className="absolute inset-0 h-full w-full drop-shadow-[0_8px_20px_rgba(2,6,23,0.45)]"
                      viewBox="0 0 200 200"
                      role="img"
                      aria-label="แผนภูม์สัดส่วนมูลค่าสต็อกตามประเภทสินค้า"
                    >
                      <defs>
                        <filter id={pieGlowFilterId} x="-50%" y="-50%" width="200%" height="200%">
                          <feGaussianBlur stdDeviation="2.5" result="pieBlur" />
                          <feMerge>
                            <feMergeNode in="pieBlur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>
                      <circle cx={PIE_CX} cy={PIE_CY} r={PIE_R_OUT} fill="#0f172a" />
                      {pieSlices.length > 0 &&
                        [...pieSlices.keys()]
                          .sort((a, b) => {
                            if (hoverSliceIdx === null) return a - b;
                            if (a === hoverSliceIdx) return 1;
                            if (b === hoverSliceIdx) return -1;
                            return a - b;
                          })
                          .map((sliceIdx) => {
                            const slice = pieSlices[sliceIdx];
                            const p = Math.min(1, Math.max(0, pieReveal));
                            const endAnim = slice.start + (slice.end - slice.start) * p;
                            const d = pieDonutPath(PIE_CX, PIE_CY, PIE_R_OUT, PIE_R_IN, slice.start, endAnim);
                            if (!d) return null;
                            const hovered = hoverSliceIdx === sliceIdx;
                            const dim = hoverSliceIdx !== null && hoverSliceIdx !== sliceIdx;
                            const color = pieSliceColor(sliceIdx);
                            const scale = hovered ? 1.06 : 1;
                            return (
                              <g
                                key={`slice-${slice.name}-${sliceIdx}`}
                                transform={`translate(${PIE_CX},${PIE_CY}) scale(${scale}) translate(${-PIE_CX},${-PIE_CY})`}
                                style={{ transition: 'transform 0.22s ease-out' }}
                              >
                                <path
                                  d={d}
                                  fill={color}
                                  fillOpacity={dim ? 0.35 : 1}
                                  stroke={hovered ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.12)'}
                                  strokeWidth={hovered ? 2.4 : 0.55}
                                  filter={hovered ? `url(#${pieGlowFilterId})` : undefined}
                                  className="cursor-pointer"
                                  style={{ transition: 'fill-opacity 0.2s ease, stroke 0.2s ease, stroke-width 0.2s ease' }}
                                  onMouseEnter={(e) => {
                                    setHoverSliceIdx(sliceIdx);
                                    updatePieTooltipPos(e);
                                  }}
                                  onMouseMove={(e) => {
                                    setHoverSliceIdx(sliceIdx);
                                    updatePieTooltipPos(e);
                                  }}
                                />
                              </g>
                            );
                          })}
                    </svg>
                    <div className="pointer-events-none absolute inset-[70px] md:inset-[80px] flex flex-col items-center justify-center rounded-full border border-white/10 bg-[#031225] text-center shadow-[inset_0_6px_14px_rgba(255,255,255,0.12)]">
                      <span className="text-[11px] md:text-[12px] font-bold text-slate-300">รวม</span>
                      <span className="mt-1 text-[20px] md:text-[22px] leading-none font-black text-white">{numberFmt(pieTotal, 2)}</span>
                      <span className="mt-1 text-[17px] md:text-[19px] font-black text-slate-200">บาท</span>
                    </div>
                    {pieSlices.map((slice) => {
                      if (slice.pct < 8) return null;
                      const r = 37;
                      const rad = ((slice.mid - 90) * Math.PI) / 180;
                      const x = 50 + r * Math.cos(rad);
                      const y = 50 + r * Math.sin(rad);
                      return (
                        <span
                          key={`pct-${slice.name}-${slice.idx}`}
                          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-white font-black"
                          style={{
                            left: `${x}%`,
                            top: `${y}%`,
                            fontSize: 'clamp(13px,1.6vw,18px)',
                            textShadow: '0 2px 10px rgba(2,6,23,0.65)',
                            opacity: Math.min(1, Math.max(0, (pieReveal - 0.5) / 0.48)),
                          }}
                        >
                          {slice.pct.toFixed(2)}%
                        </span>
                      );
                    })}
                    {hoverSliceIdx !== null && pieSlices[hoverSliceIdx] && (() => {
                      const tipMaxW = Math.min(260, pieBox.w - 16);
                      const tipLeft = Math.max(8, Math.min(pieTooltip.x + 12, pieBox.w - tipMaxW - 8));
                      const tipTop = Math.max(8, Math.min(pieTooltip.y + 12, pieBox.h - 128));
                      return (
                      <div
                        className="pointer-events-none absolute z-30 rounded-xl border border-slate-500/50 bg-slate-950/95 px-3 py-2.5 text-left shadow-[0_12px_40px_rgba(2,6,23,0.75)] backdrop-blur-sm"
                        style={{ left: tipLeft, top: tipTop, maxWidth: tipMaxW, width: tipMaxW }}
                      >
                        {(() => {
                          const s = pieSlices[hoverSliceIdx];
                          const rows = branchBreakdownRows(s.branches);
                          return (
                            <>
                              <div className="text-[13px] font-black text-white">{s.name}</div>
                              <div className="mt-1 text-[12px] font-bold text-slate-200">
                                {numberFmt(s.value, 2)} บาท ({s.pct.toFixed(2)}%)
                              </div>
                              <div className="mt-2 border-t border-slate-600/60 pt-2 text-[11px] font-semibold text-slate-400">
                                แยกตามสาขา
                              </div>
                              {rows.length === 0 ? (
                                <div className="mt-1 text-[11px] text-slate-500">ไม่มีข้อมูลรายสาขา</div>
                              ) : (
                                <ul className="mt-1 max-h-[140px] space-y-1 overflow-y-auto pr-1 text-[11px] leading-snug">
                                  {rows.map((br) => (
                                    <li key={br.name} className="flex justify-between gap-3 text-slate-200">
                                      <span className="min-w-0 shrink font-semibold text-slate-300">{br.name}</span>
                                      <span className="shrink-0 font-bold text-white">{numberFmt(br.sum, 2)}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </>
                          );
                        })()}
                      </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="w-full max-w-[360px] shrink-0 space-y-3 px-2 pb-1 sm:px-3 md:w-auto md:max-w-[400px] md:pl-3 md:pr-6">
                  {pieRows.length === 0 ? (
                    <div className="text-[13px] font-semibold text-slate-400 text-center">ยังไม่มีข้อมูลประเภทสินค้า</div>
                  ) : (
                    pieRows.map((row, idx) => {
                      const pct = pieTotal > 0 ? (row.value / pieTotal) * 100 : 0;
                      return (
                        <motion.div
                          key={`${row.name}-${idx}`}
                          className="flex items-start gap-3 py-1 pr-1 md:pr-0"
                          initial={{ opacity: 0, x: 48 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: 0.48,
                            delay: 0.28 + idx * 0.11,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        >
                          <span
                            className="mt-1 h-4 w-4 shrink-0 rounded-full"
                            style={{ background: pieSliceColor(idx) }}
                          />
                          <div className="min-w-0">
                            <div className="text-[20px] md:text-[22px] leading-none font-black text-slate-100">{row.name}</div>
                            <div className="mt-1 text-[14px] md:text-[15px] font-bold text-slate-200">{numberFmt(row.value, 2)} บาท</div>
                            <div className="text-[12px] md:text-[13px] font-semibold text-slate-400">({pct.toFixed(2)}%)</div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
