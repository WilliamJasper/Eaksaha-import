import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export const numberFmt = (v, decimals = 0) =>
  Number(v || 0).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export function AnimatedNumber({
  value,
  start,
  decimals = 0,
  prefix = '',
  suffix = '',
  durationMs = 950,
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!start) return;
    const target = Number(value || 0);
    const startAt = performance.now();
    let rafId = 0;

    const tick = (ts) => {
      const t = Math.min(1, (ts - startAt) / durationMs);
      const eased = 1 - (1 - t) ** 3;
      setDisplay(target * eased);
      if (t < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, start, durationMs]);

  return `${prefix}${numberFmt(display, decimals)}${suffix}`;
}

/** KPI การ์ด — สไตล์เดียวกับ BigCard ใน DashboardPage.jsx */
export function BigKpiCard({
  title,
  value,
  sub,
  icon: Icon,
  index = 0,
  decimals = 0,
  prefix = '',
  suffix = '',
}) {
  const [counterOn, setCounterOn] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    setCounterOn(false);
    const t = setTimeout(() => setCounterOn(true), 340 + index * 130);
    return () => clearTimeout(t);
  }, [value, index]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1], delay: index * 0.09 }}
      whileHover={{ y: -3, scale: 1.01 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative flex min-h-[150px] min-w-0 w-full flex-col overflow-hidden rounded-2xl border p-4 md:min-h-[150px] md:p-5"
      style={{
        borderColor: 'rgba(37, 99, 235, 0.42)',
        background: 'linear-gradient(180deg, rgba(0,31,77,0.5) 0%, rgba(2,6,23,0.78) 100%)',
        boxShadow: hovered
          ? 'inset 0 1px 0 rgba(255,255,255,0.16), 0 20px 40px rgba(2,6,23,0.55), 0 0 0 1px rgba(96,165,250,0.4), 0 0 22px rgba(56,189,248,0.25)'
          : 'inset 0 1px 0 rgba(255,255,255,0.12), 0 18px 38px rgba(2,6,23,0.5)',
        transition: 'box-shadow 260ms ease',
      }}
    >
      <span className="absolute right-3 top-3 rounded-lg border border-blue-300/30 bg-blue-950/40 p-1 text-blue-200">
        <Icon size={12} />
      </span>

      <div className="flex h-full min-h-[118px] flex-1 flex-col items-center justify-center text-center">
        <p className="text-[11px] font-black uppercase tracking-[0.14em] text-blue-200/95 md:text-[12px]">{title}</p>
        <p
          className="mt-3 min-w-0 break-words text-[26px] font-black leading-[1.05] tracking-tight text-white md:text-[30px]"
          style={{
            textShadow: hovered ? '0 0 18px rgba(255,255,255,0.38)' : 'none',
            transition: 'text-shadow 220ms ease',
          }}
        >
          <AnimatedNumber
            value={value}
            start={counterOn}
            decimals={decimals}
            prefix={prefix}
            suffix={suffix}
          />
        </p>
        <p
          className="mt-3 max-w-[96%] break-words text-[9px] font-semibold leading-relaxed text-slate-300 md:text-[10px]"
          style={{
            textShadow: hovered ? '0 0 10px rgba(148,163,184,0.5)' : 'none',
            transition: 'text-shadow 220ms ease',
          }}
        >
          {sub}
        </p>
      </div>
    </motion.div>
  );
}
