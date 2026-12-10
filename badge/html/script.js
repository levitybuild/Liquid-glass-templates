import { attachGlassBadgeShimmer } from './effect.js';

export function initGlassBadges(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-badge]').forEach((el) => {
    cleanups.push(attachGlassBadgeShimmer(el));
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassBadges());
} else {
  initGlassBadges();
}
