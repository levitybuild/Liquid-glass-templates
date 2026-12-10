import { useEffect, useRef, useState } from 'react';
import { attachGlassSlider } from './effect';
import './effect.css';

export interface GlassSliderProps {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: string;
  onChange?: (value: number) => void;
}

export function GlassSliderControl({
  value,
  defaultValue = 40,
  min = 0,
  max = 100,
  step = 1,
  label = 'Brightness',
  size = 'md',
  color,
  onChange,
}: GlassSliderProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value !== undefined ? value : inner;
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassSlider> | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!track || !canvas) return;
    const ctrl = attachGlassSlider(track, canvas, {
      value: current,
      min,
      max,
      step,
      size,
      color,
      onChange: (next: number) => {
        if (value === undefined) setInner(next);
        onChangeRef.current?.(next);
      },
    });
    ctrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      ctrlRef.current = null;
    };
  }, [min, max, step, size, color]);

  useEffect(() => {
    ctrlRef.current?.setValue(current);
  }, [current]);

  return (
    <div className="flex w-[340px] max-w-full flex-col gap-2 p-5">
      <div className="flex items-center justify-between px-1 text-[13px] font-medium">
        <span className="text-neutral-900 dark:text-white">{label}</span>
        <span className="text-neutral-500 tabular-nums">{Math.round(current)}</span>
      </div>
      <div className="flex items-center gap-4 text-neutral-500">
        <svg className="relative z-10 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          className="relative flex-1 cursor-grab touch-pan-y rounded-full select-none outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3291FF] active:cursor-grabbing"
        >
          <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute max-w-none" />
        </div>
        <svg className="relative z-10 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      </div>
    </div>
  );
}

export function GlassSlider() {
  return <GlassSliderControl />;
}

export default GlassSlider;
