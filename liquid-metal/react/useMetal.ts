import { createContext, useContext, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import type { MotionValue } from "motion/react";
import { createRenderer, type Lighting } from "./renderer";
import type { Finish } from "./shader";

// Optional external light for playing back the close-ups. Standalone buttons
// use the real pointer, including while it is outside the element.
export const MetalLighting = createContext<RefObject<Lighting | null> | null>(null);

const preference = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
const subscribe = (callback: () => void) => {
  preference?.addEventListener("change", callback);
  return () => preference?.removeEventListener("change", callback);
};

export const useLessMotion = () => useSyncExternalStore(subscribe, () => preference?.matches ?? false, () => false);

const phaseOffset: Record<Finish, number> = { outline: 0.21, ring: 0.23, badge: 0.25, text: 0.012 };

export function useMetal(finish: Finish, hover: MotionValue<number>, press: MotionValue<number>, reduced: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const playback = useContext(MetalLighting);
  const measure = useRef<() => void>(undefined);

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const surface = el.parentElement;
    if (!surface) return;
    let renderer: ReturnType<typeof createRenderer> = null;
    let bounds: { x: number; y: number; zoom: number } | null = null;
    let raf = 0, last = 0;
    let x = 0, y = 0, presence = 0;
    const rest = finish === "badge" ? -2.32 : -1.13;
    let angle = rest;
    let pointer: PointerEvent | null = null;
    let touchEnd = Infinity;

    function draw(now: number) {
      raf = 0;
      if (!renderer || !bounds) return;
      const dt = Math.max(0, Math.min(64, now - last));
      last = now;
      const t = reduced ? 0 : now * 0.001;
      const light = reduced ? null : playback?.current;
      if (now > touchEnd) pointer = null;
      const target = light || pointer;
      // Frame-rate independent following. Only the latest sample matters.
      const follow = light ? 1 : 1 - Math.exp(-dt / 43);
      if (target) {
        const tx = (target.x - bounds.x) / bounds.zoom;
        const ty = (target.y - bounds.y) / bounds.zoom;
        x += (tx - x) * (presence < 0.001 ? 1 : follow);
        y += (ty - y) * (presence < 0.001 ? 1 : follow);
      }
      presence += ((target ? 1 : 0) - presence) * follow;
      const distance = Math.hypot(x, y);
      const influence = presence * Math.min(1, Math.max(0, (168 - distance * bounds.zoom) / 90));
      const idle = rest + 0.36 * Math.sin(t * 0.8);
      const direction = distance > 2 ? Math.atan2(y, x) : angle;
      const targetAngle = Math.atan2(
        Math.sin(direction) * influence + Math.sin(idle) * (1 - influence),
        Math.cos(direction) * influence + Math.cos(idle) * (1 - influence),
      );
      const delta = targetAngle - angle;
      angle += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt / 68));
      const drift = 0.081 * Math.sin(t * 0.92) - 0.12 * influence * (y - 0.35 * x) / (distance + 5);

      renderer.draw({
        x, y, presence,
        time: light?.time ?? t,
        phase: light?.phase ?? phaseOffset[finish] + drift,
        spotX: light?.spotX ?? Math.cos(angle),
        spotY: light?.spotY ?? Math.sin(angle),
        strength: light?.strength ?? 0.79 + influence * 0.3,
        hover: hover.get() + (reduced ? press.get() : 0),
        press: reduced ? 0 : press.get(),
      });
      if (!reduced) schedule();
    }

    function schedule() {
      if (bounds && !raf) raf = requestAnimationFrame(draw);
    }

    function resize(refreshMask = false) {
      const previous = bounds?.zoom;
      bounds = renderer?.measure(refreshMask) ?? null;
      // Resizing clears the drawing buffer. Repaint a camera cut before the
      // browser presents it, instead of leaving one transparent frame.
      if (bounds && previous !== bounds.zoom && el?.hasAttribute("data-ready")) {
        cancelAnimationFrame(raf);
        draw(performance.now());
        return;
      }
      schedule();
    }

    function restore() {
      if (el) {
        renderer = createRenderer(el, finish);
        resize(true);
      }
    }

    function lost(event: Event) {
      event.preventDefault();
      renderer?.destroy();
      renderer = null;
      bounds = null;
    }

    const move = (event: PointerEvent) => {
      pointer = event;
      touchEnd = Infinity;
    };
    const clear = () => { pointer = null; };
    const endTouch = (event: PointerEvent) => {
      if (event.pointerType === "touch") touchEnd = performance.now() + 70;
    };
    const layout = () => resize();
    measure.current = layout;
    const events = new AbortController();
    const { signal } = events;
    el.addEventListener("webglcontextlost", lost, { signal });
    el.addEventListener("webglcontextrestored", restore, { signal });
    restore();
    const observer = new ResizeObserver(layout);
    observer.observe(surface);
    // A loaded label font can move a fixed-size badge without resizing it.
    if (document.fonts) {
      document.fonts.ready.then(() => resize(true));
    }
    window.addEventListener("resize", layout, { signal });
    window.addEventListener("scroll", layout, { capture: true, signal });
    if (!reduced && renderer) {
      window.addEventListener("pointermove", move, { passive: true, signal });
      window.addEventListener("pointerdown", move, { signal });
      window.addEventListener("pointerup", endTouch, { signal });
      window.addEventListener("pointercancel", clear, { signal });
      document.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "touch") clear();
      }, { signal });
      window.addEventListener("blur", clear, { signal });
    }
    const unhover = hover.on("change", schedule);
    const unpress = press.on("change", schedule);
    return () => {
      unhover();
      unpress();
      observer.disconnect();
      cancelAnimationFrame(raf);
      renderer?.destroy();
      renderer = null;
      events.abort();
    };
  }, [finish, hover, press, playback, reduced]);

  // Camera cuts change the parent transform but not the observed box size.
  useLayoutEffect(() => measure.current?.());
  return canvas;
}
