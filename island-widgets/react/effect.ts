export const IC: Record<string, string> = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3.2"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  prev: '<path d="M6 5v14M19 5L9 12l10 7z"/>',
  next: '<path d="M18 5v14M5 5l10 7-10 7z"/>',
  ph: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" fill="currentColor"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
  reply: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 016 6v2"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c-3-6 3-8 3-4M14 12c6-3 8 3 4 3M12 14c3 6-3 8-3 4M10 12c-6 3-8-3-4-3"/>',
  ring: '<circle cx="12" cy="12" r="7"/>',
  car: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16"/><circle cx="8" cy="16" r="1.5"/><circle cx="16" cy="16" r="1.5"/>',
  pods: '<path d="M8 4a3 3 0 013 3v6a2 2 0 01-4 0V9M16 4a3 3 0 00-3 3v6a2 2 0 004 0V9"/>',
  tri: '<path d="M12 4l9 16H3z" fill="currentColor"/>',
  plug: '<path d="M9 3v4M15 3v4M7 7h10v4a5 5 0 01-10 0zM12 16v5"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 00-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  wind: '<path d="M3 9h11a3 3 0 10-3-3M3 15h15a3 3 0 11-3 3M3 12h7"/>',
  chk: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  rep: '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 01-4 4H4"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
};

export const S = (p: string, z = 18, f = 'none') =>
  '<svg viewBox="0 0 24 24" width="' + z + '" height="' + z + '" fill="' + f + '" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';

export const I$ = (k: string, z = 18, f = 'none') => S(IC[k] || '', z, f);

export const ez = {
  out: (t: number) => 1 - Math.pow(1 - t, 4),
  elastic: (t: number) =>
    t === 0 || t === 1
      ? t
      : Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * 2.094) + 1,
};

export function tw(a: number, b: number, ms: number, fn: (v: number) => void, e = ez.out) {
  const s = performance.now();
  (function f(n: number) {
    const p = Math.min(1, (n - s) / ms);
    fn(a + (b - a) * e(p));
    if (p < 1) requestAnimationFrame(f);
  })(s);
}

export function pop(el: Element | null) {
  if (!el) return;
  el.classList.remove('pop');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('pop');
}

type CounterEl = HTMLElement & { _v?: number; _k?: number };

export function cnt(el: Element | null, to: number, fm: (v: number) => string | number = Math.round, ms = 1000) {
  const cel = el as CounterEl | null;
  if (!cel) return;
  const a = cel._v || 0;
  const id = (cel._k = (cel._k || 0) + 1);
  if (a !== to) pop(cel);
  tw(a, to, ms, (v) => {
    if (cel._k === id) {
      cel._v = v;
      cel.textContent = String(fm(v));
    }
  });
}

export function swap(el: Element | null, html: string) {
  if (!el) return;
  el.innerHTML = '<span class="lab">' + html + '</span>';
}

export const mmss = (s: number) =>
  Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export const face = (z: number) =>
  '<svg class="fc" width="' + z + '" height="' + z + '" viewBox="0 0 32 32">' +
  '<circle cx="16" cy="16" r="15" style="fill:var(--mc);transition:fill .9s"/>' +
  '<g class="ey"><ellipse cx="11" cy="13" rx="2" ry="2.5"/><ellipse cx="21" cy="13" rx="2" ry="2.5"/></g>' +
  '<path class="mo" d="M9 19 Q16 25 23 19" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"/></svg>';

export const ring = (z: number, t: string) =>
  '<div class="rg" style="width:' + z + 'px;height:' + z + 'px">' +
  '<svg viewBox="0 0 36 36" width="' + z + '" height="' + z + '">' +
  '<circle cx="18" cy="18" r="16" fill="none" stroke="#333" stroke-width="2.4"/>' +
  '<circle class="arc" cx="18" cy="18" r="16" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="100.5" stroke-dashoffset="100.5" transform="rotate(-90 18 18)"/>' +
  '</svg><span class="' + t + '">0</span></div>';

class Sp {
  x: number;
  t: number;
  v = 0;
  k: number;
  d: number;
  constructor(x: number, k: number, d: number) {
    this.x = this.t = x;
    this.k = k;
    this.d = d;
  }
  step(h: number) {
    this.v += ((this.t - this.x) * this.k - this.v * this.d) * h;
    this.x += this.v * h;
  }
}

export interface IslandHelpers {
  ev: (fn: () => void, ms: number) => void;
  go: (i: number, manual?: boolean) => void;
  dismiss: () => void;
}

export interface IslandView<T = any> {
  c?: number;
  fx?: number;
  s: [number, number, number];
  h: (d: T) => string;
  i?: (e: HTMLElement, d: T, helpers: IslandHelpers) => void;
}

export interface DynamicIslandOptions<T = any> {
  stageEl: HTMLElement | null;
  gooEl: HTMLElement;
  bgEl: HTMLElement;
  islEl: HTMLElement;
  views: IslandView<T>[];
  data: T;
  auto?: boolean;
  scoped?: boolean;
}

