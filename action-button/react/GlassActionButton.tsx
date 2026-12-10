import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { attachGlassLayer, type GlassDroplet, type GlassMaterial } from './effect';
import './effect.css';

export type GlassActionState = 'idle' | 'pending' | 'success';

export interface GlassActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'> {
  children?: ReactNode;
  onAction?: () => Promise<unknown> | unknown;
  onActionError?: (error: unknown) => void;
  pendingLabel?: ReactNode;
  successLabel?: ReactNode;
  resetKey?: unknown;
  material?: GlassMaterial;
  size?: 'sm' | 'md' | 'lg';
  tint?: number;
}

const SIZES = {
  sm: { host: 'h-8 pl-4 text-[13px]', drop: 'size-8 [&_svg]:size-3.5', apart: 52, merged: 30, cap: 32 },
  md: { host: 'h-10 pl-5 text-sm', drop: 'size-10 [&_svg]:size-4', apart: 65, merged: 36, cap: 40 },
  lg: { host: 'h-12 pl-6 text-[15px]', drop: 'size-12 [&_svg]:size-[18px]', apart: 78, merged: 42, cap: 48 },
};

const MERGED_SHIFT = 3;
const LETTER_DURATION = 0.25;
const LETTER_GAP = 0.01;
const CHECK_DURATION = 0.54;
const SUCCESS_WAIT = 0.6;
const EASE = 'duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]';

const FALLBACK: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
};

const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const SpinnerIcon = () => (
  <svg data-glass-spin="" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth={2} className="opacity-25" />
    <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path data-glass-draw="" d="M5 12.5 9.5 17 19 7" />
  </svg>
);

const defaultWait = () => new Promise<void>((resolve) => setTimeout(resolve, 1400));

export function GlassActionButton({
  children = 'Deploy to production',
  onAction = defaultWait,
  onActionError,
  pendingLabel = 'Deploying',
  successLabel = 'Deployed',
  resetKey,
  material = 'tinted',
  size = 'lg',
  tint,
  className = 'bg-[#0a6cff] text-white',
  disabled,
  type = 'button',
  ...rest
}: GlassActionButtonProps) {
  const [state, setState] = useState<GlassActionState>('idle');
  const [touched, setTouched] = useState(false);
  const [labelWidth, setLabelWidth] = useState<number | undefined>(undefined);

  const hostRef = useRef<HTMLButtonElement>(null);
  const sizerRef = useRef<HTMLSpanElement>(null);
  const layerRef = useRef<ReturnType<typeof attachGlassLayer> | null>(null);
  const runIdRef = useRef(0);
  const prevResetRef = useRef(resetKey);

  const label = state === 'pending' ? pendingLabel : state === 'success' ? successLabel : children;
  const droplet: GlassDroplet = state === 'idle' ? 'apart' : 'merged';
  const spelled = typeof label === 'string';
  const entrance = !touched ? 0 : spelled ? LETTER_DURATION + LETTER_GAP * Math.max(0, Array.from(label).length - 1) : 0.25;
  const swollenMs = (Math.max(entrance, touched ? CHECK_DURATION : 0) + SUCCESS_WAIT) * 1000;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const handle = attachGlassLayer(host, { material, tint, droplet: 'apart' });
    layerRef.current = handle;
    return () => {
      handle.destroy();
      layerRef.current = null;
    };
  }, [material, tint]);

  useEffect(() => {
    layerRef.current?.update({ droplet });
  }, [droplet]);

  useLayoutEffect(() => {
    if (sizerRef.current) {
      setLabelWidth(sizerRef.current.getBoundingClientRect().width);
    }
  }, [label]);

  useEffect(() => {
    if (prevResetRef.current === resetKey) return;
    prevResetRef.current = resetKey;
    runIdRef.current += 1;
    setState('idle');
  }, [resetKey]);

  const handleClick = async () => {
    if (state !== 'idle' || disabled) return;
    const id = ++runIdRef.current;
    setTouched(true);
    setState('pending');
    try {
      await onAction();
      if (runIdRef.current !== id) return;
      setState('success');
      layerRef.current?.pulse(swollenMs);
    } catch (err) {
      if (runIdRef.current !== id) return;
      setState('idle');
      onActionError?.(err);
    }
  };

  const s = SIZES[size];
  const swapAttr = touched ? { 'data-glass-in': '' } : {};

  return (
    <button
      ref={hostRef}
      type={type}
      data-glass-host=""
      data-glass-tempo="quick"
      data-state={state}
      aria-busy={state === 'pending'}
      aria-disabled={state !== 'idle' || undefined}
      disabled={disabled}
      onClick={handleClick}
      style={{ paddingRight: s.merged }}
      className={`inline-flex shrink-0 cursor-pointer items-center rounded-full font-semibold whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-default ${s.host} ${FALLBACK[material]} ${className}`}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={`lg-action-label-wrap lg-action-bend relative -m-4 box-content inline-flex overflow-hidden p-4 transition-[width] ${EASE}`}
        style={{ width: labelWidth }}
      >
        <span ref={sizerRef} className="pointer-events-none invisible absolute">
          {label}
        </span>
        {spelled ? (
          <span key={state}>
            {Array.from(label, (char, i) => (
              <span
                key={i}
                {...(touched ? { 'data-glass-letter': '' } : {})}
                style={{ '--glass-c': i } as CSSProperties}
              >
                {char}
              </span>
            ))}
          </span>
        ) : (
          <span key={state} {...swapAttr}>
            {label}
          </span>
        )}
      </span>

      <span
        aria-hidden="true"
        className={`shrink-0 transition-[width] ${EASE}`}
        style={{ width: state === 'idle' ? s.apart - s.merged : 0 }}
      />

      {state === 'idle' && (
        <span
          aria-hidden="true"
          data-glass-fallback=""
          className="pointer-events-none absolute inset-y-2 w-px bg-current opacity-20"
          style={{ right: s.cap }}
        />
      )}

      <span
        aria-hidden="true"
        data-glass-drop=""
        className={`lg-action-bend pointer-events-none absolute top-0 right-0 flex items-center justify-center transition-[translate] [&_svg]:shrink-0 ${EASE} ${s.drop}`}
        style={{ translate: state === 'idle' ? undefined : `${-MERGED_SHIFT}px` }}
      >
        <span key={state} className="flex" {...swapAttr}>
          {state === 'pending' ? <SpinnerIcon /> : state === 'success' ? <CheckIcon /> : <ArrowIcon />}
        </span>
      </span>
    </button>
  );
}

export function GlassActionButtonDemo() {
  const [run, setRun] = useState(0);

  return (
    <div className="flex flex-col items-center gap-6 p-5">
      <GlassActionButton resetKey={run} />
      <button
        type="button"
        onClick={() => setRun((n) => n + 1)}
        className="flex cursor-pointer items-center gap-1.5 text-sm text-neutral-600 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
      >
        <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span>Start over</span>
      </button>
    </div>
  );
}

export default GlassActionButtonDemo;
