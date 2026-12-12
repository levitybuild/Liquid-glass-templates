// Standalone WebGL Liquid Metal Optical Engine & Controller
export const padding = { outline: 1, ring: 20, badge: 19, text: 0 };
const maxDensity = { outline: 3.25, ring: 4.5, badge: 4.25, text: 6 };
const phaseOffset = { outline: 0.21, ring: 0.23, badge: 0.25, text: 0.012 };

export const vertex = `
attribute vec2 position;
varying vec2 uv;

void main() {
  uv = position * vec2(0.5, -0.5) + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

export const fragment = (finish) => `
#define ${finish.toUpperCase()}
precision highp float;
varying vec2 uv;
uniform vec2 uSize;
uniform vec2 uCanvas;
uniform float uPixel;
uniform vec2 uCursor;
uniform float uReach;
uniform float uTime;
uniform float uPhase;
uniform vec3 uSpot;
uniform float uHover;
uniform float uPress;
uniform float uPresence;
#ifdef TEXT
uniform sampler2D uGlyphs;
#endif

float bell(float x) { return exp(-x * x); }
vec3 bell(vec3 x) { return exp(-x * x); }

// Horizontal softboxes reflected in the metal
vec3 studio(float latitude, float dispersion) {
  float h = fract(latitude * (1.0 + uPress * 0.08) + uPhase + 0.18) - 0.18;
  float width = 1.0 - 0.56 * uPress;
  vec3 phase = h / width + vec3(-1.0, 0.0, 1.0) * dispersion;
  #if defined(RING) || defined(OUTLINE)
    vec3 dim = vec3(0.20, 0.201, 0.26);
    vec3 light = vec3(0.865, 0.87, 0.913);
    float rolloff = 0.72;
    phase *= 1.5;
  #elif defined(BADGE)
    vec3 dim = vec3(0.55, 0.545, 0.615);
    vec3 light = vec3(0.992, 0.993, 1.0);
    float rolloff = 0.78;
  #else
    vec3 dim = vec3(0.441, 0.433, 0.502);
    vec3 light = vec3(0.925, 0.918, 0.95);
    float rolloff = 0.76;
  #endif
  vec3 shade = smoothstep(vec3(0.004), vec3(0.114), phase);
  shade *= 1.0 - smoothstep(0.064, rolloff, h);
  vec3 color = mix(light, dim, shade);
  color += vec3(-0.018, 0.015, 0.016) * bell((h - 0.38) * 5.0);
  color -= 0.28 * bell((phase + 0.058) * 26.0);
  color += vec3(0.045, 0.062, 0.09) * bell((phase - 0.011) * 26.0);
  return color;
}

