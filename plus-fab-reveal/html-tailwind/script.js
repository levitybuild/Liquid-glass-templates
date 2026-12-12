import { attachFabReveal } from './effect.js';

const root = document.querySelector('[data-fab-root]') || document.documentElement;
const clusterEl = document.getElementById('fab-cluster');
const triggerEl = document.getElementById('fab-trigger');
const menuEl = document.getElementById('fab-menu');
const backdropEl = document.getElementById('fab-backdrop');

if (triggerEl && menuEl) {
  attachFabReveal({
    root,
    clusterEl,
    triggerEl,
    menuEl,
    backdropEl,
  });
}
