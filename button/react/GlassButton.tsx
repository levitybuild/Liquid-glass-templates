import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { attachGlassLayer, type GlassMaterial } from './effect';
import './effect.css';

export type GlassButtonSize = 'sm' | 'md' | 'lg' | 'xl';

export interface GlassButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children?: ReactNode;
  material?: GlassMaterial;
  size?: GlassButtonSize;
  icon?: ReactNode;
  iconPosition?: 'start' | 'end';
  tint?: number;
  pull?: boolean;
  tempo?: 'default' | 'quick';
}

const SIZES: Record<GlassButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5',
  md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4',
  lg: 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]',
  xl: 'h-16 gap-2.5 px-8 text-lg [&_svg]:size-5',
};

const FALLBACK: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
};

export function GlassSwap({ children }: { children?: ReactNode }) {
  const text = typeof children === 'string' || typeof children === 'number' ? String(children) : null;
  const seen = useRef(false);
  const swapCount = useRef(0);
  const prev = useRef(text ?? children);

  if (text !== null ? prev.current !== text : prev.current !== children) {
    seen.current = true;
    swapCount.current += 1;
    prev.current = text ?? children;
  }

  if (!seen.current) {
    return <span className="relative z-10 inline-flex items-center">{children}</span>;
  }

  if (text !== null) {
    return (
      <span key={swapCount.current} className="relative z-10 inline-flex items-center">
        {Array.from(text, (ch, i) => (
          <span
            key={i}
            data-glass-letter=""
            style={{ '--glass-c': i } as CSSProperties}
          >
            {ch}
          </span>
        ))}
      </span>
    );
  }

  return (
    <span key={swapCount.current} data-glass-in="" className="relative z-10 inline-flex items-center">
      {children}
    </span>
  );
}

export function GlassButton({
  children,
  material = 'clear',
  size = 'md',
  icon,
  iconPosition = 'end',
  tint,
  pull = true,
  tempo,
  className = '',
  type = 'button',
  ...rest
}: GlassButtonProps) {
  const hostRef = useRef<HTMLButtonElement>(null);
  const layerRef = useRef<ReturnType<typeof attachGlassLayer> | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const handle = attachGlassLayer(host, { material, tint, pull });
    layerRef.current = handle;
    return () => {
      handle.destroy();
      layerRef.current = null;
    };
  }, [material, pull]);

  useEffect(() => {
    layerRef.current?.update({ tint });
  }, [tint]);

  const corners = /(^|\s)!?rounded-/.test(className) ? '' : 'rounded-full';
  const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:shrink-0 ${SIZES[size]} ${FALLBACK[material]} ${className}`;

  return (
    <button
      ref={hostRef}
      data-glass-host=""
      data-glass-tempo={tempo}
      type={type}
      className={classes}
      {...rest}
    >
      {icon && iconPosition === 'start' && <GlassSwap>{icon}</GlassSwap>}
      {children !== undefined && children !== null && <GlassSwap>{children}</GlassSwap>}
      {icon && iconPosition === 'end' && <GlassSwap>{icon}</GlassSwap>}
    </button>
  );
}

export function GlassButtonGroup() {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="flex flex-col items-center gap-7 p-5">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <GlassButton
          size="xl"
          material="clear"
          tint={0}
          onClick={() => setPlaying((p) => !p)}
          icon={
            playing ? (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6.5" y="5.5" width="4" height="13" rx="1" />
                <rect x="13.5" y="5.5" width="4" height="13" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5-11-6.5Z" />
              </svg>
            )
          }
          iconPosition="start"
        >
          {playing ? 'Playing' : 'Play'}
        </GlassButton>

        <GlassButton
          size="lg"
          material="clear"
          tint={0.2}
          aria-label="Add"
          className="w-12 !px-0"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </GlassButton>

        <GlassButton size="lg" material="clear" tint={0.2}>
          Hold and drag
        </GlassButton>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <GlassButton material="tinted" size="lg" className="bg-[#0a6cff] text-white">
          Continue
        </GlassButton>
        <GlassButton
          material="tinted"
          size="lg"
          className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
        >
          Publish
        </GlassButton>
        <GlassButton material="tinted" size="lg" className="bg-rose-600 text-white">
          Delete
        </GlassButton>
      </div>
    </div>
  );
}

export default GlassButton;
