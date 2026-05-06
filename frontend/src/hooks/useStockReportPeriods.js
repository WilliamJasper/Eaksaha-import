import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { THAI_MONTH_SHORT } from '../components/report/ReportPeriodPicker';

const API_BASE_URL = 'http://localhost:8000';

/** โหลดปี–เดือนจาก stock_balance.report_date + state งวด (ใช้ร่วมหน้ารายงานสต็อก/ขาย) */
export function useStockReportPeriods() {
  const now = new Date();
  const [dashPeriods, setDashPeriods] = useState([]);
  const [dashPeriodsReady, setDashPeriodsReady] = useState(false);
  const [dashPeriodsErr, setDashPeriodsErr] = useState(null);
  const [dashYear, setDashYear] = useState(now.getFullYear());
  const [dashMonth, setDashMonth] = useState(now.getMonth() + 1);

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

  const periodLabelTh = useMemo(() => {
    const m = THAI_MONTH_SHORT[dashMonth - 1] || String(dashMonth);
    return `${m} ${dashYear}`;
  }, [dashMonth, dashYear]);

  const periodAxiosConfig = useMemo(() => {
    if (!dashPeriodsReady || dashPeriods.length === 0) return {};
    return { params: { year: dashYear, month: dashMonth } };
  }, [dashPeriodsReady, dashPeriods.length, dashYear, dashMonth]);

  return {
    dashPeriods,
    dashPeriodsReady,
    dashPeriodsErr,
    dashYear,
    dashMonth,
    setDashMonth,
    handleReportYearChange,
    periodLabelTh,
    periodAxiosConfig,
  };
}
