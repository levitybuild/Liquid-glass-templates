import { attachGlassSwitch } from './effect.js';

export function initGlassSwitches(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-switch]').forEach((el) => {
    const caption = el.parentElement?.querySelector('[data-lg-switch-caption]');
    const ctrl = attachGlassSwitch(el);
    const onChange = (e) => {
      if (caption) caption.textContent = e.detail.checked ? 'On' : 'Off';
    };
    el.addEventListener('lg:switch-change', onChange);
    cleanups.push(() => {
      el.removeEventListener('lg:switch-change', onChange);
      ctrl.destroy();
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassSwitches());
} else {
  initGlassSwitches();
}
