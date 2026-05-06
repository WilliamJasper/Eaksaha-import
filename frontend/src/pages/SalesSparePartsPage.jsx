import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import html2pdf from 'html2pdf.js';
import { BarChart3, Loader2, MapPin, TrendingUp, CircleDollarSign, Percent, FileDown } from 'lucide-react';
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

function buildSalesSparePdfHtml({ periodLabel, rows, formatMoneyFn }) {
  const body = rows
    .map(
      (r) => `<tr>
      <td style="padding:6px 8px;border:1px solid #ddd;font-size:10px;font-weight:600;">${escapeHtml(String(r.branch ?? ''))}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;text-align:right;">${formatMoneyFn(r.total_sales || 0)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;text-align:right;">${formatMoneyFn(r.total_cost || 0)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;text-align:right;font-weight:600;">${formatMoneyFn(r.profit || 0)}</td>
      <td style="padding:6px 8px;border:1px solid #ddd;text-align:center;">${Number(r.profit_percent || 0).toFixed(2)}%</td>
    </tr>`
    )
    .join('');
  const gs = rows.reduce((s, r) => s + Number(r.total_sales || 0), 0);
  const gc = rows.reduce((s, r) => s + Number(r.total_cost || 0), 0);
  const gp = rows.reduce((s, r) => s + Number(r.profit || 0), 0);
  const pct = gs > 0 ? ((gp / gs) * 100).toFixed(2) : '0.00';
  return `<div style="font-family:'Segoe UI',Tahoma,sans-serif;padding:12px;background:#fff;color:#111;">
  <h1 style="font-size:15px;margin:0 0 4px;font-weight:800;">สรุปยอดขายอะไหล่แยกตามสาขา</h1>
  <p style="font-size:10px;margin:0 0 12px;color:#333;">งวด ${escapeHtml(periodLabel)} · EAKSAHA</p>
  <table style="width:100%;border-collapse:collapse;"><thead><tr style="background:#dbeafe;">
    <th style="padding:6px 8px;border:1px solid #bbb;text-align:left;font-size:10px;">สาขา</th>
    <th style="padding:6px 8px;border:1px solid #bbb;text-align:right;font-size:10px;">ยอดขายหักส่วนลด</th>
    <th style="padding:6px 8px;border:1px solid #bbb;text-align:right;font-size:10px;">ราคาทุนขาย</th>
    <th style="padding:6px 8px;border:1px solid #bbb;text-align:right;font-size:10px;">กำไร</th>
    <th style="padding:6px 8px;border:1px solid #bbb;text-align:center;font-size:10px;">%</th>
  </tr></thead><tbody>${body}
  <tr><td style="padding:6px 8px;border:1px solid #333;font-weight:800;background:#eee;">Total</td>
  <td style="padding:6px 8px;border:1px solid #333;text-align:right;font-weight:700;">${formatMoneyFn(gs)}</td>
  <td style="padding:6px 8px;border:1px solid #333;text-align:right;font-weight:700;">${formatMoneyFn(gc)}</td>
  <td style="padding:6px 8px;border:1px solid #333;text-align:right;font-weight:700;">${formatMoneyFn(gp)}</td>
  <td style="padding:6px 8px;border:1px solid #333;text-align:center;font-weight:700;">${pct}%</td></tr>
  </tbody></table></div>`;
}

