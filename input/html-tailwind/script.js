import { initGlassInputs } from "./effect.js";
const cleanups = initGlassInputs(document);
window.addEventListener("beforeunload", () => cleanups.forEach((fn) => fn()));