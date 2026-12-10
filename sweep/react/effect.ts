export type SweepOrigin = 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface SweepPoint {
  x: number;
  y: number;
}

export interface GatherOptions {
  span?: number;
  keep?: Element | null;
  skip?: (el: Element) => boolean;
}

export interface SweepOptions {
  at?: SweepPoint;
  keep?: Element | null;
  under?: Element | null;
  span?: number;
  from?: SweepOrigin;
  colors?: string[] | null;
  work: Promise<unknown>;
  change: () => void;
}

const clamp = (v: number, min = 0, max = 1): number => Math.min(Math.max(v, min), max);
const ease = (t: number): number => t * t * (3 - 2 * t);
const land = (t: number): number => 1 - Math.pow(1 - t, 3);
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const GATHER = {
  span: 420,
  reach: 1.15,
  in: 360,
  release: 220,
  run: 1100,
  ramp: 140,
  ringIn: 120,
  peek: 0.08,
  tight: 28,
  pull: 0.16,
  falloff: 0.45,
  haze: 16,
  crest: 22,
  trough: 8,
  wake: 14,
  split: 2,
};

export const SWEEP = {
  from: 'top' as SweepOrigin,
  colors: null as string[] | null,
  letGo: 240,
  drag: 0.25,
  dragCurve: 2.2,
  dragHaze: 1,
  gather: 900,
  hold: 1.35,
  strike: 1.8,
  snap: 520,
  ripple: 1,
  rippleRun: 900,
  palette: {
    a: [0.3868, 0.4775, 0.9051] as const,
    b: [0.3987, 0.2431, 0.0931] as const,
    c: [0.5, 0.5, 0.5] as const,
    d: [0.4333, 0.0268, 0.7671] as const,
  },
};

export const PALETTE_SETS: Record<string, string[] | null> = {
  kit: null,
  green: ['#0d4d1e', '#3fae2a', '#86d44a', '#e4f5dc'],
  ocean: ['#18c8ff', '#2f6bff', '#5b3dff', '#19e0c4'],
  sunset: ['#ffc233', '#ff7a2f', '#ff3d6e', '#b45cff'],
  candy: ['#ff5ac8', '#ffc233', '#30d5ff', '#8a5cff'],
  mono: ['#f0f0f5', '#b9bcc8', '#f0f0f5', '#8f93a3'],
};

const svgCache = new Map<string, HTMLImageElement>();

function isVisibleColor(c: string): boolean {
  if (!c || c === 'transparent') return false;
  const m = /rgba?\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(c);
  if (m && parseFloat(m[1]) <= 0.002) return false;
  return !/rgba\(0,\s*0,\s*0,\s*0\)/.test(c);
}

function surfaceColorOf(el: Element): string {
  for (let a: Element | null = el; a; a = a.parentElement) {
    const c = getComputedStyle(a).backgroundColor;
    if (isVisibleColor(c)) return c;
  }
  return document.documentElement.classList.contains('dark') ? '#09090b' : '#fafafa';
}

function drawSvg(
  ctx: CanvasRenderingContext2D,
  svg: SVGSVGElement,
  color: string,
  box: { x: number; y: number; w: number; h: number },
  onStale?: () => void,
) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(box.w));
  clone.setAttribute('height', String(box.h));
  if (!clone.getAttribute('xmlns')) clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const serialized = new XMLSerializer().serializeToString(clone).replace(/currentColor/g, color);
  const key = `${box.w.toFixed(1)}x${box.h.toFixed(1)}:${serialized}`;
  let img = svgCache.get(key);
  if (!img) {
    img = new Image();
    img.onload = () => onStale?.();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(serialized);
    svgCache.set(key, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    try { ctx.drawImage(img, box.x, box.y, box.w, box.h); } catch {}
  } else {
    onStale?.();
  }
}

function drawDom(
  ctx: CanvasRenderingContext2D,
  root: Element,
  {
    origin,
    region,
    skip,
    onStale,
  }: {
    origin: { left: number; top: number };
    region?: { left: number; top: number; right: number; bottom: number };
    skip?: (el: Element) => boolean;
    onStale?: () => void;
  },
) {
  const originX = origin.left;
  const originY = origin.top;
  const range = document.createRange();
  const intersects = (rect: DOMRect) =>
    !region ||
    (rect.right > region.left &&
      rect.left < region.right &&
      rect.bottom > region.top &&
      rect.top < region.bottom);

  const drawText = (node: ChildNode, style: CSSStyleDeclaration, opacity: number) => {
    const raw = node.textContent || '';
    let text = raw.replace(/\s+/g, ' ').trim();
    if (!text) return;
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
    if (!rects.some(intersects)) return;
    if (style.textTransform === 'uppercase') text = text.toUpperCase();
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = style.color;
    const metrics = ctx.measureText('Hg');
    const ascent = metrics.fontBoundingBoxAscent || parseFloat(style.fontSize) * 0.82;
    const descent = metrics.fontBoundingBoxDescent || parseFloat(style.fontSize) * 0.18;
    if (rects.length === 1) {
      const r = rects[0];
      ctx.fillText(text, r.left - originX, r.top - originY + (r.height + ascent - descent) / 2);
      ctx.restore();
      return;
    }
    const words = text.split(' ');
    const spaceW = ctx.measureText(' ').width;
    let wi = 0;
    for (let li = 0; li < rects.length && wi < words.length; li++) {
      const r = rects[li];
      let line = words[wi++];
      let w = ctx.measureText(line).width;
      while (wi < words.length) {
        const nw = ctx.measureText(words[wi]).width;
        if (w + spaceW + nw > r.width + 2) break;
        line += ' ' + words[wi++];
        w += spaceW + nw;
      }
      ctx.fillText(line, r.left - originX, r.top - originY + (r.height + ascent - descent) / 2);
    }
    ctx.restore();
  };

  const walk = (el: Element, parentOpacity: number) => {
    if (skip && skip(el)) return;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const opacity = parentOpacity * (parseFloat(style.opacity) || 0);
    if (opacity <= 0.002) return;

    const drawChildren = () => {
      for (const child of el.childNodes) {
        if (child.nodeType === 1) walk(child as Element, opacity);
        else if (child.nodeType === 3) drawText(child, style, opacity);
      }
    };

    if (style.display === 'contents') {
      drawChildren();
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0.05 || rect.height <= 0.05 || !intersects(rect)) return;
    const box = { x: rect.left - originX, y: rect.top - originY, w: rect.width, h: rect.height };
    const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, box.w / 2, box.h / 2);
    ctx.globalAlpha = opacity;

    if (style.backgroundClip !== 'text' && isVisibleColor(style.backgroundColor)) {
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.w, box.h, radius);
      ctx.fillStyle = style.backgroundColor;
      ctx.fill();
    }

    if (style.borderWidth !== '0px') {
      const sides = [
        { w: parseFloat(style.borderTopWidth) || 0, s: style.borderTopStyle, c: style.borderTopColor },
        { w: parseFloat(style.borderRightWidth) || 0, s: style.borderRightStyle, c: style.borderRightColor },
        { w: parseFloat(style.borderBottomWidth) || 0, s: style.borderBottomStyle, c: style.borderBottomColor },
        { w: parseFloat(style.borderLeftWidth) || 0, s: style.borderLeftStyle, c: style.borderLeftColor },
      ];
      const even = sides.every((d) => d.w === sides[0].w && d.s === sides[0].s && d.c === sides[0].c);
      if (even && sides[0].w > 0 && sides[0].s !== 'none' && isVisibleColor(sides[0].c)) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(
          box.x + sides[0].w / 2,
          box.y + sides[0].w / 2,
          Math.max(0, box.w - sides[0].w),
          Math.max(0, box.h - sides[0].w),
          Math.max(0, radius - sides[0].w / 2),
        );
        ctx.lineWidth = sides[0].w;
        ctx.strokeStyle = sides[0].c;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (el instanceof SVGSVGElement) {
      drawSvg(ctx, el, style.color, box, onStale);
      return;
    }

    const clips = el !== root && style.overflow !== 'visible' && el !== document.body && el !== document.documentElement;
    if (clips) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.w, box.h, radius);
      ctx.clip();
    }
    drawChildren();
    if (clips) ctx.restore();
  };

  walk(root, 1);
  ctx.globalAlpha = 1;
}

