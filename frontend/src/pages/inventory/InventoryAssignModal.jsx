import React from 'react';

export default function InventoryAssignModal({
  assignModalOpen,
  assignPickTypeId,
  onAssignPickTypeIdChange,
  masterTypes,
  mappingBusy,
  onClose,
  onSubmit,
}) {
  if (!assignModalOpen) return null;
  return (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        background: 'rgba(2, 6, 23, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="inv-assign-title"
        style={{
          width: '100%',
          maxWidth: '400px',
          borderRadius: '14px',
          border: '1px solid rgba(147, 197, 253, 0.35)',
          background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.98) 0%, rgba(30, 41, 59, 0.98) 100%)',
          boxShadow: '0 24px 48px rgba(0,0,0,0.45)',
          padding: '18px 18px 16px',
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div id="inv-assign-title" style={{ fontSize: '14px', fontWeight: 800, color: '#f8fafc', marginBottom: '6px' }}>
          เลือกประเภทสินค้า
        </div>
        <div style={{ fontSize: '12px', color: 'rgba(148,163,184,0.95)', marginBottom: '14px', lineHeight: 1.45, wordBreak: 'break-word' }}>
          {assignModalOpen.label}
        </div>
        <label htmlFor="inv-assign-type" style={{ fontSize: '10px', fontWeight: 700, color: '#93c5fd', display: 'block', marginBottom: '6px' }}>
          ประเภทปลายทาง
        </label>
        <select
          id="inv-assign-type"
          value={assignPickTypeId}
          onChange={(e) => onAssignPickTypeIdChange(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid rgba(147, 197, 253, 0.28)',
            background: 'rgba(2, 6, 23, 0.9)',
            color: '#e2e8f0',
            fontSize: '12px',
            fontWeight: 600,
            marginBottom: '16px',
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          <option value="">— เลือก —</option>
          {masterTypes.map((t) => (
            <option key={t.id} value={String(t.id)}>
              {t.name || '-'}
            </option>
          ))}
        </select>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            disabled={mappingBusy}
            onClick={onClose}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid rgba(148,163,184,0.35)',
              background: 'transparent',
              color: '#cbd5e1',
              fontSize: '12px',
              fontWeight: 700,
              cursor: mappingBusy ? 'wait' : 'pointer',
            }}
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={mappingBusy}
            onClick={() => void onSubmit()}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid rgba(96, 165, 250, 0.45)',
              background: mappingBusy ? 'rgba(30,64,175,0.35)' : 'rgba(30, 64, 175, 0.55)',
              color: '#dbeafe',
              fontSize: '12px',
              fontWeight: 700,
              cursor: mappingBusy ? 'wait' : 'pointer',
            }}
          >
            {mappingBusy ? 'กำลังบันทึก…' : 'บันทึก'}
          </button>
        </div>
      </div>
    </div>
  );
}
