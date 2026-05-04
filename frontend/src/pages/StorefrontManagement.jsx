import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ChevronLeft, LayoutGrid, Plus, Info, Database, Server, HardDrive, 
  ChevronRight, Check, X, Trash2, ArrowRight, Pencil, RotateCcw, Box, MapPin, Hash, DollarSign, Package, TrendingUp,
  FileText, Download, ShoppingBag, Store
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import html2pdf from 'html2pdf.js';

const API_BASE_URL = 'http://localhost:8000';

const StorefrontManagement = ({ onBack }) => {
  const [types, setTypes] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allBranches, setAllBranches] = useState([]);

  const [isAdding, setIsAdding] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');

  const [editingType, setEditingType] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Pagination & Search States
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  const [masterTypes, setMasterTypes] = useState([]);
  const [showMasterList, setShowMasterList] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [salesDataRes, serviceDataRes, branchRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/storefront-sales-data`),
        axios.get(`${API_BASE_URL}/service-sales-data`),
        axios.get(`${API_BASE_URL}/all-branches`)
      ]);
      
      setTypes(salesDataRes.data);
      setServiceTypes(serviceDataRes.data);
      setAllBranches(branchRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);


  // Filter Logic
  const filteredData = types.filter(item => 
    (item.no && item.no.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (item.branch && item.branch.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (item.product_name && item.product_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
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

  const handleAddType = async (explicitName = null) => {
    const nameToUse = explicitName || newTypeName;
    if (!nameToUse || !nameToUse.trim()) return;
    try {
      const formData = new FormData();
      formData.append('name', nameToUse);
      await axios.post(`${API_BASE_URL}/sales-types`, formData);
      setNewTypeName('');
      setIsAdding(false);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Error');
    }
  };

  const handleDeleteType = async (id) => {
    if (!window.confirm('ยืนยันลบรายการขายหน้าร้านนี้?')) return;
    try {
      await axios.delete(`${API_BASE_URL}/sales-types/${id}`);
      fetchData();
    } catch (error) {
      alert('Error');
    }
  };

  const openEditModal = async (type) => {
    if (!type || !type.id) return;
    setEditingType(type);
    setModalLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/sales-types/${type.id}/mappings`);
      setMappedItems(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error:", error);
      setMappedItems([]);
    } finally {
      setModalLoading(false);
    }
  };

  const handleExportPDF = () => {
    // 1. ดึงรายชื่อสาขาที่มีอยู่จริงในข้อมูลยอดขาย (ทั้งหน้าร้านและศูนย์บริการ)
    const uniqueBranches = Array.from(new Set([
      ...types.map(t => String(t.branch || "").trim()),
      ...serviceTypes.map(t => String(t.branch || "").trim())
    ])).filter(name => name !== "" && name !== "null" && name !== "undefined");

    if (uniqueBranches.length === 0) {
      alert("ไม่พบข้อมูลยอดขายสำหรับส่งออก PDF");
      return;
    }

    const summaryData = uniqueBranches.map(branchName => {
      // คำนวณยอดขายหน้าร้าน
      const storefrontTotal = types
        .filter(t => String(t.branch || "").trim() === branchName)
        .reduce((sum, r) => sum + (Number(r.net_value) || 0), 0);
        
      // คำนวณยอดขายศูนย์บริการ
      const serviceTotal = serviceTypes
        .filter(t => String(t.branch || "").trim() === branchName)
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
            <tr style="border-bottom: 1px solid #3b82f6;">
              <th style="text-align: left; padding: 12px 15px; font-size: 13px; font-weight: 800; color: #000; width: 25%;">สาขา</th>
              <th style="text-align: right; padding: 12px 15px; font-size: 13px; font-weight: 800; color: #000;">ขายศูนย์บริการ</th>
              <th style="text-align: right; padding: 12px 15px; font-size: 13px; font-weight: 800; color: #000;">ขายหน้าร้าน</th>
              <th style="text-align: right; padding: 12px 15px; font-size: 13px; font-weight: 900; color: #000; width: 25%;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${summaryData.map((d, index) => `
              <tr style="background: ${index % 2 !== 0 ? '#f8fafc' : '#ffffff'}; border-bottom: 1px solid #eee;">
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

  const safeTypes = Array.isArray(types) ? types : [];
  const grandTotalItems = safeTypes.length;
  const grandTotalValue = safeTypes.reduce((sum, item) => sum + (item.net_value || 0), 0);
  const grandTotalCost = safeTypes.reduce((sum, item) => sum + (item.total_cost || 0), 0);

  return (
    <div className="relative min-h-screen bg-[#020617] text-white font-sans overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none opacity-20">
        <div className="absolute top-0 -left-10 w-[800px] h-[800px] bg-purple-600 rounded-full blur-[160px]" />
        <div className="absolute bottom-0 -right-10 w-[800px] h-[800px] bg-fuchsia-600 rounded-full blur-[160px]" />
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
                  <ShoppingBag className="text-purple-500" /> Storefront Management
                </h1>
                <p className="text-purple-400 font-bold uppercase tracking-[0.3em] text-[10px] mt-1.5 opacity-60">Retail Performance Analytics</p>
              </div>
            </div>
            
            <div className="flex flex-wrap justify-end gap-4">
              <div className="bg-purple-500/10 backdrop-blur-xl px-6 py-3 rounded-[1.5rem] border border-purple-500/30 flex flex-col items-end min-w-[150px]">
                <span className="text-[9px] text-purple-400 font-black uppercase tracking-[0.2em] mb-1">TOTAL TRANSACTIONS</span>
                <span className="text-xl font-black text-white">{grandTotalItems.toLocaleString()}</span>
              </div>
              <div className="bg-purple-600/20 backdrop-blur-xl px-8 py-3 rounded-[1.5rem] border border-purple-500/40 flex flex-col items-end min-w-[200px]">
                <span className="text-[9px] text-purple-300 font-black uppercase tracking-[0.2em] mb-1">TOTAL REVENUE</span>
                <span className="text-2xl font-black text-white">฿{grandTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="bg-slate-600/20 backdrop-blur-xl px-8 py-3 rounded-[1.5rem] border border-slate-500/40 flex flex-col items-end min-w-[200px]">
                <span className="text-[9px] text-slate-400 font-black uppercase tracking-[0.2em] mb-1">TOTAL COST</span>
                <span className="text-2xl font-black text-slate-300">฿{grandTotalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          {/* Full Width Table Content (Queue Style) */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card !p-0 border border-white/10 bg-[#0f172a]/40 flex flex-col min-h-[750px] shadow-2xl relative overflow-hidden backdrop-blur-xl rounded-[2.5rem]">
            
            {/* Table Header / Search Bar */}
            <div className="p-8 border-b border-white/5 bg-white/[0.02] flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-500/20 rounded-2xl text-purple-400 shadow-lg shadow-purple-500/10">
                  <LayoutGrid size={24} />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-lg font-black uppercase tracking-widest text-white italic">Unprocessed Sales Data</h3>
                  <p className="text-[10px] font-bold text-purple-500/60 uppercase tracking-[0.2em]">รายการรอจัดหมวดหมู่ขายหน้าร้าน</p>
                </div>
              </div>

              <div className="flex items-center gap-4 w-full md:w-auto">
                <div className="relative flex-1 md:w-80">
                  <input 
                    type="text" 
                    placeholder="ค้นหา NO., สาขา หรือ ID..." 
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.25rem] px-6 py-4 text-sm outline-none focus:border-purple-500/50 transition-all font-bold text-white placeholder:text-slate-600"
                  />
                </div>
                <button onClick={handleExportPDF} className="bg-purple-600 hover:bg-purple-500 px-6 py-4 rounded-[1.25rem] text-white font-black text-[11px] uppercase tracking-widest transition-all shadow-xl shadow-purple-600/20 flex items-center gap-3 shrink-0">
                  <FileText size={18} /> EXPORT PDF
                </button>
              </div>
            </div>

            {/* Data Table */}
            <div className="flex-1 overflow-auto custom-scrollbar">
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-20">
                  <tr className="bg-[#020617]/80 backdrop-blur-md border-b border-white/5">
                    <th className="px-10 py-6 text-left text-[11px] font-black text-purple-400 uppercase tracking-[0.3em] w-24">ID</th>
                    <th className="px-8 py-6 text-left text-[11px] font-black text-purple-400 uppercase tracking-[0.3em] w-32">NO.</th>
                    <th className="px-8 py-6 text-left text-[11px] font-black text-purple-400 uppercase tracking-[0.3em] w-48">สาขา</th>
                    <th className="px-8 py-6 text-left text-[11px] font-black text-purple-400 uppercase tracking-[0.3em]">ชื่อสินค้า</th>
                    <th className="px-8 py-6 text-center text-[11px] font-black text-purple-400 uppercase tracking-[0.3em] w-32">จำนวน</th>
                    <th className="px-10 py-6 text-right text-[11px] font-black text-purple-400 uppercase tracking-[0.3em] w-48">มูลค่าสินค้า</th>
                    <th className="px-10 py-6 text-right text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] w-48">ราคาทุน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {paginatedData.length > 0 ? paginatedData.map((item, idx) => (
                    <tr key={idx} className="group hover:bg-white/[0.02] transition-colors">
                      <td className="px-10 py-8">
                        <span className="text-sm font-bold text-slate-500">#{item.id || idx + 1}</span>
                      </td>
                      <td className="px-8 py-8">
                        <span className="text-sm font-black text-white italic">{item.no || '-'}</span>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex items-center gap-3">
                          <MapPin size={14} className="text-purple-500" />
                          <span className="text-md font-bold text-white uppercase">{item.branch || 'ทุกสาขา'}</span>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <span className="text-sm font-bold text-slate-300 line-clamp-2 max-w-xl">{item.product_name || '-'}</span>
                      </td>
                      <td className="px-8 py-8 text-center">
                        <span className="text-sm font-black text-white tabular-nums">{(item.quantity || 0).toLocaleString()}</span>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <span className="text-lg font-black text-purple-400 tabular-nums italic">฿{(item.net_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <span className="text-lg font-black text-slate-500 tabular-nums italic">฿{(item.total_cost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="4" className="py-32 text-center">
                        <div className="flex flex-col items-center gap-4 opacity-20">
                          <Database size={64} className="text-purple-500" />
                          <p className="text-xl font-black uppercase tracking-widest">Waiting for Data Source...</p>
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
                    <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Database Sync Active</span>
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
                    <span className="text-xs font-black text-purple-400">PAGE</span>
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

      {/* --- Simple Modal Placeholder --- */}
      <AnimatePresence>
        {editingType && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-12">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingType(null)} className="absolute inset-0 bg-black/95 backdrop-blur-3xl" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full h-full max-w-[95vw] max-h-[90vh] bg-[#020617] rounded-[4rem] border border-white/10 overflow-hidden flex flex-col">
              <div className="p-14 border-b border-white/10 flex justify-between items-center bg-white/[0.01]">
                <div className="flex items-center gap-10">
                  <div className="w-24 h-24 bg-gradient-to-br from-purple-500/20 to-blue-500/10 rounded-[2.5rem] flex items-center justify-center text-purple-400 border border-purple-500/20"><ShoppingBag size={48} /></div>
                  <div>
                      <h2 className="text-6xl font-black tracking-tighter text-white uppercase italic leading-none">{editingType.name}</h2>
                      <p className="text-[14px] text-purple-400/30 font-black uppercase tracking-[0.6em] mt-4">Storefront Transaction Ledger</p>
                  </div>
                </div>
                <button onClick={() => setEditingType(null)} className="p-6 bg-white/5 hover:bg-white/10 rounded-[2rem] text-slate-500 border border-white/5"><X size={36} /></button>
              </div>
              <div className="flex-1 overflow-auto p-20 text-center opacity-20">
                  <Package size={120} className="mx-auto mb-10" />
                  <h3 className="text-4xl font-black uppercase tracking-widest">Transaction Details Engine</h3>
                  <p className="mt-4">Loading encrypted storefront data...</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="w-full py-14 text-center text-white/5 text-[11px] tracking-[1.5em] uppercase font-black bg-black/60 mt-10">EAKSAHA HUB • STOREFRONT ANALYTICS ENGINE v3.3</footer>
    </div>
  );
};

export default StorefrontManagement;
