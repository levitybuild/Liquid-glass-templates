import React, { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { gatherPage, PALETTE_SETS, sweepFrom, sweepPage, type SweepOrigin } from './effect';
import './effect.css';

const ORIGINS: { id: SweepOrigin; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'center', label: 'Center' },
];

const PALETTES = ['kit', 'green', 'ocean', 'sunset', 'candy', 'mono'] as const;

export function SweepDemo() {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [origin, setOrigin] = useState<SweepOrigin>('top');
  const [palette, setPalette] = useState<(typeof PALETTES)[number]>('ocean');
  const [turned, setTurned] = useState(false);

  const play = () => {
    const el = triggerRef.current;
    if (!el) return;
    const work = new Promise((r) => setTimeout(r, 300));
    const change = () => flushSync(() => setTurned((v) => !v));
    if (!sweepPage({ ...sweepFrom(el, origin), colors: PALETTE_SETS[palette], work, change })) {
      work.then(change);
    }
  };

  return (
    <div
      className="flex flex-col items-center gap-4 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl shadow-sm select-none"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button, input, a, [role="slider"]')) return;
        gatherPage({ x: e.clientX, y: e.clientY });
      }}
    >
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div
          className="inline-flex p-1 rounded-full bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80"
          role="tablist"
          aria-label="Wave origin"
        >
          {ORIGINS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={origin === o.id}
              onClick={() => setOrigin(o.id)}
              className="px-3 py-1 text-xs font-medium rounded-full transition-colors aria-selected:bg-white dark:aria-selected:bg-zinc-700 aria-selected:text-zinc-900 dark:aria-selected:text-white aria-selected:shadow-xs text-zinc-500 dark:text-zinc-400"
            >
              {o.label}
            </button>
          ))}
        </div>

        <div
          className="inline-flex p-1 rounded-full bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80"
          role="group"
          aria-label="Wave palette"
        >
          {PALETTES.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={palette === p}
              onClick={() => setPalette(p)}
              className="px-2.5 py-1 text-xs font-medium rounded-full capitalize transition-colors aria-pressed:bg-white dark:aria-pressed:bg-zinc-700 aria-pressed:text-zinc-900 dark:aria-pressed:text-white text-zinc-500 dark:text-zinc-400"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          ref={triggerRef}
          type="button"
          onClick={play}
          className="px-5 py-2.5 rounded-full text-sm font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 active:scale-[0.98] transition-all shadow-sm cursor-pointer"
        >
          {turned ? 'Play it back' : 'Play Sweep'}
        </button>
        <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
          {turned ? 'Page two' : 'Page one'}
        </span>
      </div>

      <p className="text-xs text-zinc-400 dark:text-zinc-500">
        Click anywhere around this stage for radial pull &amp; ripple push
      </p>
    </div>
  );
}
