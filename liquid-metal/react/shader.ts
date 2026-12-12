export type Finish = "outline" | "ring" | "badge" | "text";

export const vertex = `
attribute vec2 position;
varying vec2 uv;

void main() {
  uv = position * vec2(0.5, -0.5) + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

export const fragment = (finish: Finish) => `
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

// Horizontal softboxes reflected in the metal. The narrow highlight has
// slightly different wavelengths at either side of its bright center.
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
    // The once-rasterized type mask also gives us a small bevel normal.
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
    // Rounded-rect distance and its analytic gradient. The ring is the
    // equal-width/height case, with a little liquid pulled out of the rim.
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
