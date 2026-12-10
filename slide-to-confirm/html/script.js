import { attachGlassSlideToConfirm } from './effect.js';

const root = document.querySelector('[data-glass-slide-root]');
const resetBtn = document.querySelector('[data-slide-reset]');

if (root) {
  const ctrl = attachGlassSlideToConfirm(root, {
    onConfirm: () => new Promise((resolve) => setTimeout(resolve, 750)),
    resetAfter: 2400,
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => ctrl.unlock());
  }

  window.addEventListener('beforeunload', () => ctrl.destroy());
}