/** หน้ายอดขายอะไหล่ (สรุปตามสาขา) — UI แนว StockRemainingPage */
export default function SalesSparePartsPage({ onSelectMainTab }) {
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
      if (tabId === 'sales') return;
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
      const res = await axios.get(`${API_BASE_URL}/sales-summary-by-branch`, periodAxiosConfig);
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

  const grandSales = useMemo(() => rows.reduce((s, r) => s + Number(r.total_sales || 0), 0), [rows]);
  const grandCost = useMemo(() => rows.reduce((s, r) => s + Number(r.total_cost || 0), 0), [rows]);
  const grandProfit = useMemo(() => rows.reduce((s, r) => s + Number(r.profit || 0), 0), [rows]);
  const grandPct = grandSales > 0 ? (grandProfit / grandSales) * 100 : 0;

  const exportPdf = useCallback(async () => {
    if (pdfBusy || loading || rows.length === 0) return;
    setPdfBusy(true);
    setPdfError(null);
    try {
      const el = document.createElement('div');
      el.innerHTML = buildSalesSparePdfHtml({ periodLabel: periodLabelTh, rows, formatMoneyFn: formatMoney });
      const run = typeof html2pdf === 'function' ? html2pdf : html2pdf?.default;
      if (typeof run !== 'function') throw new Error('html2pdf ไม่พร้อมใช้งาน');
      await run()
        .from(el)
        .set({
          margin: [8, 8, 8, 8],
          filename: `sales-spare-${dashYear}-${String(dashMonth).padStart(2, '0')}.pdf`,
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
      <Header tabs={tabs} activeTab="sales" onTabChange={handleHeaderTabChange} />
      <div aria-hidden="true" className="w-full shrink-0" style={{ height: HEADER_NAV_HEIGHT_PX }} />

      <main className="box-border flex w-full flex-1 flex-col items-center justify-start px-4 pb-12 pt-6 sm:px-6 sm:pb-14 sm:pt-7 md:px-8 md:pt-8">
        <div className="w-full max-w-[min(1600px,calc(100vw-2rem))] space-y-8 md:space-y-10">
          <div className="mx-auto w-full max-w-[min(1320px,calc(100vw-2rem))]">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-4">
              <BigKpiCard
                title="ยอดขายรวม"
                value={grandSales}
                decimals={2}
                prefix="฿"
                sub="หักส่วนลดแล้ว ทุกสาขา"
                icon={TrendingUp}
                index={0}
              />
              <BigKpiCard
                title="ราคาทุนรวม"
                value={grandCost}
                decimals={2}
                prefix="฿"
                sub="ราคาทุนขายรวม"
                icon={CircleDollarSign}
                index={1}
              />
              <BigKpiCard
                title="กำไรรวม"
                value={grandProfit}
                decimals={2}
                prefix="฿"
                sub={`${grandPct.toFixed(2)}% ของยอดขาย`}
                icon={Percent}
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
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-200/90">
                      ยอดขายอะไหล่
                    </span>
                  </div>
                  <h2 className="text-xl font-black uppercase italic tracking-tight text-white sm:text-2xl">
                    สรุปยอดขายแยกตามสาขา
                  </h2>
                  <p className="mt-1 max-w-xl text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/85 sm:text-[11px]">
                    Spare parts sales & margin · งวด {periodLabelTh}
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

            <div className="relative p-4 sm:p-6 md:p-8">
              {loading ? (
                <div className="flex justify-center py-16 text-slate-400">
                  <Loader2 className="h-10 w-10 animate-spin text-sky-400" strokeWidth={2.2} />
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#020617]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <table className="w-full min-w-[900px] border-collapse text-left">
                    <thead>
                      <tr className="bg-[#0c1222]/98 text-[11px] uppercase tracking-[0.14em] text-sky-200/95">
                        <th className="sticky left-0 z-20 border-r border-white/10 bg-[#0c1222] py-4 pl-5 pr-3 font-black sm:pl-6">
                          <span className="inline-flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-sky-400" strokeWidth={2.2} aria-hidden />
                            สาขา
                          </span>
                        </th>
                        <th className="px-3 py-4 text-right font-black">ยอดขายหักส่วนลด</th>
                        <th className="px-3 py-4 text-right font-black">ราคาทุนขาย</th>
                        <th className="px-3 py-4 text-right font-black text-emerald-200/95">ส่วนต่างกำไร</th>
                        <th className="sticky right-0 z-20 w-[8rem] border-l border-indigo-400/25 bg-indigo-950/90 py-4 pl-3 pr-5 text-center text-indigo-100 sm:pr-7">
                          % กำไร
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length > 0 ? (
                        <>
                          {rows.map((item, index) => (
                            <tr
                              key={`${item.branch}-${index}`}
                              className="border-b border-white/[0.04] odd:bg-transparent even:bg-white/[0.02] hover:bg-sky-500/[0.06]"
                            >
                              <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0a1120] py-3.5 pl-5 font-bold text-white sm:pl-6">
                                {item.branch}
                              </td>
                              <td className="px-3 py-3.5 text-right text-sm font-semibold tabular-nums text-slate-200">
                                ฿{formatMoney(item.total_sales || 0)}
                              </td>
                              <td className="px-3 py-3.5 text-right text-sm font-semibold tabular-nums text-slate-400">
                                ฿{formatMoney(item.total_cost || 0)}
                              </td>
                              <td className="px-3 py-3.5 text-right text-base font-black tabular-nums text-emerald-300">
                                ฿{formatMoney(item.profit || 0)}
                              </td>
                              <td className="sticky right-0 z-10 border-l border-indigo-500/20 bg-[#0f172a] py-3.5 text-center">
                                <span className="inline-flex min-w-[3.5rem] justify-center rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-black text-indigo-200">
                                  {(item.profit_percent || 0).toFixed(2)}%
                                </span>
                              </td>
                            </tr>
                          ))}
                          <tr className="border-t-2 border-white/15 bg-gradient-to-r from-white/[0.07] via-slate-900/40 to-emerald-950/25">
                            <td className="sticky left-0 z-20 border-r border-white/10 bg-[#0c1222] py-4 pl-5 font-black uppercase italic sm:pl-6">
                              Total
                            </td>
                            <td className="px-3 py-4 text-right text-sm font-black tabular-nums text-white">
                              ฿{formatMoney(grandSales)}
                            </td>
                            <td className="px-3 py-4 text-right text-sm font-black tabular-nums text-slate-300">
                              ฿{formatMoney(grandCost)}
                            </td>
                            <td className="px-3 py-4 text-right text-base font-black tabular-nums text-emerald-300">
                              ฿{formatMoney(grandProfit)}
                            </td>
                            <td className="sticky right-0 z-20 border-l border-indigo-400/35 bg-indigo-950 py-4 text-center">
                              <span className="inline-flex justify-center rounded-full border border-indigo-300/40 bg-indigo-600/30 px-4 py-1.5 text-sm font-black text-white">
                                {grandPct.toFixed(2)}%
                              </span>
                            </td>
                          </tr>
                        </>
                      ) : (
                        <tr>
                          <td colSpan={5} className="px-6 py-16 text-center text-slate-500">
                            <BarChart3 className="mx-auto mb-3 h-12 w-12 opacity-40" strokeWidth={1.25} />
                            <p className="text-sm font-bold uppercase tracking-widest">ไม่พบข้อมูลในขณะนี้</p>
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
