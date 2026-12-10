export interface SlidePhysicsConfig {
  bulge?: number;
  neckSlope?: number;
  membrane?: { omega: number; zeta: number };
  tail?: { omega: number; zeta: number };
  flickSpeed?: number;
  flickFrom?: number;
  threshold?: number;
}

export const SLIDE_PHYSICS = {
  bulge: 0.043,
  neckSlope: 0.2,
  membrane: { omega: 24, zeta: 0.32 },
  tail: { omega: 17, zeta: 0.8 },
  flickSpeed: 0.6,
  flickFrom: 0.5,
  threshold: 0.86,
};

function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.0005 || Math.abs(state.vel) > 0.0005;
}

export function attachSlidePhysics(trackEl: HTMLElement, options: SlidePhysicsConfig = {}) {
  const knob = trackEl.querySelector<HTMLElement>('[data-lg-slide-knob]');
  const fill = trackEl.querySelector<HTMLElement>('[data-lg-slide-fill]');
  const neck = trackEl.querySelector<HTMLElement>('[data-lg-slide-neck]');
  if (!knob) return { reset: () => {}, destroy: () => {} };

  const cfg = { ...SLIDE_PHYSICS, ...options };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const progress = { v: 0, vel: 0 };
  const tail = { v: 0, vel: 0 };
  const bulge = { v: 0, vel: 0 };
  const scale = { v: 1, vel: 0 };

  let targetP = 0;
  let targetBulge = 0;
  let targetScale = 1;
  let dragging = false;
  let confirmed = false;
  let startX = 0;
  let lastX = 0;
  let lastMoveT = 0;
  let velocityPxPerMs = 0;
  let rafId = 0;
  let lastT = 0;

  const maxTravel = () => Math.max(1, trackEl.clientWidth - knob.offsetWidth - 8);

  const render = () => {
    const travel = maxTravel();
    const px = progress.v * travel;
    const stretch = 1 + Math.min(0.22, Math.abs(progress.v - tail.v) * 1.4);
    const thin = 1 / Math.sqrt(stretch);
    knob.style.transform = `translate3d(${px.toFixed(2)}px, 0, 0) scale(${(stretch * scale.v).toFixed(4)}, ${(thin * scale.v).toFixed(4)})`;
    if (fill) fill.style.width = `${(px + knob.offsetWidth + 4).toFixed(1)}px`;
    if (neck) {
      const gap = Math.max(0, (progress.v - tail.v) * travel);
      neck.style.width = `${(gap * (1 + cfg.neckSlope)).toFixed(1)}px`;
      neck.style.transform = `translate3d(${(tail.v * travel + knob.offsetWidth * 0.5).toFixed(2)}px, 0, 0)`;
      neck.style.opacity = gap > 2 ? String(Math.min(1, gap / 18)) : '0';
    }
    trackEl.style.transform = bulge.v > 0.001 ? `scaleX(${(1 + bulge.v).toFixed(4)}) scaleY(${(1 - bulge.v * 0.45).toFixed(4)})` : '';
    trackEl.setAttribute('aria-valuenow', String(Math.round(progress.v * 100)));
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const a1 = dragging
      ? ((progress.v = targetP), false)
      : springStep(progress, targetP, dt, 18, 0.72);
    const a2 = springStep(tail, progress.v, dt, cfg.tail.omega, cfg.tail.zeta);
    const a3 = springStep(bulge, targetBulge, dt, cfg.membrane.omega, cfg.membrane.zeta);
    const a4 = springStep(scale, targetScale, dt, 24, 0.65);
    if (!dragging && bulge.v > cfg.bulge * 0.85) targetBulge = 0;
    render();
    if (a1 || a2 || a3 || a4 || dragging) rafId = requestAnimationFrame(loop);
    else rafId = 0;
  };

  const kick = () => {
    if (reduced) {
      progress.v = targetP;
      tail.v = targetP;
      bulge.v = 0;
      scale.v = targetScale;
      render();
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const emit = (type: string, detail: Record<string, unknown> = {}) => {
    trackEl.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
  };

  const onPointerDown = (e: PointerEvent) => {
    if (confirmed) return;
    dragging = true;
    startX = e.clientX - progress.v * maxTravel();
    lastX = e.clientX;
    lastMoveT = performance.now();
    velocityPxPerMs = 0;
    targetScale = 1.08;
    knob.setPointerCapture?.(e.pointerId);
    trackEl.dataset.dragging = 'true';
    kick();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastMoveT);
    velocityPxPerMs = (e.clientX - lastX) / dt;
    lastX = e.clientX;
    lastMoveT = now;

    const raw = (e.clientX - startX) / maxTravel();
    if (raw > 1) {
      targetBulge = Math.min(cfg.bulge, (raw - 1) * 0.25);
      targetP = 1;
    } else {
      targetBulge = 0;
      targetP = Math.max(0, raw);
    }
    emit('lg:slide-progress', { progress: targetP });
  };

  const release = () => {
    if (!dragging) return;
    dragging = false;
    delete trackEl.dataset.dragging;
    const flicked = velocityPxPerMs >= cfg.flickSpeed && targetP >= cfg.flickFrom;
    if (targetP >= cfg.threshold || flicked) {
      confirmed = true;
      targetP = 1;
      targetBulge = cfg.bulge;
      targetScale = 1;
      trackEl.dataset.confirmed = 'true';
      emit('lg:slide-confirm');
    } else {
      targetP = 0;
      targetBulge = 0;
      targetScale = 1;
      emit('lg:slide-cancel');
    }
    kick();
  };

  knob.addEventListener('pointerdown', onPointerDown);
  knob.addEventListener('pointermove', onPointerMove);
  knob.addEventListener('pointerup', release);
  knob.addEventListener('pointercancel', release);

  return {
    reset() {
      confirmed = false;
      delete trackEl.dataset.confirmed;
      targetP = 0;
      targetBulge = 0;
      targetScale = 1;
      kick();
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      knob.removeEventListener('pointerdown', onPointerDown);
      knob.removeEventListener('pointermove', onPointerMove);
      knob.removeEventListener('pointerup', release);
      knob.removeEventListener('pointercancel', release);
    },
  };
}
