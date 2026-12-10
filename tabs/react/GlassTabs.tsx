import React, { useEffect, useRef, useState } from 'react';
import { attachGlassTabsLens } from './effect';
import './effect.css';

export interface GlassTabsProps {
  items?: string[];
  value?: string;
  onChange?: (val: string) => void;
}

export function GlassTabs({
  items = ['Overview', 'Optics', 'Tokens', 'Shaders'],
  value,
  onChange,
}: GlassTabsProps) {
  const [internal, setInternal] = useState(items[0]);
  const active = value ?? internal;
  const listRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassTabsLens> | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (!listRef.current) return;
    ctrlRef.current = attachGlassTabsLens(listRef.current);
    return () => ctrlRef.current?.destroy();
  }, []);

  useEffect(() => {
    const btn = btnRefs.current[active];
    if (btn) ctrlRef.current?.select(btn);
  }, [active]);

  const handleSelect = (item: string) => {
    if (value === undefined) setInternal(item);
    onChange?.(item);
  };

  return (
    <div className="inline-flex p-5">
      <div
        ref={listRef}
        data-lg-tabs
        role="tablist"
        aria-label="View mode"
        className="relative inline-flex items-center p-1 rounded-full bg-slate-900/5 dark:bg-white/10 border border-slate-900/10 dark:border-white/15 select-none"
      >
        <div
          data-lg-tabs-lens
          aria-hidden="true"
          className="bg-white/90 dark:bg-white/15 border border-black/5 dark:border-white/20"
        />
        {items.map((item) => (
          <button
            key={item}
            ref={(el) => { btnRefs.current[item] = el; }}
            type="button"
            role="tab"
            aria-selected={active === item}
            onClick={() => handleSelect(item)}
            className="relative z-10 h-[34px] px-4 rounded-full text-[13px] font-medium text-slate-900/55 dark:text-zinc-400 aria-selected:text-slate-900 dark:aria-selected:text-white transition-colors cursor-pointer"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
