import { initGlassToasts, attachGlassToast } from "./effect.js";
const cleanups = initGlassToasts(document);
const btn = document.querySelector("[data-toast-notify]");
const stack = document.querySelector("[data-toast-stack]");
if (btn && stack) {
  const TITLES = ["Event created", "Message sent", "Hollis joined the board", "Invoice paid"];
  let idx = 0;
  btn.addEventListener("click", () => {
    const title = TITLES[idx++ % TITLES.length];
    const toast = document.createElement("div");
    toast.className = "lg-toast-item";
    toast.setAttribute("data-glass-toast", "");
    toast.setAttribute("data-glass-host", "");
    toast.innerHTML = `<div class="lg-toast-body"><h4 class="lg-toast-title">${title}</h4><p class="lg-toast-desc">Just now</p></div><button type="button" class="lg-toast-action">Dismiss</button>`;
    toast.querySelector(".lg-toast-action").onclick = () => toast.remove();
    stack.prepend(toast);
    const h = attachGlassToast(toast);
    cleanups.push(() => h.destroy());
    setTimeout(() => { toast.remove(); }, 5000);
  });
}
window.addEventListener("beforeunload", () => cleanups.forEach((fn) => fn()));