import { initGlassSwitches } from './effect.js';

const cleanups = initGlassSwitches(document);
window.addEventListener('beforeunload', () => cleanups.forEach((fn) => fn()));
