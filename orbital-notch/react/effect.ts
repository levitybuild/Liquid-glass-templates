export type DockSide = 'left' | 'right' | 'top' | 'bottom';

export interface AttachOrbitalNotchOptions {
  container?: HTMLElement | null;
  notchEl: HTMLElement;
  notchContentEl?: HTMLElement | null;
  notchCountEl?: HTMLElement | null;
  backdropEl?: HTMLElement | null;
  arcSvgEl?: SVGSVGElement | null;
  arcPathEl?: SVGPathElement | null;
  gestureLayerEl?: HTMLElement | null;
  itemEls: HTMLElement[];
  itemSpacing?: number;
  itemSize?: number;
  initialDock?: DockSide;
  onActivateCenter?: (index: number) => void;
  onSelectIndex?: (index: number) => void;
  onOpenChange?: (isOpen: boolean) => void;
  isModalOpen?: () => boolean;
}

export interface OrbitalNotchController {
  toggle: (forceState?: boolean) => void;
  lockTo: (idx: number, withHaptic?: boolean) => void;
  isOpen: () => boolean;
  getSelectedIndex: () => number;
  destroy: () => void;
}

let sharedAudioCtx: AudioContext | null = null;

function ensureAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const win = window as Window & { webkitAudioContext?: typeof AudioContext };
    const Ctor = window.AudioContext || win.webkitAudioContext;
    if (Ctor) sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function triggerHapticClick(intensity = 1): void {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(intensity > 1 ? 18 : 10);
    } catch {
      // Ignore vibration permission blocks
    }
  }
  const ctx = ensureAudio();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    if (intensity > 1) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.045);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1650, now);
      osc.frequency.exponentialRampToValueAtTime(750, now + 0.009);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.015);
    }
  } catch {
    // Ignore audio context constraints
  }
}

export function computeAdaptiveArcPosition(relativeOffset: number, vw: number, vh: number, side: DockSide) {
  const isHorizontal = side === 'top' || side === 'bottom';
  const span = isHorizontal ? vw : vh;
  const maxDist = span * 0.46;
  const normDist = Math.max(-1.5, Math.min(1.5, relativeOffset / Math.max(1, maxDist)));
  const absNormDist = Math.min(1, Math.abs(normDist));

  const bulge = Math.max(0, Math.cos(normDist * (Math.PI / 2.35)));
  const centerInset = 118;
  const edgeInset = 44;
  const inset = edgeInset + (centerInset - edgeInset) * bulge;

  let x = 0;
  let y = 0;
  let rotation = 0;

  if (side === 'right') {
    x = vw - inset;
    y = vh / 2 + relativeOffset;
    rotation = Math.max(-18, Math.min(18, normDist * 18));
  } else if (side === 'left') {
    x = inset;
    y = vh / 2 + relativeOffset;
    rotation = Math.max(-18, Math.min(18, -normDist * 18));
  } else if (side === 'top') {
    x = vw / 2 + relativeOffset;
    y = inset;
    rotation = Math.max(-18, Math.min(18, -normDist * 18));
  } else {
    x = vw / 2 + relativeOffset;
    y = vh - inset;
    rotation = Math.max(-18, Math.min(18, normDist * 18));
  }

  const scale = Math.max(0.55, 1.14 - absNormDist * 0.45);
  const opacity = Math.max(0, Math.min(1, 1.05 - Math.pow(absNormDist, 1.65) * 0.78));

  return {
    x,
    y,
    scale,
    rotation,
    opacity,
    distanceFromCenter: Math.abs(relativeOffset),
  };
}

