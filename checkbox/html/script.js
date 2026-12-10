import { attachGlassCheckbox } from './effect.js';

export function initGlassCheckboxes(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-checkbox]').forEach((el) => {
    const ctrl = attachGlassCheckbox(el);
    cleanups.push(() => ctrl.destroy());
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassCheckboxes());
} else {
  initGlassCheckboxes();
}
