import { useEffect, useRef } from 'react';
import { attachOrbitalGlassFlat } from './effect';
import './effect.css';

export interface OrbitalFlatDestination {
  id: string;
  label: string;
}

export const ORBITAL_FLAT_DESTINATIONS: OrbitalFlatDestination[] = [
  { id: 'home', label: 'Home' },
  { id: 'explore', label: 'Explore' },
  { id: 'search', label: 'Search' },
  { id: 'library', label: 'Library' },
  { id: 'saved', label: 'Saved' },
  { id: 'inbox', label: 'Inbox' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'studio', label: 'Studio' },
  { id: 'cloud', label: 'Cloud' },
  { id: 'settings', label: 'Settings' },
];

function FlatNavIcon({ id }: { id: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (id) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
        </svg>
      );
    case 'explore':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
      );
    case 'library':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'saved':
      return (
        <svg {...common}>
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
        </svg>
      );
    case 'inbox':
      return (
        <svg {...common}>
          <path d="M22 12h-5l-2 3h-6l-2-3H2" />
          <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </svg>
      );
    case 'analytics':
      return (
        <svg {...common}>
          <path d="M3 20h18" />
          <rect x="5" y="12" width="3" height="6" rx="1" />
          <rect x="10.5" y="7" width="3" height="11" rx="1" />
          <rect x="16" y="4" width="3" height="14" rx="1" />
        </svg>
      );
    case 'studio':
      return (
        <svg {...common}>
          <path d="M12 3v3" />
          <path d="M12 18v3" />
          <path d="m4.93 4.93 2.12 2.12" />
          <path d="m16.95 16.95 2.12 2.12" />
          <path d="M3 12h3" />
          <path d="M18 12h3" />
          <path d="m4.93 19.07 2.12-2.12" />
          <path d="m16.95 7.05 2.12-2.12" />
          <circle cx="12" cy="12" r="4" />
        </svg>
      );
    case 'cloud':
      return (
        <svg {...common}>
          <path d="M17.5 19H9a5 5 0 1 1 1.3-9.82A6 6 0 0 1 21 12.5a3.5 3.5 0 0 1-3.5 6.5Z" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="18" x2="20" y2="18" />
          <circle cx="9" cy="6" r="2" />
          <circle cx="15" cy="12" r="2" />
          <circle cx="10" cy="18" r="2" />
        </svg>
      );
  }
}

export interface OrbitalGlassFlatProps {
  items?: OrbitalFlatDestination[];
  fullViewport?: boolean;
  onSelect?: (item: OrbitalFlatDestination) => void;
}

export function OrbitalGlassFlat({
  items = ORBITAL_FLAT_DESTINATIONS,
  fullViewport = true,
  onSelect,
}: OrbitalGlassFlatProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const notchRef = useRef<HTMLDivElement>(null);
  const notchContentRef = useRef<HTMLDivElement>(null);
  const notchCountRef = useRef<HTMLSpanElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const arcSvgRef = useRef<SVGSVGElement>(null);
  const arcPathRef = useRef<SVGPathElement>(null);
  const gestureLayerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const notchEl = notchRef.current;
    if (!notchEl) return;

    const itemEls = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    const controller = attachOrbitalGlassFlat({
      container: fullViewport ? null : stageRef.current,
      notchEl,
      notchContentEl: notchContentRef.current,
      notchCountEl: notchCountRef.current,
      backdropEl: backdropRef.current,
      arcSvgEl: arcSvgRef.current,
      arcPathEl: arcPathRef.current,
      gestureLayerEl: gestureLayerRef.current,
      itemEls,
      onClickIcon: (idx: number) => {
        const dest = items[idx];
        if (dest) onSelect?.(dest);
      },
    });

    return () => {
      controller.destroy();
    };
  }, [items.length, fullViewport]);

  return (
    <div
      ref={stageRef}
      data-orbital-flat-root=""
      data-orbital-scoped={fullViewport ? undefined : ''}
      className={fullViewport ? 'select-none' : 'relative h-[580px] w-full overflow-hidden select-none'}
    >
      {/* Subtle Backdrop on Open */}
      <div
        ref={backdropRef}
        data-glass-skip=""
        className={`ogf-backdrop ${fullViewport ? 'fixed' : 'absolute'} inset-0 z-20 bg-slate-900/10 backdrop-blur-[2px] opacity-0 pointer-events-none transition-opacity duration-300`}
      />

      {/* Arc Visual Guide SVG */}
      <svg
        ref={arcSvgRef}
        aria-hidden="true"
        className={`ogf-arc-svg ${fullViewport ? 'fixed' : 'absolute'} inset-0 z-10 h-full w-full pointer-events-none opacity-0 transition-opacity duration-300`}
      >
        <path
          ref={arcPathRef}
          fill="none"
          stroke="rgba(37, 99, 235, 0.22)"
          strokeWidth={1.5}
          strokeDasharray="5 5"
        />
      </svg>

      {/* Carousel Interactive Layer */}
      <div
        ref={gestureLayerRef}
        className={`ogf-gesture-layer ${fullViewport ? 'fixed' : 'absolute'} inset-0 z-30 overflow-hidden pointer-events-none`}
      >
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            data-glass-host=""
            aria-label={item.label}
            className="ogf-nav-item"
          >
            <span className="relative z-10 flex flex-col items-center justify-center gap-1 pointer-events-none [&>svg]:size-5.5 [&>svg]:transition-transform [&>svg]:duration-200">
              <FlatNavIcon id={item.id} />
              <span className="max-w-[64px] truncate text-[9.5px] font-semibold tracking-tight opacity-85">
                {item.label}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Flat Liquid Glass Activation Notch */}
      <div
        ref={notchRef}
        className="ogf-notch dock-right"
        data-glass-host=""
        role="button"
        tabIndex={0}
        aria-label="Toggle Flat Orbital Navigation"
        aria-expanded="false"
      >
        <div
          ref={notchContentRef}
          className="relative z-10 flex flex-col items-center justify-center gap-1.5 pointer-events-none"
        >
          <div className="ogf-notch-grip" />
          <span ref={notchCountRef} className="text-[11px] font-bold tracking-tight">
            {items.length}
          </span>
        </div>
      </div>
    </div>
  );
}