export function computeLiquidMorphPosition(
  origin: { x: number; y: number },
  arcPos: ReturnType<typeof computeAdaptiveArcPosition>,
  p: number,
  itemIndex: number,
  side: DockSide,
  halfItemSize = 39,
) {
  if (p <= 0.0001) {
    return {
      x: origin.x - halfItemSize,
      y: origin.y - halfItemSize,
      scaleX: 0.001,
      scaleY: 0.001,
      rotation: 0,
      opacity: 0,
    };
  }

  const stagger = (itemIndex % 6) * 0.035;
  const localP = Math.max(0, Math.min(1.25, (p - stagger) / (1 - stagger)));

  const easeP =
    localP < 1
      ? 1 - Math.pow(1 - localP, 3)
      : 1 + Math.sin((localP - 1) * Math.PI) * 0.04;

  const swirlDirection = side === 'left' || side === 'top' ? -1 : 1;
  const spiralAngle = (1 - Math.min(1, easeP)) * Math.PI * 1.35 * swirlDirection + itemIndex * 0.3;
  const spiralRadius = (1 - Math.min(1, easeP)) * 46;

  const baseX = origin.x + (arcPos.x - origin.x) * easeP;
  const baseY = origin.y + (arcPos.y - origin.y) * easeP;

  const curX = baseX + Math.cos(spiralAngle) * spiralRadius;
  const curY = baseY + Math.sin(spiralAngle) * spiralRadius;

  const velocityStretch = Math.sin(Math.min(1, localP) * Math.PI) * 0.16;
  const scaleX = Math.max(0, easeP * arcPos.scale * (1 + velocityStretch));
  const scaleY = Math.max(0, easeP * arcPos.scale * (1 - velocityStretch * 0.5));

  const curRot = (1 - Math.min(1, easeP)) * (-60 * swirlDirection) + Math.min(1, easeP) * arcPos.rotation;
  const curOpacity = Math.min(1, easeP * 1.6) * arcPos.opacity;

  return {
    x: curX - halfItemSize,
    y: curY - halfItemSize,
    scaleX,
    scaleY,
    rotation: curRot,
    opacity: Math.max(0, Math.min(1, curOpacity)),
  };
}

