import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ChevronLeft, LayoutGrid, Database, ChevronRight, Check, X, Pencil, Box, MapPin, 
  FileText, ShoppingBag, Settings, Package, HardDrive, Hash, Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import html2pdf from 'html2pdf.js';

const API_BASE_URL = 'http://localhost:8000';

const ServiceManagement = ({ onBack }) => {
  const [types, setTypes] = useState([]);
  const [storefrontTypes, setStorefrontTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allBranches, setAllBranches] = useState([]);

  // Pagination & Search States
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [serviceDataRes, storefrontDataRes, branchRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/service-sales-data`),
        axios.get(`${API_BASE_URL}/storefront-sales-data`),
        axios.get(`${API_BASE_URL}/all-branches`)
      ]);
      setTypes(serviceDataRes.data);
      setStorefrontTypes(storefrontDataRes.data);
      setAllBranches(branchRes.data);
    } catch (error) {
      console.error("Error fetching service data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const safeTypes = Array.isArray(types) ? types : [];
  const grandTotalItems = safeTypes.length;
  
  // คำนวณยอดเงินเฉพาะ อะไหล่ และ น้ำมัน
  const isSparePartOrOil = (type) => {
    const cat = String(type || "").trim().lowerCase?.() || String(type || "").trim().toLowerCase();
    return cat === 'spare part' || cat === 'oil';
  };

  const grandTotalValue = safeTypes.reduce((sum, item) => {
    if (isSparePartOrOil(item.job_type)) {
      return sum + (item.net_value || 0);
    }
    return sum;
  }, 0);

  const grandTotalCost = safeTypes.reduce((sum, item) => {
    if (isSparePartOrOil(item.job_type)) {
      return sum + (item.total_cost || 0);
    }
    return sum;
  }, 0);

  // Filter & Paginate Logic
  const filteredData = safeTypes.filter(item => 
    (item.branch && item.branch.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (item.job_name && item.job_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (item.id && String(item.id).includes(searchTerm))
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleExportPDF = () => {
    // 1. เตรียมข้อมูลสรุปแยกตามสาขา (รวมทั้งศูนย์และหน้าร้าน)
    // 1. ดึงรายชื่อสาขาที่มีอยู่จริงในข้อมูลยอดขาย (ทั้งหน้าร้านและศูนย์บริการ)
    const uniqueBranches = Array.from(new Set([
      ...types.map(t => String(t.branch || "").trim()),
      ...storefrontTypes.map(t => String(t.branch || "").trim())
    ])).filter(name => name !== "" && name !== "null" && name !== "undefined");

    if (uniqueBranches.length === 0) {
      alert("ไม่พบข้อมูลยอดขายสำหรับส่งออก PDF");
      return;
    }

    const summaryData = uniqueBranches.map(branchName => {
      // คำนวณยอดขายหน้าร้าน (จาก storefrontTypes)
      const storefrontTotal = storefrontTypes
        .filter(t => String(t.branch || "").trim() === branchName)
        .reduce((sum, r) => sum + (Number(r.net_value) || 0), 0);
        
      // คำนวณยอดขายศูนย์บริการ (กรองเฉพาะอะไหล่และน้ำมันตามเงื่อนไขเดิม)
      const serviceTotal = types
        .filter(t => String(t.branch || "").trim() === branchName && isSparePartOrOil(t.job_type))
        .reduce((sum, r) => sum + (Number(r.net_value) || 0), 0);
        
      return { 
        name: branchName, 
        service: serviceTotal, 
        storefront: storefrontTotal,
        total: serviceTotal + storefrontTotal 
      };
    }).sort((a, b) => a.name.localeCompare(b.name, 'th'));

    const grandService = summaryData.reduce((sum, d) => sum + d.service, 0);
    const grandStorefront = summaryData.reduce((sum, d) => sum + d.storefront, 0);
    const grandTotal = summaryData.reduce((sum, d) => sum + d.total, 0);

    // 2. สร้างโครงสร้าง HTML สำหรับ PDF (เลียนแบบรูปตัวอย่าง)
    const element = document.createElement('div');
    element.innerHTML = `
      <div style="padding: 40px; font-family: 'Sarabun', sans-serif; color: #333; background: white; min-height: 290mm;">
        <div style="border-bottom: 2px solid #1e293b; padding-bottom: 10px; margin-bottom: 20px;">
            <h2 style="margin: 0; font-weight: 800; color: #000; font-size: 18px; text-transform: uppercase;">ยอดขายแยกประเภท</h2>
        </div>
        
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
          <thead>
            <tr style="border-bottom: 1px solid #10b981;">
              <th style="text-align: left; padding: 12px 15px; font-size: 13px; font-weight: 800; color: #000; width: 25%;">สาขา</th>
              <th style="text-align: right; padding: 12px 15px; font-size: 13px; font-weight: 800; color: #000;">ขายศูนย์บริการ</th>
              <th style="text-align: right; padding: 12px 15px; font-size: 13px; font-weight: 800; color: #000;">ขายหน้าร้าน</th>
              <th style="text-align: right; padding: 12px 15px; font-size: 13px; font-weight: 900; color: #000; width: 25%;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${summaryData.map((d, index) => `
              <tr style="background: ${index % 2 !== 0 ? '#f0fdf4' : '#ffffff'}; border-bottom: 1px solid #eee;">
                <td style="padding: 10px 15px; font-size: 13px; font-weight: 600;">${d.name}</td>
                <td style="padding: 10px 15px; text-align: right; font-size: 13px;">${d.service > 0 ? d.service.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}</td>
                <td style="padding: 10px 15px; text-align: right; font-size: 13px;">${d.storefront > 0 ? d.storefront.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}</td>
                <td style="padding: 10px 15px; text-align: right; font-size: 14px; font-weight: 900; color: #000; border-left: 1px solid #e2e8f0;">${d.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot style="border-top: 2px solid #1e293b;">
            <tr style="background: #ffffff; font-weight: 900;">
              <td style="padding: 15px; font-size: 14px; color: #000;">Total</td>
              <td style="padding: 15px; text-align: right; font-size: 14px; color: #000;">${grandService.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              <td style="padding: 15px; text-align: right; font-size: 14px; color: #000;">${grandStorefront.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              <td style="padding: 15px; text-align: right; font-size: 16px; color: #000; border-left: 1px solid #e2e8f0;">${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            </tr>
          </tfoot>
        </table>
        
        <div style="margin-top: 60px; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 20px; border-top: 1px dashed #ddd;">
          <div style="font-size: 10px; color: #94a3b8;">
            EAKSAHA Stock Import System | Summary Sales Report
          </div>
          <div style="text-align: right; font-size: 10px; color: #94a3b8;">
            วันที่พิมพ์: ${new Date().toLocaleString('th-TH')}
          </div>
        </div>
      </div>
    `;

    const opt = {
      margin: 10,
      filename: `Summary_Sales_Report_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg', quality: 1 },
      html2canvas: { scale: 3, useCORS: true, letterRendering: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    if (typeof html2pdf === 'function') {
      html2pdf().from(element).set(opt).save();
    }
  };

  return (
    <div className="relative min-h-screen bg-[#020617] text-white font-sans overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none opacity-20">
        <div className="absolute top-0 -left-10 w-[800px] h-[800px] bg-emerald-600 rounded-full blur-[160px]" />
        <div className="absolute bottom-0 -right-10 w-[800px] h-[800px] bg-teal-600 rounded-full blur-[160px]" />
      </div>

      <main className="relative z-10 w-full min-h-screen flex flex-col items-center">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-8 h-full flex flex-col">
          
          {/* Header Bar */}
          <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4 border-b border-white/5 pb-8">
            <div className="flex items-center gap-8">
              <button onClick={onBack} className="p-4 bg-white/5 hover:bg-white/10 rounded-[1.5rem] transition-all border border-white/5 shadow-inner">
                <ChevronLeft size={24} />
              </button>
              <div className="flex flex-col">
                <h1 className="text-3xl font-black tracking-tighter uppercase italic text-white flex items-center gap-3">
                  <Settings className="text-emerald-500" /> Service Management
                </h1>
                <p className="text-emerald-400 font-bold uppercase tracking-[0.3em] text-[10px] mt-1.5 opacity-60">Operations & Service Analytics</p>
              </div>
            </div>
            
            <div className="flex flex-wrap justify-end gap-4">
              <div className="bg-emerald-500/10 backdrop-blur-xl px-6 py-3 rounded-[1.5rem] border border-emerald-500/30 flex flex-col items-end min-w-[150px]">
                <span className="text-[9px] text-emerald-400 font-black uppercase tracking-[0.2em] mb-1">TOTAL TRANSACTIONS</span>
                <span className="text-xl font-black text-white">{grandTotalItems.toLocaleString()}</span>
              </div>
              <div className="bg-emerald-600/20 backdrop-blur-xl px-8 py-3 rounded-[1.5rem] border border-emerald-500/40 flex flex-col items-end min-w-[200px]">
                <span className="text-[9px] text-emerald-300 font-black uppercase tracking-[0.2em] mb-1">TOTAL REVENUE</span>
                <span className="text-2xl font-black text-white">฿{grandTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="bg-slate-600/20 backdrop-blur-xl px-8 py-3 rounded-[1.5rem] border border-slate-500/40 flex flex-col items-end min-w-[200px]">
                <span className="text-[9px] text-slate-400 font-black uppercase tracking-[0.2em] mb-1">TOTAL COST</span>
                <span className="text-2xl font-black text-slate-300">฿{grandTotalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          {/* Full Width Table Content */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card !p-0 border border-white/10 bg-[#0f172a]/40 flex flex-col min-h-[750px] shadow-2xl relative overflow-hidden backdrop-blur-xl rounded-[2.5rem]">
            
            <div className="p-8 border-b border-white/5 bg-white/[0.02] flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-500/20 rounded-2xl text-emerald-400 shadow-lg shadow-emerald-500/10">
                  <LayoutGrid size={24} />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-lg font-black uppercase tracking-widest text-white italic">Unprocessed Service Data</h3>
                  <p className="text-[10px] font-bold text-emerald-500/60 uppercase tracking-[0.2em]">รายการรอจัดหมวดหมู่ขายศูนย์บริการ</p>
                </div>
              </div>

              <div className="flex items-center gap-4 w-full md:w-auto">
                <div className="relative flex-1 md:w-80">
                  <input 
                    type="text" 
                    placeholder="ค้นหา NO., สาขา หรือ ID..." 
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.25rem] px-6 py-4 text-sm outline-none focus:border-emerald-500/50 transition-all font-bold text-white placeholder:text-slate-600"
                  />
                  <Search size={18} className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-500" />
                </div>
                <button onClick={handleExportPDF} className="bg-emerald-600 hover:bg-emerald-500 px-6 py-4 rounded-[1.25rem] text-white font-black text-[11px] uppercase tracking-widest transition-all shadow-xl shadow-emerald-600/20 flex items-center gap-3 shrink-0">
                  <FileText size={18} /> EXPORT PDF
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto custom-scrollbar">
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-20">
                  <tr className="bg-[#020617]/80 backdrop-blur-md border-b border-white/5">
                    <th className="px-10 py-6 text-left text-[11px] font-black text-emerald-400 uppercase tracking-[0.3em] w-24">ID</th>
                    <th className="px-8 py-6 text-left text-[11px] font-black text-emerald-400 uppercase tracking-[0.3em] w-48">สาขา</th>
                    <th className="px-8 py-6 text-left text-[11px] font-black text-emerald-400 uppercase tracking-[0.3em]">ชื่องาน</th>
                    <th className="px-8 py-6 text-center text-[11px] font-black text-emerald-400 uppercase tracking-[0.3em] w-32">จำนวน</th>
                    <th className="px-10 py-6 text-right text-[11px] font-black text-emerald-400 uppercase tracking-[0.3em] w-48">ราคาสุทธิ</th>
                    <th className="px-10 py-6 text-right text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] w-48">ราคาทุน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {paginatedData.length > 0 ? paginatedData.map((item, idx) => (
                    <tr key={idx} className="group hover:bg-white/[0.02] transition-colors">
                      <td className="px-10 py-8">
                        <span className="text-sm font-bold text-slate-500">#{item.id}</span>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex items-center gap-3">
                          <MapPin size={14} className="text-emerald-500" />
                          <span className="text-md font-bold text-white uppercase">{item.branch || '-'}</span>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <span className="text-sm font-bold text-slate-300 line-clamp-2 max-w-xl">{item.job_name || '-'}</span>
                      </td>
                      <td className="px-8 py-8 text-center">
                        <span className="text-sm font-black text-white tabular-nums">{(item.quantity || 0).toLocaleString()}</span>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <span className="text-lg font-black text-emerald-400 tabular-nums italic">฿{(item.net_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <span className="text-lg font-black text-slate-500 tabular-nums italic">฿{(item.total_cost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="7" className="py-32 text-center">
                        <div className="flex flex-col items-center gap-4 opacity-20">
                          <Database size={64} className="text-emerald-500" />
                          <p className="text-xl font-black uppercase tracking-widest">Waiting for Service Data...</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer / Pagination */}
            <div className="p-8 bg-white/[0.01] border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-6 px-10">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                  Showing {paginatedData.length} of {filteredData.length} Items
                </span>
                <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Service Sync Active</span>
                </div>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-white/10"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  
                  <div className="flex items-center gap-2 bg-white/5 px-4 py-2.5 rounded-xl border border-white/10">
                    <span className="text-xs font-black text-emerald-400">PAGE</span>
                    <span className="text-sm font-black text-white">{currentPage}</span>
                    <span className="text-xs font-black text-slate-500">OF {totalPages}</span>
                  </div>

                  <button 
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-white/10"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default ServiceManagement;
