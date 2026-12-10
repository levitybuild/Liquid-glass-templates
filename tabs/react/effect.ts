function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.01 || Math.abs(state.vel) > 0.01;
}

export function attachGlassTabsLens(tablistEl: HTMLElement) {
  const lens = tablistEl.querySelector<HTMLElement>('[data-lg-tabs-lens]');
  const tabs = () => Array.from(tablistEl.querySelectorAll<HTMLElement>('[role="tab"]'));
  if (!lens) return { select: (_tab: HTMLElement) => {}, destroy: () => {} };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sx = { v: 0, vel: 0 };
  const sw = { v: 0, vel: 0 };
  const scale = { v: 1, vel: 0 };

  let targetX = 0;
  let targetW = 0;
  let targetScale = 1;
  let rafId = 0;
  let lastT = 0;
  let initialized = false;

  const measureTab = (tab: HTMLElement | undefined) => {
    if (!tab) return null;
    return { x: tab.offsetLeft, w: tab.offsetWidth };
  };

  const apply = () => {
    const speed = Math.min(0.12, Math.abs(sx.vel) * 0.00018);
    const stretchX = 1 + speed;
    const swellY = (1 + speed * 0.55) * scale.v;
    lens.style.width = `${Math.max(0, sw.v).toFixed(2)}px`;
    lens.style.transform = `translate3d(${sx.v.toFixed(2)}px, 0, 0) scale(${stretchX.toFixed(4)}, ${swellY.toFixed(4)})`;
    lens.dataset.moving = Math.abs(sx.vel) > 12 ? 'true' : 'false';
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const a1 = springStep(sx, targetX, dt, 16, 0.74);
    const a2 = springStep(sw, targetW, dt, 18, 0.76);
    targetScale = Math.abs(targetX - sx.v) > 2 ? 1.07 : 1;
    const a3 = springStep(scale, targetScale, dt, 22, 0.58);
    apply();
    if (a1 || a2 || a3) rafId = requestAnimationFrame(loop);
    else {
      rafId = 0;
      lens.dataset.moving = 'false';
    }
  };

  const syncTo = (tab: HTMLElement | undefined, instant = false) => {
    const m = measureTab(tab);
    if (!m) return;
    targetX = m.x;
    targetW = m.w;
    if (!initialized || instant || reduced) {
      initialized = true;
      sx.v = m.x;
      sx.vel = 0;
      sw.v = m.w;
      sw.vel = 0;
      scale.v = 1;
      scale.vel = 0;
      apply();
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const selected = tabs().find((t) => t.getAttribute('aria-selected') === 'true') || tabs()[0];
  syncTo(selected, true);

  const onResize = () => {
    const cur = tabs().find((t) => t.getAttribute('aria-selected') === 'true');
    syncTo(cur, true);
  };
  window.addEventListener('resize', onResize);

  return {
    select(tab: HTMLElement) {
      tabs().forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      syncTo(tab, false);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    },
  };
}
