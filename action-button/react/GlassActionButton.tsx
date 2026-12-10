import React, { useEffect, useId, useRef, useState } from 'react';
import { attachActionDroplet } from './effect';
import './effect.css';

export interface GlassActionButtonProps {
  idleLabel?: string;
  pendingLabel?: string;
  successLabel?: string;
  onAction?: () => Promise<void>;
}

export function GlassActionButton({
  idleLabel = 'Deploy Release',
  pendingLabel = 'Deploying...',
  successLabel = 'Deployed',
  onAction,
}: GlassActionButtonProps) {
  const filterId = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachActionDroplet> | null>(null);
  const [status, setStatus] = useState<'idle' | 'pending' | 'success'>('idle');

  useEffect(() => {
    if (!rootRef.current) return;
    ctrlRef.current = attachActionDroplet(rootRef.current);
    return () => ctrlRef.current?.destroy();
  }, []);

  useEffect(() => {
    ctrlRef.current?.setState(status);
  }, [status]);

  const handleClick = async () => {
    if (status !== 'idle') return;
    setStatus('pending');
    try {
      await (onAction ? onAction() : new Promise((r) => setTimeout(r, 1100)));
      setStatus('success');
      setTimeout(() => setStatus('idle'), 1600);
    } catch {
      setStatus('idle');
    }
  };

  return (
    <div className="inline-flex items-center justify-center py-7 pl-7 pr-16">
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div ref={rootRef} className="group relative inline-flex items-center" data-lg-action data-state={status}>
        <div style={{ filter: `url(#${filterId})` }} className="relative inline-flex items-center">
          <button
            type="button"
            data-lg-pill
            onClick={handleClick}
            className="relative z-10 inline-flex items-center justify-center gap-2 h-[42px] px-5 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 group-data-[state=success]:bg-emerald-600 dark:group-data-[state=success]:bg-emerald-500 dark:group-data-[state=success]:text-white text-sm font-medium cursor-pointer select-none transition-colors"
          >
            <span>
              {status === 'pending' ? pendingLabel : status === 'success' ? successLabel : idleLabel}
            </span>
            <svg
              className="w-0 h-4 opacity-0 overflow-hidden group-data-[state=success]:w-4 group-data-[state=success]:opacity-100 transition-all duration-200"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          </button>

          <span
            data-lg-droplet
            aria-hidden="true"
            className="absolute right-0 top-0 z-0 inline-flex items-center justify-center w-[42px] h-[42px] rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 transition-opacity duration-200"
          >
            <svg className="w-[18px] h-[18px] animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="8" strokeOpacity="0.25" />
              <path d="M12 4a8 8 0 0 1 8 8" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}
