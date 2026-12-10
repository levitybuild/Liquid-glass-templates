import React, { useEffect, useRef, useState } from 'react';
import { attachGlassInput } from './effect';
import './effect.css';

export interface GlassInputProps {
  defaultValue?: string;
  placeholder?: string;
}

export function GlassInput({
  defaultValue = 'liquid-glass',
  placeholder = 'Enter project slug...',
}: GlassInputProps) {
  const [val, setVal] = useState(defaultValue);
  const wrapRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassInput> | null>(null);

  useEffect(() => {
    if (!wrapRef.current) return;
    const ctrl = attachGlassInput(wrapRef.current);
    ctrlRef.current = ctrl;
    return () => ctrl.destroy();
  }, []);

  return (
    <div className="inline-flex items-center gap-2.5 p-5">
      <div
        ref={wrapRef}
        data-lg-input-wrap
        className="relative inline-flex items-center w-[240px] h-11 pl-3.5 pr-2.5 rounded-[14px] bg-white/75 dark:bg-white/10 border border-slate-900/10 dark:border-white/15"
      >
        <input
          type="text"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder={placeholder}
          aria-label="Project slug"
          data-lg-input
          className="w-full bg-transparent outline-none text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-900/40 dark:placeholder:text-zinc-400/50"
        />
        <button
          type="button"
          data-lg-input-clear
          onClick={() => setVal('')}
          aria-label="Clear input"
          className="shrink-0 w-6 h-6 rounded-full bg-slate-900/10 dark:bg-white/15 text-slate-900/65 dark:text-zinc-100 inline-flex items-center justify-center cursor-pointer"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <button
        type="button"
        onClick={() => ctrlRef.current?.shake()}
        className="h-11 px-3.5 rounded-[14px] border border-slate-900/10 dark:border-white/15 bg-white/70 dark:bg-white/10 text-xs font-medium text-slate-900 dark:text-zinc-100 cursor-pointer"
      >
        Test Empty Shake
      </button>
    </div>
  );
}