const GATHER_VS = `#version 300 es
in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const GATHER_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uPage;
uniform vec2  uRes;
uniform float uDpr;
uniform vec2  uO;
uniform float uSpan, uReach, uScale, uGather, uHaze, uFront, uWidth, uRing;
uniform vec2  uLean;
uniform vec4  uWave;
uniform float uSplit;
uniform vec4  uKeep;
uniform float uKeepR;

vec4 page(vec2 p, float lod) {
  return textureLod(uPage, clamp(p / uRes, vec2(0.0), vec2(1.0)), lod);
}

vec4 soft(vec2 p, float r) {
  if (r < 0.4) return page(p, 0.0);
  float lod = max(0.0, log2(r * uDpr / 5.0));
  vec4 acc = page(p, lod);
  for (int i = 1; i < 16; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    acc += page(p + vec2(cos(a), sin(a)) * sqrt(fi / 16.0) * r, lod);
  }
  return acc / 16.0;
}

void main() {
  vec2 px = vUV * uRes;
  vec2 d = px - uO;
  float dist = length(d);
  vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
  float within = 1.0 - smoothstep(0.6 * uReach, uReach, dist);

  float near = exp(-dist / (uLean.y * uSpan));
  vec2 move = d * uGather * uLean.x * near;
  float blur = uHaze * uWave.x * uScale * near * near * smoothstep(48.0, 48.0 + 0.22 * uSpan, dist);

  float u = (dist - uFront) / uWidth;
  float crest = exp(-u * u);
  float trough = exp(-pow((u + 2.6) / 1.4, 2.0));
  move -= dir * (crest * uWave.y - trough * uWave.z) * uRing * uScale;
  blur += uWave.w * uScale * uRing * exp(-pow((u * 0.5 + 0.2) / 0.9, 2.0));

  move *= within;
  blur *= within;

  float shown = smoothstep(0.2, 1.2, length(move) + blur);
  if (uKeep.z > 0.0) {
    vec2 q = abs(px - uKeep.xy) - uKeep.zw + uKeepR;
    shown *= smoothstep(-0.5, 0.5, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uKeepR);
  }
  if (shown <= 0.0) { outColor = vec4(0.0); return; }

  vec2 sp = px + move;
  vec4 col = soft(sp, blur);
  float split = crest * uRing * uSplit * uScale * within;
  if (split > 0.3) {
    float lod = max(0.0, log2(blur * uDpr / 5.0));
    col.r = page(sp + dir * split, lod).r;
    col.b = page(sp - dir * split, lod).b;
  }
  outColor = vec4(col.rgb * shown, shown);
}`;

interface GatherField {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  at: Record<string, WebGLUniformLocation | null>;
  tex: WebGLTexture | null;
  tw: number;
  th: number;
  picture: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

let gatherField: GatherField | null | undefined;
let gatherRun: { end: () => void; gather: number } | null = null;

function getGatherField(): GatherField | null {
  if (gatherField !== undefined) return gatherField;
  gatherField = null;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  const picture = document.createElement('canvas');
  const ctx = picture.getContext('2d');
  if (!gl || !ctx) return null;

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, GATHER_VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, GATHER_FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const attr = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'uPage'), 0);

  const at: Record<string, WebGLUniformLocation | null> = {};
  for (const n of ['uRes','uDpr','uO','uSpan','uReach','uScale','uGather','uHaze','uFront','uWidth','uRing','uLean','uWave','uSplit','uKeep','uKeepR']) {
    at[n] = gl.getUniformLocation(prog, n);
  }
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-glass-skip', '');
  canvas.setAttribute('data-glass-gather', '');
  canvas.style.cssText = 'position:fixed;z-index:9990;pointer-events:none;margin:0';
  gatherField = { canvas, gl, at, tex: null, tw: 0, th: 0, picture, ctx };
  return gatherField;
}

type GatherFrame = { gather: number; haze: number; front: number; ring: number };

function playGather(
  point: SweepPoint,
  options: GatherOptions,
  frame: (t: number, from: number, reach: number) => GatherFrame | null,
  fixed?: () => boolean,
) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const f = getGatherField();
  if (!f) return null;
  const { canvas, gl, at, picture, ctx } = f;
  const span = Math.max(120, options.span || GATHER.span);
  const reach = span * GATHER.reach;
  const left = Math.max(0, Math.floor(point.x - reach));
  const top = Math.max(0, Math.floor(point.y - reach));
  const right = Math.min(innerWidth, Math.ceil(point.x + reach));
  const bottom = Math.min(innerHeight, Math.ceil(point.y + reach));
  const w = right - left;
  const h = bottom - top;
  if (w < 8 || h < 8) return null;

  const dpr = Math.min(2, devicePixelRatio || 1);
  const from = gatherRun ? gatherRun.gather : 0;
  if (gatherRun) gatherRun.end();

  const skip = (el: Element) => el.hasAttribute('data-glass-skip') || Boolean(options.skip?.(el));
  let stale = false;
  const take = () => {
    stale = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = surfaceColorOf(document.body);
    ctx.fillRect(0, 0, w, h);
    drawDom(ctx, document.body, {
      origin: { left, top },
      region: { left, top, right, bottom },
      skip,
      onStale: () => { stale = true; },
    });
    gl.bindTexture(gl.TEXTURE_2D, f.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  picture.width = Math.round(w * dpr);
  picture.height = Math.round(h * dpr);
  canvas.width = picture.width;
  canvas.height = picture.height;
  canvas.style.left = left + 'px';
  canvas.style.top = top + 'px';
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.activeTexture(gl.TEXTURE0);
  if (!f.tex || f.tw !== picture.width || f.th !== picture.height) {
    if (f.tex) gl.deleteTexture(f.tex);
    f.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, f.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(picture.width, picture.height))) + 1, gl.RGBA8, picture.width, picture.height);
    f.tw = picture.width;
    f.th = picture.height;
  } else {
    gl.bindTexture(gl.TEXTURE_2D, f.tex);
  }
  take();

  const scale = clamp(span / 600, 0.25, 1);
  const width = (0.5 * reach) / Math.sqrt(GATHER.tight);
  gl.uniform2f(at.uRes, w, h);
  gl.uniform1f(at.uDpr, dpr);
  gl.uniform2f(at.uO, point.x - left, point.y - top);
  gl.uniform1f(at.uSpan, span);
  gl.uniform1f(at.uReach, reach);
  gl.uniform1f(at.uScale, scale);
  gl.uniform1f(at.uWidth, width);
  gl.uniform2f(at.uLean, GATHER.pull, GATHER.falloff);
  gl.uniform4f(at.uWave, GATHER.haze, GATHER.crest, GATHER.trough, GATHER.wake);
  gl.uniform1f(at.uSplit, GATHER.split);

  const keepR = options.keep ? parseFloat(getComputedStyle(options.keep).borderTopLeftRadius) || 0 : 0;
  const updateKeep = () => {
    if (!options.keep || !options.keep.isConnected) return;
    const kr = options.keep.getBoundingClientRect();
    gl.uniform4f(at.uKeep, kr.left + kr.width / 2 - left, kr.top + kr.height / 2 - top, kr.width / 2, kr.height / 2);
    gl.uniform1f(at.uKeepR, Math.min(kr.width / 2, kr.height / 2, keepR));
  };
  gl.uniform4f(at.uKeep, 0, 0, 0, 0);
  gl.uniform1f(at.uKeepR, 0);
  updateKeep();

  const began = performance.now();
  let ended = false;
  let rafId = 0;

  const end = () => {
    if (ended) return;
    ended = true;
    if (rafId) cancelAnimationFrame(rafId);
    canvas.remove();
    if (gatherRun === run) gatherRun = null;
  };
  const run = { end, gather: from };
  gatherRun = run;

  const tick = () => {
    if (ended) return;
    const now = performance.now();
    if ((!fixed || !fixed()) && stale) take();
    if (!fixed || !fixed()) updateKeep();
    const page = frame(now - began, from, reach);
    if (!page) { end(); return; }
    run.gather = page.gather;
    gl.uniform1f(at.uGather, page.gather);
    gl.uniform1f(at.uHaze, page.haze);
    gl.uniform1f(at.uFront, page.front);
    gl.uniform1f(at.uRing, page.ring);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    rafId = requestAnimationFrame(tick);
  };

  document.body.appendChild(canvas);
  rafId = requestAnimationFrame(tick);
  return { end, canvas };
}

