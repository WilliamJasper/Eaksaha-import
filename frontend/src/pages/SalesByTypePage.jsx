import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import html2pdf from 'html2pdf.js';
import { BarChart3, Building2, Loader2, MapPin, Sigma, FileDown } from 'lucide-react';
import Header, { HEADER_NAV_HEIGHT_PX } from '../components/layout/Header';
import { getDashboardNavTabs } from '../config/dashboardNavTabs';
import { BigKpiCard } from '../components/dashboard/BigKpiCard';
import ReportPeriodPicker from '../components/report/ReportPeriodPicker';
import { useStockReportPeriods } from '../hooks/useStockReportPeriods';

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

function buildSalesByTypePdfHtml({ periodLabel, rows, formatMoneyFn }) {
  const body = rows
    .map(
      (r) => `<tr>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:10px;font-weight:600;">${escapeHtml(String(r.branch ?? ''))}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;text-align:right;font-size:10px;">${formatMoneyFn(r.service || 0)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;text-align:right;font-size:10px;">${formatMoneyFn(r.storefront || 0)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;text-align:right;font-size:10px;font-weight:700;background:#ede9fe;">${formatMoneyFn(r.total || 0)}</td>
    </tr>`
    )
    .join('');
  const ts = rows.reduce((s, r) => s + Number(r.service || 0), 0);
  const tf = rows.reduce((s, r) => s + Number(r.storefront || 0), 0);
  const tt = rows.reduce((s, r) => s + Number(r.total || 0), 0);
  return `<div style="font-family:'Segoe UI',Tahoma,sans-serif;padding:12px;background:#fff;color:#111;">
  <h1 style="font-size:15px;margin:0 0 4px;font-weight:800;">ยอดขายแยกประเภท</h1>
  <p style="font-size:10px;margin:0 0 12px;color:#333;">งวด ${escapeHtml(periodLabel)} · EAKSAHA</p>
  <table style="width:100%;border-collapse:collapse;">
    <thead><tr style="background:#f3e8ff;">
      <th style="padding:6px 8px;border:1px solid #bbb;text-align:left;font-size:10px;">สาขา</th>
      <th style="padding:6px 8px;border:1px solid #bbb;text-align:right;font-size:10px;">ขายศูนย์บริการ</th>
      <th style="padding:6px 8px;border:1px solid #bbb;text-align:right;font-size:10px;">ขายหน้าร้าน</th>
      <th style="padding:6px 8px;border:1px solid #bbb;text-align:right;font-size:10px;">Total</th>
    </tr></thead>
    <tbody>${body}
    <tr><td style="padding:6px 8px;border:1px solid #333;font-weight:800;background:#eee;">Total</td>
    <td style="padding:6px 8px;border:1px solid #333;text-align:right;font-weight:700;">${formatMoneyFn(ts)}</td>
    <td style="padding:6px 8px;border:1px solid #333;text-align:right;font-weight:700;">${formatMoneyFn(tf)}</td>
    <td style="padding:6px 8px;border:1px solid #333;text-align:right;font-weight:800;background:#ddd6fe;">${formatMoneyFn(tt)}</td></tr>
    </tbody></table></div>`;
}

/**
 * หน้ายอดขายแยกประเภท (แยกตามสาขา: ศูนย์บริการ / หน้าร้าน) — UI แนว StockRemainingPage ไม่มีแผนภูมิ
 */
