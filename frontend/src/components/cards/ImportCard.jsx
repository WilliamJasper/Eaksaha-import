import React, { useState, useCallback, useMemo } from 'react';
import { Upload, Loader2, Plus, FileSpreadsheet, MapPin, Calendar, RotateCcw } from 'lucide-react';

const EXCEL_ACCEPT =
  '.xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const isExcelFile = (f) => {
  if (!f || !f.name) return false;
  const n = String(f.name).toLowerCase();
  if (n.endsWith('.xlsx') || n.endsWith('.xls')) return true;
  const t = (f.type || '').toLowerCase();
  return (
    t === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    t === 'application/vnd.ms-excel'
  );
};

const ImportCard = ({
  title,
  subtitle,
  icon: Icon,
  colorClass,
  bgColorClass,
  file,
  setFile,
  loading,
  onVerify,
  onSave,
  verifiedData,
  branches,
  selectedBranch,
  setSelectedBranch,
  date,
  setDate,
  isAddingBranch,
  setIsAddingBranch,
  newBranchName,
  setNewBranchName,
  onAddBranch,
  onAction,
  actionIcon: ActionIcon,
  countKey = 'number',
  stepLabel,
  onClearUpload,
  hoverAccent = 'blue',
}) => {
  const [rejectHint, setRejectHint] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const pickFile = useCallback(
    (f) => {
      if (!f) {
        setFile(null);
        setRejectHint('');
        return;
      }
      if (!isExcelFile(f)) {
        setRejectHint('รองรับเฉพาะไฟล์ Microsoft Excel (.xlsx หรือ .xls)');
        window.setTimeout(() => setRejectHint(''), 4500);
        return;
      }
      setRejectHint('');
      setFile(f);
    },
    [setFile]
  );

  const clearAll = useCallback(() => {
    setFile(null);
    onClearUpload?.();
    setRejectHint('');
  }, [setFile, onClearUpload]);

  const inputId = `file-import-${title.replace(/\s+/g, '-')}`;

  const hoverTone =
    hoverAccent === 'orange'
      ? {
          border: 'group-hover/card:border-[rgba(251,191,36,0.45)]',
          glow: 'group-hover/card:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_24px_rgba(120,53,15,0.22),0_18px_48px_rgba(0,0,0,0.52),0_0_0_2px_rgba(251,191,36,0.55),0_0_40px_rgba(245,158,11,0.35)]',
        }
      : hoverAccent === 'green'
        ? {
            border: 'group-hover/card:border-[rgba(110,231,183,0.45)]',
            glow: 'group-hover/card:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_24px_rgba(6,95,70,0.22),0_18px_48px_rgba(0,0,0,0.52),0_0_0_2px_rgba(16,185,129,0.55),0_0_40px_rgba(16,185,129,0.35)]',
          }
        : {
            border: 'group-hover/card:border-[rgba(147,197,253,0.38)]',
            glow: 'group-hover/card:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_24px_rgba(30,64,175,0.2),0_18px_48px_rgba(0,0,0,0.52),0_0_0_2px_rgba(96,165,250,0.5),0_0_40px_rgba(56,189,248,0.4)]',
          };

  const saveReady = Boolean(selectedBranch && String(selectedBranch).trim() && date && String(date).trim());
  const saveHint = useMemo(() => {
    if (saveReady || loading) return '';
    if (!selectedBranch || !String(selectedBranch).trim()) return 'เลือกสาขาก่อนบันทึก';
    if (!date || !String(date).trim()) return 'ระบุวันที่รายงานก่อนบันทึก';
    return '';
  }, [saveReady, loading, selectedBranch, date]);

  return (
    <section className="group/card relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col transition-all duration-300 ease-out hover:-translate-y-2">
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-b from-white/[0.04] to-transparent" />
      <div
        className={`relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden rounded-3xl border !p-7 backdrop-blur-xl transition-[border-color,box-shadow,transform] duration-300 ease-out sm:!p-8 ${
          verifiedData
            ? `border-emerald-500/35 ring-1 ring-emerald-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_24px_rgba(30,64,175,0.16),0_16px_44px_rgba(0,0,0,0.48)] ${hoverTone.glow}`
            : `border-[rgba(147,197,253,0.22)] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_24px_rgba(30,64,175,0.14),0_14px_40px_rgba(0,0,0,0.48)] ${hoverTone.border} ${hoverTone.glow}`
        } ${bgColorClass}`}
      >
        {loading && (
          <div
            className="absolute inset-0 z-[35] flex flex-col items-center justify-center gap-3 rounded-3xl bg-[#020617]/72 backdrop-blur-sm"
            aria-busy="true"
            aria-live="polite"
          >
            <Loader2 className="animate-spin text-sky-400" size={34} strokeWidth={2.2} />
            <span className="text-[11px] font-bold text-slate-300 tracking-wide">กำลังประมวลผล…</span>
          </div>
        )}

        {onAction && ActionIcon && (
          <button
            type="button"
            onClick={onAction}
            className="absolute top-6 right-6 z-20 rounded-xl border border-transparent bg-white/5 p-2 text-slate-500 transition-all hover:border-[rgba(96,165,250,0.45)] hover:bg-sky-500/15 hover:text-white hover:shadow-[0_0_20px_rgba(56,189,248,0.38)]"
            title="จัดการหมวดหมู่และการตั้งค่าที่เกี่ยวกับชุดข้อมูลนี้"
          >
            <ActionIcon size={18} />
          </button>
        )}

        <header className="mb-6 mt-1 flex shrink-0 flex-col items-center gap-3.5 text-center">
          {stepLabel ? (
            <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">
              ขั้นตอน {stepLabel}
            </span>
          ) : null}
          <div
            className={`w-14 h-14 bg-black/40 rounded-2xl flex items-center justify-center ${colorClass.replace('border-t-', 'text-').replace('600', '400').replace('500', '400')} border border-white/10 shadow-inner`}
          >
            {Icon && <Icon size={26} strokeWidth={1.5} />}
          </div>
          <div className="flex flex-col items-center gap-2">
            <h2 className="text-xl font-black text-white leading-tight tracking-wide">{title}</h2>
            <p className="text-[11px] text-slate-400/95 font-semibold tracking-wide">{subtitle}</p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300/95">
              <FileSpreadsheet size={12} className="shrink-0 opacity-90" aria-hidden />
              เฉพาะ Excel · .xlsx / .xls
            </span>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-6">
          <div
            className={`group relative flex min-h-[148px] cursor-pointer flex-col items-center justify-center rounded-[1.5rem] border-2 border-dashed px-4 py-7 text-center transition-all duration-300 sm:min-h-[160px] ${
              dragActive
                ? 'border-emerald-400/70 bg-emerald-950/25 ring-1 ring-emerald-400/30'
                : 'border-slate-600/50 bg-black/20 hover:border-emerald-400/45 hover:bg-emerald-950/15'
            }`}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              if (!e.currentTarget.contains(e.relatedTarget)) setDragActive(false);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              pickFile(f ?? null);
            }}
          >
            <input
              type="file"
              id={inputId}
              className="hidden"
              accept={EXCEL_ACCEPT}
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
            <label htmlFor={inputId} className="flex w-full cursor-pointer flex-col items-center gap-3 px-2">
              <Upload className={file ? 'text-emerald-400 shrink-0' : 'text-white/25 shrink-0'} size={28} aria-hidden />
              <p className="text-[10px] sm:text-[11px] text-slate-300/90 font-medium leading-snug break-words line-clamp-4 w-full">
                {file ? (
                  <>
                    <span className="text-emerald-300 font-bold">เลือกไฟล์แล้ว</span>
                    <span className="block text-slate-400 mt-0.5 truncate" title={file.name}>
                      {file.name}
                    </span>
                  </>
                ) : (
                  <>
                    ลากไฟล์ Excel มาวาง หรือ <span className="text-sky-300/95 font-bold">คลิกเลือกไฟล์</span>
                    <span className="block text-slate-500 text-[9px] sm:text-[10px] mt-1 font-normal">ชุดข้อมูล: {title}</span>
                  </>
                )}
              </p>
            </label>
          </div>

          <div className="flex min-h-[1.5rem] flex-col items-center justify-center gap-2 sm:flex-row sm:gap-4">
            {rejectHint ? (
              <p className="text-center text-[10px] font-semibold leading-snug text-rose-300 sm:text-[11px] px-1">{rejectHint}</p>
            ) : null}
            {(file || verifiedData) && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-500 hover:text-rose-300 transition-colors"
              >
                <RotateCcw size={12} aria-hidden />
                {verifiedData ? 'เริ่มใหม่' : 'ล้างไฟล์'}
              </button>
            )}
          </div>

          {!verifiedData && file && (
            <button
              type="button"
              onClick={onVerify}
              disabled={loading}
              className={`w-full rounded-xl py-3.5 text-xs font-bold text-white shadow-md transition-colors hover:opacity-90 sm:text-sm ${colorClass.replace('border-t-', 'bg-')}`}
            >
              {loading ? <Loader2 className="animate-spin inline" size={18} /> : `ตรวจสอบไฟล์ · ${title}`}
            </button>
          )}

          {verifiedData && (
            <div className="flex min-h-0 flex-1 flex-col gap-5 border-t border-white/10 pt-6">
              <div className="flex shrink-0 flex-col gap-4">
                <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] py-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" aria-hidden />
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300/95">ผ่านการตรวจสอบแล้ว</span>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
                    <span className="shrink-0 text-[10px] font-black uppercase tracking-widest text-emerald-400">พบข้อมูล</span>
                    <span className="text-right font-black text-xs tabular-nums text-white sm:text-sm">
                      {(
                        typeof verifiedData === 'object' && verifiedData !== null
                          ? Number(verifiedData.count ?? 0)
                          : Number(verifiedData ?? 0)
                      ).toLocaleString()}{' '}
                      รายการ
                    </span>
                  </div>

                  {verifiedData.total_amount !== undefined && (
                    <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">ยอดสุทธิ</span>
                      <span className="font-black text-xs tabular-nums text-white sm:text-sm">
                        ฿{verifiedData.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}

                  {verifiedData.total_cost !== undefined && (
                    <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/5 bg-slate-500/5 px-4 py-3">
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-500">ต้นทุนรวม</span>
                      <span className="font-black text-xs tabular-nums text-slate-300 sm:text-sm">
                        ฿{verifiedData.total_cost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="min-h-[12px] flex-1" aria-hidden />

              <div className="flex shrink-0 flex-col gap-4">
                <p className="flex items-center gap-2 px-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  <MapPin size={11} className="text-sky-500/80" aria-hidden />
                  สาขาที่บันทึก
                </p>
                <div className="flex gap-3">
                  <select
                    value={selectedBranch}
                    onChange={(e) => setSelectedBranch(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.07] px-3 py-3 text-[11px] text-white outline-none focus:border-sky-500/40 focus:ring-2 focus:ring-sky-500/30 sm:text-xs"
                  >
                    <option value="" className="bg-[#0f172a]">
                      เลือกสาขา…
                    </option>
                    {branches.map((b) => {
                      const countValue = b[countKey] || 0;
                      return (
                        <option key={b.id} value={b.name} className="bg-[#0f172a]">
                          {b.name} {countValue > 0 ? `(${countValue.toLocaleString()} รายการ)` : '(ยังไม่มีข้อมูล)'}
                        </option>
                      );
                    })}
                  </select>
                  {onAddBranch && (
                    <button
                      type="button"
                      onClick={() => setIsAddingBranch(!isAddingBranch)}
                      className="shrink-0 rounded-xl border border-white/12 bg-white/[0.07] p-3 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                      title="เพิ่มสาขาใหม่"
                    >
                      <Plus size={18} />
                    </button>
                  )}
                </div>

                {isAddingBranch && (
                  <div className="animate-in fade-in slide-in-from-top-2 flex gap-2 rounded-xl border border-white/10 bg-white/[0.05] p-3 duration-300">
                    <input
                      value={newBranchName}
                      onChange={(e) => setNewBranchName(e.target.value)}
                      placeholder="ชื่อสาขา…"
                      className="flex-1 min-w-0 bg-transparent px-2 py-1 text-[11px] outline-none text-white placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      onClick={onAddBranch}
                      className="bg-emerald-600 hover:bg-emerald-500 px-3 py-1 rounded-lg text-[10px] font-bold shrink-0 text-white transition-colors"
                    >
                      เพิ่ม
                    </button>
                  </div>
                )}

                <p className="flex items-center gap-2 px-0.5 pt-2 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  <Calendar size={11} className="text-sky-500/80" aria-hidden />
                  วันที่รายงาน
                </p>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.07] px-3 py-3 text-[11px] text-white outline-none focus:border-sky-500/40 focus:ring-2 focus:ring-sky-500/30 sm:text-xs"
                />
              </div>

              <div className="mt-auto shrink-0 space-y-2 pt-2">
                <button
                  type="button"
                  onClick={onSave}
                  disabled={loading || !saveReady}
                  className={`w-full py-3.5 rounded-xl font-black text-xs sm:text-sm transition-all ${
                    saveReady && !loading
                      ? 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 text-white shadow-[0_8px_28px_rgba(16,185,129,0.35)] hover:brightness-110 hover:shadow-[0_10px_32px_rgba(16,185,129,0.45)] border border-emerald-400/30'
                      : 'bg-slate-800/80 text-slate-500 border border-white/5 cursor-not-allowed'
                  }`}
                >
                  {loading ? <Loader2 className="animate-spin inline" size={18} /> : `บันทึก · ${title}`}
                </button>
                {saveHint ? <p className="text-center text-[10px] font-semibold text-amber-200/80">{saveHint}</p> : null}
              </div>
            </div>
          )}

          {!verifiedData && <div className="min-h-0 flex-1" aria-hidden />}
        </div>
      </div>
    </section>
  );
};

export default ImportCard;
