import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ChevronLeft, LayoutGrid, Plus, Info, Database, Server, HardDrive, 
  ChevronRight, ChevronDown, Check, X, Trash2, ArrowRight, Pencil, RotateCcw, Box, MapPin, Hash, DollarSign, Package,
  FileText, Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2pdf from 'html2pdf.js';

const API_BASE_URL = 'http://localhost:8000';

const CategoryManagement = ({ onBack }) => {
  const [stockSummary, setStockSummary] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // ใช้ดึงรายชื่อสาขาทั้งหมดที่มีในฐานข้อมูล (Persistent Headers)
  const [allBranches, setAllBranches] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 30;

  const [isAdding, setIsAdding] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');

  const [editingType, setEditingType] = useState(null);
  const [mappedItems, setMappedItems] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);

  const [masterTypes, setMasterTypes] = useState([]);
  const [showMasterList, setShowMasterList] = useState(false);

  const [expandedGroup, setExpandedGroup] = useState(null);
  const [expandedItems, setExpandedItems] = useState([]);
  const [expandedLoading, setExpandedLoading] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const scrollIntervalRef = React.useRef(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sumRes, typeRes, branchRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/stock-summary`),
        axios.get(`${API_BASE_URL}/types`),
        axios.get(`${API_BASE_URL}/all-branches`)
      ]);
      
      setStockSummary(Array.isArray(sumRes.data) ? sumRes.data : []);
      setTypes(Array.isArray(typeRes.data) ? typeRes.data : []);
      setAllBranches(Array.isArray(branchRes.data) ? branchRes.data.sort() : []);

      // ดึงคลังหมวดหมู่ทั้งหมด
      const masterRes = await axios.get(`${API_BASE_URL}/master-types`, {
        params: { include_inactive: true },
      });
      setMasterTypes(Array.isArray(masterRes.data) ? masterRes.data : []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = () => {
    // 1. คำนวณข้อมูล
    let grandTotalByBranch = {};
    allBranches.forEach(b => grandTotalByBranch[b] = 0);
    let absoluteTotal = 0;

    const rowsHtml = types.map(type => {
      let rowTotal = 0;
      const branchCols = allBranches.map(branch => {
        const value = type.branches?.[branch]?.sum || 0;
        rowTotal += value;
        grandTotalByBranch[branch] += value;
        return `<td style="text-align: right; padding: 12px; border: 1px solid #dee2e6;">${value.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>`;
      }).join('');

      absoluteTotal += rowTotal;
      return `
        <tr>
          <td style="padding: 12px; border: 1px solid #dee2e6; font-weight: bold; background: #fcfcfc;">${type.name}</td>
          ${branchCols}
          <td style="text-align: right; padding: 12px; border: 1px solid #dee2e6; font-weight: bold; background: #f8f9fa;">${rowTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
        </tr>
      `;
    }).join('');

    const footerCols = allBranches.map(branch => 
      `<td style="text-align: right; padding: 12px; border: 1px solid #dee2e6; font-weight: bold; background: #e9ecef;">${grandTotalByBranch[branch].toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>`
    ).join('');

    // 2. สร้างโครงสร้าง HTML สำหรับการ Export
    const element = document.createElement('div');
    element.innerHTML = `
      <div style="padding: 40px; font-family: 'Sarabun', sans-serif; color: #333; background: white;">
        <div style="display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #333; padding-bottom: 15px; margin-bottom: 20px;">
            <div>
                <h1 style="margin: 0; font-size: 28px; text-transform: uppercase;">Stock Classification Report</h1>
                <p style="margin: 5px 0 0 0; font-size: 14px; color: #666;">สรุปมูลค่าสินทรัพย์แยกตามหมวดหมู่และสาขา</p>
            </div>
            <div style="text-align: right; font-size: 12px; color: #888;">
                วันที่ออกรายงาน: ${new Date().toLocaleString('th-TH')}
            </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <thead>
            <tr style="background: #212529; color: white;">
              <th style="padding: 15px; text-align: left; border: 1px solid #343a40;">ชื่อกลุ่ม</th>
              ${allBranches.map(b => `<th style="padding: 15px; text-align: right; border: 1px solid #343a40;">${b}</th>`).join('')}
              <th style="padding: 15px; text-align: right; border: 1px solid #343a40;">ยอดรวม (Total)</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="background: #dee2e6; font-weight: bold;">
              <td style="padding: 15px; border: 1px solid #adb5bd;">ยอดรวมทั้งหมด (Total)</td>
              ${footerCols}
              <td style="text-align: right; padding: 15px; border: 1px solid #adb5bd; background: #ced4da;">${absoluteTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
            </tr>
          </tbody>
        </table>
        
        <div style="margin-top: 30px; border-top: 1px solid #eee; pt: 10px; text-align: right; font-size: 10px; color: #aaa;">
            เอกสารนี้ถูกสร้างโดยระบบ EAKSAHA Stock Management System
        </div>
      </div>
    `;

    // 3. ตั้งค่าการ Export และสั่งดาวน์โหลด
    const opt = {
      margin:       10,
      filename:     `stock_report_${new Date().getTime()}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'landscape' }
    };

    // สั่ง Download ทันที
    html2pdf().set(opt).from(element).save();
  };

  useEffect(() => {
    fetchData();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleExpandGroup = async (groupName) => {
    if (expandedGroup === groupName) {
      setExpandedGroup(null);
      setExpandedItems([]);
      return;
    }
    setExpandedGroup(groupName);
    setExpandedLoading(true);
    try {
      const encodedGroupName = groupName === "ไม่ระบุกลุ่ม" ? "ไม่ระบุกลุ่ม" : encodeURIComponent(groupName);
      const res = await axios.get(`${API_BASE_URL}/stock-items/${encodedGroupName}`);
      setExpandedItems(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setExpandedLoading(false);
    }
  };

  const startAutoScroll = (containerId, direction) => {
    if (scrollIntervalRef.current) return;
    const container = document.getElementById(containerId);
    if (!container) return;
    scrollIntervalRef.current = setInterval(() => {
      container.scrollTop += direction * 20;
    }, 16);
  };

  const stopAutoScroll = () => {
    if (scrollIntervalRef.current) {
      clearInterval(scrollIntervalRef.current);
      scrollIntervalRef.current = null;
    }
  };

  const handleDragOverScroll = (e, containerId) => {
    e.preventDefault();
    const container = document.getElementById(containerId);
    if (!container) return;

    const threshold = 100;
    const rect = container.getBoundingClientRect();
    const y = e.clientY - rect.top;

    if (y < threshold) {
      startAutoScroll(containerId, -1);
    } else if (y > rect.height - threshold) {
      startAutoScroll(containerId, 1);
    } else {
      stopAutoScroll();
    }
  };

  const handleWheelDuringDrag = (e, containerId) => {
    if (isDragging) {
      const container = document.getElementById(containerId);
      if (container) {
        container.scrollTop += e.deltaY;
      }
    }
  };

  const handleAddType = async (explicitName = null) => {
    const nameToUse = explicitName || newTypeName;
    if (!nameToUse.trim()) return;
    try {
      const formData = new FormData();
      formData.append('name', nameToUse);
      await axios.post(`${API_BASE_URL}/types`, formData);
      setNewTypeName('');
      setIsAdding(false);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Error');
    }
  };

  const handleDeleteType = async (id) => {
    if (!window.confirm('ยืนยันลบหมวดหมู่?')) return;
    try {
      await axios.delete(`${API_BASE_URL}/types/${id}`);
      fetchData();
    } catch (error) {
      alert('Error');
    }
  };

  const handleQuickAssign = async (typeId, productGroupOrCode) => {
    if (!typeId || !productGroupOrCode) return;
    try {
      const formData = new FormData();
      formData.append('product_group', productGroupOrCode);
      formData.append('target_type_id', typeId);
      await axios.post(`${API_BASE_URL}/mappings`, formData);
      
      if (expandedGroup) {
         setExpandedItems(prev => prev.filter(i => i.product_code !== productGroupOrCode));
      }
      fetchData();
    } catch (error) {
      console.error("Mapping error:", error);
    }
  };

  const onDragStart = (e, groupName) => {
    e.dataTransfer.setData("productGroup", groupName);
    setIsDragging(true);
  };

  const onDragEnd = () => {
    setIsDragging(false);
    stopAutoScroll();
  };

  const onDrop = async (e, typeId) => {
    e.preventDefault();
    setIsDragging(false);
    stopAutoScroll();
    const groupName = e.dataTransfer.getData("productGroup");
    if (!groupName) return;

    try {
      const formData = new FormData();
      formData.append('product_group', groupName);
      formData.append('target_type_id', typeId);
      await axios.post(`${API_BASE_URL}/mappings`, formData);
      fetchData();
    } catch (error) {
      console.error("Mapping error:", error);
    }
  };

  const openEditModal = async (type) => {
    setEditingType(type);
    setModalLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/types/${type.id}/mappings`);
      setMappedItems(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setModalLoading(false);
    }
  };

  const handleUnmap = async (mappingId) => {
    try {
      await axios.delete(`${API_BASE_URL}/mappings/${mappingId}`);
      const res = await axios.get(`${API_BASE_URL}/types/${editingType.id}/mappings`);
      setMappedItems(Array.isArray(res.data) ? res.data : []);
      fetchData();
    } catch (error) {
      alert('Error');
    }
  };

  const handleClearAllMappings = async () => {
    if (!window.confirm('ยกเลิกทั้งหมด?')) return;
    try {
      await axios.delete(`${API_BASE_URL}/types/${editingType.id}/mappings`);
      setEditingType(null);
      fetchData();
    } catch (error) {
      alert('Error');
    }
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = stockSummary.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(stockSummary.length / itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      document.getElementById('stockTableContainer')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // --- CALC GRAND TOTALS (Mapped Items) ---
  const grandTotalItems = types.reduce((sum, type) => sum + (type.item_count || 0), 0);
  const grandTotalValue = types.reduce((sum, type) => sum + (type.total_sum || 0), 0);

  return (
    <div className="relative min-h-screen bg-[#020a1a] text-white font-sans overflow-x-hidden">
      {/* Background Decor */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-30">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1200px] h-[520px] bg-blue-600/30 rounded-full blur-[150px]" />
        <div className="absolute bottom-[-180px] -left-24 w-[700px] h-[700px] bg-blue-500/20 rounded-full blur-[170px]" />
        <div className="absolute bottom-[-220px] -right-24 w-[760px] h-[760px] bg-indigo-700/20 rounded-full blur-[180px]" />
      </div>

      <main className="relative z-10 w-full min-h-screen flex flex-col items-center">
        <div className="w-full px-4 sm:px-6 pb-8 h-full flex flex-col">
          
          <div className="grid grid-cols-1 lg:grid-cols-[0.92fr_1.08fr] gap-10 flex-1">
            
            {/* ซีกซ้าย: รายการสต็อก (Queue) */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card !p-0 border-t-2 border-t-blue-500 bg-[#051026]/70 flex flex-col overflow-hidden min-h-[750px] shadow-2xl relative lg:ml-2">
              <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.03]">
                <div className="flex items-center gap-4">
                  <Server className="text-blue-500" size={20} />
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-300 italic">Unprocessed Stock Queue</h3>
                </div>
                <div className="hidden sm:flex items-center gap-2 text-[10px] text-slate-500 font-black uppercase italic animate-pulse">
                   Drag group to category <ArrowRight size={14} className="text-blue-400" />
                </div>
              </div>
              
              <div id="stockTableContainer" onDragOver={(e) => handleDragOverScroll(e, 'stockTableContainer')} onDragLeave={stopAutoScroll} onWheel={(e) => handleWheelDuringDrag(e, 'stockTableContainer')} className="flex-1 overflow-auto custom-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#020617] shadow-xl z-20">
                    <tr>
                      <th className="px-10 py-5 text-[10px] font-black uppercase tracking-widest text-blue-400 w-24 border-b border-white/5">REF ID</th>
                      <th className="px-10 py-5 text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-white/5">PRODUCT GROUP NAME (MERGED)</th>
                      <th className="px-10 py-5 text-[10px] font-black uppercase tracking-widest text-slate-500 text-center border-b border-white/5">QTY</th>
                      <th className="px-10 py-5 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right border-b border-white/5">GROUP VALUE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {currentItems.map((item) => (
                      <React.Fragment key={item.product_group}>
                        <tr draggable onDragStart={(e) => onDragStart(e, item.product_group)} onDragEnd={onDragEnd} className="hover:bg-blue-600/[0.08] transition-all group cursor-grab active:cursor-grabbing border-l-2 border-l-transparent hover:border-l-blue-500">
                          <td className="px-10 py-5 text-[11px] font-black text-slate-700 italic flex items-center">
                            <button onClick={(e) => { e.stopPropagation(); handleExpandGroup(item.product_group); }} className="p-1.5 bg-white/5 hover:bg-blue-500/20 text-slate-400 hover:text-blue-400 rounded-lg mr-2 transition-all cursor-pointer">
                              {expandedGroup === item.product_group ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                            #{item.id}
                          </td>
                          <td className="px-10 py-5">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex flex-col min-w-0">
                                    <span className="text-sm font-black text-slate-100 group-hover:text-blue-300 uppercase transition-colors tracking-tight truncate">{item.product_group}</span>
                                    <span className="text-[9px] text-slate-500 font-bold uppercase mt-1 tracking-widest">Ready for classification</span>
                                </div>
                                <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                                  <select 
                                    onChange={(e) => handleQuickAssign(e.target.value, item.product_group)}
                                    className="bg-transparent text-emerald-400 border-none rounded-none px-0 py-0 text-[10px] font-bold outline-none cursor-pointer transition-all appearance-none text-right min-w-[92px]"
                                    defaultValue=""
                                  >
                                    <option value="" disabled>MOVE TO</option>
                                    {types.map(t => <option key={t.id} value={t.id} className="bg-slate-900 text-white">{t.name}</option>)}
                                  </select>
                                </div>
                              </div>
                          </td>
                          <td className="px-10 py-5 text-center">
                              <span className="px-3 py-1 bg-white/5 rounded-xl text-[10px] font-black text-slate-400 border border-white/5 group-hover:bg-blue-500/10 group-hover:text-blue-300 transition-all">{item.record_count} Records</span>
                          </td>
                          <td className="px-10 py-5 text-sm font-black text-emerald-400 text-right tabular-nums tracking-tighter italic">฿{(item.total_value || 0).toLocaleString()}</td>
                        </tr>
                        
                        {/* Expanded Items List */}
                        {expandedGroup === item.product_group && (
                          <tr>
                            <td colSpan="4" className="bg-black/40 px-8 py-4 border-l-2 border-blue-500/50">
                               {expandedLoading ? (
                                  <div className="text-center py-4 text-blue-400 text-xs font-bold animate-pulse">Loading individual items...</div>
                               ) : (
                                  <div className="space-y-2">
                                     {expandedItems.map(subItem => (
                                         <div key={subItem.product_code} draggable onDragStart={(e) => { e.stopPropagation(); onDragStart(e, subItem.product_code); }} onDragEnd={(e) => { e.stopPropagation(); onDragEnd(); }} className="flex justify-between items-center bg-white/5 hover:bg-blue-500/20 p-3 rounded-xl border border-white/5 cursor-grab active:cursor-grabbing transition-all group/sub">
                                            <div className="flex flex-col">
                                               <span className="text-xs font-bold text-slate-300 group-hover/sub:text-blue-300 transition-colors">{subItem.product_name}</span>
                                               <span className="text-[9px] text-slate-500 uppercase tracking-widest mt-0.5">{subItem.product_code}</span>
                                            </div>
                                            <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
                                               <span className="text-xs font-black text-emerald-400 tabular-nums">฿{(subItem.total_value || 0).toLocaleString()}</span>
                                               <select 
                                                 onChange={(e) => handleQuickAssign(e.target.value, subItem.product_code)}
                                                 className="bg-transparent text-blue-400 border-none rounded-none px-0 py-0 text-[9px] font-bold outline-none cursor-pointer transition-all appearance-none text-center min-w-[90px]"
                                                 defaultValue=""
                                               >
                                                  <option value="" disabled>MOVE TO</option>
                                                  {types.map(t => <option key={t.id} value={t.id} className="bg-slate-900 text-white">{t.name}</option>)}
                                               </select>
                                            </div>
                                         </div>
                                     ))}
                                     {expandedItems.length === 0 && <div className="text-center py-4 text-slate-500 text-xs font-bold">No individual items found.</div>}
                                  </div>
                               )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                    {currentItems.length === 0 && !loading && (
                      <tr>
                        <td colSpan="4" className="py-40 text-center flex flex-col items-center justify-center gap-6 opacity-10">
                           <Package size={100} className="text-blue-500" />
                           <p className="text-2xl font-black uppercase tracking-[1em]">Fully Classified</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-6 bg-slate-950 border-t border-white/5 flex justify-between items-center z-20">
                <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-2xl transition-all text-[11px] font-black uppercase shadow-inner border border-white/5">Prev</button>
                <div className="flex flex-col items-center">
                    <span className="text-[10px] text-slate-600 font-extrabold uppercase tracking-widest italic leading-none">Group Page</span>
                    <span className="text-[14px] font-black text-white mt-1 tabular-nums">{currentPage} / {totalPages || 1}</span>
                </div>
                <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-20 rounded-2xl transition-all text-[11px] font-black uppercase shadow-lg shadow-blue-900/20">Next</button>
              </div>
            </motion.div>

            {/* ซีกขวา: หมวดหมู่ */}
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="glass-card !p-10 border-t-2 border-t-blue-500 bg-[#07162f]/60 flex flex-col min-h-[750px] shadow-2xl relative overflow-hidden backdrop-blur-xl">
              <div className="flex justify-between items-center mb-12 relative z-10">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-500/20 rounded-[1.25rem] text-blue-400 shadow-xl shadow-blue-500/10"><LayoutGrid size={24} /></div>
                    <div className="flex flex-col">
                        <h3 className="text-[12px] font-black uppercase tracking-[0.28em] text-blue-100">Classification Master Hub</h3>
                        <p className="text-[9px] font-bold text-blue-300/60 uppercase">Real-time Multi-Branch Analytics</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-4">
                  {/* ปุ่มเปิด Popup เลือกจาก Master */}
                  {/* Export PDF Button */}
                  {!isAdding && (
                    <button 
                      onClick={handleExportPDF} 
                      className="bg-blue-600/20 hover:bg-blue-600/30 px-6 py-4 rounded-[1.5rem] text-blue-300 font-black text-[11px] uppercase tracking-widest transition-all border border-blue-400/30 flex items-center gap-3 shadow-xl"
                    >
                      <FileText size={18} /> EXPORT PDF
                    </button>
                  )}

                  {/* ปุ่มเปิด Popup เลือกจาก Master */}
                  {!isAdding && (
                    <button 
                      onClick={() => setShowMasterList(true)} 
                      className="bg-white/5 hover:bg-white/10 px-6 py-4 rounded-[1.5rem] text-blue-300 font-black text-[11px] uppercase tracking-widest transition-all border border-blue-400/25 flex items-center gap-3 shadow-xl"
                    >
                      <HardDrive size={18} /> SELECT MASTER
                    </button>
                  )}

                  {!isAdding ? (
                    <button onClick={() => { setIsAdding(true); setShowMasterList(false); }} className="bg-blue-600 hover:bg-blue-700 px-8 py-4 rounded-[1.5rem] text-white font-black text-[11px] uppercase tracking-widest transition-all shadow-2xl shadow-blue-700/30 flex items-center gap-3">
                      <Plus size={18} /> NEW GROUP
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 animate-in fade-in slide-in-from-right-4 duration-300">
                      <input 
                        autoFocus 
                        value={newTypeName} 
                        onChange={(e) => setNewTypeName(e.target.value)} 
                        onKeyDown={(e) => e.key === 'Enter' && handleAddType()} 
                        placeholder="Name..." 
                        className="bg-white/5 border border-emerald-500/30 rounded-2xl px-5 py-3 text-sm outline-none w-48 text-white font-bold" 
                      />
                      <button onClick={handleAddType} className="p-3.5 bg-emerald-600 rounded-2xl text-white shadow-lg hover:bg-emerald-500 transition-all"><Check size={20} /></button>
                      <button onClick={() => { setIsAdding(false); setNewTypeName(''); }} className="p-3.5 bg-white/5 rounded-2xl text-slate-400 border border-white/5"><X size={20} /></button>
                    </div>
                  )}
                </div>
              </div>

              <div id="masterTableContainer" onDragOver={(e) => handleDragOverScroll(e, 'masterTableContainer')} onDragLeave={stopAutoScroll} onWheel={(e) => handleWheelDuringDrag(e, 'masterTableContainer')} className="flex-1 overflow-auto custom-scrollbar space-y-8 pr-2 pb-10">
                {types.map((type) => (
                  <motion.div key={type.id} onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(e, type.id)} className="group relative flex flex-col p-10 bg-white/[0.02] rounded-[3rem] border border-white/5 hover:border-emerald-500/40 hover:bg-emerald-500/[0.04] transition-all duration-500 shadow-2xl">
                    <div className="flex justify-between items-start mb-10 relative z-10">
                       <div className="flex items-center gap-8">
                          <div className="w-20 h-20 bg-gradient-to-br from-emerald-500/10 to-indigo-500/10 rounded-[2rem] flex items-center justify-center border border-emerald-500/10 group-hover:scale-110 transition-transform duration-700 shadow-2xl">
                             <Box size={36} className="text-emerald-400" />
                          </div>
                          <div className="flex flex-col">
                             <span className="font-black text-4xl text-white tracking-tighter uppercase italic group-hover:text-emerald-300 transition-colors leading-none">{type.name}</span>
                             <div className="flex items-center gap-2.5 mt-4 opacity-60">
                                <span className="text-[11px] text-emerald-400 font-black uppercase tracking-[0.2em]">{type.item_count.toLocaleString()} ITEMS CLASSIFIED</span>
                             </div>
                          </div>
                       </div>
                       <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-all transform translate-x-6 group-hover:translate-x-0 duration-500">
                          <button onClick={() => openEditModal(type)} className="p-4 bg-white/5 hover:bg-emerald-500/20 text-emerald-400 rounded-2xl border border-white/5 shadow-lg shadow-emerald-950/20"><Pencil size={20} /></button>
                          <button onClick={() => handleDeleteType(type.id)} className="p-4 bg-white/5 hover:bg-rose-500/20 text-rose-400 rounded-2xl border border-white/5 shadow-lg shadow-rose-950/20"><Trash2 size={20} /></button>
                       </div>
                    </div>

                    {/* --- PERSISTENT ANALYTICS MATRIX --- */}
                    <div className="bg-slate-950/80 rounded-[2.5rem] border border-white/5 overflow-hidden mb-6 shadow-inner ring-1 ring-white/5 backdrop-blur-xl">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 border-b border-white/5 bg-white/[0.01]">
                            {allBranches.map(branch => {
                                const bData = type.branches?.[branch] || { sum: 0, count: 0 };
                                return (
                                    <div key={branch} className="p-6 flex flex-col items-center hover:bg-emerald-500/5 transition-all group/branch border-r border-b border-white/5">
                                        <div className="w-full flex justify-between items-center mb-3">
                                            <span className="text-[12px] font-black text-white uppercase tracking-[0.2em] bg-white/5 px-2.5 py-1 rounded-xl border border-white/10 group-hover/branch:border-emerald-500/30 group-hover/branch:text-emerald-300 transition-all">{branch}</span>
                                        </div>
                                        <div className="w-full flex flex-col items-center gap-1">
                                            <div className="flex items-center gap-2 text-slate-500">
                                                <Hash size={10} className="opacity-40" />
                                                <span className="text-[10px] font-black uppercase tracking-tighter tabular-nums">{bData.count.toLocaleString()} ITEMS</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[14px] font-black text-emerald-400 tabular-nums italic tracking-tighter">฿{bData.sum.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            
                            {/* Total Grand Summary Card */}
                            <div className="p-6 bg-emerald-500/10 flex flex-col items-center flex-1 min-w-[150px] border-b border-white/5">
                                <span className="text-[12px] font-black text-emerald-400 uppercase tracking-[0.3em] bg-emerald-500/10 px-4 py-1 rounded-xl border border-emerald-500/20 mb-3 shadow-[0_0_15px_rgba(16,185,129,0.1)]">TOTAL SUM</span>
                                <div className="w-full flex flex-col items-center gap-1">
                                    <span className="text-[10px] font-black text-emerald-600/80 uppercase tracking-tighter">{type.item_count.toLocaleString()} ITEMS ACROSS ALL</span>
                                    <span className="text-[18px] font-black text-white tabular-nums italic tracking-tighter drop-shadow-lg">฿{type.total_sum.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {editingType && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-12">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingType(null)} className="absolute inset-0 bg-black/95 backdrop-blur-3xl" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 60 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 60 }} className="relative w-full h-full max-w-[95vw] max-h-[90vh] bg-[#020617] rounded-[4rem] border border-white/10 shadow-[0_0_120px_rgba(0,0,0,1)] overflow-hidden flex flex-col ring-2 ring-white/5">
              <div className="p-14 border-b border-white/10 flex justify-between items-center bg-white/[0.01]">
                <div className="flex items-center gap-10">
                  <div className="w-24 h-24 bg-gradient-to-br from-emerald-500/20 to-blue-500/10 rounded-[2.5rem] flex items-center justify-center text-emerald-400 border border-emerald-500/20 shadow-3xl"><Box size={48} /></div>
                  <div>
                      <h2 className="text-6xl font-black tracking-tighter text-white uppercase italic leading-none">{editingType.name}</h2>
                      <p className="text-[14px] text-emerald-400/30 font-black uppercase tracking-[0.6em] mt-4">Audit Protocol & Data Extraction Engine</p>
                  </div>
                </div>
                <div className="flex items-center gap-10">
                  <button onClick={handleClearAllMappings} className="flex items-center gap-4 px-12 py-6 text-rose-400 hover:bg-rose-500/10 rounded-[2rem] transition-all text-xs font-black border border-rose-500/20 uppercase tracking-[0.3em] shadow-2xl">
                     <RotateCcw size={20} /> FULL SYSTEM PURGE
                  </button>
                  <button onClick={() => setEditingType(null)} className="p-6 bg-white/5 hover:bg-white/10 rounded-[2rem] text-slate-500 border border-white/5"><X size={36} /></button>
                </div>
              </div>
              <div className="flex-1 overflow-auto custom-scrollbar p-0">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-[#020617] shadow-2xl z-20">
                      <tr>
                        <th className="px-14 py-10 text-[12px] font-black uppercase text-blue-500 border-b border-white/5 tracking-widest">RECORD ID</th>
                        <th className="px-14 py-10 text-[12px] font-black uppercase text-slate-600 border-b border-white/5 tracking-widest">BRANCH LOC</th>
                        <th className="px-14 py-10 text-[12px] font-black uppercase text-slate-600 border-b border-white/5 tracking-widest">PRODUCT CLASS</th>
                        <th className="px-14 py-10 text-[12px] font-black uppercase text-slate-600 border-b border-white/5 tracking-widest">VALUATION</th>
                        <th className="px-14 py-10 text-[12px] font-black uppercase text-emerald-500 text-right border-b border-white/5 tracking-widest">COMMAND</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {mappedItems.map((item, i) => (
                        <tr key={i} className="hover:bg-white/[0.02] transition-colors group">
                          <td className="px-14 py-10"><span className="text-[12px] font-black text-slate-700 italic font-mono tracking-tighter">#{item.id}</span></td>
                          <td className="px-14 py-10"><span className="px-4 py-1.5 bg-white/5 rounded-2xl text-[12px] font-black text-slate-400 border border-white/10 tracking-widest">{item.branch}</span></td>
                          <td className="px-14 py-10 text-xl font-black text-white uppercase group-hover:text-blue-400 transition-colors tracking-tight italic">{item.product_group}</td>
                          <td className="px-14 py-10 text-xl font-black text-emerald-500 tabular-nums tracking-tighter italic">฿{(item.total_value || 0).toLocaleString()}</td>
                          <td className="px-14 py-10 text-right">
                             <button onClick={() => handleUnmap(item.mapping_id)} className="px-10 py-5 bg-blue-600/5 hover:bg-blue-600/30 text-blue-400 rounded-3xl text-[12px] font-black border border-blue-600/20 opacity-0 group-hover:opacity-100 shadow-3xl transition-all uppercase tracking-widest">Release</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
              </div>
              <div className="p-14 bg-black/80 border-t border-white/10 flex justify-between items-center backdrop-blur-xl">
                 <div className="flex gap-14">
                    <div className="flex flex-col"><span className="text-[11px] text-slate-500 font-extrabold uppercase tracking-[0.4em] mb-2 leading-none">Scanned Entropy</span><span className="text-4xl font-black text-white italic tracking-tighter leading-none">{mappedItems.length.toLocaleString()}</span></div>
                    <div className="flex flex-col"><span className="text-[11px] text-emerald-500/60 font-extrabold uppercase tracking-[0.4em] mb-2 leading-none">Net Liquid Asset</span><span className="text-4xl font-black text-emerald-400 italic tracking-tighter leading-none">฿{mappedItems.reduce((s, i) => s + (i.total_value || 0), 0).toLocaleString()}</span></div>
                 </div>
                 <div className="text-[12px] font-black text-slate-800 uppercase tracking-[1em] italic select-none">Enterprise Suite v3.3 Auditor</div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showMasterList && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowMasterList(false)}
                className="absolute inset-0 bg-slate-950/80 backdrop-blur-2xl"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-[#0a1f1a] border border-emerald-500/30 rounded-[3rem] shadow-[0_50px_100px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col"
            >
              <div className="p-10 border-b border-white/5 bg-white/[0.02] flex justify-between items-center">
                <div className="flex items-center gap-6">
                    <div className="p-4 bg-emerald-500/20 rounded-3xl text-emerald-400 shadow-2xl shadow-emerald-500/20">
                        <Database size={32} />
                    </div>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic">Master Category Hub</h2>
                        <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.4em] mt-1">Select an existing category to activate</p>
                    </div>
                </div>
                <button onClick={() => setShowMasterList(false)} className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl text-slate-400 border border-white/5 transition-all">
                    <X size={24} />
                </button>
              </div>

              <div className="max-h-[50vh] overflow-auto custom-scrollbar p-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {masterTypes.map(m => {
                  const isActive = types.some(t => t.name === m.name);
                  return (
                    <button 
                      key={m.id}
                      disabled={isActive}
                      onClick={() => {
                        if (isActive) return;
                        handleAddType(m.name); // ส่งชื่อตรงๆ เข้าไปเลย
                        setShowMasterList(false);
                      }}
                      className={`group relative text-left p-8 rounded-[2.5rem] border transition-all duration-500 flex items-center justify-between overflow-hidden ${
                        isActive 
                        ? 'bg-emerald-500/5 border-emerald-500/10 opacity-40 cursor-default' 
                        : 'bg-white/[0.03] hover:bg-emerald-500/[0.08] border-white/5 hover:border-emerald-500/40 hover:shadow-[0_0_40px_rgba(16,185,129,0.15)] hover:-translate-y-1 cursor-pointer'
                      }`}
                    >
                      {/* Hover Glow Gradient */}
                      {!isActive && (
                        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 via-emerald-500/5 to-emerald-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
                      )}

                      <div className="flex flex-col relative z-10">
                        <span className={`text-xl font-black uppercase tracking-tight transition-all duration-500 ${isActive ? 'text-emerald-500/40' : 'text-white group-hover:text-emerald-300 group-hover:tracking-normal'}`}>
                            {m.name}
                        </span>
                        <div className="flex items-center gap-3 mt-2">
                            <div className={`w-2 h-2 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)] ${isActive ? 'bg-emerald-800' : 'bg-emerald-400 animate-pulse'}`} />
                            <span className={`text-[10px] font-black uppercase tracking-[0.2em] transition-colors ${isActive ? 'text-slate-700' : 'text-slate-500 group-hover:text-emerald-500/70'}`}>
                                {isActive ? 'In Deployment' : 'Available for Hub'}
                            </span>
                        </div>
                      </div>

                      <div className="relative z-10">
                        {isActive ? (
                            <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-500/50">
                                <Check size={24} />
                            </div>
                        ) : (
                            <div className="p-4 bg-white/5 group-hover:bg-emerald-500 group-hover:text-white rounded-[1.5rem] transition-all duration-500 shadow-xl group-hover:shadow-emerald-500/40 group-hover:scale-110">
                                <Plus size={24} className="transform group-hover:rotate-90 transition-transform duration-500" />
                            </div>
                        )}
                      </div>
                    </button>
                  );
                })}
                
                {masterTypes.length === 0 && (
                  <div className="col-span-full py-20 text-center flex flex-col items-center gap-6 opacity-20">
                    <Box size={80} />
                    <div className="flex flex-col">
                        <span className="text-xl font-black uppercase tracking-[0.5em]">Master Hub Empty</span>
                        <span className="text-[10px] font-bold uppercase tracking-widest mt-2">No categories found in database. Create your first one!</span>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-8 bg-black/40 border-t border-white/5 text-center">
                 <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.5em]">Enterprise Logistics Auditor v3.3</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="w-full py-14 text-center text-white/5 text-[11px] tracking-[1.5em] uppercase font-black bg-black/60 mt-10">EAKSAHA HUB • MASTER LOGISTICS ANALYTICS ENGINE v3.3</footer>
    </div>
  );
};

export default CategoryManagement;
