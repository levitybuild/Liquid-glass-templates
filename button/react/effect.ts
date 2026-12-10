export interface PullConfig {
  smallUntil: number;
  resistance: number;
  maxDrag: number;
  stretchScale: number;
  pressScale: number;
  omega: number;
  zeta: number;
}

export const PULL_CONFIG: PullConfig = {
  smallUntil: 72,
  resistance: 0.55,
  maxDrag: 26,
  stretchScale: 0.14,
  pressScale: 0.965,
  omega: 20,
  zeta: 0.52,
};

function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.0005 || Math.abs(state.vel) > 0.0005;
}

export function attachGlassPull(el: HTMLElement, config: Partial<PullConfig> = {}): () => void {
  const cfg = { ...PULL_CONFIG, ...config };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.setAttribute('data-lg-pull', '');

  const sx = { v: 0, vel: 0 };
  const sy = { v: 0, vel: 0 };
  const ss = { v: 1, vel: 0 };
  let targetX = 0;
  let targetY = 0;
  let targetScale = 1;
  let dragging = false;
  let originX = 0;
  let originY = 0;
  let rafId = 0;
  let lastT = 0;

  const applyTransform = () => {
    const dist = Math.hypot(sx.v, sy.v);
    const stretch = 1 + Math.min(dist / 90, 0.22) * (cfg.stretchScale / 0.14);
    const thin = 1 / Math.sqrt(stretch);
    const angle = dist > 0.4 ? Math.atan2(sy.v, sx.v) : 0;
    const deg = (angle * 180) / Math.PI;
    el.style.transform =
      dist > 0.15
        ? `translate3d(${sx.v.toFixed(2)}px, ${sy.v.toFixed(2)}px, 0) rotate(${deg.toFixed(2)}deg) scale(${(stretch * ss.v).toFixed(4)}, ${(thin * ss.v).toFixed(4)}) rotate(${(-deg).toFixed(2)}deg)`
        : `scale(${ss.v.toFixed(4)})`;
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const a1 = springStep(sx, targetX, dt, cfg.omega, cfg.zeta);
    const a2 = springStep(sy, targetY, dt, cfg.omega, cfg.zeta);
    const a3 = springStep(ss, targetScale, dt, 26, 0.62);
    applyTransform();
    if (a1 || a2 || a3 || dragging) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = 0;
      el.style.transform = '';
    }
  };

  const kick = () => {
    if (!rafId && !reduced) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const updatePointerSpot = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
    el.style.setProperty('--lg-px', `${x.toFixed(1)}%`);
    el.style.setProperty('--lg-py', `${y.toFixed(1)}%`);
  };

  const onPointerMove = (e: PointerEvent) => {
    updatePointerSpot(e);
    if (!dragging || reduced) return;
    const dx = e.clientX - originX;
    const dy = e.clientY - originY;
    const d = Math.hypot(dx, dy);
    const sizeFactor = Math.min(1, cfg.smallUntil / Math.max(cfg.smallUntil, el.offsetWidth * 0.45));
    const pullD = cfg.maxDrag * (1 - Math.exp(-(d * cfg.resistance * sizeFactor) / cfg.maxDrag));
    targetX = d > 0.1 ? (dx / d) * pullD : 0;
    targetY = d > 0.1 ? (dy / d) * pullD : 0;
    kick();
  };

  const onPointerDown = (e: PointerEvent) => {
    if ((el as HTMLButtonElement).disabled) return;
    dragging = true;
    originX = e.clientX;
    originY = e.clientY;
    targetScale = cfg.pressScale;
    el.setPointerCapture?.(e.pointerId);
    updatePointerSpot(e);
    kick();
  };

  const release = () => {
    if (!dragging) return;
    dragging = false;
    targetX = 0;
    targetY = 0;
    targetScale = 1;
    kick();
  };

  el.addEventListener('pointermove', onPointerMove);
  el.addEventListener('pointerdown', onPointerDown);
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    el.removeEventListener('pointermove', onPointerMove);
    el.removeEventListener('pointerdown', onPointerDown);
    el.removeEventListener('pointerup', release);
    el.removeEventListener('pointercancel', release);
    el.style.transform = '';
    el.removeAttribute('data-lg-pull');
  };
}
