function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.0005 || Math.abs(state.vel) > 0.0005;
}

export function attachGlassCheckbox(el: HTMLElement) {
  const cap = el.querySelector<HTMLElement>('[data-lg-checkbox-cap]');
  const path = el.querySelector<SVGPathElement>('[data-lg-checkbox-tick]');
  if (!cap || !path) return { setChecked: (_v: boolean) => {}, destroy: () => {} };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const len = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 22;
  path.style.strokeDasharray = `${len}`;

  let checked = el.getAttribute('aria-checked') === 'true';
  let down = false;
  const swell = { v: 1, vel: 0 };
  const draw = { v: checked ? 1 : 0, vel: 0 };
  let rafId = 0;
  let lastT = 0;

  const render = () => {
    cap.style.transform = `scale(${swell.v.toFixed(4)})`;
    el.dataset.lensing = down || swell.v > 1.03 ? 'true' : 'false';
    const d = Math.max(0, Math.min(1, draw.v));
    path.style.strokeDashoffset = `${((1 - d) * len).toFixed(2)}`;
    path.style.opacity = String(Math.min(1, d * 4));
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const a1 = springStep(swell, down ? 1.24 : 1, dt, 22, 0.55);
    const a2 = springStep(draw, checked ? 1 : 0, dt, 26, 0.68);
    render();
    if (a1 || a2 || down) rafId = requestAnimationFrame(loop);
    else rafId = 0;
  };

  const kick = () => {
    if (reduced) {
      swell.v = 1;
      draw.v = checked ? 1 : 0;
      render();
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const toggle = () => {
    checked = !checked;
    el.setAttribute('aria-checked', String(checked));
    el.dispatchEvent(new CustomEvent('lg:checkbox-change', { bubbles: true, detail: { checked } }));
    kick();
  };

  const onPointerDown = (e: PointerEvent) => {
    down = true;
    el.setPointerCapture?.(e.pointerId);
    kick();
  };

  const onPointerUp = () => {
    if (!down) return;
    down = false;
    toggle();
  };

  const onPointerCancel = () => {
    down = false;
    kick();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  };

  el.addEventListener('pointerdown', onPointerDown);
  el.addEventListener('pointerup', onPointerUp);
  el.addEventListener('pointercancel', onPointerCancel);
  el.addEventListener('keydown', onKeyDown);
  render();

  return {
    setChecked(v: boolean) {
      checked = Boolean(v);
      el.setAttribute('aria-checked', String(checked));
      kick();
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerCancel);
      el.removeEventListener('keydown', onKeyDown);
    },
  };
}
