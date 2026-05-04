import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import html2pdf from 'html2pdf.js';
import { BarChart3, Database, Download } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000';

const money = (v) =>
  Number(v || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const pct = (ratio) => `${(Number(ratio || 0) * 100).toFixed(2)}%`;

function branchSortKey(b) {
  const order = { FK: 0, FR: 1, FP: 2, FPI: 3, PDIนอก: 4, PDI: 5, BP: 6 };
  return [order[b] ?? 50, b];
}

const MONTH_NAMES_TH = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** HTML สำหรับ PDF — กริดหนึ่งหน้า (ซ้ายบน+ขวาบน / ซ้ายล่างสองตาราง / ขวาล่างเปรียบเทียบเต็มสูง) + ตัวหนังสือเข้ม */
function buildDashboardPrintHtml({
  year,
  month,
  typesSummary,
  allBranches,
  salesTypesSummary,
  salesSummary,
  grandSalesTotals,
  stockMonthRows,
  stockMonthGrand,
  monthlyCompare,
  compareYears,
}) {
  const period = `${year}-${String(month).padStart(2, '0')}`;
  const monthNameTh = MONTH_NAMES_TH[month - 1] ?? String(month);
  const printed = new Date().toLocaleString('th-TH');
  const INK = '#000000';
  const INK2 = '#111827';
  const BORDER = '#1f2937';
  const HEAD_BG = '#e5e7eb';
  const Z1 = '#f3f4f6';
  const Z0 = '#ffffff';

  const sectionTitle = (title) => `
    <div style="border-bottom:2px solid ${INK};padding-bottom:3px;margin:0 0 5px 0;">
      <h2 style="margin:0;font-weight:800;color:${INK};font-size:9px;line-height:1.2;">${escapeHtml(title)}</h2>
    </div>`;

  const tw = `width:100%;border-collapse:collapse;font-size:8px;color:${INK};line-height:1.35;border:1px solid ${BORDER};table-layout:fixed;`;
  const cell = `border:1px solid ${BORDER};padding:3px 4px;color:${INK};vertical-align:middle;`;
  const thL = `${cell}text-align:left;font-weight:800;background:${HEAD_BG};font-size:8px;color:${INK};`;
  const thR = `${cell}text-align:right;font-weight:800;background:${HEAD_BG};font-size:8px;color:${INK};`;
  const thC = `${cell}text-align:center;font-weight:800;background:${HEAD_BG};font-size:7.5px;color:${INK};`;
  const tdL = `${cell}text-align:left;font-weight:600;font-size:8px;color:${INK2};`;
  const tdR = `${cell}text-align:right;font-size:8px;color:${INK2};`;
  const tdLast = `${cell}text-align:right;font-weight:700;border-left:1px solid ${BORDER};font-size:8px;color:${INK};`;
  const footL = `${cell}text-align:left;font-weight:900;border-top:2px solid ${INK};background:${Z0};font-size:8px;color:${INK};padding:4px 4px;`;
  const footR = `${cell}text-align:right;font-weight:900;border-top:2px solid ${INK};background:${Z0};font-size:8px;color:${INK};padding:4px 4px;`;
  const footLast = `${cell}text-align:right;font-weight:900;border-top:2px solid ${INK};border-left:1px solid ${BORDER};background:${Z0};font-size:8px;color:${INK};padding:4px 4px;`;
  const zebra = (i) => (i % 2 ? Z1 : Z0);

  let t1 = '';
  if (typesSummary.length > 0 && allBranches.length > 0) {
    const headBranches = allBranches.map((b) => `<th style="${thR}">${escapeHtml(b)}</th>`).join('');
    const body = typesSummary
      .map((type, idx) => {
        const bg = zebra(idx);
        const cells = allBranches
          .map((b) => `<td style="${tdR}background:${bg};">${money(type.branches?.[b]?.sum)}</td>`)
          .join('');
        return `<tr><td style="${tdL}background:${bg};">${escapeHtml(type.name)}</td>${cells}<td style="${tdLast}background:${bg};">${money(type.total_sum)}</td></tr>`;
      })
      .join('');
    const footCells = allBranches
      .map((b) => {
        const bTotal = typesSummary.reduce((sum, t) => sum + (t.branches?.[b]?.sum || 0), 0);
        return `<td style="${footR}">${money(bTotal)}</td>`;
      })
      .join('');
    const grand = typesSummary.reduce((sum, t) => sum + (t.total_sum || 0), 0);
    t1 = `${sectionTitle('สรุปสต็อกคงเหลือแยกประเภท')}
      <table style="${tw}"><thead><tr>
        <th style="${thL}">ชื่อกลุ่ม</th>${headBranches}<th style="${thR}border-left:1px solid ${BORDER};">Total</th>
      </tr></thead><tbody>${body}</tbody><tfoot><tr>
        <td style="${footL}">Total</td>${footCells}<td style="${footLast}">${money(grand)}</td>
      </tr></tfoot></table>`;
  } else {
    t1 = `${sectionTitle('สรุปสต็อกคงเหลือแยกประเภท')}<p style="margin:0;font-size:8px;color:${INK2};">ไม่มีข้อมูล</p>`;
  }

  let t2 = '';
  if (salesTypesSummary.length > 0) {
    const gSvc = salesTypesSummary.reduce((s, t) => s + (t.service || 0), 0);
    const gSf = salesTypesSummary.reduce((s, t) => s + (t.storefront || 0), 0);
    const gTot = salesTypesSummary.reduce((s, t) => s + (t.total || 0), 0);
    const body = salesTypesSummary
      .map((item, idx) => {
        const bg = zebra(idx);
        return `<tr><td style="${tdL}background:${bg};">${escapeHtml(item.branch)}</td>
          <td style="${tdR}background:${bg};">${money(item.service)}</td>
          <td style="${tdR}background:${bg};">${money(item.storefront)}</td>
          <td style="${tdLast}background:${bg};">${money(item.total)}</td></tr>`;
      })
      .join('');
    t2 = `${sectionTitle('ยอดขายแยกประเภท')}
      <table style="${tw}"><thead><tr>
        <th style="${thL}">สาขา</th><th style="${thR}">ขายศูนย์บริการ</th><th style="${thR}">ขายหน้าร้าน</th>
        <th style="${thR}border-left:1px solid ${BORDER};">Total</th>
      </tr></thead><tbody>${body}</tbody><tfoot><tr>
        <td style="${footL}">Total</td><td style="${footR}">${money(gSvc)}</td><td style="${footR}">${money(gSf)}</td><td style="${footLast}">${money(gTot)}</td>
      </tr></tfoot></table>`;
  } else {
    t2 = `${sectionTitle('ยอดขายแยกประเภท')}<p style="margin:0;font-size:8px;color:${INK2};">ไม่มีข้อมูล</p>`;
  }

  let t3 = '';
  if (salesSummary.length > 0) {
    const body = salesSummary
      .map((item, idx) => {
        const bg = zebra(idx);
        return `<tr><td style="${tdL}background:${bg};">${escapeHtml(item.branch)}</td>
          <td style="${tdR}background:${bg};">฿${money(item.total_sales)}</td>
          <td style="${tdR}background:${bg};">฿${money(item.total_cost)}</td>
          <td style="${tdR}background:${bg};">฿${money(item.profit)}</td>
          <td style="${tdR}background:${bg};border-left:1px solid ${BORDER};font-weight:800;">${(item.profit_percent || 0).toFixed(2)}%</td></tr>`;
      })
      .join('');
    t3 = `${sectionTitle('สรุปยอดขายแยกตามสาขา')}
      <table style="${tw}"><thead><tr>
        <th style="${thL}">สาขา</th><th style="${thR}">ยอดขายหักหน้าส่วนลด</th><th style="${thR}">ราคาทุนขาย</th>
        <th style="${thR}">ส่วนต่างกำไร</th><th style="${thR}border-left:1px solid ${BORDER};">%</th>
      </tr></thead><tbody>${body}</tbody><tfoot><tr>
        <td style="${footL}">Total</td>
        <td style="${footR}">฿${money(grandSalesTotals.gs)}</td>
        <td style="${footR}">฿${money(grandSalesTotals.gc)}</td>
        <td style="${footR}">฿${money(grandSalesTotals.gp)}</td>
        <td style="${footLast}">${grandSalesTotals.gpp.toFixed(2)}%</td>
      </tr></tfoot></table>`;
  } else {
    t3 = `${sectionTitle('สรุปยอดขายแยกตามสาขา')}<p style="margin:0;font-size:8px;color:${INK2};">ไม่มีข้อมูล</p>`;
  }

  let t4 = '';
  if (stockMonthRows.length > 0) {
    const body = stockMonthRows
      .map((r, idx) => {
        const bg = zebra(idx);
        return `<tr><td style="${tdL}background:${bg};">${escapeHtml(r.branch)}</td>
          <td style="${tdR}background:${bg};">฿${money(r.sales)}</td>
          <td style="${tdR}background:${bg};">฿${money(r.cost)}</td>
          <td style="${tdR}background:${bg};">฿${money(r.fordStock)}</td>
          <td style="${tdLast}background:${bg};">${pct(r.ratio)}</td></tr>`;
      })
      .join('');
    t4 = `${sectionTitle('สต็อก MONTH แยกแต่ละสาขา')}
      <table style="${tw}"><thead><tr>
        <th style="${thL}">สาขา</th><th style="${thR}">ราคาขาย</th><th style="${thR}">ราคาทุน</th>
        <th style="${thR}">สต็อก FORD</th><th style="${thR}border-left:1px solid ${BORDER};">สต็อก MONTH</th>
      </tr></thead><tbody>${body}</tbody><tfoot><tr>
        <td style="${footL}">Total</td>
        <td style="${footR}">฿${money(stockMonthGrand.sales)}</td>
        <td style="${footR}">฿${money(stockMonthGrand.cost)}</td>
        <td style="${footR}">฿${money(stockMonthGrand.ford)}</td>
        <td style="${footLast}">${pct(stockMonthGrand.ratio)}</td>
      </tr></tfoot></table>`;
  } else {
    t4 = `${sectionTitle('สต็อก MONTH แยกแต่ละสาขา')}<p style="margin:0;font-size:8px;color:${INK2};">ไม่มีข้อมูล</p>`;
  }

  let t5 = '';
  if (monthlyCompare?.rows?.length) {
    const yL = compareYears.left ?? '—';
    const yR = compareYears.right ?? '—';
    const rows = monthlyCompare.rows
      .map((row, idx) => {
        const bg = zebra(idx);
        return `<tr>
          <td style="${tdL}background:${bg};font-size:7.5px;">${escapeHtml(row.month_label)}</td>
          <td style="${tdR}background:${bg};font-size:7.5px;">${money(row.left?.cost)}</td>
          <td style="${tdR}background:${bg};font-size:7.5px;">${money(row.left?.stock)}</td>
          <td style="${tdR}background:${bg};font-size:7.5px;border-right:1px solid ${BORDER};">${pct(row.left?.stock_month_ratio)}</td>
          <td style="${tdR}background:${bg};font-size:7.5px;">${money(row.right?.cost)}</td>
          <td style="${tdR}background:${bg};font-size:7.5px;">${money(row.right?.stock)}</td>
          <td style="${tdR}background:${bg};font-size:7.5px;">${pct(row.right?.stock_month_ratio)}</td>
        </tr>`;
      })
      .join('');
    let foot = '';
    if (monthlyCompare.totals) {
      const t = monthlyCompare.totals;
      foot = `<tfoot><tr>
        <td style="${footL}font-size:8px;">Total</td>
        <td style="${footR}font-size:8px;">${money(t.left?.cost)}</td>
        <td style="${footR}font-size:8px;">${money(t.left?.stock)}</td>
        <td style="${footR}font-size:8px;border-right:1px solid ${BORDER};">${pct(t.left?.stock_month_ratio)}</td>
        <td style="${footR}font-size:8px;">${money(t.right?.cost)}</td>
        <td style="${footR}font-size:8px;">${money(t.right?.stock)}</td>
        <td style="${footR}font-size:8px;">${pct(t.right?.stock_month_ratio)}</td>
      </tr></tfoot>`;
    }
    t5 = `${sectionTitle('เปรียบเทียบรายเดือน (สองปี)')}
      <table style="${tw}font-size:7.5px;">
        <thead><tr>
          <th rowspan="2" style="${thL}vertical-align:middle;width:11%;">เดือน</th>
          <th colspan="3" style="${thC}border-right:1px solid ${BORDER};">Year ${escapeHtml(String(yL))}</th>
          <th colspan="3" style="${thC}">Year ${escapeHtml(String(yR))}</th>
        </tr><tr>
          <th style="${thR}font-size:7px;">ราคาทุนขาย</th><th style="${thR}font-size:7px;">สต็อกคงเหลือ</th>
          <th style="${thR}font-size:7px;border-right:1px solid ${BORDER};">สต็อก MONTH</th>
          <th style="${thR}font-size:7px;">ราคาทุนขาย</th><th style="${thR}font-size:7px;">สต็อกคงเหลือ</th><th style="${thR}font-size:7px;">สต็อก MONTH</th>
        </tr></thead><tbody>${rows}</tbody>${foot}</table>`;
  } else {
    t5 = `${sectionTitle('เปรียบเทียบรายเดือน (สองปี)')}<p style="margin:0;font-size:8px;color:${INK2};">ไม่มีข้อมูล</p>`;
  }

  const grid = `
    <div style="display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto auto auto;gap:7px;align-items:start;width:100%;">
      <div style="grid-column:1;grid-row:1;min-width:0;">${t1}</div>
      <div style="grid-column:2;grid-row:1;min-width:0;">${t2}</div>
      <div style="grid-column:1;grid-row:2;min-width:0;">${t3}</div>
      <div style="grid-column:2;grid-row:2;min-width:0;">${t4}</div>
      <div style="grid-column:1 / -1;grid-row:3;min-width:0;">${t5}</div>
    </div>`;

  const footer = `
    <div style="margin-top:6px;display:flex;justify-content:space-between;padding-top:5px;border-top:1px dashed #9ca3af;">
      <div style="font-size:7px;font-weight:600;color:#374151;">EAKSAHA Stock Import System | Dashboard Summary</div>
      <div style="font-size:7px;font-weight:600;color:#374151;text-align:right;">วันที่พิมพ์: ${escapeHtml(printed)} · งวด ${escapeHtml(period)}</div>
    </div>`;

  const titleLine = `แดชบอร์ดสรุป ประจำเดือน ${monthNameTh} ${year} · EAKSAHA Stock Import System`;
  return `<div style="box-sizing:border-box;padding:6px 12px 10px;font-family:'Sarabun','TH Sarabun New','Segoe UI',sans-serif;background:#fff;width:100%;max-width:190mm;margin:0 auto;-webkit-print-color-adjust:exact;print-color-adjust:exact;">
    <div style="margin:0 0 6px;padding:3px 10px 4px;background:linear-gradient(90deg,#ffffff 0%,#e0f2fe 50%,#bae6fd 100%);border:1px solid #93c5fd;border-radius:4px;">
      <h1 style="margin:0;padding:0;font-size:10px;font-weight:900;color:${INK};letter-spacing:0.02em;line-height:1.25;">${escapeHtml(titleLine)}</h1>
    </div>
    ${grid}
    ${footer}
  </div>`;
}

/**
 * เนื้อหาแดชบอร์ด (สต็อก + ยอดขาย) — เลือกปี·เดือนแถบเดียวกับปุ่มส่งออก PDF
 */
export default function DashboardPage2({
  year,
  month,
  onYearMonthChange,
  periods = [],
  periodsReady = false,
  periodsLoadError = null,
}) {
  const [typesSummary, setTypesSummary] = useState([]);
  const [allBranches, setAllBranches] = useState([]);
  const [salesTypesSummary, setSalesTypesSummary] = useState([]);
  const [salesSummary, setSalesSummary] = useState([]);
  const [inventoryByBranch, setInventoryByBranch] = useState([]);
  const [monthlyCompare, setMonthlyCompare] = useState(null);
  const [compareYears, setCompareYears] = useState({ left: null, right: null });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const selectionValid = useMemo(
    () => periods.some((p) => p.year === year && p.month === month),
    [periods, year, month]
  );

  const yearsFromStock = useMemo(() => {
    const ys = [...new Set(periods.map((p) => p.year))];
    ys.sort((a, b) => b - a);
    return ys;
  }, [periods]);

  const monthsForSelectedYear = useMemo(
    () =>
      [...new Set(periods.filter((p) => p.year === year).map((p) => p.month))].sort((a, b) => a - b),
    [periods, year]
  );

  const onYearSelect = useCallback(
    (e) => {
      const yi = Number(e.target.value);
      const months = [...new Set(periods.filter((p) => p.year === yi).map((p) => p.month))].sort(
        (a, b) => a - b
      );
      const m = months.includes(month) ? month : months[0] ?? month;
      onYearMonthChange(yi, m);
    },
    [periods, month, onYearMonthChange]
  );

  const onMonthSelect = useCallback(
    (e) => {
      onYearMonthChange(year, Number(e.target.value));
    },
    [year, onYearMonthChange]
  );

  useEffect(() => {
    if (!periodsReady || periods.length === 0) return;
    if (!selectionValid) {
      onYearMonthChange(periods[0].year, periods[0].month);
    }
  }, [periodsReady, periods, year, month, selectionValid, onYearMonthChange]);

  const load = useCallback(async () => {
    if (!periodsReady) return;
    if (periods.length === 0) {
      setLoading(false);
      setTypesSummary([]);
      setAllBranches([]);
      setSalesTypesSummary([]);
      setSalesSummary([]);
      setInventoryByBranch([]);
      setMonthlyCompare(null);
      setCompareYears({ left: null, right: null });
      setError(null);
      return;
    }
    if (!selectionValid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const params = { year, month };
    try {
      const { data } = await axios.get(`${API_BASE_URL}/dashboard-period-summary`, { params });
      setTypesSummary(Array.isArray(data?.types) ? data.types : []);
      setAllBranches(Array.isArray(data?.branches_ordered) ? data.branches_ordered : []);
      setSalesTypesSummary(Array.isArray(data?.sales_source_by_branch) ? data.sales_source_by_branch : []);
      setSalesSummary(Array.isArray(data?.sales_by_branch) ? data.sales_by_branch : []);
      setInventoryByBranch(Array.isArray(data?.inventory_by_branch) ? data.inventory_by_branch : []);
      setMonthlyCompare(data?.monthly_compare || null);
      setCompareYears(
        data?.compare_years && typeof data.compare_years.left === 'number'
          ? { left: data.compare_years.left, right: data.compare_years.right }
          : { left: year - 1, right: year }
      );
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.detail || e.message || 'โหลดข้อมูลไม่สำเร็จ');
      setTypesSummary([]);
      setAllBranches([]);
      setSalesTypesSummary([]);
      setSalesSummary([]);
      setInventoryByBranch([]);
      setMonthlyCompare(null);
      setCompareYears({ left: null, right: null });
    } finally {
      setLoading(false);
    }
  }, [year, month, periodsReady, periods, selectionValid]);

  useEffect(() => {
    load();
  }, [load]);

  const grandSalesTotals = useMemo(() => {
    const gs = salesSummary.reduce((s, r) => s + (r.total_sales || 0), 0);
    const gc = salesSummary.reduce((s, r) => s + (r.total_cost || 0), 0);
    const gp = salesSummary.reduce((s, r) => s + (r.profit || 0), 0);
    const gpp = gs > 0 ? (gp / gs) * 100 : 0;
    return { gs, gc, gp, gpp };
  }, [salesSummary]);

  const stockMonthRows = useMemo(() => {
    const invMap = Object.fromEntries(inventoryByBranch.map((i) => [i.branch, i]));
    const salMap = Object.fromEntries(salesSummary.map((s) => [s.branch, s]));
    const keys = new Set([...Object.keys(invMap), ...Object.keys(salMap)]);
    const ordered = [...keys].sort((a, b) => {
      const ka = branchSortKey(a);
      const kb = branchSortKey(b);
      return ka[0] - kb[0] || ka[1].localeCompare(kb[1]);
    });
    return ordered.map((branch) => {
      const inv = invMap[branch] || {};
      const sal = salMap[branch] || {};
      const cost = Number(sal.total_cost || 0);
      const fordStock = Number(inv.ford_value ?? inv.total_value ?? 0);
      const ratio = cost > 0 ? fordStock / cost : 0;
      return {
        branch,
        sales: Number(sal.total_sales || 0),
        cost,
        fordStock,
        ratio,
      };
    });
  }, [inventoryByBranch, salesSummary]);

  const stockMonthGrand = useMemo(() => {
    const sales = stockMonthRows.reduce((s, r) => s + r.sales, 0);
    const cost = stockMonthRows.reduce((s, r) => s + r.cost, 0);
    const ford = stockMonthRows.reduce((s, r) => s + r.fordStock, 0);
    const ratio = cost > 0 ? ford / cost : 0;
    return { sales, cost, ford, ratio };
  }, [stockMonthRows]);

  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState(null);

  const exportDashboardPdf = useCallback(async () => {
    if (pdfBusy) return;
    setPdfError(null);
    setPdfBusy(true);
    try {
      const html = buildDashboardPrintHtml({
        year,
        month,
        typesSummary,
        allBranches,
        salesTypesSummary,
        salesSummary,
        grandSalesTotals,
        stockMonthRows,
        stockMonthGrand,
        monthlyCompare,
        compareYears,
      });
      const element = document.createElement('div');
      element.innerHTML = html;

      const opt = {
        margin: [5, 5, 5, 5],
        filename: `EAKSAHA-dashboard-${year}-${String(month).padStart(2, '0')}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2.25,
          useCORS: true,
          letterRendering: true,
          backgroundColor: '#ffffff',
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
      };

      const run = typeof html2pdf === 'function' ? html2pdf : /** @type {unknown} */ (html2pdf)?.default;
      if (typeof run !== 'function') throw new Error('html2pdf ไม่พร้อมใช้งาน');

      await run().from(element).set(opt).save();
    } catch (e) {
      console.error(e);
      const msg = e?.message || String(e) || 'สร้าง PDF ไม่สำเร็จ';
      setPdfError(msg);
    } finally {
      setPdfBusy(false);
    }
  }, [
    pdfBusy,
    year,
    month,
    typesSummary,
    allBranches,
    salesTypesSummary,
    salesSummary,
    grandSalesTotals,
    stockMonthRows,
    stockMonthGrand,
    monthlyCompare,
    compareYears,
  ]);

  const cardShell = 'rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl';
  const cardHead = 'border-b border-white/10 bg-white/[0.02] px-4 py-3 sm:px-5 sm:py-4';
  const cardBody = 'overflow-x-auto overflow-y-visible p-3 pb-7 sm:p-4 sm:pb-9';

  return (
    <div className="min-w-0 w-full">
      {loading && (
        <div className="mb-3 text-center text-xs font-bold uppercase tracking-widest text-blue-400 sm:text-right">
          กำลังโหลดข้อมูลตาราง…
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
          {String(error)}
        </div>
      )}

      {pdfError && (
        <div className="mb-3 rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-2 text-sm text-red-100">
          {pdfError}
        </div>
      )}

      {periodsLoadError && (
        <div className="mb-3 rounded-xl border border-red-500/35 bg-red-950/35 px-4 py-2 text-xs text-red-100">
          {String(periodsLoadError)}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-x-3 gap-y-2 sm:mt-7 md:mt-8">
        <span className="w-full text-right text-[10px] font-bold uppercase tracking-widest text-slate-500 sm:w-auto">
          แดชบอร์ด · {year}-{String(month).padStart(2, '0')}
        </span>
        <span className="hidden h-4 w-px shrink-0 bg-white/15 sm:block" aria-hidden />
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">งวด</span>
        {!periodsReady ? (
          <span className="text-xs text-slate-400">กำลังโหลดรายการปี–เดือน…</span>
        ) : yearsFromStock.length === 0 ? (
          <span className="max-w-md text-right text-xs text-slate-400 sm:text-left">
            ยังไม่มีข้อมูล report_date ในสต็อก
          </span>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-500" id="dash-year-label">
                ปี
              </span>
              <select
                id="dash-year-select"
                aria-labelledby="dash-year-label"
                value={year}
                onChange={onYearSelect}
                className="rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-bold text-white shadow-inner outline-none focus:ring-2 focus:ring-blue-500/60"
              >
                {yearsFromStock.map((y) => (
                  <option key={y} value={y} className="bg-slate-900 text-white">
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-500" id="dash-month-label">
                เดือน
              </span>
              <select
                id="dash-month-select"
                aria-labelledby="dash-month-label"
                value={month}
                onChange={onMonthSelect}
                disabled={monthsForSelectedYear.length === 0}
                className="min-w-[9.5rem] rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-bold text-white shadow-inner outline-none focus:ring-2 focus:ring-blue-500/60 disabled:opacity-40"
              >
                {monthsForSelectedYear.map((m) => (
                  <option key={m} value={m} className="bg-slate-900 text-white">
                    {MONTH_NAMES_TH[m - 1] ?? m}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        <button
          type="button"
          disabled={pdfBusy}
          onClick={() => void exportDashboardPdf()}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/90 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-900/30 transition hover:bg-emerald-500 disabled:opacity-40"
        >
          <Download className="h-4 w-4 shrink-0" />
          {pdfBusy ? 'กำลังสร้าง PDF…' : 'ส่งออก PDF (หน้าเดียว · รายงานขาว)'}
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 overflow-visible sm:mt-10 lg:grid-cols-2 lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:items-stretch lg:gap-5">
        <div className={`min-w-0 w-full lg:col-start-1 lg:row-start-1 ${cardShell}`}>
            <div className={cardHead}>
              <div>
                <h3 className="text-lg font-black italic uppercase sm:text-xl">สรุปสต็อกคงเหลือแยกประเภท</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 opacity-60">
                  Inventory by Category & Branch
                </p>
              </div>
            </div>
            <div className={cardBody}>
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/5 bg-white/[0.02]">
                    <th className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-blue-400 sm:px-4 sm:text-[11px]">
                      ชื่อกลุ่ม
                    </th>
                    {allBranches.map((branch) => (
                      <th
                        key={branch}
                        className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-blue-400 sm:px-3 sm:text-[11px]"
                      >
                        {branch}
                      </th>
                    ))}
                    <th className="px-3 py-2 text-right text-[10px] font-black uppercase tracking-widest text-indigo-400 sm:px-4 sm:text-[11px]">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {typesSummary.length > 0 ? (
                    <>
                      {typesSummary.map((type, idx) => (
                        <tr key={type.id ?? idx} className="group transition-all hover:bg-white/[0.02]">
                          <td className="px-3 py-2 sm:px-4 sm:py-2.5">
                            <span className="font-black uppercase tracking-tight text-white">{type.name}</span>
                          </td>
                          {allBranches.map((branch) => (
                            <td key={branch} className="px-2 py-2 text-right sm:px-3 sm:py-2.5">
                              <span className="font-bold text-slate-300">{money(type.branches?.[branch]?.sum)}</span>
                            </td>
                          ))}
                          <td className="bg-white/[0.02] px-3 py-2 text-right sm:px-4 sm:py-2.5">
                            <span className="font-black italic text-emerald-400">{money(type.total_sum)}</span>
                          </td>
                        </tr>
                      ))}
                      <tr className="border-t-2 border-white/20 bg-white/[0.05] align-middle [&_td]:align-middle">
                        <td className="px-3 pt-4 pb-6 sm:px-4 sm:pt-5 sm:pb-7">
                          <span className="text-base font-black uppercase italic leading-normal text-white">
                            Total
                          </span>
                        </td>
                        {allBranches.map((branch) => {
                          const bTotal = typesSummary.reduce(
                            (sum, t) => sum + (t.branches?.[branch]?.sum || 0),
                            0
                          );
                          return (
                            <td key={branch} className="px-2 pt-4 pb-6 text-right sm:px-3 sm:pt-5 sm:pb-7">
                              <span className="font-black leading-normal text-white">{money(bTotal)}</span>
                            </td>
                          );
                        })}
                        <td className="px-3 pt-4 pb-6 text-right sm:px-4 sm:pt-5 sm:pb-7">
                          <span className="text-base font-black italic leading-normal text-emerald-400">
                            {money(typesSummary.reduce((sum, t) => sum + (t.total_sum || 0), 0))}
                          </span>
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td
                        colSpan={Math.max(allBranches.length + 2, 2)}
                        className="px-4 py-16 text-center opacity-40"
                      >
                        <Database size={48} className="mx-auto mb-4" />
                        <p className="text-sm font-bold uppercase tracking-widest">ยังไม่มีข้อมูลสรุปสต็อก</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
        </div>

        <div className={`min-w-0 w-full lg:col-start-2 lg:row-start-1 ${cardShell}`}>
            <div className={cardHead}>
              <div>
                <h3 className="text-lg font-black italic uppercase sm:text-xl">ยอดขายแยกประเภท</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 opacity-60">
                  Sales by Source & Branch
                </p>
              </div>
            </div>
            <div className={cardBody}>
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/5 bg-white/[0.02]">
                    <th className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-purple-400 sm:px-4 sm:text-[11px]">
                      สาขา
                    </th>
                    <th className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-purple-400 sm:px-3 sm:text-[11px]">
                      ขายศูนย์บริการ
                    </th>
                    <th className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-purple-400 sm:px-3 sm:text-[11px]">
                      ขายหน้าร้าน
                    </th>
                    <th className="px-3 py-2 text-right text-[10px] font-black uppercase tracking-widest text-indigo-400 sm:px-4 sm:text-[11px]">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {salesTypesSummary.length > 0 ? (
                    <>
                      {salesTypesSummary.map((item, idx) => (
                        <tr key={idx} className="group transition-all hover:bg-white/[0.02]">
                          <td className="px-3 py-2 sm:px-4 sm:py-2.5">
                            <span className="font-black uppercase text-white">{item.branch}</span>
                          </td>
                          <td className="px-2 py-2 text-right sm:px-3 sm:py-2.5">
                            <span className="font-bold text-slate-300">{money(item.service)}</span>
                          </td>
                          <td className="px-2 py-2 text-right sm:px-3 sm:py-2.5">
                            <span className="font-bold text-slate-300">{money(item.storefront)}</span>
                          </td>
                          <td className="bg-white/[0.01] px-3 py-2 text-right sm:px-4 sm:py-2.5">
                            <span className="font-black italic text-white">{money(item.total)}</span>
                          </td>
                        </tr>
                      ))}
                      <tr className="border-t-2 border-white/20 bg-white/[0.08] align-middle [&_td]:align-middle">
                        <td className="px-3 pt-4 pb-6 sm:px-4 sm:pt-5 sm:pb-7">
                          <span className="text-base font-black uppercase italic leading-normal text-white">
                            Total
                          </span>
                        </td>
                        <td className="px-2 pt-4 pb-6 text-right sm:px-3 sm:pt-5 sm:pb-7">
                          <span className="font-black leading-normal text-white">
                            {money(salesTypesSummary.reduce((s, t) => s + (t.service || 0), 0))}
                          </span>
                        </td>
                        <td className="px-2 pt-4 pb-6 text-right sm:px-3 sm:pt-5 sm:pb-7">
                          <span className="font-black leading-normal text-white">
                            {money(salesTypesSummary.reduce((s, t) => s + (t.storefront || 0), 0))}
                          </span>
                        </td>
                        <td className="px-3 pt-4 pb-6 text-right sm:px-4 sm:pt-5 sm:pb-7">
                          <span className="text-lg font-black italic leading-normal text-indigo-400">
                            {money(salesTypesSummary.reduce((s, t) => s + (t.total || 0), 0))}
                          </span>
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-16 text-center opacity-40">
                        <BarChart3 size={48} className="mx-auto mb-4" />
                        <p className="text-sm font-bold uppercase tracking-widest">ยังไม่มีข้อมูลยอดขายแยกประเภท</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
        </div>

        <div className={`min-w-0 w-full lg:col-start-1 lg:row-start-2 ${cardShell}`}>
              <div className={cardHead}>
                <div>
                  <h3 className="text-lg font-black italic uppercase sm:text-xl">สรุปยอดขายแยกตามสาขา</h3>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 opacity-60">
                    Spare parts sales · margin
                  </p>
                </div>
              </div>
              <div className={cardBody}>
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/[0.02]">
                      <th className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-blue-400 sm:px-4 sm:text-[11px]">
                        สาขา
                      </th>
                      <th className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-blue-400 sm:px-3 sm:text-[11px]">
                        ยอดขายหักหน้าส่วนลด
                      </th>
                      <th className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-blue-400 sm:px-3 sm:text-[11px]">
                        ราคาทุนขาย
                      </th>
                      <th className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-emerald-400 sm:px-3 sm:text-[11px]">
                        ส่วนต่างกำไร
                      </th>
                      <th className="px-3 py-2 text-center text-[10px] font-black uppercase tracking-widest text-indigo-400 sm:px-4 sm:text-[11px]">
                        %
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {salesSummary.length > 0 ? (
                      <>
                        {salesSummary.map((item, index) => (
                          <tr key={index} className="group transition-all hover:bg-white/[0.02]">
                            <td className="px-3 py-2 sm:px-4 sm:py-2.5">
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-1 rounded-full bg-blue-600 transition-all group-hover:h-7" />
                                <span className="font-black uppercase text-white">{item.branch}</span>
                              </div>
                            </td>
                            <td className="px-2 py-2 text-right sm:px-3 sm:py-2.5">
                              <span className="font-bold text-slate-300">฿{money(item.total_sales)}</span>
                            </td>
                            <td className="px-2 py-2 text-right sm:px-3 sm:py-2.5">
                              <span className="font-bold text-slate-400">฿{money(item.total_cost)}</span>
                            </td>
                            <td className="px-2 py-2 text-right sm:px-3 sm:py-2.5">
                              <span className="font-black italic text-emerald-400">฿{money(item.profit)}</span>
                            </td>
                            <td className="px-3 py-2 text-center sm:px-4 sm:py-2.5">
                              <div className="inline-flex items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1">
                                <span className="text-xs font-black text-indigo-400">
                                  {(item.profit_percent || 0).toFixed(2)}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                        <tr className="border-t-2 border-white/20 bg-white/[0.05] align-middle [&_td]:align-middle">
                          <td className="px-3 pt-4 pb-6 sm:px-4 sm:pt-5 sm:pb-7">
                            <span className="text-base font-black uppercase italic leading-normal text-white">
                              Total
                            </span>
                          </td>
                          <td className="px-2 pt-4 pb-6 text-right sm:px-3 sm:pt-5 sm:pb-7">
                            <span className="font-black leading-normal text-white">
                              ฿{money(grandSalesTotals.gs)}
                            </span>
                          </td>
                          <td className="px-2 pt-4 pb-6 text-right sm:px-3 sm:pt-5 sm:pb-7">
                            <span className="font-black leading-normal text-slate-300">
                              ฿{money(grandSalesTotals.gc)}
                            </span>
                          </td>
                          <td className="px-2 pt-4 pb-6 text-right sm:px-3 sm:pt-5 sm:pb-7">
                            <span className="font-black italic leading-normal text-emerald-400">
                              ฿{money(grandSalesTotals.gp)}
                            </span>
                          </td>
                          <td className="px-3 pt-4 pb-6 text-center sm:px-4 sm:pt-5 sm:pb-7">
                            <div className="inline-flex items-center justify-center rounded-xl border border-indigo-400 bg-indigo-600 px-4 py-2 shadow-lg shadow-indigo-500/30">
                              <span className="text-xs font-black leading-normal text-white">
                                {grandSalesTotals.gpp.toFixed(2)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      </>
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 text-center">
                          <div className="flex flex-col items-center opacity-40">
                            <BarChart3 size={48} className="mb-4" />
                            <p className="text-sm font-bold uppercase tracking-widest">ไม่พบข้อมูลในขณะนี้</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
        </div>

        <div className={`min-w-0 w-full lg:col-start-2 lg:row-start-2 lg:flex lg:min-h-0 lg:flex-col ${cardShell}`}>
              <div className={cardHead}>
                <div>
                  <h3 className="text-lg font-black italic uppercase sm:text-xl">สต็อก MONTH แยกแต่ละสาขา</h3>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 opacity-60">
                    Stock value / COGS · เดือนที่เลือก
                  </p>
                </div>
              </div>
              <div className={`${cardBody} min-h-0 flex-1`}>
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/[0.02]">
                      <th className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-300 sm:px-4 sm:text-[11px]">
                        สาขา
                      </th>
                      <th className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-slate-300 sm:px-3 sm:text-[11px]">
                        ราคาขาย
                      </th>
                      <th className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-slate-300 sm:px-3 sm:text-[11px]">
                        ราคาทุน
                      </th>
                      <th className="px-2 py-2 text-right text-[10px] font-black uppercase tracking-widest text-emerald-400 sm:px-3 sm:text-[11px]">
                        สต็อก FORD
                      </th>
                      <th className="px-3 py-2 text-right text-[10px] font-black uppercase tracking-widest text-indigo-400 sm:px-4 sm:text-[11px]">
                        สต็อก MONTH
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {stockMonthRows.length > 0 ? (
                      <>
                        {stockMonthRows.map((r) => (
                          <tr key={r.branch} className="hover:bg-white/[0.02]">
                            <td className="px-3 py-2 font-black uppercase text-white sm:px-4 sm:py-2.5">
                              {r.branch}
                            </td>
                            <td className="px-2 py-2 text-right sm:px-3 sm:py-2.5">฿{money(r.sales)}</td>
                            <td className="px-2 py-2 text-right sm:px-3 sm:py-2.5">฿{money(r.cost)}</td>
                            <td className="px-2 py-2 text-right sm:px-3 sm:py-2.5">฿{money(r.fordStock)}</td>
                            <td className="px-3 py-2 text-right font-bold text-indigo-300 sm:px-4 sm:py-2.5">
                              {pct(r.ratio)}
                            </td>
                          </tr>
                        ))}
                        <tr className="border-t-2 border-white/20 bg-white/[0.05] align-middle [&_td]:align-middle">
                          <td className="px-3 pt-4 pb-6 font-black uppercase italic leading-normal text-white sm:px-4 sm:pt-5 sm:pb-7">
                            Total
                          </td>
                          <td className="px-2 pt-4 pb-6 text-right font-black leading-normal text-white sm:px-3 sm:pt-5 sm:pb-7">
                            ฿{money(stockMonthGrand.sales)}
                          </td>
                          <td className="px-2 pt-4 pb-6 text-right font-black leading-normal text-slate-300 sm:px-3 sm:pt-5 sm:pb-7">
                            ฿{money(stockMonthGrand.cost)}
                          </td>
                          <td className="px-2 pt-4 pb-6 text-right font-black leading-normal text-emerald-400 sm:px-3 sm:pt-5 sm:pb-7">
                            ฿{money(stockMonthGrand.ford)}
                          </td>
                          <td className="px-3 pt-4 pb-6 text-right font-black leading-normal text-indigo-300 sm:px-4 sm:pt-5 sm:pb-7">
                            {pct(stockMonthGrand.ratio)}
                          </td>
                        </tr>
                      </>
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 text-center opacity-40">
                          ไม่มีข้อมูลสต็อก MONTH
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
        </div>

        <div className={`min-w-0 w-full lg:col-span-2 lg:row-start-3 lg:flex lg:min-h-0 lg:flex-col ${cardShell}`}>
            <div className={cardHead}>
              <h3 className="text-lg font-black italic uppercase sm:text-xl">เปรียบเทียบรายเดือน (สองปี)</h3>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 opacity-60">
                ราคาทุนขาย · สต็อกคงเหลือ · สต็อก MONTH — ทุกเดือนในปี
              </p>
            </div>
            <div className={`${cardBody} min-h-0 min-w-0 flex-1 overflow-x-auto lg:overflow-y-auto`}>
              {monthlyCompare?.rows?.length ? (
                <table className="w-full min-w-0 border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.03]">
                      <th
                        rowSpan={2}
                        className="border-r border-white/10 px-2 py-2 text-left align-middle text-[10px] font-black uppercase tracking-widest text-slate-400 sm:px-3 sm:text-[11px]"
                      >
                        เดือน
                      </th>
                      <th
                        colSpan={3}
                        className="border-r border-white/10 px-2 py-2 text-center text-[10px] font-black uppercase text-cyan-300 sm:text-[11px]"
                      >
                        Year {compareYears.left ?? '—'}
                      </th>
                      <th colSpan={3} className="px-2 py-2 text-center text-[10px] font-black uppercase text-amber-200 sm:text-[11px]">
                        Year {compareYears.right ?? '—'}
                      </th>
                    </tr>
                    <tr className="border-b border-white/5 bg-white/[0.02]">
                      <th className="border-r border-white/5 px-1 py-1.5 text-right text-[9px] font-bold uppercase text-slate-400 sm:px-2 sm:text-[10px]">
                        ราคาทุนขาย
                      </th>
                      <th className="border-r border-white/5 px-1 py-1.5 text-right text-[9px] font-bold uppercase text-slate-400 sm:px-2 sm:text-[10px]">
                        สต็อกคงเหลือ
                      </th>
                      <th className="border-r border-white/10 px-1 py-1.5 text-right text-[9px] font-bold uppercase text-slate-400 sm:px-2 sm:text-[10px]">
                        สต็อก MONTH
                      </th>
                      <th className="px-1 py-1.5 text-right text-[9px] font-bold uppercase text-slate-400 sm:px-2 sm:text-[10px]">
                        ราคาทุนขาย
                      </th>
                      <th className="px-1 py-1.5 text-right text-[9px] font-bold uppercase text-slate-400 sm:px-2 sm:text-[10px]">
                        สต็อกคงเหลือ
                      </th>
                      <th className="px-1 py-1.5 text-right text-[9px] font-bold uppercase text-slate-400 sm:px-2 sm:text-[10px]">
                        สต็อก MONTH
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {monthlyCompare.rows.map((row) => (
                      <tr key={row.month} className="hover:bg-white/[0.02]">
                        <td className="border-r border-white/5 px-2 py-1.5 font-bold text-slate-200 sm:px-3 sm:py-2">
                          {row.month_label}
                        </td>
                        <td className="border-r border-white/5 px-1 py-1.5 text-right text-slate-300 sm:px-2 sm:py-2">
                          {money(row.left?.cost)}
                        </td>
                        <td className="border-r border-white/5 px-1 py-1.5 text-right text-slate-300 sm:px-2 sm:py-2">
                          {money(row.left?.stock)}
                        </td>
                        <td className="border-r border-white/10 px-1 py-1.5 text-right font-semibold text-cyan-200/90 sm:px-2 sm:py-2">
                          {pct(row.left?.stock_month_ratio)}
                        </td>
                        <td className="px-1 py-1.5 text-right text-slate-300 sm:px-2 sm:py-2">
                          {money(row.right?.cost)}
                        </td>
                        <td className="px-1 py-1.5 text-right text-slate-300 sm:px-2 sm:py-2">
                          {money(row.right?.stock)}
                        </td>
                        <td className="px-1 py-1.5 text-right font-semibold text-amber-200/90 sm:px-2 sm:py-2">
                          {pct(row.right?.stock_month_ratio)}
                        </td>
                      </tr>
                    ))}
                    {monthlyCompare.totals && (
                      <tr className="border-t-2 border-white/20 bg-white/[0.08] align-middle [&_td]:align-middle">
                        <td className="border-r border-white/10 px-2 pt-3 pb-5 font-black uppercase italic leading-normal text-white sm:px-3 sm:pt-4 sm:pb-6">
                          Total
                        </td>
                        <td className="border-r border-white/5 px-1 pt-3 pb-5 text-right font-black leading-normal text-white sm:px-2 sm:pt-4 sm:pb-6">
                          {money(monthlyCompare.totals.left?.cost)}
                        </td>
                        <td className="border-r border-white/5 px-1 pt-3 pb-5 text-right font-black leading-normal text-white sm:px-2 sm:pt-4 sm:pb-6">
                          {money(monthlyCompare.totals.left?.stock)}
                        </td>
                        <td className="border-r border-white/10 px-1 pt-3 pb-5 text-right font-black leading-normal text-cyan-200 sm:px-2 sm:pt-4 sm:pb-6">
                          {pct(monthlyCompare.totals.left?.stock_month_ratio)}
                        </td>
                        <td className="px-1 pt-3 pb-5 text-right font-black leading-normal text-white sm:px-2 sm:pt-4 sm:pb-6">
                          {money(monthlyCompare.totals.right?.cost)}
                        </td>
                        <td className="px-1 pt-3 pb-5 text-right font-black leading-normal text-white sm:px-2 sm:pt-4 sm:pb-6">
                          {money(monthlyCompare.totals.right?.stock)}
                        </td>
                        <td className="px-1 pt-3 pb-5 text-right font-black leading-normal text-amber-200 sm:px-2 sm:pt-4 sm:pb-6">
                          {pct(monthlyCompare.totals.right?.stock_month_ratio)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center py-16 opacity-40">
                  <BarChart3 size={48} className="mb-4" />
                  <p className="text-sm font-bold uppercase tracking-widest">ไม่มีข้อมูลเปรียบเทียบรายเดือน</p>
                </div>
              )}
            </div>
        </div>
      </div>
    </div>
  );
}
