import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LayoutGrid,
  MapPin,
  Package,
  Layers,
  Wallet,
  Settings,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { STOCK_TABLE_PAGE_SIZE } from './inventoryConstants';

const innerNameListVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.036, delayChildren: 0.1 },
  },
};

const innerNameItemVariants = {
  hidden: { opacity: 0, y: -8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
  },
};

const formatReportDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

export default function InventoryLeftStockPanel({
  panelRef,
  leftStockPanelPulse,
  rowSource,
  stockTableStart,
  expandedProductGroup,
  groupProductNames,
  fetchingNamesFor,
  failedNameLoads,
  onToggleProductGroupRow,
  mapFlySourceRectRef,
  onOpenAssignModal,
  showLeftTableEmptyRow,
  showStockTablePagination,
  leftTableRowCount,
  stockTablePageSafe,
  stockTableTotalPages,
  setStockTablePage,
  resolveMappingKey,
}) {
  return (
    <section
      ref={panelRef}
      style={{
        border: '1px solid rgba(147,197,253,0.28)',
        borderRadius: '16px',
        background: 'linear-gradient(180deg, rgba(30,64,175,0.18) 0%, rgba(59,130,246,0.12) 100%)',
        boxShadow: leftStockPanelPulse
          ? 'inset 0 1px 0 rgba(255,255,255,0.14), 0 8px 24px rgba(30,64,175,0.12), 0 0 0 2px rgba(96, 165, 250, 0.55), 0 0 28px rgba(56, 189, 248, 0.35)'
          : 'inset 0 1px 0 rgba(255,255,255,0.14), 0 8px 24px rgba(30,64,175,0.12)',
        transition: 'box-shadow 0.35s ease',
        minHeight: 'min(680px, calc(100vh - 120px))',
        height: '100%',
        minWidth: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid rgba(147,197,253,0.22)',
          background: 'rgba(2, 6, 23, 0.45)',
          fontSize: '12px',
          fontWeight: 700,
          color: 'rgba(191,219,254,0.95)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <LayoutGrid size={17} color="#93c5fd" strokeWidth={2} />
        <span style={{ flex: 1, minWidth: 0 }}>รายการกลุ่มสินค้าในคลัง</span>
      </div>
      <div id="inventory-stock-scroll" style={{ flex: 1, minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: 'rgba(2, 6, 23, 0.7)' }}>
            <tr>
              <th style={{ padding: '14px 12px', fontSize: '11px', textAlign: 'right', color: '#93c5fd' }}>ลำดับ</th>
              <th style={{ padding: '14px 12px', fontSize: '11px', textAlign: 'right', color: '#93c5fd' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', width: '100%' }}>
                  <MapPin size={13} color="#7dd3fc" aria-hidden />
                  สาขา
                </span>
              </th>
              <th style={{ padding: '14px 12px', fontSize: '11px', textAlign: 'right', color: '#93c5fd' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', width: '100%' }}>
                  <Package size={13} color="#7dd3fc" aria-hidden />
                  กลุ่มสินค้า
                </span>
              </th>
              <th style={{ padding: '14px 12px', fontSize: '11px', textAlign: 'right', color: '#93c5fd' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', width: '100%' }}>
                  <Layers size={13} color="#7dd3fc" aria-hidden />
                  รายการ
                </span>
              </th>
              <th style={{ padding: '14px 12px', fontSize: '11px', textAlign: 'right', color: '#93c5fd' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', width: '100%' }}>
                  <Wallet size={13} color="#7dd3fc" aria-hidden />
                  มูลค่าคงเหลือ
                </span>
              </th>
              <th style={{ padding: '14px 12px', fontSize: '11px', textAlign: 'right', color: '#93c5fd' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', width: '100%' }}>
                  <Settings size={13} color="#7dd3fc" aria-hidden />
                  จัดการ
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {(() => {
              const leftStockRowElements =
                rowSource.length === 0
                  ? null
                  : rowSource.flatMap((row, idx) => {
                      const globalRowIndex = stockTableStart + idx;
                      const rowKey = `${row.product_group}-${globalRowIndex}`;
                      const isExpanded = expandedProductGroup === row.product_group;
                      const names = groupProductNames[row.product_group];
                      const isLoadingNames = fetchingNamesFor === row.product_group;
                      const loadFailed = failedNameLoads[row.product_group];
                      const parentRowNum = globalRowIndex + 1;
                      const rowStyle = {
                        borderTop: '1px solid rgba(255,255,255,0.04)',
                        background: isExpanded ? 'rgba(59,130,246,0.14)' : 'transparent',
                      };
                      const rowCells = (
                        <>
                          <td style={{ padding: '12px', fontSize: '12px', textAlign: 'right', color: '#bfdbfe', fontVariantNumeric: 'tabular-nums' }}>
                            {parentRowNum}
                          </td>
                          <td style={{ padding: '12px', fontSize: '12px', textAlign: 'right', color: '#bfdbfe' }}>{row.branch || '-'}</td>
                          <td style={{ padding: '10px 12px', fontSize: '12px', textAlign: 'right', fontWeight: 700, color: '#e2e8f0' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', maxWidth: '100%' }}>
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={`${isExpanded ? 'ปิด' : 'เปิด'}รายชื่อสินค้าในกลุ่ม ${row.product_group || ''}`}
                                onClick={() => void onToggleProductGroupRow(row.product_group)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                  width: '30px',
                                  height: '30px',
                                  padding: 0,
                                  borderRadius: '8px',
                                  border: '1px solid rgba(96,165,250,0.28)',
                                  background: 'rgba(15,23,42,0.55)',
                                  color: '#dbeafe',
                                  cursor: 'pointer',
                                }}
                              >
                                <motion.span
                                  animate={{ rotate: isExpanded ? 180 : 0 }}
                                  transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
                                  style={{ display: 'inline-flex' }}
                                >
                                  <ChevronDown size={15} color="#93c5fd" aria-hidden />
                                </motion.span>
                              </button>
                              <div
                                draggable
                                title="ลากทั้งกลุ่มไปวางการ์ดประเภทสินค้า"
                                onDragStart={(e) => {
                                  const r = e.currentTarget.getBoundingClientRect();
                                  mapFlySourceRectRef.current = {
                                    fromX: r.left + r.width / 2,
                                    fromY: r.top + r.height / 2,
                                  };
                                  e.dataTransfer.setData('text/plain', String(row.product_group || ''));
                                  e.dataTransfer.effectAllowed = 'copy';
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'flex-end',
                                  gap: '8px',
                                  minWidth: 0,
                                  flex: 1,
                                  cursor: 'grab',
                                }}
                              >
                                <Package size={14} color="#60a5fa" style={{ flexShrink: 0, opacity: 0.85 }} aria-hidden />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'right' }}>{row.product_group || '-'}</span>
                              </div>
                            </span>
                          </td>
                          <td style={{ padding: '12px', fontSize: '12px', textAlign: 'right', color: '#bfdbfe' }}>
                            {(row.item_count || 0).toLocaleString()}
                          </td>
                          <td style={{ padding: '12px', fontSize: '12px', textAlign: 'right', color: '#86efac', fontWeight: 700 }}>
                            ฿{(row.total_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td style={{ padding: '12px', fontSize: '12px', textAlign: 'right', verticalAlign: 'middle' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                onClick={() => onOpenAssignModal(row.product_group, row.product_group || 'กลุ่มสินค้า')}
                                style={{
                                  border: '1px solid rgba(96,165,250,0.35)',
                                  background: 'rgba(30,64,175,0.25)',
                                  color: '#dbeafe',
                                  borderRadius: '8px',
                                  padding: '5px 10px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                จัดการ
                              </button>
                            </div>
                          </td>
                        </>
                      );
                      const mainRow = (
                        <tr key={rowKey} style={rowStyle}>
                          {rowCells}
                        </tr>
                      );
                      const detailBlock = (
                        <AnimatePresence key={`${rowKey}-ap`} initial={false}>
                          {isExpanded && (
                            <tr key={`${rowKey}-detail`}>
                              <td colSpan={6} style={{ padding: 0, borderTop: 'none' }}>
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.34, ease: [0.4, 0, 0.2, 1] }}
                                  style={{ overflow: 'hidden', background: 'rgba(2, 8, 28, 0.72)' }}
                                >
                                  <div style={{ padding: '12px 16px 16px', borderTop: '1px solid rgba(147,197,253,0.12)' }}>
                                    <div
                                      style={{
                                        fontSize: '10px',
                                        fontWeight: 700,
                                        color: 'rgba(147,197,253,0.9)',
                                        marginBottom: '10px',
                                        letterSpacing: '0.02em',
                                        textAlign: 'left',
                                      }}
                                    >
                                      รายชื่อสินค้าในกลุ่ม
                                    </div>
                                    {isLoadingNames && names === undefined ? (
                                      <div style={{ fontSize: '12px', color: 'rgba(191,219,254,0.75)', textAlign: 'left' }}>กำลังโหลดรายการ…</div>
                                    ) : loadFailed ? (
                                      <div style={{ fontSize: '12px', color: '#fca5a5', textAlign: 'left' }}>
                                        โหลดรายชื่อสินค้าไม่สำเร็จ — กดแถวอีกครั้งเพื่อลองใหม่
                                      </div>
                                    ) : (
                                      <motion.div
                                        key={`names-${row.product_group}-${(names || []).length}`}
                                        variants={innerNameListVariants}
                                        initial="hidden"
                                        animate="show"
                                        style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
                                      >
                                        {(names || []).length === 0 ? (
                                          <div style={{ fontSize: '12px', color: 'rgba(191,219,254,0.65)', textAlign: 'left' }}>
                                            ไม่พบชื่อสินค้าในกลุ่มนี้
                                          </div>
                                        ) : (
                                          (names || []).map((rawEntry, ni) => {
                                            const entry =
                                              typeof rawEntry === 'string' ? { product_name: rawEntry, product_code: '' } : rawEntry;
                                            const displayName = entry.product_name || '(ไม่ระบุชื่อสินค้า)';
                                            const codeTrim = entry.product_code != null ? String(entry.product_code).trim() : '';
                                            const reportDateText = formatReportDate(entry.report_date);
                                            const canDragRow = Boolean(codeTrim);
                                            const mapKey = resolveMappingKey(entry.product_code, row.product_group);
                                            const dragLabel = codeTrim
                                              ? `${displayName} (${codeTrim})`
                                              : `${displayName} (ไม่มีรหัส — ใช้จัดการ)`;
                                            const rowStockId = entry.stock_id != null ? String(entry.stock_id) : `i${ni}`;
                                            return (
                                              <motion.div
                                                key={`${row.product_group}-stock-${rowStockId}-${mapKey}`}
                                                variants={innerNameItemVariants}
                                                draggable={canDragRow}
                                                title={
                                                  canDragRow
                                                    ? 'ลากไปวางบนการ์ดประเภทสินค้า (รายการนี้เท่านั้น)'
                                                    : 'ไม่มีรหัสสินค้า — กดจัดการเพื่อเลือกประเภท'
                                                }
                                                onDragStart={
                                                  canDragRow
                                                    ? (e) => {
                                                        const r = e.currentTarget.getBoundingClientRect();
                                                        mapFlySourceRectRef.current = {
                                                          fromX: r.left + r.width / 2,
                                                          fromY: r.top + r.height / 2,
                                                        };
                                                        e.dataTransfer.setData('text/plain', codeTrim);
                                                        e.dataTransfer.effectAllowed = 'copy';
                                                      }
                                                    : undefined
                                                }
                                                style={{
                                                  display: 'flex',
                                                  flexDirection: 'row',
                                                  alignItems: 'center',
                                                  justifyContent: 'space-between',
                                                  gap: '14px',
                                                  fontSize: '12px',
                                                  color: '#e2e8f0',
                                                  padding: '10px 12px',
                                                  borderRadius: '8px',
                                                  background: 'rgba(15, 23, 42, 0.55)',
                                                  border: '1px solid rgba(51, 65, 85, 0.45)',
                                                  cursor: canDragRow ? 'grab' : 'default',
                                                  opacity: canDragRow ? 1 : 0.92,
                                                }}
                                              >
                                                <div
                                                  style={{
                                                    flex: 1,
                                                    minWidth: 0,
                                                    display: 'flex',
                                                    flexDirection: 'row',
                                                    alignItems: 'center',
                                                    justifyContent: 'flex-start',
                                                    gap: '10px',
                                                    textAlign: 'left',
                                                  }}
                                                >
                                                  <span
                                                    style={{
                                                      fontVariantNumeric: 'tabular-nums',
                                                      color: '#93c5fd',
                                                      fontWeight: 700,
                                                      fontSize: '12px',
                                                      lineHeight: 1.35,
                                                      flexShrink: 0,
                                                    }}
                                                  >
                                                    {parentRowNum}.{ni + 1}
                                                  </span>
                                                  <Package size={13} color="#60a5fa" style={{ flexShrink: 0, opacity: 0.75 }} aria-hidden />
                                                  <span
                                                    style={{
                                                      lineHeight: 1.45,
                                                      wordBreak: 'break-word',
                                                      textAlign: 'left',
                                                      flex: 1,
                                                      minWidth: 0,
                                                    }}
                                                  >
                                                    {displayName}
                                                    {entry.product_code ? (
                                                      <span
                                                        style={{
                                                          display: 'block',
                                                          fontSize: '10px',
                                                          color: 'rgba(148,163,184,0.9)',
                                                          fontWeight: 600,
                                                          marginTop: '2px',
                                                        }}
                                                      >
                                                        {entry.product_code}
                                                      </span>
                                                    ) : null}
                                                    {entry.branch || entry.line_value != null || reportDateText ? (
                                                      <span
                                                        style={{
                                                          display: 'block',
                                                          fontSize: '10px',
                                                          color: 'rgba(148,163,184,0.75)',
                                                          fontWeight: 600,
                                                          marginTop: '4px',
                                                        }}
                                                      >
                                                        {entry.branch ? `สาขา ${entry.branch}` : ''}
                                                        {entry.branch && entry.line_value != null ? ' · ' : ''}
                                                        {entry.line_value != null
                                                          ? `มูลค่าคงเหลือ ฿${Number(entry.line_value).toLocaleString(undefined, {
                                                              minimumFractionDigits: 2,
                                                              maximumFractionDigits: 2,
                                                            })}`
                                                          : ''}
                                                        {(entry.branch || entry.line_value != null) && reportDateText ? ' · ' : ''}
                                                        {reportDateText ? `วันที่ ${reportDateText}` : ''}
                                                      </span>
                                                    ) : null}
                                                  </span>
                                                </div>
                                                <button
                                                  type="button"
                                                  onClick={() => onOpenAssignModal(mapKey, dragLabel)}
                                                  style={{
                                                    flexShrink: 0,
                                                    alignSelf: 'center',
                                                    border: '1px solid rgba(96,165,250,0.35)',
                                                    background: 'rgba(30,64,175,0.25)',
                                                    color: '#dbeafe',
                                                    borderRadius: '8px',
                                                    padding: '5px 10px',
                                                    fontSize: '11px',
                                                    fontWeight: 700,
                                                    cursor: 'pointer',
                                                  }}
                                                >
                                                  จัดการ
                                                </button>
                                              </motion.div>
                                            );
                                          })
                                        )}
                                      </motion.div>
                                    )}
                                  </div>
                                </motion.div>
                              </td>
                            </tr>
                          )}
                        </AnimatePresence>
                      );
                      return isExpanded ? [mainRow, detailBlock] : [mainRow];
                    });
              return <>{leftStockRowElements}</>;
            })()}
            {showLeftTableEmptyRow ? (
              <tr>
                <td colSpan={6} style={{ padding: '24px 12px', textAlign: 'center', color: 'rgba(191, 219, 254, 0.7)', fontSize: '12px' }}>
                  ยังไม่มีข้อมูล
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {showStockTablePagination && (
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 16px',
            borderTop: '1px solid rgba(147,197,253,0.22)',
            background: 'rgba(2, 6, 23, 0.55)',
          }}
        >
          <span style={{ fontSize: '11px', color: 'rgba(191,219,254,0.85)', fontVariantNumeric: 'tabular-nums' }}>
            แสดง {stockTableStart + 1}–{Math.min(stockTableStart + STOCK_TABLE_PAGE_SIZE, leftTableRowCount)} จาก {leftTableRowCount} กลุ่ม
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              disabled={stockTablePageSafe <= 0}
              onClick={() => setStockTablePage((p) => Math.max(0, p - 1))}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(96,165,250,0.35)',
                background: stockTablePageSafe <= 0 ? 'rgba(30,30,40,0.4)' : 'rgba(30,64,175,0.35)',
                color: stockTablePageSafe <= 0 ? 'rgba(191,219,254,0.35)' : '#dbeafe',
                fontSize: '11px',
                fontWeight: 700,
                cursor: stockTablePageSafe <= 0 ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronLeft size={14} />
              ย้อนกลับ
            </button>
            <span style={{ fontSize: '11px', color: 'rgba(191,219,254,0.9)', fontVariantNumeric: 'tabular-nums', minWidth: '72px', textAlign: 'center' }}>
              หน้า {stockTablePageSafe + 1} / {stockTableTotalPages}
            </span>
            <button
              type="button"
              disabled={stockTablePageSafe >= stockTableTotalPages - 1}
              onClick={() => setStockTablePage((p) => Math.min(stockTableTotalPages - 1, p + 1))}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(96,165,250,0.35)',
                background: stockTablePageSafe >= stockTableTotalPages - 1 ? 'rgba(30,30,40,0.4)' : 'rgba(30,64,175,0.35)',
                color: stockTablePageSafe >= stockTableTotalPages - 1 ? 'rgba(191,219,254,0.35)' : '#dbeafe',
                fontSize: '11px',
                fontWeight: 700,
                cursor: stockTablePageSafe >= stockTableTotalPages - 1 ? 'not-allowed' : 'pointer',
              }}
            >
              ถัดไป
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
