import React from 'react';
import { ChevronLeft, Database, Boxes, Wallet } from 'lucide-react';

export default function InventoryNavBar({ onBack, animatedItems, animatedValue }) {
  return (
    <nav
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div
        style={{
          maxWidth: '1600px',
          margin: '0 auto',
          padding: '0 32px',
          height: '56px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: "'Inter', 'Outfit', sans-serif",
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(255,255,255,0.05)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronLeft size={16} />
          </button>
          <Database size={16} color="#60a5fa" />
          <span style={{ fontSize: '14px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Inventory Management
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              height: '34px',
              minWidth: '170px',
              borderRadius: '10px',
              border: '1px solid rgba(96, 165, 250, 0.25)',
              background: 'rgba(10, 42, 99, 0.45)',
              padding: '0 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Boxes size={14} color="#93c5fd" />
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(191, 219, 254, 0.9)' }}>รายการสินค้า</span>
            <span style={{ fontSize: '16px', fontWeight: 800, fontVariantNumeric: 'tabular-nums', minWidth: '34px', textAlign: 'right' }}>
              {animatedItems.toLocaleString()}
            </span>
          </div>
          <div
            style={{
              height: '34px',
              minWidth: '210px',
              borderRadius: '10px',
              border: '1px solid rgba(191, 219, 254, 0.25)',
              background: 'rgba(13, 52, 120, 0.45)',
              padding: '0 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Wallet size={14} color="#bfdbfe" />
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(191, 219, 254, 0.9)' }}>มูลค่าคงเหลือ</span>
            <span style={{ fontSize: '16px', fontWeight: 800, fontVariantNumeric: 'tabular-nums', minWidth: '92px', textAlign: 'right' }}>
              ฿{animatedValue.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </nav>
  );
}
