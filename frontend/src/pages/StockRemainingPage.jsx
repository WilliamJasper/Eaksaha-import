import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import html2pdf from 'html2pdf.js';
import {
  Database,
  Package,
  Loader2,
  MapPin,
  Boxes,
  Sigma,
  CircleDollarSign,
  ListTree,
  PieChart,
  Search,
  X,
  TrendingUp,
  Building2,
  FileDown,
} from 'lucide-react';
import { motion, useInView } from 'framer-motion';
import Header, { HEADER_NAV_HEIGHT_PX } from '../components/layout/Header';
import { getDashboardNavTabs } from '../config/dashboardNavTabs';
import { BigKpiCard, numberFmt } from '../components/dashboard/BigKpiCard';
import ReportPeriodPicker, { THAI_MONTH_SHORT } from '../components/report/ReportPeriodPicker';

const API_BASE_URL = 'http://localhost:8000';

function formatMoney(n) {
  return Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** HTML สำหรับส่งเข้า html2pdf — พื้นขาว อ่านง่าย */
function buildStockTablePdfHtml({ periodLabel, filterNote, branches, types, formatMoneyFn }) {
  const branchHeader = branches
    .map(
      (b) =>
        `<th style="padding:6px 8px;border:1px solid #bbb;text-align:right;font-size:10px;white-space:nowrap;">${escapeHtml(b)}</th>`
    )
    .join('');
  const rowsHtml = types
    .map((type) => {
      const tds = branches
        .map(
          (b) =>
            `<td style="padding:6px 8px;border:1px solid #ddd;text-align:right;font-size:10px;">${formatMoneyFn(type.branches?.[b]?.sum || 0)}</td>`
        )
        .join('');
      return `<tr>
        <td style="padding:6px 8px;border:1px solid #ddd;font-size:10px;font-weight:600;">${escapeHtml(String(type.name ?? ''))}</td>
        ${tds}
        <td style="padding:6px 8px;border:1px solid #ddd;text-align:right;font-size:10px;font-weight:700;background:#e8f5e9;">${formatMoneyFn(type.total_sum || 0)}</td>
      </tr>`;
    })
    .join('');

  const branchFooters = branches
    .map((b) => {
      const sum = types.reduce((s, t) => s + Number(t.branches?.[b]?.sum || 0), 0);
      return `<td style="padding:6px 8px;border:1px solid #333;text-align:right;font-size:10px;font-weight:700;background:#eee;">${formatMoneyFn(sum)}</td>`;
    })
    .join('');
  const grand = types.reduce((s, t) => s + Number(t.total_sum || 0), 0);

  const filterLine = filterNote
    ? `<p style="font-size:10px;margin:0 0 10px;color:#b45309;">${escapeHtml(filterNote)}</p>`
    : '';

  return `<div style="font-family:'Segoe UI',Tahoma,sans-serif;padding:12px;background:#fff;color:#111;">
  <h1 style="font-size:15px;margin:0 0 4px;font-weight:800;">สรุปสต็อกคงเหลือแยกประเภท</h1>
  <p style="font-size:10px;margin:0 0 4px;color:#333;">งวด ${escapeHtml(periodLabel)}</p>
  ${filterLine}
  <p style="font-size:9px;margin:0 0 12px;color:#666;">EAKSAHA Stock Import System</p>
  <table style="width:100%;border-collapse:collapse;table-layout:auto;">
    <thead>
      <tr style="background:#f0f0f0;">
        <th style="padding:6px 8px;border:1px solid #bbb;text-align:left;font-size:10px;white-space:nowrap;">ชื่อกลุ่ม</th>
        ${branchHeader}
        <th style="padding:6px 8px;border:1px solid #bbb;text-align:right;font-size:10px;background:#d5eed8;white-space:nowrap;">ยอดรวม (Total)</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr>
        <td style="padding:6px 8px;border:1px solid #333;font-size:10px;font-weight:800;background:#eee;">Total</td>
        ${branchFooters}
        <td style="padding:6px 8px;border:1px solid #333;text-align:right;font-size:10px;font-weight:800;background:#c8e6c9;">${formatMoneyFn(grand)}</td>
      </tr>
    </tbody>
  </table>
</div>`;
}

const PIE_CX = 100;
const PIE_CY = 100;
const PIE_R_OUT = 94;
const PIE_R_IN = 50;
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

function pieSliceColor(index) {
  if (index >= 0 && index < PIE_COLOR_PALETTE.length) return PIE_COLOR_PALETTE[index];
  const hue = (index * 53) % 360;
  return `hsl(${hue} 62% 50%)`;
}

/**
 * หน้าสต็อกคงเหลือ — KPI + ตารางสรุปแยกประเภท/สาขา (ดึงข้อมูลจริง)
 */
export default function StockRemainingPage({ onSelectMainTab }) {
  const tabs = useMemo(() => getDashboardNavTabs(), []);

  const handleHeaderTabChange = useCallback(
    (tabId) => {
      if (tabId === 'stock_remaining') return;
      onSelectMainTab?.(tabId);
    },
    [onSelectMainTab]
  );

  const now = new Date();
  const [dashPeriods, setDashPeriods] = useState([]);
  const [dashPeriodsReady, setDashPeriodsReady] = useState(false);
  const [dashPeriodsErr, setDashPeriodsErr] = useState(null);
  const [dashYear, setDashYear] = useState(now.getFullYear());
  const [dashMonth, setDashMonth] = useState(now.getMonth() + 1);

  const [typesSummary, setTypesSummary] = useState([]);
  const [allBranches, setAllBranches] = useState([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState(null);
  const tableSectionRef = useRef(null);
  const chartContentRevealRef = useRef(null);
  const chartContentInView = useInView(chartContentRevealRef, { once: true, amount: 0.2 });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setDashPeriodsErr(null);
      try {
        const res = await axios.get(`${API_BASE_URL}/stock-balance-report-periods`);
        const list = Array.isArray(res.data?.periods) ? res.data.periods : [];
        if (cancelled) return;
        setDashPeriods(list);
        if (list.length > 0) {
          setDashYear(list[0].year);
          setDashMonth(list[0].month);
        }
      } catch (e) {
        if (!cancelled) {
          setDashPeriodsErr(
            e?.response?.data?.detail || e.message || 'โหลดรายการปี–เดือนจากสต็อกไม่สำเร็จ'
          );
        }
      } finally {
        if (!cancelled) setDashPeriodsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleReportYearChange = useCallback(
    (yi) => {
      setDashYear(yi);
      const monthsForYear = dashPeriods
        .filter((p) => p.year === yi)
        .map((p) => p.month)
        .sort((a, b) => a - b);
      setDashMonth((prev) => {
        if (monthsForYear.includes(prev)) return prev;
        return monthsForYear.length ? monthsForYear[0] : prev;
      });
    },
    [dashPeriods]
  );

  useEffect(() => {
    if (!dashPeriodsReady || dashPeriods.length === 0) return;
    const ok = dashPeriods.some((p) => p.year === dashYear && p.month === dashMonth);
    if (!ok) {
      const p0 = dashPeriods[0];
      setDashYear(p0.year);
      setDashMonth(p0.month);
    }
  }, [dashPeriodsReady, dashPeriods, dashYear, dashMonth]);

  const loadStockTable = useCallback(async () => {
    setTableLoading(true);
    const periodParams =
      dashPeriodsReady && dashPeriods.length > 0 ? { year: dashYear, month: dashMonth } : null;
    const q =
      periodParams && periodParams.year != null && periodParams.month != null
        ? { params: { year: periodParams.year, month: periodParams.month } }
        : {};
    try {
      const [typesRes, branchesRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/types`, q),
        axios.get(`${API_BASE_URL}/all-branches`, q),
      ]);
      setTypesSummary(Array.isArray(typesRes.data) ? typesRes.data : []);
      setAllBranches(Array.isArray(branchesRes.data) ? branchesRes.data : []);
    } catch (e) {
      console.error('StockRemainingPage loadStockTable:', e);
      setTypesSummary([]);
      setAllBranches([]);
    } finally {
      setTableLoading(false);
    }
  }, [dashPeriodsReady, dashPeriods.length, dashYear, dashMonth]);

  useEffect(() => {
    if (!dashPeriodsReady) return;
    loadStockTable();
  }, [dashPeriodsReady, loadStockTable]);

  const totalItems = useMemo(
    () => typesSummary.reduce((s, t) => s + Number(t.item_count || 0), 0),
    [typesSummary]
  );
  const totalValue = useMemo(
    () => typesSummary.reduce((s, t) => s + Number(t.total_sum || 0), 0),
    [typesSummary]
  );
  const typeCount = typesSummary.length;

  const typesFiltered = useMemo(() => {
    const q = typeFilter.trim().toLowerCase();
    if (!q) return typesSummary;
    return typesSummary.filter((t) => String(t.name ?? '').toLowerCase().includes(q));
  }, [typesSummary, typeFilter]);

  const grandRowTotalDisplay = useMemo(
    () => typesFiltered.reduce((sum, t) => sum + Number(t.total_sum || 0), 0),
    [typesFiltered]
  );
  const pieRows = useMemo(
    () =>
      typesFiltered
        .map((t) => ({
          id: t.id,
          name: String(t.name ?? '').trim() || '-',
          value: Number(t.total_sum || 0),
          branches: t.branches && typeof t.branches === 'object' ? t.branches : {},
        }))
        .filter((x) => x.value > 0)
        .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'th')),
    [typesFiltered]
  );

  const branchRankings = useMemo(
    () =>
      allBranches
        .map((name) => ({
          name,
          sum: typesFiltered.reduce((s, t) => s + Number(t.branches?.[name]?.sum || 0), 0),
        }))
        .filter((b) => b.sum > 0)
        .sort((a, b) => b.sum - a.sum),
    [allBranches, typesFiltered]
  );

  const periodLabelTh = useMemo(() => {
    const m = THAI_MONTH_SHORT[dashMonth - 1] || String(dashMonth);
    return `${m} ${dashYear}`;
  }, [dashMonth, dashYear]);

  const scrollToTable = useCallback(() => {
    tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const exportStockTablePdf = useCallback(async () => {
    if (pdfBusy || tableLoading || typesFiltered.length === 0 || allBranches.length === 0) return;
    setPdfBusy(true);
    setPdfError(null);
    try {
      const filterNote = typeFilter.trim() ? `กรองชื่อกลุ่ม: ${typeFilter.trim()}` : '';
      const html = buildStockTablePdfHtml({
        periodLabel: periodLabelTh,
        filterNote,
        branches: allBranches,
        types: typesFiltered,
        formatMoneyFn: formatMoney,
      });
      const element = document.createElement('div');
      element.innerHTML = html;

      const opt = {
        margin: [8, 8, 8, 8],
        filename: `stock-remaining-${dashYear}-${String(dashMonth).padStart(2, '0')}.pdf`,
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: true,
          backgroundColor: '#ffffff',
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
      };

      const run = typeof html2pdf === 'function' ? html2pdf : html2pdf?.default;
      if (typeof run !== 'function') throw new Error('html2pdf ไม่พร้อมใช้งาน');
      await run().from(element).set(opt).save();
    } catch (e) {
      console.error('exportStockTablePdf:', e);
      setPdfError(e?.message || String(e) || 'สร้าง PDF ไม่สำเร็จ');
    } finally {
      setPdfBusy(false);
    }
  }, [
    pdfBusy,
    tableLoading,
    typesFiltered,
    allBranches,
    dashYear,
    dashMonth,
    typeFilter,
    periodLabelTh,
  ]);
  const pieTotal = pieRows.reduce((s, r) => s + r.value, 0);
  const topCategorySharePct = useMemo(() => {
    if (pieRows.length === 0 || pieTotal <= 0) return 0;
    return (pieRows[0].value / pieTotal) * 100;
  }, [pieRows, pieTotal]);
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
  }, [pieDataKey, pieTotal, pieRows.length]);

  const pieSlices = useMemo(() => {
    if (pieRows.length === 0 || pieTotal <= 0) return [];
    let start = 0;
    return pieRows.map((row, idx) => {
      const v = Number(row.value);
      const deg = (v / pieTotal) * 360;
      const end = start + deg;
      const mid = start + deg / 2;
      const pct = (v / pieTotal) * 100;
      const item = { ...row, idx, start, end, mid, pct, deg };
      start = end;
      return item;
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
    <div
      className="flex min-h-screen w-full flex-col"
      style={{
        background: `
          radial-gradient(1200px 420px at 50% -100px, rgba(0, 91, 187, 0.35), rgba(0, 0, 0, 0) 60%),
          linear-gradient(180deg, #020b1c 0%, #02050d 35%, #000000 100%)
        `,
        color: 'white',
        fontFamily: "'Inter', 'Outfit', sans-serif",
        overflowX: 'hidden',
      }}
    >
      <Header tabs={tabs} activeTab="stock_remaining" onTabChange={handleHeaderTabChange} />
      <div
        aria-hidden="true"
        className="w-full shrink-0"
        style={{ height: HEADER_NAV_HEIGHT_PX }}
      />

      <main className="box-border flex w-full flex-1 flex-col items-center justify-start px-4 pb-12 pt-6 sm:px-6 sm:pb-14 sm:pt-7 md:px-8 md:pt-8">
        <div className="w-full max-w-[min(1600px,calc(100vw-2rem))] space-y-8 md:space-y-10">
          {/* KPI */}
          <div className="mx-auto w-full max-w-[min(1320px,calc(100vw-2rem))]">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-4">
              <BigKpiCard
                title="รายการสินค้า"
                value={totalItems}
                decimals={0}
                sub={`สรุปจากข้อมูลสต็อก — ${numberFmt(totalItems)} รายการ`}
                icon={Package}
                index={0}
              />
              <BigKpiCard
                title="มูลค่าสต็อกรวม"
                value={totalValue}
                decimals={2}
                prefix="฿"
                sub="มูลค่าตามช่วงรายงานที่เลือก"
                icon={Database}
                index={1}
              />
              <BigKpiCard
                title="ประเภทสินค้า"
                value={typeCount}
                decimals={0}
                sub="จำนวนประเภทที่แสดงในตารางสรุป"
                icon={Boxes}
                index={2}
              />
            </div>
          </div>

          {/* ตารางสรุป — UI ใหม่ */}
          <section
            ref={tableSectionRef}
            className="overflow-hidden rounded-2xl border border-white/10 shadow-[0_24px_56px_rgba(0,0,0,0.5)] backdrop-blur-xl"
            style={{
              background:
                'linear-gradient(165deg, rgba(15,23,42,0.55) 0%, rgba(2,6,23,0.88) 48%, rgba(2,6,23,0.95) 100%)',
              scrollMarginTop: HEADER_NAV_HEIGHT_PX + 12,
            }}
          >
            <div className="flex flex-col gap-4 border-b border-white/10 bg-white/[0.04] px-5 py-5 sm:px-8 sm:py-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
                <div className="min-w-0">
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-200/90">
                      สต็อกคงเหลือ
                    </span>
                  </div>
                  <h2 className="text-xl font-black uppercase italic tracking-tight text-white sm:text-2xl">
                    สรุปสต็อกคงเหลือแยกประเภท
                  </h2>
                  <p className="mt-1 max-w-xl text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/85 sm:text-[11px]">
                    Inventory classification by category & branch
                  </p>
                  {dashPeriodsErr ? (
                    <p className="mt-2 text-xs font-semibold text-amber-400/90">{String(dashPeriodsErr)}</p>
                  ) : null}
                  {pdfError ? (
                    <p className="mt-2 text-xs font-semibold text-red-400/90">{String(pdfError)}</p>
                  ) : null}
                </div>
                <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:items-end">
                  <button
                    type="button"
                    onClick={() => exportStockTablePdf()}
                    disabled={
                      pdfBusy ||
                      tableLoading ||
                      typesFiltered.length === 0 ||
                      allBranches.length === 0 ||
                      !dashPeriodsReady
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2.5 text-[11px] font-black uppercase tracking-widest text-emerald-100 shadow-inner transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:justify-end"
                  >
                    {pdfBusy ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-300" strokeWidth={2.2} aria-hidden />
                    ) : (
                      <FileDown className="h-4 w-4 shrink-0 text-emerald-300" strokeWidth={2.2} aria-hidden />
                    )}
                    ส่งออก PDF
                  </button>
                </div>
              </div>
              {typeFilter.trim() ? (
                <p className="text-[11px] font-bold text-amber-200/90">
                  กรองตารางและแผนภูมิตามคำค้น &ldquo;{typeFilter.trim()}&rdquo; — การ์ด KPI ด้านบนยังเป็นยอดรวมทั้งงวด
                </p>
              ) : null}
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-x-4 sm:gap-y-3">
                  <div className="relative min-w-0 w-full sm:max-w-md sm:flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      strokeWidth={2.2}
                      aria-hidden
                    />
                    <input
                      type="search"
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      placeholder="ค้นหาชื่อกลุ่มสินค้า…"
                      className="w-full rounded-xl border border-white/12 bg-[#020617]/70 py-2.5 pl-10 pr-10 text-sm font-semibold text-white shadow-inner outline-none transition placeholder:text-slate-600 focus:border-sky-400/45 focus:ring-1 focus:ring-sky-500/30"
                      autoComplete="off"
                    />
                    {typeFilter.trim() ? (
                      <button
                        type="button"
                        onClick={() => setTypeFilter('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-white"
                        aria-label="ล้างคำค้น"
                      >
                        <X className="h-4 w-4" strokeWidth={2.2} />
                      </button>
                    ) : null}
                  </div>
                  <ReportPeriodPicker
                    align="start"
                    periods={dashPeriods}
                    periodsReady={dashPeriodsReady}
                    year={dashYear}
                    month={dashMonth}
                    onYearChange={handleReportYearChange}
                    onMonthChange={setDashMonth}
                  />
                </div>
                {typeFilter.trim() ? (
                  <p className="text-[11px] font-bold text-slate-500 sm:text-right">
                    แสดง {typesFiltered.length} จาก {typesSummary.length} กลุ่ม
                  </p>
                ) : null}
              </div>
            </div>

            <div className="relative p-4 sm:p-6 md:p-8">
              {tableLoading ? (
                <div
                  className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-[#020617]/65 backdrop-blur-[2px]"
                  aria-busy="true"
                  aria-live="polite"
                >
                  <div className="flex flex-col items-center gap-3 text-slate-300">
                    <Loader2 className="h-9 w-9 animate-spin text-sky-400" strokeWidth={2.2} />
                    <span className="text-[11px] font-bold uppercase tracking-widest">กำลังโหลดตาราง…</span>
                  </div>
                </div>
              ) : null}

              <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#020617]/40 pb-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <table className="w-full min-w-[980px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#0c1222]/98 text-[11px] uppercase tracking-[0.16em] text-cyan-200/95 shadow-[inset_0_-1px_0_rgba(255,255,255,0.07)]">
                      <th className="sticky left-0 z-20 whitespace-nowrap border-r border-white/10 bg-[#0c1222] py-4 pl-5 pr-4 font-black sm:pl-6">
                        <span className="inline-flex items-center gap-2">
                          <Boxes className="h-3.5 w-3.5 text-sky-400/90" strokeWidth={2.2} aria-hidden />
                          ชื่อกลุ่ม
                        </span>
                      </th>
                      {allBranches.map((branch) => (
                        <th key={branch} className="px-3 py-4 font-black tabular-nums">
                          <div className="flex w-full items-center justify-end gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-300/90" strokeWidth={2.2} aria-hidden />
                            <span>{branch}</span>
                          </div>
                        </th>
                      ))}
                      <th className="sticky right-0 z-20 border-l border-emerald-400/25 bg-emerald-950/95 py-4 pl-4 pr-5 font-black tracking-[0.12em] text-emerald-200/95 sm:pr-7">
                        <div className="flex w-full items-center justify-end gap-2">
                          <CircleDollarSign
                            className="h-4 w-4 shrink-0 text-emerald-300/90"
                            strokeWidth={2.2}
                            aria-hidden
                          />
                          <span className="text-right leading-tight">ยอดรวม (Total)</span>
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {typesSummary.length === 0 ? (
                      <tr>
                        <td
                          colSpan={allBranches.length + 2}
                          className="px-6 py-16 text-center text-slate-500"
                        >
                          <Database className="mx-auto mb-3 h-12 w-12 opacity-40" strokeWidth={1.25} />
                          <p className="text-sm font-bold uppercase tracking-[0.2em]">
                            ยังไม่มีข้อมูลสรุปสต็อก
                          </p>
                          <p className="mt-2 text-xs font-medium text-slate-600">
                            อัปโหลดสต็อกหรือเลือกช่วงรายงานที่มีข้อมูล
                          </p>
                        </td>
                      </tr>
                    ) : typesFiltered.length === 0 ? (
                      <tr>
                        <td
                          colSpan={allBranches.length + 2}
                          className="px-6 py-14 text-center text-slate-500"
                        >
                          <Search className="mx-auto mb-3 h-10 w-10 opacity-35" strokeWidth={1.25} />
                          <p className="text-sm font-bold uppercase tracking-[0.18em] text-slate-400">
                            ไม่พบชื่อกลุ่มที่ตรงกับคำค้น
                          </p>
                          <p className="mt-2 text-xs font-medium text-slate-600">
                            ลองปรับคำค้นหรือกดล้างช่องค้นหา
                          </p>
                        </td>
                      </tr>
                    ) : (
                      <>
                        {typesFiltered.map((type, idx) => (
                          <tr
                            key={`${type.id ?? type.name}-${idx}`}
                            className="border-b border-white/[0.04] transition-colors duration-150 odd:bg-transparent even:bg-white/[0.02] hover:bg-sky-500/[0.07]"
                          >
                            <td className="sticky left-0 z-10 max-w-[14rem] border-r border-white/10 bg-[#0a1120] py-3.5 pl-5 pr-4 sm:max-w-none sm:pl-6">
                              <span className="inline-flex items-center gap-2.5 text-[13px] font-bold uppercase leading-snug tracking-tight text-white sm:text-sm">
                                <Boxes className="h-4 w-4 shrink-0 text-sky-400/90" strokeWidth={2} aria-hidden />
                                {type.name}
                              </span>
                            </td>
                            {allBranches.map((branch) => (
                              <td
                                key={branch}
                                className="px-3 py-3.5 text-right text-[13px] font-semibold tabular-nums text-slate-200 sm:text-sm"
                              >
                                {formatMoney(type.branches?.[branch]?.sum || 0)}
                              </td>
                            ))}
                            <td className="sticky right-0 z-10 border-l border-emerald-500/20 bg-[#0a1e20] py-3.5 pl-4 pr-6 align-middle sm:pr-8">
                              <div className="flex w-full min-w-0 justify-end">
                                <span className="text-[14px] font-black tabular-nums tracking-tight text-emerald-300 sm:text-base">
                                  {formatMoney(type.total_sum || 0)}
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                        <tr className="border-t-2 border-white/15 bg-gradient-to-r from-white/[0.07] via-slate-900/40 to-emerald-950/30">
                          <td className="sticky left-0 z-20 border-r border-white/10 bg-[#0c1222] py-4 pl-5 sm:pl-6">
                            <span className="inline-flex items-center gap-2 text-sm font-black uppercase italic tracking-wider text-white">
                              <Sigma className="h-4 w-4 text-slate-300" strokeWidth={2.2} aria-hidden />
                              Total
                            </span>
                          </td>
                          {allBranches.map((branch) => {
                            const bTotal = typesFiltered.reduce(
                              (sum, t) => sum + Number(t.branches?.[branch]?.sum || 0),
                              0
                            );
                            return (
                              <td
                                key={branch}
                                className="px-3 py-4 text-right text-sm font-black tabular-nums text-white"
                              >
                                {formatMoney(bTotal)}
                              </td>
                            );
                          })}
                          <td className="sticky right-0 z-20 border-l border-emerald-400/35 bg-[#12362f] py-4 pl-4 pr-6 align-middle sm:pr-8">
                            <div className="flex w-full min-w-0 justify-end">
                              <span className="text-base font-black tabular-nums tracking-tight text-emerald-300 sm:text-lg">
                                {formatMoney(grandRowTotalDisplay)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* แผนภูมิวงกลม + แผง insight */}
          <section
            className="overflow-hidden rounded-2xl border border-white/10 shadow-[0_24px_56px_rgba(0,0,0,0.5)] backdrop-blur-xl"
            style={{
              background:
                'linear-gradient(180deg, rgba(0,31,77,0.42) 0%, rgba(2,6,23,0.76) 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 18px 38px rgba(2,6,23,0.45)',
              scrollMarginTop: HEADER_NAV_HEIGHT_PX + 12,
            }}
          >
            <div className="border-b border-white/10 bg-white/[0.04] px-5 py-5 sm:px-8 sm:py-6">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1">
                    <PieChart className="h-3.5 w-3.5 text-violet-300" strokeWidth={2.2} aria-hidden />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-200/90">
                      สัดส่วนมูลค่า
                    </span>
                  </div>
                  <h3 className="text-xl font-black uppercase italic tracking-tight text-white sm:text-2xl">
                    สัดส่วนมูลค่าสต็อกคงเหลือตามประเภทสินค้า
                  </h3>
                  <p className="mt-1 max-w-2xl text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/85 sm:text-[11px]">
                    Inventory value share by category · งวด {periodLabelTh}
                  </p>
                  <p className="mt-2 text-[11px] font-medium leading-relaxed text-slate-500">
                    ชี้ที่แผ่นสีเพื่อดูยอดแยกสาขาใน tooltip — ข้อมูลสอดคล้องกับตารางและช่วงรายงานเดียวกัน
                    {typeFilter.trim() ? ' (เมื่อมีคำค้น แผนภูมิสะท้อนเฉพาะกลุ่มที่ผ่านตัวกรอง)' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={scrollToTable}
                  className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-white/12 bg-black/30 px-3.5 py-2 text-[10px] font-black uppercase tracking-widest text-slate-300 transition hover:border-sky-400/35 hover:text-white lg:self-auto"
                >
                  <ListTree className="h-3.5 w-3.5 text-sky-400" strokeWidth={2.2} aria-hidden />
                  ไปที่ตาราง
                </button>
              </div>
            </div>

            <div className="box-border w-full max-w-full px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10">
              <div
                ref={chartContentRevealRef}
                className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-8 lg:grid-cols-[minmax(260px,380px)_minmax(0,1fr)] lg:items-stretch lg:gap-10"
              >
                <div className="flex min-w-0 flex-col gap-5">
                  <div className="flex shrink-0 justify-center lg:justify-start">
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

                  <div className="w-full shrink-0 border-t border-white/[0.08] pt-5">
                    <motion.p
                      className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500"
                      initial={{ opacity: 0, x: -28 }}
                      animate={
                        chartContentInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -28 }
                      }
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    >
                      คำอธิบายสี (เลเจนด์)
                    </motion.p>
                    <div className="space-y-3">
                      {pieRows.length === 0
                        ? null
                        : pieRows.map((row, idx) => {
                            const pct = pieTotal > 0 ? (row.value / pieTotal) * 100 : 0;
                            return (
                              <motion.div
                                key={`${row.name}-${idx}`}
                                className="flex items-start gap-3 py-1"
                                initial={{ opacity: 0, x: -72 }}
                                animate={
                                  chartContentInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -72 }
                                }
                                transition={{
                                  duration: 0.58,
                                  delay: 0.08 + idx * 0.14,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                              >
                                <span
                                  className="mt-1 h-4 w-4 shrink-0 rounded-full"
                                  style={{ background: pieSliceColor(idx) }}
                                />
                                <div className="min-w-0">
                                  <div className="text-base font-black leading-snug text-slate-100 sm:text-lg">
                                    {row.name}
                                  </div>
                                  <div className="mt-0.5 text-[13px] font-bold tabular-nums text-slate-200 sm:text-sm">
                                    {numberFmt(row.value, 2)} บาท
                                  </div>
                                  <div className="text-[11px] font-semibold text-slate-500 sm:text-xs">
                                    ({pct.toFixed(2)}%)
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                    </div>
                  </div>
                </div>

                <div className="flex min-h-0 min-w-0 flex-col lg:h-full">
                  <motion.div
                    className="flex h-full min-h-0 flex-1 flex-col rounded-xl border border-white/10 bg-[#020617]/55 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-5"
                    aria-label="สรุปเชิงลึกจากข้อมูลเดียวกับแผนภูมิ"
                    initial={{ opacity: 0, y: 18 }}
                    animate={
                      chartContentInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }
                    }
                    transition={{
                      duration: 0.85,
                      delay: 0.32,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <div className="mb-3 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-amber-400" strokeWidth={2.2} aria-hidden />
                      <span className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
                        ภาพรวมด่วน
                      </span>
                    </div>
                    {pieRows.length === 0 ? (
                      <p className="text-[13px] font-semibold text-slate-500">ยังไม่มีข้อมูลประเภทสินค้าสำหรับแผนภูมิ</p>
                    ) : (
                      <div className="flex min-h-0 flex-1 flex-col gap-4">
                        <div className="grid shrink-0 gap-4 sm:grid-cols-2">
                          <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-3.5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                              ประเภทสูงสุด
                            </p>
                            <p className="mt-1 line-clamp-2 text-sm font-black leading-snug text-white">{pieRows[0].name}</p>
                            <p className="mt-1 text-lg font-black tabular-nums text-sky-200">
                              {numberFmt(pieRows[0].value, 2)}{' '}
                              <span className="text-xs font-bold text-slate-400">บาท</span>
                            </p>
                            <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                              {topCategorySharePct.toFixed(2)}% ของมูลค่าในแผนภูมิ
                            </p>
                          </div>
                          <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-3.5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                              ความเพ่งกลุ่ม (อันดับ 1)
                            </p>
                            <p className="mt-1 text-2xl font-black tabular-nums text-violet-200">
                              {topCategorySharePct.toFixed(1)}
                              <span className="text-base font-bold text-slate-500">%</span>
                            </p>
                            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                              สัดส่วนของประเภทที่มูลค่าสูงสุดต่อยอดรวมในแผนภูมิ
                            </p>
                          </div>
                        </div>
                        <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-white/[0.07] bg-white/[0.03] p-3.5">
                          <div className="mb-2 flex shrink-0 items-center gap-2">
                            <Building2 className="h-4 w-4 text-cyan-400/90" strokeWidth={2.2} aria-hidden />
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                              สาขาตามมูลค่ารวม (สูงสุดก่อน)
                            </p>
                          </div>
                          {branchRankings.length === 0 ? (
                            <p className="text-[12px] text-slate-600">ไม่มียอดสาขาในมุมมองนี้</p>
                          ) : (
                            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5 sm:max-h-none">
                              {branchRankings.slice(0, 5).map((b, i) => (
                                <li
                                  key={b.name}
                                  className="flex items-center justify-between gap-3 border-b border-white/[0.04] pb-2 last:border-0 last:pb-0"
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-cyan-500/15 text-[10px] font-black text-cyan-200">
                                      {i + 1}
                                    </span>
                                    <span className="truncate text-[13px] font-bold text-slate-200">{b.name}</span>
                                  </span>
                                  <span className="shrink-0 text-[13px] font-black tabular-nums text-white">
                                    {numberFmt(b.sum, 2)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