export function attachDynamicIsland<T>({
  stageEl,
  gooEl,
  bgEl,
  islEl,
  views,
  data,
  auto = false,
  scoped = false,
}: DynamicIslandOptions<T>) {
  const W = new Sp(26, 300, 16);
  const H = new Sp(26, 250, 14);
  const R = new Sp(13, 300, 19);
  const bl = [0, 1, 2].map(() => new Sp(-11, 170, 11));
  const blobs = bl.map(() => gooEl.appendChild(document.createElement('i')));

  let clean: Array<() => void> = [];
  let vi = 0;
  let openState = false;
  let tok = 0;
  let rafId = 0;
  let destroyed = false;

  const ev = (fn: () => void, ms: number) => {
    const id = setInterval(fn, ms);
    clean.push(() => clearInterval(id));
  };

  let last = performance.now();
  function loop(t: number) {
    if (destroyed) return;
    const dt = Math.min(0.032, (t - last) / 1000);
    last = t;
    for (let i = 0; i < 3; i++) {
      [W, H, R, ...bl].forEach((s) => s.step(dt / 3));
    }
    const w = Math.max(0, W.x);
    const h = Math.max(0, H.x);
    const r = Math.min(Math.max(R.x, 0), h / 2, w / 2);
    const f = 'width:' + w + 'px;height:' + h + 'px;border-radius:' + r + 'px';
    const cx = (scoped && stageEl ? stageEl.clientWidth : window.innerWidth) / 2;
    islEl.style.cssText = f;
    bgEl.style.cssText = f;
    blobs[0].style.cssText = 'left:' + (cx - w / 2 - 10 - bl[0].x) + 'px;top:' + (12 + h / 2 - 10) + 'px';
    blobs[1].style.cssText = 'left:' + (cx + w / 2 - 10 + bl[1].x) + 'px;top:' + (12 + h / 2 - 10) + 'px';
    blobs[2].style.cssText = 'left:' + (cx - 10) + 'px;top:' + (12 + h - 10 + bl[2].x) + 'px';
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);

  function clearClean() {
    clean.forEach((f) => f());
    clean = [];
  }

  function dismiss() {
    tok++;
    clearClean();
    islEl.querySelectorAll('.v').forEach((v) => v.classList.add('out'));
    W.t = H.t = 26;
    R.t = 13;
    bl.forEach((b) => (b.v -= 260));
    openState = false;
    setTimeout(() => {
      if (!openState && !destroyed) {
        gooEl.classList.add('off');
        islEl.innerHTML = '';
      }
    }, 380);
  }

  function go(i: number, manual = false) {
    if (destroyed) return;
    const v = views[i];
    if (!v) return;
    clearClean();
    openState = true;
    vi = i;
    gooEl.classList.remove('off');

    const old = islEl.querySelector('.v:not(.out)');
    if (old) {
      old.classList.add('out');
      setTimeout(() => old.remove(), 240);
    }

    const maxW = (scoped && stageEl ? stageEl.clientWidth : window.innerWidth) - 16;
    const w = Math.min(v.s[0], maxW);
    const r = v.s[2];
    const e = document.createElement('div');
    e.className = 'v in';
    e.style.cssText = 'width:' + w + 'px;visibility:hidden';
    e.innerHTML = v.h(data);
    islEl.append(e);

    const h = v.fx ? v.s[1] : Math.max(e.offsetHeight + (v.c ? 0 : 4), v.c ? v.s[1] : 0);
    e.style.height = h + 'px';
    e.style.visibility = '';

    W.t = w;
    H.t = h;
    R.t = r;
    bl[0].v += 520;
    bl[1].v += 520;
    bl[2].v += h > H.x ? 620 : 320;

    if (v.i) {
      v.i(e, data, { ev, go, dismiss });
    }

    if (!manual && i === 0 && auto && views.length > 1) {
      const t = ++tok;
      setTimeout(() => {
        if (t === tok && openState && vi === 0 && !destroyed) go(1, true);
      }, 950);
    }
  }

  function open(i = 0) {
    W.x = H.x = 26;
    R.x = 13;
    W.v = H.v = 0;
    islEl.innerHTML = '';
    tok++;
    go(i, false);
  }

  const onPointerDown = (e: PointerEvent) => {
    const b = (e.target as HTMLElement)?.closest('.b');
    if (b) {
      const rect = b.getBoundingClientRect();
      const z = Math.max(rect.width, rect.height) * 2;
      const s = document.createElement('s');
      s.style.cssText =
        'width:' + z + 'px;height:' + z + 'px;left:' + (e.clientX - rect.left - z / 2) + 'px;top:' + (e.clientY - rect.top - z / 2) + 'px';
      b.append(s);
      setTimeout(() => s.remove(), 700);
    }
    if (openState) {
      W.v -= 170;
      H.v -= 110;
    }
  };

  const onClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement)?.closest('.b, .sk2')) return;
    if (!openState) {
      open(0);
      return;
    }
    go((vi + 1) % views.length, true);
  };

  islEl.addEventListener('pointerdown', onPointerDown);
  islEl.addEventListener('click', onClick);

  open(0);

  return {
    go,
    open,
    dismiss,
    destroy() {
      destroyed = true;
      tok++;
      clearClean();
      cancelAnimationFrame(rafId);
      islEl.removeEventListener('pointerdown', onPointerDown);
      islEl.removeEventListener('click', onClick);
      blobs.forEach((b) => b.remove());
    },
  };
}