export function gatherPage(point: SweepPoint, options: GatherOptions = {}): (() => void) | null {
  let top0 = 1;
  const run = playGather(point, options, (t, from, reach) => {
    if (t < GATHER.in) {
      const pull = t / GATHER.in;
      top0 = from + (1 - from) * ease(pull) * pull;
      return { gather: top0, haze: top0, front: 0, ring: 0 };
    }
    const since = t - GATHER.in;
    const k = clamp(since / GATHER.run);
    if (k >= 1) return null;
    const gather = top0 * Math.pow(Math.max(0, 1 - since / GATHER.release), 2);
    const front = (GATHER.peek + (1 - GATHER.peek) * (1 - Math.pow(1 - k, 2.4))) * reach;
    const ring = Math.pow(1 - k, 1.2) * ease(clamp(since / GATHER.ramp)) * ease(clamp(since / GATHER.ringIn));
    return { gather, haze: gather, front, ring };
  });
  return run ? run.end : null;
}

export function leanPage(point: SweepPoint, options: GatherOptions = {}) {
  let gather = 0, haze = 0, front = 0, ring = 0, fixed = false;
  const run = playGather(
    point,
    options,
    (_t, _from, reach) => ({ gather, haze, front: front * reach, ring }),
    () => fixed,
  );
  return run && {
    lean(to: number, soft = to) { gather = clamp(to, 0, 2); haze = clamp(soft); },
    ripple(along: number, strength: number) { front = clamp(along); ring = clamp(strength, 0, 2); },
    still() { fixed = true; },
    end: run.end,
    canvas: run.canvas,
  };
}

const COVER_ZONE = 60;
const LUMPS = 7;

function bezierEase(x1: number, y1: number, x2: number, y2: number) {
  const b = (s: number, a: number, c: number) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * c + s * s * s;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) {
      const s = (lo + hi) / 2;
      if (b(s, x1, x2) < x) lo = s; else hi = s;
    }
    return b((lo + hi) / 2, y1, y2);
  };
}

const FRONT_EASING = bezierEase(0.22, 1, 0.36, 1);
const RIM_EASING = bezierEase(0.42, 0, 0.58, 1);

