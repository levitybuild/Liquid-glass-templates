function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.0005 || Math.abs(state.vel) > 0.0005;
}

export function attachGlassSwitch(switchEl: HTMLElement, options: { travel?: number } = {}) {
  const knob = switchEl.querySelector<HTMLElement>('[data-lg-switch-knob]');
  if (!knob) return { setChecked: (_v: boolean) => {}, destroy: () => {} };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const travel = options.travel ?? 22;
  const pos = { v: switchEl.getAttribute('aria-checked') === 'true' ? 1 : 0, vel: 0 };
  const press = { v: 0, vel: 0 };

  let targetChecked = pos.v === 1;
  let down = false;
  let dragging = false;
  let startX = 0;
  let startPos = 0;
  let rafId = 0;
  let lastT = 0;

  const render = () => {
    const x = pos.v * travel;
    const scale = 1 + press.v * 0.28;
    const stretch = 1 + Math.min(0.18, Math.abs(pos.vel) * 0.04);
    knob.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${(scale * stretch).toFixed(4)}, ${scale.toFixed(4)})`;
    switchEl.dataset.lensing = press.v > 0.08 ? 'true' : 'false';
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const targetP = targetChecked ? 1 : 0;
    const a1 = dragging ? false : springStep(pos, targetP, dt, 15, 0.72);
    const inFlight = Math.abs(targetP - pos.v) > 0.03 || Math.abs(pos.vel) > 0.15;
    const targetPress = down || inFlight ? 1 : 0;
    const a2 = springStep(press, targetPress, dt, 16, 0.6);
    render();
    if (a1 || a2 || down) rafId = requestAnimationFrame(loop);
    else {
      rafId = 0;
      render();
    }
  };

  const kick = () => {
    if (reduced) {
      pos.v = targetChecked ? 1 : 0;
      press.v = 0;
      render();
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const commit = (checked: boolean, emit = true) => {
    targetChecked = checked;
    switchEl.setAttribute('aria-checked', String(checked));
    if (emit) {
      switchEl.dispatchEvent(new CustomEvent('lg:switch-change', { bubbles: true, detail: { checked } }));
    }
    kick();
  };

  const onPointerDown = (e: PointerEvent) => {
    if (switchEl.hasAttribute('disabled')) return;
    down = true;
    dragging = false;
    startX = e.clientX;
    startPos = pos.v;
    switchEl.setPointerCapture?.(e.pointerId);
    kick();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 4) dragging = true;
    if (dragging) {
      pos.v = Math.max(0, Math.min(1, startPos + dx / travel));
      render();
    }
  };

  const release = () => {
    if (!down) return;
    down = false;
    if (dragging) {
      dragging = false;
      commit(pos.v >= 0.5, true);
    } else {
      commit(!targetChecked, true);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      commit(!targetChecked, true);
    }
  };

  switchEl.addEventListener('pointerdown', onPointerDown);
  switchEl.addEventListener('pointermove', onPointerMove);
  switchEl.addEventListener('pointerup', release);
  switchEl.addEventListener('pointercancel', release);
  switchEl.addEventListener('keydown', onKeyDown);
  render();

  return {
    setChecked(v: boolean) {
      commit(Boolean(v), false);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      switchEl.removeEventListener('pointerdown', onPointerDown);
      switchEl.removeEventListener('pointermove', onPointerMove);
      switchEl.removeEventListener('pointerup', release);
      switchEl.removeEventListener('pointercancel', release);
      switchEl.removeEventListener('keydown', onKeyDown);
    },
  };
}
