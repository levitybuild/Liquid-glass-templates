# Liquid Glass Templates

Standalone, copy-ready Liquid Glass UI components translated across **HTML + CSS + JS**, **HTML + Tailwind + JS**, and **React (TypeScript)**, complete with design tokens (`tokens.json`) and isolated optical/physics modules (`effect.js` / `effect.ts` + `effect.css`).

## Structure

Each component lives in its own directory:

```
<component>/
  tokens.json
  html/
    snippet.html
    style.css
    script.js
    effect.js
    effect.css
  html-tailwind/
    snippet.html
    script.js
    effect.js
    effect.css
  react/
    <Component>.tsx
    effect.ts
    effect.css
```

## Components

- `sweep` — Full-page pull, gather, golden-angle mip blur, ripple push & OKLab distortion wave
- `button` — Clear/tinted glass button with pointer rubber-band pull & gel stretch
- `action-button` — Async action pill whose arrow droplet melts into the body + optional sweep
- `slide-to-confirm` — Tactile drag track with membrane bulge, gooey bridge & pull-to-lean
- `tabs` — Segmented control with spring-traveling refracting glass lens
- `switch` — Toggle switch whose glass knob swells into a clear lens in transit
- `slider` — Range slider with velocity-stretching refracting glass thumb
- `checkbox` — Clear glass cap over recessed box with spring stroke draw
- `card` — Frosted glass container with cursor-tracking specular rim refraction
- `badge` — Pill badge with specular flow highlight
- `input` — Frosted input with gooey clear-button droplet pinch-off & validation shake
- `toast` — Stacked frosted notifications with arrival page gather & ripple push
