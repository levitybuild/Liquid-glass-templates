import { attachGlassToastStack } from './effect.js';

export function initGlassToastStacks(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-toast-demo]').forEach((wrap) => {
    const stack = wrap.querySelector('[data-lg-toast-stack]');
    const toggleBtn = wrap.querySelector('[data-lg-toast-toggle]');
    if (!stack) return;
    const ctrl = attachGlassToastStack(stack);
    let open = false;
    const onToggle = () => {
      open = !open;
      ctrl.setExpanded(open);
    };
    toggleBtn?.addEventListener('click', onToggle);
    cleanups.push(() => {
      toggleBtn?.removeEventListener('click', onToggle);
      ctrl.destroy();
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassToastStacks());
} else {
  initGlassToastStacks();
}
