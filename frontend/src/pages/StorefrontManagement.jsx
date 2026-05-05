import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CircleDollarSign,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  LayoutGrid,
  MapPin,
  Package,
  Search,
  ShoppingBag,
} from 'lucide-react';
import html2pdf from 'html2pdf.js';

const API_BASE_URL = 'http://localhost:8000';
const ITEMS_PER_PAGE = 100;

const money = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const thStyle = (align = 'left') => ({
  padding: '12px 14px',
  textAlign: align,
  fontSize: '10px',
  fontWeight: 900,
  color: '#FCD34D',
  letterSpacing: '0.08em',
  whiteSpace: 'nowrap',
});

const thIconWrap = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '5px',
};

const StorefrontManagement = ({ onBack }) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [animatedTransactions, setAnimatedTransactions] = useState(0);
  const [animatedRevenue, setAnimatedRevenue] = useState(0);
  const [animatedCost, setAnimatedCost] = useState(0);

  const fetchData = async () => {
    try {
      setLoading(true);
      const storefrontRes = await axios.get(`${API_BASE_URL}/storefront-sales-data`, {
        params: { skip: 0, limit: 3000 },
        timeout: 20000,
      });
      setRows(Array.isArray(storefrontRes.data) ? storefrontRes.data : []);
    } catch (error) {
      console.error('Error fetching storefront data:', error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((item) => {
      const branch = String(item.branch || '').toLowerCase();
      const no = String(item.no || '').toLowerCase();
      const productCode = String(item.product_code || '').toLowerCase();
      const productName = String(item.product_name || '').toLowerCase();
      return (
        branch.includes(q) ||
        no.includes(q) ||
        productCode.includes(q) ||
        productName.includes(q)
      );
    });
  }, [rows, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE));
  const pageSafe = Math.min(currentPage, totalPages);
  const paginatedRows = filteredRows.slice(
    (pageSafe - 1) * ITEMS_PER_PAGE,
    pageSafe * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const totalTransactions = rows.length;
  const totalRevenue = rows.reduce((sum, r) => sum + Number(r.net_value || 0), 0);
  const totalCost = rows.reduce((sum, r) => sum + Number(r.total_cost || 0), 0);

  useEffect(() => {
    const duration = 700;
    const start = performance.now();
    const from = animatedTransactions;
    const to = totalTransactions;
    let rafId;
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedTransactions(Math.round(from + (to - from) * eased));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [totalTransactions]);

  useEffect(() => {
    const duration = 750;
    const start = performance.now();
    const from = animatedRevenue;
    const to = totalRevenue;
    let rafId;
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedRevenue(from + (to - from) * eased);
      if (progress < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [totalRevenue]);

  useEffect(() => {
    const duration = 750;
    const start = performance.now();
    const from = animatedCost;
    const to = totalCost;
    let rafId;
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedCost(from + (to - from) * eased);
      if (progress < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [totalCost]);

  const handleExportPDF = () => {
    const exportPdf = async () => {
      let summary = [];
      try {
        const res = await axios.get(`${API_BASE_URL}/sales-source-summary`, {
          timeout: 25000,
        });
        summary = (Array.isArray(res.data) ? res.data : []).map((r) => ({
          name: r.branch,
          storefront: Number(r.storefront || 0),
          service: Number(r.service || 0),
          total: Number(r.total || 0),
        }));
      } catch (error) {
        console.error('Error fetching summary for export:', error);
        window.alert('ดึงข้อมูลสรุปสำหรับส่งออกไม่สำเร็จ');
        return;
      }

      if (summary.length === 0) {
        window.alert('ไม่พบข้อมูลยอดขายสำหรับส่งออก PDF');
        return;
      }

      const grandStorefront = summary.reduce((s, x) => s + x.storefront, 0);
      const grandService = summary.reduce((s, x) => s + x.service, 0);
      const grandTotal = summary.reduce((s, x) => s + x.total, 0);

      const element = document.createElement('div');
      element.innerHTML = `
      <div style="padding:24px;font-family:'Sarabun','Segoe UI',sans-serif;color:#111;background:#fff;">
        <h2 style="margin:0 0 12px 0;border-bottom:2px solid #111;padding-bottom:8px;">ยอดขายแยกสาขา</h2>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr>
              <th style="text-align:left;border:1px solid #ddd;padding:8px;">สาขา</th>
              <th style="text-align:right;border:1px solid #ddd;padding:8px;">ขายศูนย์บริการ</th>
              <th style="text-align:right;border:1px solid #ddd;padding:8px;">ขายหน้าร้าน</th>
              <th style="text-align:right;border:1px solid #ddd;padding:8px;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${summary
              .map(
                (d) => `
              <tr>
                <td style="border:1px solid #ddd;padding:8px;">${d.name}</td>
                <td style="border:1px solid #ddd;padding:8px;text-align:right;">${money(d.service)}</td>
                <td style="border:1px solid #ddd;padding:8px;text-align:right;">${money(d.storefront)}</td>
                <td style="border:1px solid #ddd;padding:8px;text-align:right;font-weight:700;">${money(d.total)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td style="border:1px solid #ddd;padding:8px;font-weight:700;">Total</td>
              <td style="border:1px solid #ddd;padding:8px;text-align:right;font-weight:700;">${money(grandService)}</td>
              <td style="border:1px solid #ddd;padding:8px;text-align:right;font-weight:700;">${money(grandStorefront)}</td>
              <td style="border:1px solid #ddd;padding:8px;text-align:right;font-weight:700;">${money(grandTotal)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;

      const run = typeof html2pdf === 'function' ? html2pdf : html2pdf?.default;
      if (typeof run !== 'function') {
        window.alert('ไม่สามารถส่งออก PDF ได้');
        return;
      }
      run()
        .from(element)
        .set({
          margin: 8,
          filename: `Summary_Sales_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
          image: { type: 'jpeg', quality: 1 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#fff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .save();
    };

    void exportPdf();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      style={{ minHeight: '100vh', background: '#020617', color: '#fff' }}
    >
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          background: 'rgba(2, 6, 23, 0.86)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
      >
        <div
          style={{
            maxWidth: '1600px',
            margin: '0 auto',
            padding: '10px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={onBack}
              style={{
                width: '34px',
                height: '34px',
                border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: '10px',
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(15,23,42,0.8)',
                color: '#dbeafe',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={16} />
            </button>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingBag size={18} color="#F59E0B" />
              <span style={{ fontSize: '20px', fontWeight: 900, letterSpacing: '0.01em' }}>
                STOREFRONT MANAGEMENT
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <StatPill label="TOTAL TRANSACTIONS" value={animatedTransactions.toLocaleString()} />
            <StatPill label="TOTAL REVENUE" value={`฿${money(animatedRevenue)}`} strong />
            <StatPill label="TOTAL COST" value={`฿${money(animatedCost)}`} muted />
          </div>
        </div>
      </header>

      <main
        style={{
          maxWidth: '1640px',
          margin: '0 auto',
          padding: '0px 28px 24px',
          boxSizing: 'border-box',
        }}
      >
        <section
          style={{
            borderRadius: '16px',
            border: '1px solid rgba(245,158,11,0.34)',
            background:
              'linear-gradient(180deg, rgba(120,53,15,0.22) 0%, rgba(15,23,42,0.78) 55%, rgba(2,6,23,0.88) 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08), 0 14px 34px rgba(0,0,0,0.35)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '14px 16px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <LayoutGrid size={16} color="#F59E0B" />
              <div>
                <div style={{ fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em' }}>
                  UNPROCESSED SALES DATA
                </div>
                <div style={{ fontSize: '10px', color: 'rgba(252,211,77,0.8)' }}>
                  รายการรอจัดหมวดหมู่ขายหน้าร้าน
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '10px',
                  background: 'rgba(2,6,23,0.45)',
                  padding: '0 10px',
                  height: '36px',
                  minWidth: '320px',
                }}
              >
                <Search size={14} color="#F59E0B" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ค้นหา สาขา / NO. / รหัสสินค้า / ชื่อสินค้า"
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    color: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleExportPDF}
                style={{
                  height: '36px',
                  borderRadius: '10px',
                  border: '1px solid rgba(245,158,11,0.58)',
                  background: 'rgba(245,158,11,0.9)',
                  color: '#fff',
                  padding: '0 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '11px',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  cursor: 'pointer',
                }}
              >
                <FileText size={14} />
                EXPORT PDF
              </button>
            </div>
          </div>

          <div style={{ overflow: 'auto', maxHeight: 'calc(100vh - 255px)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1200px' }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
                <tr style={{ background: 'rgba(2,6,23,0.95)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <th style={thStyle('left')}>ID</th>
                  <th style={thStyle('left')}>NO.</th>
                  <th style={thStyle('left')}>
                    <span style={thIconWrap}>
                      <MapPin size={11} />
                      สาขา
                    </span>
                  </th>
                  <th style={thStyle('left')}>
                    <span style={thIconWrap}>
                      <Package size={11} />
                      ชื่อสินค้า
                    </span>
                  </th>
                  <th style={thStyle('center')}>จำนวน</th>
                  <th style={thStyle('right')}>
                    <span style={thIconWrap}>
                      <CircleDollarSign size={11} />
                      มูลค่าสินค้า
                    </span>
                  </th>
                  <th style={thStyle('right')}>
                    <span style={thIconWrap}>
                      <FileText size={11} />
                      ราคาทุน
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '48px 16px', textAlign: 'center', color: '#cbd5e1' }}>
                      กำลังโหลดข้อมูล...
                    </td>
                  </tr>
                ) : paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '48px 16px', textAlign: 'center', color: '#94a3b8' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <Database size={18} />
                        ไม่พบข้อมูล
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((item, idx) => (
                    <tr key={`${item.id || 'i'}-${idx}`} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={tdStyle('#94a3b8')}>#{item.id ?? (pageSafe - 1) * ITEMS_PER_PAGE + idx + 1}</td>
                      <td style={tdStyle('#f8fafc', 800)}>{item.no || '-'}</td>
                      <td style={tdStyle('#e2e8f0', 700)}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <MapPin size={12} color="#F59E0B" />
                          {item.branch || '-'}
                        </span>
                      </td>
                      <td style={tdStyle('#cbd5e1')}>{item.product_name || '-'}</td>
                      <td style={{ ...tdStyle('#f8fafc', 800), textAlign: 'center' }}>
                        {Number(item.quantity || 0).toLocaleString()}
                      </td>
                      <td style={{ ...tdStyle('#FCD34D', 900), textAlign: 'right' }}>฿{money(item.net_value)}</td>
                      <td style={{ ...tdStyle('#94a3b8', 800), textAlign: 'right' }}>฿{money(item.total_cost)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div
            style={{
              padding: '12px 16px',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontSize: '11px', color: '#94a3b8' }}>
              แสดง {(pageSafe - 1) * ITEMS_PER_PAGE + (paginatedRows.length ? 1 : 0)}-
              {Math.min(pageSafe * ITEMS_PER_PAGE, filteredRows.length)} จาก {filteredRows.length} รายการ
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <PagerButton
                disabled={pageSafe <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                icon={<ChevronLeft size={14} />}
              />
              <span style={{ fontSize: '11px', color: '#e2e8f0' }}>
                หน้า {pageSafe} / {totalPages}
              </span>
              <PagerButton
                disabled={pageSafe >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                icon={<ChevronRight size={14} />}
              />
            </div>
          </div>
        </section>
      </main>
    </motion.div>
  );
};

function tdStyle(color, fontWeight = 600) {
  return {
    padding: '12px 14px',
    fontSize: '12px',
    color,
    fontWeight,
    whiteSpace: 'nowrap',
  };
}

function StatPill({ label, value, strong = false, muted = false }) {
  return (
    <div
      style={{
        border: `1px solid ${strong ? 'rgba(245,158,11,0.55)' : muted ? 'rgba(148,163,184,0.22)' : 'rgba(252,211,77,0.28)'}`,
        background: strong
          ? 'rgba(245,158,11,0.24)'
          : muted
            ? 'rgba(30,41,59,0.45)'
            : 'rgba(120,53,15,0.24)',
        borderRadius: '12px',
        padding: '6px 10px',
        minWidth: strong ? '220px' : '160px',
      }}
    >
      <div style={{ fontSize: '9px', color: '#FCD34D', fontWeight: 800, letterSpacing: '0.08em' }}>{label}</div>
      <div style={{ fontSize: strong ? '24px' : '20px', lineHeight: 1.05, fontWeight: 900 }}>{value}</div>
    </div>
  );
}

function PagerButton({ icon, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        width: '30px',
        height: '30px',
        borderRadius: '8px',
        border: '1px solid rgba(255,255,255,0.14)',
        background: disabled ? 'rgba(51,65,85,0.5)' : 'rgba(15,23,42,0.85)',
        color: disabled ? '#64748b' : '#e2e8f0',
        display: 'grid',
        placeItems: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      {icon}
    </button>
  );
}

export default StorefrontManagement;
