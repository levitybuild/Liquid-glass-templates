import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { attachGlassLens } from './effect';
import './effect.css';

export interface GlassTabOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
}

export interface GlassTabsProps<T extends string> {
  options: readonly GlassTabOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  orientation?: 'horizontal' | 'vertical';
  size?: 'sm' | 'md' | 'lg';
  highlightClassName?: string;
  className?: string;
  'aria-label'?: string;
}

const SIZES = {
  sm: 'h-7 px-3 text-xs gap-1.5',
  md: 'h-8 px-3.5 text-[13px] gap-1.5',
  lg: 'h-10 px-4 text-sm gap-2',
};

export function GlassTabsControl<T extends string>({
  options,
  value,
  onValueChange,
  orientation = 'horizontal',
  size = 'lg',
  highlightClassName = 'bg-white dark:bg-neutral-700',
  className = '',
  'aria-label': ariaLabel = 'Tabs',
}: GlassTabsProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<ReturnType<typeof attachGlassLens> | null>(null);
  const onChangeRef = useRef(onValueChange);
  onChangeRef.current = onValueChange;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const handle = attachGlassLens(root, {
      orientation,
      onSelect: (el: HTMLElement) => {
        const val = el.getAttribute('data-value') as T | null;
        if (val) onChangeRef.current(val);
      },
    });
    lensRef.current = handle;
    return () => {
      handle.destroy();
      lensRef.current = null;
    };
  }, [orientation]);

  useLayoutEffect(() => {
    lensRef.current?.sync(true);
  }, [value]);

  const vertical = orientation === 'vertical';

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-orientation={orientation}
      data-glass-host=""
      className={`relative isolate inline-flex ${vertical ? 'flex-col items-stretch' : 'items-center'} gap-1 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.08] ${className}`}
    >
      {options.map((opt, idx) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            data-value={opt.value}
            onClick={() => onValueChange(opt.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                const next = options[(idx + 1) % options.length];
                onValueChange(next.value);
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                const prev = options[(idx - 1 + options.length) % options.length];
                onValueChange(prev.value);
              }
            }}
            className={`relative inline-flex cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors duration-200 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] [[data-glass-moving]_&]:transition-none ${SIZES[size]} ${
              selected
                ? 'text-neutral-900 dark:text-white [[data-glass-traveling]_&]:text-neutral-500 dark:[[data-glass-traveling]_&]:text-neutral-400'
                : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            {selected && (
              <span
                aria-hidden="true"
                data-glass-highlight=""
                className={`absolute inset-0 rounded-full [[data-glass-moving]_&]:opacity-0 ${highlightClassName}`}
              />
            )}
            {opt.icon && <span className="relative z-20 flex">{opt.icon}</span>}
            <span className="relative z-20">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const DISTANCE = {
  day: 8.4,
  week: 52.1,
  month: 214,
  year: 2480,
} as const;

export function GlassTabs() {
  const [range, setRange] = useState<keyof typeof DISTANCE>('week');
  const [shown, setShown] = useState<number>(DISTANCE.week);

  useEffect(() => {
    const target = DISTANCE[range];
    const start = shown;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 360);
      const ease = 1 - Math.pow(1 - p, 3);
      setShown(start + (target - start) * ease);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [range]);

  const target = DISTANCE[range];
  const formatted = target % 1 !== 0 ? shown.toFixed(1) : Math.round(shown).toLocaleString('en-US');

  return (
    <div className="flex flex-col items-center gap-8 p-5">
      <div className="text-center">
        <p className="text-6xl font-semibold tracking-tight text-neutral-900 tabular-nums dark:text-white">
          {formatted}
          <span className="ml-1.5 text-2xl font-medium text-neutral-500">km</span>
        </p>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">Distance this {range}</p>
      </div>

      <GlassTabsControl
        aria-label="Range"
        value={range}
        onValueChange={setRange}
        options={[
          { value: 'day', label: 'Day' },
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
          { value: 'year', label: 'Year' },
        ]}
      />
    </div>
  );
}

export default GlassTabs;
