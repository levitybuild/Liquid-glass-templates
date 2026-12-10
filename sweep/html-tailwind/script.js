import { gatherPage, PALETTE_SETS, sweepFrom, sweepPage } from './effect.js';

export function initSweepDemo(root = document) {
  const stage = root.querySelector('[data-sweep-stage]');
  const trigger = root.querySelector('[data-sweep-trigger]');
  const stateLabel = root.querySelector('[data-sweep-state]');
  if (!stage || !trigger) return;

  let origin = 'top';
  let colors = PALETTE_SETS.ocean;
  let turned = false;

  root.querySelectorAll('[data-from]').forEach((btn) => {
    btn.addEventListener('click', () => {
      origin = btn.dataset.from;
      root.querySelectorAll('[data-from]').forEach((b) =>
        b.setAttribute('aria-selected', String(b === btn)),
      );
    });
  });

  root.querySelectorAll('[data-palette]').forEach((btn) => {
    btn.addEventListener('click', () => {
      colors = PALETTE_SETS[btn.dataset.palette] ?? null;
      root.querySelectorAll('[data-palette]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b === btn)),
      );
    });
  });

  trigger.addEventListener('click', () => {
    const work = new Promise((r) => setTimeout(r, 300));
    const change = () => {
      turned = !turned;
      trigger.textContent = turned ? 'Play it back' : 'Play Sweep';
      if (stateLabel) stateLabel.textContent = turned ? 'Page two' : 'Page one';
    };
    if (!sweepPage({ ...sweepFrom(trigger, origin), colors, work, change })) {
      work.then(change);
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, a, [role="slider"]')) return;
    gatherPage({ x: e.clientX, y: e.clientY });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initSweepDemo());
} else {
  initSweepDemo();
}
