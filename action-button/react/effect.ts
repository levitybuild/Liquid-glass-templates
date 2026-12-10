export interface ActionDropletOptions {
  separation?: number;
  outSpring?: { omega: number; zeta: number };
  inSpring?: { omega: number; zeta: number };
}

function springStep(
  state: { v: number; vel: number },
  target: number,
  dt: number,
  omega: number,
  zeta: number,
) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.001 || Math.abs(state.vel) > 0.001;
}

export function attachActionDroplet(rootEl: HTMLElement, options: ActionDropletOptions = {}) {
  const droplet = rootEl.querySelector<HTMLElement>('[data-lg-droplet]');
  const pill = rootEl.querySelector<HTMLElement>('[data-lg-pill]');
  if (!droplet || !pill) {
    return { setState: () => {}, destroy: () => {} };
  }

  const cfg = {
    separation: options.separation ?? 52,
    outSpring: options.outSpring ?? { omega: 26, zeta: 0.72 },
    inSpring: options.inSpring ?? { omega: 22, zeta: 0.65 },
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offset = { v: 0, vel: 0 };
  const scale = { v: 1, vel: 0 };
  let targetOffset = 0;
  let targetScale = 1;
  let rafId = 0;
  let lastT = 0;

  const apply = () => {
    droplet.style.transform = `translate3d(${offset.v.toFixed(2)}px, 0, 0) scale(${scale.v.toFixed(4)})`;
    pill.style.transform = `scale(${(1 - Math.abs(offset.v) * 0.0005).toFixed(4)})`;
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const sp = targetOffset > 0 ? cfg.outSpring : cfg.inSpring;
    const a1 = springStep(offset, targetOffset, dt, sp.omega, sp.zeta);
    const a2 = springStep(scale, targetScale, dt, 24, 0.7);
    apply();
    if (a1 || a2) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = 0;
    }
  };

  const animateTo = (nextOffset: number, nextScale: number) => {
    targetOffset = nextOffset;
    targetScale = nextScale;
    if (reduced) {
      offset.v = nextOffset;
      scale.v = nextScale;
      apply();
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const setState = (state: 'idle' | 'pending' | 'success') => {
    rootEl.dataset.state = state;
    if (state === 'pending') animateTo(cfg.separation, 1);
    else if (state === 'success') animateTo(0, 0.78);
    else animateTo(0, 1);
  };

  return {
    setState,
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      droplet.style.transform = '';
      pill.style.transform = '';
    },
  };
}
