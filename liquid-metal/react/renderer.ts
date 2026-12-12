import { fragment, vertex, type Finish } from "./shader";

export const padding: Record<Finish, number> = { outline: 1, ring: 20, badge: 19, text: 0 };

// Cap the fragment workload in magnified views, especially on high-DPI
// displays. Type gets a little more precision than the soft reflections.
const maxDensity: Record<Finish, number> = { outline: 3.25, ring: 4.5, badge: 4.25, text: 6 };

export interface Lighting {
  x: number;
  y: number;
  time: number;
  phase: number;
  spotX: number;
  spotY: number;
  strength: number;
}

interface Frame extends Lighting {
  presence: number;
  hover: number;
  press: number;
}

// Keep the DOM string for semantics, sizing and the CSS fallback. Only upload
// a new mask when the string, font or backing resolution changes.
function glyphMask(element: HTMLElement, width: number, height: number) {
  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const ctx = mask.getContext("2d")!;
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

  // Red stores exact coverage; green softens just the bevel, not the outline.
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

function context(canvas: HTMLCanvasElement) {
  try {
    return canvas.getContext("webgl", { antialias: false, depth: false, stencil: false });
  } catch {
    return null;
  }
}

export function createRenderer(canvas: HTMLCanvasElement, finish: Finish) {
  const gl = context(canvas);
  if (!gl) return null;

  const program = gl.createProgram();
  if (!program) return null;
  const attach = (type: number, source: string) => {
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

  // One oversized triangle covers the surface without a diagonal seam.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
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
  let label: string | null = null;
  const surface = canvas.parentElement!;
  return {
    measure(refreshMask = false) {
      const bounds = surface.getBoundingClientRect();
      const w = surface.offsetWidth, h = surface.offsetHeight;
      if (!w || !h) return null;
      const zoom = bounds.height / h;
      const scale = zoom * Math.min(window.devicePixelRatio, 2) * (texture ? 1.75 : 1);
      const density = Math.min(maxDensity[finish], Math.max(2, scale));
      const cw = w + 2 * padding[finish], ch = h + 2 * padding[finish];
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
    draw(frame: Frame) {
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
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
