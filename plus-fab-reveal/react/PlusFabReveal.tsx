import { useEffect, useRef } from 'react';
import { attachFabReveal } from './effect';
import './effect.css';

export interface PlusFabRevealProps {
  fullViewport?: boolean;
  onSelect?: (action: string) => void;
}

export function PlusFabReveal({ fullViewport = true, onSelect }: PlusFabRevealProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const clusterRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const rootEl = rootRef.current;
    const triggerEl = triggerRef.current;
    const menuEl = menuRef.current;
    if (!rootEl || !triggerEl || !menuEl) return;

    const controller = attachFabReveal({
      root: rootEl,
      clusterEl: clusterRef.current,
      triggerEl,
      menuEl,
      backdropEl: backdropRef.current,
      onSelect: (action) => onSelectRef.current?.(action),
    });

    return () => {
      controller.destroy();
    };
  }, [fullViewport]);

  return (
    <div
      ref={rootRef}
      data-fab-root=""
      data-fab-scoped={fullViewport ? undefined : ''}
      className={fullViewport ? '' : 'relative h-[580px] w-full overflow-hidden'}
    >
      {/* Frosted Backdrop */}
      <div ref={backdropRef} className="fab-backdrop" aria-hidden="true" />

      {/* Isolated + Button & Navigation Reveal */}
      <div ref={clusterRef} className="fab-cluster">
        <div ref={menuRef} className="fab-menu" role="menu" aria-label="Quick navigation" aria-hidden="true">
          <div className="fab-row" data-action="receive" role="none">
            <button className="fab-action-btn" type="button" role="menuitem" tabIndex={-1} data-action="receive">
              <span className="fab-action-label">Receive</span>
              <span className="fab-icon-slot" aria-hidden="true">
                <svg className="fab-action-icon" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M12 4.5v13.75" stroke="currentColor" strokeWidth={2.35} strokeLinecap="round" />
                  <path d="M6.25 13 12 18.75 17.75 13" stroke="currentColor" strokeWidth={2.35} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
          </div>

          <div className="fab-row" data-action="send" role="none">
            <button className="fab-action-btn" type="button" role="menuitem" tabIndex={-1} data-action="send">
              <span className="fab-action-label">Send</span>
              <span className="fab-icon-slot" aria-hidden="true">
                <svg className="fab-action-icon" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M19.1 4.05 4.8 8.7c-1.45.47-1.4 1.65-.15 2.15l5.75 2.75 2.75 5.75c.5 1.25 1.68 1.3 2.15-.15l4.65-14.3c.42-1.28-.37-2.07-1.65-1.65Z"
                    fill="currentColor"
                  />
                  <path d="M10.4 13.6 15.3 8.7" stroke="#ffffff" strokeWidth={1.65} strokeLinecap="round" />
                </svg>
              </span>
            </button>
          </div>

          <div className="fab-row" data-action="swap" role="none">
            <button className="fab-action-btn" type="button" role="menuitem" tabIndex={-1} data-action="swap">
              <span className="fab-action-label">Swap</span>
              <span className="fab-icon-slot" aria-hidden="true">
                <svg className="fab-action-icon" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M4.5 8h14.5m0 0-3.5-3.5M19 8l-3.5 3.5" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M19.5 16H5m0 0 3.5-3.5M5 16l3.5 3.5" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
          </div>
        </div>

        <button
          ref={triggerRef}
          className="fab-trigger"
          type="button"
          aria-haspopup="menu"
          aria-expanded="false"
          aria-label="Toggle quick navigation"
        >
          <svg className="fab-plus-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth={2.35} strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default PlusFabReveal;
