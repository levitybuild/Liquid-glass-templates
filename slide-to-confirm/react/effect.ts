// @ts-nocheck
export type GlassSlideState = "idle" | "pending" | "success";
export interface AttachGlassSlideOptions {
  threshold?: number;
  resetAfter?: number;
  shimmer?: boolean;
  hint?: boolean;
  fill?: boolean;
  mirror?: boolean;
  pendingLabel?: string;
  successLabel?: string;
  onConfirm?: () => Promise<unknown> | unknown;
  onStateChange?: (state: GlassSlideState) => void;
}
/**
 * Liquid Glass Slide-to-Confirm — WebGL2 Refracting Thumb, Membrane Bulge & Liquid Neck Bridge
 * Self-contained module (zero external dependencies).
 */

const SLIDE_OPTION_UNITS = 80;
const FLICK = { speed: 0.6, from: 0.5, window: 80 };
const OPTICS = (SLIDE_OPTION_UNITS * 1.35) / 120;
const SWELL = 0.12;
const STRETCH_W = 0.2;
const STRETCH_H = 0.12;
const TAIL = { omega: 17, zeta: 0.8 };
const NECK_SLOPE = 0.2;
const NECK_PINCH = 0.74;
const BULGE = 0.043;
const BULGE_REACH = 1.35;
const BULGE_SPEED = 0.8;
const MEMBRANE = { omega: 24, zeta: 0.32 };
const RUBBER_TRACK = 0.78;
const OVERFLOW = 16;
const WALL_GIVE = 0.75;
const SQUASH_RATE = 1.15;
const SQUASH = 0.2;
const SQUASH_TALL = 0.6;
const FILL_BULGE = 0.8;
const FILL_SHOWN = 6;
const REST = "inset(8px 0 round 999px)";
const HOLD_SECONDS = 0.9;
const HINT_EVERY = 4200;
const SHIMMER = { seconds: 2, spread: 2, reach: 75 };
const SPIN_AT = 0.6;
const SPIN = { omega: 18, zeta: 1 };
const DISSOLVE = { omega: 40, zeta: 1 };
const MORPH = { omega: 20, zeta: 1 };
const REFORM = 0.75;
const REOPEN = 0.09;
const POP = 0.12;
const POP_KICK_X = 29;
const POP_KICK_Y = 18.7;
const DRAWN = 0.99;
const DRAW = { omega: 13.4, zeta: 1 };
const HOME = { omega: 22, zeta: 0.75 };
const CHEVRON = [9.5, 5.5, 16, 12, 9.5, 18.5];
const CHECK = [4.5, 12.75, 10.5, 18.75, 19.5, 5.25];

const smoothStep = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const markPath = (k) => {
  const p = CHEVRON.map((from, i) => +lerp(from, CHECK[i], k).toFixed(2));
  return "M" + p[0] + " " + p[1] + "L" + p[2] + " " + p[3] + "L" + p[4] + " " + p[5];
};

export function attachGlassSlideToConfirm(root, options = {}) {
  ensureGlassStyles();
  const canvas = root.querySelector("canvas");
  const part = (name) => root.querySelector("[data-glass-slide=\"" + name + "\"]");
  const track = part("track");
  const bed = part("bed");
  const done = part("done");
  const statusEl = part("status");
  const statusTextEl = part("status-text");
  const label = part("label");
  const fill = part("fill");
  const copy = part("copy");
  const thumb = part("thumb");
  const disc = part("disc");
  const mark = part("mark");
  const spinner = part("spinner");
  const check = part("check");
  if (!canvas || !track || !bed || !done || !statusEl || !label || !fill || !copy || !thumb || !disc || !mark || !spinner || !check) {
    return { unlock() {}, destroy() {} };
  }

  const ink = mark.querySelector("[data-glass-slide=\"ink\"]");
  const checkPath = check.querySelector("path");
  const pendingLabel = options.pendingLabel ?? root.dataset.pendingLabel ?? "Confirming";
  const successLabel = options.successLabel ?? root.dataset.successLabel ?? "Confirmed";
  const threshold = options.threshold ?? 0.9;
  const resetAfter = options.resetAfter ?? 2400;
  const shimmers = options.shimmer ?? true;
  const hint = options.hint ?? true;
  const showFill = options.fill ?? true;
  const mirror = options.mirror ?? false;
  const onConfirm = options.onConfirm ?? (() => new Promise((r) => setTimeout(r, 750)));

  let engine = getGlassEngine();
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const bandEl = part("band");
  if (bandEl && shimmers) {
    const len = (bandEl.textContent || "").length || 12;
    const mask = "linear-gradient(90deg,#0000,#000,#0000) center / " + (2 * SHIMMER.spread * len) + "px 100% no-repeat";
    bandEl.style.mask = mask;
    bandEl.style.webkitMask = mask;
  }

  let state = "idle";
  let runId = 0;
  let resetTimer = 0;

  let W = 0, h = 0, d = 0, pad = 0, travel = 1;
  let color = [1, 1, 1];
  let fillColor = [0.2, 0.57, 1];
  let surface = [1, 1, 1];
  let input = "none";
  let locked = false;
  let arrived = false;
  let reopening = false;
  let dragGoal = 0;
  let grab = 0;
  let finger = -1;
  let trail = [];
  let hold = 0;
  let keyValue = 0;
  let nudged = false;
  let lensOn = false;
  let valueNow = "";
  const x = { x: 0, v: 0 };
  const tail = { x: 0, v: 0 };
  let stretchX = 1, stretchY = 1, shown = 0;
  const swell = { x: 0, v: 0 };
  let margin = 8, rim = 8, shaped = false, fillVeil = "", homing = false, bulged = false;
  const press = { x: 0, v: 0 };
  const collapse = { x: 0, v: 0 };
  const spin = { x: 0, v: 0 };
  const dissolve = { x: 0, v: 0 };
  const morph = { x: 0, v: 0 };
  const popX = { x: 0, v: 0 };
  const popY = { x: 0, v: 0 };
  let greeted = false;
  let marks = "";
  let faded = false;
  let shimmering = false;
  let bands = [];

  const setStatus = (next) => {
    state = next;
    root.dataset.state = next;
    root.setAttribute("aria-busy", String(next === "pending"));
    if (next === "idle") root.removeAttribute("aria-disabled");
    else root.setAttribute("aria-disabled", "true");
    const txt = next === "pending" ? pendingLabel : next === "success" ? successLabel : "";
    if (txt && statusTextEl) {
      statusTextEl.textContent = txt;
      statusTextEl.removeAttribute("data-glass-in");
      void statusTextEl.offsetWidth;
      statusTextEl.setAttribute("data-glass-in", "");
    }
    options.onStateChange?.(next);
  };

  const syncShimmer = () => {
    const band = part("band");
    const lit = band?.firstElementChild;
    const on = !!band && !!lit && shimmers && view.visible && !faded && !reduced.matches;
    if (on === shimmering) return;
    shimmering = on;
    bands.forEach((b) => b.cancel());
    bands = [];
    if (!on || !band || !lit) return;
    const to = "translateX(" + SHIMMER.reach + "%)";
    const from = "translateX(" + (-SHIMMER.reach) + "%)";
    const timing = { duration: SHIMMER.seconds * 1000, iterations: Infinity };
    bands = [band.animate({ transform: [from, to] }, timing), lit.animate({ transform: [to, from] }, timing)];
  };

  let scratch = null, litPicture = null, litKey = "";
  const forgetLit = () => { litKey = ""; };
  const paintBand = (back, origin) => {
    const band = shimmering ? part("band") : null;
    const lit = band?.firstElementChild;
    if (!band || !lit) return;
    const at = lit.getBoundingClientRect();
    const lane = band.getBoundingClientRect();
    const wide = Math.ceil(at.width);
    const tall = Math.ceil(at.height);
    const pen = (scratch ??= document.createElement("canvas")).getContext("2d");
    const inkCtx = (litPicture ??= document.createElement("canvas")).getContext("2d");
    if (!pen || !inkCtx || !wide || !tall) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    scratch.width = Math.ceil(wide * dpr);
    scratch.height = Math.ceil(tall * dpr);
    const look = getComputedStyle(lit);
    const key = wide + "|" + tall + "|" + dpr + "|" + lit.textContent + "|" + look.color + "|" + look.font;
    if (key !== litKey) {
      litKey = key;
      litPicture.width = scratch.width;
      litPicture.height = scratch.height;
      inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawDom(inkCtx, lit, { origin: at });
    }
    pen.drawImage(litPicture, 0, 0);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mid = lane.left + lane.width / 2 - at.left;
    const half = SHIMMER.spread * (lit.textContent ?? "").length;
    const light = pen.createLinearGradient(mid - half, 0, mid + half, 0);
    light.addColorStop(0, "rgba(0,0,0,0)");
    light.addColorStop(0.5, "#000");
    light.addColorStop(1, "rgba(0,0,0,0)");
    pen.globalCompositeOperation = "destination-in";
    pen.fillStyle = light;
    pen.fillRect(0, 0, wide, tall);
    back.save();
    if (fillVeil !== "hidden") {
      const ahead = fill.getBoundingClientRect().right - origin.left;
      back.beginPath();
      back.rect(ahead, -1e4, 2e4, 2e4);
      back.clip();
    }
    back.globalAlpha = Number(label.style.opacity || 1);
    back.drawImage(scratch, at.left - origin.left, at.top - origin.top, wide, tall);
    back.restore();
  };

  const measure = () => {
    W = root.offsetWidth;
    h = root.offsetHeight;
    d = thumb.offsetWidth;
    pad = (h - d) / 2;
    travel = Math.max(1, W - h);
    margin = Math.max(0, -bed.offsetTop);
    rim = Math.max(0, pad - fill.offsetTop);
    root.style.setProperty("--glass-slide-ink", getComputedStyle(fill).color);
    copy.style.width = (W - h) + "px";
    if (arrived && input === "none") x.x = tail.x = travel;
    if (engine) {
      const c = engine.resolveColor(getComputedStyle(disc).backgroundColor);
      color = [c[0], c[1], c[2]];
      const f = engine.resolveColor(getComputedStyle(done).backgroundColor);
      fillColor = [f[0], f[1], f[2]];
      const page = engine.resolveColor(surfaceColorOf(root.parentElement));
      surface = [page[0], page[1], page[2]];
    }
  };

  const write = () => {
    const p = clamp(x.x / travel);
    const c = clamp(collapse.x);
    const off = c * travel;
    const r = d / 2;
    const push = input === "drag" ? 0 : Math.max(0, -x.x);
    const squash = Math.min(SQUASH, (SQUASH_RATE * push) / d);
    const at = Math.max(x.x, -(pad + r * squash));
    shown = at;
    const back = Math.min(0, shown + r * squash);
    const tailAt = Math.max(0, tail.x - off - back);
    const headAt = Math.max(0, shown - off - back);
    const gap = headAt - tailAt;
    const shift = 12 * p;
    const speed = clamp(Math.abs(x.v) / (22 * d));
    const lead = Math.min(OVERFLOW, WALL_GIVE * Math.min(pad, Math.max(0, -at)));
    const stretch = Math.min(OVERFLOW, RUBBER_TRACK * Math.max(0, at - travel));
    stretchX = (1 + STRETCH_W * speed) * (1 - squash) * (1 + POP * popX.x);
    stretchY = (1 - STRETCH_H * speed) * (1 + SQUASH_TALL * squash) * (1 + POP * popY.x);
    disc.style.scale = Math.abs(stretchX - 1) > 0.004 || Math.abs(stretchY - 1) > 0.004 ? stretchX.toFixed(3) + " " + stretchY.toFixed(3) : "";
    const fade = String(+((1 - 0.7 * p) * (1 - smoothStep(0, 1 / 3, c))).toFixed(3));
    const amp = Math.max(0, swell.x) * BULGE * h * (1 + BULGE_SPEED * speed);
    const reach = (BULGE_REACH * d) / 2;
    thumb.style.translate = shown.toFixed(2) + "px";
    track.style.left = (off - lead).toFixed(2) + "px";
    track.style.right = (-stretch).toFixed(2) + "px";
    fill.style.translate = (off + back).toFixed(2) + "px";
    fill.style.width = (Math.max(tailAt, headAt) + d).toFixed(2) + "px";

    const lift = amp * FILL_BULGE;
    if (gap > 0.5 || lift > 0.02) {
      const a = tailAt + r;
      const b = headAt + r;
      const rise = (pos) => lift * Math.exp(-(((pos - b) / reach) ** 2));
      const steps = Math.max(1, Math.round((a - r) / 6));
      let upper = "", lower = "";
      for (let i = 0; i <= steps; i++) {
        const pos = r + ((a - r) * i) / steps;
        const up = rise(pos);
        upper += "L" + pos.toFixed(1) + " " + (rim - up).toFixed(2);
        lower = "L" + pos.toFixed(1) + " " + (rim + d + up).toFixed(2) + lower;
      }
      let end = a, over = "", under = "";
      if (gap > 0.5) {
        const waist = Math.min(NECK_SLOPE * gap, NECK_PINCH * r);
        const mid = (a + gap / 2).toFixed(1);
        const top = (rim + waist).toFixed(2);
        const low = (rim + d - waist).toFixed(2);
        over = "C" + mid + " " + top + " " + mid + " " + top + " " + b.toFixed(1) + " " + (rim - rise(b)).toFixed(2);
        under = "C" + mid + " " + low + " " + mid + " " + low + " " + a.toFixed(1) + " " + (rim + d + rise(a)).toFixed(2);
        end = b;
      }
      const first = rise(r);
      const last = rise(end);
      const cap = (by) => "A" + r + " " + (r + by).toFixed(2) + " 0 0 1 ";
      fill.style.clipPath = "path(\x27M" + r + " " + (rim - first).toFixed(2) + upper + over + cap(last) + end.toFixed(1) + " " + (rim + d + last).toFixed(2) + under + lower + cap(first) + r + " " + (rim - first).toFixed(2) + "Z\x27)";
      shaped = true;
    } else if (shaped) {
      fill.style.clipPath = REST;
      shaped = false;
    }

    const out = Math.max(tailAt, headAt) - 0.5;
    const show = showFill ? lerp(lensOn ? clamp(press.x) : 0, 1, clamp(out / FILL_SHOWN)) : 0;
    const veil = show < 0.01 ? "hidden" : show > 0.99 ? "" : String(+show.toFixed(3));
    if (veil !== fillVeil) {
      fillVeil = veil;
      fill.style.visibility = veil === "hidden" ? "hidden" : "";
      fill.style.opacity = veil === "hidden" ? "" : veil;
    }

    const width = W - off + lead + stretch;
    if (amp > 0.02 && width - h > 1) {
      const R = h / 2;
      const centre = pad + shown + d / 2 - off + lead;
      const rise = (pos) => amp * Math.exp(-(((pos - centre) / reach) ** 2));
      const steps = Math.max(2, Math.round((width - h) / 6));
      let upper = "", lower = "";
      for (let i = 0; i <= steps; i++) {
        const pos = R + ((width - h) * i) / steps;
        const up = rise(pos);
        upper += "L" + pos.toFixed(1) + " " + (margin - up).toFixed(2);
        lower = "L" + pos.toFixed(1) + " " + (margin + h + up).toFixed(2) + lower;
      }
      const start = rise(R);
      const end = rise(width - R);
      const cap = (by) => "A" + R + " " + (R + by).toFixed(2) + " 0 0 1 ";
      bed.style.clipPath = "path(\x27M" + R + " " + (margin - start).toFixed(2) + upper + cap(end) + (width - R).toFixed(1) + " " + (margin + h + end).toFixed(2) + lower + cap(start) + R + " " + (margin - start).toFixed(2) + "Z\x27)";
      bulged = true;
    } else if (bulged) {
      bed.style.clipPath = REST;
      bulged = false;
    }

    label.style.translate = shift.toFixed(2) + "px";
    label.style.opacity = fade;
    faded = +fade < 0.01;
    copy.style.translate = (shift - off - back).toFixed(2) + "px";
    copy.style.opacity = fade;
    statusEl.style.opacity = String(+smoothStep(0.5, 1, c).toFixed(3));

    const s = +clamp(spin.x).toFixed(3);
    const u = +clamp(dissolve.x).toFixed(3);
    const k = +clamp(morph.x).toFixed(3);
    const next = s + " " + u + " " + k + " " + lensOn;
    if (next !== marks) {
      marks = next;
      done.style.opacity = lensOn ? "0" : String(+Math.sqrt(u).toFixed(3));
      bed.style.opacity = u > 0 ? String(+(1 - u).toFixed(3)) : "";
      disc.style.opacity = u > 0 && !lensOn ? String(+(1 - u).toFixed(3)) : "";
      mark.style.opacity = String(+((1 - s) * (1 - u)).toFixed(3));
      spinner.style.opacity = String(s);
      check.style.opacity = String(+((1 - s) * u).toFixed(3));
      if (ink && checkPath) {
        const pathD = markPath(k);
        ink.setAttribute("d", pathD);
        checkPath.setAttribute("d", pathD);
      }
    }
    const now = String(Math.round(p * 100));
    if (now !== valueNow) root.setAttribute("aria-valuenow", (valueNow = now));
  };

  const stopLens = () => {
    if (!lensOn) return;
    lensOn = false;
    press.x = press.v = 0;
    delete root.dataset.glassMoving;
    delete root.dataset.glassTraveling;
    view.dirty = true;
  };

  const startLens = () => {
    if (lensOn || !engine || !view.visible || reduced.matches) return;
    measure();
    lensOn = true;
  };

  const runConfirm = async () => {
    const id = ++runId;
    setStatus("pending");
    try {
      await onConfirm();
      if (runId !== id) return;
      setStatus("success");
      wake();
      if (resetAfter > 0) {
        clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => unlock(), resetAfter);
      }
    } catch {
      if (runId !== id) return;
      unlock();
    }
  };

  const commit = () => {
    locked = true;
    input = "none";
    root.style.cursor = "";
  };

  const tick = (dt, still) => {
    let goal = locked ? travel : 0;
    if (input === "drag") {
      goal = dragGoal < 0 ? (pad * dragGoal) / (d / 2 - dragGoal) : Math.min(dragGoal, travel);
    } else if (input === "keys") {
      goal = keyValue * travel;
    } else if (input === "hold") {
      hold = still ? 1 : Math.min(1, hold + dt / HOLD_SECONDS);
      goal = hold * travel;
      if (hold >= 1) commit();
    }

    let moving = false;
    if (still) {
      x.x = tail.x = goal;
      x.v = tail.v = swell.x = swell.v = 0;
      stopLens();
    } else {
      const following = input === "drag" || input === "hold";
      if (input !== "none") homing = false;
      const a = stepSpring(x, goal, following ? SPRINGS.drag : homing ? HOME : SPRINGS.slide, dt);
      if (!a) homing = false;
      const open = lensOn && (following || Math.abs(x.x - goal) > d * 0.06);
      const b = lensOn && stepSpring(press, open ? 1 : 0, SPRINGS.press, dt);
      if (lensOn) {
        const landing = locked && input === "none" && !showFill && press.x > 0.5;
        if (!open && !landing) delete root.dataset.glassTraveling;
        else if ("glassMoving" in root.dataset) root.dataset.glassTraveling = "";
      }
      const c = stepSpring(tail, x.x, TAIL, dt);
      const e = stepSpring(swell, following ? 1 : 0, MEMBRANE, dt);
      moving = a || b || c || e;
    }

    if (locked && !arrived && !reopening && Math.abs(x.x - travel) <= d * 0.06) {
      arrived = true;
      nudged = true;
      runConfirm();
    }

    const target = arrived ? 1 : 0;
    const closing = still ? ((collapse.x = target), (collapse.v = 0), false) : stepSpring(collapse, target, DRAW, dt);
    let freed = false;
    if (reopening && collapse.x <= REOPEN) {
      reopening = locked = false;
      freed = homing = true;
    }

    const confirmed = state === "success" && input === "none" && collapse.x > DRAWN;
    if (confirmed && !greeted && !still) {
      popX.v += POP_KICK_X;
      popY.v += POP_KICK_Y;
      engine?.light(view, { on: disc, press: true, brief: true });
    }
    greeted = confirmed;

    const spinGoal = state === "pending" && collapse.x > SPIN_AT ? 1 : 0;
    const dissolveGoal = confirmed || (state !== "success" && dissolve.x > 0.5 && collapse.x > REFORM) ? 1 : 0;
    const morphGoal = confirmed ? 1 : 0;
    let marking = false;
    if (still) {
      spin.x = spinGoal; dissolve.x = dissolveGoal; morph.x = morphGoal; popX.x = popY.x = 0;
      spin.v = dissolve.v = morph.v = popX.v = popY.v = 0;
    } else {
      const a = stepSpring(spin, spinGoal, spinGoal ? SPIN : DISSOLVE, dt);
      const b = stepSpring(dissolve, dissolveGoal, DISSOLVE, dt);
      const c = stepSpring(morph, morphGoal, MORPH, dt);
      const f = stepSpring(popX, 0, SPRINGS.hoverX, dt);
      const g = stepSpring(popY, 0, SPRINGS.hoverY, dt);
      marking = a || b || c || f || g;
    }

    write();
    syncShimmer();
    const glinting = shimmering && lensOn && press.x > 0.05;
    return moving || closing || marking || freed || glinting || (input === "hold" && !still);
  };

  let raf = 0, last = 0;
  const loop = (now) => {
    raf = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    if (tick(dt, reduced.matches)) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  const wake = () => {
    if (engine) engine.wake();
    else if (!raf) raf = requestAnimationFrame(loop);
  };

  const view = {
    canvas,
    ctx,
    dirty: false,
    visible: false,
    step: tick,
    lens: (refresh) => {
      if (!lensOn || !engine) return null;
      if (refresh) { measure(); forgetLit(); }
      const p = clamp(press.x, -0.12, 1.15);
      const pc = clamp(press.x);
      const frost = 1 - pc;
      const spill = state !== "idle" ? 72 : 0;
      const padX = Math.round(d * 0.75 + 12) + OVERFLOW + spill;
      const padTop = Math.round(d * 0.3 + 6) + spill;
      const padBottom = Math.round(d * 1.1 + 8) + spill;
      const box = root.getBoundingClientRect();
      const cx = pad + shown + d / 2;
      const gl = engine;
      return {
        left: -padX,
        top: -padTop,
        width: W + 2 * padX,
        height: h + padTop + padBottom,
        unit: d / SLIDE_OPTION_UNITS,
        cx: padX + cx,
        cy: padTop + h / 2,
        hx: (d / 2) * (1 + SWELL * p) * stretchX,
        hy: (d / 2) * (1 + SWELL * p) * stretchY,
        radius: 999,
        bodyX: 0,
        bevel: lerp(SLIDE_OPTION_UNITS * 0.42, 62 * OPTICS, pc),
        shadow: 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * OPTICS * lerp(0.6, 1, pc),
        shadowOffset: 22 * OPTICS * lerp(0.5, 1, pc),
        strength: 1,
        color: mixRgb(color, fillColor, clamp(dissolve.x)),
        surface,
        edgeClear: 0,
        refraction: {
          paint: (back) => {
            back.translate(padX, padTop);
            drawDom(back, root, {
              origin: box,
              skip: (el) => el === canvas || el === thumb || el.dataset?.glassSlide === "band",
              onStale: () => { view.dirty = true; gl.wake(); },
            });
            paintBand(back, box);
          },
          refract: lerp(6, 37, pc) * OPTICS * lerp(0.06, 1, pc),
          magnify: 0.12 * pc,
          dispersion: 0.12 * pc,
          blurCenter: lerp(0.35, 4, frost),
          blurEdge: lerp(2.2, 4, frost),
          frost,
          part: true,
        },
        cursorLight: true,
        pointerLight: true,
        reflection: mirror
          ? {
              height: d,
              paint: (around, reach) => {
                drawAround(around, document.body, { left: box.left - padX, top: box.top - padTop, width: W + 2 * padX, height: h + padTop + padBottom }, reach, {
                  skip: (el) => el === canvas || el === thumb || el.hasAttribute("data-glass-skip"),
                  onStale: () => { view.dirty = true; gl.wake(); },
                });
              },
            }
          : undefined,
        screenX: box.left + cx,
        screenY: box.top + h / 2,
      };
    },
    drawn: () => {
      if (!lensOn || "glassMoving" in root.dataset) return;
      root.dataset.glassMoving = "";
      if (input !== "none" || press.x > 0.05) root.dataset.glassTraveling = "";
    },
    lost: () => {
      engine = null;
      stopLens();
      wake();
    },
  };

  const usable = () => !locked && state === "idle";
  const localX = (e) => e.clientX - root.getBoundingClientRect().left;
  const onDown = (e) => {
    if (e.button !== 0 || input === "drag" || !usable()) return;
    const at = localX(e);
    const left = pad + x.x;
    if (at < left - 10 || at > left + d + 10) return;
    nudged = true;
    input = "drag";
    finger = e.pointerId;
    grab = at - x.x;
    dragGoal = x.x;
    trail = [{ x: x.x, t: e.timeStamp }];
    try { root.setPointerCapture(e.pointerId); } catch {}
    root.style.cursor = "grabbing";
    startLens();
    wake();
  };
  const onMove = (e) => {
    if (input !== "drag" || e.pointerId !== finger) return;
    dragGoal = localX(e) - grab;
    trail.push({ x: dragGoal, t: e.timeStamp });
    while (trail.length > 2 && e.timeStamp - trail[0].t > FLICK.window) trail.shift();
    if (dragGoal >= travel) commit();
    wake();
  };
  const onUp = (e) => {
    if (input !== "drag" || e.pointerId !== finger) return;
    finger = -1;
    root.style.cursor = "";
    const way = clamp(dragGoal, 0, travel) / travel;
    const first = trail[0];
    const speed = first && e.timeStamp - first.t > 0 && e.timeStamp - first.t <= FLICK.window * 2 ? (dragGoal - first.x) / (e.timeStamp - first.t) : 0;
    trail = [];
    if (e.type === "pointerup" && (way >= threshold || (way >= FLICK.from && speed >= FLICK.speed))) commit();
    else input = "none";
    wake();
  };
  const onKeyDown = (e) => {
    if (!usable()) return;
    const k = e.key;
    const step = k === "ArrowRight" || k === "ArrowUp" ? 0.1 : k === "ArrowLeft" || k === "ArrowDown" ? -0.1 : 0;
    const holds = k === " " || k === "Enter";
    if (!step && !holds && k !== "Home" && k !== "End") return;
    e.preventDefault();
    if (input === "drag" || (holds && e.repeat)) return;
    nudged = true;
    if (holds) {
      input = "hold";
      hold = clamp(x.x / travel);
    } else {
      keyValue = k === "Home" ? 0 : k === "End" ? 1 : clamp((input === "keys" ? keyValue : 0) + step);
      input = "keys";
      if (keyValue >= 0.999) commit();
      else if (keyValue <= 0.001) input = "none";
    }
    startLens();
    wake();
  };
  const letGo = () => {
    if (input !== "hold" && input !== "keys") return;
    input = "none";
    wake();
  };
  const onKeyUp = (e) => {
    if (input === "hold" && (e.key === " " || e.key === "Enter")) letGo();
  };

  const unlock = () => {
    clearTimeout(resetTimer);
    runId += 1;
    setStatus("idle");
    if (!locked) return;
    arrived = false;
    reopening = true;
    input = "none";
    wake();
  };

  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointercancel", onUp);
  root.addEventListener("keydown", onKeyDown);
  root.addEventListener("keyup", onKeyUp);
  root.addEventListener("blur", letGo);

  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting;
    if (view.visible) {
      startLens();
      view.dirty = true;
      wake();
    }
    syncShimmer();
  });
  io.observe(root);

  const ro = new ResizeObserver(() => {
    measure();
    write();
    if (lensOn) view.dirty = true;
    wake();
  });
  ro.observe(root);

  const nudge = setInterval(() => {
    if (nudged || !hint || !usable() || input !== "none" || !view.visible || reduced.matches || document.hidden) return;
    x.v = 8 * d;
    wake();
  }, HINT_EVERY);

  measure();
  write();
  engine?.add(view);

  return {
    unlock,
    destroy() {
      clearTimeout(resetTimer);
      clearInterval(nudge);
      cancelAnimationFrame(raf);
      engine?.remove(view);
      bands.forEach((b) => b.cancel());
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      io.disconnect();
      ro.disconnect();
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("keyup", onKeyUp);
      root.removeEventListener("blur", letGo);
      root.style.cursor = "";
      delete root.dataset.glassMoving;
      delete root.dataset.glassTraveling;
      root.style.removeProperty("--glass-slide-ink");
    },
  };
}

