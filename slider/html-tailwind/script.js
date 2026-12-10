import { initGlassSliders } from './effect.js';

const cleanups = initGlassSliders(document);
window.addEventListener('beforeunload', () => cleanups.forEach((fn) => fn()));