export function attachOrbitalNotch({
  container = null,
  notchEl,
  notchContentEl,
  notchCountEl,
  backdropEl,
  arcSvgEl,
  arcPathEl,
  gestureLayerEl,
  itemEls,
  itemSpacing = 96,
  itemSize = 78,
  initialDock = 'right',
  onActivateCenter,
  onSelectIndex,
  onOpenChange,
  isModalOpen,
}: AttachOrbitalNotchOptions): OrbitalNotchController {
  const halfItem = itemSize / 2;
  const totalItems = itemEls.length;

  const getBounds = () => {
    if (container) {
      const r = container.getBoundingClientRect();
      return { left: r.left, top: r.top, w: Math.max(240, r.width), h: Math.max(240, r.height) };
    }
    return { left: 0, top: 0, w: window.innerWidth, h: window.innerHeight };
  };

  const getDockTargetCoords = (side: DockSide) => {
    const { w, h } = getBounds();
    if (side === 'right') return { x: w - 22, y: h / 2 };
    if (side === 'left') return { x: 22, y: h / 2 };
    if (side === 'top') return { x: w / 2, y: 22 };
    return { x: w / 2, y: h - 22 };
  };

  let dockSide: DockSide = initialDock;
  let isNotchDragging = false;
  let notchMoved = false;
  let notchDragStart = { x: 0, y: 0 };

  const startCoords = getDockTargetCoords(dockSide);
  let notchX = startCoords.x;
  let notchY = startCoords.y;
  let targetNotchX = notchX;
  let targetNotchY = notchY;
  let notchVelX = 0;
  let notchVelY = 0;

  let isOpen = false;
  let openProgress = 0;
  let targetOpenProgress = 0;
  let openSpringVelocity = 0;

  let scrollPos = 0;
  let targetScrollPos = 0;
  let scrollVelocity = 0;
  let isSnapping = false;
  let wheelSnapTimer: ReturnType<typeof setTimeout> | undefined;

  let isCarouselDragging = false;
  let dragStartCoord = 0;
  let dragStartPos = 0;
  let hasMovedSignificantly = false;
  let velocityTracker: Array<{ coord: number; t: number }> = [];
  let selectedIndex = 0;

  function updateNotchDockClass(side: DockSide) {
    notchEl.classList.remove('dock-right', 'dock-left', 'dock-top', 'dock-bottom');
    notchEl.classList.add(`dock-${side}`);
    if (notchContentEl) {
      if (side === 'top' || side === 'bottom') {
        notchContentEl.classList.remove('flex-col');
        notchContentEl.classList.add('flex-row');
      } else {
        notchContentEl.classList.remove('flex-row');
        notchContentEl.classList.add('flex-col');
      }
    }
  }

  updateNotchDockClass(dockSide);

  function updateArcGuideSvg(vw: number, vh: number, side: DockSide) {
    if (!arcPathEl) return;
    const isHorizontal = side === 'top' || side === 'bottom';
    const span = isHorizontal ? vw : vh;
    const pStart = computeAdaptiveArcPosition(-span * 0.42, vw, vh, side);
    const pMid = computeAdaptiveArcPosition(0, vw, vh, side);
    const pEnd = computeAdaptiveArcPosition(span * 0.42, vw, vh, side);

    let ctrlX = pMid.x;
    let ctrlY = pMid.y;
    if (side === 'right') ctrlX -= 32;
    else if (side === 'left') ctrlX += 32;
    else if (side === 'top') ctrlY += 32;
    else ctrlY -= 32;

    arcPathEl.setAttribute('d', `M ${pStart.x} ${pStart.y} Q ${ctrlX} ${ctrlY} ${pEnd.x} ${pEnd.y}`);
  }

  function lockSelectionToIndex(idx: number, withHaptic = true) {
    const clampedIdx = Math.max(0, Math.min(totalItems - 1, idx));
    targetScrollPos = clampedIdx * itemSpacing;
    scrollVelocity = 0;
    isSnapping = true;

    if (clampedIdx !== selectedIndex) {
      selectedIndex = clampedIdx;
      onSelectIndex?.(selectedIndex);
      if (withHaptic && isOpen) triggerHapticClick(1);
    }
  }

  function toggleCarousel(forceState?: boolean) {
    ensureAudio();
    isOpen = forceState !== undefined ? forceState : !isOpen;
    targetOpenProgress = isOpen ? 1 : 0;
    notchEl.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

    if (isOpen) {
      scrollPos = selectedIndex * itemSpacing;
      targetScrollPos = scrollPos;
      scrollVelocity = 0;
      isSnapping = false;

      notchEl.classList.add('is-open');
      if (notchCountEl) notchCountEl.textContent = '×';
      if (gestureLayerEl) gestureLayerEl.style.pointerEvents = 'auto';
      if (backdropEl) {
        backdropEl.style.pointerEvents = 'auto';
        backdropEl.style.opacity = '1';
      }
      if (arcSvgEl) arcSvgEl.style.opacity = '1';
      triggerHapticClick(2);
    } else {
      notchEl.classList.remove('is-open');
      if (notchCountEl) notchCountEl.textContent = `${totalItems}`;
      if (gestureLayerEl) gestureLayerEl.style.pointerEvents = 'none';
      if (backdropEl) {
        backdropEl.style.pointerEvents = 'none';
        backdropEl.style.opacity = '0';
      }
      if (arcSvgEl) arcSvgEl.style.opacity = '0';
      triggerHapticClick(1);
    }

    onOpenChange?.(isOpen);
  }

  const syncBounds = () => {
    if (!isNotchDragging) {
      const coords = getDockTargetCoords(dockSide);
      targetNotchX = coords.x;
      targetNotchY = coords.y;
    }
  };

  window.addEventListener('resize', syncBounds);
  const ro = container && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncBounds) : null;
  if (ro && container) ro.observe(container);

  const onNotchDown = (e: PointerEvent) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    ensureAudio();
    isNotchDragging = true;
    notchMoved = false;
    notchDragStart = { x: e.clientX, y: e.clientY };
    try {
      notchEl.setPointerCapture(e.pointerId);
    } catch {}
    notchEl.classList.add('is-dragging');
  };

  const onNotchMove = (e: PointerEvent) => {
    if (!isNotchDragging) return;
    const dx = e.clientX - notchDragStart.x;
    const dy = e.clientY - notchDragStart.y;

    if (Math.hypot(dx, dy) > 8) {
      notchMoved = true;
      if (isOpen) toggleCarousel(false);
    }

    if (notchMoved) {
      const bounds = getBounds();
      const localX = e.clientX - bounds.left;
      const localY = e.clientY - bounds.top;
      targetNotchX = Math.max(26, Math.min(bounds.w - 26, localX));
      targetNotchY = Math.max(26, Math.min(bounds.h - 26, localY));
    }
  };

  const onNotchUp = (e: PointerEvent) => {
    if (!isNotchDragging) return;
    isNotchDragging = false;
    try {
      notchEl.releasePointerCapture(e.pointerId);
    } catch {}
    notchEl.classList.remove('is-dragging');

    if (!notchMoved) {
      toggleCarousel();
    } else {
      const { w, h } = getBounds();
      const distLeft = notchX / w;
      const distRight = (w - notchX) / w;
      const distTop = notchY / h;
      const distBottom = (h - notchY) / h;

      const minDist = Math.min(distLeft, distRight, distTop, distBottom);
      let newSide: DockSide = 'right';
      if (minDist === distLeft) newSide = 'left';
      else if (minDist === distRight) newSide = 'right';
      else if (minDist === distTop) newSide = 'top';
      else newSide = 'bottom';

      dockSide = newSide;
      updateNotchDockClass(dockSide);

      const coords = getDockTargetCoords(dockSide);
      targetNotchX = coords.x;
      targetNotchY = coords.y;

      scrollVelocity = 0;
      isSnapping = true;
      triggerHapticClick(2);
    }
  };

  const onNotchKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleCarousel();
    }
  };

  notchEl.addEventListener('pointerdown', onNotchDown);
  notchEl.addEventListener('pointermove', onNotchMove);
  notchEl.addEventListener('pointerup', onNotchUp);
  notchEl.addEventListener('pointercancel', onNotchUp);
  notchEl.addEventListener('keydown', onNotchKeyDown);

  const onBackdropClick = () => {
    if (isOpen) toggleCarousel(false);
  };
  backdropEl?.addEventListener('click', onBackdropClick);

  const itemCleanups = itemEls.map((el, idx) => {
    const onItemClick = (e: MouseEvent) => {
      if (hasMovedSignificantly) return;
      e.stopPropagation();

      if (selectedIndex !== idx || Math.abs(scrollPos - idx * itemSpacing) > 14) {
        lockSelectionToIndex(idx, true);
      } else {
        onActivateCenter?.(idx);
      }
    };
    el.addEventListener('click', onItemClick);
    return () => el.removeEventListener('click', onItemClick);
  });

  const onGestureDown = (e: PointerEvent) => {
    if (!isOpen || !gestureLayerEl) return;
    if (e.button !== undefined && e.button !== 0) return;

    ensureAudio();
    isCarouselDragging = true;
    isSnapping = false;
    clearTimeout(wheelSnapTimer);
    try {
      gestureLayerEl.setPointerCapture(e.pointerId);
    } catch {}

    const isHorizontal = dockSide === 'top' || dockSide === 'bottom';
    dragStartCoord = isHorizontal ? e.clientX : e.clientY;
    dragStartPos = scrollPos;
    scrollVelocity = 0;
    hasMovedSignificantly = false;
    velocityTracker = [{ coord: dragStartCoord, t: performance.now() }];
  };

  const onGestureMove = (e: PointerEvent) => {
    if (!isCarouselDragging) return;
    const now = performance.now();
    const isHorizontal = dockSide === 'top' || dockSide === 'bottom';
    const currentCoord = isHorizontal ? e.clientX : e.clientY;
    const delta = currentCoord - dragStartCoord;

    if (Math.abs(delta) > 10) {
      hasMovedSignificantly = true;
    }
    if (!hasMovedSignificantly) return;

    const effectiveDelta = delta - Math.sign(delta) * 10;
    const rawPos = dragStartPos - effectiveDelta;
    const maxScroll = (totalItems - 1) * itemSpacing;

    if (rawPos < 0) {
      scrollPos = rawPos * 0.3;
    } else if (rawPos > maxScroll) {
      scrollPos = maxScroll + (rawPos - maxScroll) * 0.3;
    } else {
      scrollPos = rawPos;
    }
    targetScrollPos = scrollPos;

    velocityTracker.push({ coord: currentCoord, t: now });
    if (velocityTracker.length > 5) velocityTracker.shift();
  };

  const handleCarouselPointerUp = (e: PointerEvent) => {
    if (!isCarouselDragging) return;
    isCarouselDragging = false;
    try {
      gestureLayerEl?.releasePointerCapture(e.pointerId);
    } catch {}

    if (!hasMovedSignificantly) {
      scrollVelocity = 0;
      isSnapping = true;
      return;
    }

    const now = performance.now();
    const newest = velocityTracker[velocityTracker.length - 1];
    if (velocityTracker.length >= 2 && newest && now - newest.t < 65) {
      const oldest = velocityTracker[0];
      const dt = (newest.t - oldest.t) / 1000;
      if (dt > 0.008) {
        scrollVelocity = -(newest.coord - oldest.coord) / dt;
      }
    } else {
      scrollVelocity = 0;
    }

    scrollVelocity = Math.max(-2400, Math.min(2400, scrollVelocity));

    if (Math.abs(scrollVelocity) < 120) {
      const nearestIdx = Math.max(0, Math.min(totalItems - 1, Math.round(scrollPos / itemSpacing)));
      lockSelectionToIndex(nearestIdx, false);
    }
  };

  const onGestureWheel = (e: WheelEvent) => {
    if (!isOpen) return;
    e.preventDefault();
    ensureAudio();
    isSnapping = false;
    const dominantDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    scrollVelocity += dominantDelta * 3.0;
    scrollVelocity = Math.max(-2000, Math.min(2000, scrollVelocity));

    clearTimeout(wheelSnapTimer);
    wheelSnapTimer = setTimeout(() => {
      if (!isCarouselDragging) {
        const nearestIdx = Math.max(0, Math.min(totalItems - 1, Math.round(scrollPos / itemSpacing)));
        lockSelectionToIndex(nearestIdx, false);
      }
    }, 110);
  };

  if (gestureLayerEl) {
    gestureLayerEl.addEventListener('pointerdown', onGestureDown);
    gestureLayerEl.addEventListener('pointermove', onGestureMove);
    gestureLayerEl.addEventListener('pointerup', handleCarouselPointerUp);
    gestureLayerEl.addEventListener('pointercancel', handleCarouselPointerUp);
    gestureLayerEl.addEventListener('wheel', onGestureWheel, { passive: false });
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (isModalOpen?.()) return;
    if (e.key === 'Escape' && isOpen) {
      toggleCarousel(false);
    } else if (isOpen) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        lockSelectionToIndex(selectedIndex + 1, true);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        lockSelectionToIndex(selectedIndex - 1, true);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (document.activeElement !== notchEl) {
          e.preventDefault();
          onActivateCenter?.(selectedIndex);
        }
      }
    }
  };
  window.addEventListener('keydown', onKeyDown);

  let rafId = 0;
  let lastFrameTime = performance.now();
  let destroyed = false;

  function renderLoop(now: number) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    const notchK = isNotchDragging ? 380 : 210;
    const notchDamp = isNotchDragging ? 26 : 19;

    const forceX = (targetNotchX - notchX) * notchK - notchVelX * notchDamp;
    const forceY = (targetNotchY - notchY) * notchK - notchVelY * notchDamp;

    notchVelX += forceX * dt;
    notchVelY += forceY * dt;
    notchX += notchVelX * dt;
    notchY += notchVelY * dt;

    const speed = Math.hypot(notchVelX, notchVelY);
    const stretchFactor = Math.min(0.24, speed / 3200);
    const isHorizDock = (dockSide === 'top' || dockSide === 'bottom') && !isNotchDragging;

    const baseW = isNotchDragging ? 54 : isHorizDock ? 76 : 44;
    const baseH = isNotchDragging ? 54 : isHorizDock ? 44 : 76;

    const scaleX = 1 + (Math.abs(notchVelX) > Math.abs(notchVelY) ? stretchFactor : -stretchFactor * 0.45);
    const scaleY = 1 + (Math.abs(notchVelY) >= Math.abs(notchVelX) ? stretchFactor : -stretchFactor * 0.45);

    notchEl.style.width = `${baseW}px`;
    notchEl.style.height = `${baseH}px`;
    notchEl.style.left = `${(notchX - baseW / 2).toFixed(2)}px`;
    notchEl.style.top = `${(notchY - baseH / 2).toFixed(2)}px`;
    notchEl.style.transform = `scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;

    const openK = 220;
    const openDamp = 21;
    const openAccel = (targetOpenProgress - openProgress) * openK - openSpringVelocity * openDamp;
    openSpringVelocity += openAccel * dt;
    openProgress += openSpringVelocity * dt;

    if (Math.abs(targetOpenProgress - openProgress) < 0.0005 && Math.abs(openSpringVelocity) < 0.005) {
      openProgress = targetOpenProgress;
      openSpringVelocity = 0;
    }

    const maxScroll = (totalItems - 1) * itemSpacing;
    if (!isCarouselDragging) {
      if (!isSnapping && Math.abs(scrollVelocity) > 45) {
        scrollPos += scrollVelocity * dt;
        scrollVelocity *= Math.pow(0.92, dt * 60);

        if (scrollPos < 0) {
          scrollPos = 0;
          scrollVelocity = 0;
          lockSelectionToIndex(0, false);
        } else if (scrollPos > maxScroll) {
          scrollPos = maxScroll;
          scrollVelocity = 0;
          lockSelectionToIndex(totalItems - 1, false);
        }
      } else {
        if (!isSnapping) {
          const nearestIdx = Math.max(0, Math.min(totalItems - 1, Math.round(scrollPos / itemSpacing)));
          targetScrollPos = nearestIdx * itemSpacing;
          scrollVelocity = 0;
          isSnapping = true;
        }

        const snapDiff = targetScrollPos - scrollPos;
        if (Math.abs(snapDiff) > 0.15) {
          scrollPos += snapDiff * Math.min(1, dt * 16);
        } else {
          scrollPos = targetScrollPos;
        }
      }
    }

    const exactCenterIdx = scrollPos / itemSpacing;
    const candidateIdx = Math.max(0, Math.min(totalItems - 1, Math.round(exactCenterIdx)));

    if (isSnapping && !isCarouselDragging) {
      const lockedIdx = Math.max(0, Math.min(totalItems - 1, Math.round(targetScrollPos / itemSpacing)));
      if (lockedIdx !== selectedIndex) {
        selectedIndex = lockedIdx;
        onSelectIndex?.(selectedIndex);
        if (isOpen) triggerHapticClick(1);
      }
    } else if (candidateIdx !== selectedIndex && Math.abs(exactCenterIdx - candidateIdx) < 0.32 && isOpen) {
      selectedIndex = candidateIdx;
      onSelectIndex?.(selectedIndex);
      triggerHapticClick(1);
    }

    const { w: vw, h: vh } = getBounds();

    if (openProgress > 0.001) {
      updateArcGuideSvg(vw, vh, dockSide);
      const origin = { x: notchX, y: notchY };

      for (let i = 0; i < totalItems; i++) {
        const el = itemEls[i];
        const relativeOffset = i * itemSpacing - scrollPos;
        const arcPos = computeAdaptiveArcPosition(relativeOffset, vw, vh, dockSide);
        const finalPos = computeLiquidMorphPosition(origin, arcPos, openProgress, i, dockSide, halfItem);

        el.style.transform = `translate3d(${finalPos.x.toFixed(2)}px, ${finalPos.y.toFixed(2)}px, 0) scale(${finalPos.scaleX.toFixed(3)}, ${finalPos.scaleY.toFixed(3)}) rotate(${finalPos.rotation.toFixed(2)}deg)`;
        el.style.opacity = finalPos.opacity.toFixed(3);
        el.style.zIndex = String(Math.round(50 - Math.min(40, arcPos.distanceFromCenter / 12)));

        if (i === selectedIndex && openProgress > 0.85) {
          el.classList.add('is-center');
        } else {
          el.classList.remove('is-center');
        }
      }
    } else {
      for (let i = 0; i < totalItems; i++) {
        const el = itemEls[i];
        el.style.opacity = '0';
        el.style.transform = 'translate3d(-999px, -999px, 0) scale(0)';
      }
    }

    rafId = requestAnimationFrame(renderLoop);
  }

  rafId = requestAnimationFrame(renderLoop);

  return {
    toggle: toggleCarousel,
    lockTo: lockSelectionToIndex,
    isOpen: () => isOpen,
    getSelectedIndex: () => selectedIndex,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(wheelSnapTimer);
      window.removeEventListener('resize', syncBounds);
      window.removeEventListener('keydown', onKeyDown);
      ro?.disconnect();
      notchEl.removeEventListener('pointerdown', onNotchDown);
      notchEl.removeEventListener('pointermove', onNotchMove);
      notchEl.removeEventListener('pointerup', onNotchUp);
      notchEl.removeEventListener('pointercancel', onNotchUp);
      notchEl.removeEventListener('keydown', onNotchKeyDown);
      backdropEl?.removeEventListener('click', onBackdropClick);
      if (gestureLayerEl) {
        gestureLayerEl.removeEventListener('pointerdown', onGestureDown);
        gestureLayerEl.removeEventListener('pointermove', onGestureMove);
        gestureLayerEl.removeEventListener('pointerup', handleCarouselPointerUp);
        gestureLayerEl.removeEventListener('pointercancel', handleCarouselPointerUp);
        gestureLayerEl.removeEventListener('wheel', onGestureWheel);
      }
      itemCleanups.forEach((fn) => fn());
    },
  };
}
