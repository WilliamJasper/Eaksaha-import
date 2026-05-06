import React from 'react';
import {
  ShoppingBag,
  BarChart3,
  CheckCircle,
  Database,
  LayoutDashboard,
} from 'lucide-react';

/** แท็บ Navbar หลัก — ใช้ร่วมกันระหว่าง ImportDashboard กับ StockRemainingPage */
export function getDashboardNavTabs() {
  return [
    { id: 'upload', label: 'อัพโหลดข้อมูล', icon: <ShoppingBag size={18} /> },
    { id: 'stock_remaining', label: 'สต็อกคงเหลือ', icon: <Database size={18} /> },
    { id: 'sales_by_type', label: 'ยอดขายแยกประเภท', icon: <BarChart3 size={18} /> },
    { id: 'sales', label: 'ยอดขายอะไหล่', icon: <BarChart3 size={18} /> },
    { id: 'stock_month', label: 'สต็อก MONTH', icon: <CheckCircle size={18} /> },
    { id: 'dashboard', label: 'แดชบอร์ด', icon: <LayoutDashboard size={18} /> },
  ];
}