export default function SalesByTypePage({ onSelectMainTab }) {
  const tabs = useMemo(() => getDashboardNavTabs(), []);
  const {
    dashPeriods,
    dashPeriodsReady,
    dashPeriodsErr,
    dashYear,
    dashMonth,
    setDashMonth,
    handleReportYearChange,
    periodLabelTh,
    periodAxiosConfig,
  } = useStockReportPeriods();

  const handleHeaderTabChange = useCallback(
    (tabId) => {
      if (tabId === 'sales_by_type') return;
      onSelectMainTab?.(tabId);
    },
    [onSelectMainTab]
  );

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/sales-source-summary`, periodAxiosConfig);
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [periodAxiosConfig]);

  useEffect(() => {
    if (!dashPeriodsReady) return;
    load();
  }, [dashPeriodsReady, load]);

  const totalService = useMemo(() => rows.reduce((s, r) => s + Number(r.service || 0), 0), [rows]);
  const totalStorefront = useMemo(() => rows.reduce((s, r) => s + Number(r.storefront || 0), 0), [rows]);
  const totalAll = useMemo(() => rows.reduce((s, r) => s + Number(r.total || 0), 0), [rows]);

  const exportPdf = useCallback(async () => {
    if (pdfBusy || loading || rows.length === 0) return;
    setPdfBusy(true);
    setPdfError(null);
    try {
      const el = document.createElement('div');
      el.innerHTML = buildSalesByTypePdfHtml({ periodLabel: periodLabelTh, rows, formatMoneyFn: formatMoney });
      const run = typeof html2pdf === 'function' ? html2pdf : html2pdf?.default;
      if (typeof run !== 'function') throw new Error('html2pdf ไม่พร้อมใช้งาน');
      await run()
        .from(el)
        .set({
          margin: [8, 8, 8, 8],
          filename: `sales-by-type-${dashYear}-${String(dashMonth).padStart(2, '0')}.pdf`,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, letterRendering: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
          pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
        })
        .save();
    } catch (e) {
      setPdfError(e?.message || String(e) || 'สร้าง PDF ไม่สำเร็จ');
    } finally {
      setPdfBusy(false);
    }
  }, [pdfBusy, loading, rows, periodLabelTh, dashYear, dashMonth]);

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
      <Header tabs={tabs} activeTab="sales_by_type" onTabChange={handleHeaderTabChange} />
      <div aria-hidden="true" className="w-full shrink-0" style={{ height: HEADER_NAV_HEIGHT_PX }} />

      <main className="box-border flex w-full flex-1 flex-col items-center justify-start px-4 pb-12 pt-6 sm:px-6 sm:pb-14 sm:pt-7 md:px-8 md:pt-8">
        <div className="w-full max-w-[min(1600px,calc(100vw-2rem))] space-y-8 md:space-y-10">
          <div className="mx-auto w-full max-w-[min(1320px,calc(100vw-2rem))]">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-4">
              <BigKpiCard
                title="ขายศูนย์บริการรวม"
                value={totalService}
                decimals={2}
                prefix="฿"
                sub="ยอดรวมทุกสาขาในงวดที่เลือก"
                icon={Building2}
                index={0}
              />
              <BigKpiCard
                title="ขายหน้าร้านรวม"
                value={totalStorefront}
                decimals={2}
                prefix="฿"
                sub="ยอดรวมทุกสาขาในงวดที่เลือก"
                icon={BarChart3}
                index={1}
              />
              <BigKpiCard
                title="ยอดขายรวม"
                value={totalAll}
                decimals={2}
                prefix="฿"
                sub={`${rows.length} สาขา`}
                icon={Sigma}
                index={2}
              />
            </div>
          </div>

          <section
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
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.8)]" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-200/90">
                      ยอดขายแยกประเภท
                    </span>
                  </div>
                  <h2 className="text-xl font-black uppercase italic tracking-tight text-white sm:text-2xl">
                    ยอดขายแยกประเภท
                  </h2>
                  <p className="mt-1 max-w-xl text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/85 sm:text-[11px]">
                    Sales by service center vs storefront · งวด {periodLabelTh}
                  </p>
                  {dashPeriodsErr ? (
                    <p className="mt-2 text-xs font-semibold text-amber-400/90">{String(dashPeriodsErr)}</p>
                  ) : null}
                  {pdfError ? <p className="mt-2 text-xs font-semibold text-red-400/90">{String(pdfError)}</p> : null}
                </div>
                <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:items-end">
                  <button
                    type="button"
                    onClick={() => exportPdf()}
                    disabled={pdfBusy || loading || rows.length === 0 || !dashPeriodsReady}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2.5 text-[11px] font-black uppercase tracking-widest text-emerald-100 shadow-inner transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
                  >
                    {pdfBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-300" strokeWidth={2.2} aria-hidden />
                    ) : (
                      <FileDown className="h-4 w-4 text-emerald-300" strokeWidth={2.2} aria-hidden />
                    )}
                    ส่งออก PDF
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-x-4">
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
            </div>

            <div className="relative p-4 sm:p-6 md:p-8">
              {loading ? (
                <div className="flex justify-center py-16 text-slate-400">
                  <Loader2 className="h-10 w-10 animate-spin text-violet-400" strokeWidth={2.2} />
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#020617]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <table className="w-full min-w-[720px] border-collapse text-left">
                    <thead>
                      <tr className="bg-[#0c1222]/98 text-[11px] uppercase tracking-[0.16em] text-violet-200/95 shadow-[inset_0_-1px_0_rgba(255,255,255,0.07)]">
                        <th className="sticky left-0 z-20 border-r border-white/10 bg-[#0c1222] py-4 pl-5 pr-4 font-black sm:pl-6">
                          <span className="inline-flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-violet-400" strokeWidth={2.2} aria-hidden />
                            สาขา
                          </span>
                        </th>
                        <th className="px-4 py-4 text-right font-black">ขายศูนย์บริการ</th>
                        <th className="px-4 py-4 text-right font-black">ขายหน้าร้าน</th>
                        <th className="sticky right-0 z-20 border-l border-violet-400/25 bg-violet-950/90 py-4 pl-4 pr-6 text-right font-black tracking-wide text-violet-100 sm:pr-8">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length > 0 ? (
                        <>
                          {rows.map((item, idx) => (
                            <tr
                              key={`${item.branch}-${idx}`}
                              className="border-b border-white/[0.04] odd:bg-transparent even:bg-white/[0.02] hover:bg-violet-500/[0.07]"
                            >
                              <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0a1120] py-3.5 pl-5 pr-4 font-bold text-white sm:pl-6">
                                {item.branch}
                              </td>
                              <td className="px-4 py-3.5 text-right text-sm font-semibold tabular-nums text-slate-200">
                                {formatMoney(item.service || 0)}
                              </td>
                              <td className="px-4 py-3.5 text-right text-sm font-semibold tabular-nums text-slate-200">
                                {formatMoney(item.storefront || 0)}
                              </td>
                              <td className="sticky right-0 z-10 border-l border-violet-500/25 bg-[#1a1030] py-3.5 pl-4 pr-6 text-right text-base font-black tabular-nums text-violet-200 sm:pr-8">
                                {formatMoney(item.total || 0)}
                              </td>
                            </tr>
                          ))}
                          <tr className="border-t-2 border-white/15 bg-gradient-to-r from-white/[0.07] via-slate-900/40 to-violet-950/40">
                            <td className="sticky left-0 z-20 border-r border-white/10 bg-[#0c1222] py-4 pl-5 font-black uppercase italic sm:pl-6">
                              Total
                            </td>
                            <td className="px-4 py-4 text-right text-sm font-black tabular-nums text-white">
                              {formatMoney(totalService)}
                            </td>
                            <td className="px-4 py-4 text-right text-sm font-black tabular-nums text-white">
                              {formatMoney(totalStorefront)}
                            </td>
                            <td className="sticky right-0 z-20 border-l border-violet-400/35 bg-[#2e1064] py-4 pl-4 pr-6 text-right text-lg font-black tabular-nums text-violet-100 sm:pr-8">
                              {formatMoney(totalAll)}
                            </td>
                          </tr>
                        </>
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-6 py-16 text-center text-slate-500">
                            <BarChart3 className="mx-auto mb-3 h-12 w-12 opacity-40" strokeWidth={1.25} />
                            <p className="text-sm font-bold uppercase tracking-widest">ยังไม่มีข้อมูลยอดขายแยกประเภท</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
