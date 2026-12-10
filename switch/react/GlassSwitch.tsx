import React, { useEffect, useRef, useState } from 'react';
import { attachGlassSwitch } from './effect';
import './effect.css';

export interface GlassSwitchProps {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
}

export function GlassSwitch({ checked, onChange, label = 'Refraction Lock' }: GlassSwitchProps) {
  const [internal, setInternal] = useState(checked ?? true);
  const value = checked ?? internal;
  const switchRef = useRef<HTMLButtonElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassSwitch> | null>(null);

  useEffect(() => {
    const el = switchRef.current;
    if (!el) return;
    const ctrl = attachGlassSwitch(el);
    ctrlRef.current = ctrl;
    const handle = (e: Event) => {
      const next = (e as CustomEvent<{ checked: boolean }>).detail.checked;
      if (checked === undefined) setInternal(next);
      onChange?.(next);
    };
    el.addEventListener('lg:switch-change', handle);
    return () => {
      el.removeEventListener('lg:switch-change', handle);
      ctrl.destroy();
    };
  }, [checked, onChange]);

  useEffect(() => {
    if (checked !== undefined) ctrlRef.current?.setChecked(checked);
  }, [checked]);

  return (
    <div className="inline-flex items-center gap-3 p-5">
      <button
        ref={switchRef}
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        data-lg-switch
        className="relative w-[62px] h-9 p-[3px] rounded-full bg-slate-900/15 dark:bg-white/15 aria-checked:bg-emerald-500 dark:aria-checked:bg-emerald-500 inline-flex items-center cursor-pointer select-none transition-colors duration-200"
      >
        <span
          data-lg-switch-knob
          aria-hidden="true"
          className="w-[34px] h-[30px] rounded-full bg-white border border-white/85 shadow-sm pointer-events-none"
        />
      </button>
      <span className="min-w-[28px] text-[13px] font-medium text-slate-900/70 dark:text-zinc-300">
        {value ? 'On' : 'Off'}
      </span>
    </div>
  );
}
