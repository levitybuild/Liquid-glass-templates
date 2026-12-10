import { attachActionDroplet } from './effect.js';

export function initActionButtons(root = document) {
  const cleanups = [];
  root.querySelectorAll('[data-lg-action]').forEach((el) => {
    const pill = el.querySelector('[data-lg-pill]');
    const label = el.querySelector('[data-lg-label]');
    const ctrl = attachActionDroplet(el);

    const onClick = () => {
      if (el.dataset.state !== 'idle') return;
      ctrl.setState('pending');
      if (label) label.textContent = 'Deploying...';
      setTimeout(() => {
        ctrl.setState('success');
        if (label) label.textContent = 'Deployed';
        setTimeout(() => {
          ctrl.setState('idle');
          if (label) label.textContent = 'Deploy Release';
        }, 1600);
      }, 1100);
    };

    pill?.addEventListener('click', onClick);
    cleanups.push(() => {
      pill?.removeEventListener('click', onClick);
      ctrl.destroy();
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initActionButtons());
} else {
  initActionButtons();
}
