import React, { useEffect, useRef, useState } from 'react';
import { attachSlidePhysics } from './effect';
import './effect.css';

export interface GlassSlideToConfirmProps {
  label?: string;
  confirmedLabel?: string;
  onConfirm?: () => void;
}

export function GlassSlideToConfirm({
  label = 'Slide to authorize',
  confirmedLabel = 'Authorized',
  onConfirm,
}: GlassSlideToConfirmProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachSlidePhysics> | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const ctrl = attachSlidePhysics(el);
    ctrlRef.current = ctrl;

    let timer = 0;
    const handleConfirm = () => {
      setConfirmed(true);
      onConfirm?.();
      timer = window.setTimeout(() => {
        ctrl.reset();
        setConfirmed(false);
      }, 1500);
    };

    el.addEventListener('lg:slide-confirm', handleConfirm);
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener('lg:slide-confirm', handleConfirm);
      ctrl.destroy();
    };
  }, [onConfirm]);

  return (
    <div className="inline-flex p-5">
      <div
        ref={trackRef}
        data-lg-slide-track
        className="group relative w-[288px] h-14 p-1 rounded-full bg-slate-900/5 dark:bg-white/10 border border-slate-900/10 dark:border-white/15 backdrop-blur-md flex items-center overflow-hidden select-none"
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
      >
        <div
          data-lg-slide-fill
          className="absolute left-1 top-1 bottom-1 w-12 rounded-full bg-gradient-to-r from-sky-500/20 to-sky-400/35 pointer-events-none"
        />
        <div
          data-lg-slide-neck
          className="absolute top-3.5 h-7 rounded-full bg-white/65 pointer-events-none opacity-0"
        />
        <span
          data-lg-slide-label
          className="relative z-10 w-full text-center pl-9 group-data-[confirmed=true]:pl-0 group-data-[confirmed=true]:pr-9 text-[13px] font-medium text-slate-900/60 dark:text-white/60 group-data-[confirmed=true]:text-sky-700 dark:group-data-[confirmed=true]:text-sky-300 group-data-[confirmed=true]:font-semibold pointer-events-none transition-colors"
        >
          {confirmed ? confirmedLabel : label}
        </span>
        <button
          type="button"
          data-lg-slide-knob
          aria-label="Drag handle"
          className="absolute left-1 z-20 w-12 h-12 rounded-full border border-white/90 bg-white/90 dark:bg-zinc-100 text-slate-900 inline-flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
