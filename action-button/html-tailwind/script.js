import { attachGlassActionButton } from './effect.js';

const btn = document.querySelector('[data-glass-action]');
const resetBtn = document.querySelector('[data-action-reset]');

if (btn) {
  const ctrl = attachGlassActionButton(btn, {
    material: btn.dataset.material || 'tinted',
    onAction: () => new Promise((resolve) => setTimeout(resolve, 1400)),
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => ctrl.reset());
  }

  window.addEventListener('beforeunload', () => ctrl.destroy());
}
