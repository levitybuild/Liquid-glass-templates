import { attachGlassTabs } from './effect.js';

const DISTANCE = { day: 8.4, week: 52.1, month: 214, year: 2480 };
const track = document.querySelector('[data-glass-tabs]');
const valueEl = document.querySelector('[data-tabs-value]');
const periodEl = document.querySelector('[data-tabs-period]');

if (track) {
  let shown = DISTANCE.week;
  let raf = 0;

  const animateNumber = (target) => {
    cancelAnimationFrame(raf);
    const start = shown;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / 360);
      const ease = 1 - Math.pow(1 - p, 3);
      shown = start + (target - start) * ease;
      if (valueEl) {
        valueEl.textContent = target % 1 !== 0 ? shown.toFixed(1) : Math.round(shown).toLocaleString('en-US');
      }
      if (p < 1) raf = requestAnimationFrame(tick);
      else shown = target;
    };
    raf = requestAnimationFrame(tick);
  };

  const ctrl = attachGlassTabs(track, {
    activeClasses: ['text-neutral-900', 'dark:text-white'],
    inactiveClasses: ['text-neutral-500', 'hover:text-neutral-900', 'dark:text-neutral-400', 'dark:hover:text-white'],
    highlightClass: 'absolute inset-0 rounded-full bg-white dark:bg-neutral-700',
    onValueChange(val) {
      if (periodEl) periodEl.textContent = val;
      if (val in DISTANCE) animateNumber(DISTANCE[val]);
    },
  });

  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(raf);
    ctrl.destroy();
  });
}