// ==== WebGL2 Liquid Glass Optical Engine ====
var isVisibleColor=color=>!!color&&color!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(color)&&!/\/\s*0\)$/.test(color);function splitTop(text,separator){let parts=[],depth=0,start=0;for(let i=0;i<text.length;i++){let ch=text[i];ch==="("?depth++:ch===")"?depth--:ch===separator&&depth===0&&(parts.push(text.slice(start,i)),start=i+1)}return parts.push(text.slice(start)),parts.map(part=>part.trim()).filter(Boolean)}var lengthOf=(token,span)=>token.endsWith("%")?span*parseFloat(token)/100:parseFloat(token)||0;function along(token,free){if(!token)return free/2;let calc=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(token);return calc?free*Number(calc[1])/100+(calc[2]==="-"?-1:1)*Number(calc[3]):/^-?[\d.]/.test(token)?lengthOf(token,free):token==="left"||token==="top"?0:token==="right"||token==="bottom"?free:free/2}function placeOf(position,freeX,freeY){let[a,b,c,d]=splitTop(position," ");return d?[a==="right"?freeX-along(b,freeX):along(b,freeX),c==="bottom"?freeY-along(d,freeY):along(d,freeY)]:((a==="top"||a==="bottom"||b==="left"||b==="right")&&([a,b]=[b,a]),[along(a,freeX),along(b,freeY)])}var verdicts=new WeakMap;function isClean(source,key=""){let known=verdicts.get(source);if(known&&known.key===key)return known.ok;let ok=!1;try{let probe=document.createElement("canvas");probe.width=probe.height=1;let ctx=probe.getContext("2d",{willReadFrequently:!0});ctx&&(ctx.drawImage(source,0,0,1,1),ctx.getImageData(0,0,1,1),ok=!0)}catch{}return verdicts.set(source,{key,ok}),ok}var waiting=new WeakMap;function isLoaded(image,onStale){if(image.complete)return image.naturalWidth>0;if(!onStale)return!1;let callbacks=waiting.get(image);if(!callbacks){let pending=callbacks=new Set;waiting.set(image,pending),image.addEventListener("load",()=>{waiting.delete(image),pending.forEach(notify=>notify())},{once:!0})}return callbacks.add(onStale),!1}var isSameOrigin=src=>{try{let url=new URL(src,location.href);return url.protocol==="data:"||url.protocol==="blob:"||url.origin===location.origin}catch{return!1}},copies=new Map;function imageCopy(src){let image=copies.get(src);return image||(copies.size>200&&copies.clear(),image=new Image,isSameOrigin(src)||(image.crossOrigin="anonymous"),image.decoding="async",image.src=src,copies.set(src,image)),image}function drawFitted(ctx,source,sw,sh,box,radius,style){let fit=style.objectFit,w=box.w,h=box.h;if(fit!=="fill"){let contain=Math.min(box.w/sw,box.h/sh),k=fit==="cover"?Math.max(box.w/sw,box.h/sh):fit==="none"?1:fit==="scale-down"?Math.min(1,contain):contain;w=sw*k,h=sh*k}let[ox,oy]=placeOf(style.objectPosition,box.w-w,box.h-h),clips=radius>0||w>box.w+.5||h>box.h+.5;clips&&(ctx.save(),ctx.beginPath(),ctx.roundRect(box.x,box.y,box.w,box.h,radius),ctx.clip()),ctx.drawImage(source,box.x+ox,box.y+oy,w,h),clips&&ctx.restore()}var svgCache=new WeakMap,svgTaints=!1;function drawSvg(ctx,svg,color,box,onStale,cacheKey){if(svgTaints)return;let key=`${color}|${cacheKey}|${Math.round(box.w)}x${Math.round(box.h)}`,entry=svgCache.get(svg);if(!entry||entry.key!==key){let clone=svg.cloneNode(!0),originals=[svg,...svg.querySelectorAll("*")],clones=[clone,...clone.querySelectorAll("*")];originals.forEach((original,i)=>{let style=getComputedStyle(original),target=clones[i];target.removeAttribute("class"),target.style.fill=style.fill,target.style.stroke=style.stroke,target.style.animation="none"}),clone.setAttribute("xmlns","http://www.w3.org/2000/svg"),clone.setAttribute("width",String(box.w)),clone.setAttribute("height",String(box.h)),clone.style.color=color;let image=new Image;image.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`,entry={key,image},svgCache.set(svg,entry)}isLoaded(entry.image,onStale)&&(isClean(entry.image)?ctx.drawImage(entry.image,box.x,box.y,box.w,box.h):svgTaints=!0)}function parseStops(args,currentColor){let stops=[];for(let arg of args){let tokens=splitTop(arg," "),positions=[];for(;tokens.length&&/^-?[\d.]+(%|px)$/.test(tokens[tokens.length-1]);)positions.unshift(tokens.pop());if(!tokens.length)continue;let color=tokens.join(" ").replace(/currentcolor/gi,currentColor);positions.length||stops.push({color,at:null,px:!1});for(let position of positions)stops.push({color,at:parseFloat(position),px:position.endsWith("px")})}return stops.length>1?stops:null}function parseImage(text,currentColor){let url=/^url\((['"]?)(.*)\1\)$/.exec(text);if(url)return{kind:"url",src:url[2]};let gradient=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(text);if(!gradient)return null;let repeating=!!gradient[1],args=splitTop(gradient[3],","),first=args[0]??"",head=first.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),spaceOnly=head===""&&first!=="";if(gradient[2]==="linear"){let angle=Math.PI,corner="",isDirection=spaceOnly;if(/^to\s/.test(head)){let v=/top/.test(head)?"t":/bottom/.test(head)?"b":"",hz=/left/.test(head)?"l":/right/.test(head)?"r":"";v&&hz?corner=v+hz:angle={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[v||hz]??Math.PI,isDirection=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(head)){let n=parseFloat(head);angle=head.endsWith("turn")?n*Math.PI*2:head.endsWith("grad")?n*Math.PI/200:head.endsWith("rad")?n:n*Math.PI/180,isDirection=!0}let stops2=parseStops(isDirection?args.slice(1):args,currentColor);return stops2&&{kind:"linear",repeating,stops:stops2,angle,corner}}let isShape=spaceOnly||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(head),[shape="",at="center"]=isShape?head.split(/\s*\bat\s+/):[],size=shape.match(/-?[\d.]+(px|%)/g)??[],stops=parseStops(isShape?args.slice(1):args,currentColor);return stops&&{kind:"radial",repeating,stops,circle:/circle/.test(shape)||size.length===1,extent:/(closest|farthest)-(side|corner)/.exec(shape)?.[0]??"farthest-corner",size,at}}var parsed=new Map;function imagesOf(style){let value=style.backgroundImage,key=/currentcolor/i.test(value)?`${value}|${style.color}`:value,images=parsed.get(key);return images||(parsed.size>300&&parsed.clear(),images=splitTop(value,",").map(image=>parseImage(image,style.color)),parsed.set(key,images)),images}function clearOf(color){let legacy=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(color);if(legacy)return`rgba(${legacy[1]}, ${legacy[2]}, ${legacy[3]}, 0)`;let modern=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(color);return modern?`${modern[1]} / 0)`:color}function rampOf(stops,length,repeating,reach=1){let at=stops.map(stop=>stop.at===null?null:stop.px?stop.at/Math.max(length,1e-6):stop.at/100);at[0]===null&&(at[0]=0),at[at.length-1]===null&&(at[at.length-1]=1);for(let i=1;i<at.length;i++){if(at[i]===null){let j=i;for(;at[j]===null;)j++;let a=at[i-1],b=Math.max(at[j],a);for(let k=i;k<j;k++)at[k]=a+(b-a)*(k-i+1)/(j-i+1)}at[i]=Math.max(at[i],at[i-1])}let list=[];stops.forEach((stop,i)=>{let p=at[i],before=stops[i-1],after=stops[i+1],fades=!isVisibleColor(stop.color),fromBefore=fades&&!!before&&isVisibleColor(before.color),toAfter=fades&&!!after&&isVisibleColor(after.color);fromBefore&&list.push([p,clearOf(before.color)]),toAfter&&list.push([p,clearOf(after.color)]),!fromBefore&&!toAfter&&list.push([p,stop.color])});let from=list[0][0],to=list[list.length-1][0],period=to-from;if(repeating&&period>1e-4){let first=Math.floor(-from/period),count=Math.ceil((reach-from)/period)-first;if(count>200)return null;let one=list;list=[];for(let k=first;k<first+count;k++)for(let[p,color]of one)list.push([p+k*period,color]);from+=first*period,to=from+count*period}let span=Math.max(to-from,.02/Math.max(length,1e-6));return{from,to:from+span,stops:list.map(([p,color])=>[Math.min(1,Math.max(0,(p-from)/span)),color])}}function fillGradient(ctx,gradient,w,h){if(gradient.kind==="linear"){let angle=gradient.angle;if(gradient.corner){let base=Math.atan2(h,w);angle={tr:base,br:Math.PI-base,bl:Math.PI+base,tl:-base}[gradient.corner]??base}let sin=Math.sin(angle),cos=Math.cos(angle),length=Math.abs(w*sin)+Math.abs(h*cos),ramp2=rampOf(gradient.stops,length,gradient.repeating);if(!ramp2)return;let x=t=>w/2+sin*length*(t-.5),y=t=>h/2-cos*length*(t-.5),fill2=ctx.createLinearGradient(x(ramp2.from),y(ramp2.from),x(ramp2.to),y(ramp2.to));for(let[p,color]of ramp2.stops)fill2.addColorStop(p,color);ctx.fillStyle=fill2,ctx.fillRect(0,0,w,h);return}let[cx,cy]=placeOf(gradient.at,w,h),dx=[Math.abs(cx),Math.abs(w-cx)],dy=[Math.abs(cy),Math.abs(h-cy)],pick=gradient.extent.startsWith("closest")?Math.min:Math.max,rx=pick(...dx),ry=pick(...dy);if(gradient.size.length?(rx=lengthOf(gradient.size[0],w),ry=gradient.size[1]?lengthOf(gradient.size[1],h):rx):gradient.circle?rx=ry=gradient.extent.endsWith("corner")?Math.hypot(rx,ry):pick(rx,ry):gradient.extent.endsWith("corner")&&(rx*=Math.SQRT2,ry*=Math.SQRT2),rx<.01||ry<.01)return;let ramp=rampOf(gradient.stops,rx,gradient.repeating,Math.hypot(Math.max(...dx)/rx,Math.max(...dy)/ry));if(!ramp)return;let inner=Math.max(0,rx*ramp.from),fill=ctx.createRadialGradient(0,0,inner,0,0,Math.max(rx*ramp.to,inner+.001));for(let[p,color]of ramp.stops)fill.addColorStop(p,color);ctx.save(),ctx.translate(cx,cy),ctx.scale(1,ry/rx),ctx.fillStyle=fill,ctx.fillRect(-cx,-cy*rx/ry,w,h*rx/ry),ctx.restore()}function paintBackgrounds(ctx,style,area,bounds,onStale){let images=imagesOf(style),sizes=splitTop(style.backgroundSize,","),positions=splitTop(style.backgroundPosition,","),repeats=splitTop(style.backgroundRepeat,",");for(let n=images.length-1;n>=0;n--){let image=images[n];if(!image)continue;let source=null,tw=area.w,th=area.h;if(image.kind==="url"){if(source=imageCopy(image.src),!isLoaded(source,onStale)||!isClean(source))continue;tw=source.naturalWidth,th=source.naturalHeight}let size=sizes[n%sizes.length]??"auto";if(size==="cover"||size==="contain"){let k=(size==="cover"?Math.max:Math.min)(area.w/tw,area.h/th);tw*=k,th*=k}else{let[sw="auto",sh="auto"]=splitTop(size," "),ratio=tw/th;sw!=="auto"&&(tw=lengthOf(sw,area.w)),sh!=="auto"&&(th=lengthOf(sh,area.h)),source&&sw!=="auto"&&sh==="auto"&&(th=tw/ratio),source&&sw==="auto"&&sh!=="auto"&&(tw=th*ratio)}if(!(tw>=.5&&th>=.5))continue;let[ox,oy]=placeOf(positions[n%positions.length]??"0% 0%",area.w-tw,area.h-th),repeat=repeats[n%repeats.length]??"repeat",[repeatX,repeatY=repeatX]=repeat.split(" "),tilesX=repeat!=="repeat-y"&&repeatX!=="no-repeat",tilesY=repeat!=="repeat-x"&&repeatY!=="no-repeat",x0=area.x+ox,y0=area.y+oy,i0=tilesX?Math.floor((bounds.x-x0)/tw):0,i1=tilesX?Math.floor((bounds.x+bounds.w-x0-.01)/tw):0,j0=tilesY?Math.floor((bounds.y-y0)/th):0,j1=tilesY?Math.floor((bounds.y+bounds.h-y0-.01)/th):0;if(!((i1-i0+1)*(j1-j0+1)>400))try{for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)ctx.save(),ctx.translate(x0+i*tw,y0+j*th),source?ctx.drawImage(source,0,0,tw,th):fillGradient(ctx,image,tw,th),ctx.restore()}catch{ctx.restore()}}}function drawText(ctx,node,style,originX,originY,lang,isVisible,range){let raw=node.textContent??"",text=raw.replace(/\s+/g," ").trim();if(!text)return;range.selectNodeContents(node);let lines=[...range.getClientRects()].filter(rect=>rect.width>.5);if(!lines.some(isVisible))return;let transform=style.textTransform;transform==="uppercase"?text=text.toLocaleUpperCase(lang):transform==="lowercase"?text=text.toLocaleLowerCase(lang):transform==="capitalize"&&(text=text.replace(/(^|\s)(\S)/g,(_,gap,letter)=>gap+letter.toUpperCase()));let rtl=style.direction==="rtl";ctx.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,"letterSpacing"in ctx&&(ctx.letterSpacing=style.letterSpacing==="normal"?"0px":style.letterSpacing),ctx.direction=rtl?"rtl":"ltr",ctx.textAlign="left",ctx.fillStyle=style.color,ctx.textBaseline="alphabetic";let metrics=ctx.measureText("Hg\u0130\u015F"),ascent=metrics.fontBoundingBoxAscent,descent=metrics.fontBoundingBoxDescent,space=ctx.measureText(" ").width,words=text.split(" "),next=0;lines.forEach((rect,i)=>{let line="";if(i===lines.length-1)line=words.slice(next).join(" ");else for(;next<words.length;){let candidate=line?`${line} ${words[next]}`:words[next];if(line&&ctx.measureText(candidate).width>rect.width+1)break;line=candidate,next++}if(!line||!isVisible(rect))return;let lead=i===0&&!rtl&&/^\s/.test(raw)&&rect.width-ctx.measureText(line).width>space*.5?space:0,baseline=rect.top-originY+(rect.height-(ascent+descent))/2+ascent;ctx.fillText(line,rect.left-originX+lead,baseline)})}var scratch;function blurBackdrop(ctx,box,radius,blurPx){let matrix=ctx.getTransform(),scale=matrix.a,scaleY=matrix.d,left=Math.max(0,Math.floor(box.x*scale+matrix.e)),top=Math.max(0,Math.floor(box.y*scaleY+matrix.f)),w=Math.min(ctx.canvas.width,Math.ceil((box.x+box.w)*scale+matrix.e))-left,h=Math.min(ctx.canvas.height,Math.ceil((box.y+box.h)*scaleY+matrix.f))-top;if(w<1||h<1)return;let pad=Math.ceil(blurPx*scale*3);scratch??(scratch=document.createElement("canvas")),scratch.width=w+2*pad,scratch.height=h+2*pad;let copy=scratch.getContext("2d");copy&&(copy.imageSmoothingEnabled=!1,copy.drawImage(ctx.canvas,left,top,w,h,pad,pad,w,h),copy.drawImage(scratch,pad,pad,1,h,0,pad,pad,h),copy.drawImage(scratch,pad+w-1,pad,1,h,pad+w,pad,pad,h),copy.drawImage(scratch,0,pad,w+2*pad,1,0,0,w+2*pad,pad),copy.drawImage(scratch,0,pad+h-1,w+2*pad,1,0,pad+h,w+2*pad,pad),ctx.save(),ctx.beginPath(),ctx.roundRect(box.x,box.y,box.w,box.h,radius),ctx.clip(),ctx.setTransform(1,0,0,1,0,0),ctx.globalAlpha=1,ctx.clearRect(left,top,w,h),ctx.filter=`blur(${blurPx*scale}px)`,ctx.drawImage(scratch,left-pad,top-pad),ctx.restore())}function layerOf(style,inFlexOrGrid){let positioned=style.position!=="static",z=(positioned||inFlexOrGrid)&&style.zIndex!=="auto"&&parseInt(style.zIndex,10)||0;return z?[z<0?0:3,z]:[positioned||style.opacity!=="1"||style.transform!=="none"||style.filter!=="none"||style.isolation==="isolate"||(style.backdropFilter||"none")!=="none"?2:1,0]}function clipShape(value,box){if(!value||value==="none")return null;let path=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(value);if(path){let shape2=new Path2D;return shape2.addPath(new Path2D(path[1]),new DOMMatrix().translate(box.x,box.y)),shape2}let inset=/^inset\((.*)\)$/s.exec(value);if(!inset)return null;let[sides,round=""]=inset[1].split(/\s+round\s+/),length=(token,of)=>token.endsWith("%")?parseFloat(token)/100*of:parseFloat(token)||0,t=sides.trim().split(/\s+/),top=length(t[0],box.h),right=length(t[1]??t[0],box.w),bottom=length(t[2]??t[0],box.h),left=length(t[3]??t[1]??t[0],box.w),w=Math.max(0,box.w-left-right),h=Math.max(0,box.h-top-bottom),shape=new Path2D;return shape.roundRect(box.x+left,box.y+top,w,h,Math.min(round?length(round.trim().split(/\s+/)[0],Math.min(w,h)):0,w/2,h/2)),shape}var SIDES=["Top","Right","Bottom","Left"],past=(p,q)=>[2*p[0]-q[0],2*p[1]-q[1]],isEmpty=rect=>rect.width<=0||rect.height<=0||rect.width<=1&&rect.height<=1,locale;function localeOf(lang){if(locale?.of===lang)return locale.is;let is;try{is=Intl.getCanonicalLocales(lang)[0]}catch{}return locale={of:lang,is},is}function drawDom(ctx,root,options){let{origin,region,pinnedIn,skip,onStale,cacheKey=document.documentElement.className,found}=options,originX=origin.left,originY=origin.top,deferred=[],intersects=rect=>!region||rect.right>region.left&&rect.left<region.right&&rect.bottom>region.top&&rect.top<region.bottom,lang=localeOf(document.documentElement.lang),range=document.createRange(),walk=(element,parentOpacity,isDeferred=!1,style=getComputedStyle(element),measured)=>{if(skip?.(element)||style.display==="none"||style.visibility==="hidden")return;let opacity=parentOpacity*Number(style.opacity);if(opacity<.01)return;if(!isDeferred&&element!==root&&(style.position==="fixed"||style.position==="sticky")){deferred.push({element,opacity:parentOpacity}),found?.pinned.push(element);return}let drawChildren=()=>{let inFlexOrGrid=/flex|grid/.test(style.display),children=[];if(style.contentVisibility==="hidden")return;let summary=element instanceof HTMLDetailsElement&&!element.open?element.querySelector(":scope > summary"):void 0;for(let node of element.childNodes){if(summary!==void 0&&node!==summary)continue;if(!(node instanceof Element)){children.push({node,childStyle:null,layer:1,z:0});continue}let childStyle=getComputedStyle(node),rect2;if(childStyle.position!=="fixed"&&childStyle.position!=="sticky"&&childStyle.display!=="contents"&&(rect2=node.getBoundingClientRect(),isEmpty(rect2)||!intersects(rect2)))continue;let[layer,z]=layerOf(childStyle,inFlexOrGrid);children.push({node,childStyle,layer,z,rect:rect2})}children.sort((a,b)=>a.layer-b.layer||a.z-b.z);for(let{node,childStyle,rect:rect2}of children)childStyle?walk(node,opacity,!1,childStyle,rect2):node.nodeType===Node.TEXT_NODE&&(ctx.globalAlpha=opacity,drawText(ctx,node,style,originX,originY,lang,intersects,range))};if(style.display==="contents"){drawChildren();return}let rect=measured??element.getBoundingClientRect();if(isEmpty(rect)||!intersects(rect))return;if(found){if(isDeferred)found.touched=!0;else if(!found.loose){let inline=element.style;found.loose=style.animationName!=="none"||style.backgroundImage!=="none"&&style.backgroundAttachment.includes("fixed")||!!inline&&!!(inline.transform||inline.translate||inline.rotate||inline.scale)}}let box={x:rect.left-originX,y:rect.top-originY,w:rect.width,h:rect.height},shape=clipShape(style.clipPath,box);shape&&(ctx.save(),ctx.clip(shape));try{paintBox(element,style,rect,box,opacity,drawChildren)}finally{shape&&ctx.restore()}},paintBox=(element,style,rect,box,opacity,drawChildren)=>{let radius=Math.min(parseFloat(style.borderTopLeftRadius)||0,rect.width/2,rect.height/2),backdropBlur=/blur\(([\d.]+)px\)/.exec(style.backdropFilter);backdropBlur&&blurBackdrop(ctx,box,radius,Number(backdropBlur[1])),ctx.globalAlpha=opacity;let hasBox=style.backgroundClip!=="text";if(hasBox&&isVisibleColor(style.backgroundColor)&&(ctx.beginPath(),ctx.roundRect(box.x,box.y,box.w,box.h,radius),ctx.fillStyle=style.backgroundColor,ctx.fill()),hasBox&&style.backgroundImage!=="none"){let bounds={...box};region&&(bounds.x=Math.max(box.x,region.left-originX),bounds.y=Math.max(box.y,region.top-originY),bounds.w=Math.min(box.x+box.w,region.right-originX)-bounds.x,bounds.h=Math.min(box.y+box.h,region.bottom-originY)-bounds.y);let area=style.backgroundAttachment.includes("fixed")?{x:-originX,y:-originY,w:innerWidth,h:innerHeight}:box;ctx.save(),ctx.beginPath(),ctx.roundRect(box.x,box.y,box.w,box.h,radius),ctx.clip(),paintBackgrounds(ctx,style,area,bounds,onStale),ctx.restore()}if(style.borderWidth!=="0px"){let sides=SIDES.map(side=>({width:parseFloat(style[`border${side}Width`])||0,line:style[`border${side}Style`],color:style[`border${side}Color`]})),[top,right,bottom,left]=sides.map(side=>side.width),even=sides.every(side=>side.width===top&&side.line===sides[0].line&&side.color===sides[0].color),outer=[[box.x,box.y],[box.x+box.w,box.y],[box.x+box.w,box.y+box.h],[box.x,box.y+box.h]],inner=[[box.x+left,box.y+top],[box.x+box.w-right,box.y+top],[box.x+box.w-right,box.y+box.h-bottom],[box.x+left,box.y+box.h-bottom]];sides.forEach(({width,line,color},i)=>{if(!(!(width>0)||line==="none"||!isVisibleColor(color)||even&&i>0)){if(ctx.save(),ctx.beginPath(),even)ctx.roundRect(box.x+width/2,box.y+width/2,box.w-width,box.h-width,Math.max(0,radius-width/2));else{let[a,b,c,d]=[outer[i],outer[(i+1)%4],inner[(i+1)%4],inner[i]];radius>0&&(ctx.roundRect(box.x,box.y,box.w,box.h,radius),ctx.clip(),ctx.beginPath());for(let[x,y]of[past(a,d),past(b,c),past(c,b),past(d,a)])ctx.lineTo(x,y);ctx.clip(),ctx.beginPath();let from=[(a[0]+d[0])/2,(a[1]+d[1])/2],to=[(b[0]+c[0])/2,(b[1]+c[1])/2];ctx.moveTo(...past(from,to)),ctx.lineTo(...past(to,from))}ctx.lineWidth=width,ctx.strokeStyle=color,ctx.setLineDash(line==="dashed"?[4,3]:[]),ctx.stroke(),ctx.restore()}})}if(element instanceof SVGSVGElement){drawSvg(ctx,element,style.color,box,onStale,cacheKey);return}if(element instanceof HTMLCanvasElement){element.width&&element.height&&isClean(element)&&ctx.drawImage(element,box.x,box.y,box.w,box.h);return}if(element instanceof HTMLImageElement){let src=element.currentSrc||element.src;if(!src)return;let image=element.complete&&element.naturalWidth&&isClean(element,src)?element:imageCopy(src);isLoaded(image,onStale)&&isClean(image,src)&&drawFitted(ctx,image,image.naturalWidth,image.naturalHeight,box,radius,style);return}if(element instanceof HTMLVideoElement){element.readyState>=2&&element.videoWidth&&isClean(element,element.currentSrc)&&drawFitted(ctx,element,element.videoWidth,element.videoHeight,box,radius,style);return}let clips=element!==root&&style.overflow!=="visible"&&element!==document.body&&element!==document.documentElement;clips&&(ctx.save(),ctx.beginPath(),ctx.roundRect(box.x,box.y,box.w,box.h,radius),ctx.clip()),drawChildren(),clips&&ctx.restore()};walk(root,1);for(let i=0;i<deferred.length;i++){if(pinnedIn){let rect=deferred[i].element.getBoundingClientRect();if(!(rect.right>pinnedIn.left&&rect.left<pinnedIn.right&&rect.bottom>pinnedIn.top&&rect.top<pinnedIn.bottom))continue}walk(deferred[i].element,deferred[i].opacity,!0)}ctx.globalAlpha=1}function drawAround(ctx,root,box,reach,options){drawDom(ctx,root,{...options,origin:box,region:{left:box.left-reach,top:box.top-reach,right:box.left+box.width+reach,bottom:box.top+box.height+reach}})}function stepSpring(s,target,{omega,zeta},dt){let d=s.x-target;if(zeta>.9995){let b=s.v+omega*d,e=Math.exp(-omega*dt);s.x=target+(d+b*dt)*e,s.v=(s.v-omega*b*dt)*e}else{let wd=omega*Math.sqrt(1-zeta*zeta),b=(s.v+zeta*omega*d)/wd,e=Math.exp(-zeta*omega*dt),cos=Math.cos(wd*dt),sin=Math.sin(wd*dt),x=(d*cos+b*sin)*e;s.x=target+x,s.v=e*wd*(b*cos-d*sin)-zeta*omega*x}let scale=Math.max(1,Math.abs(target)),settled=Math.abs(s.x-target)<5e-4*scale&&Math.abs(s.v)<.005*scale;return settled&&(s.x=target,s.v=0),!settled}var GLOW={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},MIRROR={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1},GLOW_SMALL={...GLOW,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},GLOW_BRIEF={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},MORPH_GLOW={...GLOW,stack:3.5,hold:.5},MORPH_GLOW_SMALL={...GLOW_SMALL,stack:MORPH_GLOW.stack,hold:MORPH_GLOW.hold},LIGHT={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},SPRINGS={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},PULL={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},COHESION={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function cohesionSoftness(height){return COHESION.on?Math.min(Math.max(COHESION.reach*height,COHESION.reachMin),Math.max(COHESION.reachMin,COHESION.reachMax)):0}var BUD={wait:.117,lead:.05,stagger:.02,from:.5,seed:.35,grown:.55,grownStep:.05,overshoot:.06,softness:.26},HANDED_ON=new WeakSet;var TEMPO_CSS=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function rubberBand(offset,limit,resistance=.55){return limit>0?Math.sign(offset)*limit*(1-1/(Math.abs(offset)*resistance/limit+1)):0}var lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)},mixRgb=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],rgbCss=c=>`rgb(${Math.round(c[0]*255)} ${Math.round(c[1]*255)} ${Math.round(c[2]*255)})`,isVisibleColor2=c=>!!c&&c!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(c)&&!/\/\s*0\)$/.test(c);function surfaceColorOf(el){for(let a=el;a;a=a.parentElement){let c=getComputedStyle(a).backgroundColor;if(isVisibleColor2(c))return c}return document.documentElement.classList.contains("dark")||getComputedStyle(document.documentElement).colorScheme.includes("dark")?"#09090b":"#fafafa"}var DESIGN_HEIGHT=120,DROP_NAMES=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],VERTEX=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,FRAGMENT=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, \xD7 this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (\xD7 its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + \u03A3 r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  float border = min(min(px.x, px.y), min(uSize.x - px.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    outsideCol *= share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;function createEngine(){let glCanvas=document.createElement("canvas"),gl=glCanvas.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!gl)return null;let compile=(type,src)=>{let s=gl.createShader(type);return s?(gl.shaderSource(s,src),gl.compileShader(s),s):null},vs=compile(gl.VERTEX_SHADER,VERTEX),fs=compile(gl.FRAGMENT_SHADER,FRAGMENT),program=gl.createProgram();if(!vs||!fs||!program)return null;if(gl.attachShader(program,vs),gl.attachShader(program,fs),gl.linkProgram(program),!gl.getProgramParameter(program,gl.LINK_STATUS)){for(let s of[vs,fs])gl.getShaderParameter(s,gl.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",gl.getShaderInfoLog(s));return null}gl.useProgram(program),gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()),gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);let attr=gl.getAttribLocation(program,"a");gl.enableVertexAttribArray(attr),gl.vertexAttribPointer(attr,2,gl.FLOAT,!1,0,0);let layer=()=>{let canvas=document.createElement("canvas");return{canvas,ctx:canvas.getContext("2d")}},filters=mipmapped=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mipmapped?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)},texture=mipmapped=>{let tex=gl.createTexture();return gl.bindTexture(gl.TEXTURE_2D,tex),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4)),filters(mipmapped),mipmapped&&gl.generateMipmap(gl.TEXTURE_2D),tex},strip=layer(),upload=(to,from,mipmapped,part)=>{let w=from.width,h=from.height;if(!to.tex||to.w!==w||to.h!==h?(to.tex&&gl.deleteTexture(to.tex),to.tex=gl.createTexture(),gl.bindTexture(gl.TEXTURE_2D,to.tex),filters(mipmapped),gl.texStorage2D(gl.TEXTURE_2D,mipmapped?Math.floor(Math.log2(Math.max(w,h)))+1:1,gl.RGBA8,w,h),to.w=w,to.h=h,part=null):gl.bindTexture(gl.TEXTURE_2D,to.tex),part&&strip.ctx){let sw=Math.min(w,Math.max(strip.canvas.width,part.w)),sh=Math.min(h,Math.max(strip.canvas.height,part.h));(strip.canvas.width!==sw||strip.canvas.height!==sh)&&(strip.canvas.width=sw,strip.canvas.height=sh),part={x:Math.min(part.x,w-sw),y:Math.min(part.y,h-sh),w:sw,h:sh};let c=strip.ctx;c.globalCompositeOperation="copy",c.imageSmoothingEnabled=!1,c.drawImage(from,part.x,part.y,part.w,part.h,0,0,part.w,part.h),gl.texSubImage2D(gl.TEXTURE_2D,0,part.x,h-part.y-part.h,gl.RGBA,gl.UNSIGNED_BYTE,strip.canvas)}else part=null,gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,from);return mipmapped&&gl.generateMipmap(gl.TEXTURE_2D),part??null},back=layer(),front=layer();if(!back.ctx||!front.ctx)return null;let LAYER_SIZES=12,layersOf=new Map,layerUse=0,sized=(w,h)=>{let l=layer();return l.canvas.width=w,l.canvas.height=h,l},layersFor=(w,h,fw,fh)=>{let key2=`${w}x${h}|${fw}x${fh}`,l=layersOf.get(key2);if(!l){if(layersOf.size>=LAYER_SIZES){let oldest="",least=1/0;for(let[k,o]of layersOf)o.used<least&&([oldest,least]=[k,o.used]);let gone=layersOf.get(oldest);for(let o of gone?[gone.back,gone.front]:[])o&&(o.canvas.width=o.canvas.height=0);layersOf.delete(oldest)}layersOf.set(key2,l={back:sized(w,h),front:null,used:0})}return fw&&!l.front&&(l.front=sized(fw,fh)),l.used=++layerUse,l},BACK_SKIP={most:2},backSkipOf=(m,dpr)=>{let r=m.refraction;if(!r||m.blob?.material||clamp(r.blurMix??1)<1)return 0;let soft=Math.max(0,r.blur??0)*Math.min(1,Math.max(.05,m.tune?.frostEdge??1))*dpr;return soft>0?clamp(Math.floor(Math.log2(soft*.8)-.5),0,BACK_SKIP.most):0},painted=new Map,around=layer();if(!around.ctx)return null;let pictured=[],mirrored=new Map,AROUND_SCALE=.5,AROUND_EVERY=400,AROUND_WAIT=2e3,busy=!1,ranLast=!1,blank={back:texture(!0),front:texture(!1)};gl.activeTexture(gl.TEXTURE3),gl.bindTexture(gl.TEXTURE_2D,blank.front),gl.activeTexture(gl.TEXTURE0);let REPAINT_EVERY=120;gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!0),gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),gl.uniform1i(gl.getUniformLocation(program,"uBack"),0),gl.uniform1i(gl.getUniformLocation(program,"uFront"),1),gl.uniform1i(gl.getUniformLocation(program,"uAround"),2);let FROST_PASS={area:15e4,sigma:5,texel:2.5,most:3};gl.uniform1i(gl.getUniformLocation(program,"uFrostPic"),3);let frostPassAt=gl.getUniformLocation(program,"uFrostPass"),frostPassHeld=0,frostPic={tex:null,fbo:null,w:0,h:0,broken:!1},frostRoom=(w,h)=>{if(frostPic.broken)return!1;if(frostPic.tex&&frostPic.w>=w&&frostPic.h>=h)return!0;let tw=Math.max(frostPic.w,w),th=Math.max(frostPic.h,h);return frostPic.tex&&gl.deleteTexture(frostPic.tex),frostPic.tex=gl.createTexture(),gl.activeTexture(gl.TEXTURE3),gl.bindTexture(gl.TEXTURE_2D,frostPic.tex),filters(!1),gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,tw,th),frostPic.fbo??(frostPic.fbo=gl.createFramebuffer()),gl.bindFramebuffer(gl.FRAMEBUFFER,frostPic.fbo),gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,frostPic.tex,0),frostPic.broken=gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE,gl.bindFramebuffer(gl.FRAMEBUFFER,null),frostPic.w=tw,frostPic.h=th,!frostPic.broken},locations=new Map,u=name=>(locations.has(name)||locations.set(name,gl.getUniformLocation(program,name)),locations.get(name)??null),sent=[],names=[],sizes=[],set=(name,a,b,c,d)=>{names.push(name),sizes.push(b===void 0?1:c===void 0?2:d===void 0?3:4),sent.push(a,b??0,c??0,d??0)},held=new Map,send=()=>{for(let i=0;i<names.length;i++){let at=i*4,a=sent[at],b=sent[at+1],c=sent[at+2],d=sent[at+3],h=held.get(names[i]);if(h&&h[0]===a&&h[1]===b&&h[2]===c&&h[3]===d)continue;h?[h[0],h[1],h[2],h[3]]=[a,b,c,d]:held.set(names[i],h=[a,b,c,d]);let to=u(names[i]);sizes[i]===1?gl.uniform1f(to,a):sizes[i]===2?gl.uniform2f(to,a,b):sizes[i]===3?gl.uniform3f(to,a,b,c):gl.uniform4f(to,a,b,c,d)}},shown=new WeakMap,views=new Set,reduced=window.matchMedia("(prefers-reduced-motion: reduce)"),dead=!1,probeCanvas=document.createElement("canvas");probeCanvas.width=probeCanvas.height=1;let probe=probeCanvas.getContext("2d",{willReadFrequently:!0}),ABSOLUTE=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,resolved=new Map,resolveColor=css=>{if(!probe)return[1,1,1,1];let fixed=ABSOLUTE.test(css)&&!/currentcolor/i.test(css),known=fixed?resolved.get(css):void 0;if(known)return[known[0],known[1],known[2],known[3]];let span=document.createElement("span");span.style.color=css,document.body.appendChild(span);let computed=getComputedStyle(span).color;span.remove(),probe.clearRect(0,0,1,1),probe.fillStyle=computed,probe.fillRect(0,0,1,1);let[r,g,b,a]=probe.getImageData(0,0,1,1).data;return fixed&&(resolved.size>400&&resolved.clear(),resolved.set(css,[r/255,g/255,b/255,a/255])),[r/255,g/255,b/255,a/255]},pointer={x:0,y:0,active:!1,moved:!1,mix:0},beam={x:0,y:0,over:null,id:-1},lights=new Map,relit=!1,hostOf=v=>v.canvas.parentElement,onBlob=s=>!!s.blob&&Math.abs(beam.x-(s.sx-s.bodyX+s.blob.x))<=s.blob.hx&&Math.abs(beam.y-(s.sy+s.blob.y))<=s.blob.hy,under=(v,s)=>{if((Math.abs(beam.x-s.sx)>s.hx||Math.abs(beam.y-s.sy)>s.hy)&&!onBlob(s))return!1;if(s.free)return!0;let host=hostOf(v);return!!host&&beam.over instanceof Node&&host.contains(beam.over)&&!host.matches(':disabled, [data-disabled], [aria-disabled="true"]')},innermost=v=>{let host=hostOf(v);for(let[other,s]of lights){let inner=hostOf(other);if(other!==v&&!s.free&&other.visible&&host&&inner&&inner!==host&&host.contains(inner)&&under(other,s))return!1}return!0},stepLight=(v,dt,still)=>{let s=lights.get(v);if(!s)return!1;let held2=s.press||s.key,target=LIGHT.on&&held2?LIGHT.press:0;if(still){let changed=s.glow.x!==target;return s.glow.x=target,s.glow.v=0,changed}return stepSpring(s.glow,target,held2?{omega:2*Math.PI/Math.max(LIGHT.rise,.01),zeta:clamp(1-LIGHT.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(LIGHT.fade,.01),zeta:1},dt)},CHOICES=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",flashes=new Map,flashTune=(small,brief=!1)=>{if(brief)return{...flashTune(small),...GLOW_BRIEF};if(small<=0)return GLOW;if(small>=1)return GLOW_SMALL;let mixed={...GLOW};for(let name of Object.keys(mixed))mixed[name]=lerp(GLOW[name],GLOW_SMALL[name],small);return mixed},flash=(v,x,y,choice,on,halo=!1,brief=!1)=>{let host=hostOf(v);if(!host)return null;let f=flashes.get(v);f||flashes.set(v,f={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let r=host.getBoundingClientRect();f.glow.x<.08&&(f.spread.x=f.spread.v=0),f.x=x===void 0?0:clamp(x-(r.left+r.width/2),-r.width/2,r.width/2),f.y=y===void 0?0:clamp(y-(r.top+r.height/2),-r.height/2,r.height/2),f.choice=!!choice,f.halo=halo,f.brief=brief,f.height=(choice??on??host).offsetHeight,f.small=choice?0:1-smooth(2,2.4,(on??host).offsetWidth/Math.max(f.height,1));let tune=flashTune(f.small,f.brief);return f.level=Math.min(Math.max(f.glow.x,0)+(choice?tune.select:1),tune.stack),f.hold=tune.hold,wake(),f},stepFlash=(v,dt,still)=>{let f=flashes.get(v);if(!f)return!1;if(still){let changed=f.glow.x!==0;return f.glow.x=f.glow.v=f.spread.x=f.spread.v=f.hold=0,changed}let lit=f.by!==-1||f.key||f.hold>0,holding=f.hold>0;f.hold=Math.max(0,f.hold-dt);let tune=flashTune(f.small,f.brief),a=stepSpring(f.glow,lit?f.level:0,{omega:lit?tune.riseSpeed:tune.fadeSpeed,zeta:1},dt),b=stepSpring(f.spread,lit||f.glow.x>.004?1:0,{omega:tune.spreadSpeed,zeta:1},dt);return holding||a||b&&f.glow.x>.004},flashOf=v=>{let f=flashes.get(v);if(!f||f.glow.x<=.004)return;let tune=flashTune(f.small,f.brief),k=Math.max(.5,v.grow??1),far=clamp(f.spread.x),reach=f.choice?tune.selectReach+tune.selectSpread*far:tune.reach+tune.spread*far;return{x:f.x/k,y:f.y/k,r:f.height*reach,amount:Math.max(0,f.glow.x)*tune.amount,blob:1,halo:f.halo?{around:"body",amount:tune.halo}:void 0}},pulls=new Map,pulledOf=v=>{let p=pulls.get(v);return p||pulls.set(v,p={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),p},restOf=(host,p)=>{let r=host.getBoundingClientRect();return{x:r.left+r.width/2-p.x.x,y:r.top+r.height/2-p.y.x}},letGo=(v,p)=>{p.by=null,v.held=!1},stepPull=(v,dt,still)=>{let p=pulls.get(v);if(!p&&v.grow===void 0)return!1;let host=hostOf(v);if(!host)return!1;let s=p??pulledOf(v);s.by&&(v.pull!==!0||!PULL.on)&&letGo(v,s);let sx=1,sy=1,moving=!1;if(still)s.x.x=s.x.v=s.y.x=s.y.v=s.driftX=s.driftY=0;else if(s.by||s.x.x!==0||s.y.x!==0||s.x.v!==0||s.y.v!==0||s.driftX!==0||s.driftY!==0){let w=Math.max(host.offsetWidth,1),h=Math.max(host.offsetHeight,1),size=Math.max(w,h),small=size<=PULL.smallUntil,tx=0,ty=0,by=s.by;if(by){let at2=restOf(host,s),dx=small?by.nowX-by.x-(at2.x-by.cx):by.nowX-clamp(by.nowX,at2.x-w/2,at2.x+w/2),dy=small?by.nowY-by.y-(at2.y-by.cy):by.nowY-clamp(by.nowY,at2.y-h/2,at2.y+h/2),limit=small?PULL.smallReach+PULL.smallReachPerPx*size:Math.min(PULL.reachMax,PULL.reach+PULL.reachPerPx*size);tx=rubberBand(dx,limit,PULL.resistance),ty=rubberBand(dy,limit,PULL.resistance),dt>0&&(s.driftX+=((at2.x-by.lastX)/dt-s.driftX)*Math.min(1,dt*PULL.driftIn),s.driftY+=((at2.y-by.lastY)/dt-s.driftY)*Math.min(1,dt*PULL.driftIn)),by.lastX=at2.x,by.lastY=at2.y}else s.driftX=Math.abs(s.driftX)<1?0:s.driftX*Math.exp(-dt*PULL.driftOut),s.driftY=Math.abs(s.driftY)<1?0:s.driftY*Math.exp(-dt*PULL.driftOut);let spring=by?{omega:2*Math.PI/(PULL.follow+PULL.followPerPx*by.size),zeta:1}:{omega:2*Math.PI/PULL.release,zeta:1-PULL.releaseBounce},mx=stepSpring(s.x,tx,spring,dt),my=stepSpring(s.y,ty,spring,dt),most=small?PULL.smallStretchMax:PULL.stretchMax,along2=(pull,length,drift)=>Math.min(most,PULL.stretch*Math.abs(pull.x)/length+PULL.stretchPerSpeed*Math.abs(pull.v)+PULL.stretchPerDrift*Math.abs(drift)),kx=along2(s.x,w,s.driftX),ky=along2(s.y,h,s.driftY);sx=(1+kx)/Math.sqrt(1+ky),sy=(1+ky)/Math.sqrt(1+kx),moving=!!by||mx||my||s.driftX!==0||s.driftY!==0}let on=Math.abs(s.x.x)>.01||Math.abs(s.y.x)>.01,px=`${s.x.x.toFixed(3)}px`,py=`${s.y.x.toFixed(3)}px`,moved=on?s.own?`calc(${s.own[0]} + ${px}) calc(${s.own[1]??"0px"} + ${py})`:`${px} ${py}`:"",grow=v.grow??1,even=Math.abs(sx-1)<1e-4&&Math.abs(sy-1)<1e-4,scaled=even?grow===1?"":grow.toFixed(4):`${(grow*sx).toFixed(5)} ${(grow*sy).toFixed(5)}`;(moved!==s.moved||scaled!==s.scaled)&&(moving=!0),moved!==s.moved&&(host.style.translate=s.moved=moved),scaled!==s.scaled&&(host.style.scale=s.scaled=scaled);let at=v.pulled??(v.pulled={x:0,y:0,sx:1,sy:1});return at.x=on?s.x.x:0,at.y=on?s.y.x:0,at.sx=even?1:sx,at.sy=even?1:sy,moving},aimOf=m=>{let dx=pointer.x-m.screenX,dy=pointer.y-m.screenY,d=Math.hypot(dx,dy),mix=m.cursorLight?pointer.mix:0;return{aim:mix>0&&d>.5?Math.round(Math.atan2(dy,dx)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix}},shineOf=(lit,m)=>{let shine=LIGHT.on&&m.pointerLight!==!1?clamp(lit.glow.x):0;if(shine<=0)return null;let pageL=.2126*m.surface[0]+.7152*m.surface[1]+.0722*m.surface[2],side=lit.onBlob&&lit.blob?Math.max(lit.blob.hx,lit.blob.hy):Math.max(m.hx,m.hy),span=clamp(LIGHT.size*2*side,LIGHT.sizeMin,Math.max(LIGHT.sizeMin,LIGHT.sizeMax));return[lit.x,lit.y,span,shine*clamp(lerp(LIGHT.strengthDark,LIGHT.strength,smooth(.25,.6,pageL)))]},NEAR=4,NEAR_NAMES=Array.from({length:NEAR},(_,i)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(name=>`${name}[${i}]`)),NEAR_PAIR=Array.from({length:NEAR},(_,i)=>`uNearPair[${i}]`),NEAR_VALUES=NEAR_NAMES[0].length*4+2,mirrorOf=m=>m.refraction?m.strength*Math.max(0,m.tune?.mirror??1)*clamp((1-m.refraction.frost)/.4):0,mirrorShapeOf=m=>{let reached=m.reflection?clamp(m.reflection.height*MIRROR.reach,MIRROR.reachMin,Math.max(MIRROR.reachMin,MIRROR.reachMax)):0;return{deep:Math.max(.01,MIRROR.depth)*Math.max(1,Math.min(m.hx,m.hy,reached||1/0)),reach:mirrorOf(m)>0&&m.reflection?reached:0,soft:Math.max(0,MIRROR.soft)*reached}},nears=new Map,shownButtons=new Set,meltsChanged=!1,measure=(v,m)=>{let host=hostOf(v);if(!host||!m||m.width<2||m.height<2)return null;let g=m.scale&&m.scale>0?m.scale:1,radius=Math.max(0,Math.min(m.radius,m.hx-.5,m.hy-.5)),band=m.refraction?(m.band??0)*m.unit:0;return{v,m,host,g,sx:m.screenX,sy:m.screenY,x:m.screenX+m.bodyX*g,y:m.screenY,hx:Math.max(m.hx,.5*m.unit)*g,hy:Math.max(m.hy,.5*m.unit)*g,r:radius*g,fr:Math.min(Math.max(radius,band),Math.max(0,Math.min(m.hx,m.hy)-.5))*g,rest:DESIGN_HEIGHT*m.unit*g,du:m.unit*g}},nearValues=(a,b,k,join,out)=>{let to=1/a.du,m=b.m,r=m.refraction,width=m.border?Math.max(0,m.borderWidth??1):0,line=m.border??m.color;out.push((b.x-a.sx)*to,(b.y-a.sy)*to,b.hx*to,b.hy*to),out.push(b.r*to,b.fr*to,Math.max(k*to,.001),Math.max(m.bevel,2)*b.du*to),out.push(m.color[0],m.color[1],m.color[2],r?clamp(r.frost):0),out.push(line[0],line[1],line[2],width>0?clamp(m.borderAlpha??1):0),out.push((r?.refract??0)*b.du*to,r?1:0,width*b.g*to,aimOf(m).aim),out.push(m.shadow*m.strength,m.shadowSoftness*b.du*to,m.shadowOffset*b.du*to,b.du*to);let shapeB=mirrorShapeOf(m),mine=mirrorOf(a.m);out.push(shapeB.deep*b.g*to,shapeB.reach*b.g*to,shapeB.soft*b.g*to,mine>0?mirrorOf(m)/mine:0);let glow=m.glow??flashOf(b.v);glow?out.push((b.sx+glow.x*b.g-a.sx)*to,(b.sy+glow.y*b.g-a.sy)*to,glow.r*b.g*to,Math.max(0,glow.amount)):out.push(0,0,1,0);let lit=lights.get(b.v),light=lit?shineOf(lit,m):null;light?out.push((b.sx+light[0]*b.g-a.sx)*to,(b.sy+light[1]*b.g-a.sy)*to,light[2]*b.g*to,light[3]):out.push(0,0,1,0),out.push(a.host.compareDocumentPosition(b.host)&Node.DOCUMENT_POSITION_FOLLOWING?1:0,join)},cohere=lensOf=>{let pool=[],showing=new Set;for(let v of views){if(v.button!==!0||!v.visible)continue;showing.add(v);let m=lensOf.get(v);m===void 0&&lensOf.set(v,m=v.lens(!1));let at=measure(v,m);at&&pool.push(at)}shownButtons=showing;let changed=new Set,regrouped=new Set,melted=new Set;for(let a of pool){let found=[];for(let b of pool){if(b===a||a.host.contains(b.host)||b.host.contains(a.host))continue;let soft=cohesionSoftness(Math.min(a.rest,b.rest));if(soft<=0)continue;let gap=Math.max(Math.abs(b.x-a.x)-a.hx-b.hx,Math.abs(b.y-a.y)-a.hy-b.hy),k=soft*(1-smooth(.5,1,gap/soft));k>.05&&found.push({b,gap,k,join:(1-smooth(soft/4,soft/2,gap))*clamp(COHESION.light)})}found.sort((p,q)=>p.gap-q.gap);let values=[],hosts=[];for(let{b,k,join}of found.slice(0,NEAR))nearValues(a,b,k,join,values),hosts.push(b.host);let was=nears.get(a.v);((was?.length??0)!==values.length||values.some((x,i)=>x!==was[i]))&&changed.add(a.v),values.length?(nears.set(a.v,values),melted.add(a.v)):nears.delete(a.v);let before=a.v.near??[];(before.length!==hosts.length||hosts.some(h=>!before.includes(h)))&&(a.v.near=hosts.length?hosts:void 0,regrouped.add(a.v))}for(let v of[...nears.keys()])melted.has(v)||(nears.delete(v),changed.add(v));return{changed,regrouped}},PART={grain:32,most:.85},partOf=(v,m,dpr,devW,devH,skip)=>{let r=m.refraction;if(!r?.part||skip||(r.blur??0)>0||(r.radial??0)>0||r.bezel&&r.bezel.depth>0||r.magnify<=-1||m.blob||m.droplet&&m.droplet.r>0||m.droplets?.length||v.button===!0&&COHESION.on&&nears.get(v)?.length)return null;let unit=m.unit,s=r.magnify>=0?1:1/(1+r.magnify),hx=Math.max(m.hx,unit/2)+2,hy=Math.max(m.hy,unit/2)+2,push=Math.abs(r.refract)*(1+.35*Math.abs(r.dispersion))*unit,lod=Math.max(r.blurCenter,r.blurEdge)+Math.log2(Math.max(unit*dpr/2.27,.001)),reach=2**(Math.ceil(Math.max(lod,0))+2)+4,span=(lo,hi,size)=>{let from=Math.max(0,Math.floor(clamp(lo*dpr,0,size)-reach)),to=Math.min(size,Math.ceil(clamp(hi*dpr,0,size)+reach)),length=Math.min(size,Math.ceil((to-from)/PART.grain)*PART.grain);return[Math.max(0,Math.min(from,size-length)),length]},[x,w]=span(m.cx+Math.min(0,s*(m.bodyX-hx))-push,m.cx+Math.max(0,s*(m.bodyX+hx))+push,devW),[y,h]=span(m.cy-s*hy-push,m.cy+s*hy+push,devH);return w*h<PART.most*devW*devH?{x,y,w,h}:null},holds=(held2,part)=>!held2||!!part&&held2.x<=part.x&&held2.y<=part.y&&held2.x+held2.w>=part.x+part.w&&held2.y+held2.h>=part.y+part.h,SHOWN={pad:3,most:.85},shownOf=(m,dpr,devW,devH,melted,halo)=>{if(melted||halo||m.blob||m.droplet&&m.droplet.r>0||m.droplets?.length)return null;let unit=m.unit,hx=Math.max(m.hx/unit,.5),hy=Math.max(m.hy/unit,.5),side=hx,up=hy,down=hy;if(m.shadow*m.strength>0){let soft=m.shadowSoftness,off=m.shadowOffset;if(!(soft>0)||!Number.isFinite(off))return null;side=hx+1.5*soft,up=hy+Math.max(0,soft-off,1.5*soft-1.6*off),down=hy+Math.max(0,soft+off,1.5*soft+1.6*off)}let k=unit*dpr,cx=(m.cx+m.bodyX)/unit,cy=m.cy/unit,x0=Math.max(0,Math.floor((cx-side)*k)-SHOWN.pad),x1=Math.min(devW,Math.ceil((cx+side)*k)+SHOWN.pad),y0=Math.max(0,Math.floor((cy-up)*k)-SHOWN.pad),y1=Math.min(devH,Math.ceil((cy+down)*k)+SHOWN.pad);return x1>x0&&y1>y0&&(x1-x0)*(y1-y0)<SHOWN.most*devW*devH?{x:x0,y:y0,w:x1-x0,h:y1-y0}:null},draw=(v,refresh,repaint,read)=>{let m=read!==void 0?read:v.lens(refresh),on=shown.get(v);if(on||shown.set(v,on={sent:[],box:""}),!m||m.width<2||m.height<2){v.ctx.clearRect(0,0,v.canvas.width,v.canvas.height),on.sent.length=0;return}let box=`${m.left}|${m.top}|${m.width}|${m.height}`;if(box!==on.box){on.box=box;let st=v.canvas.style;st.left=`${m.left}px`,st.top=`${m.top}px`,st.width=`${m.width}px`,st.height=`${m.height}px`}let dpr=Math.min(window.devicePixelRatio||1,2),devW=Math.max(2,Math.round(m.width*dpr)),devH=Math.max(2,Math.round(m.height*dpr));(v.canvas.width!==devW||v.canvas.height!==devH)&&(v.canvas.width=devW,v.canvas.height=devH,on.sent.length=0);let unit=m.unit,r=m.refraction,fresh=!0,p,layers,fronted=!!r&&r.paint.length>1,skip=backSkipOf(m,dpr),part=r?.part?partOf(v,m,dpr,devW,devH,skip):null;if(r){p=painted.get(v),p||painted.set(v,p={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null});let now=performance.now(),sized2=p.w===devW&&p.h===devH&&p.skip===skip,held2=holds(p.held,part);if(fresh=!repaint&&sized2&&held2&&now-p.at<REPAINT_EVERY,!fresh){let bw=skip?Math.max(2,Math.ceil(devW/2**skip)):devW,bh=skip?Math.max(2,Math.ceil(devH/2**skip)):devH,l=layersFor(bw,bh,fronted?devW:0,fronted?devH:0);l.back.ctx.setTransform(1,0,0,1,0,0),l.back.ctx.clearRect(0,0,bw,bh),skip?l.back.ctx.setTransform(bw/m.width,0,0,bh/m.height,0,0):l.back.ctx.setTransform(dpr,0,0,dpr,0,0),fronted&&l.front&&(l.front.ctx.setTransform(1,0,0,1,0,0),l.front.ctx.clearRect(0,0,devW,devH),l.front.ctx.setTransform(dpr,0,0,dpr,0,0)),fresh=r.paint(l.back.ctx,(l.front??front).ctx)===!1&&sized2&&held2,fresh||(layers=l,p.w=devW,p.h=devH,p.skip=skip,p.at=now)}}sent.length=names.length=sizes.length=0;let clear=r?clamp((1-r.frost)/.4):0,mirror=m.strength*Math.max(0,m.tune?.mirror??1)*clear,f=mirror>.001?m.reflection:void 0;if(refresh&&m.reflection&&!f){let idle=mirrored.get(v);idle&&(idle.due=!0)}let picture;if(f){let a=mirrored.get(v);a||mirrored.set(v,a={pic:{tex:null,w:0,h:0},w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1});let taken=a,reach=clamp(f.height*MIRROR.reach,MIRROR.reachMin,Math.max(MIRROR.reachMin,MIRROR.reachMax)),aw=Math.max(2,Math.ceil((m.width+2*reach)*AROUND_SCALE)),ah=Math.max(2,Math.ceil((m.height+2*reach)*AROUND_SCALE)),now=performance.now();if((refresh||f.live&&repaint||a.w!==aw||a.h!==ah||a.reach!==reach)&&(a.due=!0),a.due&&a.w&&busy&&!f.live&&now-a.at<AROUND_WAIT)a.busy=!0;else if(a.due&&a.w&&now-a.at<AROUND_EVERY)a.timer||(a.timer=window.setTimeout(()=>{taken.timer=0,mirrored.get(v)===taken&&(v.repaint=!0,wake())},AROUND_EVERY-(now-a.at)));else if(a.due){a.due=!1,(around.canvas.width!==aw||around.canvas.height!==ah)&&(around.canvas.width=aw,around.canvas.height=ah);let c=around.ctx;c.setTransform(1,0,0,1,0,0),c.clearRect(0,0,aw,ah),c.setTransform(AROUND_SCALE,0,0,AROUND_SCALE,reach*AROUND_SCALE,reach*AROUND_SCALE),f.paint(c,reach),picture=a,a.w=aw,a.h=ah,a.at=now,a.left=m.left,a.top=m.top,a.reach=reach,pictured.push(a),fresh=!1}set("uAroundBox",(a.left-m.left-a.reach)/unit,(a.top-m.top-a.reach)/unit,a.w/AROUND_SCALE/unit,a.h/AROUND_SCALE/unit),set("uAroundScale",AROUND_SCALE*unit),set("uReach",reach/unit)}else set("uAroundBox",0,0,1,1),set("uAroundScale",1),set("uReach",0);set("uTextured",r?1:0),set("uRefract",r?.refract??0),set("uMag",r?.magnify??0),set("uDisp",r?.dispersion??0),set("uBlurCenter",r?.blurCenter??0),set("uBlurEdge",r?.blurEdge??0),set("uBlurShift",Math.log2(Math.max(unit*dpr/2.27,.001))),set("uFrost",r?.frost??0),set("uBackSkip",skip),set("uFrostBlur",Math.max(0,r?.blur??0)/unit),set("uFrostMix",clamp(r?.blurMix??1));let radial=Math.max(0,r?.radial??0);set("uRadial",radial*window.innerWidth/unit,radial*window.innerHeight/unit);let bezel=r?.bezel&&r.bezel.depth>0?r.bezel:void 0;set("uBezel",bezel?bezel.depth/unit:0,bezel?bezel.bend/unit:0,bezel?clamp(bezel.zoom??1,.25,8):1,bezel?Math.max(0,bezel.split??0):0),set("uBezelShine",bezel?clamp(bezel.shine??0):0),set("uCssPx",1/unit),set("uSize",devW,devH),set("uUnit",unit*dpr),set("uDevicePx",1/(unit*dpr)),set("uCenter",m.cx/unit,m.cy/unit),set("uHalf",Math.max(m.hx/unit,.5),Math.max(m.hy/unit,.5));let radius=Math.max(0,Math.min(m.radius,m.hx-.5,m.hy-.5)/unit);set("uRadius",radius);let band=r?bezel?bezel.depth/unit:m.band??0:0;set("uBand",band);let field=corner=>Math.min(Math.max(corner,band),Math.max(0,(Math.min(m.hx,m.hy)-.5)/unit));set("uFieldRadius",field(radius));let[tl,tr,br,bl]=m.corners?m.corners.map(corner=>Math.max(0,Math.min(corner,m.hx-.5,m.hy-.5)/unit)):[radius,radius,radius,radius];set("uCorners",tl,tr,br,bl),set("uFieldCorners",field(tl),field(tr),field(br),field(bl)),set("uBodyX",m.bodyX/unit),set("uDrop",(m.droplet?.x??0)/unit,(m.droplet?.r??0)/unit,(m.droplet?.k??0)/unit);let drops=m.droplets,dropCount=drops?Math.min(DROP_NAMES.length,drops.length):0;set("uDropCount",dropCount);for(let i=0;i<dropCount;i++)set(DROP_NAMES[i],drops[i].x/unit,drops[i].y/unit,drops[i].r/unit,drops[i].k/unit);let blob=m.blob;set("uBlob",(blob?.x??0)/unit,(blob?.y??0)/unit,(blob?.hx??0)/unit,(blob?.hy??0)/unit),set("uBlobShape",(blob?.r??0)/unit,(blob?.k??0)/unit),set("uBlobNeck",(blob?.neck?.x??0)/unit,(blob?.neck?.w??0)/unit),set("uBlobFade",blob?.fade?.amount??0,blob?.fade?.reach??.5);let mat=blob?.material;set("uBlobMat",clamp(mat?.frost??0),Math.max(0,mat?.blur??0)/unit,Math.max(.05,mat?.bendCurve??1.6),.35*Math.max(.05,mat?.bendDepth??1)),set("uBlobLine",Math.max(0,mat?.borderWidth??0)/unit,clamp(mat?.borderAlpha??0),mat?1:0,clamp(mat?.borderShade??1));let look=mat?.color??m.color;set("uBlobLook",look[0],look[1],look[2],Math.max(0,mat?.saturation??m.tune?.saturation??1)),set("uBevel",Math.max(m.bevel,2));let k=m.tune??{};set("uRim",.55*m.strength*(k.rim??1)),set("uCaustic",.08*m.strength*(k.caustic??1)),set("uInner",.1*m.strength*(k.inner??1)),set("uTopRefl",.3*m.strength*(k.reflection??1)),set("uTopBase",.02*m.strength*(k.reflection??1)),set("uRimWidth",Math.max(.05,k.rimWidth??1)),set("uFresnel",.02*(k.fresnel??1));let reached=m.reflection?clamp(m.reflection.height*MIRROR.reach,MIRROR.reachMin,Math.max(MIRROR.reachMin,MIRROR.reachMax)):0,deep=Math.max(.01,MIRROR.depth)*Math.max(1,Math.min(m.hx,m.hy,reached||1/0))/unit;set("uMirror",clamp(MIRROR.line)*mirror,MIRROR.band*mirror,deep,clamp(MIRROR.dim)),set("uSoft",Math.max(0,MIRROR.soft)*reached/unit);let shares=Math.max(MIRROR.near+MIRROR.mid+MIRROR.far,.001);set("uSeen",MIRROR.near/shares,MIRROR.mid/shares,MIRROR.far/shares,Math.max(0,MIRROR.gain)),set("uBounce",Math.max(0,MIRROR.bounce),clamp(MIRROR.tint)*clear),set("uFall",Math.max(.05,MIRROR.fall)),set("uUnder",Math.max(0,MIRROR.under),Math.max(MIRROR.under+.001,MIRROR.underFull)),set("uBendCurve",Math.max(.05,k.bendCurve??1.6)),set("uEdgeBand",.35*Math.max(.05,k.bendDepth??1)),set("uSaturation",Math.max(0,k.saturation??1)),set("uFrostEdge",Math.max(.05,k.frostEdge??1)),set("uShadow",m.shadow*m.strength),set("uShadowSoft",m.shadowSoftness),set("uShadowOffset",m.shadowOffset),set("uShadowFlush",m.shadowFlush?1:0),set("uSurface",...m.surface),set("uColor",...m.color),set("uEdgeClear",m.edgeClear),set("uBorder",...m.border??m.color);let outlined=m.outline&&m.outline.alpha>0?Math.max(0,m.outline.width):0;set("uBorderWidth",m.border?(Math.max(0,m.borderWidth??1)+outlined)/unit:0),set("uOutline",...m.outline?.color??m.color,outlined?clamp(m.outline.alpha):0),set("uOutlineWidth",outlined/unit),set("uBorderAlpha",clamp(m.borderAlpha??1));let{aim,mix:lightMix}=aimOf(m);set("uLightDir",Math.cos(aim),Math.sin(aim)),set("uLightMix",lightMix);let glow=m.glow??flashOf(v);set("uGlow",(glow?.x??0)/unit,(glow?.y??0)/unit,(glow?.r??0)/unit,Math.max(0,glow?.amount??0)),set("uGlowHalo",glow?.halo?glow.halo.around==="blob"&&blob?2:1:0,clamp(glow?.halo?.amount??0)),set("uGlowBlob",clamp(glow?.blob??1));let lit=lights.get(v),shared=m.lightOf&&m.lightOf!==v?lights.get(m.lightOf):void 0;if(shared)lit={...shared,x:shared.x+shared.sx-shared.bodyX-m.screenX,y:shared.y+shared.sy-m.screenY};else if(LIGHT.on&&m.pointerLight!==!1){if(!lit){let host=hostOf(v);lit={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!host&&getComputedStyle(host).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},lights.set(v,lit)}lit.sx=m.screenX+m.bodyX,lit.sy=m.screenY,lit.hx=m.hx,lit.hy=m.hy,lit.bodyX=m.bodyX,lit.blob=blob?{x:blob.x,y:blob.y,hx:blob.hx,hy:blob.hy}:null;let press=lit.press||beam.id!==-1&&under(v,lit)&&innermost(v);press!==lit.press&&(relit=!0,press&&(lit.x=beam.x-m.screenX,lit.y=beam.y-m.screenY,lit.onBlob=onBlob(lit)&&(Math.abs(beam.x-lit.sx)>lit.hx||Math.abs(beam.y-lit.sy)>lit.hy))),lit.press=press}let light=lit?shineOf(lit,m):null;light?set("uLight",light[0]/unit,light[1]/unit,light[2]/unit,light[3]):set("uLight",0,0,1,0);let near=v.button===!0&&COHESION.on?nears.get(v):void 0,count=near?Math.min(NEAR,near.length/NEAR_VALUES):0;set("uNearCount",count),count&&set("uNearFade",Math.max(.01,COHESION.lightFade));for(let i=0;i<count;i++){let names2=NEAR_NAMES[i];for(let j=0;j<names2.length;j++){let at=i*NEAR_VALUES+j*4;set(names2[j],near[at],near[at+1],near[at+2],near[at+3])}set(NEAR_PAIR[i],near[i*NEAR_VALUES+NEAR_VALUES-2],near[i*NEAR_VALUES+NEAR_VALUES-1])}if(fresh&&on.sent.length===sent.length&&sent.every((value,i)=>value===on.sent[i]))return;on.sent=sent.slice(),(glCanvas.width<devW||glCanvas.height<devH)&&(glCanvas.width=Math.max(glCanvas.width,devW),glCanvas.height=Math.max(glCanvas.height,devH)),gl.viewport(0,0,devW,devH),gl.activeTexture(gl.TEXTURE0),p&&layers?p.held=upload(p.back,layers.back.canvas,!0,part):gl.bindTexture(gl.TEXTURE_2D,p?.back.tex??blank.back),gl.activeTexture(gl.TEXTURE1),p&&layers?.front&&fronted?upload(p.front,layers.front.canvas,!1):gl.bindTexture(gl.TEXTURE_2D,fronted&&p?.front.tex||blank.front),gl.activeTexture(gl.TEXTURE2),picture?upload(picture.pic,around.canvas,!0):gl.bindTexture(gl.TEXTURE_2D,f&&mirrored.get(v)?.pic.tex||blank.back),send();let sigma=r&&!blob?.material?Math.max(0,r.blur??0)*Math.min(1,Math.max(.05,k.frostEdge??1))*dpr:0,texel=sigma>=FROST_PASS.sigma&&4*m.hx*m.hy*dpr*dpr>=FROST_PASS.area?Math.min(FROST_PASS.most,Math.floor(sigma/FROST_PASS.texel)):0,fw=texel>=2?Math.ceil(devW/texel)+1:0,fh=texel>=2?Math.ceil(devH/texel)+1:0;if(texel>=2&&frostRoom(fw,fh)){let sx=1/(texel*frostPic.w),sy=1/(texel*frostPic.h);gl.activeTexture(gl.TEXTURE3),gl.bindTexture(gl.TEXTURE_2D,blank.front),gl.bindFramebuffer(gl.FRAMEBUFFER,frostPic.fbo),gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.COLOR_ATTACHMENT0]),gl.viewport(0,0,fw,fh),gl.uniform4f(frostPassAt,1,texel,sx,sy),gl.drawArrays(gl.TRIANGLES,0,3),gl.bindFramebuffer(gl.FRAMEBUFFER,null),gl.viewport(0,0,devW,devH),gl.bindTexture(gl.TEXTURE_2D,frostPic.tex),gl.uniform4f(frostPassAt,2,texel,sx,sy),frostPassHeld=2}else frostPassHeld&&(gl.uniform4f(frostPassAt,0,1,0,0),frostPassHeld=0);let only=shownOf(m,dpr,devW,devH,count,!!glow?.halo);only&&(gl.enable(gl.SCISSOR_TEST),gl.scissor(only.x,devH-only.y-only.h,only.w,only.h)),gl.drawArrays(gl.TRIANGLES,0,3),v.ctx.clearRect(0,0,devW,devH),only?(gl.disable(gl.SCISSOR_TEST),v.ctx.drawImage(glCanvas,only.x,glCanvas.height-devH+only.y,only.w,only.h,only.x,only.y,only.w,only.h)):v.ctx.drawImage(glCanvas,0,glCanvas.height-devH,devW,devH,0,0,devW,devH),v.drawn?.()},drivers=new Set,stepDrivers=dt=>{let moving=!1;for(let step of[...drivers])step(dt)?moving=!0:drivers.delete(step);return moving},coasting=!1,coastedAt=0,coast=now=>{let dt=coastedAt?Math.min((now-coastedAt)/1e3,.03333333333333333):.016666666666666666;coastedAt=now,coasting=stepDrivers(dt),coasting?requestAnimationFrame(coast):coastedAt=0},startCoast=()=>{coasting||!drivers.size||(coasting=!0,requestAnimationFrame(coast))},raf=0,last=0,frame=now=>{if(raf=0,dead)return;let dt=last?Math.min((now-last)/1e3,1/30):1/60;last=now;let still=reduced.matches,target=pointer.active&&!still?1:0,before=pointer.mix;pointer.mix+=(target-pointer.mix)*Math.min(1,dt*6),Math.abs(pointer.mix-target)<.002&&(pointer.mix=target);let relight=pointer.moved||pointer.mix!==before;pointer.moved=!1;let running=pointer.mix!==target;busy=ranLast||running,stepDrivers(dt)&&(running=busy=!0);let melting=COHESION.on;if(!melting&&nears.size){for(let v of nears.keys())v.near=void 0,v.dirty=!0;nears.clear()}let due=[],regroup=meltsChanged;meltsChanged=!1;for(let v of views){let stepped=v.step(dt,still),pulled=stepPull(v,dt,still),moving=stepped||pulled,lit=stepLight(v,dt,still),flashing=stepFlash(v,dt,still),glowing=lit||flashing;(moving||glowing)&&(running=busy=!0);let melts=melting&&v.button===!0;if(melts&&v.visible!==shownButtons.has(v)&&(regroup=!0),!v.visible)continue;let again=v.repaint===!0;if(moving||glowing||v.dirty||again||relight){let refresh=v.dirty;v.dirty=!1,v.repaint=!1,melts?due.push({v,refresh,repaint:moving||refresh||again}):draw(v,refresh,moving||refresh||again)}}if(melting&&(due.length||regroup)){let lensOf=new Map;for(let d of due)lensOf.set(d.v,d.v.lens(d.refresh));let{changed,regrouped}=cohere(lensOf);for(let d of due)draw(d.v,d.refresh,d.repaint||regrouped.has(d.v),lensOf.get(d.v));for(let v of changed)v.visible&&!due.some(d=>d.v===v)&&draw(v,!1,regrouped.has(v),lensOf.get(v))}if(relit&&(running=!0),relit=!1,running)for(let a of pictured)a.busy=!0;if(pictured.length=0,ranLast=running,running)wake();else{raf||(last=0);let again=!1;for(let[v,a]of mirrored)a.busy&&(a.busy=!1,a.due=!0,a.at=0,v.repaint=!0,again=!0);again&&wake()}},wake=()=>{!raf&&!dead&&(raf=requestAnimationFrame(frame))},invalidateAll=()=>{for(let v of views)v.dirty=!0;wake()};window.addEventListener("pointermove",e=>{e.pointerType==="mouse"&&(pointer.x=e.clientX,pointer.y=e.clientY,pointer.active=!0,pointer.moved=!0,wake())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{pointer.active=!1,pointer.moved=!0,wake()}),window.addEventListener("pointerdown",e=>{if(!PULL.on||e.button!==0||reduced.matches||!(e.target instanceof Node)||HANDED_ON.has(e))return;let held2=null,heldHost=null;for(let v of views){let host=hostOf(v);if(!(v.pull!==!0||!host||!host.contains(e.target)||host.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(pulls.get(v)?.by)return;(!heldHost||heldHost.contains(host))&&(held2=v,heldHost=host)}}if(!held2||!heldHost)return;let p=pulledOf(held2);if(!p.moved){let own=getComputedStyle(heldHost).translate;p.own=!own||own==="none"?null:own.split(" ")}let at=restOf(heldHost,p);p.by={id:e.pointerId,x:e.clientX,y:e.clientY,nowX:e.clientX,nowY:e.clientY,cx:at.x,cy:at.y,lastX:at.x,lastY:at.y,size:Math.max(heldHost.offsetWidth,heldHost.offsetHeight)},p.driftX=p.driftY=0,held2.held=!0,wake()},{passive:!0,capture:!0}),window.addEventListener("pointermove",e=>{for(let p of pulls.values())p.by?.id===e.pointerId&&(p.by.nowX=e.clientX,p.by.nowY=e.clientY,wake())},{passive:!0,capture:!0});let unhold=e=>{for(let[v,p]of pulls)p.by?.id===e.pointerId&&(letGo(v,p),wake())};window.addEventListener("pointerup",unhold,{passive:!0,capture:!0}),window.addEventListener("pointercancel",unhold,{passive:!0,capture:!0});let lightMoved=()=>{pointer.moved=!0,wake()};window.addEventListener("pointermove",e=>{!LIGHT.on||e.pointerId!==beam.id||(beam.x=e.clientX,beam.y=e.clientY,beam.over=e.target,lightMoved())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{!LIGHT.on||e.button!==0||HANDED_ON.has(e)||(beam.x=e.clientX,beam.y=e.clientY,beam.over=e.target,beam.id=e.pointerId,lightMoved())},{passive:!0,capture:!0});let lift=e=>{if(e.pointerId===beam.id){beam.id=-1;for(let s of lights.values())s.press=!1;lightMoved()}};window.addEventListener("pointerup",lift,{passive:!0,capture:!0}),window.addEventListener("pointercancel",lift,{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{if(e.button!==0||HANDED_ON.has(e)||!(e.target instanceof Node))return;let choice=e.target instanceof Element?e.target.closest(CHOICES):null,chosen=choice&&!choice.matches('[data-disabled], [aria-disabled="true"]')?choice:null,hit=null,hitHost=null;for(let v of views){let host=hostOf(v);!host||host.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(v.button===!0?!(v.pressArea??host).contains(e.target):!chosen||v.choices===!1||!v.visible||!host.contains(chosen))||(!hitHost||hitHost.contains(host))&&(hit=v,hitHost=host)}let f=hit&&flash(hit,e.clientX,e.clientY,hit.button===!0?void 0:chosen??void 0);f&&(f.by=e.pointerId)},{passive:!0,capture:!0});let unflash=e=>{for(let f of flashes.values())f.by===e.pointerId&&(f.by=-1,wake())};window.addEventListener("pointerup",unflash,{passive:!0,capture:!0}),window.addEventListener("pointercancel",unflash,{passive:!0,capture:!0});let flashKey=e=>{if(e.key!==" "&&e.key!=="Enter")return;let down=e.type==="keydown";if(down&&e.repeat)return;if(!down){for(let f of flashes.values())f.key=!1;return wake()}let focused=document.activeElement;if(!focused)return;let choice=focused.closest(CHOICES),chosen=choice&&!choice.matches('[data-disabled], [aria-disabled="true"]')?choice:null,surface=null,surfaceHost=null;for(let v of views){let host=hostOf(v);if(!(!host||host.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(v.button===!0){if(!focused.contains(v.canvas))continue;let f=flash(v);f&&(f.key=!0)}else chosen&&v.choices!==!1&&v.visible&&host.contains(chosen)&&(!surfaceHost||surfaceHost.contains(host))&&(surface=v,surfaceHost=host)}if(surface&&chosen){let r=chosen.getBoundingClientRect(),f=flash(surface,r.left+r.width/2,r.top+r.height/2,chosen);f&&(f.key=!0)}wake()};window.addEventListener("keydown",flashKey,!0),window.addEventListener("keyup",flashKey,!0),window.addEventListener("focusout",()=>{for(let f of flashes.values())f.key=!1;wake()},!0);let key=e=>{if(e.key!==" "&&e.key!=="Enter")return;let down=e.type==="keydown";if(down&&(!LIGHT.on||e.repeat))return;let focused=document.activeElement;for(let[v,s]of lights){let held2=down&&!s.free&&!!focused&&focused.contains(v.canvas);held2&&!s.key&&!s.press&&(s.x=s.bodyX,s.y=0),s.key=held2}wake()};return window.addEventListener("keydown",key,!0),window.addEventListener("keyup",key,!0),window.addEventListener("focusout",()=>{for(let s of lights.values())s.key=!1;wake()},!0),new MutationObserver(invalidateAll).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(invalidateAll).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",invalidateAll),window.addEventListener("resize",invalidateAll,{passive:!0}),glCanvas.addEventListener("webglcontextlost",()=>{dead=!0;for(let v of views)v.lost(),v.ctx.clearRect(0,0,v.canvas.width,v.canvas.height);for(let[v,p]of pulls){let host=hostOf(v);v.held=!1,host&&p.moved&&(host.style.translate=""),host&&p.scaled&&(host.style.scale="")}pulls.clear(),startCoast(),globalThis[ENGINE_KEY]=void 0}),{add:v=>{views.add(v),meltsChanged=!0,wake()},remove:v=>{views.delete(v),lights.delete(v),flashes.delete(v),v.button===!0&&(meltsChanged=!0,wake()),nears.delete(v),shownButtons.delete(v),v.near=void 0;let pulled=pulls.get(v);if(pulled){pulls.delete(v),v.held=!1;let host=hostOf(v);host&&pulled.moved&&(host.style.translate=""),host&&pulled.scaled&&(host.style.scale="")}let a=mirrored.get(v);a&&(mirrored.delete(v),clearTimeout(a.timer),gl.deleteTexture(a.pic.tex));let p=painted.get(v);p&&(painted.delete(v),gl.deleteTexture(p.back.tex),gl.deleteTexture(p.front.tex))},wake,light:(v,how)=>{v.button===!0||how?.press?flash(v,void 0,void 0,void 0,how?.on,how?.press===!0&&v.button!==!0,how?.brief):flash(v,void 0,void 0,how?.on??hostOf(v)??void 0,void 0,!1,how?.brief)},lit:v=>(flashes.get(v)?.glow.x??0)>.004||(lights.get(v)?.glow.x??0)>.004,drive:step=>(drivers.add(step),dead?startCoast():wake(),()=>void drivers.delete(step)),resolveColor}}var ENGINE_KEY="__LIQUID_GLASS_SURFACE_ENGINE__";function getGlassEngine(){if(typeof window>"u")return null;let g=globalThis;return g[ENGINE_KEY]===void 0&&(g[ENGINE_KEY]=createEngine()),g[ENGINE_KEY]??null}var DESIGN_HEIGHT2=120,PRESS_SCALE=1.08,HOVER_SCALE=1.04,HOVER_GROW=.08,MAX_GROW_PX=6,DROPLET_GAP=.25,PULSE=.16,NOD_AT=.15,PULSE_KICK={x:24,y:20},PULSE_BEND={amount:.5,in:30,out:5,even:4,back:12},SETTLE={after:120,apart:50},GROW=24,GROW_WIDE=128,settleFrom=0,movedAt=0;function whenSettled(hold,take){let settle=()=>{let wait=Math.max(settleFrom,movedAt+SETTLE.after)-performance.now();if(wait>0)return hold(window.setTimeout(settle,wait));settleFrom=performance.now()+SETTLE.apart,hold(0),take()};hold(window.setTimeout(settle,SETTLE.after))}var GLASS_CSS=`${TEMPO_CSS}
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
@keyframes glass-marquee{to{transform:translateX(-50%)}}
[data-glass-marquee]{animation:glass-marquee var(--glass-marquee-duration,5s) linear infinite}
@keyframes glass-in{from{opacity:0;filter:blur(3px);transform:translateY(4px)}}
[data-glass-in]{animation:glass-in var(--glass-swap-time,.38s) var(--glass-swap-ease,cubic-bezier(.2,.8,.2,1)) both}
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-draw{from{stroke-dashoffset:25}}
[data-glass-draw]{stroke-dasharray:25;animation:glass-draw .42s cubic-bezier(.65,0,.35,1) .12s both}
@keyframes glass-spin{to{transform:rotate(1turn)}}
[data-glass-spin]{animation:glass-spin .8s linear infinite}
[data-glass-ready] [data-glass-fallback]{visibility:hidden}
[data-glass-ready] [data-glass-fallback] [data-glass-marquee]{animation:none}
@keyframes glass-fade{from{opacity:0}}
@keyframes glass-breathe{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){[data-glass-marquee],[data-glass-draw]{animation:none}[data-glass-in],[data-glass-letter]{animation:glass-fade .15s ease-out both}[data-glass-spin]{animation:glass-breathe 1.6s ease-in-out infinite}}`;function ensureGlassStyles(){if(typeof document>"u"||document.getElementById("liquid-glass-core-css"))return;let style=document.createElement("style");style.id="liquid-glass-core-css",style.textContent=GLASS_CSS,document.head.appendChild(style)}var followed=new WeakSet;function followGlass(root){let engine=getGlassEngine();if(!engine||followed.has(root))return;followed.add(root);let placed=new Map,still=0;engine.drive(dt=>{let moved=!1,hosts=root.querySelectorAll("[data-glass-host]");for(let el of root.matches("[data-glass-host]")?[root,...hosts]:hosts){let box=el.getBoundingClientRect(),at=`${box.left.toFixed(2)}|${box.top.toFixed(2)}|${box.width.toFixed(2)}|${box.height.toFixed(2)}`;at!==placed.get(el)&&(placed.set(el,at),el.dispatchEvent(new Event("glass-measure")),moved=!0)}return still=moved?0:still+dt,still<.25&&root.isConnected?!0:(followed.delete(root),!1)})}function attachGlassLayer(host,initialOptions={}){ensureGlassStyles(),host.setAttribute("data-glass-host","");let engine=initialOptions.disabled?null:getGlassEngine();if(!engine)return{update:_next=>{},pulse:_holdMs=>{},nod:()=>{},light:()=>{},dirty:()=>{},destroy:()=>{}};let opts={...initialOptions},canvas=document.createElement("canvas");canvas.setAttribute("aria-hidden","true"),canvas.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0",host.insertBefore(canvas,host.firstChild);let ctx=canvas.getContext("2d"),clear=(opts.material??"clear")==="clear",swell=opts.swell??!0,live=opts.live??!1,backdrop=opts.backdrop,except=opts.except,trigger=opts.trigger,roomX=Math.max(0,typeof opts.slack=="number"?opts.slack:opts.slack?.x??0),roomY=Math.max(0,typeof opts.slack=="number"?opts.slack:opts.slack?.y??0),fixedWidth=typeof opts.slack=="object"&&!!opts.slack.fixedWidth,w=0,h=0,hasDroplet=!1,corner=null,corners=null,surface=[1,1,1],color=[[1,1,1],[1,1,1]],border=null,borderAlpha=1,outline=null,darkGlass=!1,colorT=1,unpaintable=!1,sampled=!1,pressed=!1,hovered=!1,ready=!1,page={canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",size:"",lx:0,ly:0,sx:0,sy:0,pinned:[],painted:[],pins:[],rigid:!1,ex:0,ey:0,a:1,d:1,e:0,f:0,box:{left:0,top:0,right:0,bottom:0},read:"",scrolled:!1,timer:0,near:void 0},press={x:0,v:0},growX={x:0,v:0},growY={x:0,v:0},scale={x:1,v:0},drop={x:opts.droplet==="apart"?1:0,v:0},buds=[],rode=[],ride=(i,dx,size,out)=>{let key=`${dx.toFixed(1)}|${size.toFixed(3)}|${out.toFixed(3)}`;if(rode[i]===key)return;rode[i]=key;let style=buds[i].el.style;style.setProperty("--glass-drop-x",`${dx.toFixed(1)}px`),style.setProperty("--glass-drop-size",size.toFixed(3)),style.setProperty("--glass-drop-out",out.toFixed(3))},budPull=0,budClock=0,budSprings=[],closing=opts.droplet==="apart"?0:1,settle=0,nod=0,nodDue=!1,playNod=()=>{nodDue=!1,hovered?(growX.v+=PULSE_KICK.x,growY.v+=PULSE_KICK.y):nod=PULSE},bend=0,bendFrom=0,bent="",unstretched="",unstretchedAt="",setBend=next=>{bent!==next&&(bent=next,next?host.style.setProperty("--glass-bend",next):host.style.removeProperty("--glass-bend"))},maxScale=()=>1+2*MAX_GROW_PX/Math.max(w,1),view={canvas,ctx,dirty:!0,visible:!1,button:swell,pull:(opts.pull??!0)&&swell,grow:1,step:(dt,still)=>{if(still){press.x=growX.x=growY.x=press.v=growX.v=growY.v=0,drop.x=hasDroplet&&(opts.droplet??"none")==="apart"?1:0,drop.v=0;for(let b2 of budSprings)b2.x=drop.x,b2.v=0;return closing=drop.x?0:1,bendFrom=hovered?1:0,settle=nod=bend=0,nodDue=!1,setBend(""),scale.x=1,view.grow=1,colorT!==1&&(view.dirty=!0),colorT=1,!1}let greeting=settle>0;settle=Math.max(0,settle-dt);let nodding=nod>0;nod=Math.max(0,nod-dt);let hov=hovered||greeting||nodding?1:0,down=pressed||swell&&view.held===!0||greeting,target2=down?Math.min(PRESS_SCALE,maxScale()):hov?Math.min(HOVER_SCALE,maxScale()):1,a=stepSpring(press,down?1:0,SPRINGS.press,dt),b=stepSpring(growX,hov,SPRINGS.hoverX,dt),c=stepSpring(growY,hov,SPRINGS.hoverY,dt),d=stepSpring(scale,target2,SPRINGS.press,dt),apart=(opts.droplet??"none")==="apart"&&view.visible&&!pressed,row=buds.length>0,e=hasDroplet?stepSpring(drop,apart?1:0,row?apart?SPRINGS.budBody:SPRINGS.budIn:apart?SPRINGS.dropletOut:SPRINGS.dropletIn,dt):!1;budClock=row&&apart?budClock+dt:0;for(let i=0;i<buds.length;i++){let out=apart&&budClock>=BUD.wait+(i?BUD.lead+(i-1)*BUD.stagger:0);(stepSpring(budSprings[i]??(budSprings[i]={x:0,v:0}),out?1:0,out?SPRINGS.budOut:SPRINGS.budIn,dt)||apart&&!out)&&(e=!0)}closing=clamp(closing+(apart?-1:1)*dt*12),nodDue&&(apart||drop.x<NOD_AT)&&playNod(),bend=clamp(bend+((greeting?1:0)-bend)*Math.min(1,dt*(greeting?PULSE_BEND.in:PULSE_BEND.out))),!greeting&&bend<.004&&(bend=0),bendFrom=clamp(bendFrom+(hov-bendFrom)*Math.min(1,dt*(hov>bendFrom?PULSE_BEND.even:PULSE_BEND.back)));let by=bend*PULSE_BEND.amount*2*HOVER_GROW;setBend(bend?`${(1+by*(growX.x-bendFrom)*h/Math.max(w,1)).toFixed(4)} ${(1+by*(growY.x-bendFrom)).toFixed(4)}`:""),view.grow=scale.x;let fading=1-colorT>.004;return colorT=fading?colorT+(1-colorT)*Math.min(1,dt*14):1,a||b||c||d||e||greeting||nodding||nodDue||bend>0||fading||clear&&live&&view.visible},lens:refresh=>{if(refresh){w=host.offsetWidth,h=host.offsetHeight;let style=getComputedStyle(host),pxOf=rounding=>rounding.endsWith("%")?Math.min(w,h)*parseFloat(rounding)/100:parseFloat(rounding)||0,px2=pxOf(style.borderTopLeftRadius);corner=px2>=Math.min(w,h)/2-.5?null:px2;let four=[px2,pxOf(style.borderTopRightRadius),pxOf(style.borderBottomRightRadius),pxOf(style.borderBottomLeftRadius)];corners=corner!==null&&four.some(r=>Math.abs(r-px2)>.01)?four:null;let had=hasDroplet,marked=(opts.droplet??"none")==="none"?[]:[...host.children].filter(c=>c.hasAttribute("data-glass-drop"));hasDroplet=marked.length>0,buds=marked.length>1?marked.map(el=>({x:el.offsetLeft+host.clientLeft+el.offsetWidth/2-w/2,y:el.offsetTop+host.clientTop+el.offsetHeight/2-h/2,r:el.offsetWidth/2,el})).sort((a,b)=>a.x-b.x).slice(0,4):[],rode.length=0,budPull=buds.length?Math.max(0,w/2-(buds[0].x-buds[0].r-Math.max(0,buds[1].x-buds[1].r-buds[0].x-buds[0].r))):0,hasDroplet!==had&&engine.wake();let s2=engine.resolveColor(surfaceColorOf(host.parentElement));if(surface=[s2[0],s2[1],s2[2]],clear){let o2=opts.optics,luminance=.2126*surface[0]+.7152*surface[1]+.0722*surface[2],custom=o2?.tintColor||getComputedStyle(host).getPropertyValue("--glass-tint").trim()||(luminance>.5?"":o2?.dark?.tintColor??""),t2=custom?engine.resolveColor(custom):null,tc=t2?[t2[0],t2[1],t2[2]]:luminance>.5?[1,1,1]:[0,0,0],tone=.2126*tc[0]+.7152*tc[1]+.0722*tc[2]>.5?"light":"dark";host.dataset.glassTone!==tone&&(host.dataset.glassTone=tone),darkGlass=tone==="dark",color=[tc,tc];let line=darkGlass?{...o2,...o2?.dark}:o2,bc=line?.borderColor&&(line.borderAlpha??0)>0?engine.resolveColor(line.borderColor):null;border=bc?[[bc[0],bc[1],bc[2]],[bc[0],bc[1],bc[2]]]:null,borderAlpha=bc?clamp((line?.borderAlpha??0)*bc[3]):1;let oc=(line?.outlineAlpha??0)>0?engine.resolveColor(line?.outlineColor||"#000000"):null;outline=oc?{color:[oc[0],oc[1],oc[2]],alpha:clamp((line?.outlineAlpha??0)*oc[3])}:null,colorT=1,sampled=!0}else{let hadReady="glassReady"in host.dataset,transition=host.style.transition;host.style.transition="none",hadReady&&delete host.dataset.glassReady;let st=getComputedStyle(host),fill=engine.resolveColor(st.backgroundColor),bw=st.borderTopStyle==="solid"&&parseFloat(st.borderTopWidth)||0,bc=engine.resolveColor(st.borderTopColor),cannot=st.backgroundImage!=="none"||st.borderTopStyle!=="solid"&&st.borderTopStyle!=="none";hadReady&&(host.dataset.glassReady="",getComputedStyle(host).backgroundColor),host.style.transition=transition;let next=mixRgb(surface,[fill[0],fill[1],fill[2]],fill[3]),nextBorder=bw>0&&bc[3]>.02?mixRgb(next,[bc[0],bc[1],bc[2]],bc[3]):null;unpaintable=cannot||fill[3]<.02&&!nextBorder;let now=sampled?mixRgb(color[0],color[1],colorT):next,nowBorder=sampled&&border?mixRgb(border[0],border[1],colorT):nextBorder??next,changed=sampled&&(now.some((v,i)=>Math.abs(v-next[i])>.004)||!!border!=!!nextBorder);color=[now,next],border=nextBorder?[nowBorder,nextBorder]:null,colorT=changed?0:1,sampled=!0,changed&&engine.wake()}}if(w<2||h<2)return null;if(unpaintable)return ready&&(ready=!1,delete host.dataset.glassReady),null;let p=clamp(press.x,-.12,1.15),s=Math.max(.5,scale.x),k=lerp(1,Math.min(PRESS_SCALE,maxScale()),p)/s,grow=h*HOVER_GROW/s,row=buds.length>0,t=hasDroplet?clamp(drop.x,0,row?1.2:1.06):0,pull=row?budPull*t:h*(1+DROPLET_GAP)*t,sh=Math.max(1,opts.restHeight??h),hy=h/2*k+grow*growY.x,dropX=(w/2-h/2)*k+grow*lerp(growX.x-growY.x,growX.x*.5,smooth(0,.15,t)),swing=row?Math.ceil((buds[buds.length-1].x-(w/2-budPull))*BUD.overshoot)+2:0,reach=Math.max(w/2*k+grow*growX.x,!row&&t>.001?dropX+hy:0),px=view.pulled?.sx??1,py=view.pulled?.sy??1,most=px===1&&py===1?0:Math.max(w,h)<=PULL.smallUntil?PULL.smallStretchMax:PULL.stretchMax,melt=swell?Math.ceil(cohesionSoftness(h)/4)+3:0,tuned=opts.optics,cast=(tuned?.shadow??1)>0,softly=(swell?34:34*.6)*Math.max(.05,tuned?.shadowSoftness??1)*1.5,below=((swell?22:22*.5)*Math.max(0,tuned?.shadowOffset??1)*1.6+softly)/DESIGN_HEIGHT2,beside=cast&&(tuned?.shadowSoftness??1)>1?Math.ceil(sh*softly/DESIGN_HEIGHT2)+8:0,bevelWidth=tuned?.bendMode!=="bezel"?0:tuned.bendDepth===void 0?Math.min(.3*Math.min(w,h),36):clamp(tuned.bendDepth)*Math.min(w,h)/2,bezel=bevelWidth>0?{depth:bevelWidth,bend:(tuned?.refraction??2)*.5*bevelWidth,zoom:tuned?.zoom,split:.2*Math.max(0,tuned?.dispersion??.6),shine:tuned?.rimShine}:void 0,outward=bezel&&bezel.bend<0?Math.ceil(-bezel.bend)+2:0,padX=Math.max(8,Math.ceil(reach*(1+most)-w/2+2),melt,swing,beside,outward),above=Math.max(10,Math.ceil(hy*(1+most)-h/2+2),melt,Math.ceil(beside/3),outward),padBottom=Math.max(cast?Math.round(sh*Math.max(.8,below+.08)+4)+(beside?8:0):above,outward),padTop=above+(roomX>0||roomY>0?(GROW-(Math.ceil(h)+above+padBottom)%GROW)%GROW:0),spare=roomX>0&&!fixedWidth?(GROW_WIDE-(Math.ceil(w)+2*padX)%GROW_WIDE)%GROW_WIDE:0,origin=`${padX+w/2}px ${padTop+h/2}px`,undo=px===1&&py===1?"":`${(1/px).toFixed(6)} ${(1/py).toFixed(6)}`;(undo!==unstretched||undo&&origin!==unstretchedAt)&&(canvas.style.transformOrigin=unstretchedAt=origin,canvas.style.scale=unstretched=undo);let rect=host.getBoundingClientRect(),pc=clamp(press.x),unit=sh/DESIGN_HEIGHT2,bevel=lerp(DESIGN_HEIGHT2*.42,62,pc),radius=corner===null?999:corner*(hy/(h/2)),each=corners?corners.map(r=>r*(hy/(h/2))):void 0,o=tuned,strength=Math.max(clamp(o?.light??1,0,3),1e-4),bridge=h*.34*py*smooth(0,.15,t)*(1-smooth(.8,1,t)),dip=Math.hypot(hy*py,pull*k*px/2)-hy*py,droplets=row?buds.flatMap((b,i)=>{let d=Math.min(budSprings[i]?.x??0,1+BUD.overshoot),size=lerp(BUD.seed,1,smooth(0,Math.min(1,BUD.grown+i*BUD.grownStep),d)),x=lerp(lerp(buds[0].x,b.x,clamp(BUD.from)),b.x,d);if(ride(i,x-b.x,size,clamp(d)),d<=.001)return[];let soft=sh*BUD.softness*smooth(0,.15,d)*(1-smooth(.8,1,d));return[{x,y:b.y,r:b.r*size,k:soft*(1-.6*closing)}]}):void 0,tint=opts.tint??.6,blur=opts.blur??0;return{left:-padX-host.clientLeft,top:-padTop-host.clientTop,width:w+2*padX+spare,height:h+padTop+padBottom,unit,cx:padX+w/2,cy:padTop+h/2,hx:((w/2-pull/2)*k+grow*growX.x)*px,hy:hy*py,radius,corners:each,bodyX:-pull/2*k*px,droplets,droplet:!row&&t>.001?{x:dropX*px,r:hy*py,k:lerp(bridge,Math.min(bridge,4*dip),closing)}:void 0,bevel:(corner===null?bevel:Math.min(bevel,radius/unit*1.2))*Math.max(.05,o?.bevel??1),band:corner===null||hasDroplet?void 0:bevel*.35*Math.max(.05,o?.bendDepth??1),shadow:.12*lerp(.55,1,pc)*Math.max(0,o?.shadow??1)/strength,shadowSoftness:34*lerp(.6,1,pc)*Math.max(.05,o?.shadowSoftness??1),shadowOffset:22*lerp(.5,1,pc)*Math.max(0,o?.shadowOffset??1),shadowFlush:o?.shadowFlush,strength,tune:o&&{rim:o.rim,rimWidth:o.rimWidth,fresnel:o.fresnel,inner:o.inner,reflection:o.reflection,caustic:o.caustic,mirror:o.mirror,bendCurve:o.bendCurve,bendDepth:o.bendDepth,saturation:o.saturation,frostEdge:o.frostEdge},color:mixRgb(color[0],color[1],colorT),border:border?mixRgb(border[0],border[1],colorT):void 0,borderAlpha:clear?borderAlpha:void 0,borderWidth:clear?o?.borderWidth:void 0,outline:clear&&outline?{...outline,width:Math.max(0,o?.outlineWidth??1)}:void 0,surface,edgeClear:.2,cursorLight:o?.cursorLight??!0,pointerLight:!0,reflection:clear?{height:sh,live,paint:(around,reachPx)=>{let r=host.getBoundingClientRect(),box={left:r.left+(r.width-w)/2-padX,top:r.top+(r.height-h)/2-padTop,width:w+2*padX+spare,height:h+padTop+padBottom};drawAround(around,(backdrop?host.closest(backdrop):null)??document.body,box,reachPx,{skip:el=>el===host||el.hasAttribute("data-glass-skip")||!!except&&el.matches(except),onStale:dirty})}}:void 0,refraction:clear?{paint:back=>{back.translate(padX,padTop);let fill=rgbCss(surface),recoloured=fill!==page.fill;page.fill=fill,back.fillStyle=fill,back.fillRect(-padX,-padTop,w+2*padX+spare,h+padTop+padBottom);let root=(backdrop?host.closest(backdrop):null)??document.body,r=host.getBoundingClientRect(),lx=r.left+(r.width-w)/2,ly=r.top+(r.height-h)/2,target2=back.canvas,key=`${target2.width}:${target2.height}:${Math.round(lx*2)}:${Math.round(ly*2)}:${Math.round(scrollX)}:${Math.round(scrollY)}`,now=performance.now();page.ctx||(page.ctx=page.canvas.getContext("2d"));let region={left:lx-padX,top:ly-padTop,right:lx+w+padX,bottom:ly+h+padBottom},dx=lx-page.lx+scrollX-page.sx,dy=ly-page.ly+scrollY-page.sy,touching=page.pinned.filter(el=>{let b=el.getBoundingClientRect();return b.width>0&&b.height>0&&b.right>region.left&&b.left<region.right&&b.bottom>region.top&&b.top<region.bottom}),still=scrollX===page.sx&&scrollY===page.sy?touching.every(el=>page.painted.includes(el)):page.rigid&&!touching.length&&!page.pins.some(b=>b.right>dx-padX&&b.left<dx+w+padX&&b.bottom>dy-padTop&&b.top<dy+h+padBottom),rides=!live&&still&&page.size===`${target2.width}:${target2.height}`&&Math.abs(dx)<.05&&Math.abs(dy)<.05,at=back.getTransform(),moved=key!==page.key,holds=!live&&page.ex+page.ey>0&&still&&at.a===page.a&&at.d===page.d&&dx-padX>page.box.left-.05&&dy-padTop>page.box.top-.05&&dx+w+padX<page.box.right+.05&&dy+h+padBottom<page.box.bottom+.05,byScroll=page.scrolled;page.scrolled=!1,page.near!==view.near&&(page.near=view.near,page.stale=!0);let aged=now-page.at>(live?12:120),carried=rides&&byScroll,again=!!page.ctx&&(page.stale||(holds?recoloured:moved&&!rides||aged&&!carried));if(clearTimeout(page.timer),page.timer=0,page.ctx&&again){page.stale=!1,page.key=key,page.at=now,page.size=`${target2.width}:${target2.height}`,page.lx=lx,page.ly=ly,page.sx=scrollX,page.sy=scrollY;let rx=live?0:roomX,ry=live?0:roomY,ex=Math.round(rx*at.a),ey=Math.round(ry*at.d);page.ex=ex,page.ey=ey,page.a=at.a,page.d=at.d,page.e=at.e,page.f=at.f,page.box={left:-padX-rx,top:-padTop-ry,right:w+padX+rx,bottom:h+padBottom+ry};let reachRegion={left:region.left-rx,top:region.top-ry,right:region.right+rx,bottom:region.bottom+ry};(page.canvas.width!==target2.width+2*ex||page.canvas.height!==target2.height+2*ey)&&(page.canvas.width=target2.width+2*ex,page.canvas.height=target2.height+2*ey);let pc2=page.ctx;pc2.setTransform(1,0,0,1,0,0),pc2.clearRect(0,0,page.canvas.width,page.canvas.height),pc2.setTransform(at.a,at.b,at.c,at.d,at.e+ex,at.f+ey);let found={pinned:[],touched:!1,loose:!1};drawDom(pc2,root,{origin:{left:lx,top:ly},region:reachRegion,pinnedIn:region,skip:el=>el===host||el.hasAttribute("data-glass-skip")||!!view.near?.includes(el)||!!except&&el.matches(except),onStale:()=>{page.stale=!0,view.dirty=!0,engine.wake()},found}),page.pinned=found.pinned,page.rigid=!found.loose,page.painted=[],page.pins=[];for(let el of found.touched?found.pinned:[]){let b=el.getBoundingClientRect();b.width>0&&b.height>0&&b.right>region.left&&b.left<region.right&&b.bottom>region.top&&b.top<region.bottom&&(page.painted.push(el),page.pins.push({left:b.left-lx,top:b.top-ly,right:b.right-lx,bottom:b.bottom-ly}))}}back.save(),back.setTransform(1,0,0,1,0,0);let kept=holds&&!again,ox=kept?-Math.round(page.ex+page.a*dx+page.e-at.e):-page.ex,oy=kept?-Math.round(page.ey+page.d*dy+page.f-at.f):-page.ey;back.drawImage(page.canvas,ox,oy),back.restore(),(kept?!rides||!byScroll&&now-page.at>SETTLE.after:carried&&aged&&!again)&&whenSettled(timer=>page.timer=timer,()=>{page.stale=!0,view.repaint=!0,engine.wake()});let read=`${target2.width}:${target2.height}:${ox}:${oy}`,shifted=read!==page.read;return page.read=read,kept&&shifted&&(movedAt=now),again||recoloured||shifted},refract:lerp(44,37,pc)*Math.max(0,o?.refraction??1),magnify:Math.max(0,o?.magnify??0),dispersion:Math.max(0,o?.dispersion??.12),blurCenter:Math.max(0,o?.clearBlur??.35),blurEdge:Math.max(0,o?.clearBlurEdge??2.2),frost:clamp(darkGlass?o?.dark?.tint??tint:tint),blur,blurMix:o?.frostMix,radial:o?.bendMode==="radial"?.065*Math.max(0,o?.refraction??1):void 0,bezel}:void 0,screenX:rect.left+rect.width/2,screenY:rect.top+rect.height/2,scale:rect.width/Math.max(w*px,.001)}},drawn:()=>{ready||(ready=!0,host.dataset.glassReady="")},lost:()=>{delete host.dataset.glassReady,view.grow=1}},isDisabled=()=>host.matches(":disabled, [aria-disabled='true']"),dirty=()=>{view.dirty=!0,engine.wake()},onDown=()=>{!swell||isDisabled()||(pressed=!0,engine.wake())},onUp=()=>{pressed=!1,engine.wake()},onEnter=e=>{!swell||e.pointerType!=="mouse"||isDisabled()||(hovered=!0,dirty())},onLeave=()=>{pressed=!1,hovered=!1,dirty()},target=(trigger?host.closest(trigger):null)??host;target!==host&&(view.pressArea=target),target.addEventListener("pointerdown",onDown),target.addEventListener("pointerup",onUp),target.addEventListener("pointercancel",onUp),target.addEventListener("pointerenter",onEnter),target.addEventListener("pointerleave",onLeave);let io=new IntersectionObserver(([entry])=>{view.visible=entry.isIntersecting,dirty()});io.observe(host);let ro=new ResizeObserver(dirty);ro.observe(host),host.addEventListener("glass-measure",dirty);let mo=new MutationObserver(dirty);mo.observe(host,{childList:!0,attributes:!0,attributeFilter:["class","disabled","aria-pressed","aria-checked","aria-selected","aria-expanded","data-state"]});let onScroll=e=>{let box=e.target instanceof Element?e.target:null;if(!box)page.scrolled=!0;else if(box.contains(host))page.stale=!0;else{let a=box.getBoundingClientRect(),b=canvas.getBoundingClientRect();if(!(a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom))return}view.repaint=!0,engine.wake()};return clear&&addEventListener("scroll",onScroll,{passive:!0,capture:!0}),engine.add(view),{update(next){let prevDrop=opts.droplet??"none";opts={...opts,...next},next.pull!==void 0&&(view.pull=(next.pull??!0)&&swell),next.droplet&&next.droplet!==prevDrop&&prevDrop!=="none"&&next.droplet!=="none"&&(hasDroplet&&opts.droplet==="merged"&&drop.x>=NOD_AT?nodDue=!0:playNod()),dirty()},pulse(holdSec){!swell||isDisabled()||(hovered&&(growX.v+=PULSE_KICK.x,growY.v+=PULSE_KICK.y),settle=Math.max(0,holdSec??PULSE),engine.light(view),dirty())},nod(){!swell||isDisabled()||(hasDroplet&&opts.droplet==="merged"&&drop.x>=NOD_AT?nodDue=!0:playNod(),dirty())},light(){engine.light(view),dirty()},dirty,destroy(){engine.remove(view),clearTimeout(page.timer),ctx.clearRect(0,0,canvas.width,canvas.height),canvas.remove(),io.disconnect(),ro.disconnect(),host.removeEventListener("glass-measure",dirty),mo.disconnect(),removeEventListener("scroll",onScroll,{capture:!0}),target.removeEventListener("pointerdown",onDown),target.removeEventListener("pointerup",onUp),target.removeEventListener("pointercancel",onUp),target.removeEventListener("pointerenter",onEnter),target.removeEventListener("pointerleave",onLeave),delete host.dataset.glassReady,delete host.dataset.glassTone,host.style.removeProperty("--glass-bend");for(let b of buds)for(let name of["--glass-drop-x","--glass-drop-size","--glass-drop-out"])b.el.style.removeProperty(name)}}}var OPTION_UNITS=80,TRAVEL_W=.08,TRAVEL_H=.25,LENS_OPTICS=.65,LENS_HOLD=180,LENS_GRACE=160,cornerOf=(el,w,h)=>{let s=getComputedStyle(el).borderTopLeftRadius;return s.endsWith("%")?Math.min(w,h)*parseFloat(s)/100:parseFloat(s)||0},svgIcons=new WeakMap;function drawOptionSvg(ctx,svg,color,x,y,w,h,onReady){let key=`${color}|${Math.round(w)}x${Math.round(h)}`,icon=svgIcons.get(svg);if(!icon||icon.key!==key){let clone=svg.cloneNode(!0);clone.setAttribute("xmlns","http://www.w3.org/2000/svg"),clone.setAttribute("width",String(w)),clone.setAttribute("height",String(h)),clone.style.color=color;let image=new Image;image.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`,icon={key,image},svgIcons.set(svg,icon)}icon.image.complete&&icon.image.naturalWidth?ctx.drawImage(icon.image,x,y,w,h):icon.image.addEventListener("load",onReady,{once:!0})}function paintOptions(back,front,root,selectedColor,through,redraw){let o=root.getBoundingClientRect(),lang=root.closest("[lang]")?.getAttribute("lang")||document.documentElement.lang||void 0,visible=c=>!!c&&c!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(c)&&!/\/\s*0\)$/.test(c),walk=el=>{if(el instanceof HTMLCanvasElement||el.hasAttribute("data-glass-highlight")||el.hasAttribute("data-glass-skip"))return;let st=getComputedStyle(el);if(st.display==="none"||st.visibility==="hidden"||st.opacity==="0")return;let r=el.getBoundingClientRect(),x=r.left-o.left,y=r.top-o.top;if(el instanceof SVGSVGElement){if(r.width<1||r.height<1)return;drawOptionSvg(back,el,through(st.color),x,y,r.width,r.height,redraw),drawOptionSvg(front,el,selectedColor,x,y,r.width,r.height,redraw);return}if(st.display!=="contents"&&r.width>1&&r.height>1){let radius=Math.min(parseFloat(st.borderTopLeftRadius)||0,r.width/2,r.height/2);visible(st.backgroundColor)&&(back.beginPath(),back.roundRect(x,y,r.width,r.height,radius),back.fillStyle=st.backgroundColor,back.fill());let bw=parseFloat(st.borderTopWidth)||0;bw>0&&st.borderTopStyle!=="none"&&visible(st.borderTopColor)&&(back.beginPath(),back.roundRect(x+bw/2,y+bw/2,r.width-bw,r.height-bw,Math.max(0,radius-bw/2)),back.lineWidth=bw,back.strokeStyle=st.borderTopColor,back.stroke())}for(let n of el.childNodes)if(n instanceof Element)walk(n);else if(n.nodeType===Node.TEXT_NODE&&n.textContent?.trim()){let range=document.createRange();range.selectNodeContents(n);let m=range.getBoundingClientRect();if(m.width<1)continue;let raw=n.textContent.trim(),text=st.textTransform==="uppercase"?raw.toLocaleUpperCase(lang):st.textTransform==="lowercase"?raw.toLocaleLowerCase(lang):raw;for(let[ctx,col]of[[back,through(st.color)],[front,selectedColor]]){ctx.font=`${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`,ctx.letterSpacing=st.letterSpacing==="normal"?"0px":st.letterSpacing,ctx.textAlign="left",ctx.textBaseline="alphabetic";let mt=ctx.measureText(text);ctx.fillStyle=col,ctx.fillText(text,m.left-o.left,m.top-o.top+(m.height-mt.fontBoundingBoxAscent-mt.fontBoundingBoxDescent)/2+mt.fontBoundingBoxAscent)}}};walk(root)}function attachGlassLens(root,options={}){ensureGlassStyles();let engine=getGlassEngine(),canvas=document.createElement("canvas");canvas.setAttribute("aria-hidden","true"),canvas.style.cssText="position:absolute;z-index:30;max-width:none;pointer-events:none;width:0;height:0",root.insertBefore(canvas,root.firstChild);let ctx=canvas.getContext("2d");if(!engine||!ctx)return{sync:()=>{},destroy:()=>canvas.remove()};let reduced=window.matchMedia("(prefers-reduced-motion: reduce)"),target=null,active=!1,vertical=!1,pressed=!1,finger=-1,byKey=!1,dragX=null,dragY=null,apart=!1,leaving=!1,holdTimer=0,graceTimer=0,fade=null,color=[0,0,0],surface=[1,1,1],selectedColor="white",track=[1,1,1],wasTraveling=!1,luminance=c=>{let[r,g,b]=c.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b},reads=css=>{let c=engine.resolveColor(css),a=luminance([0,1,2].map(i=>lerp(track[i],c[i],c[3]))),b=luminance(track);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)},through=own=>reads(selectedColor)>=reads(own)?selectedColor:own,mx={x:0,v:0},my={x:0,v:0},mw={x:0,v:0},mh={x:0,v:0},mr={x:0,v:0},press={x:0,v:0},bud={x:1,v:0},place=b=>{mx.x=b.x,my.x=b.y,mw.x=b.w,mh.x=b.h,mr.x=b.r??Math.min(b.w,b.h)/2,mx.v=my.v=mw.v=mh.v=mr.v=0},getOpts=()=>[...root.querySelectorAll('[role="radio"], [role="tab"]')].map(el=>{let a=root.getBoundingClientRect(),b=el.getBoundingClientRect();return{el,x:b.left-a.left+b.width/2,y:b.top-a.top+b.height/2,w:b.width,h:b.height}}),isColumn=list=>list.length>=2&&Math.min(...list.map(o=>o.x+o.w/2))>Math.max(...list.map(o=>o.x-o.w/2))&&Math.max(...list.map(o=>o.y))-Math.min(...list.map(o=>o.y))>.5,syncOrientation=()=>{if(options.orientation)vertical=options.orientation==="vertical";else{let attr=root.getAttribute("aria-orientation")??root.getAttribute("data-orientation");vertical=attr==="vertical"||attr==="horizontal"?attr==="vertical":isColumn(getOpts())}root.style.touchAction=vertical?"pan-x":"pan-y"},clampGoal=(x,y,all,near,r)=>{if(vertical){let ys=all.map(o=>o.y);return{x:near.x,y:clamp(y,Math.min(...ys),Math.max(...ys)),w:near.w,h:near.h,r}}let xs=all.map(o=>o.x);return{x:clamp(x,Math.min(...xs),Math.max(...xs)),y:near.y,w:near.w,h:near.h,r}},nearest=(x,y,list=getOpts())=>{let col=vertical&&isColumn(list),best=null,d=1/0;for(let o of list){let dd=vertical?Math.abs(o.y-y)+(col?0:Math.max(0,Math.abs(o.x-x)-o.w/2)*4):Math.abs(o.x-x)+Math.abs(o.y-y)*4;dd<d&&(d=dd,best=o)}return best},stop=()=>{active=!1,press.x=press.v=0,apart=leaving=!1,bud.x=1,bud.v=0,fade?.cancel(),fade=null,target&&place(target),delete root.dataset.glassMoving,delete root.dataset.glassTraveling,view.dirty=!0,setTimeout(()=>{let el=root.querySelector("[data-glass-highlight]")?.parentElement;!active&&el&&(selectedColor=getComputedStyle(el).color)},400)},start=()=>{active||!target||(place(target),active=!0)},view={canvas,ctx,dirty:!1,visible:!1,step:(dt,still)=>{if(!active||!target)return!1;if(still)return stop(),!1;let goal=target,dragging=dragX!==null||dragY!==null;if(dragging){let all=getOpts(),px=dragX??mx.x,py=dragY??my.x,near=nearest(px,py,all);near&&all.length&&(goal=clampGoal(px,py,all,near,target.r))}else apart&&(goal={x:mx.x,y:my.x,w:mw.x,h:mh.x,r:target.r});let spring=dragging?SPRINGS.drag:SPRINGS.slide,a=stepSpring(mx,goal.x,spring,dt),b=stepSpring(my,goal.y,spring,dt),c=stepSpring(mw,goal.w,spring,dt),d=stepSpring(mh,goal.h,spring,dt),f=goal.r!==null&&stepSpring(mr,goal.r,spring,dt),traveling=!dragging&&Math.hypot(mx.x-goal.x,my.x-goal.y)>(vertical?target.h:target.w)*.06;wasTraveling&&!traveling&&!pressed&&!apart&&!leaving&&engine.light(view,{brief:!0}),wasTraveling=traveling;let open=pressed||traveling||apart;!open||leaving?delete root.dataset.glassTraveling:"glassMoving"in root.dataset&&(root.dataset.glassTraveling="");let e=stepSpring(press,open?1:0,SPRINGS.press,dt),g=stepSpring(bud,leaving?0:1,SPRINGS.press,dt);if(leaving&&bud.x<.02)return stop(),!1;let moving=a||b||c||d||e||f||g;return!moving&&!pressed&&!apart&&!engine.lit(view)&&stop(),moving},lens:()=>{if(!active||!target)return null;let s=clamp(bud.x,0,1.15);if(s<.02)return null;let p=clamp(press.x,-.12,1.15),pc=clamp(press.x),frost=1-pc,padX=16,tall=Math.max(target.h,mh.x),padTop=Math.round(tall*.3+6),padBottom=Math.round(tall*1.1+8),box=root.getBoundingClientRect(),unit=mh.x/OPTION_UNITS*s,swell=1+TRAVEL_H*p,hx=mw.x/2*(1+TRAVEL_W*p)*s,hy=mh.x/2*swell*s,bevel=lerp(OPTION_UNITS*.42,62*LENS_OPTICS,pc),pill=target.r===null,radius=pill?999:Math.min(mr.x*swell*s,hx,hy);return{left:-padX,top:-padTop,width:root.offsetWidth+2*padX,height:root.offsetHeight+padTop+padBottom,unit,cx:padX+mx.x,cy:padTop+my.x,hx,hy,radius,bodyX:0,bevel:pill?bevel:Math.min(bevel,radius/unit*1.2),band:pill?void 0:bevel*.35,shadow:.12*lerp(.55,1,pc),shadowSoftness:34*LENS_OPTICS*lerp(.6,1,pc),shadowOffset:22*LENS_OPTICS*lerp(.5,1,pc),strength:pc,color,surface,edgeClear:0,refraction:{paint:(back,front)=>{back.translate(padX,padTop),front.translate(padX,padTop),paintOptions(back,front,root,selectedColor,through,()=>{view.dirty=!0,engine.wake()})},refract:lerp(6,37,pc)*LENS_OPTICS*lerp(.06,1,pc),magnify:.12*pc,dispersion:.12*pc,blurCenter:lerp(.35,4,frost),blurEdge:lerp(2.2,4,frost),frost},cursorLight:!0,pointerLight:!0,reflection:{height:tall,paint:(around,reach)=>{drawAround(around,document.body,{left:box.left-padX,top:box.top-padTop,width:root.offsetWidth+2*padX,height:root.offsetHeight+padTop+padBottom},reach,{skip:el=>el===canvas||el.hasAttribute("data-glass-skip"),onStale:()=>{view.dirty=!0,engine.wake()}})}},screenX:box.left+mx.x,screenY:box.top+my.x}},drawn:()=>{!active||"glassMoving"in root.dataset||(root.dataset.glassMoving="",root.dataset.glassTraveling="")},lost:()=>{clearTimeout(holdTimer),clearTimeout(graceTimer),pressed=!1,finger=-1,dragX=dragY=null,stop()}},measure=()=>{let hl=root.querySelector("[data-glass-highlight]"),el=hl?.parentElement;if(!hl||!el)return null;let a=root.getBoundingClientRect(),b=el.getBoundingClientRect();if(b.width<2||b.height<2)return null;let c=engine.resolveColor(getComputedStyle(hl).backgroundColor);color=[c[0],c[1],c[2]];let s=engine.resolveColor(surfaceColorOf(root.parentElement));surface=[s[0],s[1],s[2]];let t=engine.resolveColor(getComputedStyle(root).backgroundColor);track=[lerp(s[0],t[0],t[3]),lerp(s[1],t[1],t[3]),lerp(s[2],t[2],t[3])];let st=getComputedStyle(el);active||(selectedColor=st.color);let r=cornerOf(hl,b.width,b.height);(st.overflowX!=="visible"||st.overflowY!=="visible")&&(r=Math.max(r,cornerOf(el,b.width,b.height)));let w=b.width,h=b.height;return{x:b.left-a.left+w/2,y:b.top-a.top+h/2,w,h,r:r>=Math.min(w,h)/2-.5?null:r}},sync=(slide=!0)=>{let keepColor=selectedColor,old=target,next=measure();if(!(next&&old&&Math.abs(next.x-old.x)<.5&&Math.abs(next.y-old.y)<.5&&Math.abs(next.w-old.w)<.5&&Math.abs(next.h-old.h)<.5&&next.r===old.r)){if(apart&&(apart=leaving=!1,clearTimeout(graceTimer),fade?.cancel(),fade=null),!slide||byKey||!next||!old||!view.visible||reduced.matches){target=next,active&&!pressed&&stop();return}selectedColor=keepColor,start(),target=next,engine.wake()}};sync(!1);let downX=0,downY=0,moved=!1,localX=e=>e.clientX-root.getBoundingClientRect().left,localY=e=>e.clientY-root.getBoundingClientRect().top,appear=()=>{if(holdTimer=0,!pressed||active||!target||!view.visible)return;let all=getOpts();if(!all.length)return;let x=dragX??downX,y=dragY??downY,near=nearest(x,y,all);if(!near)return;place(clampGoal(x,y,all,near,target.r)),bud.x=bud.v=0,press.x=1,press.v=0,apart=active=!0,dragX=x,dragY=y;let hl=root.querySelector("[data-glass-highlight]");fade=hl?.animate([{opacity:getComputedStyle(hl).opacity},{opacity:0}],{duration:140,easing:"ease-out",fill:"both"})??null,engine.wake()},leave=()=>{graceTimer=0,!(!apart||pressed)&&(leaving=!0,fade?.reverse(),engine.wake())},onMove=e=>{if(e.pointerId!==finger)return;let x=localX(e),y=localY(e);!moved&&Math.abs(vertical?y-downY:x-downX)<4||(moved=!0,vertical?dragY=y:dragX=x,holdTimer&&(clearTimeout(holdTimer),appear()),engine.wake())},onUp=e=>{if(e.pointerId===finger){if(finger=-1,removeEventListener("pointermove",onMove),removeEventListener("pointerup",onUp),removeEventListener("pointercancel",onUp),clearTimeout(holdTimer),holdTimer=0,pressed=!1,moved&&(dragX!==null||dragY!==null)&&e.type==="pointerup"){let near=nearest(dragX??mx.x,dragY??my.x);near&&!near.el.querySelector("[data-glass-highlight]")?(options.onSelect?.(near.el),near.el.click()):apart=!1}apart&&(e.type==="pointercancel"?leave():graceTimer=window.setTimeout(leave,LENS_GRACE)),dragX=dragY=null,engine.wake()}},onDown=e=>{if(byKey=!1,e.button!==0||finger!==-1||reduced.matches||!target||!view.visible)return;let option=e.target instanceof Element?e.target.closest('[role="radio"], [role="tab"]'):null;if(!option)return;clearTimeout(holdTimer),clearTimeout(graceTimer),leaving&&stop(),syncOrientation(),pressed=!0,finger=e.pointerId,moved=!1,downX=localX(e),downY=localY(e),!active&&!option.querySelector("[data-glass-highlight]")&&!option.matches(':disabled, [aria-disabled="true"], [data-disabled]')?holdTimer=window.setTimeout(appear,LENS_HOLD):start(),addEventListener("pointermove",onMove),addEventListener("pointerup",onUp),addEventListener("pointercancel",onUp),engine.wake()},onKey=()=>{byKey=!0},onDragStart=e=>{finger!==-1&&e.preventDefault()};root.addEventListener("pointerdown",onDown),root.addEventListener("keydown",onKey,{capture:!0}),root.addEventListener("dragstart",onDragStart);let touchAction=root.style.touchAction;syncOrientation();let mo=new MutationObserver(()=>syncOrientation());mo.observe(root,{attributes:!0,attributeFilter:["aria-orientation","data-orientation"]});let io=new IntersectionObserver(([entry])=>{view.visible=entry.isIntersecting});io.observe(root);let ro=new ResizeObserver(()=>{syncOrientation(),active||sync(!1)});return ro.observe(root),engine.add(view),{sync,destroy(){engine.remove(view),ctx.clearRect(0,0,canvas.width,canvas.height),canvas.remove(),io.disconnect(),ro.disconnect(),mo.disconnect(),root.removeEventListener("pointerdown",onDown),root.removeEventListener("keydown",onKey,{capture:!0}),root.removeEventListener("dragstart",onDragStart),removeEventListener("pointermove",onMove),removeEventListener("pointerup",onUp),removeEventListener("pointercancel",onUp),clearTimeout(holdTimer),clearTimeout(graceTimer),fade?.cancel(),root.style.touchAction=touchAction,delete root.dataset.glassMoving,delete root.dataset.glassTraveling}}}
export { getGlassEngine, ensureGlassStyles, GLASS_CSS };
