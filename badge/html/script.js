import { initGlassBadges } from "./effect.js";
const cleanups = initGlassBadges(document);
window.addEventListener("beforeunload", () => cleanups.forEach((fn) => fn()));