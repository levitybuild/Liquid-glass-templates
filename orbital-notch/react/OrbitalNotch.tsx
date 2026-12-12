import { useEffect, useRef, useState } from 'react';
import { attachOrbitalNotch, triggerHapticClick, type OrbitalNotchController } from './effect';
import './effect.css';

export interface OrbitalAsset {
  id: number;
  title: string;
  author: string;
  desc: string;
  url: string;
  thumb: string;
  tag: string;
}

export const ORBITAL_ASSETS: OrbitalAsset[] = [
  { id: 1, title: 'Kinetic Twist Loop', author: 'Steve A Johnson', desc: '3D rendered abstract twisted loop on a vibrant blue gradient background with subtle caustic reflections.', url: 'https://images.pexels.com/photos/9999717/pexels-photo-9999717.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9999717/pexels-photo-9999717.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #01' },
  { id: 2, title: 'Chromatic Spiral', author: 'Steve A Johnson', desc: 'Vibrant circular digital artwork featuring a spiral pattern with bold colors and abstract depth.', url: 'https://images.pexels.com/photos/9977653/pexels-photo-9977653.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9977653/pexels-photo-9977653.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #02' },
  { id: 3, title: 'Neural Wave Synthesis', author: 'Google DeepMind', desc: 'Dynamic 3D render showcasing fluid motion in vivid colors, exemplifying modern spatial design.', url: 'https://images.pexels.com/photos/18069855/pexels-photo-18069855.png?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/18069855/pexels-photo-18069855.png?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #03' },
  { id: 4, title: 'Prism Crystal Monolith', author: 'Google DeepMind', desc: 'Intricate 3D rendering of futuristic glass structures and spirals reflecting light refractions.', url: 'https://images.pexels.com/photos/25630351/pexels-photo-25630351.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/25630351/pexels-photo-25630351.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #04' },
  { id: 5, title: 'Geometric Core Flow', author: 'Rostislav Uzunov', desc: 'Dynamic 3D rendering of geometric shapes with striking red light accents and obsidian textures.', url: 'https://images.pexels.com/photos/34769279/pexels-photo-34769279.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/34769279/pexels-photo-34769279.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #05' },
  { id: 6, title: 'Neon Infinity Torus', author: 'Steve A Johnson', desc: 'Digital artwork featuring a metallic infinity loop with a smooth, shiny reflective surface.', url: 'https://images.pexels.com/photos/9999715/pexels-photo-9999715.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9999715/pexels-photo-9999715.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #06' },
  { id: 7, title: 'Floating Poly Hedron', author: 'Google DeepMind', desc: 'Colorful 3D geometric abstract composition with floating rectangles and circles.', url: 'https://images.pexels.com/photos/18069240/pexels-photo-18069240.png?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/18069240/pexels-photo-18069240.png?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #07' },
  { id: 8, title: 'Cyber Microchip City', author: 'Google DeepMind', desc: 'Vibrant isometric illustration of futuristic tech cityscape with AI spatial elements.', url: 'https://images.pexels.com/photos/17483850/pexels-photo-17483850.png?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/17483850/pexels-photo-17483850.png?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #08' },
  { id: 9, title: 'Teal Coral Polygons', author: 'Steve A Johnson', desc: 'Vibrant 3D abstract geometric pattern with teal and coral polygons.', url: 'https://images.pexels.com/photos/9977649/pexels-photo-9977649.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9977649/pexels-photo-9977649.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #09' },
  { id: 10, title: 'Luminescent Hallway', author: 'Yusuf P', desc: 'Modern abstract corridor featuring glowing crimson and indigo geometric portals.', url: 'https://images.pexels.com/photos/12089403/pexels-photo-12089403.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/12089403/pexels-photo-12089403.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #10' },
  { id: 11, title: 'Ethereal Collaboration', author: 'Google DeepMind', desc: 'Flowing organic AI forms exploring human-algorithmic harmony in digital space.', url: 'https://images.pexels.com/photos/18069860/pexels-photo-18069860.png?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/18069860/pexels-photo-18069860.png?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #11' },
  { id: 12, title: 'Prismatic Ribbon Array', author: 'Steve A Johnson', desc: 'Vivid geometric abstract art with shimmering gradients evoking continuous velocity.', url: 'https://images.pexels.com/photos/9965283/pexels-photo-9965283.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9965283/pexels-photo-9965283.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #12' },
];

const fallbackGradient = (idx: number) => {
  const hues = [215, 255, 195, 285, 345, 175, 235, 265, 165, 325, 205, 295];
  const h = hues[idx % hues.length];
  return `linear-gradient(135deg, hsl(${h} 85% 58%), hsl(${(h + 45) % 360} 78% 42%))`;
};

export interface OrbitalNotchProps {
  assets?: OrbitalAsset[];
  fullViewport?: boolean;
}

