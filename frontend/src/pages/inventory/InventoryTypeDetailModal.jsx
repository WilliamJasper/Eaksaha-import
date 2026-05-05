import React, { useEffect, useMemo, useState } from 'react';
import { X, MapPin, FileText, Package, CircleDollarSign, Clock3, Search, Loader2 } from 'lucide-react';
import {
  TYPE_DETAIL_MODAL_COLGROUP,
  typeDetailModalTableStyle,
  typeDetailModalThStyle,
} from './inventoryConstants';

export default function InventoryTypeDetailModal({
  typeDetailModalOpen,
  typeDetailLoading,
  typeDetailRows,
  unmappingBusyId,
  onClose,
  onBackdropMouseDown,
  onUnmapRow,
}) {
  const PAGE_SIZE = 100;
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!typeDetailModalOpen) {
      setSearchInput('');
      setSearchQuery('');
      setPage(0);
    }
  }, [typeDetailModalOpen]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return typeDetailRows;
    return typeDetailRows.filter((row) => {
      const branch = row.branch != null ? String(row.branch).toLowerCase() : '';
      const code = row.product_code != null ? String(row.product_code).toLowerCase() : '';
      const name = row.product_name != null ? String(row.product_name).toLowerCase() : '';
      const group = row.product_group != null ? String(row.product_group).toLowerCase() : '';
      return branch.includes(q) || code.includes(q) || name.includes(q) || group.includes(q);
    });
  }, [typeDetailRows, searchQuery]);

  const applySearch = () => {
    setSearchQuery(searchInput.trim());
    setPage(0);
  };

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * PAGE_SIZE;
  const pageRows = filteredRows.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    setPage((p) => {
      const nextMax = Math.max(0, Math.ceil(filteredRows.length / PAGE_SIZE) - 1);
      return Math.min(Math.max(0, p), nextMax);
    });
  }, [filteredRows.length]);

  if (!typeDetailModalOpen) return null;
  return (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 230,
        background: 'rgba(2, 6, 23, 0.78)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'stretch',
        justifyContent: 'stretch',
        padding: '14px',
      }}
      onMouseDown={onBackdropMouseDown}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="inv-type-detail-title"
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '14px',
          border: '1px solid rgba(147, 197, 253, 0.32)',
          background: 'linear-gradient(180deg, rgba(2, 6, 23, 0.98) 0%, rgba(15, 23, 42, 0.98) 100%)',
          boxShadow: '0 24px 48px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '14px 16px',
            borderBottom: '1px solid rgba(147,197,253,0.24)',
            background: 'rgba(2, 6, 23, 0.6)',
          }}
        >
          <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div id="inv-type-detail-title" style={{ fontSize: '15px', fontWeight: 800, color: '#f8fafc' }}>
              รายการสินค้าในประเภท: {typeDetailModalOpen.name}
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(148,163,184,0.95)' }}>
              ตารางข้อมูลรายการที่ถูกจัดเข้าในประเภทนี้
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                border: '1px solid rgba(148,163,184,0.35)',
                borderRadius: '10px',
                background: 'rgba(15,23,42,0.7)',
                padding: '0 10px',
                height: '34px',
                minWidth: '420px',
              }}
            >
              <Search size={14} color="#93c5fd" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applySearch();
                  }
                }}
                placeholder="ค้นหา: สาขา / รหัสสินค้า / ชื่อสินค้า / กลุ่มสินค้า แล้วกด Enter"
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
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              border: '1px solid rgba(148,163,184,0.35)',
              background: 'rgba(15,23,42,0.7)',
              color: '#e2e8f0',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(220, 38, 38, 0.85)';
              e.currentTarget.style.borderColor = 'rgba(252, 165, 165, 0.85)';
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.boxShadow = '0 0 12px rgba(239,68,68,0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(15,23,42,0.7)';
              e.currentTarget.style.borderColor = 'rgba(148,163,184,0.35)';
              e.currentTarget.style.color = '#e2e8f0';
              e.currentTarget.style.boxShadow = 'none';
            }}
            aria-label="ปิดหน้าต่างรายละเอียดประเภท"
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            padding: '12px 14px 16px',
          }}
        >
          {typeDetailLoading ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'rgba(191,219,254,0.85)' }}>
              <Loader2 size={18} className="animate-spin" />
              <span>กำลังโหลดข้อมูลรายการ...</span>
            </div>
          ) : typeDetailRows.length === 0 ? (
            <div style={{ fontSize: '13px', color: 'rgba(191,219,254,0.75)' }}>ยังไม่มีรายการที่ถูกจัดในประเภทนี้</div>
          ) : (
            <>
              <div
                style={{
                  flexShrink: 0,
                  overflow: 'hidden',
                  scrollbarGutter: 'stable',
                  boxShadow: '0 2px 0 rgba(147, 197, 253, 0.22)',
                }}
              >
                <table style={{ ...typeDetailModalTableStyle, width: '100%' }}>
                  {TYPE_DETAIL_MODAL_COLGROUP}
                  <thead>
                    <tr>
                      <th style={typeDetailModalThStyle}>ลำดับ</th>
                      <th style={typeDetailModalThStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <MapPin size={12} /> สาขา
                        </span>
                      </th>
                      <th style={typeDetailModalThStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>รหัสสินค้า</span>
                      </th>
                      <th style={typeDetailModalThStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <FileText size={12} /> ชื่อสินค้า
                        </span>
                      </th>
                      <th style={typeDetailModalThStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <Package size={12} /> กลุ่มสินค้า
                        </span>
                      </th>
                      <th style={typeDetailModalThStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <CircleDollarSign size={12} /> มูลค่า
                        </span>
                      </th>
                      <th style={typeDetailModalThStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <Clock3 size={12} /> วันที่
                        </span>
                      </th>
                      <th style={typeDetailModalThStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <X size={12} /> การจัดการ
                        </span>
                      </th>
                    </tr>
                  </thead>
                </table>
              </div>
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflow: 'auto',
                  overflowAnchor: 'none',
                  scrollbarGutter: 'stable',
                }}
              >
                <table style={typeDetailModalTableStyle}>
                  {TYPE_DETAIL_MODAL_COLGROUP}
                  <tbody>
                    {pageRows.length === 0 ? (
                      <tr style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        <td colSpan={8} style={{ padding: '14px', textAlign: 'center', fontSize: '13px', color: 'rgba(191,219,254,0.75)' }}>
                          ไม่พบข้อมูลที่ค้นหา
                        </td>
                      </tr>
                    ) : (
                      pageRows.map((row, idx) => (
                        <tr key={`${row.mapping_id || 'm'}-${row.id || 'i'}-${idx}`} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '12px', color: '#bfdbfe', fontVariantNumeric: 'tabular-nums' }}>
                            {start + idx + 1}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '12px', color: '#e2e8f0' }}>{row.branch || '-'}</td>
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '12px', color: '#f8fafc', fontWeight: 700 }}>
                            {row.product_code != null && String(row.product_code).trim() !== '' ? String(row.product_code).trim() : '-'}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '12px', color: '#e2e8f0' }}>
                            {row.product_name != null && String(row.product_name).trim() !== '' ? String(row.product_name).trim() : '-'}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '12px', color: '#f8fafc', fontWeight: 700 }}>
                            {row.product_group || '-'}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '12px', color: '#86efac', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                            ฿{Number(row.total_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '12px', color: 'rgba(191,219,254,0.88)' }}>
                            {row.report_date
                              ? new Date(row.report_date).toLocaleDateString('th-TH', {
                                  year: 'numeric',
                                  month: '2-digit',
                                  day: '2-digit',
                                })
                              : '-'}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontSize: '12px' }}>
                            <button
                              type="button"
                              disabled={unmappingBusyId === row.mapping_id}
                              onClick={() => void onUnmapRow(row.mapping_id)}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                color: '#ffffff',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: unmappingBusyId === row.mapping_id ? 'wait' : 'pointer',
                                textShadow: 'none',
                                transition: 'color 0.16s ease, text-shadow 0.16s ease',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = '#ef4444';
                                e.currentTarget.style.textShadow = '0 0 10px rgba(239,68,68,0.6)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = '#ffffff';
                                e.currentTarget.style.textShadow = 'none';
                              }}
                            >
                              {unmappingBusyId === row.mapping_id ? 'กำลังยกเลิก...' : 'ยกเลิก'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {filteredRows.length > 0 ? (
                <div
                  style={{
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginTop: '10px',
                    paddingTop: '10px',
                    borderTop: '1px solid rgba(148,163,184,0.2)',
                  }}
                >
                  <div style={{ fontSize: '11px', color: 'rgba(191,219,254,0.82)' }}>
                    แสดง {start + 1}-{Math.min(start + PAGE_SIZE, filteredRows.length)} จาก {filteredRows.length} รายการ
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      disabled={safePage <= 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      style={{
                        height: '30px',
                        padding: '0 12px',
                        borderRadius: '8px',
                        border: '1px solid rgba(148,163,184,0.35)',
                        background: safePage <= 0 ? 'rgba(51,65,85,0.4)' : 'rgba(15,23,42,0.7)',
                        color: safePage <= 0 ? 'rgba(148,163,184,0.7)' : '#e2e8f0',
                        cursor: safePage <= 0 ? 'not-allowed' : 'pointer',
                        fontSize: '12px',
                        fontWeight: 700,
                      }}
                    >
                      ย้อนกลับ
                    </button>
                    <span style={{ fontSize: '11px', color: 'rgba(191,219,254,0.9)' }}>
                      หน้า {safePage + 1} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      style={{
                        height: '30px',
                        padding: '0 12px',
                        borderRadius: '8px',
                        border: '1px solid rgba(148,163,184,0.35)',
                        background: safePage >= totalPages - 1 ? 'rgba(51,65,85,0.4)' : 'rgba(15,23,42,0.7)',
                        color: safePage >= totalPages - 1 ? 'rgba(148,163,184,0.7)' : '#e2e8f0',
                        cursor: safePage >= totalPages - 1 ? 'not-allowed' : 'pointer',
                        fontSize: '12px',
                        fontWeight: 700,
                      }}
                    >
                      ถัดไป
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
