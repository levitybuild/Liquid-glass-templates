import { initGlassCards } from "./effect.js";
const cleanups = initGlassCards(document);
window.addEventListener("beforeunload", () => cleanups.forEach((fn) => fn()));