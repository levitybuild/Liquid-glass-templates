import { attachGlassInput } from './effect.js';

export function initGlassInputs(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-input-wrap]').forEach((wrap) => {
    const ctrl = attachGlassInput(wrap);
    const validateBtn = wrap.parentElement?.querySelector('[data-lg-input-validate]');
    const onValidate = () => ctrl.shake();
    validateBtn?.addEventListener('click', onValidate);
    cleanups.push(() => {
      validateBtn?.removeEventListener('click', onValidate);
      ctrl.destroy();
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassInputs());
} else {
  initGlassInputs();
}
