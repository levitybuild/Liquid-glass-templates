import { attachGlassTabsLens } from './effect.js';

export function initGlassTabs(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-tabs]').forEach((tablist) => {
    const ctrl = attachGlassTabsLens(tablist);
    const onClick = (e) => {
      const tab = e.target.closest('[role="tab"]');
      if (tab && tablist.contains(tab)) ctrl.select(tab);
    };
    tablist.addEventListener('click', onClick);
    cleanups.push(() => {
      tablist.removeEventListener('click', onClick);
      ctrl.destroy();
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initGlassTabs());
} else {
  initGlassTabs();
}