function oklab(c: readonly number[]): [number, number, number] {
  const lin = (v: number) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = [lin(c[0]), lin(c[1]), lin(c[2])];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function defaultStyle(type: 'vertical' | 'horizontal' | 'center') {
  const base = {
    type, anticipation: 0, travel: 2.28, launchGap: 0, linger: -0.35, rimFade: 3.03,
    amplitude: 34, lensWidth: 150, aberration: 0.78, swell: 22,
    blur: 18, blurAhead: 90, blurBehind: 240,
    lead: 130, tail: 300, strength: 0.92,
    rimWidth: 14, rimUnevenness: 1, rimStrength: 0.82, rimSoftness: 343,
    rimPulse: 0.6,
    hairlineWidth: 1.5, hairlineOpacity: 0.9, hairlineWhite: 0.95, hairlineLinger: 0.47, hairlineFade: 3,
    particleCount: 64, particleSize: 1.8, particleLife: 2.19, particleSpread: 1,
  };
  if (type !== 'center') return base;
  return {
    ...base,
    travel: 3.43, rimFade: 2.51, hairlineLinger: 0.96, strength: 0.6, rimStrength: 0.6, aberration: 0,
    particleCount: 89, particleLife: 3.93, particleSpread: 0.64,
    amplitude: 20.4, lensWidth: 90, swell: 13.2, blur: 10.8, blurAhead: 54, blurBehind: 144,
    lead: 78, tail: 180, rimSoftness: 205.8,
  };
}

type WaveStyle = ReturnType<typeof defaultStyle>;

function waveDuration(s: WaveStyle) {
  return s.anticipation + Math.max(s.travel * 0.6, s.linger + s.rimFade, s.linger + s.hairlineLinger + s.hairlineFade, s.particleLife);
}

interface WaveFront {
  ox: number; oy: number; tilt: number; spine: number; radius: number; moved: number; squash: number;
  time: number; energy: number; swell: number; width: number; height: number; glow: number;
  clearRadius: number; hairClearRadius: number; rim: number; flying: number; launched: boolean;
  hasCleared: boolean; ring: boolean; sideways: boolean; hold: number;
}

function waveFront(progress: number, source: { x: number; y: number; w: number; h: number }, width: number, height: number, style: WaveStyle, out: WaveFront) {
  const dur = waveDuration(style);
  const t = clamp(progress) * dur;
  const sinceLaunch = t - style.anticipation;
  const x = clamp(sinceLaunch / style.travel);
  const moved = FRONT_EASING(x);
  const ring = style.type === 'center';
  const sideways = style.type === 'horizontal';
  const fullSquash = ring ? 1 : 1.4;
  const midX = source.x + source.w / 2;
  const midY = source.y + source.h / 2;
  const startRadius = Math.min(source.w, source.h) / 2;
  const length = sideways ? source.h : source.w;
  const startSpine = ring ? 0 : Math.max(0, length / 2 - startRadius);
  const turned = sideways ? Math.PI / 2 : 0;
  const cs = Math.cos(turned), sn = Math.sin(turned);
  let reach = 0;
  for (let i = 0; i < 4; i++) {
    const dx = (i & 1 ? width : 0) - midX;
    const dy = (i & 2 ? height : 0) - midY;
    reach = Math.max(reach, Math.hypot((cs * dx + sn * dy) * fullSquash, -sn * dx + cs * dy));
  }
  const crossed = reach + (style.swell + COVER_ZONE) * fullSquash;
  const settling = 1 - smooth(0.2, 0.55, x);
  const radius = startRadius + (crossed + 100 - startRadius) * moved;
  const clearStart = startRadius - style.rimSoftness;
  const clearEnd = reach + (style.rimSoftness + style.swell) * fullSquash;
  out.ox = midX; out.oy = midY; out.tilt = turned;
  out.spine = startSpine * (1 - smooth(0, 0.45, moved));
  out.radius = radius; out.moved = moved;
  out.squash = 1 + (fullSquash - 1) * smooth(0, 0.5, moved);
  out.time = t; out.energy = smooth(0, 0.05, x) * settling;
  out.swell = style.swell * smooth(0, 0.3, moved);
  out.width = width; out.height = height;
  out.glow = smooth(0, 0.07, x) * settling;
  out.clearRadius = clearStart + (clearEnd - clearStart) * RIM_EASING((sinceLaunch - style.linger) / Math.max(style.rimFade, 0.01));
  out.hairClearRadius = clearStart + (clearEnd - clearStart) * RIM_EASING((sinceLaunch - style.linger - style.hairlineLinger) / Math.max(style.hairlineFade, 0.01));
  out.rim = style.rimStrength * smooth(0, 0.1, x) * (1 - smooth(0.9, 1, t / dur));
  out.flying = Math.max(sinceLaunch, 0); out.launched = sinceLaunch > 0;
  out.hasCleared = radius > crossed; out.ring = ring; out.sideways = sideways;
  out.hold = ring ? startRadius : 0;
  return out;
}

const LUMP_BUF = new Float32Array(LUMPS * 3);
const lumpHash = (i: number, a: number, b: number) => { const v = Math.sin(i * a + b) * 43758.5453; return v - Math.floor(v); };
function rimLumps(time: number, width: number, height: number, pulse: number) {
  const perimeter = 2 * (width + height);
  for (let i = 0; i < LUMPS; i++) {
    const a = lumpHash(i, 12.9898, 1.3), b = lumpHash(i, 78.233, 4.1), c = lumpHash(i, 39.425, 2.7);
    LUMP_BUF[i * 3] = (perimeter * (i + 0.35 * a)) / LUMPS + time * (-22 + 44 * b) * (1 + 2 * pulse);
    LUMP_BUF[i * 3 + 1] = (perimeter / LUMPS) * (0.2 + 0.25 * c);
    LUMP_BUF[i * 3 + 2] = (0.2 + 2.6 * b) * (1 + (0.25 + 0.3 * pulse) * Math.sin(time * (1.1 + 1.2 * a) * (1 + pulse) + i * 2.4));
  }
  return LUMP_BUF;
}

function makeParticles(style: WaveStyle) {
  const out = [];
  for (let k = 0; k < Math.round(style.particleCount); k++) {
    const i = k + 1, sc = (s: number) => (i * s) % 1, small = sc(0.5497004779);
    out.push({
      column: (sc(0.7548776662) * 2 - 1) * 0.92,
      heading: sc(0.7548776662) * 2 * Math.PI,
      pace: 0.35 + 0.72 * Math.sqrt(sc(0.8191725134)),
      drift: 15 + 50 * sc(0.6710436067),
      sway: 3 + 11 * sc(0.4142135624),
      swayRate: 2.5 + 3.5 * sc(0.7320508076),
      twinkleRate: 8 + 12 * sc(0.2360679775),
      phase: sc(0.6180339887) * 2 * Math.PI,
      life: style.particleLife * (0.4 + 0.6 * sc(0.6457513111)),
      size: style.particleSize * (0.55 + 0.45 * small * small),
      brightness: 0.3 + 0.7 * sc(0.6055512755),
    });
  }
  return out;
}

function particleAt(
  p: ReturnType<typeof makeParticles>[number],
  front: WaveFront,
  source: { x: number; y: number; w: number; h: number },
  style: WaveStyle,
  out: { x: number; y: number; a: number },
) {
  const twinkle = 0.5 + 0.5 * Math.sin(front.time * p.twinkleRate + p.phase);
  const a = (1 - smooth(p.life * 0.55, p.life, front.flying)) * p.brightness * (0.7 + 0.3 * twinkle);
  const spread = clamp(style.particleSpread);
  const swaying = p.sway * Math.sin(p.swayRate * front.flying + p.phase) * Math.min(front.flying / 0.25, 1);
  if (front.ring) {
    const edge = Math.min(source.w, source.h) / 2;
    const d = edge + ((front.radius - edge) * p.pace + p.drift * front.flying) * spread;
    out.x = front.ox + Math.cos(p.heading) * d - Math.sin(p.heading) * swaying;
    out.y = front.oy + Math.sin(p.heading) * d + Math.cos(p.heading) * swaying;
    out.a = a;
    return out;
  }
  const start = Math.min(source.w, source.h) / 2;
  const xx = ((p.column * (front.sideways ? source.h : source.w)) / 2) * (1 + 0.22 * front.moved * p.pace * spread) + swaying;
  const h = (start + (front.radius - start) * p.pace * spread) * (1 - 0.3 * p.column * p.column) + p.drift * front.flying * spread;
  const cs = Math.cos(front.tilt), sn = Math.sin(front.tilt);
  out.x = front.ox + cs * xx + sn * h;
  out.y = front.oy + sn * xx - cs * h;
  out.a = a;
  return out;
}

const WAVE_VS = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uSigma;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy * abs(uStep);
  float s2 = 2.0 * uSigma * uSigma;
  vec4 acc = texture(uTex, uv);
  float wsum = 1.0;
  for (int i = 1; i <= 4; i++) {
    float fi = float(i);
    float w = exp(-fi * fi / s2);
    vec2 d = uStep * fi;
    acc += (texture(uTex, uv + d) + texture(uTex, uv - d)) * w;
    wsum += 2.0 * w;
  }
  outColor = acc / wsum;
}`;

const COPY_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform float uLod;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(uTex, int(uLod)));
  outColor = textureLod(uTex, uv, uLod);
}`;

