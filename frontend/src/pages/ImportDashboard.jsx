import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  ShoppingBag,
  CheckCircle,
  AlertCircle,
  CheckCircle as CheckCircleIcon,
  Settings,
  Database,
  X,
} from 'lucide-react';
import DashboardPage2 from './DashboardPage2';
import { motion, AnimatePresence } from 'framer-motion';

import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import ImportCard from '../components/cards/ImportCard';
import ReportPeriodPicker from '../components/report/ReportPeriodPicker';
import { getDashboardNavTabs } from '../config/dashboardNavTabs';

const API_BASE_URL = 'http://localhost:8000';

const ImportDashboard = ({
  focusTab,
  onFocusTabConsumed,
  onNavigateToInventory,
  onNavigateToStockRemaining,
  onNavigateToSalesByType,
  onNavigateToSalesSpareParts,
  onNavigateToStockMonth,
  onNavigateToStorefront,
  onNavigateToService,
}) => {
  const [activeTab, setActiveTab] = useState(() => focusTab ?? 'upload');
  const [file, setFile] = useState(null);
  const [salesFile, setSalesFile] = useState(null);
  const [serviceFile, setServiceFile] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [salesLoading, setSalesLoading] = useState(false);
  const [serviceLoading, setServiceLoading] = useState(false);
  
  const [status, setStatus] = useState({ type: '', message: '' });
  const [branches, setBranches] = useState([]);
  const [isAddingBranch, setIsAddingBranch] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchNumber, setNewBranchNumber] = useState('');

  // Stock States
  const [verifiedCount, setVerifiedCount] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [stockDate, setStockDate] = useState('');

  // Sales States
  const [verifiedSales, setVerifiedSales] = useState(null); 
  const [selectedSalesBranch, setSelectedSalesBranch] = useState('');
  const [salesDate, setSalesDate] = useState('');

  // Service States
  const [verifiedService, setVerifiedService] = useState(null);
  const [selectedServiceBranch, setSelectedServiceBranch] = useState('');
  const [serviceDate, setServiceDate] = useState('');

  const [salesSummary, setSalesSummary] = useState([]);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);

  const [inventorySummary, setInventorySummary] = useState([]);
  const [isStockLoading, setIsStockLoading] = useState(false);

  // Category Summary States
  const [typesSummary, setTypesSummary] = useState([]);
  const [salesTypesSummary, setSalesTypesSummary] = useState([]);
  const [allBranches, setAllBranches] = useState([]);
  const [isTypesLoading, setIsTypesLoading] = useState(false);
  const [isSalesTypesLoading, setIsSalesTypesLoading] = useState(false);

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

  const onDashYearMonth = useCallback((y, m) => {
    setDashYear(y);
    setDashMonth(m);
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

  /** เมนู Navbar — แท็บที่เป็นหน้าเต็มแยกจากแดชบอร์ด */
  const handleHeaderTabChange = useCallback(
    (tabId) => {
      if (tabId === 'stock_remaining' && typeof onNavigateToStockRemaining === 'function') {
        onNavigateToStockRemaining();
        return;
      }
      if (tabId === 'sales_by_type' && typeof onNavigateToSalesByType === 'function') {
        onNavigateToSalesByType();
        return;
      }
      if (tabId === 'sales' && typeof onNavigateToSalesSpareParts === 'function') {
        onNavigateToSalesSpareParts();
        return;
      }
      if (tabId === 'stock_month' && typeof onNavigateToStockMonth === 'function') {
        onNavigateToStockMonth();
        return;
      }
      setActiveTab(tabId);
    },
    [onNavigateToStockRemaining, onNavigateToSalesByType, onNavigateToSalesSpareParts, onNavigateToStockMonth]
  );

  const fetchBranches = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/branches`);
      setBranches(response.data);
    } catch (error) {
      console.error('Error fetching branches:', error);
    }
  };

  /** สต็อกคงเหลือ / ยอดขาย / สต็อก MONTH — กรองตาม report_date เมื่อส่ง year+month */
  const fetchTabAggregates = useCallback(async (periodParams) => {
    setIsTypesLoading(true);
    setIsSalesTypesLoading(true);
    setIsSummaryLoading(true);
    setIsStockLoading(true);
    const q =
      periodParams && periodParams.year != null && periodParams.month != null
        ? { params: { year: periodParams.year, month: periodParams.month } }
        : {};
    try {
      const [typesRes, branchesRes, srcRes, salesRes, invRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/types`, q),
        axios.get(`${API_BASE_URL}/all-branches`, q),
        axios.get(`${API_BASE_URL}/sales-source-summary`, q),
        axios.get(`${API_BASE_URL}/sales-summary-by-branch`, q),
        axios.get(`${API_BASE_URL}/inventory-summary-by-branch`, q),
      ]);
      setTypesSummary(Array.isArray(typesRes.data) ? typesRes.data : []);
      setAllBranches(Array.isArray(branchesRes.data) ? branchesRes.data : []);
      setSalesTypesSummary(Array.isArray(srcRes.data) ? srcRes.data : []);
      setSalesSummary(Array.isArray(salesRes.data) ? salesRes.data : []);
      setInventorySummary(Array.isArray(invRes.data) ? invRes.data : []);
    } catch (error) {
      console.error('Error fetching tab aggregates:', error);
    } finally {
      setIsTypesLoading(false);
      setIsSalesTypesLoading(false);
      setIsSummaryLoading(false);
      setIsStockLoading(false);
    }
  }, []);

  const refreshTabAggregates = useCallback(() => {
    const periodParams =
      dashPeriodsReady && dashPeriods.length > 0
        ? { year: dashYear, month: dashMonth }
        : null;
    return fetchTabAggregates(periodParams);
  }, [dashPeriodsReady, dashPeriods.length, dashYear, dashMonth, fetchTabAggregates]);

  useEffect(() => {
    fetchBranches();
  }, []);

  useEffect(() => {
    if (!dashPeriodsReady) return;
    const periodParams =
      dashPeriods.length > 0 ? { year: dashYear, month: dashMonth } : null;
    fetchTabAggregates(periodParams);
    const intervalId = setInterval(() => {
      fetchTabAggregates(periodParams);
    }, 5000);
    return () => clearInterval(intervalId);
  }, [dashPeriodsReady, dashYear, dashMonth, dashPeriods.length, fetchTabAggregates]);

  useEffect(() => {
    if (!dashPeriodsReady || dashPeriods.length === 0) return;
    const ok = dashPeriods.some((p) => p.year === dashYear && p.month === dashMonth);
    if (!ok) {
      const p0 = dashPeriods[0];
      setDashYear(p0.year);
      setDashMonth(p0.month);
    }
  }, [dashPeriodsReady, dashPeriods, dashYear, dashMonth]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  /** กลับจาก StockRemainingPage — sync แท็บ + เคลียร์ focus ใน App */
  useEffect(() => {
    if (focusTab == null || focusTab === '') return;
    setActiveTab(focusTab);
    onFocusTabConsumed?.();
  }, [focusTab, onFocusTabConsumed]);

  const handleVerify = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await axios.post(`${API_BASE_URL}/verify`, formData);
      setVerifiedCount({
        count: response.data.count,
        total_amount: response.data.total_value
      });
      setStatus({ type: 'success', message: 'ตรวจสอบสต็อกเรียบร้อย' });
    } catch (error) {
      setStatus({ type: 'error', message: 'ตรวจสอบล้มเหลว' });
    } finally { setLoading(false); }
  };

  const handleFinalSave = async () => {
    if (!selectedBranch || !String(selectedBranch).trim())
      return setStatus({ type: 'error', message: 'เลือกสาขาก่อน' });
    if (!stockDate || !String(stockDate).trim())
      return setStatus({ type: 'error', message: 'ระบุวันที่รายงานก่อน' });
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('selected_branch', selectedBranch);
    formData.append('report_date', stockDate);
    try {
      await axios.post(`${API_BASE_URL}/upload`, formData);
      setStatus({ type: 'success', message: 'บันทึกสต็อกสำเร็จ' });
      setFile(null); setVerifiedCount(null);
      refreshTabAggregates();
    } catch (error) { setStatus({ type: 'error', message: 'บันทึกผิดพลาด' }); }
    finally { setLoading(false); }
  };

  const handleAddBranch = async (targetSetter = null) => {
    if (!newBranchName) return;
    try {
      const formData = new FormData();
      formData.append('name', newBranchName);
      formData.append('number', ''); // Send empty string for number as UI is removed
      await axios.post(`${API_BASE_URL}/branches`, formData);
      
      // Auto-select the newly added branch if a setter was provided
      if (targetSetter) {
        targetSetter(newBranchName);
      }
      
      setNewBranchName(''); 
      setNewBranchNumber('');
      setIsAddingBranch(false); 
      fetchBranches();
    } catch (error) { setStatus({ type: 'error', message: 'เพิ่มสาขาไม่สำเร็จ' }); }
  };

  const handleVerifySales = async () => {
    if (!salesFile) return;
    setSalesLoading(true);
    const formData = new FormData();
    formData.append('file', salesFile);
    try {
      const response = await axios.post(`${API_BASE_URL}/verify-sales`, formData);
      setVerifiedSales(response.data);
    } catch (error) { setStatus({ type: 'error', message: 'ตรวจสอบล้มเหลว' }); }
    finally { setSalesLoading(false); }
  };

  const handleSaveSales = async () => {
    if (!selectedSalesBranch || !String(selectedSalesBranch).trim())
      return setStatus({ type: 'error', message: 'เลือกสาขา' });
    if (!salesDate || !String(salesDate).trim())
      return setStatus({ type: 'error', message: 'ระบุวันที่รายงานก่อน' });
    setSalesLoading(true);
    const formData = new FormData();
    formData.append('file', salesFile);
    formData.append('selected_branch', String(selectedSalesBranch || ''));
    formData.append('report_date', String(salesDate || ''));
    try {
      await axios.post(`${API_BASE_URL}/upload-sales`, formData);
      setStatus({ type: 'success', message: 'บันทึกขายสำเร็จ' });
      setSalesFile(null); setVerifiedSales(null);
      refreshTabAggregates();
    } catch (error) { setStatus({ type: 'error', message: 'บันทึกผิดพลาด' }); }
    finally { setSalesLoading(false); }
  };

  const handleVerifyService = async () => {
    if (!serviceFile) return;
    setServiceLoading(true);
    const formData = new FormData();
    formData.append('file', serviceFile);
    try {
      const response = await axios.post(`${API_BASE_URL}/verify-service-sales`, formData);
      setVerifiedService(response.data);
    } catch (error) { setStatus({ type: 'error', message: 'ตรวจสอบล้มเหลว' }); }
    finally { setServiceLoading(false); }
  };

  const handleSaveService = async () => {
    if (!selectedServiceBranch || !String(selectedServiceBranch).trim())
      return setStatus({ type: 'error', message: 'เลือกสาขา' });
    if (!serviceDate || !String(serviceDate).trim())
      return setStatus({ type: 'error', message: 'ระบุวันที่รายงานก่อน' });
    setServiceLoading(true);
    const formData = new FormData();
    formData.append('file', serviceFile);
    formData.append('selected_branch', String(selectedServiceBranch || ''));
    formData.append('report_date', String(serviceDate || ''));
    try {
      await axios.post(`${API_BASE_URL}/upload-service-sales`, formData);
      setStatus({ type: 'success', message: 'บันทึกบริการสำเร็จ' });
      setServiceFile(null); setVerifiedService(null);
      refreshTabAggregates();
    } catch (error) { setStatus({ type: 'error', message: 'บันทึกผิดพลาด' }); }
    finally { setServiceLoading(false); }
  };

  const tabs = useMemo(() => getDashboardNavTabs(), []);

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        background: `
          radial-gradient(1200px 420px at 50% -100px, rgba(0, 91, 187, 0.35), rgba(0, 0, 0, 0) 60%),
          linear-gradient(180deg, #020b1c 0%, #02050d 35%, #000000 100%)
        `,
        color: 'white',
        fontFamily: "'Inter', 'Outfit', sans-serif",
        overflowX: 'hidden'
      }}
    >
      
      {/* Dark Navbar */}
      <Header tabs={tabs} activeTab={activeTab} onTabChange={handleHeaderTabChange} />

      <AnimatePresence mode="wait">
        {activeTab === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            style={{ paddingTop: '76px' }}
          >
            {/* จัดกรอบแนวนอนให้ตรงกับ Header (maxWidth 1600px + padding 32px) เพื่อไม่ให้ตารางดูชิดขอบเมื่อเทียบกับแถบนำทาง */}
            <div className="mx-auto box-border w-full max-w-[1600px] px-8 pb-10 pt-4 sm:pt-5">
              <DashboardPage2
                year={dashYear}
                month={dashMonth}
                onYearMonthChange={onDashYearMonth}
                periods={dashPeriods}
                periodsReady={dashPeriodsReady}
                periodsLoadError={dashPeriodsErr}
              />
            </div>
          </motion.div>
        )}

        {activeTab === 'upload' && (
          <motion.div 
            key="upload"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Hero Video - Full Width like Ford.com */}
            <div
              style={{
                width: '100%',
                position: 'relative',
                background: '#000',
              }}
            >
              <div style={{ position: 'relative', width: '100%', paddingBottom: '56.25%' }}>
                <video
                  src="/videos/16017073-hd_1920_1080_60fps.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    border: 'none',
                  }}
                />
              </div>
            </div>

            {/* Import Cards Section */}
            <div
              style={{
                background: 'linear-gradient(180deg, #040c1f 0%, #010409 55%, #000000 100%)',
                padding: '48px 0 80px'
              }}
            >
              <div
                className="grid w-full grid-cols-1 lg:grid-cols-3 gap-8 xl:gap-12 items-stretch"
                style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}
              >
                <motion.div
                  className="flex h-full min-h-0 flex-col"
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: 'easeOut', delay: 0.05 }}
                  viewport={{ once: true, amount: 0.25 }}
                >
                  <ImportCard 
                    title="สต็อกคงเหลือ"
                    subtitle="Inventory Management"
                    icon={Database}
                    colorClass="border-t-blue-600"
                    bgColorClass="bg-[#001f4d]/40"
                    file={file}
                    setFile={setFile}
                    loading={loading}
                    onVerify={handleVerify}
                    onSave={handleFinalSave}
                    verifiedData={verifiedCount}
                    branches={branches}
                    selectedBranch={selectedBranch}
                    setSelectedBranch={setSelectedBranch}
                    date={stockDate}
                    setDate={setStockDate}
                    isAddingBranch={isAddingBranch}
                    setIsAddingBranch={setIsAddingBranch}
                    newBranchName={newBranchName}
                    setNewBranchName={setNewBranchName}
                    onAddBranch={() => handleAddBranch(setSelectedBranch)}
                    onAction={onNavigateToInventory}
                    actionIcon={Settings}
                    countKey="number"
                    stepLabel="1 / 3"
                    onClearUpload={() => setVerifiedCount(null)}
                    hoverAccent="blue"
                  />
                </motion.div>

                <motion.div
                  className="flex h-full min-h-0 flex-col"
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: 'easeOut', delay: 0.2 }}
                  viewport={{ once: true, amount: 0.25 }}
                >
                  <ImportCard 
                    title="ขายหน้าร้าน"
                    subtitle="Storefront Retail"
                    icon={ShoppingBag}
                    colorClass="border-t-slate-400"
                    bgColorClass="bg-slate-900/40"
                    file={salesFile}
                    setFile={setSalesFile}
                    loading={salesLoading}
                    onVerify={handleVerifySales}
                    onSave={handleSaveSales}
                    verifiedData={verifiedSales}
                    branches={branches}
                    selectedBranch={selectedSalesBranch}
                    setSelectedBranch={setSelectedSalesBranch}
                    date={salesDate}
                    setDate={setSalesDate}
                    isAddingBranch={isAddingBranch}
                    setIsAddingBranch={setIsAddingBranch}
                    newBranchName={newBranchName}
                    setNewBranchName={setNewBranchName}
                    onAddBranch={() => handleAddBranch(setSelectedSalesBranch)}
                    onAction={onNavigateToStorefront}
                    actionIcon={Settings}
                    countKey="sales_number"
                    stepLabel="2 / 3"
                    onClearUpload={() => setVerifiedSales(null)}
                    hoverAccent="orange"
                  />
                </motion.div>

                <motion.div
                  className="flex h-full min-h-0 flex-col"
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: 'easeOut', delay: 0.35 }}
                  viewport={{ once: true, amount: 0.25 }}
                >
                  <ImportCard 
                    title="ขายศูนย์บริการ"
                    subtitle="Service & Lab Sales"
                    icon={CheckCircle}
                    colorClass="border-t-sky-500"
                    bgColorClass="bg-sky-950/30"
                    file={serviceFile}
                    setFile={setServiceFile}
                    loading={serviceLoading}
                    onVerify={handleVerifyService}
                    onSave={handleSaveService}
                    verifiedData={verifiedService}
                    branches={branches}
                    selectedBranch={selectedServiceBranch}
                    setSelectedBranch={setSelectedServiceBranch}
                    date={serviceDate}
                    setDate={setServiceDate}
                    isAddingBranch={isAddingBranch}
                    setIsAddingBranch={setIsAddingBranch}
                    newBranchName={newBranchName}
                    setNewBranchName={setNewBranchName}
                    onAddBranch={() => handleAddBranch(setSelectedServiceBranch)}
                    onAction={onNavigateToService}
                    actionIcon={Settings}
                    countKey="service_number"
                    stepLabel="3 / 3"
                    onClearUpload={() => setVerifiedService(null)}
                    hoverAccent="green"
                  />
                </motion.div>
                </div>
              </div>
            </motion.div>
          )}

        {activeTab === 'stock_remaining' && (
          <motion.div
            key="stock_remaining"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            style={{ paddingTop: '72px', padding: '72px 24px 40px' }}
          >
            <div className="mx-auto w-full max-w-[1600px] overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl">
                <div className="flex flex-col gap-4 border-b border-white/10 bg-white/[0.02] p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:p-6">
                  <div className="min-w-0">
                    <h3 className="mb-1 text-2xl font-black italic uppercase">สรุปสต็อกคงเหลือแยกประเภท</h3>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 opacity-70">Inventory Classification by Category & Branch</p>
                  </div>
                  <ReportPeriodPicker
                    periods={dashPeriods}
                    periodsReady={dashPeriodsReady}
                    year={dashYear}
                    month={dashMonth}
                    onYearChange={handleReportYearChange}
                    onMonthChange={setDashMonth}
                  />
                </div>

                <div className="overflow-x-auto p-4 sm:p-5">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#020617]/90 border-b border-white/5 backdrop-blur">
                        <th className="px-4 py-3 text-[11px] font-black text-blue-400 uppercase tracking-[0.2em]">ชื่อกลุ่ม</th>
                        {allBranches.map(branch => (
                          <th key={branch} className="px-3 py-3 text-[11px] font-black text-blue-400 uppercase tracking-[0.2em] text-right">{branch}</th>
                        ))}
                        <th className="px-4 py-3 text-[11px] font-black text-indigo-400 uppercase tracking-[0.2em] text-right">ยอดรวม (Total)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {typesSummary.length > 0 ? (
                        <>
                          {typesSummary.map((type, idx) => (
                            <tr key={idx} className="hover:bg-white/[0.02] transition-all group">
                              <td className="px-4 py-3.5">
                                <span className="text-base font-black text-white uppercase tracking-tight">{type.name}</span>
                              </td>
                              {allBranches.map(branch => (
                                <td key={branch} className="px-3 py-3.5 text-right">
                                  <span className="text-base font-bold text-slate-300 tracking-tight">
                                    {(type.branches?.[branch]?.sum || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                  </span>
                                </td>
                              ))}
                              <td className="px-4 py-3.5 text-right bg-white/[0.02]">
                                <span className="text-lg font-black text-emerald-400 italic">
                                  {(type.total_sum || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {/* Grand Total Row */}
                          <tr className="bg-white/[0.05] border-t-2 border-white/20">
                            <td className="px-4 py-4">
                              <span className="text-lg font-black text-white uppercase italic tracking-wider">Total</span>
                            </td>
                            {allBranches.map(branch => {
                              const bTotal = typesSummary.reduce((sum, t) => sum + (t.branches?.[branch]?.sum || 0), 0);
                              return (
                                <td key={branch} className="px-3 py-4 text-right">
                                  <span className="text-lg font-black text-white">{bTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                </td>
                              );
                            })}
                            <td className="px-4 py-4 text-right">
                              <span className="text-xl font-black text-emerald-400 italic">
                                {typesSummary.reduce((sum, t) => sum + (t.total_sum || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </span>
                            </td>
                          </tr>
                        </>
                      ) : (
                        <tr>
                          <td colSpan={allBranches.length + 2} className="px-6 py-20 text-center opacity-40">
                            <Database size={48} className="mb-4 mx-auto" />
                            <p className="font-bold uppercase tracking-[0.2em] text-base">ยังไม่มีข้อมูลสรุปสต็อก</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              </motion.div>
            )}

      </AnimatePresence>

      <AnimatePresence>
        {status.message && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`fixed bottom-8 left-1/2 z-50 flex max-w-[min(92vw,28rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border bg-[#020617]/95 px-4 py-3.5 pr-3 shadow-2xl backdrop-blur-md ${
              status.type === 'success' ? 'border-emerald-500/35 text-emerald-300' : 'border-rose-500/35 text-rose-300'
            }`}
            role="status"
          >
            {status.type === 'success' ? <CheckCircleIcon size={22} className="shrink-0" /> : <AlertCircle size={22} className="shrink-0" />}
            <p className="min-w-0 flex-1 text-[13px] font-bold leading-snug">{status.message}</p>
            <button
              type="button"
              onClick={() => setStatus({ type: '', message: '' })}
              className="shrink-0 rounded-xl p-2 text-slate-500 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="ปิดข้อความ"
            >
              <X size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
};

export default ImportDashboard;
