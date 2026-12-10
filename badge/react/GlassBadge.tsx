import React, { useEffect, useRef } from 'react';
import { attachGlassBadgeShimmer } from './effect';
import './effect.css';

export interface GlassBadgeProps {
  tone?: 'clear' | 'ocean' | 'emerald' | 'amber';
  children: React.ReactNode;
}

export function GlassBadge({ tone = 'clear', children }: GlassBadgeProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return attachGlassBadgeShimmer(ref.current);
  }, []);

  const styles = {
    clear: 'border-slate-900/10 dark:border-white/15 bg-white/70 dark:bg-white/10 text-zinc-900 dark:text-zinc-100',
    ocean: 'border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300',
    emerald: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    amber: 'border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  }[tone];

  return (
    <span
      ref={ref}
      data-lg-badge
      className={`inline-flex items-center h-7 px-3 rounded-full text-xs font-medium tracking-tight select-none border ${styles}`}
    >
      {children}
    </span>
  );
}

export function GlassBadgeGroup() {
  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-2.5 p-5">
      <GlassBadge tone="clear">Clear Lens</GlassBadge>
      <GlassBadge tone="ocean">Ocean 1.5×</GlassBadge>
      <GlassBadge tone="emerald">60 fps Locked</GlassBadge>
      <GlassBadge tone="amber">OKLab Blend</GlassBadge>
    </div>
  );
}