const MAIN_FS = `#version 300 es
precision highp float;
#define PI 3.14159265359
const float coverZone = 60.0;
uniform sampler2D uC0, uC1, uC2, uR0, uR1, uR2;
uniform vec2 uSize, uPx;
uniform int uLive, uContent, uRevealed, uLens, uSame;
uniform float uRelease, uF[19], uAmplitude, uLensWidth, uAberration, uBlur, uBlurAhead, uBlurBehind, uNear;
uniform vec3 uPal[9], uAhead, uBehind;
uniform int uPalCount;
uniform float uLead, uTail, uStrength, uRimWidth, uRimSoftness, uUneven, uPulse, uHairW, uHairO, uHairWhite;
uniform vec3 uLumps[7];
out vec4 outColor;

struct Field { float d; vec2 n; vec2 q; vec2 raw; float g; };

float heldAt(vec2 p) {
  float hold = uF[16];
  if (hold <= 0.0) return 1.0;
  return smoothstep(hold - 2.0, hold + 2.0, length(p - vec2(uF[0], uF[1])));
}

Field fieldAt(vec2 p) {
  vec2 origin = vec2(uF[0], uF[1]);
  float spine = uF[2], radius = uF[3], squash = uF[4], time = uF[5], swell = uF[7], tilt = uF[14];
  vec2 raw = p - origin;
  float cs = cos(tilt), sn = sin(tilt);
  vec2 q = vec2(cs * raw.x + sn * raw.y, -sn * raw.x + cs * raw.y);
  float mx = clamp(q.x, -spine, spine);
  vec2 diff = vec2(q.x - mx, q.y);
  vec2 scaled = vec2(diff.x * squash, diff.y);
  float l = max(length(scaled), 1e-4);
  vec2 grad = vec2(diff.x * squash * squash, diff.y) / l;
  float g = max(length(grad), 1e-4);
  float bend = spine < 1.0
    ? 0.62 * sin(atan(diff.y, diff.x) * 4.0 + time * 1.1) + 0.38 * sin(atan(diff.y, diff.x) * 7.0 - time * 1.5 + 1.7)
    : 0.62 * sin(mx * 0.0058 + time * 1.1) + 0.38 * sin(mx * 0.0058 * 2.1 - time * 1.5 + 1.7);
  vec2 n = grad / g;
  Field o; o.d = (l - radius) / g + swell * bend;
  o.n = vec2(cs * n.x - sn * n.y, sn * n.x + cs * n.y); o.q = q; o.raw = raw; o.g = g;
  return o;
}

vec3 side(sampler2D a, sampler2D b, sampler2D c, vec2 s, float tn, float tf) {
  vec2 uv = clamp(s, vec2(0.5), uSize - 0.5) / uSize;
  vec3 col = textureLod(a, uv, 0.0).rgb;
  if (tn > 0.0) col = mix(col, textureLod(b, uv, 0.0).rgb, tn);
  if (tf > 0.0) col = mix(col, textureLod(c, uv, 0.0).rgb, tf);
  return col;
}

const vec3 spectrum[5] = vec3[5](
  vec3(0.571,0.0,0.0), vec3(0.343,0.206,0.0), vec3(0.086,0.588,0.086), vec3(0.0,0.206,0.343), vec3(0.0,0.0,0.571)
);

vec3 lensed(int which, vec2 s, vec2 split, float tn, float tf) {
  if (dot(split, split) < 0.0625) return which == 0 ? side(uC0, uC1, uC2, s, tn, tf) : side(uR0, uR1, uR2, s, tn, tf);
  vec3 o = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float along = float(i) / 4.0 * 2.0 - 1.0;
    o += (which == 0 ? side(uC0, uC1, uC2, s + split * along, tn, tf) : side(uR0, uR1, uR2, s + split * along, tn, tf)) * spectrum[i];
  }
  return o;
}

float boxInset(vec2 p, vec2 halfSize) {
  vec2 q = abs(p) - halfSize;
  return max(-(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)), 0.0);
}

vec2 perimAt(vec2 p, vec2 h) {
  float P = 4.0 * (h.x + h.y);
  if ((h.x - abs(p.x)) < (h.y - abs(p.y))) {
    return vec2(p.x >= 0.0 ? h.x + (p.y + h.y) : 3.0 * h.x + 2.0 * h.y + (h.y - p.y), P);
  }
  return vec2(p.y < 0.0 ? (p.x >= 0.0 ? p.x : P + p.x) : h.x + 2.0 * h.y + (h.x - p.x), P);
}

float rimThick(float s, float P) {
  float t = 0.08;
  for (int i = 0; i < 7; i++) {
    float ds = s - uLumps[i].x;
    ds -= P * floor(ds / P + 0.5);
    float k = ds / uLumps[i].y;
    t += uLumps[i].z * exp(-k * k);
  }
  return t / 1.0498;
}

vec3 palAt(float u) {
  float x = fract(u) * float(uPalCount);
  int i = min(int(x), uPalCount - 1), j = i + 1 == uPalCount ? 0 : i + 1;
  float m = fract(x); m = m * m * (3.0 - 2.0 * m);
  return mix(uPal[i], uPal[j], m);
}

vec3 oklabToSRGB(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l*l*l; m = m*m*m; s = s*s*s;
  vec3 lin = clamp(vec3(
    4.0767416621*l - 3.3077115913*m + 0.2309699292*s,
    -1.2684380046*l + 2.6097574011*m - 0.3413193965*s,
    -0.0041960863*l - 0.7034186147*m + 1.7076147010*s
  ), 0.0, 1.0);
  return mix(12.92 * lin, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), lin));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * (uSize.x / uPx.x);
  Field w = fieldAt(p);
  float energy = uF[6], held = heldAt(p);
  vec2 s = p, split = vec2(0.0);
  if (uLens == 1) {
    float u = w.d / (uLensWidth * (w.d > 0.0 ? 0.85 : 1.5));
    vec2 swollen = w.n * energy * uAmplitude * exp(-u * u) * held;
    s = p - swollen;
    split = swollen * uAberration;
  }
  float bu = w.d / (w.d > 0.0 ? uBlurAhead : uBlurBehind);
  float radius = energy * uBlur * exp(-bu * bu) * held;
  float tn = smoothstep(0.0, max(uNear, 1e-3), radius);
  float tf = smoothstep(uNear, max(uBlur, uNear + 1e-3), radius);
  float cover = (uContent == 1 && uF[17] > 0.5) ? smoothstep(-coverZone, coverZone, w.d) : 0.0;

  float own = max(smoothstep(0.03, 0.4, length(s - p)), max(smoothstep(0.03, 0.4, length(split)), smoothstep(0.0, 0.6, radius)));
  float kept = uRelease > 0.0 ? smoothstep(-uRelease - 40.0, -uRelease, w.d) : 1.0;
  if (uSame == 0 && uContent == 1) own = max(own, (1.0 - smoothstep(0.9, 1.0, cover)) * kept);

  vec3 col = vec3(0.0);
  if (own > 0.0) {
    if (uRevealed == 1 && w.d <= coverZone + 6.0 && cover < 1.0) col = lensed(1, s, split, tn, tf);
    if (cover > 0.0) col = mix(col, lensed(0, s, split, tn, tf), cover);
  }

  float d = w.d, time = uF[5], glow = uF[11], rim = uF[13];
  vec2 c = p - uSize * 0.5;
  float inset = boxInset(c, uSize * 0.5);
  bool nearEdge = rim > 0.0 && inset < max(uRimWidth * 2.2 * (1.0 + 1.9 * uUneven), uHairW * 0.5 + 0.75);
  if (glow <= 0.0 && !nearEdge) { outColor = vec4(col * own, own); return; }

  bool ring = uF[15] > 0.5;
  float turn = atan(w.q.y, w.q.x), along = w.q.x * 0.0068;
  float lobes = ring ? 0.5 + 0.5 * sin(2.0 * turn + time * 1.4) * cos(turn - time * 0.7 + 1.2) : 0.5 + 0.5 * sin(along * 1.3 + time * 1.4) * cos(along * 0.6 - time * 0.7 + 1.2);
  float bandA = 0.0;
  if (glow > 0.0 && d < uLead) {
    if (d >= 0.0) { float k = 1.0 - d / uLead; bandA = k*k*k*(k*(k*6.0 - 15.0) + 10.0); }
    else { bandA = pow(1.0 - clamp(-d / (uTail * mix(0.6, 1.3, lobes)), 0.0, 1.0), 2.3); }
    bandA *= glow * uStrength * mix(0.6, 1.0, exp(-inset / 140.0)) * held;
  }

  float rimA = 0.0, hairA = 0.0, shimmer = 0.5;
  if (nearEdge) {
    vec2 edge = perimAt(c, uSize * 0.5);
    float thick = uUneven > 0.0 ? max(1.0 + (rimThick(edge.x, edge.y) - 1.0) * uUneven, 0.04) : 1.0;
    float hk = inset / (uRimWidth * thick);
    float reached = 1.0 - smoothstep(-uLead * 0.7, uLead * 0.5, d);
    float keptR = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[12]) / w.g);
    shimmer = 0.5 + 0.5 * sin(time * 3.4 - edge.x / max(edge.y, 1.0) * 4.0 * PI);
    rimA = exp(-hk * hk) * reached * keptR * rim * mix(1.0, 0.7 + 0.3 * shimmer, uPulse);
    if (uHairW > 0.0) {
      float hairK = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[18]) / w.g);
      hairA = (1.0 - smoothstep(uHairW * 0.5, uHairW * 0.5 + 0.75, inset)) * reached * hairK * rim * uHairO * mix(0.5, 1.0, smoothstep(0.1, 1.5, thick)) * mix(1.0, 0.55 + 0.45 * shimmer, uPulse);
    }
  }

  float a = 1.0 - (1.0 - bandA) * (1.0 - rimA);
  float total = 1.0 - (1.0 - a) * (1.0 - hairA);
  if (total <= 0.0005) { outColor = vec4(col * own, own); return; }

  float flow = 0.62 + (ring ? turn / (2.0 * PI) : along * 0.2) + time * 0.13 + d * 0.0015 + (ring ? 0.0 : 0.05 * sin(w.q.y * 0.009 + time));
  vec3 lab = palAt(flow);
  lab = mix(lab, uAhead, 0.5 * exp(-pow((d - 30.0) / 50.0, 2.0)));
  lab = mix(lab, uBehind, 0.5 * exp(-pow((d + 84.0) / 72.0, 2.0)));
  lab.yz *= 1.22;
  lab = mix(lab, vec3(0.99, 0.0, 0.0), 0.7 * exp(-pow((d + 8.0) / 26.0, 2.0)));
  vec3 rimLab = palAt(atan(c.y / uSize.y, c.x / uSize.x) / (2.0 * PI) + time * (0.12 + 0.25 * uPulse) + inset * 0.0012);
  rimLab.yz *= 1.1;
  lab = mix(lab, rimLab, rimA / (rimA + bandA + 1e-4));
  vec3 rgb = oklabToSRGB(lab);
  if (hairA > 0.0) {
    vec3 hair = mix(oklabToSRGB(rimLab), vec3(1.0), uHairWhite * (0.5 + 0.5 * shimmer));
    rgb = (rgb * a * (1.0 - hairA) + hair * hairA) / total;
  }
  outColor = vec4(col * own * (1.0 - total) + rgb * total, 1.0 - (1.0 - own) * (1.0 - total));
}`;

