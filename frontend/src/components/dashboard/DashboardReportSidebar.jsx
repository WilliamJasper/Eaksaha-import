import React, { useCallback, useMemo } from 'react';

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

/**
 * ตัวเลือกปี–เดือนจาก stock_balance.report_date (แดชบอร์ดเท่านั้น)
 */
export default function DashboardReportSidebar({
  periods = [],
  periodsReady = false,
  periodsLoadError = null,
  year,
  month,
  expandedYears,
  setExpandedYears,
  onSelectMonth,
}) {
  const yearsFromStock = useMemo(() => {
    const ys = [...new Set(periods.map((p) => p.year))];
    ys.sort((a, b) => b - a);
    return ys;
  }, [periods]);

  const monthsForYear = useCallback(
    (y) =>
      [...new Set(periods.filter((p) => p.year === y).map((p) => p.month))].sort((a, b) => a - b),
    [periods]
  );

  const toggleYear = (y) => {
    setExpandedYears((prev) => {
      const n = new Set(prev);
      if (n.has(y)) n.delete(y);
      else n.add(y);
      return n;
    });
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-lg shadow-black/20 backdrop-blur-sm">
      <h2 className="mb-3 text-xs font-black uppercase tracking-[0.35em] text-blue-400">ปี · เดือน</h2>

      {periodsLoadError && (
        <p className="mb-3 rounded-lg border border-red-500/30 bg-red-950/40 px-2 py-2 text-xs text-red-100">
          {String(periodsLoadError)}
        </p>
      )}

      {!periodsReady ? (
        <p className="text-xs text-slate-400">กำลังโหลดรายการ…</p>
      ) : yearsFromStock.length === 0 ? (
        <p className="text-xs leading-relaxed text-slate-400">
          ยังไม่มีค่า <code className="text-sky-300">report_date</code> ในสต็อก — อัปโหลดสต็อกพร้อมระบุวันที่รายงานก่อน
        </p>
      ) : (
        <div className="space-y-1">
          {yearsFromStock.map((y) => (
            <div key={y} className="rounded-xl border border-white/10 bg-black/30">
              <button
                type="button"
                onClick={() => toggleYear(y)}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm font-black text-white hover:bg-white/5"
              >
                <span>{y}</span>
                <span className="text-slate-500">{expandedYears.has(y) ? '▼' : '▶'}</span>
              </button>
              {expandedYears.has(y) && (
                <ul className="border-t border-white/5 pb-2">
                  {monthsForYear(y).map((m) => {
                    const label = MONTH_NAMES_TH[m - 1];
                    const sel = year === y && month === m;
                    return (
                      <li key={`${y}-${m}`}>
                        <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm hover:bg-white/5">
                          <input
                            type="radio"
                            name="dash-report-month"
                            checked={sel}
                            onChange={() => onSelectMonth(y, m)}
                            className="accent-blue-500"
                          />
                          <span className={sel ? 'font-bold text-blue-300' : 'text-slate-300'}>{label}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