void main() {
  vec2 p = (uv - 0.5) * uCanvas;
  vec2 halfSize = uSize * 0.5;
  vec3 color;
  float coverage;
  vec4 halo = vec4(0.0);
  #ifdef TEXT
    coverage = texture2D(uGlyphs, uv).r;
    if (coverage < 0.002) {
      gl_FragColor = vec4(0.0);
      return;
    }
  #endif

  vec2 delta = uCursor - p;
  float distance = length(delta);
  float falloff = uPresence * (1.0 - smoothstep(0.0, uReach, distance));
  float near = falloff * bell(distance / (13.0 - uPress * 5.0));
  float ripple = sin(distance * 0.55 - uTime * 4.8);
  vec2 bend = delta * inversesqrt(dot(delta, delta) + 42.0)
            * falloff * (0.21 + 0.025 * ripple);
  float aa = uPixel * 0.63;
  vec2 axis = vec2(-0.37, 1.0);

  #ifdef TEXT
    vec2 d = vec2(0.56) / uCanvas;
    vec2 edge = vec2(
      texture2D(uGlyphs, uv - vec2(d.x, 0.0)).g - texture2D(uGlyphs, uv + vec2(d.x, 0.0)).g,
      texture2D(uGlyphs, uv - vec2(0.0, d.y)).g - texture2D(uGlyphs, uv + vec2(0.0, d.y)).g
    );
    vec3 normal = normalize(vec3(p * 0.0117 + edge * 0.02 - bend * 0.57, 1.0));
    vec2 ray = reflect(vec3(0.0, 0.0, -1.0), normal).xy;
    float band = dot(ray, axis) - 0.00012 * p.x * p.x;
    color = studio(band, 0.015 + 0.011 * near);
    color = mix(color, vec3(1.0), min(1.0, length(edge)) * (0.48 + 0.21 * edge.y));
    color += vec3(0.056, 0.065, 0.085) * near;
  #else
    float radius = min(halfSize.x, halfSize.y);
    vec2 q = p - clamp(p, radius - halfSize, halfSize - radius);
    float sdf = length(q) - radius;
    vec2 grad = q / max(0.001, length(q));

    #ifdef RING
      sdf -= falloff * bell(distance / 18.0) * (2.05 + 0.15 * ripple);
    #endif
    coverage = 1.0 - smoothstep(-aa, aa, sdf);

    #if defined(RING) || defined(BADGE)
      vec2 spotDelta = p - uSpot.xy * halfSize;
      float spotWidth = 0.31 * radius + 6.2 - uPress * 3.5;
      float spot = exp(-dot(spotDelta, spotDelta) / (spotWidth * spotWidth)) * uSpot.z;
      float a = spot * (0.27 + 0.09 * uHover) * (1.0 - smoothstep(11.0, 19.0, sdf));
      halo = vec4(vec3(0.51, 0.603, 1.0) * a, a);
    #endif
    if (coverage < 0.002) {
      gl_FragColor = halo;
      return;
    }

    #ifdef RING
      float depth = -sdf / 2.45;
      float lip = smoothstep(-aa, aa, sdf + 2.45);
      vec3 inset = mix(vec3(0.094), vec3(0.031, 0.031, 0.04), smoothstep(-4.4, -3.52, sdf));
      if (lip < 0.001) {
        gl_FragColor = vec4(inset, 1.0);
        return;
      }
      vec3 normal = normalize(vec3(grad * (0.94 - 0.16 * depth) - bend * 0.8, 1.0));
      vec2 ray = reflect(vec3(0.0, 0.0, -1.0), normal).xy;
      float band = dot(ray - 0.47 * bend, axis) * 0.87;
      float split = 0.02 + 0.016 * sin(dot(ray, vec2(2.3, 1.6)) + uPhase * 3.0);
      color = studio(band, split);
      color *= 0.91 + 0.08 * abs(ray.y) - 0.16 * smoothstep(0.53, 1.05, depth);
      color += 0.067 * bell((depth - 0.24) * 5.0);
      color = mix(color, vec3(0.71, 0.79, 1.0), spot * 0.72);
      color += vec3(0.14, 0.18, 0.235) * near;
      color = mix(inset, color, lip);
    #elif defined(OUTLINE)
      float side = smoothstep(0.48, 1.0, p.x / halfSize.x);
      vec3 metal = vec3(0.0);
      if (sdf > -1.5 || side > 0.0) {
        vec3 normal = normalize(vec3(grad * 0.47 + p * 0.009 - bend, 1.0));
        vec2 ray = reflect(vec3(0.0, 0.0, -1.0), normal).xy;
        metal = studio(dot(ray - 0.32 * bend, axis) * 0.82, 0.032);
      }
      float shine = 0.25 * side + near * 0.51 + falloff * 0.08 + uHover * 0.08;
      vec3 face = vec3(0.129) + side * (vec3(0.024, 0.026, 0.035) + 0.053 * metal);
      face += vec3(0.081, 0.095, 0.13) * near;
      vec3 rim = vec3(0.163 - 0.02 * grad.y) + metal * shine;
      color = mix(face, rim, smoothstep(-aa, aa, sdf + 1.02));
    #else
      vec3 normal = normalize(vec3(p * vec2(0.015, 0.0125) - bend * 0.27, 1.0));
      vec2 ray = reflect(vec3(0.0, 0.0, -1.0), normal).xy;
      float band = dot(ray, axis) * 1.9 - 0.00018 * p.x * p.x;
      color = studio(band, 0.009 + 0.025 * smoothstep(-0.05, 0.27, -ray.y) + 0.008 * near);
      color = mix(color, vec3(0.98, 0.98, 0.996), 0.98 * bell(length(p) * 0.085));
      color += 0.047 * spot + 0.04 * near;
      color = mix(color, vec3(0.995, 0.995, 1.0), 0.8 * smoothstep(-1.22, -0.12, sdf));
    #endif
  #endif
  color *= 1.0 + 0.12 * uHover + 0.038 * uPress;
  vec3 excess = max(color - 0.935, vec3(0.0));
  color = min(color, vec3(0.935)) + 0.065 * excess / (excess + 0.065);
  gl_FragColor = vec4(min(color, vec3(1.0)) * coverage, coverage) + halo * (1.0 - coverage);
}`;

function glyphMask(element, width, height) {
  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const ctx = mask.getContext("2d");
  if (!ctx) return mask;
  const css = getComputedStyle(element);
  const scale = height / Math.max(1, element.offsetHeight);
  ctx.font = `${css.fontWeight} ${parseFloat(css.fontSize) * scale}px ${css.fontFamily}`;
  ctx.letterSpacing = `${(parseFloat(css.letterSpacing) || 0) * scale}px`;
  ctx.textAlign = "center";
  const text = element.textContent || "";
  const marker = element.querySelector(".metal-baseline")?.getBoundingClientRect();
  const bounds = element.getBoundingClientRect();
  const baseline = marker && bounds.height > 0
    ? (height * (marker.y - bounds.y)) / bounds.height
    : height * 0.72;

  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#00ff00";
  ctx.filter = `blur(${0.36 * scale}px)`;
  ctx.fillText(text, width / 2, baseline);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "#ff0000";
  ctx.fillText(text, width / 2, baseline);
  return mask;
}

export function createRenderer(canvas, finish) {
  let gl = null;
  try {
    gl = canvas.getContext("webgl", { antialias: false, depth: false, stencil: false });
  } catch {
    return null;
  }
  if (!gl) return null;

  const program = gl.createProgram();
  if (!program) return null;

  const attach = (type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment(finish));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name) => gl.getUniformLocation(program, name);
  const size = uniform("uSize"), plane = uniform("uCanvas"), pixel = uniform("uPixel");
  const cursor = uniform("uCursor"), reach = uniform("uReach"), presence = uniform("uPresence");
  const time = uniform("uTime"), phase = uniform("uPhase"), spot = uniform("uSpot");
  const hover = uniform("uHover"), press = uniform("uPress");
  const texture = finish === "text" ? gl.createTexture() : null;
  if (texture) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  let ready = false;
  let label = null;
  const surface = canvas.parentElement;
  return {
    measure(refreshMask = false) {
      if (!surface) return null;
      const bounds = surface.getBoundingClientRect();
      const w = surface.offsetWidth, h = surface.offsetHeight;
      if (!w || !h) return null;
      const zoom = bounds.height / h;
      const scale = zoom * Math.min(window.devicePixelRatio || 1, 2) * (texture ? 1.75 : 1);
      const density = Math.min(maxDensity[finish] || 3.5, Math.max(2, scale));
      const pad = padding[finish] || 0;
      const cw = w + 2 * pad, ch = h + 2 * pad;
      const width = Math.round(cw * density), height = Math.round(ch * density);
      const resized = width !== canvas.width || height !== canvas.height;
      if (resized) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      if (texture && (!ready || resized || refreshMask || surface.textContent !== label)) {
        label = surface.textContent;
        const mask = glyphMask(surface, width, height);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      }
      gl.uniform2f(size, w, h);
      gl.uniform2f(plane, cw, ch);
      gl.uniform1f(pixel, 1 / density);
      gl.uniform1f(reach, 120 / Math.min(zoom, 3));
      return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2, zoom };
    },
    draw(frame) {
      gl.uniform2f(cursor, frame.x, frame.y);
      gl.uniform1f(time, frame.time);
      gl.uniform1f(phase, frame.phase);
      gl.uniform3f(spot, frame.spotX, frame.spotY, frame.strength);
      gl.uniform1f(presence, frame.presence);
      gl.uniform1f(hover, frame.hover);
      gl.uniform1f(press, frame.press);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!ready) {
        canvas.dataset.ready = "";
        ready = true;
      }
    },
    destroy() {
      delete canvas.dataset.ready;
      if (texture) gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

// Cinematic sequence spline coordinates & lighting
export const magnification = 6.84;
const cuts = [0, 328, 578, 871];
const paths = [
  [1008,616, 1008,580, 960,512, 860,456, 788,436, 648,436, 544,460, 536,512, 548,624,
   568,696, 612,776, 640,812, 748,856, 872,872, 996,828, 1036,780, 1036,688, 1036,680,
   1036,636, 1008,516, 944,448, 804,424, 652,416, 608,456, 560,600, 560,652, 600,708, 640,772, 653,795],
  [760,484, 752,588, 800,696, 964,816, 1112,884, 1156,896, 1160,868, 1184,652, 1188,564,
   1116,472, 984,404, 844,356, 756,356, 752,468, 736,592, 764,708, 860,760, 980,796,
   1092,860, 1248,960, 1248,952, 1372,1040],
  [1268,724, 1252,620, 1232,580, 1200,520, 1172,472, 1092,420, 968,384, 908,384, 812,420,
   784,460, 752,536, 748,600, 792,700, 868,772, 964,852, 1028,900, 1104,840, 1176,712,
   1224,608, 1228,548, 1196,488, 1112,436, 1028,420, 920,420, 824,440, 780,470],
  [784,728, 820,792, 864,824, 984,868, 1116,872, 1220,812, 1236,748, 1236,680, 1236,680,
   1228,596, 1196,492, 1112,440, 932,420, 832,424, 788,500, 756,624, 768,664, 812,732,
   848,784, 880,820, 984,856, 1112,864, 1176,836, 1196,780, 1224,644, 1216,548, 1184,472],
];

function coordinate(path, frame, axis) {
  const index = Math.floor(frame / 12);
  const t = frame / 12 - index;
  const at = (i) => path[Math.max(0, Math.min(path.length - 2, i * 2)) + axis];
  const a = at(index - 1), b = at(index), c = at(index + 1), d = at(index + 2);
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

const rimLights = [[-1, 1.31, 2.77], [1.31, 3.1, -1.16], [3.1, 5.0, 2.22], [5.0, 7.5, 1.25]];
const badgeLights = [[5.23, 6.63, -2.8], [6.63, 8.55, -1.85], [8.55, 10, -2.9]];
const phases = [0.21, 0.426, 0.26, 0.21];

export function attachLiquidMetal(stageEl) {
  if (!stageEl) return () => {};

  const cameraEl = stageEl.querySelector("#metal-camera");
  const virtualCursorEl = stageEl.querySelector("#metal-virtual-cursor");
  const demoBtn = stageEl.querySelector("#metal-demo-button");
  const playShape = demoBtn?.querySelector(".metal-play-shape");
  const stopShape = demoBtn?.querySelector(".metal-stop-shape");
  const demoLabel = demoBtn?.querySelector(".metal-demo-label");
  const rows = Array.from(stageEl.querySelectorAll(".metal-row"));
  const buttons = Array.from(stageEl.querySelectorAll(".metal-button"));

  let isPlaying = false;
  let currentShot = -1;
  let demoAnimId = 0;
  let demoStartTime = 0;
  let externalLight = null;

  // Shared pointer state for standalone interaction
  let globalPointer = null;
  let touchEndTime = Infinity;

  const onPointerMove = (e) => {
    globalPointer = { x: e.clientX, y: e.clientY };
    touchEndTime = Infinity;
  };
  const onPointerDown = (e) => {
    globalPointer = { x: e.clientX, y: e.clientY };
    touchEndTime = Infinity;
  };
  const onTouchEnd = (e) => {
    if (e.pointerType === "touch") touchEndTime = performance.now() + 70;
  };
  const clearPointer = () => { globalPointer = null; };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onTouchEnd);
  window.addEventListener("pointercancel", clearPointer);
  window.addEventListener("blur", clearPointer);

  // Surface Controllers
  const surfaces = [];

  buttons.forEach((btn) => {
    const finish = btn.dataset.metalFinish || "outline";
    const surfaceEl = btn.querySelector(".metal-surface");
    const canvas = surfaceEl?.querySelector("canvas");
    const sheenEl = surfaceEl?.querySelector(".metal-sheen");
    if (!surfaceEl || !canvas) return;

    let renderer = createRenderer(canvas, finish);
    let bounds = null;
    let raf = 0, last = 0;
    let x = 0, y = 0, presence = 0;
    const rest = finish === "badge" ? -2.32 : -1.13;
    let angle = rest;

    // Springs for hover and press
    let hoverVal = 0, hoverTarget = 0, hoverVel = 0;
    let pressVal = 0, pressTarget = 0, pressVel = 0;

    function stepPhysics(dt) {
      // Hover spring (stiffness 760, damping 42, mass 0.58)
      const k = 760, c = 42, m = 0.58;
      const fHover = -k * (hoverVal - hoverTarget) - c * hoverVel;
      const aHover = fHover / m;
      hoverVel += aHover * dt;
      hoverVal += hoverVel * dt;
      if (Math.abs(hoverVal - hoverTarget) < 0.001 && Math.abs(hoverVel) < 0.001) {
        hoverVal = hoverTarget;
        hoverVel = 0;
      }

      // Press envelope
      const fPress = -850 * (pressVal - pressTarget) - 48 * pressVel;
      const aPress = fPress / 0.5;
      pressVel += aPress * dt;
      pressVal += pressVel * dt;
      if (Math.abs(pressVal - pressTarget) < 0.001 && Math.abs(pressVel) < 0.001) {
        pressVal = pressTarget;
        pressVel = 0;
      }
    }

    function draw(now) {
      raf = 0;
      if (!renderer || !bounds) return;
      const dtMs = Math.max(0, Math.min(64, now - last));
      const dtSec = Math.max(0.001, dtMs * 0.001);
      last = now;

      stepPhysics(dtSec);

      // Button scale and sheen transform
      const scale = 1 + hoverVal * 0.02;
      btn.style.transform = `scale(${scale})`;
      if (sheenEl) {
        sheenEl.style.opacity = String(hoverVal * 0.16 + pressVal * 0.34);
        if (finish !== "text") {
          sheenEl.style.transform = `scaleY(${1 - pressVal * 0.6})`;
        }
      }

      const t = now * 0.001;
      const light = externalLight;
      if (now > touchEndTime) globalPointer = null;
      const target = light || globalPointer;

      const follow = light ? 1 : 1 - Math.exp(-dtMs / 43);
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
      angle += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dtMs / 68));
      const drift = 0.081 * Math.sin(t * 0.92) - 0.12 * influence * (y - 0.35 * x) / (distance + 5);

      renderer.draw({
        x, y, presence,
        time: light?.time ?? t,
        phase: light?.phase ?? (phaseOffset[finish] + drift),
        spotX: light?.spotX ?? Math.cos(angle),
        spotY: light?.spotY ?? Math.sin(angle),
        strength: light?.strength ?? (0.79 + influence * 0.3),
        hover: hoverVal + pressVal,
        press: pressVal,
      });

      schedule();
    }

    function schedule() {
      if (bounds && !raf) raf = requestAnimationFrame(draw);
    }

    function resize(refreshMask = false) {
      bounds = renderer?.measure(refreshMask) ?? null;
      schedule();
    }

    btn.addEventListener("mouseenter", () => { hoverTarget = 1; schedule(); });
    btn.addEventListener("mouseleave", () => { hoverTarget = 0; pressTarget = 0; schedule(); });
    btn.addEventListener("pointerdown", () => { pressTarget = 1; schedule(); });
    btn.addEventListener("pointerup", () => {
      pressTarget = 0;
      schedule();
    });

    const observer = new ResizeObserver(() => resize());
    observer.observe(surfaceEl);
    resize(true);

    surfaces.push({
      resize,
      destroy() {
        cancelAnimationFrame(raf);
        observer.disconnect();
        renderer?.destroy();
      },
    });
  });

  // ModePicker Combobox Logic
  const pickerContainer = stageEl.querySelector("#metal-mode-picker");
  const pickerBtn = pickerContainer?.querySelector("button[role='combobox']");
  const pickerLabel = pickerContainer?.querySelector(".metal-picker-label");
  const dropdown = pickerContainer?.querySelector("#metal-mode-listbox");
  const options = Array.from(pickerContainer?.querySelectorAll(".metal-mode-option") || []);
  const modes = ["Auto", "Fast", "Deep"];
  let selectedIndex = 0;

  function setDropdownOpen(open) {
    if (!dropdown || !pickerBtn || !pickerContainer) return;
    if (open) {
      dropdown.classList.remove("hidden");
      pickerContainer.classList.add("is-open");
      pickerBtn.setAttribute("aria-expanded", "true");
    } else {
      dropdown.classList.add("hidden");
      pickerContainer.classList.remove("is-open");
      pickerBtn.setAttribute("aria-expanded", "false");
    }
  }

  function selectMode(index) {
    selectedIndex = Math.max(0, Math.min(modes.length - 1, index));
    if (pickerLabel) pickerLabel.textContent = modes[selectedIndex];
    if (pickerBtn) pickerBtn.setAttribute("aria-label", `Mode: ${modes[selectedIndex]}`);
    options.forEach((opt, idx) => {
      const isSel = idx === selectedIndex;
      opt.setAttribute("aria-selected", String(isSel));
      opt.classList.toggle("is-active", isSel);
    });
    setDropdownOpen(false);
  }

  if (pickerBtn) {
    pickerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = !dropdown?.classList.contains("hidden");
      setDropdownOpen(!isOpen);
    });
  }

  options.forEach((opt, idx) => {
    opt.addEventListener("click", (e) => {
      e.stopPropagation();
      selectMode(idx);
    });
  });

  document.addEventListener("pointerdown", (e) => {
    if (pickerContainer && !pickerContainer.contains(e.target)) {
      setDropdownOpen(false);
    }
  });

  // Layout Viewport and Camera Updates
  function updateLayout() {
    const rect = stageEl.getBoundingClientRect();
    const width = Math.max(320, rect.width || window.innerWidth);
    const height = Math.max(380, rect.height || window.innerHeight);
    const fit = Math.min(width / 1700, height / 1280);

    const scale = isPlaying ? fit * magnification : Math.min(width / 224, height / 375, 2.35);
    if (cameraEl) {
      cameraEl.style.transform = `scale(${scale})`;
    }

    // Place rows
    const place = (scene, row, cx, cy) => {
      const show = !isPlaying || currentShot % 3 === scene;
      const top = isPlaying ? (cy - 640) / magnification : row;
      const left = isPlaying ? (cx - 850) / magnification : 0;
      return { show, top, left };
    };

    rows.forEach((rowEl) => {
      const scene = parseInt(rowEl.dataset.scene || "0", 10);
      let p;
      if (scene === 0) {
        const cx = (currentShot === 3 ? 1014 : 813) - 49 * magnification;
        p = place(0, -88, cx, 684);
      } else if (scene === 1) {
        p = place(1, 18, 605, 647);
      } else {
        p = place(2, 97, 769, 615);
      }
      rowEl.style.display = p.show ? "flex" : "none";
      rowEl.style.top = `${p.top}px`;
      rowEl.style.left = `${p.left}px`;
    });

    surfaces.forEach((s) => s.resize());
  }

  // Cinematic Sequence Playback Engine
  function stopDemo() {
    isPlaying = false;
    currentShot = -1;
    externalLight = null;
    cancelAnimationFrame(demoAnimId);
    stageEl.classList.remove("is-playing");
    if (playShape) playShape.classList.remove("hidden");
    if (stopShape) stopShape.classList.add("hidden");
    if (demoLabel) demoLabel.textContent = "Play demo";
    if (virtualCursorEl) virtualCursorEl.classList.add("hidden");
    if (pickerLabel) pickerLabel.textContent = modes[selectedIndex];
    updateLayout();
  }

  function startDemo() {
    isPlaying = true;
    demoStartTime = performance.now();
    stageEl.classList.add("is-playing");
    if (playShape) playShape.classList.add("hidden");
    if (stopShape) stopShape.classList.remove("hidden");
    if (demoLabel) demoLabel.textContent = "Stop demo";
    if (virtualCursorEl) virtualCursorEl.classList.remove("hidden");
    if (pickerLabel) pickerLabel.textContent = "Auto";
    setDropdownOpen(false);

    let activeShot = 0;
    const totalFrames = 1183;
    const durationMs = (totalFrames / 60) * 1000;

    function tick(now) {
      const elapsed = now - demoStartTime;
      if (elapsed >= durationMs) {
        stopDemo();
        return;
      }

      const frame = (elapsed / durationMs) * totalFrames;
      const scene = frame >= cuts[3] ? 3 : frame >= cuts[2] ? 2 : frame >= cuts[1] ? 1 : 0;
      if (scene !== activeShot) {
        activeShot = scene;
        currentShot = scene;
        updateLayout();
      }

      const path = paths[scene];
      const px = coordinate(path, frame - cuts[scene], 0) - 850;
      const py = coordinate(path, frame - cuts[scene], 1) - 640;

      // Update virtual cursor in camera
      if (virtualCursorEl) {
        virtualCursorEl.style.transform = `translate(${px / magnification}px, ${py / magnification}px)`;
      }

      const time = frame / 60 - (scene === 3 ? 12.58 : 0);
      const lights = scene === 1 ? badgeLights : rimLights;
      const [start, end, angle] = lights.find(([, endVal]) => time < endVal) ?? lights[0];

      const rect = stageEl.getBoundingClientRect();
      const vw = rect.width || window.innerWidth;
      const vh = rect.height || window.innerHeight;
      const vf = Math.min(vw / 1700, vh / 1280);

      externalLight = {
        x: vw / 2 + px * vf,
        y: vh / 2 + py * vf,
        time,
        phase: time * 0.3 + phases[scene],
        spotX: Math.cos(angle),
        spotY: Math.sin(angle),
        strength: Math.max(0, Math.min(1, (time - start) * 4, (end - time) * 4)),
      };

      demoAnimId = requestAnimationFrame(tick);
    }

    demoAnimId = requestAnimationFrame(tick);
    updateLayout();
  }

  if (demoBtn) {
    demoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (isPlaying) stopDemo();
      else startDemo();
    });
  }

  stageEl.addEventListener("click", () => {
    if (isPlaying) stopDemo();
  });

  const onKey = (e) => {
    if (e.key === "Escape" && isPlaying) stopDemo();
  };
  window.addEventListener("keydown", onKey);
  window.addEventListener("resize", updateLayout);

  updateLayout();

  return function destroy() {
    stopDemo();
    surfaces.forEach((s) => s.destroy());
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointerup", onTouchEnd);
    window.removeEventListener("pointercancel", clearPointer);
    window.removeEventListener("blur", clearPointer);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", updateLayout);
  };
}
