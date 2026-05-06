import React from 'react';

/** ความสูงแถบ nav ด้านใน (px) — ใช้จองที่ใน flow รองรับ position:fixed */
export const HEADER_NAV_HEIGHT_PX = 56;

const Header = ({ tabs = [], activeTab, onTabChange }) => {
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
          display: 'flex',
          alignItems: 'center',
          height: `${HEADER_NAV_HEIGHT_PX}px`,
          gap: '32px',
        }}
      >
        {/* Ford Logo - Left */}
        <div style={{ flexShrink: 0 }}>
          <img 
            src="/ford-logo.png" 
            alt="Ford" 
            style={{ 
              height: '32px', 
              width: 'auto',
              objectFit: 'contain',
              filter: 'brightness(1.2)',
            }} 
          />
        </div>

        {/* Tab Navigation - Left aligned like Ford.com */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            flex: 1,
          }}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: activeTab === tab.id ? 600 : 400,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                border: 'none',
                cursor: 'pointer',
                background: activeTab === tab.id ? 'rgba(255,255,255,0.12)' : 'transparent',
                color: activeTab === tab.id ? '#ffffff' : 'rgba(255,255,255,0.7)',
                transition: 'all 0.2s ease',
                letterSpacing: '0.01em',
                fontFamily: "'Inter', 'Outfit', sans-serif",
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.currentTarget.style.color = 'rgba(255,255,255,0.7)';
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', fontSize: '16px' }}>
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default Header;
