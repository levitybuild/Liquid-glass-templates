import { attachGlassSlider } from './effect.js';

export function initGlassSliders(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-slider]').forEach((el) => {
    const out = el.parentElement?.querySelector('[data-lg-slider-value]');
    const ctrl = attachGlassSlider(el);
    const onChange = (e) => {
      if (out) out.textContent = `${e.detail.value}%`;
    };
    el.addEventListener('lg:slider-change', onChange);
    cleanups.push(() => {
      el.removeEventListener('lg:slider-change', onChange);
      ctrl.destroy();
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassSliders());
} else {
  initGlassSliders();
}
