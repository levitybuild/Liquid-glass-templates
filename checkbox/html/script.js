import { initGlassCheckboxes } from './effect.js';

const cleanups = initGlassCheckboxes(document);
window.addEventListener('beforeunload', () => cleanups.forEach((fn) => fn()));
