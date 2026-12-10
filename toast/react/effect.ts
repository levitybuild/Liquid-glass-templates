function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.001 || Math.abs(state.vel) > 0.001;
}

export function attachGlassToastStack(
  stackEl: HTMLElement,
  options: { collapsedOffset?: number; expandedGap?: number } = {},
) {
  const collapsedOffset = options.collapsedOffset ?? 10;
  const expandedGap = options.expandedGap ?? 74;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const expand = { v: 0, vel: 0 };
  let targetExpand = 0;
  let pinned = false;
  let rafId = 0;
  let lastT = 0;

  const items = () => Array.from(stackEl.querySelectorAll<HTMLElement>('[data-lg-toast-item]'));

  const render = () => {
    const list = items();
    const e = Math.max(0, expand.v);
    list.forEach((item, idx) => {
      const yCollapsed = idx * collapsedOffset;
      const yExpanded = idx * expandedGap;
      const y = yCollapsed + (yExpanded - yCollapsed) * e;
      const s = 1 - idx * 0.045 * (1 - e);
      const opacity = Math.max(0, 1 - idx * 0.18 * (1 - e));
      item.style.zIndex = String(list.length - idx);
      item.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      item.style.opacity = opacity.toFixed(3);
    });
    const lastIdx = Math.max(0, list.length - 1);
    const totalH = 64 + lastIdx * (collapsedOffset + (expandedGap - collapsedOffset) * e);
    stackEl.style.height = `${Math.round(totalH)}px`;
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const active = springStep(expand, targetExpand, dt, 18, 0.72);
    render();
    if (active) rafId = requestAnimationFrame(loop);
    else rafId = 0;
  };

  const kick = () => {
    if (reduced) {
      expand.v = targetExpand;
      render();
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const onEnter = () => {
    targetExpand = 1;
    kick();
  };

  const onLeave = () => {
    if (!pinned) {
      targetExpand = 0;
      kick();
    }
  };

  stackEl.addEventListener('pointerenter', onEnter);
  stackEl.addEventListener('pointerleave', onLeave);
  render();

  return {
    setExpanded(v: boolean) {
      pinned = Boolean(v);
      targetExpand = pinned ? 1 : 0;
      kick();
    },
    refresh() {
      render();
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      stackEl.removeEventListener('pointerenter', onEnter);
      stackEl.removeEventListener('pointerleave', onLeave);
    },
  };
}
