function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.001 || Math.abs(state.vel) > 0.001;
}

export function attachGlassCard(cardEl: HTMLElement, options: { maxTilt?: number } = {}) {
  const maxTilt = options.maxTilt ?? 4.2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rx = { v: 0, vel: 0 };
  const ry = { v: 0, vel: 0 };
  let targetRx = 0;
  let targetRy = 0;
  let rafId = 0;
  let lastT = 0;

  const render = () => {
    cardEl.style.transform = `perspective(900px) rotateX(${rx.v.toFixed(3)}deg) rotateY(${ry.v.toFixed(3)}deg)`;
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const a1 = springStep(rx, targetRx, dt, 16, 0.72);
    const a2 = springStep(ry, targetRy, dt, 16, 0.72);
    render();
    if (a1 || a2) rafId = requestAnimationFrame(loop);
    else {
      rafId = 0;
      if (targetRx === 0 && targetRy === 0) cardEl.style.transform = '';
    }
  };

  const kick = () => {
    if (reduced) return;
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = cardEl.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    cardEl.style.setProperty('--lg-px', `${(nx * 100).toFixed(1)}%`);
    cardEl.style.setProperty('--lg-py', `${(ny * 100).toFixed(1)}%`);
    targetRy = (nx - 0.5) * 2 * maxTilt;
    targetRx = -(ny - 0.5) * 2 * maxTilt;
    kick();
  };

  const onPointerLeave = () => {
    targetRx = 0;
    targetRy = 0;
    kick();
  };

  cardEl.addEventListener('pointermove', onPointerMove);
  cardEl.addEventListener('pointerleave', onPointerLeave);

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    cardEl.removeEventListener('pointermove', onPointerMove);
    cardEl.removeEventListener('pointerleave', onPointerLeave);
    cardEl.style.transform = '';
  };
}
