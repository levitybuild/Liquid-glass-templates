function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.0005 || Math.abs(state.vel) > 0.0005;
}

export function attachGlassSlider(
  sliderEl: HTMLElement,
  options: { min?: number; max?: number; value?: number } = {},
) {
  const track = sliderEl.querySelector<HTMLElement>('[data-lg-slider-track]');
  const fill = sliderEl.querySelector<HTMLElement>('[data-lg-slider-fill]');
  const thumb = sliderEl.querySelector<HTMLElement>('[data-lg-slider-thumb]');
  if (!track || !thumb) return { setValue: (_v: number) => {}, destroy: () => {} };

  const min = Number(options.min ?? sliderEl.getAttribute('aria-valuemin') ?? 0);
  const max = Number(options.max ?? sliderEl.getAttribute('aria-valuemax') ?? 100);
  const initial = Number(options.value ?? sliderEl.getAttribute('aria-valuenow') ?? 50);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const press = { v: 0, vel: 0 };
  const velStretch = { v: 0, vel: 0 };

  let value = initial;
  let down = false;
  let targetStretch = 0;
  let lastX = 0;
  let lastMoveT = 0;
  let rafId = 0;
  let lastT = 0;

  const pct = () => Math.max(0, Math.min(1, (value - min) / Math.max(1e-6, max - min)));

  const render = () => {
    const p = pct();
    const w = track.clientWidth;
    const x = p * w;
    const scaleY = 1 + press.v * 0.24;
    const scaleX = (1 + press.v * 0.34) * (1 + Math.abs(velStretch.v));
    if (fill) fill.style.width = `${(p * 100).toFixed(2)}%`;
    thumb.style.transform = `translate3d(${x.toFixed(2)}px, -50%, 0) translateX(-50%) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
    sliderEl.dataset.lensing = press.v > 0.08 ? 'true' : 'false';
    sliderEl.setAttribute('aria-valuenow', String(Math.round(value)));
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    targetStretch *= 0.84;
    const a1 = springStep(press, down ? 1 : 0, dt, 18, 0.62);
    const a2 = springStep(velStretch, targetStretch, dt, 22, 0.65);
    render();
    if (a1 || a2 || down || Math.abs(targetStretch) > 0.002) rafId = requestAnimationFrame(loop);
    else rafId = 0;
  };

  const kick = () => {
    if (reduced) {
      press.v = 0;
      velStretch.v = 0;
      render();
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const updateFromClientX = (clientX: number) => {
    const rect = track.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const next = Math.round(min + p * (max - min));
    if (next !== value) {
      value = next;
      sliderEl.dispatchEvent(new CustomEvent('lg:slider-change', { bubbles: true, detail: { value } }));
    }
    render();
  };

  const onPointerDown = (e: PointerEvent) => {
    down = true;
    lastX = e.clientX;
    lastMoveT = performance.now();
    sliderEl.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
    kick();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!down) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastMoveT);
    const speed = Math.abs(e.clientX - lastX) / dt;
    targetStretch = Math.min(0.28, speed * 0.22);
    lastX = e.clientX;
    lastMoveT = now;
    updateFromClientX(e.clientX);
    kick();
  };

  const release = () => {
    if (!down) return;
    down = false;
    targetStretch = 0;
    kick();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    let next = value;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(max, value + 2);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(min, value - 2);
    else return;
    e.preventDefault();
    value = next;
    sliderEl.dispatchEvent(new CustomEvent('lg:slider-change', { bubbles: true, detail: { value } }));
    render();
  };

  sliderEl.addEventListener('pointerdown', onPointerDown);
  sliderEl.addEventListener('pointermove', onPointerMove);
  sliderEl.addEventListener('pointerup', release);
  sliderEl.addEventListener('pointercancel', release);
  sliderEl.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', render);
  render();

  return {
    setValue(v: number) {
      value = Math.max(min, Math.min(max, v));
      render();
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      sliderEl.removeEventListener('pointerdown', onPointerDown);
      sliderEl.removeEventListener('pointermove', onPointerMove);
      sliderEl.removeEventListener('pointerup', release);
      sliderEl.removeEventListener('pointercancel', release);
      sliderEl.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', render);
    },
  };
}
