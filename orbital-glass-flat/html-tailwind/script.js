import { attachOrbitalGlassFlat } from "./effect.js";

const NAV_ITEMS = [
  {
    id: "home",
    label: "Home",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>',
  },
  {
    id: "explore",
    label: "Explore",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg>',
  },
  {
    id: "search",
    label: "Search",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>',
  },
  {
    id: "library",
    label: "Library",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  },
  {
    id: "saved",
    label: "Saved",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>',
  },
  {
    id: "inbox",
    label: "Inbox",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-5l-2 3h-6l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
  },
  {
    id: "analytics",
    label: "Analytics",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><rect x="5" y="12" width="3" height="6" rx="1"/><rect x="10.5" y="7" width="3" height="11" rx="1"/><rect x="16" y="4" width="3" height="14" rx="1"/></svg>',
  },
  {
    id: "studio",
    label: "Studio",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3"/><path d="M12 18v3"/><path d="m4.93 4.93 2.12 2.12"/><path d="m16.95 16.95 2.12 2.12"/><path d="M3 12h3"/><path d="M18 12h3"/><path d="m4.93 19.07 2.12-2.12"/><path d="m16.95 7.05 2.12-2.12"/><circle cx="12" cy="12" r="4"/></svg>',
  },
  {
    id: "cloud",
    label: "Cloud",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a5 5 0 1 1 1.3-9.82A6 6 0 0 1 21 12.5a3.5 3.5 0 0 1-3.5 6.5Z"/></svg>',
  },
  {
    id: "settings",
    label: "Settings",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/></svg>',
  },
];

const gestureLayerEl = document.getElementById("ogfGestureLayer");
const notchEl = document.getElementById("ogfNotch");
const notchContentEl = document.getElementById("ogfNotchContent");
const notchCountEl = document.getElementById("ogfNotchCount");
const backdropEl = document.getElementById("ogfBackdrop");
const arcSvgEl = document.getElementById("ogfArcSvg");
const arcPathEl = document.getElementById("ogfArcPath");

if (gestureLayerEl && notchEl) {
  const itemEls = NAV_ITEMS.map((item) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "ogf-nav-item";
    el.setAttribute("data-glass-host", "");
    el.setAttribute("aria-label", item.label);
    el.innerHTML = `
      <span class="relative z-10 flex flex-col items-center justify-center gap-1 pointer-events-none [&>svg]:size-5.5 [&>svg]:transition-transform [&>svg]:duration-200">
        ${item.svg}
        <span class="max-w-[64px] truncate text-[9.5px] font-semibold tracking-tight opacity-85">${item.label}</span>
      </span>
    `;
    gestureLayerEl.appendChild(el);
    return el;
  });

  if (notchCountEl) notchCountEl.textContent = String(NAV_ITEMS.length);

  attachOrbitalGlassFlat({
    notchEl,
    notchContentEl,
    notchCountEl,
    backdropEl,
    arcSvgEl,
    arcPathEl,
    gestureLayerEl,
    itemEls,
  });
}
