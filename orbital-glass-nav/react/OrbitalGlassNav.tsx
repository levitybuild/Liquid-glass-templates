import { useEffect, useRef, useState } from 'react';
import { attachOrbitalGlassNav, swapGlassLabel } from './effect';
import './effect.css';

export interface OrbitalNavDestination {
  id: string;
  label: string;
  route: string;
  summary: string;
}

export const ORBITAL_NAV_DESTINATIONS: OrbitalNavDestination[] = [
  { id: 'home', label: 'Home', route: '/home', summary: 'Workspace overview & pinned modules' },
  { id: 'explore', label: 'Explore', route: '/explore', summary: 'Curated spatial optics & live demos' },
  { id: 'search', label: 'Search', route: '/search', summary: 'Instant component & token lookup' },
  { id: 'library', label: 'Library', route: '/library', summary: 'Portable HTML, Tailwind & React nodes' },
  { id: 'saved', label: 'Saved', route: '/saved', summary: 'Starred glass presets & shader tuning' },
  { id: 'inbox', label: 'Inbox', route: '/inbox', summary: 'Activity feed & release updates' },
  { id: 'analytics', label: 'Analytics', route: '/analytics', summary: 'Frame pacing & spring telemetry' },
  { id: 'studio', label: 'Studio', route: '/studio', summary: 'Visual bevel, frost & dispersion lab' },
  { id: 'cloud', label: 'Cloud', route: '/cloud', summary: 'Synced token bundles & git history' },
  { id: 'settings', label: 'Settings', route: '/settings', summary: 'Haptics, reduced motion & theme contrast' },
];

function NavSvgIcon({ id }: { id: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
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

export interface OrbitalGlassNavProps {
  items?: OrbitalNavDestination[];
  fullViewport?: boolean;
  onNavigate?: (item: OrbitalNavDestination) => void;
}

export function OrbitalGlassNav({
  items = ORBITAL_NAV_DESTINATIONS,
  fullViewport = true,
  onNavigate,
}: OrbitalGlassNavProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const notchRef = useRef<HTMLDivElement>(null);
  const notchContentRef = useRef<HTMLDivElement>(null);
  const notchCountRef = useRef<HTMLSpanElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const hudTitleRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const arcSvgRef = useRef<SVGSVGElement>(null);
  const arcPathRef = useRef<SVGPathElement>(null);
  const gestureLayerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const navRef = useRef<{ toggle: (force?: boolean) => void; destroy: () => void } | null>(null);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  const activeItem = items[selectedIdx] ?? items[0];

  useEffect(() => {
    const notchEl = notchRef.current;
    if (!notchEl) return;

    const itemEls = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    const controller = attachOrbitalGlassNav({
      container: fullViewport ? null : stageRef.current,
      notchEl,
      notchContentEl: notchContentRef.current,
      notchCountEl: notchCountRef.current,
      hudEl: hudRef.current,
      backdropEl: backdropRef.current,
      arcSvgEl: arcSvgRef.current,
      arcPathEl: arcPathRef.current,
      gestureLayerEl: gestureLayerRef.current,
      itemEls,
      onSelectIndex: (idx: number) => {
        setSelectedIdx(idx);
      },
      onSettleIndex: (idx: number) => {
        setSelectedIdx(idx);
        const dest = items[idx];
        if (dest && hudTitleRef.current) {
          swapGlassLabel(hudTitleRef.current, dest.label);
        }
        if (dest) onNavigate?.(dest);
      },
      onActivateCenter: (idx: number) => {
        const dest = items[idx];
        if (dest && hudTitleRef.current) {
          swapGlassLabel(hudTitleRef.current, dest.label);
        }
        if (dest) onNavigate?.(dest);
      },
      onOpenChange: (open: boolean) => {
        setIsOpen(open);
      },
    });
    navRef.current = controller;

    return () => {
      controller.destroy();
      navRef.current = null;
    };
  }, [items.length, fullViewport]);

  return (
    <div
      ref={stageRef}
      data-orbital-glass-root=""
      data-orbital-scoped={fullViewport ? undefined : ''}
      className={fullViewport ? 'select-none' : 'relative h-[580px] w-full overflow-hidden select-none'}
    >
      {/* Subtle Backdrop on Open */}
      <div
        ref={backdropRef}
        data-glass-skip=""
        className={`ogn-backdrop ${fullViewport ? 'fixed' : 'absolute'} inset-0 z-20 bg-slate-900/10 opacity-0 pointer-events-none transition-opacity duration-300`}
      />

      {/* Arc Visual Guide SVG */}
      <svg
        ref={arcSvgRef}
        aria-hidden="true"
        className={`ogn-arc-svg ${fullViewport ? 'fixed' : 'absolute'} inset-0 z-10 h-full w-full pointer-events-none opacity-0 transition-opacity duration-300`}
      >
        <path
          ref={arcPathRef}
          fill="none"
          stroke="rgba(50, 145, 255, 0.28)"
          strokeWidth={1.5}
          strokeDasharray="5 5"
        />
      </svg>

      {/* Active Destination Liquid Glass HUD Card */}
      <div
        ref={hudRef}
        data-glass-host=""
        className={`ogn-hud ${fullViewport ? 'fixed' : 'absolute'} bottom-6 left-6 z-25 max-w-[min(350px,calc(100%-88px))] rounded-[22px] border border-slate-900/10 bg-white/65 px-3.5 py-3 text-slate-900 shadow-lg backdrop-blur-md transition-colors dark:border-white/15 dark:bg-zinc-900/65 dark:text-slate-100`}
      >
        <div className="relative z-10 flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 [&>svg]:size-5"
          >
            <NavSvgIcon id={activeItem.id} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <strong ref={hudTitleRef} className="text-sm font-bold tracking-tight">
                {activeItem.label}
              </strong>
              <span className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                {activeItem.route}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11.5px] opacity-70">{activeItem.summary}</p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navRef.current?.toggle();
            }}
            className="shrink-0 cursor-pointer rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1.5 text-[11px] font-bold text-blue-600 transition hover:bg-blue-500/25 active:scale-95 dark:text-blue-300"
          >
            {isOpen ? 'Close Nav' : 'Open Nav'}
          </button>
        </div>
      </div>

      {/* Carousel Interactive Layer */}
      <div
        ref={gestureLayerRef}
        className={`ogn-gesture-layer ${fullViewport ? 'fixed' : 'absolute'} inset-0 z-30 overflow-hidden pointer-events-none`}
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
            className="ogn-nav-item"
          >
            <span className="relative z-10 flex flex-col items-center justify-center gap-0.5 pointer-events-none [&>svg]:size-5.5 [&>svg]:transition-transform [&>svg]:duration-200">
              <NavSvgIcon id={item.id} />
              <span className="max-w-[60px] truncate text-[9.5px] font-bold tracking-tight opacity-85">
                {item.label}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Liquid Glass Activation Notch */}
      <div
        ref={notchRef}
        className="ogn-notch dock-right"
        data-glass-host=""
        role="button"
        tabIndex={0}
        aria-label="Toggle Orbital Glass Navigation"
        aria-expanded="false"
      >
        <div
          ref={notchContentRef}
          className="relative z-10 flex flex-col items-center justify-center gap-1.5 pointer-events-none"
        >
          <div className="ogn-notch-grip" />
          <span ref={notchCountRef} className="text-[11px] font-bold tracking-tight">
            {items.length}
          </span>
        </div>
      </div>
    </div>
  );
}
