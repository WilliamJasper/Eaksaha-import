import React from 'react';
import { ListFilter, Plus, Box, Trash2, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const typeCardSpring = {
  initial: { opacity: 0, scale: 0.88, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.78, y: -12 },
  transition: { type: 'spring', stiffness: 520, damping: 22, mass: 0.85 },
};

const formatBaht = (n) =>
  `฿${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const formatMoney2 = (n) =>
  Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const branchCellStats = (branchesObj, branchName) => {
  if (!branchesObj || typeof branchesObj !== 'object') return { sum: 0, count: 0 };
  const t = String(branchName ?? '').trim();
  if (Object.prototype.hasOwnProperty.call(branchesObj, t)) {
    const v = branchesObj[t];
    return { sum: Number(v?.sum ?? 0), count: Number(v?.count ?? 0) };
  }
  const key = Object.keys(branchesObj).find((k) => String(k).trim() === t);
  if (key != null) {
    const v = branchesObj[key];
    return { sum: Number(v?.sum ?? 0), count: Number(v?.count ?? 0) };
  }
  return { sum: 0, count: 0 };
};

export default function InventoryRightTypesPanel({
  panelRef,
  rightTypePanelPulse,
  selectedTypeId,
  onSelectTypeChange,
  masterTypes,
  creatingType,
  onCreateNewType,
  visibleTypeCards,
  typeCards,
  hoveredTypeCardId,
  setHoveredTypeCardId,
  mapDragOverTypeId,
  setMapDragOverTypeId,
  onSoftHideType,
  onOpenTypeDetailModal,
  onTypeCardDrop,
  branchesList,
  top5ProductGroups,
  top5MaxValue,
  top5DropdownOpen,
  setTop5DropdownOpen,
}) {
  return (
    <section
      ref={panelRef}
      style={{
        border: '1px solid rgba(147, 197, 253, 0.28)',
        borderRadius: '16px',
        background: 'linear-gradient(180deg, rgba(30, 64, 175, 0.18) 0%, rgba(59, 130, 246, 0.12) 100%)',
        boxShadow: rightTypePanelPulse
          ? 'inset 0 1px 0 rgba(255,255,255,0.14), 0 8px 24px rgba(30, 64, 175, 0.12), 0 0 0 2px rgba(52, 211, 153, 0.5), 0 0 28px rgba(16, 185, 129, 0.32)'
          : 'inset 0 1px 0 rgba(255,255,255,0.14), 0 8px 24px rgba(30, 64, 175, 0.12)',
        transition: 'box-shadow 0.35s ease',
        minHeight: 'min(680px, calc(100vh - 120px))',
        height: '100%',
        minWidth: 0,
        padding: '16px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            fontSize: '11px',
            fontWeight: 800,
            color: 'rgba(191, 219, 254, 0.9)',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          จัดการประเภท
        </span>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '10px',
            flex: 1,
            minWidth: 'min(100%, 320px)',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '8px',
              minWidth: 0,
              flex: '1 1 160px',
              maxWidth: '100%',
            }}
          >
            <ListFilter size={15} color="#93c5fd" style={{ flexShrink: 0, opacity: 0.95 }} aria-hidden />
            <select
              aria-label="เลือกประเภทสินค้า"
              value={selectedTypeId}
              onChange={(e) => onSelectTypeChange(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                width: '100%',
                padding: '8px 11px',
                borderRadius: '10px',
                border: '1px solid rgba(147, 197, 253, 0.28)',
                background: 'rgba(2, 6, 23, 0.88)',
                color: '#e2e8f0',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                outline: 'none',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
              }}
            >
              <option value="">เลือกประเภทสินค้า</option>
              {masterTypes.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name || '-'}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={creatingType}
            onClick={() => void onCreateNewType()}
            style={{
              display: 'inline-flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '6px',
              flexShrink: 0,
              whiteSpace: 'nowrap',
              padding: '8px 12px',
              borderRadius: '10px',
              border: '1px solid rgba(96, 165, 250, 0.4)',
              background: creatingType ? 'rgba(30, 30, 40, 0.5)' : 'rgba(30, 64, 175, 0.4)',
              color: creatingType ? 'rgba(191, 219, 254, 0.45)' : '#dbeafe',
              fontSize: '11px',
              fontWeight: 700,
              cursor: creatingType ? 'wait' : 'pointer',
              boxShadow: creatingType ? 'none' : '0 4px 14px rgba(30, 64, 175, 0.2)',
            }}
          >
            <Plus size={15} color="currentColor" aria-hidden />
            สร้างประเภทสินค้าใหม่
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
          overflowAnchor: 'none',
          WebkitOverflowScrolling: 'touch',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <AnimatePresence initial={false}>
          {visibleTypeCards.map((typeCard) => {
            const idStr = String(typeCard.id);
            const isCardHover = hoveredTypeCardId === idStr;
            const showTrash = isCardHover;
            const isDropHover = mapDragOverTypeId === idStr;
            return (
              <motion.div
                key={typeCard.id}
                data-inv-type-card={idStr}
                layout
                {...typeCardSpring}
                style={{ position: 'relative', width: '100%' }}
                onMouseEnter={() => setHoveredTypeCardId(idStr)}
                onMouseLeave={() => {
                  setHoveredTypeCardId((cur) => (cur === idStr ? null : cur));
                  setMapDragOverTypeId((cur) => (cur === idStr ? null : cur));
                }}
              >
                <button
                  type="button"
                  aria-label={`ลบประเภท ${typeCard.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (
                      !window.confirm(
                        'ยืนยันลบประเภทสินค้านี้หรือไม่?\nรายการที่จัดในประเภทนี้จะถูกคืนไปที่รายการกลุ่มสินค้าในคลัง (ซ้าย) และประเภทจะไม่แสดงในสต็อกคงเหลือ/แดชบอร์ดอีก\n(ข้อมูลประเภทถูกปิดใช้งานในฐานข้อมูล — สร้างชื่อเดิมใหม่ได้ภายหลัง)'
                      )
                    )
                      return;
                    void onSoftHideType(idStr);
                  }}
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    zIndex: 4,
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    border: '1px solid rgba(248, 113, 113, 0.45)',
                    background: 'rgba(127, 29, 29, 0.55)',
                    color: '#fecaca',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    opacity: showTrash ? 1 : 0,
                    pointerEvents: showTrash ? 'auto' : 'none',
                    transform: showTrash ? 'scale(1)' : 'scale(0.85)',
                    transition: 'opacity 0.18s ease, transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
                  }}
                >
                  <Trash2 size={16} strokeWidth={2.2} aria-hidden />
                </button>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => void onOpenTypeDetailModal(typeCard)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      void onOpenTypeDetailModal(typeCard);
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                    setMapDragOverTypeId(idStr);
                  }}
                  onDragLeave={(e) => {
                    const rel = e.relatedTarget;
                    if (rel instanceof Node && e.currentTarget.contains(rel)) return;
                    setMapDragOverTypeId((cur) => (cur === idStr ? null : cur));
                  }}
                  onDrop={(e) => void onTypeCardDrop(e, idStr)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    borderRadius: '14px',
                    border: isDropHover
                      ? '1px solid rgba(56, 189, 248, 0.85)'
                      : isCardHover
                        ? '1px solid rgba(96, 165, 250, 0.55)'
                        : '1px solid rgba(147, 197, 253, 0.22)',
                    background:
                      isCardHover || isDropHover
                        ? 'linear-gradient(155deg, rgba(30, 58, 138, 0.35) 0%, rgba(15, 23, 42, 0.86) 100%)'
                        : 'linear-gradient(155deg, rgba(15, 23, 42, 0.68) 0%, rgba(30, 58, 138, 0.26) 100%)',
                    boxShadow: isDropHover
                      ? '0 0 0 2px rgba(56, 189, 248, 0.22), inset 0 1px 0 rgba(255,255,255,0.06)'
                      : isCardHover
                        ? '0 0 18px rgba(96, 165, 250, 0.28), 0 0 0 1px rgba(96,165,250,0.18) inset'
                        : 'inset 0 1px 0 rgba(255,255,255,0.05)',
                    padding: '14px 14px 12px',
                    paddingRight: '48px',
                    cursor: isDropHover ? 'copy' : 'pointer',
                    outline: 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        border: '1px solid rgba(147, 197, 253, 0.4)',
                        background: 'radial-gradient(circle at 30% 25%, rgba(96,165,250,0.3), rgba(30,64,175,0.15))',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Box size={18} color="#60a5fa" aria-hidden />
                    </div>
                    <div
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '15px', fontWeight: 800, color: '#f8fafc', lineHeight: 1.25, wordBreak: 'break-word' }}>
                          {typeCard.name}
                        </div>
                        <div
                          style={{
                            marginTop: '4px',
                            fontSize: '10px',
                            fontWeight: 700,
                            color: '#7dd3fc',
                            letterSpacing: '0.1em',
                            textTransform: 'uppercase',
                          }}
                        >
                          {Number(typeCard.item_count || 0).toLocaleString()} items classified
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0, paddingTop: '1px' }}>
                        <div style={{ fontSize: '10px', color: 'rgba(148,163,184,0.95)', fontWeight: 700 }}>
                          # {Number(typeCard.item_count || 0).toLocaleString()} items
                        </div>
                        <div
                          style={{
                            marginTop: '4px',
                            fontSize: '16px',
                            color: '#86efac',
                            fontWeight: 800,
                            fontVariantNumeric: 'tabular-nums',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatBaht(typeCard.total_sum)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: '10px',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      border: '1px solid rgba(147, 197, 253, 0.2)',
                      background: 'rgba(2, 6, 23, 0.45)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'row',
                        flexWrap: 'nowrap',
                        overflowX: 'auto',
                        WebkitOverflowScrolling: 'touch',
                        scrollbarWidth: 'thin',
                      }}
                    >
                      {branchesList.length === 0 && (
                        <div style={{ padding: '10px 12px', fontSize: '11px', color: 'rgba(148,163,184,0.9)', fontWeight: 600 }}>
                          ยังไม่มีข้อมูลสาขา (ตาราง branches)
                        </div>
                      )}
                      {branchesList.map((b, bi) => {
                        const bName = b.name != null ? String(b.name) : '';
                        const { sum } = branchCellStats(typeCard.branches, bName);
                        return (
                          <div
                            key={b.id != null ? `b-${b.id}` : `b-${bi}-${bName}`}
                            style={{
                              flex: '1 0 76px',
                              minWidth: '76px',
                              maxWidth: '120px',
                              padding: '8px 8px 10px',
                              borderRight: '1px solid rgba(147, 197, 253, 0.12)',
                              textAlign: 'center',
                            }}
                          >
                            <div
                              title={bName}
                              style={{
                                fontSize: '9px',
                                fontWeight: 800,
                                color: 'rgba(148,163,184,0.98)',
                                letterSpacing: '0.04em',
                                textTransform: 'uppercase',
                                marginBottom: '6px',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {bName || '—'}
                            </div>
                            <div
                              style={{
                                fontSize: '11px',
                                color: '#e2e8f0',
                                fontWeight: 700,
                                fontVariantNumeric: 'tabular-nums',
                                lineHeight: 1.3,
                              }}
                            >
                              {formatMoney2(sum)}
                            </div>
                          </div>
                        );
                      })}
                      {branchesList.length > 0 && (
                        <div
                          style={{
                            flex: '1 0 84px',
                            minWidth: '84px',
                            padding: '8px 8px 10px',
                            textAlign: 'center',
                            background: 'linear-gradient(180deg, rgba(23,37,84,0.55) 0%, rgba(15,23,42,0.72) 100%)',
                          }}
                        >
                          <div
                            style={{
                              fontSize: '9px',
                              fontWeight: 800,
                              letterSpacing: '0.1em',
                              textTransform: 'uppercase',
                              color: '#bfdbfe',
                              marginBottom: '6px',
                            }}
                          >
                            Total
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: '#f8fafc',
                              fontWeight: 800,
                              fontVariantNumeric: 'tabular-nums',
                              lineHeight: 1.3,
                            }}
                          >
                            {formatMoney2(typeCard.total_sum)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {typeCards.length === 0 && <div style={{ fontSize: '12px', color: 'rgba(191,219,254,0.7)' }}>ยังไม่มีประเภทสินค้า</div>}
        {typeCards.length > 0 && visibleTypeCards.length === 0 && (
          <div style={{ fontSize: '12px', color: 'rgba(191,219,254,0.75)', lineHeight: 1.5 }}>
            ซ่อนประเภททั้งหมดในรายการนี้แล้ว — เลือกประเภทจากเมนูด้านบนเพื่อนำกลับมาแสดง
          </div>
        )}

        <div
          style={{
            flexShrink: 0,
            marginTop: '4px',
            borderRadius: '14px',
            border: '1px solid rgba(147, 197, 253, 0.22)',
            background: 'linear-gradient(155deg, rgba(15, 23, 42, 0.75) 0%, rgba(30, 58, 138, 0.22) 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
            padding: '14px 14px 12px',
          }}
        >
          <button
            type="button"
            onClick={() => setTop5DropdownOpen((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: 0,
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#f8fafc',
            }}
            aria-label="สลับแสดงผล Top 5"
          >
            <div style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '0.01em' }}>Top 5 กลุ่มสินค้ามูลค่าสูงสุด</div>
            <motion.span
              animate={{ rotate: top5DropdownOpen ? 180 : 0 }}
              transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
              style={{ display: 'grid', placeItems: 'center' }}
            >
              <ChevronDown size={16} color="#93c5fd" aria-hidden />
            </motion.span>
          </button>

          {top5DropdownOpen && (
            <>
              {top5ProductGroups.length === 0 ? (
                <div style={{ fontSize: '11px', color: 'rgba(148,163,184,0.9)', padding: '10px 0 0' }}>ยังไม่มีกลุ่มที่จัดประเภทแล้ว</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '12px' }}>
                  {top5ProductGroups.map((row, ti) => {
                    const v = Number(row.total_value || 0);
                    const pct = Math.min(100, Math.round((v / top5MaxValue) * 1000) / 10);
                    const label = row.product_group || '-';
                    return (
                      <div key={`top5-${ti}-${String(row.product_group)}`} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: '10px' }}>
                          <span
                            title={label}
                            style={{
                              fontSize: '12px',
                              fontWeight: 700,
                              color: '#f1f5f9',
                              minWidth: 0,
                              flex: 1,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {label}
                          </span>
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: 800,
                              fontVariantNumeric: 'tabular-nums',
                              flexShrink: 0,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span style={{ color: '#86efac' }}>฿</span>
                            <span style={{ color: '#f8fafc' }}>
                              {Number(v).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                            </span>
                          </span>
                        </div>
                        <div
                          style={{
                            height: '8px',
                            borderRadius: '999px',
                            background: 'rgba(15, 23, 42, 0.85)',
                            border: '1px solid rgba(51, 65, 85, 0.65)',
                            overflow: 'hidden',
                            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.35)',
                          }}
                        >
                          <motion.div
                            initial={{ width: '0%' }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                            style={{
                              height: '100%',
                              borderRadius: '999px',
                              background: 'linear-gradient(90deg, rgba(56, 189, 248, 0.95) 0%, rgba(96, 165, 250, 0.85) 100%)',
                              boxShadow: '0 0 10px rgba(56, 189, 248, 0.35)',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
