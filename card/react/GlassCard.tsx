import { useEffect, useRef } from "react";
import { attachGlassCard } from "./effect";
import "./effect.css";

export function GlassCard() {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const handle = attachGlassCard(el);
    return () => handle.destroy();
  }, []);

  return (
    <div className="relative w-[380px] max-w-full overflow-hidden rounded-3xl bg-neutral-100 p-7 dark:bg-neutral-900">
      <div className="pointer-events-none absolute inset-0 flex items-center opacity-85">
        <div className="lg-card-marquee">
          <span className="mx-2 rounded-full bg-[#0a6cff] px-4 py-2 text-xs font-bold tracking-wider text-white">REFRACTION</span>
          <span className="mx-2 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold tracking-wider text-white">DISPERSION</span>
          <span className="mx-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold tracking-wider text-white">OPTICS</span>
          <span className="mx-2 rounded-full bg-amber-500 px-4 py-2 text-xs font-bold tracking-wider text-white">FRESNEL</span>
          <span className="mx-2 rounded-full bg-[#0a6cff] px-4 py-2 text-xs font-bold tracking-wider text-white">REFRACTION</span>
          <span className="mx-2 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold tracking-wider text-white">DISPERSION</span>
          <span className="mx-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold tracking-wider text-white">OPTICS</span>
          <span className="mx-2 rounded-full bg-amber-500 px-4 py-2 text-xs font-bold tracking-wider text-white">FRESNEL</span>
        </div>
      </div>
      <div ref={cardRef} data-glass-card data-glass-host className="relative z-10 rounded-2xl border border-black/8 bg-white/70 p-6 shadow-lg backdrop-blur-md dark:border-white/12 dark:bg-neutral-900/70">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-[#0a6cff]">LIVE OPTICS</span>
          <span className="text-[11px] text-neutral-500">WebGL2</span>
        </div>
        <h3 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-white">Dynamic Refraction</h3>
        <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">Watch real DOM color bands actively bend and stretch through the glass bevel height field in real time.</p>
      </div>
    </div>
  );
}
export default GlassCard;