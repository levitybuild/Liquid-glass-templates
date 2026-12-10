import { initGlassButtons, swapGlassLabel } from './effect.js';

const cleanups = initGlassButtons(document);

const playBtn = document.querySelector('[data-toggle-play]');
if (playBtn) {
  let playing = false;
  playBtn.addEventListener('click', () => {
    playing = !playing;
    const label = playBtn.querySelector('[data-glass-label]');
    const icon = playBtn.querySelector('svg');
    if (label) swapGlassLabel(label, playing ? 'Playing' : 'Play');
    if (icon) {
      icon.innerHTML = playing
        ? '<rect x="6.5" y="5.5" width="4" height="13" rx="1" /><rect x="13.5" y="5.5" width="4" height="13" rx="1" />'
        : '<path d="M8 5.5v13l11-6.5-11-6.5Z" />';
      icon.setAttribute('data-glass-in', '');
    }
  });
}

window.addEventListener('beforeunload', () => cleanups.forEach((fn) => fn()));