const DOT_VS = `#version 300 es
in vec3 aDot;
uniform vec2 uSize;
uniform float uPoint;
out float vA;
void main() {
  gl_Position = vec4(aDot.x / uSize.x * 2.0 - 1.0, 1.0 - aDot.y / uSize.y * 2.0, 0.0, 1.0);
  gl_PointSize = uPoint;
  vA = aDot.z;
}`;

const DOT_FS = `#version 300 es
precision highp float;
in float vA;
uniform float uScale, uPoint;
out vec4 outColor;
void main() {
  float a = fract(vA), size = floor(vA) / 10.0;
  float cov = clamp(size * uScale * 0.5 - length(gl_PointCoord - 0.5) * uPoint + 0.5, 0.0, 1.0);
  outColor = vec4(vec3(1.0) * a * cov, a * cov);
}`;

function createWaveRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const prog = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    const s = (t: number, src: string) => { const sh = gl.createShader(t)!; gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
    gl.attachShader(p, s(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, s(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.bindAttribLocation(p, 0, 'aDot');
    gl.linkProgram(p);
    const cache: Record<string, WebGLUniformLocation | null> = {};
    return { p, loc: (n: string) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
  };
  const main = prog(WAVE_VS, MAIN_FS), blur = prog(WAVE_VS, BLUR_FS), copy = prog(WAVE_VS, COPY_FS), dot = prog(DOT_VS, DOT_FS);
  const quad = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const dotsBuf = gl.createBuffer()!;
  const screens: Record<'content' | 'revealed', { sharp: WebGLTexture; near: { tex: WebGLTexture }; far: { tex: WebGLTexture } } | null> = { content: null, revealed: null };
  let sizePt = { w: 1, h: 1 };

  const mkTex = (w: number, h: number, src?: HTMLCanvasElement, mip?: boolean) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };

  const quadDraw = (pr: ReturnType<typeof prog>) => {
    gl.useProgram(pr.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const makeBlur = (sharp: WebGLTexture, w: number, h: number, sigmaPt: number) => {
    const f = Math.max(1, Math.round((sigmaPt * w / sizePt.w) / 5));
    const dw = Math.max(1, Math.round(w / f)), dh = Math.max(1, Math.round(h / f));
    const mkTarget = () => {
      const tex = mkTex(dw, dh), fb = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fb };
    };
    const out = mkTarget(), tmp = mkTarget();
    gl.viewport(0, 0, dw, dh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sharp);
    gl.useProgram(copy.p);
    gl.uniform1i(copy.loc('uTex'), 0);
    gl.uniform1f(copy.loc('uLod'), Math.log2(f));
    quadDraw(copy);
    gl.useProgram(blur.p);
    gl.uniform1i(blur.loc('uTex'), 0);
    gl.uniform1f(blur.loc('uSigma'), Math.max((sigmaPt * w / sizePt.w) / f, 0.01));
    gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.fb);
    gl.bindTexture(gl.TEXTURE_2D, out.tex);
    gl.uniform2f(blur.loc('uStep'), 1 / dw, 0);
    quadDraw(blur);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb);
    gl.bindTexture(gl.TEXTURE_2D, tmp.tex);
    gl.uniform2f(blur.loc('uStep'), 0, 1 / dh);
    quadDraw(blur);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteTexture(tmp.tex); gl.deleteFramebuffer(tmp.fb);
    return out;
  };

  return {
    setScreen(src: HTMLCanvasElement, wPt: number, hPt: number, blurPt: number, slot: 'content' | 'revealed') {
      sizePt = { w: wPt, h: hPt };
      const sharp = mkTex(src.width, src.height, src, true);
      screens[slot] = { sharp, near: makeBlur(sharp, src.width, src.height, 7), far: makeBlur(sharp, src.width, src.height, Math.max(blurPt, 7)) };
    },
    render(front: WaveFront, style: WaveStyle, lumps: Float32Array, dots: { data: Float32Array; count: number }, pal: number[][], aheadRgb: number[], behindRgb: number[]) {
      const pw = canvas.width, ph = canvas.height;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, pw, ph);
      gl.disable(gl.BLEND);
      gl.useProgram(main.p);
      const uniforms = ['uC0','uC1','uC2','uR0','uR1','uR2'];
      for (let i = 0; i < 6; i++) {
        const sc = (i < 3 ? screens.content : (screens.revealed || screens.content))!;
        const t = i % 3 === 0 ? sc.sharp : i % 3 === 1 ? sc.near.tex : sc.far.tex;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform1i(main.loc(uniforms[i]), i);
      }
      gl.uniform2f(main.loc('uSize'), sizePt.w, sizePt.h);
      gl.uniform2f(main.loc('uPx'), pw, ph);
      gl.uniform1i(main.loc('uLive'), 1);
      gl.uniform1i(main.loc('uContent'), front.hasCleared ? 0 : 1);
      gl.uniform1i(main.loc('uRevealed'), front.launched ? 1 : 0);
      gl.uniform1i(main.loc('uLens'), front.energy > 0 ? 1 : 0);
      gl.uniform1i(main.loc('uSame'), 0);
      gl.uniform1f(main.loc('uRelease'), 140);
      gl.uniform1fv(main.loc('uF'), new Float32Array([
        front.ox, front.oy, front.spine, front.radius, front.squash, front.time, front.energy, front.swell,
        front.width, front.height, 0, front.glow, front.clearRadius, front.rim, front.tilt,
        front.ring ? 1 : 0, front.hold, front.launched ? 1 : 0, front.hairClearRadius
      ]));
      gl.uniform1f(main.loc('uAmplitude'), style.amplitude);
      gl.uniform1f(main.loc('uLensWidth'), style.lensWidth);
      gl.uniform1f(main.loc('uAberration'), style.aberration);
      gl.uniform1f(main.loc('uBlur'), front.energy > 0 ? Math.max(style.blur, 7) : 0);
      gl.uniform1f(main.loc('uBlurAhead'), style.blurAhead);
      gl.uniform1f(main.loc('uBlurBehind'), style.blurBehind);
      gl.uniform1f(main.loc('uNear'), 7);
      const palFlat = new Float32Array(27);
      pal.forEach((rgb, idx) => palFlat.set(oklab(rgb), idx * 3));
      gl.uniform3fv(main.loc('uPal'), palFlat);
      gl.uniform1i(main.loc('uPalCount'), pal.length);
      gl.uniform3fv(main.loc('uAhead'), new Float32Array(oklab(aheadRgb)));
      gl.uniform3fv(main.loc('uBehind'), new Float32Array(oklab(behindRgb)));
      gl.uniform1f(main.loc('uLead'), style.lead);
      gl.uniform1f(main.loc('uTail'), style.tail);
      gl.uniform1f(main.loc('uStrength'), style.strength);
      gl.uniform1f(main.loc('uRimWidth'), style.rimWidth);
      gl.uniform1f(main.loc('uRimSoftness'), style.rimSoftness);
      gl.uniform1f(main.loc('uUneven'), style.rimUnevenness);
      gl.uniform1f(main.loc('uPulse'), style.rimPulse);
      gl.uniform1f(main.loc('uHairW'), style.hairlineWidth);
      gl.uniform1f(main.loc('uHairO'), style.hairlineOpacity);
      gl.uniform1f(main.loc('uHairWhite'), style.hairlineWhite);
      gl.uniform3fv(main.loc('uLumps'), lumps);
      quadDraw(main);

      if (dots.count > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(dot.p);
        gl.uniform2f(dot.loc('uSize'), sizePt.w, sizePt.h);
        const scale = pw / sizePt.w;
        gl.uniform1f(dot.loc('uScale'), scale);
        gl.uniform1f(dot.loc('uPoint'), Math.ceil((style.particleSize + 1) * scale) + 2);
        gl.bindBuffer(gl.ARRAY_BUFFER, dotsBuf);
        gl.bufferData(gl.ARRAY_BUFFER, dots.data.subarray(0, dots.count * 3), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, 0, dots.count);
        gl.disable(gl.BLEND);
      }
    },
  };
}

