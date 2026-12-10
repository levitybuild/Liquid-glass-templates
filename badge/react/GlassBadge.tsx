import { useEffect, useRef } from "react";
import { attachGlassBadge } from "./effect";
import "./effect.css";

export function GlassBadge({ children = "New", className = "" }: { children?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handle = attachGlassBadge(el);
    return () => handle.destroy();
  }, []);
  return (
    <span ref={ref} data-glass-badge data-glass-host className={`inline-flex h-6 items-center justify-center rounded-full px-3 text-[11px] font-bold text-white shadow-md ${className}`}>
      {children}
    </span>
  );
}

export function GlassBadgeGroup() {
  return (
    <div className="flex justify-center p-6">
      <div className="relative w-[300px] rounded-3xl border border-black/12 bg-white p-6 shadow-sm dark:border-white/14 dark:bg-neutral-900">
        <GlassBadge className="absolute -top-2.5 -right-2.5 bg-orange-600">New</GlassBadge>
        <h3 className="mb-1.5 text-2xl font-bold text-neutral-900 dark:text-white">November</h3>
        <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">Sliders, switches, and tabs now engineered in true WebGL2 liquid glass optics.</p>
      </div>
    </div>
  );
}
export default GlassBadge;