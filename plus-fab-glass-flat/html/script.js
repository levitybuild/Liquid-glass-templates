import { attachFabGlassFlat } from './effect.js';

const rootEl = document.querySelector('[data-fab-root]');
const clusterEl = document.getElementById('fab-cluster');
const triggerEl = document.getElementById('fab-trigger');
const menuEl = document.getElementById('fab-menu');
const backdropEl = document.getElementById('fab-backdrop');

if (rootEl && triggerEl && menuEl) {
  attachFabGlassFlat({
    root: rootEl,
    clusterEl,
    triggerEl,
    menuEl,
    backdropEl,
  });
}
