import { attachGlassCard } from './effect.js';

export function initGlassCards(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-card]').forEach((card) => {
    cleanups.push(attachGlassCard(card));
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassCards());
} else {
  initGlassCards();
}
