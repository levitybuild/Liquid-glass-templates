# Liquid Glass Templates

Standalone, copy-pasteable Liquid Glass UI nodes translated from physics & WebGL2 shaders into:
- **HTML + CSS + JS** (`html/`)
- **HTML + Tailwind CSS + JS** (`html-tailwind/`)
- **React + TypeScript** (`react/`)
- **Design Tokens** (`tokens.json`)

Every interactive effect (`effect.js` / `effect.ts` + `effect.css`) is isolated with zero UI chrome so you can attach it cleanly elsewhere.

## Components (28)

Each component's `tokens.json` includes standardized `"name"` and `"meta"` (`category`, `finish`, `engine`, `interactions`, `tags`) fields for AI/agent discovery, aggregated into `catalog.json`.

| Node | Summary | Effect Module |
| --- | --- | --- |
| `sweep` | Pull, radial gather, ripple push & OKLab distortion wave | WebGL2 DOM snapshotter + shader field |
| `button` | Elastic rubber-band pointer pull & specular rim light | Volume-conserving spring stretch/thin |
| `action-button` | Async pill with metaball gooey droplet detachment | SVG `feColorMatrix` + droplet springs |
| `slide-to-confirm` | Confirmation track with membrane bulge & flick snap | Membrane bulge + trailing neck pinch |
| `tabs` | Segmented tabs with spring-traveling refracting lens | Spring lens position/width + transit swell |
| `switch` | Toggle switch whose knob swells into clear glass lens | Travel spring + lens swell morph |
| `slider` | Range slider with velocity-stretching refracting thumb | Press lens swell + pointer speed stretch |
| `checkbox` | Clear glass cap over well with spring checkmark draw | Cap swell spring + SVG stroke draw |
| `card` | Frosted glass plane with specular refraction & tilt | Pointer specular spot + spring 3D tilt |
| `badge` | Clear & tinted glass pill chips with specular rim glow | Pointer flow highlight |
| `input` | Frosted field with droplet clear pinch & empty shake | Clear droplet spring + validation shake |
| `toast` | Stacked glass notification cards with expand spring | Stack fan-out spring + card depth |
| `orbital-notch` | 4-edge dockable orbital asset notch with arc carousel & preview | Spring docking + quadratic arc spiral + haptics |
| `orbital-glass-nav` | Liquid Glass icon navigation notch with WebGL2 optics & icon-contained ripple | WebGL2 glass lenses + icon-contained `gatherPage` ripple |
| `orbital-glass-flat` | Flat flush-edge liquid glass orbital icon notch with click micro-ripple | Flat WebGL2 optics + icon-contained `gatherPageMinor` ripple |
| `plus-fab-reveal` | Floating 48px + trigger with staggered menu reveal & frosted backdrop | Harmonic `linear()` spring curves + rapid-toggle stagger |
| `plus-fab-glass-flat` | Flat WebGL2 liquid glass + FAB & navigation pills with SVG distortion overlay | Flat WebGL2 glass + SVG displacement + icon micro-ripple |
| `plus-fab-glass-3d` | 3D bevel WebGL2 liquid glass + FAB & pills with fluid SVG distortion overlay | 3D WebGL2 optics + `scale="110"` SVG overlay + icon ripple |
| `island-error-log` | Standalone Vercel-style daily error log Dynamic Island with mood face & bars | Spring shell + SVG `#goo` metaball filter |
| `island-payments` | Standalone Dynamic Island payments tracker with weekly bars & Fast Pay | Spring shell + SVG `#goo` metaball filter |
| `island-live-activities` | Standalone cycling Dynamic Island for music, call, message, and charging | Spring shell + SVG `#goo` metaball filter |
| `island-music` | Standalone Dynamic Island audio player with mood glow & seekable progress | Spring shell + SVG `#goo` metaball filter |
| `island-streak` | Standalone Dynamic Island streak saver with snap photo picker & send bar | Spring shell + SVG `#goo` metaball filter |
| `island-match` | Standalone Dynamic Island match notification with fanned cards & CTA | Spring shell + SVG `#goo` metaball filter |
| `island-breathing` | Standalone Dynamic Island mindful breathing coach with inhale/exhale glow | Spring shell + SVG `#goo` metaball filter |
| `island-widgets` | Standalone Dynamic Island widgets cycling BTC chart, Tesla charge & match | Spring shell + SVG `#goo` metaball filter |
| `island-ev-charge` | Standalone 3-stage Dynamic Island EV charging gauge & coupe range telemetry | Spring shell + SVG `#goo` metaball filter |
| `island-ride` | Standalone Dynamic Island ride tracker with vector route & ETA countdown | Spring shell + SVG `#goo` metaball filter |
