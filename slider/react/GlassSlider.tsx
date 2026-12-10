import React, { useEffect, useRef, useState } from 'react';
import { attachGlassSlider } from './effect';
import './effect.css';

export interface GlassSliderProps {
  min?: number;
  max?: number;
  value?: number;
  label?: string;
  onChange?: (value: number) => void;
}

export function GlassSlider({
  min = 0,
  max = 100,
  value,
  label = 'Refraction Strength',
  onChange,
}: GlassSliderProps) {
  const [internal, setInternal] = useState(value ?? 64);
  const current = value ?? internal;
  const sliderRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassSlider> | null>(null);

  useEffect(() => {
    const el = sliderRef.current;
    if (!el) return;
    const ctrl = attachGlassSlider(el, { min, max, value: current });
    ctrlRef.current = ctrl;
    const handle = (e: Event) => {
      const next = (e as CustomEvent<{ value: number }>).detail.value;
      if (value === undefined) setInternal(next);
      onChange?.(next);
    };
    el.addEventListener('lg:slider-change', handle);
    return () => {
      el.removeEventListener('lg:slider-change', handle);
      ctrl.destroy();
    };
  }, [min, max, onChange, value]);

  useEffect(() => {
    if (value !== undefined) ctrlRef.current?.setValue(value);
  }, [value]);

  return (
    <div className="w-[280px] p-5 flex flex-col gap-2.5 select-none">
      <div className="flex justify-between text-[13px] font-medium text-slate-900/75 dark:text-zinc-300">
        <span>{label}</span>
        <span className="tabular-nums font-mono">{current}%</span>
      </div>
      <div
        ref={sliderRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={current}
        data-lg-slider
        className="relative h-8 flex items-center cursor-pointer outline-none"
      >
        <div data-lg-slider-track className="relative w-full h-1.5 rounded-full bg-slate-900/10 dark:bg-white/15">
          <div data-lg-slider-fill className="h-full rounded-full bg-sky-600 dark:bg-sky-400" />
          <div
            data-lg-slider-thumb
            className="absolute top-1/2 left-0 w-[30px] h-5 rounded-full bg-white border border-black/10 shadow-md pointer-events-none"
          />
        </div>
      </div>
    </div>
  );
}