export function OrbitalNotch({ assets = ORBITAL_ASSETS, fullViewport = true }: OrbitalNotchProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const notchRef = useRef<HTMLDivElement>(null);
  const notchContentRef = useRef<HTMLDivElement>(null);
  const notchCountRef = useRef<HTMLSpanElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const arcSvgRef = useRef<SVGSVGElement>(null);
  const arcPathRef = useRef<SVGPathElement>(null);
  const gestureLayerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const controllerRef = useRef<OrbitalNotchController | null>(null);

  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const previewIndexRef = useRef<number | null>(null);
  previewIndexRef.current = previewIndex;

  useEffect(() => {
    const notchEl = notchRef.current;
    if (!notchEl) return;

    const itemEls = itemRefs.current.filter((el): el is HTMLDivElement => el !== null);
    const ctrl = attachOrbitalNotch({
      container: fullViewport ? null : stageRef.current,
      notchEl,
      notchContentEl: notchContentRef.current,
      notchCountEl: notchCountRef.current,
      backdropEl: backdropRef.current,
      arcSvgEl: arcSvgRef.current,
      arcPathEl: arcPathRef.current,
      gestureLayerEl: gestureLayerRef.current,
      itemEls,
      onActivateCenter: (idx) => {
        setPreviewIndex(idx);
        triggerHapticClick(1);
      },
      isModalOpen: () => previewIndexRef.current !== null,
    });
    controllerRef.current = ctrl;

    return () => {
      ctrl.destroy();
      controllerRef.current = null;
    };
  }, [assets.length, fullViewport]);

  const openPreview = (idx: number) => {
    controllerRef.current?.lockTo(idx, false);
    setPreviewIndex(idx);
    triggerHapticClick(1);
  };

  const closePreview = () => {
    setPreviewIndex(null);
    triggerHapticClick(1);
  };

  useEffect(() => {
    if (previewIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreview();
      else if (e.key === 'ArrowRight') openPreview((previewIndex + 1) % assets.length);
      else if (e.key === 'ArrowLeft') openPreview((previewIndex - 1 + assets.length) % assets.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewIndex, assets.length]);

  const activeAsset = previewIndex !== null ? assets[previewIndex] : null;

  return (
    <div
      ref={stageRef}
      data-orbital-scoped={fullViewport ? undefined : ''}
      className={fullViewport ? 'select-none' : 'relative h-[580px] w-full overflow-hidden select-none'}
    >
      {/* Subtle Backdrop on Open */}
      <div
        ref={backdropRef}
        data-orbital-layer=""
        className={`${fullViewport ? 'fixed' : 'absolute'} inset-0 z-20 bg-slate-900/10 backdrop-blur-[2px] opacity-0 pointer-events-none transition-opacity duration-300`}
      />

      {/* Arc Visual Guide SVG */}
      <svg
        ref={arcSvgRef}
        data-orbital-layer=""
        aria-hidden="true"
        className={`${fullViewport ? 'fixed' : 'absolute'} inset-0 z-10 h-full w-full pointer-events-none opacity-0 transition-opacity duration-300`}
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
        data-orbital-layer=""
        className={`${fullViewport ? 'fixed' : 'absolute'} inset-0 z-30 overflow-hidden pointer-events-none`}
      >
        {assets.map((asset, idx) => (
          <div
            key={asset.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            className="carousel-item"
            style={{ background: fallbackGradient(idx) }}
          >
            {!failedImages[`thumb-${asset.id}`] && (
              <img
                src={asset.thumb}
                alt={asset.title}
                loading="eager"
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [`thumb-${asset.id}`]: true }))
                }
              />
            )}
            <div className="item-badge">#{idx + 1}</div>
          </div>
        ))}
      </div>

      {/* Liquid Activation Notch */}
      <div
        ref={notchRef}
        className="liquid-notch dock-right"
        role="button"
        tabIndex={0}
        aria-label="Toggle Asset Carousel"
        aria-expanded="false"
      >
        <div
          ref={notchContentRef}
          className="flex flex-col items-center justify-center gap-1.5 pointer-events-none"
        >
          <div className="notch-grip" />
          <span ref={notchCountRef} className="text-[11px] font-bold tracking-tight">
            {assets.length}
          </span>
        </div>
      </div>

      {/* Expanded Asset Preview Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="orbitalModalTitle"
        onClick={(e) => {
          if (e.target === e.currentTarget) closePreview();
        }}
        className={`preview-modal ${activeAsset ? 'active' : ''} ${
          fullViewport ? 'fixed' : 'absolute'
        } inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-md`}
      >
        {activeAsset && previewIndex !== null && (
          <div className="relative flex w-full max-w-[360px] flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-blue-200/60 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-600">
                  {activeAsset.tag}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {activeAsset.id} of {assets.length}
                </span>
              </div>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Close preview"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div
              className="relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-200/60"
              style={{ background: fallbackGradient(previewIndex) }}
            >
              {!failedImages[`full-${activeAsset.id}`] && (
                <img
                  src={activeAsset.url}
                  alt={activeAsset.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [`full-${activeAsset.id}`]: true }))
                  }
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div>
              <h4 id="orbitalModalTitle" className="text-base font-bold tracking-tight text-slate-900">
                {activeAsset.title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{activeAsset.desc}</p>
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-400">
                <span>Art: {activeAsset.author}</span>
                <span className="font-semibold text-blue-600">Spatial Asset</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => openPreview((previewIndex - 1 + assets.length) % assets.length)}
                className="flex-1 cursor-pointer rounded-xl bg-slate-100 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => openPreview((previewIndex + 1) % assets.length)}
                className="flex-1 cursor-pointer rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-500"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default OrbitalNotch;
