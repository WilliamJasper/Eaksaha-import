import React, { useMemo } from 'react';

export const THAI_MONTH_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

/** ปี–เดือน (จาก stock_balance.report_date) */
export default function ReportPeriodPicker({
  periods,
  periodsReady,
  year,
  month,
  onYearChange,
  onMonthChange,
  /** 'end' = ชิดขวา (ค่าเริ่มต้น), 'start' = ชิดซ้าย (วางข้างช่องค้นหา) */
  align = 'end',
}) {
  const years = useMemo(
    () => [...new Set(periods.map((p) => p.year))].sort((a, b) => b - a),
    [periods]
  );
  const monthsInYear = useMemo(
    () =>
      [...new Set(periods.filter((p) => p.year === year).map((p) => p.month))].sort(
        (a, b) => a - b
      ),
    [periods, year]
  );

  const selectClass =
    'min-w-[5.5rem] rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm font-bold text-white shadow-inner outline-none transition focus:border-blue-400/60 focus:ring-1 focus:ring-blue-500/40 disabled:opacity-40';

  if (!periodsReady) {
    return (
      <div className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-slate-500">
        กำลังโหลดช่วงรายงาน…
      </div>
    );
  }
  if (periods.length === 0) {
    return (
      <p className="max-w-[240px] shrink-0 text-right text-[10px] font-bold uppercase leading-snug text-amber-500/90">
        ยังไม่มี report_date ในสต็อก — อัปโหลดสต็อกก่อน
      </p>
    );
  }

  const justify = align === 'start' ? 'justify-start' : 'justify-end';

  return (
    <div className={`flex shrink-0 flex-wrap items-end gap-3 ${justify}`}>
      <div className="flex flex-col items-stretch gap-1">
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">ปี (ค.ศ.)</span>
        <select
          className={selectClass}
          value={year}
          onChange={(e) => onYearChange(Number(e.target.value))}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col items-stretch gap-1">
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">เดือน</span>
        <select
          className={`${selectClass} min-w-[7.5rem]`}
          value={month}
          onChange={(e) => onMonthChange(Number(e.target.value))}
        >
          {monthsInYear.map((m) => (
            <option key={m} value={m}>
              {String(m).padStart(2, '0')} — {THAI_MONTH_SHORT[m - 1] ?? m}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
