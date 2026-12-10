import React, { useEffect, useRef, useState } from 'react';
import { attachGlassToastStack } from './effect';
import './effect.css';

export interface ToastItem {
  id: string;
  tone: 'ok' | 'info' | 'warn';
  title: string;
  subtitle: string;
}

const DEFAULT_ITEMS: ToastItem[] = [
  { id: '1', tone: 'ok', title: 'Build checkpoint synced', subtitle: 'liquidglass/toast pushed to main' },
  { id: '2', tone: 'info', title: 'OKLab palette compiled', subtitle: '7 spectral stops ready on GPU' },
  { id: '3', tone: 'warn', title: 'Spring damping locked', subtitle: 'ω = 18 rad/s · ζ = 0.72' },
];

export function GlassToastStack({ items = DEFAULT_ITEMS }: { items?: ToastItem[] }) {
  const stackRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassToastStack> | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!stackRef.current) return;
    ctrlRef.current = attachGlassToastStack(stackRef.current);
    return () => ctrlRef.current?.destroy();
  }, []);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    ctrlRef.current?.setExpanded(next);
  };

  const dotColor = {
    ok: 'bg-emerald-500',
    info: 'bg-sky-500',
    warn: 'bg-amber-500',
  };

  return (
    <div className="w-[340px] p-5 flex flex-col gap-3 select-none">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggle}
          className="h-[30px] px-3 rounded-full border border-slate-900/10 dark:border-white/15 bg-white/80 dark:bg-zinc-900/75 text-xs font-medium text-slate-900 dark:text-zinc-100 cursor-pointer"
        >
          {expanded ? 'Collapse Stack' : 'Toggle Stack'}
        </button>
      </div>
      <div ref={stackRef} data-lg-toast-stack className="w-full min-h-[88px]">
        {items.map((item) => (
          <div
            key={item.id}
            data-lg-toast-item
            className="h-16 px-4 rounded-[18px] bg-white/80 dark:bg-zinc-900/75 border border-slate-900/10 dark:border-white/15 shadow-md flex items-center gap-3"
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor[item.tone]}`} />
            <div>
              <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">{item.title}</div>
              <div className="text-xs text-slate-900/55 dark:text-zinc-400">{item.subtitle}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
