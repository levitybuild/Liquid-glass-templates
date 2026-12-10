import React, { useEffect, useRef } from 'react';
import { attachGlassCard } from './effect';
import './effect.css';

export interface GlassCardProps {
  kicker?: string;
  title?: string;
  description?: string;
  meta?: string;
}

export function GlassCard({
  kicker = 'OPTICAL LAYER',
  title = 'Refractive Glass Surface',
  description = 'Combines multi-pass backdrop saturation, directional rim highlights, and gentle spring-damped parallax as your cursor moves across the plane.',
  meta = '16px Blur · 1.45× Saturate',
}: GlassCardProps) {
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    return attachGlassCard(el);
  }, []);

  return (
    <div className="inline-flex p-5">
      <article
        ref={cardRef}
        data-lg-card
        className="w-[320px] p-6 rounded-3xl bg-white/65 dark:bg-zinc-900/65 border border-slate-900/10 dark:border-white/15 shadow-lg flex flex-col gap-2"
      >
        <div className="text-[11px] font-semibold tracking-wider text-sky-600 dark:text-sky-400">
          {kicker}
        </div>
        <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          {title}
        </h3>
        <p className="text-[13px] leading-relaxed text-slate-900/70 dark:text-zinc-300/80">
          {description}
        </p>
        <div className="mt-2 text-xs font-mono text-slate-900/50 dark:text-zinc-400">
          {meta}
        </div>
      </article>
    </div>
  );
}