function hexToRgb255(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mixRgb = (a: number[], b: number[], t: number): number[] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function resolvePalette(colors: string[] | null) {
  if (colors && colors.length) {
    const [deep, vivid, light, pale] = [0, 1, 2, 3].map((i) => hexToRgb255(colors[i % colors.length]));
    return { colors: [vivid, light, deep, pale, vivid, mixRgb(light, pale, 0.5), mixRgb(vivid, deep, 0.5)], ahead: pale, behind: deep };
  }
  const pal = SWEEP.palette;
  const at = (t: number) => [0, 1, 2].map((i) => clamp(pal.a[i] + pal.b[i] * Math.cos(2 * Math.PI * (pal.c[i] * t + pal.d[i]))) * 255);
  return { colors: [0, 1, 2, 3, 4, 5, 6].map((i) => at(i / 7)), ahead: mixRgb(at(0.2), [255, 255, 255], 0.45), behind: mixRgb(at(0.7), [0, 0, 0], 0.3) };
}

export function sweepFrom(control: Element, from: SweepOrigin = SWEEP.from) {
  const box = control.getBoundingClientRect();
  const mid = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  const at =
    from === 'top' ? { x: mid.x, y: 0 }
    : from === 'bottom' ? { x: mid.x, y: innerHeight }
    : from === 'left' ? { x: 0, y: mid.y }
    : from === 'right' ? { x: innerWidth, y: mid.y }
    : mid;
  return { at, keep: control, under: control, span: Math.min(innerWidth, innerHeight), from };
}

let pulled: { lean: NonNullable<ReturnType<typeof leanPage>>; gather: number; haze: number } | null = null;
let sweepActive = false;

export function pullPage(slider: Element, from: SweepOrigin = SWEEP.from) {
  let down = false, watching = false, mine: typeof pulled = null, rafId = 0;
  const drop = () => {
    if (mine && pulled === mine) { pulled = null; mine.lean.end(); }
    mine = null;
  };
  const step = () => {
    if (mine && pulled !== mine) { mine = null; watching = false; return; }
    const along = clamp(Number(slider.getAttribute('aria-valuenow')) / 100 || 0);
    if (!mine && along > 0) {
      const { at, keep, span } = sweepFrom(slider, from);
      const lean = leanPage(at, { span, keep, skip: (el) => el === keep });
      if (lean) mine = pulled = { lean, gather: 0, haze: 0 };
      else down = false;
    }
    if (mine && ((along <= 0 && !down) || !mine.lean.canvas.isConnected)) { drop(); down = false; watching = false; return; }
    if (mine) {
      const k = Math.pow(along, SWEEP.dragCurve);
      mine.gather = SWEEP.drag * k + along * 0.55;
      mine.haze = SWEEP.dragHaze * k;
      mine.lean.lean(mine.gather, mine.haze);
      rafId = requestAnimationFrame(step);
      return;
    }
    if (down) { rafId = requestAnimationFrame(step); return; }
    watching = false;
  };
  const press = () => { down = true; if (!watching) { watching = true; rafId = requestAnimationFrame(step); } };
  const lift = () => { down = false; };
  slider.addEventListener('pointerdown', press);
  window.addEventListener('pointerup', lift);
  return () => {
    slider.removeEventListener('pointerdown', press);
    window.removeEventListener('pointerup', lift);
    if (rafId) cancelAnimationFrame(rafId);
    drop();
  };
}

export function sweepPage({ at, keep, under, span, from = 'top', colors = null, work, change }: SweepOptions): boolean {
  if (sweepActive || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  sweepActive = true;

  const W = innerWidth, H = innerHeight;
  const point = at || { x: W / 2, y: from === 'bottom' ? H : 0 };
  const canvas = document.createElement('canvas');
  const renderer = createWaveRenderer(canvas);
  if (!renderer) { sweepActive = false; return false; }

  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-glass-skip', '');
  canvas.setAttribute('data-sweep-band', '');
  canvas.style.cssText = 'position:fixed;left:0;top:0;z-index:9995;pointer-events:none;margin:0';

  const taken = pulled; pulled = null;
  const held = taken && taken.lean.canvas.isConnected ? taken : null;
  let lean = held ? held.lean : leanPage(point, { span: span || Math.min(W, H), keep, skip: keep ? (el) => el === keep : undefined });
  const leanFrom = held ? held.gather : 0;
  const hazeFrom = held ? held.haze : 0;

  const ring = from === 'center';
  const type = ring ? 'center' : (from === 'left' || from === 'right') ? 'horizontal' : 'vertical';
  const flipX = from === 'right', flipY = from === 'top';
  const k = clamp(Math.sqrt((W * H) / (393 * 852)), 0.6, 2.2);
  const vw = W / k, vh = H / k;
  const style = defaultStyle(type);
  style.hairlineWidth /= Math.sqrt(k);
  style.particleSize /= Math.sqrt(k);
  const pal = resolvePalette(colors);
  const total = waveDuration(style);
  const particles = makeParticles(style);
  const dots = { data: new Float32Array(particles.length * 3), count: 0 };
  const front: WaveFront = { ox:0, oy:0, tilt:0, spine:0, radius:0, moved:0, squash:1, time:0, energy:0, swell:0, width:0, height:0, glow:0, clearRadius:0, hairClearRadius:0, rim:0, flying:0, launched:false, hasCleared:false, ring:false, sideways:false, hold:0 };
  const spot = { x: 0, y: 0, a: 0 };

  const px = flipX ? W - point.x : point.x;
  const py = flipY ? H - point.y : point.y;
  const over = ring && under ? under.getBoundingClientRect() : null;
  const css = ring
    ? (over && over.width > 0 ? { x: over.left, y: over.top, w: over.width, h: over.height } : { x: px - 29 * k, y: py - 29 * k, w: 58 * k, h: 58 * k })
    : type === 'horizontal'
      ? { x: -20 * k, y: py - Math.min(H * 0.5, 240 * k) / 2, w: 40 * k, h: Math.min(H * 0.5, 240 * k) }
      : { x: px - Math.min(W - 48 * k, 345 * k) / 2, y: H - 20 * k, w: Math.min(W - 48 * k, 345 * k), h: 40 * k };
  const src = { x: css.x / k, y: css.y / k, w: css.w / k, h: css.h / k };

  const bs = Math.min(2, devicePixelRatio || 1);
  const PW = Math.max(1, Math.round(W * bs)), PH = Math.max(1, Math.round(H * bs));
  const picOld = document.createElement('canvas'), picNew = document.createElement('canvas');
  const oldOverlay = document.createElement('canvas');
  oldOverlay.setAttribute('aria-hidden', 'true');
  oldOverlay.setAttribute('data-glass-skip', '');
  oldOverlay.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9989;pointer-events:none';

  const take = (pic: HTMLCanvasElement, slot: 'content' | 'revealed', copyOverlay: boolean) => {
    pic.width = PW; pic.height = PH;
    const ctx = pic.getContext('2d')!;
    ctx.setTransform(flipX ? -bs : bs, 0, 0, flipY ? -bs : bs, flipX ? PW : 0, flipY ? PH : 0);
    ctx.fillStyle = surfaceColorOf(document.body);
    ctx.fillRect(0, 0, W, H);
    drawDom(ctx, document.body, { origin: { left: 0, top: 0 }, region: { left: 0, top: 0, right: W, bottom: H }, skip: (el) => el.hasAttribute('data-glass-skip') || el === keep });
    renderer.setScreen(pic, vw, vh, style.blur, slot);
    if (copyOverlay) {
      oldOverlay.width = PW; oldOverlay.height = PH;
      const octx = oldOverlay.getContext('2d')!;
      octx.setTransform(bs, 0, 0, bs, 0, 0);
      octx.fillStyle = surfaceColorOf(document.body);
      octx.fillRect(0, 0, W, H);
      drawDom(octx, document.body, { origin: { left: 0, top: 0 }, region: { left: 0, top: 0, right: W, bottom: H }, skip: (el) => el.hasAttribute('data-glass-skip') || el === keep });
    }
  };

  canvas.width = PW; canvas.height = PH;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  canvas.style.transform = flipX || flipY ? `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` : '';

  const aheadClip = (dx = 0, dy = 0) => {
    const l = front.radius - COVER_ZONE;
    if (l <= 0) return 'none';
    const pts: string[] = [];
    const add = (x: number, y: number) => pts.push(`${(x - dx).toFixed(1)}px ${(y - dy).toFixed(1)}px`);
    for (const [x, y] of [[-0.02,-0.02],[1.02,-0.02],[1.02,1.02],[-0.02,1.02],[-0.02,-0.02]]) add(x * W, y * H);
    const cs = Math.cos(front.tilt), sn = Math.sin(front.tilt);
    for (let i = 0; i <= 56; i++) {
      const turn = (i / 56) * Math.PI * 2, cx = Math.cos(turn), sy = Math.sin(turn);
      const qx = Math.sign(cx) * front.spine + (l / front.squash) * cx, qy = l * sy;
      let x = (front.ox + cs * qx - sn * qy) * k, y = (front.oy + sn * qx + cs * qy) * k;
      if (flipX) x = W - x; if (flipY) y = H - y;
      add(x, y);
    }
    return `polygon(evenodd,${pts.join(',')})`;
  };

  let phase: 'waiting' | 'snap' | 'run' = 'waiting', readyAt = 0, snapFrom = 0, runAt = 0, breakFrom = 1, rafId = 0;
  let now = { gather: leanFrom, haze: hazeFrom };
  const began = performance.now();

  const finish = () => {
    sweepActive = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (lean) { lean.end(); lean = null; }
    oldOverlay.remove();
    canvas.remove();
  };

  Promise.all([work, wait(SWEEP.gather)]).then(() => {
    readyAt = performance.now();
    snapFrom = now.gather;
    phase = 'snap';
  }, finish);

  const tick = () => {
    const time = performance.now();
    let { gather, haze } = now;
    if (phase === 'waiting' || phase === 'snap') {
      const pull = clamp((time - began) / SWEEP.gather);
      gather = leanFrom + Math.max(0, SWEEP.hold - leanFrom) * ease(pull) * pull;
      if (phase === 'snap') {
        const top = Math.max(SWEEP.strike, snapFrom);
        const len = top > 0 ? SWEEP.snap * (1 - snapFrom / top) : 0;
        const blow = len > 0 ? clamp((time - readyAt) / len) : 1;
        gather = snapFrom + (top - snapFrom) * land(blow);
        haze = hazeFrom + (1 - hazeFrom) * ease(blow);
        if (blow >= 1) {
          now = { gather, haze };
          if (lean) { lean.lean(gather, haze); lean.still(); }
          take(picOld, 'content', true);
          change();
          take(picNew, 'revealed', false);
          document.body.appendChild(oldOverlay);
          document.body.appendChild(canvas);
          runAt = performance.now();
          breakFrom = gather;
          phase = 'run';
          rafId = requestAnimationFrame(tick);
          return;
        }
      }
    } else if (phase === 'run') {
      const since = time - runAt;
      const p = clamp(since / (total * 1000));
      const go = Math.pow(Math.max(0, 1 - since / SWEEP.letGo), 2);
      gather = breakFrom * go;
      haze = Math.min(1, breakFrom) * go;
      const rAlong = clamp(since / SWEEP.rippleRun);
      if (lean) lean.ripple(rAlong, SWEEP.ripple * Math.pow(1 - rAlong, 1.2) * ease(clamp(since / 140)));
      if (p >= 1) { finish(); return; }
      waveFront(p, src, vw, vh, style, front);
      if (front.hasCleared) {
        oldOverlay.remove();
        if (lean) { lean.end(); lean = null; }
      } else {
        oldOverlay.style.clipPath = aheadClip();
        if (lean && lean.canvas) {
          const lb = lean.canvas.getBoundingClientRect();
          lean.canvas.style.clipPath = aheadClip(lb.left, lb.top);
        }
      }
      let count = 0;
      for (const pt of particles) {
        particleAt(pt, front, src, style, spot);
        if (spot.a <= 0.002) continue;
        dots.data[count * 3] = spot.x;
        dots.data[count * 3 + 1] = spot.y;
        dots.data[count * 3 + 2] = Math.floor(pt.size * 10) + Math.min(spot.a, 0.999);
        count++;
      }
      dots.count = count;
      renderer.render(front, style, rimLumps(p * total, vw, vh, style.rimPulse), dots, pal.colors, pal.ahead, pal.behind);
    }
    now = { gather, haze };
    if (lean) lean.lean(gather, haze);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
  return true;
}
