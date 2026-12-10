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
    toast.className = "flex items-center justify-between rounded-2xl border border-black/8 bg-white/65 p-4 shadow-md backdrop-blur-md dark:border-white/12 dark:bg-neutral-900/70";
    toast.setAttribute("data-glass-toast", "");
    toast.setAttribute("data-glass-host", "");
    toast.innerHTML = `<div><h4 class="text-sm font-semibold text-neutral-900 dark:text-white">${title}</h4><p class="text-xs text-neutral-500">Just now</p></div><button type="button" class="cursor-pointer text-xs font-semibold text-[#0a6cff]">Dismiss</button>`;
    toast.querySelector("button").onclick = () => toast.remove();
    stack.prepend(toast);
    const h = attachGlassToast(toast);
    cleanups.push(() => h.destroy());
    setTimeout(() => { toast.remove(); }, 5000);
  });
}
window.addEventListener("beforeunload", () => cleanups.forEach((fn) => fn()));