export interface FabRevealOptions {
  root?: HTMLElement;
  clusterEl?: HTMLElement | null;
  triggerEl: HTMLElement;
  menuEl: HTMLElement;
  backdropEl?: HTMLElement | null;
  onSelect?: (action: string) => void;
}

export interface FabRevealController {
  setOpen: (nextOpen: boolean, opts?: { focusFirst?: boolean; returnFocus?: boolean }) => void;
  destroy: () => void;
}

export function attachFabReveal({
  root = document.documentElement,
  clusterEl,
  triggerEl,
  menuEl,
  backdropEl,
  onSelect,
}: FabRevealOptions): FabRevealController {
  const items = Array.from(menuEl.querySelectorAll<HTMLElement>('[role="menuitem"]'));

  let isOpen = false;
  let lastToggleTime = 0;
  let pressTimer: ReturnType<typeof setTimeout> | null = null;
  let pressingEl: HTMLElement | null = null;

  const reducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clearPressState() {
    if (pressTimer !== null) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
    if (pressingEl) {
      pressingEl.classList.remove('is-pressing');
      pressingEl = null;
    }
  }

  function setOpen(nextOpen: boolean, { focusFirst = true, returnFocus = false } = {}) {
    clearPressState();
    if (nextOpen === isOpen) return;

    const now = performance.now();
    const elapsed = now - lastToggleTime;
    lastToggleTime = now;

    const factor = elapsed < 180 ? Math.max(0.15, elapsed / 180) : 1;
    const staggerMs = reducedMotion() ? 0 : Math.round(40 * factor);

    if (nextOpen) {
      root.style.setProperty('--open-stagger', `${staggerMs}ms`);
    } else {
      root.style.setProperty('--close-stagger', `${staggerMs}ms`);
    }

    isOpen = nextOpen;

    triggerEl.classList.toggle('is-open', isOpen);
    triggerEl.setAttribute('aria-expanded', String(isOpen));
    triggerEl.setAttribute(
      'aria-label',
      isOpen ? 'Close quick navigation' : 'Toggle quick navigation',
    );

    backdropEl?.classList.toggle('is-open', isOpen);
    menuEl.classList.toggle('is-open', isOpen);
    menuEl.setAttribute('aria-hidden', String(!isOpen));

    items.forEach((item, idx) => {
      item.tabIndex = isOpen ? (idx === 0 ? 0 : -1) : -1;
    });

    if (isOpen && focusFirst && items[0]) {
      items[0].focus({ preventScroll: true });
    } else if (!isOpen && returnFocus) {
      triggerEl.focus({ preventScroll: true });
    }
  }

  function handleActionSelect(btn: HTMLElement) {
    if (!isOpen) return;
    const action = btn.dataset.action ?? '';

    clearPressState();
    pressingEl = btn;
    btn.classList.add('is-pressing');

    const delay = reducedMotion() ? 50 : 120;
    pressTimer = setTimeout(() => {
      pressTimer = null;
      if (pressingEl) {
        pressingEl.classList.remove('is-pressing');
        pressingEl = null;
      }
      setOpen(false, { returnFocus: false });
      onSelect?.(action);
      clusterEl?.dispatchEvent(
        new CustomEvent('fab:select', { detail: { action }, bubbles: true }),
      );
    }, delay);
  }

  const onTriggerClick = () => {
    setOpen(!isOpen, { focusFirst: true, returnFocus: false });
  };

  const onBackdropClick = () => {
    if (isOpen) setOpen(false, { returnFocus: false });
  };

  const itemCleanups = items.map((item, index) => {
    const onItemClick = () => handleActionSelect(item);
    const onItemKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = items[(index + 1) % items.length];
        items.forEach((el) => {
          el.tabIndex = el === next ? 0 : -1;
        });
        next.focus({ preventScroll: true });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = items[(index - 1 + items.length) % items.length];
        items.forEach((el) => {
          el.tabIndex = el === prev ? 0 : -1;
        });
        prev.focus({ preventScroll: true });
      } else if (e.key === 'Home') {
        e.preventDefault();
        items.forEach((el, i) => {
          el.tabIndex = i === 0 ? 0 : -1;
        });
        items[0].focus({ preventScroll: true });
      } else if (e.key === 'End') {
        e.preventDefault();
        const last = items.length - 1;
        items.forEach((el, i) => {
          el.tabIndex = i === last ? 0 : -1;
        });
        items[last].focus({ preventScroll: true });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false, { returnFocus: true });
      } else if (e.key === 'Tab') {
        setOpen(false, { returnFocus: false });
      }
    };

    item.addEventListener('click', onItemClick);
    item.addEventListener('keydown', onItemKeyDown);
    return () => {
      item.removeEventListener('click', onItemClick);
      item.removeEventListener('keydown', onItemKeyDown);
    };
  });

  const onDocKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      setOpen(false, { returnFocus: true });
    }
  };

  triggerEl.addEventListener('click', onTriggerClick);
  backdropEl?.addEventListener('click', onBackdropClick);
  document.addEventListener('keydown', onDocKeyDown);

  return {
    setOpen,
    destroy() {
      clearPressState();
      triggerEl.removeEventListener('click', onTriggerClick);
      backdropEl?.removeEventListener('click', onBackdropClick);
      document.removeEventListener('keydown', onDocKeyDown);
      itemCleanups.forEach((fn) => fn());
    },
  };
}
