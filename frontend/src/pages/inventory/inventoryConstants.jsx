import React from 'react';

export const API_BASE_URL = 'http://localhost:8000';
export const STOCK_TABLE_PAGE_SIZE = 20;
export const HIDDEN_INVENTORY_TYPES_KEY = 'eaksaha-inventory-hidden-type-ids';

/** ใช้คู่กันสองตารางใน popup รายละเอียดประเภท (หัวคงที่ / ตัวเลื่อน) ให้ความกว้างคอลัมน์ตรงกัน */
export const TYPE_DETAIL_MODAL_COLGROUP = (
  <colgroup>
    <col style={{ width: '5%' }} />
    <col style={{ width: '7%' }} />
    <col style={{ width: '11%' }} />
    <col style={{ width: '26%' }} />
    <col style={{ width: '14%' }} />
    <col style={{ width: '12%' }} />
    <col style={{ width: '14%' }} />
    <col style={{ width: '11%' }} />
  </colgroup>
);

export const typeDetailModalTableStyle = {
  width: '100%',
  tableLayout: 'fixed',
  borderCollapse: 'separate',
  borderSpacing: 0,
};

export const typeDetailModalThStyle = {
  padding: '11px 10px',
  textAlign: 'right',
  fontSize: '11px',
  color: '#93c5fd',
  background: 'rgba(2, 6, 23, 0.98)',
  borderBottom: '1px solid rgba(147, 197, 253, 0.22)',
};
