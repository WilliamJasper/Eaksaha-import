import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { API_BASE_URL, HIDDEN_INVENTORY_TYPES_KEY, STOCK_TABLE_PAGE_SIZE } from './inventory/inventoryConstants';
import InventoryNavBar from './inventory/InventoryNavBar';
import InventoryLeftStockPanel from './inventory/InventoryLeftStockPanel';
import InventoryRightTypesPanel from './inventory/InventoryRightTypesPanel';
import InventoryTypeDetailModal from './inventory/InventoryTypeDetailModal';
import InventoryAssignModal from './inventory/InventoryAssignModal';
import InventoryFlyoutLayer from './inventory/InventoryFlyoutLayer';

const InventoryManagement = ({ onBack }) => {
  const [types, setTypes] = useState([]);
  const [masterTypes, setMasterTypes] = useState([]);
  /** กลุ่มที่ยังไม่จัดประเภท — แสดงในตารางซ้าย */
  const [stockGroups, setStockGroups] = useState([]);
  /** กลุ่มทั้งหมด — ใช้คำนวณยอดรวมแถบด้านบน */
  const [stockGroupsAll, setStockGroupsAll] = useState([]);
  const [stockTablePage, setStockTablePage] = useState(0);
  const [expandedProductGroup, setExpandedProductGroup] = useState(null);
  const expandedProductGroupRef = useRef(null);
  const [groupProductNames, setGroupProductNames] = useState({});
  const [fetchingNamesFor, setFetchingNamesFor] = useState(null);
  const [failedNameLoads, setFailedNameLoads] = useState({});
  const [animatedItems, setAnimatedItems] = useState(0);
  const [animatedValue, setAnimatedValue] = useState(0);
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [creatingType, setCreatingType] = useState(false);
  const [hiddenTypeIds, setHiddenTypeIds] = useState([]);
  const [hoveredTypeCardId, setHoveredTypeCardId] = useState(null);
  const [branchesList, setBranchesList] = useState([]);
  const [mapDragOverTypeId, setMapDragOverTypeId] = useState(null);
  const [assignModalOpen, setAssignModalOpen] = useState(null);
  const [assignPickTypeId, setAssignPickTypeId] = useState('');
  const [mappingBusy, setMappingBusy] = useState(false);
  const [typeDetailModalOpen, setTypeDetailModalOpen] = useState(null);
  const [typeDetailRows, setTypeDetailRows] = useState([]);
  const [typeDetailLoading, setTypeDetailLoading] = useState(false);
  const [unmappingBusyId, setUnmappingBusyId] = useState(null);
  const [top5DropdownOpen, setTop5DropdownOpen] = useState(false);
  /** แอนิเมชันรายการคืนจากการ์ดประเภทไปแผงซ้าย */
  const [inventoryTransferFlyout, setInventoryTransferFlyout] = useState(null);
  const [leftStockPanelPulse, setLeftStockPanelPulse] = useState(false);
  const inventoryLeftPanelRef = useRef(null);
  /** จุดกลางตอนลากจากซ้าย — ใช้ปลายทางแอนิเมชันไปการ์ดประเภท */
  const mapFlySourceRectRef = useRef(null);
  const [inventoryMapL2RFlyout, setInventoryMapL2RFlyout] = useState(null);
  const [rightTypePanelPulse, setRightTypePanelPulse] = useState(false);
  const inventoryRightPanelRef = useRef(null);

  useEffect(() => {
    expandedProductGroupRef.current = expandedProductGroup;
  }, [expandedProductGroup]);

  useEffect(() => {
    if (!expandedProductGroup) return;
    const still = stockGroups.some((g) => g.product_group === expandedProductGroup);
    if (!still) setExpandedProductGroup(null);
  }, [stockGroups, expandedProductGroup]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HIDDEN_INVENTORY_TYPES_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) setHiddenTypeIds(parsed.map(String));
    } catch {
      /* ignore */
    }
  }, []);

  const persistHiddenTypeIds = (ids) => {
    try {
      localStorage.setItem(HIDDEN_INVENTORY_TYPES_KEY, JSON.stringify(ids));
    } catch {
      /* ignore */
    }
  };

  const handleSelectTypeChange = (value) => {
    setHiddenTypeIds((prev) => {
      if (value && prev.includes(value)) {
        const next = prev.filter((id) => id !== value);
        persistHiddenTypeIds(next);
        return next;
      }
      return prev;
    });
    setSelectedTypeId(value);
  };

  const handleSoftHideType = async (idStr) => {
    try {
      // ลบประเภทจริง (soft delete ใน DB + ล้าง mapping + ล้าง stock_balance.type ที่อ้างชื่อนี้)
      // — ไม่ใช่แค่ล้าง mapping เพราะจะทำให้แถวประเภทยังโผล่ในสต็อกคงเหลือ/แดชบอร์ตด้วยยอด 0
      await axios.delete(`${API_BASE_URL}/types/${idStr}`);
    } catch (error) {
      const detail = error.response?.data?.detail;
      window.alert(typeof detail === 'string' ? detail : 'ลบประเภทไม่สำเร็จ');
      return;
    }
    if (typeDetailModalOpen && String(typeDetailModalOpen.id) === idStr) {
      closeTypeDetailModal();
    }
    await Promise.allSettled([refreshTypes(), refreshStockGroups()]);
    setStockTablePage(0);
    const el = document.getElementById('inventory-stock-scroll');
    if (el && typeof el.scrollTo === 'function') {
      el.scrollTo({ top: 0, behavior: 'auto' });
    }
    const exp = expandedProductGroupRef.current;
    if (exp) {
      try {
        const names = await fetchGroupItemsList(exp);
        setGroupProductNames((prev) => ({ ...prev, [exp]: names }));
      } catch (err) {
        console.error('Error refreshing expanded group items:', err);
      }
    }
    try {
      const cardEl = document.querySelector(`[data-inv-type-card="${idStr}"]`);
      const leftEl = inventoryLeftPanelRef.current;
      if (cardEl && leftEl) {
        const a = cardEl.getBoundingClientRect();
        const b = leftEl.getBoundingClientRect();
        const label = masterTypes.find((m) => String(m.id) === idStr)?.name || 'ประเภทสินค้า';
        setInventoryTransferFlyout({
          key: `${idStr}-${Date.now()}`,
          fromX: a.left + a.width / 2,
          fromY: a.top + a.height / 2,
          toX: b.left + b.width * 0.38,
          toY: b.top + Math.min(120, Math.max(72, b.height * 0.22)),
          label,
        });
      }
    } catch (e) {
      /* ignore measure errors */
    }
    setHiddenTypeIds((prev) => {
      const next = prev.filter((id) => id !== idStr);
      persistHiddenTypeIds(next);
      return next;
    });
    if (selectedTypeId === idStr) setSelectedTypeId('');
    setHoveredTypeCardId(null);
  };

  const refreshTypes = async () => {
    try {
      const [typesRes, masterTypesRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/types`),
        axios.get(`${API_BASE_URL}/master-types`),
      ]);
      const list = Array.isArray(typesRes.data) ? typesRes.data : [];
      const allTypeList = Array.isArray(masterTypesRes.data) ? masterTypesRes.data : [];
      setTypes(list);
      setMasterTypes(allTypeList);
      return { types: list, masterTypes: allTypeList };
    } catch (error) {
      console.error('Error fetching types:', error);
      setTypes([]);
      setMasterTypes([]);
      return { types: [], masterTypes: [] };
    }
  };

  const refreshStockGroups = async () => {
    try {
      const [fullRes, unmappedRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/inventory-stock-groups`),
        axios.get(`${API_BASE_URL}/inventory-stock-groups`, { params: { unmapped_only: true } }),
      ]);
      const full = Array.isArray(fullRes.data) ? fullRes.data : [];
      const unmapped = Array.isArray(unmappedRes.data) ? unmappedRes.data : [];
      setStockGroupsAll(full);
      setStockGroups(unmapped);
    } catch (error) {
      console.error('Error fetching stock groups:', error);
      setStockGroupsAll([]);
      setStockGroups([]);
    }
  };

  const resolveMappingKey = (productCode, parentProductGroup) => {
    const c = productCode != null ? String(productCode).trim() : '';
    if (c) return c;
    return parentProductGroup != null ? String(parentProductGroup) : '';
  };

  const fetchGroupItemsList = async (productGroup) => {
    const response = await axios.get(`${API_BASE_URL}/inventory-stock-group-items`, {
      params: { product_group: productGroup, unmapped_only: true },
    });
    const list = Array.isArray(response.data) ? response.data : [];
    return list.map((x) => {
      if (typeof x === 'string') {
        return {
          product_name: x.trim() || '(ไม่ระบุชื่อสินค้า)',
          product_code: '',
          stock_id: null,
          branch: null,
          line_value: null,
          report_date: null,
        };
      }
      const pn = (x.product_name != null ? String(x.product_name) : '').trim() || '(ไม่ระบุชื่อสินค้า)';
      const pc = x.product_code != null ? String(x.product_code).trim() : '';
      const sid = x.stock_id != null ? Number(x.stock_id) : null;
      const br = x.branch != null ? String(x.branch).trim() : '';
      const lv = x.line_value != null && !Number.isNaN(Number(x.line_value)) ? Number(x.line_value) : null;
      const rd = x.report_date != null ? String(x.report_date).trim() : '';
      return { product_name: pn, product_code: pc, stock_id: sid, branch: br || null, line_value: lv, report_date: rd || null };
    });
  };

  const applyMappingToType = async (mapKey, typeIdStr) => {
    const rawKey = mapKey != null ? String(mapKey).trim() : '';
    if (!rawKey || !typeIdStr) return false;
    try {
      const form = new FormData();
      form.append('product_group', rawKey);
      form.append('target_type_id', String(typeIdStr));
      await axios.post(`${API_BASE_URL}/mappings`, form);
      await Promise.all([refreshTypes(), refreshStockGroups()]);
      const pg = expandedProductGroupRef.current;
      if (pg) {
        try {
          const names = await fetchGroupItemsList(pg);
          setGroupProductNames((prev) => ({ ...prev, [pg]: names }));
        } catch (err) {
          console.error('Error refreshing group items:', err);
        }
      }
      try {
        const src = mapFlySourceRectRef.current;
        mapFlySourceRectRef.current = null;
        const L = inventoryLeftPanelRef.current?.getBoundingClientRect();
        let fromX;
        let fromY;
        if (src) {
          fromX = src.fromX;
          fromY = src.fromY;
        } else if (L) {
          fromX = L.left + L.width * 0.3;
          fromY = L.top + L.height * 0.32;
        } else {
          fromX = window.innerWidth * 0.22;
          fromY = window.innerHeight * 0.42;
        }
        const cardEl = document.querySelector(`[data-inv-type-card="${typeIdStr}"]`);
        const R = inventoryRightPanelRef.current?.getBoundingClientRect();
        let toX;
        let toY;
        if (cardEl) {
          const b = cardEl.getBoundingClientRect();
          toX = b.left + b.width / 2;
          toY = b.top + b.height / 2;
        } else if (R) {
          toX = R.left + R.width * 0.52;
          toY = R.top + Math.min(160, R.height * 0.28);
        } else {
          toX = window.innerWidth * 0.78;
          toY = window.innerHeight * 0.38;
        }
        const label = masterTypes.find((m) => String(m.id) === String(typeIdStr))?.name || 'ประเภทสินค้า';
        setInventoryMapL2RFlyout({
          key: `l2r-${typeIdStr}-${Date.now()}`,
          fromX,
          fromY,
          toX,
          toY,
          label,
        });
      } catch (e) {
        mapFlySourceRectRef.current = null;
      }
      return true;
    } catch (error) {
      mapFlySourceRectRef.current = null;
      const detail = error.response?.data?.detail;
      window.alert(typeof detail === 'string' ? detail : 'จัดประเภทไม่สำเร็จ');
      return false;
    }
  };

  const handleTypeCardDrop = async (e, typeIdStr) => {
    e.preventDefault();
    setMapDragOverTypeId(null);
    const mapKey = e.dataTransfer.getData('text/plain');
    if (!mapKey) {
      mapFlySourceRectRef.current = null;
      return;
    }
    setMappingBusy(true);
    try {
      await applyMappingToType(mapKey, typeIdStr);
    } finally {
      setMappingBusy(false);
    }
  };

  const openAssignModal = (mapKey, label) => {
    const k = mapKey != null ? String(mapKey).trim() : '';
    if (!k) return;
    setAssignModalOpen({ mapKey: k, label: label || k });
    setAssignPickTypeId('');
  };

  const closeAssignModal = () => {
    setAssignModalOpen(null);
    setAssignPickTypeId('');
  };

  const closeTypeDetailModal = () => {
    setTypeDetailModalOpen(null);
    setTypeDetailRows([]);
    setTypeDetailLoading(false);
    setUnmappingBusyId(null);
  };

  const openTypeDetailModal = async (typeCard) => {
    const idStr = String(typeCard.id);
    setSelectedTypeId(idStr);
    setTypeDetailModalOpen({ id: idStr, name: typeCard.name || '-' });
    setTypeDetailRows([]);
    setTypeDetailLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/types/${idStr}/mappings`);
      const rows = Array.isArray(res.data) ? res.data : [];
      setTypeDetailRows(rows);
    } catch (error) {
      console.error('Error loading type mappings:', error);
      const detail = error.response?.data?.detail;
      window.alert(typeof detail === 'string' ? detail : 'โหลดข้อมูลประเภทไม่สำเร็จ');
      setTypeDetailRows([]);
    } finally {
      setTypeDetailLoading(false);
    }
  };

  const handleUnmapTypeDetailRow = async (mappingId) => {
    if (!mappingId) return;
    if (!window.confirm('ยืนยันยกเลิกการจัดประเภทรายการนี้?')) return;
    setUnmappingBusyId(mappingId);
    try {
      const row = typeDetailRows.find((x) => x.mapping_id === mappingId);
      const affectedGroup = row?.product_group;
      await axios.delete(`${API_BASE_URL}/mappings/${mappingId}`);
      setTypeDetailRows((prev) => prev.filter((x) => x.mapping_id !== mappingId));
      // รีเฟรชภาพรวมฝั่งซ้าย
      await Promise.allSettled([refreshTypes(), refreshStockGroups()]);

      // กันกรณี list กลับไปอยู่หน้าอื่น (pagination) ให้รีเซ็ตหน้าแรกทันที
      setStockTablePage(0);
      const el = document.getElementById('inventory-stock-scroll');
      if (el && typeof el.scrollTo === 'function') {
        el.scrollTo({ top: 0, behavior: 'auto' });
      }

      // กันรายการในกลุ่มที่ถูกขยายค้างค่า (stale) ให้ refetch เฉพาะกลุ่มนั้น
      if (affectedGroup) {
        setGroupProductNames((prev) => {
          const next = { ...prev };
          // ลบของเก่าออกก่อน เพื่อให้เห็นการ refetch ทันทีเมื่อเปิด/หรือถ้าแสดงอยู่
          if (next[affectedGroup]) delete next[affectedGroup];
          return next;
        });
        if (expandedProductGroup === affectedGroup) {
          try {
            const names = await fetchGroupItemsList(affectedGroup);
            setGroupProductNames((prev) => ({ ...prev, [affectedGroup]: names }));
          } catch (err) {
            console.error('Error refreshing expanded group items:', err);
          }
        }
      }
    } catch (error) {
      const detail = error.response?.data?.detail;
      window.alert(typeof detail === 'string' ? detail : 'ยกเลิกไม่สำเร็จ');
    } finally {
      setUnmappingBusyId(null);
    }
  };

  const submitAssignModal = async () => {
    if (!assignModalOpen) return;
    if (!assignPickTypeId) {
      window.alert('กรุณาเลือกประเภทสินค้า');
      return;
    }
    setMappingBusy(true);
    try {
      const ok = await applyMappingToType(assignModalOpen.mapKey, assignPickTypeId);
      if (ok) closeAssignModal();
    } finally {
      setMappingBusy(false);
    }
  };

  useEffect(() => {
    if (!assignModalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setAssignModalOpen(null);
        setAssignPickTypeId('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [assignModalOpen]);

  useEffect(() => {
    if (!typeDetailModalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeTypeDetailModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [typeDetailModalOpen]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/branches`);
        setBranchesList(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error('Error fetching branches:', error);
        setBranchesList([]);
      }
    };

    refreshTypes();
    refreshStockGroups();
    fetchBranches();
  }, []);

  const handleCreateNewType = async () => {
    const raw = window.prompt('ตั้งชื่อประเภทสินค้าใหม่');
    if (raw == null) return;
    const name = String(raw).trim();
    if (!name) return;
    setCreatingType(true);
    try {
      const form = new FormData();
      form.append('name', name);
      const res = await axios.post(`${API_BASE_URL}/types`, form);
      const refreshed = await refreshTypes();
      const newId = res.data?.id ?? refreshed.masterTypes.find((t) => t.name === name)?.id;
      if (newId != null) setSelectedTypeId(String(newId));
    } catch (error) {
      const detail = error.response?.data?.detail;
      window.alert(typeof detail === 'string' ? detail : 'ไม่สามารถสร้างประเภทได้');
    } finally {
      setCreatingType(false);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const leftTableRows = stockGroups;
  /** Top 5 ตามมูลค่าที่จัดประเภทแล้วเท่านั้น (รวมทั้งกลุ่ม — ส่วนที่ยังไม่ map จาก stockGroups) */
  const unmappedValueByGroup = {};
  for (const r of stockGroups) {
    const k = r.product_group != null ? String(r.product_group) : '';
    unmappedValueByGroup[k] = Number(r.total_value || 0);
  }
  const top5ProductGroups = stockGroupsAll
    .map((r) => {
      const k = r.product_group != null ? String(r.product_group) : '';
      const allV = Number(r.total_value || 0);
      const uV = Object.prototype.hasOwnProperty.call(unmappedValueByGroup, k) ? unmappedValueByGroup[k] : 0;
      return { ...r, total_value: Math.max(0, allV - uV) };
    })
    .filter((r) => Number(r.total_value || 0) > 0)
    .sort((a, b) => (b.total_value || 0) - (a.total_value || 0))
    .slice(0, 5);
  const top5MaxValue = Math.max(1, ...top5ProductGroups.map((r) => Number(r.total_value || 0)));
  const stockTableTotalPages = Math.max(1, Math.ceil(leftTableRows.length / STOCK_TABLE_PAGE_SIZE));
  const stockTablePageSafe = Math.min(stockTablePage, Math.max(0, stockTableTotalPages - 1));
  const stockTableStart = stockTablePageSafe * STOCK_TABLE_PAGE_SIZE;
  const paginatedStockGroups = stockGroups.slice(stockTableStart, stockTableStart + STOCK_TABLE_PAGE_SIZE);
  const rowSource = paginatedStockGroups;
  const showLeftTableEmptyRow = stockGroups.length === 0;
  const showStockTablePagination = stockGroups.length > 0;

  const top5Signature = top5ProductGroups.map((r) => `${r.product_group ?? '-'}:${Number(r.total_value || 0)}`).join('|');

  // ถ้าข้อมูล Top 5 มีการเปลี่ยน (เข้ามาใหม่/หายไป/มูลค่าเปลี่ยน) ให้ปิด dropdown เสมอ
  useEffect(() => {
    setTop5DropdownOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top5Signature]);

  const typeSummaryById = types.reduce((acc, t) => {
    acc[String(t.id)] = t;
    return acc;
  }, {});
  const typeCards = masterTypes.map((m) => {
    const summary = typeSummaryById[String(m.id)] || null;
    const br = summary?.branches;
    return {
      id: m.id,
      name: m.name || '-',
      item_count: summary?.item_count || 0,
      total_sum: summary?.total_sum || 0,
      branches: br && typeof br === 'object' ? br : {},
    };
  });
  const visibleTypeCards = typeCards.filter((c) => !hiddenTypeIds.includes(String(c.id)));
  /** แถบบน: นับเฉพาะสินค้าที่จัดประเภทแล้ว (สรุปจาก /types ต่อ master type) — ไม่รวมกลุ่มที่ยังไม่ map */
  const totalItems = typeCards.reduce((sum, c) => sum + (Number(c.item_count) || 0), 0);
  const totalValue = typeCards.reduce((sum, c) => sum + (Number(c.total_sum) || 0), 0);

  useEffect(() => {
    if (stockGroups.length === 0) {
      setStockTablePage(0);
      return;
    }
    const maxPage = Math.ceil(stockGroups.length / STOCK_TABLE_PAGE_SIZE) - 1;
    setStockTablePage((p) => Math.min(Math.max(0, p), maxPage));
  }, [stockGroups.length]);

  useEffect(() => {
    setExpandedProductGroup(null);
  }, [stockTablePageSafe]);

  const toggleProductGroupRow = async (productGroup) => {
    if (expandedProductGroup === productGroup) {
      setExpandedProductGroup(null);
      return;
    }
    setExpandedProductGroup(productGroup);
    const hasCache =
      Object.prototype.hasOwnProperty.call(groupProductNames, productGroup) && !failedNameLoads[productGroup];
    if (hasCache) {
      return;
    }
    setFetchingNamesFor(productGroup);
    setFailedNameLoads((prev) => ({ ...prev, [productGroup]: false }));
    try {
      const names = await fetchGroupItemsList(productGroup);
      setGroupProductNames((prev) => ({ ...prev, [productGroup]: names }));
      setFailedNameLoads((prev) => ({ ...prev, [productGroup]: false }));
    } catch (error) {
      console.error('Error fetching group product names:', error);
      setGroupProductNames((prev) => {
        const next = { ...prev };
        delete next[productGroup];
        return next;
      });
      setFailedNameLoads((prev) => ({ ...prev, [productGroup]: true }));
    } finally {
      setFetchingNamesFor((cur) => (cur === productGroup ? null : cur));
    }
  };

  useEffect(() => {
    const duration = 650;
    const start = performance.now();
    const from = animatedItems;
    const to = totalItems;
    let rafId;

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedItems(Math.round(from + (to - from) * eased));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [totalItems]);

  useEffect(() => {
    const duration = 750;
    const start = performance.now();
    const from = animatedValue;
    const to = totalValue;
    let rafId;

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedValue(Math.round(from + (to - from) * eased));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [totalValue]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      style={{ minHeight: '100vh', background: '#020617', color: '#fff' }}
    >
      <InventoryNavBar onBack={onBack} animatedItems={animatedItems} animatedValue={animatedValue} />

      <main
        style={{
          maxWidth: '1600px',
          margin: '0 auto',
          padding: '68px 32px 24px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24px',
          alignItems: 'stretch',
          boxSizing: 'border-box',
        }}
      >
        <InventoryLeftStockPanel
          panelRef={inventoryLeftPanelRef}
          leftStockPanelPulse={leftStockPanelPulse}
          rowSource={rowSource}
          stockTableStart={stockTableStart}
          expandedProductGroup={expandedProductGroup}
          groupProductNames={groupProductNames}
          fetchingNamesFor={fetchingNamesFor}
          failedNameLoads={failedNameLoads}
          onToggleProductGroupRow={toggleProductGroupRow}
          mapFlySourceRectRef={mapFlySourceRectRef}
          onOpenAssignModal={openAssignModal}
          showLeftTableEmptyRow={showLeftTableEmptyRow}
          showStockTablePagination={showStockTablePagination}
          leftTableRowCount={leftTableRows.length}
          stockTablePageSafe={stockTablePageSafe}
          stockTableTotalPages={stockTableTotalPages}
          setStockTablePage={setStockTablePage}
          resolveMappingKey={resolveMappingKey}
        />
        <InventoryRightTypesPanel
          panelRef={inventoryRightPanelRef}
          rightTypePanelPulse={rightTypePanelPulse}
          selectedTypeId={selectedTypeId}
          onSelectTypeChange={handleSelectTypeChange}
          masterTypes={masterTypes}
          creatingType={creatingType}
          onCreateNewType={handleCreateNewType}
          visibleTypeCards={visibleTypeCards}
          typeCards={typeCards}
          hoveredTypeCardId={hoveredTypeCardId}
          setHoveredTypeCardId={setHoveredTypeCardId}
          mapDragOverTypeId={mapDragOverTypeId}
          setMapDragOverTypeId={setMapDragOverTypeId}
          onSoftHideType={handleSoftHideType}
          onOpenTypeDetailModal={openTypeDetailModal}
          onTypeCardDrop={handleTypeCardDrop}
          branchesList={branchesList}
          top5ProductGroups={top5ProductGroups}
          top5MaxValue={top5MaxValue}
          top5DropdownOpen={top5DropdownOpen}
          setTop5DropdownOpen={setTop5DropdownOpen}
        />
      </main>

      <InventoryTypeDetailModal
        typeDetailModalOpen={typeDetailModalOpen}
        typeDetailLoading={typeDetailLoading}
        typeDetailRows={typeDetailRows}
        unmappingBusyId={unmappingBusyId}
        onClose={closeTypeDetailModal}
        onBackdropMouseDown={(e) => {
          if (e.target === e.currentTarget) closeTypeDetailModal();
        }}
        onUnmapRow={handleUnmapTypeDetailRow}
      />

      <InventoryAssignModal
        assignModalOpen={assignModalOpen}
        assignPickTypeId={assignPickTypeId}
        onAssignPickTypeIdChange={setAssignPickTypeId}
        masterTypes={masterTypes}
        mappingBusy={mappingBusy}
        onClose={closeAssignModal}
        onSubmit={submitAssignModal}
      />

      <InventoryFlyoutLayer
        inventoryTransferFlyout={inventoryTransferFlyout}
        inventoryMapL2RFlyout={inventoryMapL2RFlyout}
        onTransferFlyoutComplete={() => {
          setInventoryTransferFlyout(null);
          setLeftStockPanelPulse(true);
          window.setTimeout(() => setLeftStockPanelPulse(false), 520);
        }}
        onMapFlyoutComplete={() => {
          setInventoryMapL2RFlyout(null);
          setRightTypePanelPulse(true);
          window.setTimeout(() => setRightTypePanelPulse(false), 520);
        }}
      />
    </motion.div>
  );
};

export default InventoryManagement;
