function springStep(state: { v: number; vel: number }, target: number, dt: number, omega: number, zeta: number) {
  const f = omega * omega;
  const c = 2 * zeta * omega;
  const a = f * (target - state.v) - c * state.vel;
  state.vel += a * dt;
  state.v += state.vel * dt;
  return Math.abs(target - state.v) > 0.001 || Math.abs(state.vel) > 0.001;
}

export function attachGlassInput(wrapEl: HTMLElement) {
  const field = wrapEl.querySelector<HTMLInputElement>('[data-lg-input]');
  const clearBtn = wrapEl.querySelector<HTMLButtonElement>('[data-lg-input-clear]');
  if (!field) return { shake: () => {}, destroy: () => {} };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clearScale = { v: field.value.length > 0 ? 1 : 0, vel: 0 };
  const shakeX = { v: 0, vel: 0 };
  let targetClear = field.value.length > 0 ? 1 : 0;
  let rafId = 0;
  let lastT = 0;

  const render = () => {
    wrapEl.style.transform = Math.abs(shakeX.v) > 0.05 ? `translate3d(${shakeX.v.toFixed(2)}px, 0, 0)` : '';
    if (clearBtn) {
      const s = Math.max(0, clearScale.v);
      clearBtn.style.transform = `scale(${s.toFixed(4)}) translateX(${((1 - s) * 10).toFixed(2)}px)`;
      clearBtn.style.opacity = String(Math.min(1, s * 1.4));
      clearBtn.style.pointerEvents = targetClear > 0.5 ? 'auto' : 'none';
    }
  };

  const loop = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastT) / 1000));
    lastT = now;
    const a1 = clearBtn ? springStep(clearScale, targetClear, dt, 24, 0.62) : false;
    const a2 = springStep(shakeX, 0, dt, 38, 0.24);
    render();
    if (a1 || a2) rafId = requestAnimationFrame(loop);
    else rafId = 0;
  };

  const kick = () => {
    if (reduced) {
      clearScale.v = targetClear;
      shakeX.v = 0;
      render();
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const onInput = () => {
    targetClear = field.value.length > 0 ? 1 : 0;
    wrapEl.dataset.invalid = 'false';
    kick();
  };

  const onClear = () => {
    field.value = '';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.focus();
  };

  field.addEventListener('input', onInput);
  clearBtn?.addEventListener('click', onClear);
  render();

  return {
    shake() {
      wrapEl.dataset.invalid = 'true';
      shakeX.vel = 320;
      kick();
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      field.removeEventListener('input', onInput);
      clearBtn?.removeEventListener('click', onClear);
    },
  };
}
