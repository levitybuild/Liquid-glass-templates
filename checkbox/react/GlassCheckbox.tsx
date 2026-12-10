import React, { useEffect, useRef, useState } from 'react';
import { attachGlassCheckbox } from './effect';
import './effect.css';

export interface GlassCheckboxProps {
  checked?: boolean;
  label?: string;
  onChange?: (checked: boolean) => void;
}

export function GlassCheckbox({
  checked,
  label = 'Chromatic aberration',
  onChange,
}: GlassCheckboxProps) {
  const [internal, setInternal] = useState(checked ?? true);
  const value = checked ?? internal;
  const boxRef = useRef<HTMLButtonElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassCheckbox> | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ctrl = attachGlassCheckbox(el);
    ctrlRef.current = ctrl;
    const handle = (e: Event) => {
      const next = (e as CustomEvent<{ checked: boolean }>).detail.checked;
      if (checked === undefined) setInternal(next);
      onChange?.(next);
    };
    el.addEventListener('lg:checkbox-change', handle);
    return () => {
      el.removeEventListener('lg:checkbox-change', handle);
      ctrl.destroy();
    };
  }, [checked, onChange]);

  useEffect(() => {
    if (checked !== undefined) ctrlRef.current?.setChecked(checked);
  }, [checked]);

  return (
    <label className="inline-flex items-center gap-2.5 p-5 cursor-pointer select-none">
      <button
        ref={boxRef}
        type="button"
        role="checkbox"
        aria-checked={value}
        aria-label={label}
        data-lg-checkbox
        className="group relative w-6 h-6 rounded-[7px] bg-slate-900/10 dark:bg-white/15 inline-flex items-center justify-center cursor-pointer"
      >
        <span
          data-lg-checkbox-cap
          aria-hidden="true"
          className="w-6 h-6 rounded-[7px] border border-slate-900/20 dark:border-white/25 bg-white/75 dark:bg-white/10 group-aria-checked:bg-sky-600 dark:group-aria-checked:bg-sky-400 group-aria-checked:border-sky-600 dark:group-aria-checked:border-sky-400 text-white dark:text-zinc-950 inline-flex items-center justify-center"
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path data-lg-checkbox-tick d="M5 10.5L8.4 14L15.2 6.5" />
          </svg>
        </span>
      </button>
      <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{label}</span>
    </label>
  );
}
