import React, { useEffect, useRef } from 'react';
import { attachGlassPull } from './effect';
import './effect.css';

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'clear' | 'tinted' | 'solid';
}

export function GlassButton({
  variant = 'clear',
  className = '',
  children,
  ...props
}: GlassButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return attachGlassPull(el);
  }, []);

  const styles = {
    clear:
      'border border-black/10 dark:border-white/15 bg-white/65 dark:bg-white/10 text-zinc-900 dark:text-zinc-100 backdrop-blur-md shadow-sm',
    tinted:
      'border border-sky-400/40 bg-sky-400/15 text-sky-700 dark:text-sky-300 backdrop-blur-md shadow-sm',
    solid:
      'border border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm',
  }[variant];

  return (
    <button
      ref={ref}
      type="button"
      className={`inline-flex items-center justify-center h-10 px-5 rounded-full text-sm font-medium tracking-tight cursor-pointer select-none ${styles} ${className}`}
      {...props}
    >
      <span className="relative z-10">{children}</span>
    </button>
  );
}

export function GlassButtonGroup() {
  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-3 p-5">
      <GlassButton variant="clear">Clear Glass</GlassButton>
      <GlassButton variant="tinted">Tinted Accent</GlassButton>
      <GlassButton variant="solid">Solid Ink</GlassButton>
    </div>
  );
}
