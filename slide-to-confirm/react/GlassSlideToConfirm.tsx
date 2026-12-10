import { useEffect, useRef, useState } from 'react';
import { attachGlassSlideToConfirm, type GlassSlideState } from './effect';
import './effect.css';

export interface GlassSlideToConfirmProps {
  children?: string;
  pendingLabel?: string;
  successLabel?: string;
  onConfirm?: () => Promise<unknown> | unknown;
  threshold?: number;
  resetAfter?: number;
  shimmer?: boolean;
  hint?: boolean;
  fill?: boolean;
  mirror?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fillClassName?: string;
  className?: string;
}

const SIZES = {
  sm: { host: 'h-10 text-[13px] [&_svg]:size-4', thumb: 'size-8', fill: 'h-12 w-8', label: 'left-10', copy: 'left-9 h-10' },
  md: { host: 'h-12 text-sm [&_svg]:size-[18px]', thumb: 'size-10', fill: 'h-14 w-10', label: 'left-12', copy: 'left-11 h-12' },
  lg: { host: 'h-14 text-[15px] [&_svg]:size-5', thumb: 'size-12', fill: 'h-16 w-12', label: 'left-14', copy: 'left-[52px] h-14' },
  xl: { host: 'h-24 text-[20px] [&_svg]:size-8', thumb: 'size-[88px]', fill: 'h-[104px] w-[88px]', label: 'left-24', copy: 'left-[92px] h-24' },
};

const defaultWait = () => new Promise<void>((resolve) => setTimeout(resolve, 750));

export function GlassSlideToConfirmControl({
  children = 'Slide to confirm',
  pendingLabel = 'Confirming',
  successLabel = 'Confirmed',
  onConfirm = defaultWait,
  threshold = 0.9,
  resetAfter = 2400,
  shimmer = true,
  hint = true,
  fill = true,
  mirror = false,
  size = 'lg',
  fillClassName = 'bg-[#3291FF] text-white',
  className = '',
}: GlassSlideToConfirmProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassSlideToConfirm> | null>(null);
  const [state, setState] = useState<GlassSlideState>('idle');
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctrl = attachGlassSlideToConfirm(root, {
      threshold,
      resetAfter,
      shimmer,
      hint,
      fill,
      mirror,
      pendingLabel,
      successLabel,
      onStateChange: setState,
      onConfirm: () => onConfirmRef.current(),
    });
    ctrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      ctrlRef.current = null;
    };
  }, [threshold, resetAfter, shimmer, hint, fill, mirror, pendingLabel, successLabel]);

  const s = SIZES[size];

  return (
    <div className="flex flex-col items-center gap-5 p-5">
      <div className="w-[320px] max-w-full">
        <div
          ref={rootRef}
          role="slider"
          tabIndex={0}
          aria-label={children}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          data-glass-host=""
          data-state={state}
          className={`relative isolate block w-full cursor-grab touch-pan-y [-webkit-tap-highlight-color:transparent] rounded-full font-medium whitespace-nowrap text-neutral-600 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 aria-disabled:cursor-default dark:text-neutral-300 ${s.host} ${className}`}
        >
          <canvas aria-hidden="true" className="pointer-events-none absolute z-30 h-0 w-0 max-w-none" />
          <span aria-hidden="true" data-glass-slide="track" className="absolute inset-y-0 right-0 left-0">
            <span
              data-glass-slide="bed"
              style={{ clipPath: 'inset(8px 0 round 999px)' }}
              className="absolute inset-x-0 -inset-y-2 rounded-full bg-black/[0.06] dark:bg-white/[0.1]"
            />
            <span data-glass-slide="done" className={`absolute inset-0 rounded-full opacity-0 ${fillClassName}`} />
            <span data-glass-slide="status" className="absolute top-0 right-full flex h-full items-center pr-3 text-neutral-900 opacity-0 dark:text-white">
              <span data-glass-slide="status-text" />
            </span>
          </span>

          <span aria-hidden="true" data-glass-slide="label" className={`absolute inset-y-0 right-0 flex items-center justify-center overflow-hidden px-2 ${s.label}`}>
            {shimmer ? (
              <span className="relative">
                <span className="motion-safe:text-neutral-400 dark:motion-safe:text-neutral-500">{children}</span>
                <span data-glass-slide="band" className="absolute inset-0 [transform:translateX(-75%)] text-black motion-reduce:hidden dark:text-white">
                  <span className="absolute inset-0 [transform:translateX(75%)]">{children}</span>
                </span>
              </span>
            ) : (
              children
            )}
          </span>

          <span
            aria-hidden="true"
            data-glass-slide="fill"
            style={{ clipPath: 'inset(8px 0 round 999px)' }}
            className={`absolute -top-1 left-1 overflow-hidden rounded-full ${s.fill} ${fillClassName}`}
          >
            <span data-glass-slide="copy" className={`absolute top-1 flex items-center justify-center overflow-hidden px-2 ${s.copy}`}>
              {children}
            </span>
          </span>

          <span
            aria-hidden="true"
            data-glass-slide="thumb"
            className={`absolute top-1 left-1 z-40 flex items-center justify-center text-neutral-900 transition-colors duration-150 ${fill ? '[[data-glass-traveling]_&]:text-[color:var(--glass-slide-ink)]' : 'dark:[[data-glass-traveling]_&]:text-white'} [&_svg]:shrink-0 ${s.thumb}`}
          >
            <span
              data-glass-slide="disc"
              className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.14),0_3px_8px_rgb(0_0_0/0.12)] [[data-glass-moving]_&]:opacity-0"
            />
            <span data-glass-slide="mark" className="relative flex">
              <span data-glass-slide="glyph" className="flex">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round">
                  <path data-glass-slide="ink" d="M9.5 5.5L16 12L9.5 18.5" />
                </svg>
              </span>
            </span>
            <span data-glass-slide="spinner" className="absolute inset-0 flex items-center justify-center opacity-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" data-glass-spin="">
                <path d="M21 12a9 9 0 1 1-6.22-8.56" />
              </svg>
            </span>
            <span data-glass-slide="check" className="absolute inset-0 flex items-center justify-center text-[color:var(--glass-slide-ink)] opacity-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.5 12.75L10.5 18.75L19.5 5.25" />
              </svg>
            </span>
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => ctrlRef.current?.unlock()}
        className="flex cursor-pointer items-center gap-1.5 text-sm text-neutral-600 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
      >
        <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span>Reset slider</span>
      </button>
    </div>
  );
}

export function GlassSlideToConfirm() {
  return <GlassSlideToConfirmControl />;
}

export default GlassSlideToConfirm;
