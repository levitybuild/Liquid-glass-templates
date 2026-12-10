function springStep(state, target, dt, omega, zeta) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.01 || Math.abs(state.vel) > 0.01;
}

/**
 * Spring-traveling refracting glass lens across [role="tab"] children inside [data-lg-tabs].
 * Isolated optical controller with zero UI markup assumptions.
 */
export function attachGlassTabsLens(tablistEl) {
  const lens = tablistEl.querySelector('[data-lg-tabs-lens]');
  const tabs = () => Array.from(tablistEl.querySelectorAll('[role="tab"]'));
  if (!lens) return { select: () => {}, destroy: () => {} };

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

  const measureTab = (tab) => {
    if (!tab) return null;
    const x = tab.offsetLeft;
    const w = tab.offsetWidth;
    return { x, w };
  };

  const apply = () => {
    const speed = Math.min(0.12, Math.abs(sx.vel) * 0.00018);
    const stretchX = 1 + speed;
    const swellY = (1 + speed * 0.55) * scale.v;
    lens.style.width = `${Math.max(0, sw.v).toFixed(2)}px`;
    lens.style.transform = `translate3d(${sx.v.toFixed(2)}px, 0, 0) scale(${stretchX.toFixed(4)}, ${swellY.toFixed(4)})`;
    lens.dataset.moving = Math.abs(sx.vel) > 12 ? 'true' : 'false';
  };

  const loop = (now) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const a1 = springStep(sx, targetX, dt, 16, 0.74);
    const a2 = springStep(sw, targetW, dt, 18, 0.76);
    const moving = Math.abs(targetX - sx.v) > 2;
    targetScale = moving ? 1.07 : 1;
    const a3 = springStep(scale, targetScale, dt, 22, 0.58);
    apply();
    if (a1 || a2 || a3) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = 0;
      lens.dataset.moving = 'false';
    }
  };

  const syncTo = (tab, instant = false) => {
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
    select(tab) {
      tabs().forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      syncTo(tab, false);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    },
  };
}
