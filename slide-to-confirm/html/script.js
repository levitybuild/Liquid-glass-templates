import { attachSlidePhysics } from './effect.js';

export function initSlideToConfirm(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-slide-track]').forEach((track) => {
    const label = track.querySelector('[data-lg-slide-label]');
    const ctrl = attachSlidePhysics(track);
    let timer = 0;

    const onConfirm = () => {
      if (label) label.textContent = 'Authorized';
      clearTimeout(timer);
      timer = setTimeout(() => {
        ctrl.reset();
        if (label) label.textContent = 'Slide to authorize';
      }, 1500);
    };

    track.addEventListener('lg:slide-confirm', onConfirm);
    cleanups.push(() => {
      clearTimeout(timer);
      track.removeEventListener('lg:slide-confirm', onConfirm);
      ctrl.destroy();
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initSlideToConfirm());
} else {
  initSlideToConfirm();
}
