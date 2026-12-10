import { attachGlassPull } from './effect.js';

export function initGlassButtons(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-glass-button]').forEach((btn) => {
    cleanups.push(attachGlassPull(btn));
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassButtons());
} else {
  initGlassButtons();
}
