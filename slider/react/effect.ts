// @ts-nocheck
export interface AttachGlassSliderOptions {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  size?: "sm" | "md" | "lg" | "xl";
  color?: string;
  readoutEl?: HTMLElement | null;
  onChange?: (value: number) => void;
}
/**
 * Liquid Glass Range Slider — WebGL2 Overhanging Lens & Velocity Stretch Controller
 * Self-contained module (zero external dependencies).
 */

const TRACK = 32;
const LENS = { w: 245, h: 120 };
const REST = { w: 132, h: 68 };
const PRESS_LEAD = 22;
const MARGIN = { x: 80, top: 80, bottom: 220 };
const TRACK_HEIGHTS = { sm: 8, md: 12, lg: 18, xl: 26 };

export function attachGlassSlider(trackEl, canvasArg, options = {}) {
  const canvas = canvasArg || trackEl.querySelector("canvas");
  const rootField = trackEl.closest("[data-glass-slider]");
  const readoutEl = options.readoutEl ?? rootField?.querySelector("[data-slider-readout]") ?? null;
  const min = options.min ?? Number(rootField?.dataset.min ?? 0);
  const max = options.max ?? Number(rootField?.dataset.max ?? 100);
  const step = options.step ?? Number(rootField?.dataset.step ?? 1);
  const size = options.size ?? rootField?.dataset.size ?? "md";
  const color = options.color ?? rootField?.dataset.color ?? undefined;

  const unit = (TRACK_HEIGHTS[size] ?? TRACK_HEIGHTS.md) / TRACK;
  const areaH = REST.h * unit + 8;
  trackEl.style.height = areaH + "px";

  let areaW = Math.max(trackEl.clientWidth, 120);
  let length = Math.max(areaW / unit, 1);
  let current = options.value ?? Number(rootField?.dataset.value ?? trackEl.getAttribute("aria-valuenow") ?? 40);

  const toFraction = (v) => (max > min ? saturate((v - min) / (max - min)) : 0);
  let fraction = toFraction(current);

  const sim = {
    value: { x: fraction, v: 0 },
    press: { x: 0, v: 0 },
    stretch: 0,
    pressed: false,
  };
  let drag = null;

  const optics = { ...sliderOptics, refraction: 37, dispersion: 0.12, rimIntensity: 0.55, magnification: 0 };

  const glassCenter = () => {
    const lens = pressedLens(sim.press.x, REST, LENS, 1, optics);
    const pc = saturate(sim.press.x);
    const inset = lens.hx * (1 - 0.44 * pc);
    return { lens, x: Math.min(length - inset, Math.max(inset, sim.value.x * length - PRESS_LEAD * pc)) };
  };

  const layoutCanvas = () => {
    areaW = Math.max(trackEl.clientWidth, 120);
    length = Math.max(areaW / unit, 1);
    canvas.style.left = -MARGIN.x * unit + "px";
    canvas.style.top = areaH / 2 - MARGIN.top * unit + "px";
    canvas.style.width = areaW + MARGIN.x * 2 * unit + "px";
    canvas.style.height = (MARGIN.top + MARGIN.bottom) * unit + "px";
  };
  layoutCanvas();

  const glass = mountGlassCanvas(canvas, () => ({
    width: areaW + MARGIN.x * 2 * unit,
    height: (MARGIN.top + MARGIN.bottom) * unit,
    unit,
    cursorLight: true,
    step(dt, reduced) {
      const pressTarget = sim.pressed ? 1 : 0;
      if (reduced) {
        sim.value = { x: fraction, v: 0 };
        sim.press = { x: pressTarget, v: 0 };
        sim.stretch = 0;
        return false;
      }
      const moving = stepSpring(sim.value, fraction, 30, 1, dt);
      const speed = sim.value.v * length;
      const stretch = Math.max(-0.04, Math.min(0.04, speed * 3e-5 * 3));
      sim.stretch += (stretch - sim.stretch) * Math.min(1, dt * 18);
      const pressing = stepSpring(sim.press, pressTarget, PRESS.omega, PRESS.zeta, dt);
      return moving || pressing || Math.abs(sim.stretch) > 1e-4;
    },
    draw(bg, _fg, tokens) {
      drawTrack(bg, {
        x: MARGIN.x * unit,
        y: MARGIN.top * unit,
        length: areaW,
        height: TRACK * unit,
        fillEnd: (MARGIN.x + sim.value.x * length) * unit,
        track: tokens.track,
        accent: color ?? tokens.accent,
      });
      const { lens, x } = glassCenter();
      return {
        ...lens,
        x: MARGIN.x + x,
        y: MARGIN.top,
        stretchX: 1 + Math.abs(sim.stretch),
        stretchY: 1 - Math.abs(sim.stretch) * 0.45,
        shiftX: sim.stretch * -60,
        frostCenter: "#ffffff",
        frostEdge: "#e9ebef",
      };
    },
  }));

  const setValue = (next, notify = false) => {
    const snapped = Math.min(max, Math.max(min, Math.round(next / step) * step));
    current = snapped;
    fraction = toFraction(current);
    trackEl.setAttribute("aria-valuenow", String(current));
    if (readoutEl) readoutEl.textContent = String(Math.round(current));
    glass.invalidate();
    if (notify) options.onChange?.(current);
  };

  const setFraction = (f, notify = true) => {
    setValue(min + saturate(f) * (max - min), notify);
  };

  const localX = (e) => e.clientX - trackEl.getBoundingClientRect().left;

  const onPointerDown = (e) => {
    if (e.button !== 0 || drag) return;
    trackEl.setPointerCapture(e.pointerId);
    sim.pressed = true;
    const x = localX(e);
    const { lens, x: gx } = glassCenter();
    let start = fraction;
    if (Math.abs(x / unit - gx) > lens.hx + 8) {
      start = x / areaW;
      setFraction(start, true);
    }
    drag = { id: e.pointerId, startX: x, startFraction: start, before: current, moved: false };
    glass.invalidate();
    e.preventDefault();
  };

  const onPointerMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = localX(e) - drag.startX;
    if (Math.abs(dx) > 3) drag.moved = true;
    setFraction(drag.startFraction + dx / areaW, true);
  };

  const onPointerUp = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    sim.pressed = false;
    if (e.type === "pointercancel" && !d.moved) {
      setValue(d.before, true);
    }
    glass.invalidate();
  };

  const onKeyDown = (e) => {
    const delta = e.shiftKey ? (max - min) / 10 : step;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      setValue(current + delta, true);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      setValue(current - delta, true);
    } else if (e.key === "Home") {
      e.preventDefault();
      setValue(min, true);
    } else if (e.key === "End") {
      e.preventDefault();
      setValue(max, true);
    }
  };

  const ro = new ResizeObserver(() => {
    layoutCanvas();
    glass.invalidate();
  });
  ro.observe(trackEl);

  trackEl.addEventListener("pointerdown", onPointerDown);
  trackEl.addEventListener("pointermove", onPointerMove);
  trackEl.addEventListener("pointerup", onPointerUp);
  trackEl.addEventListener("pointercancel", onPointerUp);
  trackEl.addEventListener("keydown", onKeyDown);

  return {
    setValue: (v) => setValue(v, false),
    destroy() {
      ro.disconnect();
      trackEl.removeEventListener("pointerdown", onPointerDown);
      trackEl.removeEventListener("pointermove", onPointerMove);
      trackEl.removeEventListener("pointerup", onPointerUp);
      trackEl.removeEventListener("pointercancel", onPointerUp);
      trackEl.removeEventListener("keydown", onKeyDown);
      glass.destroy();
    },
  };
}

export function initGlassSliders(root = document) {
  const cleanups = [];
  root.querySelectorAll("[data-glass-slider-track]").forEach((track) => {
    const ctrl = attachGlassSlider(track);
    cleanups.push(() => ctrl.destroy());
  });
  return cleanups;
}

// ==== WebGL2 Liquid Glass Controls Engine ====
function roundRect(ctx,x,y,w,h,r){let rr=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath(),ctx.roundRect(x,y,Math.max(w,0),Math.max(h,0),rr)}function drawTrack(ctx,o){let{x,y,length,height,fillEnd}=o;roundRect(ctx,x,y-height/2,length,height,height/2),ctx.fillStyle=o.track,ctx.fill();let end=Math.max(x+height,fillEnd);fillEnd<=x||(o.fillOpacity??1)<=0||(ctx.save(),ctx.globalAlpha=o.fillOpacity??1,roundRect(ctx,x,y-height/2,end-x,height,height/2),ctx.fillStyle=o.accent,ctx.fill(),ctx.restore())}function scaleOptics(o,k){return{...o,refraction:o.refraction*k,restRefraction:o.restRefraction*k,bevelWidth:o.bevelWidth*k,shadowSoftness:o.shadowSoftness*k,shadowOffset:o.shadowOffset*k}}function stepSpring(s,target,omega,zeta,dt){let d=s.x-target;if(zeta>.9995){let b=s.v+omega*d,e=Math.exp(-omega*dt);s.x=target+(d+b*dt)*e,s.v=(s.v-omega*b*dt)*e}else{let wd=omega*Math.sqrt(1-zeta*zeta),b=(s.v+zeta*omega*d)/wd,e=Math.exp(-zeta*omega*dt),cos=Math.cos(wd*dt),sin=Math.sin(wd*dt),x=(d*cos+b*sin)*e;s.x=target+x,s.v=e*wd*(b*cos-d*sin)-zeta*omega*x}let settled=Math.abs(s.x-target)<5e-4*Math.max(1,Math.abs(target))&&Math.abs(s.v)<.005;return settled&&(s.x=target,s.v=0),!settled}var PRESS={omega:16,zeta:.6};var lerp=(a,b,t)=>a+(b-a)*t,saturate=v=>Math.max(0,Math.min(1,v)),sliderOptics={refraction:37,restRefraction:6,bevelWidth:62,cornerRadius:126,magnification:0,dispersion:.12,blurCenter:.35,blurEdge:2.2,frostBlur:4,rimIntensity:.55,topReflection:.3,innerShading:.1,causticStrength:.08,shadowOpacity:.12,shadowSoftness:34,shadowOffset:22};function pressedLens(press,rest,lens,frostAtRest,o=sliderOptics){let p=Math.max(-.12,Math.min(1.15,press)),pc=saturate(press),hx=lerp(rest.w/2,lens.w/2,p),hy=lerp(rest.h/2,lens.h/2,p),frost=frostAtRest*(1-pc),clear=1-frost;return{hx,hy,radius:Math.min(lerp(rest.h/2,o.cornerRadius,pc),Math.min(hx,hy)-1),bevel:Math.max(lerp(rest.h*.42,o.bevelWidth,pc),2),refract:lerp(o.restRefraction,o.refraction,pc)*lerp(.06,1,clear),mag:o.magnification*pc,disp:o.dispersion*clear,blurCenter:lerp(o.blurCenter,o.frostBlur,frost),blurEdge:lerp(o.blurEdge,o.frostBlur,frost),frost,rim:o.rimIntensity*lerp(.04,1,clear),caustic:o.causticStrength*clear,inner:o.innerShading*clear,topRefl:o.topReflection*clear,shadowOpacity:o.shadowOpacity*lerp(.55,1,pc)*clear,shadowSoftness:o.shadowSoftness*lerp(.6,1,pc),shadowOffset:o.shadowOffset*lerp(.5,1,pc)}}var HANDED_ON=new WeakSet,LIGHT={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42};function stepSpring2(s,target,{omega,zeta},dt){let d=s.x-target;if(zeta>.9995){let b=s.v+omega*d,e=Math.exp(-omega*dt);s.x=target+(d+b*dt)*e,s.v=(s.v-omega*b*dt)*e}else{let wd=omega*Math.sqrt(1-zeta*zeta),b=(s.v+zeta*omega*d)/wd,e=Math.exp(-zeta*omega*dt),cos=Math.cos(wd*dt),sin=Math.sin(wd*dt),x=(d*cos+b*sin)*e;s.x=target+x,s.v=e*wd*(b*cos-d*sin)-zeta*omega*x}let scale=Math.max(1,Math.abs(target)),settled=Math.abs(s.x-target)<5e-4*scale&&Math.abs(s.v)<.005*scale;return settled&&(s.x=target,s.v=0),!settled}var glassTokens={light:{surface:"#dedfe2",track:"#c6c5c9",accent:"#3291FF",accentDeep:"#02458f",frostCenter:"#f9fafc",frostEdge:"#e2e4e9",text:"#1d1d1f",textMuted:"#6e6e75",well:"rgba(0, 0, 0, 0.055)"},dark:{surface:"#17181c",track:"#34353b",accent:"#3291FF",accentDeep:"#02458f",frostCenter:"#2a2c31",frostEdge:"#1c1d21",text:"#f5f5f7",textMuted:"#8d8d95",well:"rgba(255, 255, 255, 0.06)"}};function hexToRgb(hex){let h=hex.replace("#",""),n=parseInt(h.length===3?h.replace(/./g,"$&$&"):h.slice(0,6),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}var SHADER_DPR_REF=2.27;function createUniforms(){return{size:[1,1],unit:1,devicePx:1,blurShift:0,center:[0,0],half:[1,1],radius:1,bevel:1,refract:0,mag:0,disp:0,blurC:.35,blurE:2.2,frost:0,rim:.55,caustic:.08,inner:.1,topRefl:.3,shOp:.12,shSoft:34,shOff:22,stretch:[1,1],shift:[0,0],frostCenter:[.98,.98,.99],frostEdge:[.89,.89,.91],surface:[.87,.87,.89],lensOn:1,lightDir:[0,-1],lightMix:0,light:[0,0,1,0],fgHide:0}}var QUAD=new Float32Array([-1,1,0,1,-1,-1,0,0,1,1,1,1,-1,-1,0,0,1,-1,1,0,1,1,1,1]),VERTEX=`#version 300 es
in vec2 aPos;
in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,FRAGMENT=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

layout( std140 ) uniform Lens {
  vec2 uSize;
  float uUnit;
  vec2 uCenter;
  vec2 uStretch;
  vec2 uHalf;
  float uRadius;
  float uBevel;
  float uRefract;
  vec2 uShift;
  float uMag;
  float uDisp;
  float uBlurC;
  float uBlurE;
  float uBlurShift;
  vec3 uSurface;
  float uTopRefl;
  vec3 uFrostCenter;
  vec3 uFrostEdge;
  float uFrost;
  float uInner;
  vec2 uLightDir;
  float uLightMix;
  float uDevicePx;
  float uRim;
  float uCaustic;
  vec4 uLight;
  float uLensOn;
  float uFgHide;
  float uShSoft;
  float uShOff;
  float uShOp;
};
uniform sampler2D uBack;
uniform sampler2D uFront;

in vec2 vUv;
out vec4 outColor;

vec2 px;
vec2 p;
vec2 st;
vec2 stBack;
vec4 baseTexel;
vec4 base;
vec2 local;
vec2 q;
float dist;
vec2 qH;
float h;
vec2 qHx;
vec2 qHy;
vec3 normal;
float depth;
float edge;
vec2 qDx;
vec2 qDy;
vec2 sdfDir;
vec2 refr;
vec2 origin;
vec2 magnified;
vec2 atG;
vec2 uvG;
float disp;
vec2 atR;
vec2 uvR;
vec2 stR;
float lod;
vec4 texelR;
vec2 uvGreen;
vec2 stG;
vec4 texelG;
vec2 atB;
vec2 uvB;
vec2 stB;
vec4 texelB;
vec3 glass;
float nx;
float up;
float left;
float right;
float down;
float lightCos;
float facing;
vec3 rimCol;
float away;
float lean;
float rimW;
float aa;
float mask;
vec2 stFg;
vec2 stFront;
vec4 fgTexel;
vec4 fg;
vec2 qNear;
vec2 qFar;
float keep;
vec4 col;

void main() {
  px = ( vec2( vUv.x, ( 1.0 - vUv.y ) ) * uSize );
  p = ( px / vec2( uUnit ) );
  st = vec2( vUv.x, vUv.y );
  stBack = st;
  baseTexel = texture( uBack, stBack );
  base = baseTexel;

  // The lens: this pixel from its centre, and how far outside its edge (negative inside)
  local = ( ( p - uCenter ) / uStretch );
  q = ( ( abs( local ) - uHalf ) + vec2( uRadius ) );
  dist = ( ( length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) ) - uRadius );

  // Surface normal from the bevel height field (0 at the rim, 1 across the flat middle)
  qH = ( ( abs( local ) - uHalf ) + vec2( uRadius ) );
  h = sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qH, 0.0 ) ) + min( max( qH.x, qH.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) );
  qHx = ( ( abs( ( local + vec2( 1.25, 0.0 ) ) ) - uHalf ) + vec2( uRadius ) );
  qHy = ( ( abs( ( local + vec2( 0.0, 1.25 ) ) ) - uHalf ) + vec2( uRadius ) );
  normal = normalize( vec3( ( - ( ( vec2( ( sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qHx, 0.0 ) ) + min( max( qHx.x, qHx.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) ) - h ), ( sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qHy, 0.0 ) ) + min( max( qHy.x, qHy.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) ) - h ) ) / vec2( 1.25 ) ) * vec2( 42.0 ) ) ), 1.0 ) );
  depth = clamp( ( 1.0 - h ), 0.0, 1.0 );
  edge = smoothstep( ( uBevel * 0.35 ), 0.0, ( - dist ) );
  qDx = ( ( abs( ( local + vec2( 1.25, 0.0 ) ) ) - uHalf ) + vec2( uRadius ) );
  qDy = ( ( abs( ( local + vec2( 0.0, 1.25 ) ) ) - uHalf ) + vec2( uRadius ) );
  sdfDir = normalize( vec2( ( ( ( length( max( qDx, 0.0 ) ) + min( max( qDx.x, qDx.y ), 0.0 ) ) - uRadius ) - dist ), ( ( ( length( max( qDy, 0.0 ) ) + min( max( qDy.x, qDy.y ), 0.0 ) ) - uRadius ) - dist ) ) );

  // Refraction with chromatic dispersion; the layers are read where nothing was drawn as the
  // surface the control sits on
  refr = ( - ( ( sdfDir * vec2( uRefract ) ) * vec2( pow( edge, 1.6 ) ) ) );
  origin = ( uCenter + uShift );
  magnified = ( local * vec2( ( 1.0 / ( ( uMag * h ) + 1.0 ) ) ) );
  atG = ( ( ( origin + magnified ) + refr ) * vec2( uUnit ) );
  uvG = clamp( vec2( ( atG.x / uSize.x ), ( 1.0 - ( atG.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  disp = ( uDisp * 0.35 );
  atR = ( ( ( origin + magnified ) + ( refr * vec2( ( disp + 1.0 ) ) ) ) * vec2( uUnit ) );
  uvR = clamp( vec2( ( atR.x / uSize.x ), ( 1.0 - ( atR.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  stR = uvR;
  lod = max( ( mix( uBlurC, uBlurE, pow( edge, 1.3 ) ) + uBlurShift ), 0.0 );
  texelR = textureLod( uBack, stR, lod );
  uvGreen = uvG;
  stG = uvGreen;
  texelG = textureLod( uBack, stG, lod );
  atB = ( ( ( origin + magnified ) + ( refr * vec2( ( 1.0 - disp ) ) ) ) * vec2( uUnit ) );
  uvB = clamp( vec2( ( atB.x / uSize.x ), ( 1.0 - ( atB.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  stB = uvB;
  texelB = textureLod( uBack, stB, lod );
  glass = vec3( ( texelR.xyz + ( vec3( ( 1.0 - texelR.w ) ) * uSurface ) ).x, ( texelG.xyz + ( vec3( ( 1.0 - texelG.w ) ) * uSurface ) ).y, ( texelB.xyz + ( vec3( ( 1.0 - texelB.w ) ) * uSurface ) ).z );

  // Top reflection
  nx = ( local.x / uHalf.x );
  glass = ( glass * pow( clamp( ( vec3( 1.0 ) - ( vec3( 1.0, 1.0, 0.72 ) * vec3( ( ( ( ( smoothstep( 0.75, -0.05, ( local.y / uHalf.y ) ) * ( ( nx * -0.12 ) + 1.0 ) ) * uTopRefl ) * 0.6 ) + 0.02 ) ) ) ), vec3( 0.0 ), vec3( 1.0 ) ), vec3( 0.45454545454545453 ) ) );

  // Frosted resting state
  glass = mix( glass, mix( uFrostCenter, uFrostEdge, pow( depth, 1.6 ) ), uFrost );

  // Inner shading
  up = clamp( ( - sdfDir.y ), 0.0, 1.0 );
  left = clamp( ( - sdfDir.x ), 0.0, 1.0 );
  right = clamp( sdfDir.x, 0.0, 1.0 );
  down = clamp( sdfDir.y, 0.0, 1.0 );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( smoothstep( ( uBevel * -0.19 ), ( uBevel * -0.024 ), dist ) * ( ( ( up + ( left * 0.6 ) ) + ( right * 0.3 ) ) + ( down * 0.15 ) ) ) * uInner ) * 2.2 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( smoothstep( ( uBevel * -0.73 ), ( uBevel * -0.13 ), dist ) * left ) * uInner ) * 2.0 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( exp( ( - pow( ( ( dist + ( uBevel * 0.45 ) ) / ( uBevel * 0.26 ) ), 2.0 ) ) ) * ( ( ( ( right * 0.9 ) + ( up * 0.5 ) ) + ( left * 0.4 ) ) + ( down * 0.3 ) ) ) * uInner ) * 1.5 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );

  // Rim light + fresnel. With a pointer on the page the rim faces the cursor instead: a bright
  // lit side and a faint cool bounce on the far side, so the highlight drifts a little as the
  // cursor moves. Only lean the fixed studio lighting toward the cursor (0.4): a full swing
  // reads as fake.
  lightCos = dot( sdfDir, uLightDir );
  facing = clamp( lightCos, 0.0, 1.0 );
  rimCol = mix( vec3( 1.0, 1.0, 1.0 ), mix( vec3( 0.82, 0.9, 1.08 ), vec3( 1.2, 0.95, 0.78 ), smoothstep( 0.1, -0.5, nx ) ), ( down * 0.6 ) );
  away = clamp( ( - lightCos ), 0.0, 1.0 );
  lean = ( uLightMix * 0.4 );
  rimCol = mix( rimCol, vec3( 0.12, 0.6, 1.2 ), ( mix( left, away, lean ) * 0.85 ) );
  rimW = max( ( uDevicePx * 1.1 ), 1.0 );
  glass = ( glass + ( rimCol * vec3( ( ( ( smoothstep( ( rimW * 1.6 ), 0.0, abs( ( dist + ( rimW * 1.8 ) ) ) ) * mix( ( ( ( ( pow( right, 2.0 ) * exp( ( - pow( ( local.y / 30.0 ), 2.0 ) ) ) ) * 0.9 ) + ( pow( down, 2.0 ) * 0.2 ) ) + ( pow( left, 2.0 ) * 0.55 ) ), ( ( pow( facing, 2.0 ) * 0.9 ) + ( pow( away, 2.0 ) * 0.55 ) ), lean ) ) * uRim ) + ( ( pow( clamp( ( 1.0 - normal.z ), 0.0, 1.0 ), 6.0 ) * mix( right, facing, lean ) ) * 0.02 ) ) ) ) );

  // Caustic
  glass = ( glass + ( vec3( 1.0, 0.92, 0.86 ) * vec3( ( ( smoothstep( 0.72, 0.98, depth ) * down ) * uCaustic ) ) ) );

  // Pointer light (LIGHT in engine.ts): white laid over the glass, strongest under the
  // pointer and falling off evenly to nothing at its radius.
  glass = mix( glass, vec3( 1.0, 1.0, 1.0 ), ( uLight.w * max( ( 1.0 - ( length( ( ( p - uCenter ) - uLight.xy ) ) / max( uLight.z, 0.001 ) ) ), 0.0 ) ) );

  // The edge of the lens, one pixel soft
  aa = max( fwidth( dist ), 0.0001 );
  mask = ( smoothstep( aa, ( - aa ), dist ) * uLensOn );

  // Foreground layer on top (optionally hidden inside the clear lens)
  stFg = vec2( vUv.x, vUv.y );
  stFront = stFg;
  fgTexel = texture( uFront, stFront );
  fg = ( fgTexel * vec4( ( 1.0 - ( ( mask * ( 1.0 - uFrost ) ) * uFgHide ) ) ) );

  // Glass drop shadow (tight + ambient), kept close to the glass and faded at the canvas border
  qNear = ( ( abs( ( local - vec2( 0.0, uShOff ) ) ) - uHalf ) + vec2( uRadius ) );
  qFar = ( ( abs( ( local - vec2( 0.0, ( uShOff * 1.6 ) ) ) ) - uHalf ) + vec2( uRadius ) );
  keep = pow( clamp( ( 1.0 - ( ( clamp( ( ( ( ( ( 1.0 - smoothstep( -6.0, uShSoft, ( ( length( max( qNear, 0.0 ) ) + min( max( qNear.x, qNear.y ), 0.0 ) ) - uRadius ) ) ) * uShOp ) + ( ( 1.0 - smoothstep( -10.0, ( uShSoft * 1.5 ), ( ( length( max( qFar, 0.0 ) ) + min( max( qFar.x, qFar.y ), 0.0 ) ) - uRadius ) ) ) * uShOp ) ) * ( ( smoothstep( -0.1, 0.9, ( local.y / uHalf.y ) ) * 0.92 ) + 0.08 ) ) * smoothstep( -4.0, 14.0, dist ) ), 0.0, 0.85 ) * smoothstep( 0.0, 14.0, min( min( px.x, px.y ), min( ( uSize.x - px.x ), ( uSize.y - px.y ) ) ) ) ) * uLensOn ) ), 0.0, 1.0 ), 0.45454545454545453 );

  // Outside the lens the backdrop under its shadow, inside it the glass, and the foreground over both
  col = ( fg + ( mix( vec4( ( base.xyz * vec3( keep ) ), ( base.w + ( ( 1.0 - base.w ) * ( 1.0 - keep ) ) ) ), vec4( clamp( glass, vec3( 0.0 ), vec3( 1.0 ) ), 1.0 ), mask ) * vec4( ( 1.0 - fg.w ) ) ) );
  outColor = max( vec4( col.xyz, col.w ), 0.0 );
}
`,UNIFORMS=["uSize","uUnit","uCenter","uStretch","uHalf","uRadius","uBevel","uRefract","uShift","uMag","uDisp","uBlurC","uBlurE","uBlurShift","uSurface","uTopRefl","uFrostCenter","uFrostEdge","uFrost","uInner","uLightDir","uLightMix","uDevicePx","uRim","uCaustic","uLight","uLensOn","uFgHide","uShSoft","uShOff","uShOp"];function makeLayer(){let canvas=document.createElement("canvas");return canvas.width=2,canvas.height=2,canvas}function themeOf(el){let scoped=el.closest("[data-theme]")?.getAttribute("data-theme");return scoped?scoped==="dark"?"dark":"light":document.documentElement.classList.contains("dark")?"dark":"light"}function setVec3(u,hex){let[r,g,b]=hexToRgb(hex);u[0]=r,u[1]=g,u[2]=b}function createRuntime(){let glCanvas=typeof document!=="undefined"?document.createElement("canvas"):null,context=null;try{context=glCanvas?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1})}catch(e){context=null}if(!context)return{async createView(){return{invalidate:()=>{},stats:()=>({renders:0,ms:0}),dispose:()=>{}}}};let gl=context,glW=0,glH=0,at,block=new Float32Array(0),alive=!1;function setUp(){let compile=(type,src)=>{let sh=gl.createShader(type);return gl.shaderSource(sh,src),gl.compileShader(sh),sh},vs=compile(gl.VERTEX_SHADER,VERTEX),fs=compile(gl.FRAGMENT_SHADER,FRAGMENT),program=gl.createProgram();if(gl.attachShader(program,vs),gl.attachShader(program,fs),gl.bindAttribLocation(program,0,"aPos"),gl.bindAttribLocation(program,1,"aUv"),gl.linkProgram(program),!gl.getProgramParameter(program,gl.LINK_STATUS)){if(gl.isContextLost())return!1;for(let sh of[vs,fs])gl.getShaderParameter(sh,gl.COMPILE_STATUS)||console.warn("[liquid-glass] control shader failed to compile",gl.getShaderInfoLog(sh));throw new Error("The glass shader did not link")}gl.useProgram(program),gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()),gl.bufferData(gl.ARRAY_BUFFER,QUAD,gl.STATIC_DRAW),gl.enableVertexAttribArray(0),gl.vertexAttribPointer(0,2,gl.FLOAT,!1,16,0),gl.enableVertexAttribArray(1),gl.vertexAttribPointer(1,2,gl.FLOAT,!1,16,8);let lens=gl.getUniformBlockIndex(program,"Lens");gl.uniformBlockBinding(program,lens,0);let offsets=gl.getActiveUniforms(program,gl.getUniformIndices(program,[...UNIFORMS]),gl.UNIFORM_OFFSET);return at=Object.fromEntries(UNIFORMS.map((name,i)=>[name,offsets[i]/4])),block=new Float32Array(gl.getActiveUniformBlockParameter(program,lens,gl.UNIFORM_BLOCK_DATA_SIZE)/4),gl.bindBufferBase(gl.UNIFORM_BUFFER,0,gl.createBuffer()),gl.bufferData(gl.UNIFORM_BUFFER,block.byteLength,gl.DYNAMIC_DRAW),gl.uniform1i(gl.getUniformLocation(program,"uBack"),0),gl.uniform1i(gl.getUniformLocation(program,"uFront"),1),gl.disable(gl.BLEND),gl.disable(gl.DEPTH_TEST),gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!0),gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE),!0}alive=setUp();function upload(tex,unit,layer,mipmapped){return gl.activeTexture(gl.TEXTURE0+unit),tex?gl.bindTexture(gl.TEXTURE_2D,tex):(tex=gl.createTexture(),gl.bindTexture(gl.TEXTURE_2D,tex),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mipmapped?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,layer),mipmapped&&gl.generateMipmap(gl.TEXTURE_2D),tex}let views=new Set,reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)"),raf=0,wake=()=>{raf||(raf=requestAnimationFrame(tick))};glCanvas.addEventListener("webglcontextlost",e=>{e.preventDefault(),alive=!1}),glCanvas.addEventListener("webglcontextrestored",()=>{for(let v of views)v.bgTex=v.fgTex=null,v.dirty=!0;glW=glCanvas.width,glH=glCanvas.height,alive=setUp(),wake()});let io=new IntersectionObserver(entries=>{for(let entry of entries)for(let v of views)v.canvas===entry.target&&(v.visible=entry.isIntersecting,v.visible&&(v.dirty=!0));wake()}),themeChanged=()=>{views.forEach(v=>v.dirty=!0),wake()};new MutationObserver(themeChanged).observe(document.documentElement,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),new MutationObserver(themeChanged).observe(document.documentElement,{attributes:!0,attributeFilter:["class"]});function resizeLayers(v,spec){let dpr=Math.min(window.devicePixelRatio||1,2),devW=Math.max(2,Math.round(spec.width*dpr)),devH=Math.max(2,Math.round(spec.height*dpr));if(!(devW===v.devW&&devH===v.devH&&dpr===v.dpr)){v.devW=devW,v.devH=devH,v.dpr=dpr,v.canvas.width=devW,v.canvas.height=devH;for(let c of[v.bgCanvas,v.fgCanvas])c.width=devW,c.height=devH}}let pointer={x:0,y:0,active:!1,moved:!1,mix:0};window.addEventListener("pointermove",e=>{pointer.x=e.clientX,pointer.y=e.clientY,pointer.active=!0,pointer.moved=!0,wake()},{passive:!0}),window.addEventListener("scroll",()=>{pointer.moved=!0,wake()},{passive:!0,capture:!0}),document.documentElement.addEventListener("pointerleave",()=>{pointer.active=!1,pointer.moved=!0,wake()});for(let type of["pointerdown","pointerup","pointercancel","pointerout"])window.addEventListener(type,wake,{passive:!0,capture:!0});let beam={x:0,y:0,over:null,id:-1};window.addEventListener("pointermove",e=>{!LIGHT.on||e.pointerId!==beam.id||(beam.x=e.clientX,beam.y=e.clientY,beam.over=e.target)},{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{!LIGHT.on||e.button!==0||HANDED_ON.has(e)||(beam.x=e.clientX,beam.y=e.clientY,beam.over=e.target,beam.id=e.pointerId)},{passive:!0,capture:!0});let lift=e=>{if(e.pointerId===beam.id){beam.id=-1;for(let v of views)v.light.press=!1}};window.addEventListener("pointerup",lift,{passive:!0,capture:!0}),window.addEventListener("pointercancel",lift,{passive:!0,capture:!0});let key=e=>{if(e.key!==" "&&e.key!=="Enter")return;let down=e.type==="keydown";if(down&&(!LIGHT.on||e.repeat))return;let focused=document.activeElement;for(let v of views){let host=v.canvas.parentElement,held=down&&!!focused&&!!host&&(host.contains(focused)||focused.contains(host));held&&!v.light.key&&!v.light.press&&(v.light.x=v.light.y=0),v.light.key=held}wake()};window.addEventListener("keydown",key,!0),window.addEventListener("keyup",key,!0),window.addEventListener("focusout",()=>{for(let v of views)v.light.key=!1;wake()},!0);function pointerLight(v,spec,dt,still){let l=v.light,u=v.u.light;if(!LIGHT.on&&l.glow.x===0&&u[3]===0)return{changed:!1,moving:!1};if(LIGHT.on&&v.lensHx>0&&beam.id!==-1&&!l.press){let rect=v.canvas.getBoundingClientRect(),cx=rect.left+v.lensX*spec.unit,cy=rect.top+v.lensY*spec.unit,host=v.canvas.parentElement;Math.abs(beam.x-cx)<=v.lensHx*spec.unit&&Math.abs(beam.y-cy)<=v.lensHy*spec.unit&&!!host&&beam.over instanceof Node&&host.contains(beam.over)&&!host.matches(':disabled, [data-disabled], [aria-disabled="true"]')&&(l.press=!0,l.x=beam.x-cx,l.y=beam.y-cy)}let held=l.press||l.key,target=LIGHT.on&&held?LIGHT.press:0,moving=!1;still?(l.glow.x=target,l.glow.v=0):moving=stepSpring2(l.glow,target,held?{omega:2*Math.PI/Math.max(LIGHT.rise,.01),zeta:Math.min(1,Math.max(.05,1-LIGHT.riseBounce))}:{omega:2*Math.PI/Math.max(LIGHT.fade,.01),zeta:1},dt);let shine=Math.min(1,Math.max(0,l.glow.x)),strength=themeOf(v.canvas)==="dark"?LIGHT.strengthDark:LIGHT.strength,span=Math.min(Math.max(LIGHT.sizeMin,LIGHT.sizeMax),Math.max(LIGHT.sizeMin,LIGHT.size*2*Math.max(v.lensHx,v.lensHy)*spec.unit)),next=shine>0?[l.x/spec.unit,l.y/spec.unit,span/spec.unit,shine*Math.min(1,Math.max(0,strength))]:[0,0,1,0],changed=next[0]!==u[0]||next[1]!==u[1]||next[2]!==u[2]||next[3]!==u[3];if(changed)for(let i=0;i<4;i++)u[i]=next[i];return{changed,moving}}function aimLight(v,spec){let rect=v.canvas.getBoundingClientRect(),dx=pointer.x-(rect.left+v.lensX*spec.unit),dy=pointer.y-(rect.top+v.lensY*spec.unit),aim=Math.hypot(dx,dy)>.5?Math.round(Math.atan2(dy,dx)*(360/Math.PI)):v.aim,mix=spec.cursorLight?pointer.mix:0,same=mix===v.u.lightMix&&(mix===0||aim===v.aim);return aim!==v.aim&&(v.aim=aim,v.u.lightDir[0]=Math.cos(aim*Math.PI/360),v.u.lightDir[1]=Math.sin(aim*Math.PI/360)),v.u.lightMix=mix,!same}function present(v){if(!alive||!v.bgTex||!v.fgTex)return;(glW<v.devW||glH<v.devH)&&(glW=glCanvas.width=Math.max(glW,v.devW),glH=glCanvas.height=Math.max(glH,v.devH)),gl.viewport(0,glH-v.devH,v.devW,v.devH),gl.activeTexture(gl.TEXTURE0),gl.bindTexture(gl.TEXTURE_2D,v.bgTex),gl.activeTexture(gl.TEXTURE1),gl.bindTexture(gl.TEXTURE_2D,v.fgTex);let u=v.u;block.set(u.size,at.uSize),block[at.uUnit]=u.unit,block[at.uDevicePx]=u.devicePx,block[at.uBlurShift]=u.blurShift,block.set(u.center,at.uCenter),block.set(u.half,at.uHalf),block[at.uRadius]=u.radius,block[at.uBevel]=u.bevel,block[at.uRefract]=u.refract,block[at.uMag]=u.mag,block[at.uDisp]=u.disp,block[at.uBlurC]=u.blurC,block[at.uBlurE]=u.blurE,block[at.uFrost]=u.frost,block[at.uRim]=u.rim,block[at.uCaustic]=u.caustic,block[at.uInner]=u.inner,block[at.uTopRefl]=u.topRefl,block[at.uShOp]=u.shOp,block[at.uShSoft]=u.shSoft,block[at.uShOff]=u.shOff,block.set(u.stretch,at.uStretch),block.set(u.shift,at.uShift),block.set(u.frostCenter,at.uFrostCenter),block.set(u.frostEdge,at.uFrostEdge),block.set(u.surface,at.uSurface),block[at.uLensOn]=u.lensOn,block.set(u.lightDir,at.uLightDir),block[at.uLightMix]=u.lightMix,block.set(u.light,at.uLight),block[at.uFgHide]=u.fgHide,gl.bufferSubData(gl.UNIFORM_BUFFER,0,block),gl.drawArrays(gl.TRIANGLES,0,6),v.ctx.clearRect(0,0,v.devW,v.devH),v.ctx.drawImage(glCanvas,0,0,v.devW,v.devH,0,0,v.devW,v.devH)}function render(v,refresh){let t0=performance.now(),spec=v.spec();resizeLayers(v,spec);let theme=themeOf(v.canvas),tokens=glassTokens[theme],bg=v.bgCanvas.getContext("2d"),fg=v.fgCanvas.getContext("2d");for(let ctx of[bg,fg])ctx.setTransform(1,0,0,1,0,0),ctx.clearRect(0,0,v.devW,v.devH),ctx.setTransform(v.dpr,0,0,v.dpr,0,0);let lens=spec.draw(bg,fg,tokens,theme);alive&&(v.bgTex=upload(v.bgTex,0,v.bgCanvas,!0),v.fgTex=upload(v.fgTex,1,v.fgCanvas,!1));let u=v.u;u.size[0]=v.devW,u.size[1]=v.devH,u.unit=spec.unit*v.dpr,u.devicePx=1/(spec.unit*v.dpr),u.blurShift=Math.log2(Math.max(spec.unit*v.dpr/SHADER_DPR_REF,.001)),u.center[0]=lens.x,u.center[1]=lens.y,u.half[0]=Math.max(lens.hx,.5),u.half[1]=Math.max(lens.hy,.5),u.radius=Math.max(0,Math.min(lens.radius,Math.min(lens.hx,lens.hy)-.5)),u.bevel=Math.max(lens.bevel,1),u.refract=lens.refract,u.mag=lens.mag,u.disp=lens.disp,u.blurC=lens.blurCenter,u.blurE=lens.blurEdge,u.frost=lens.frost,u.rim=lens.rim,u.caustic=lens.caustic,u.inner=lens.inner,u.topRefl=lens.topRefl,u.shOp=lens.shadowOpacity,u.shSoft=lens.shadowSoftness,u.shOff=lens.shadowOffset,u.stretch[0]=lens.stretchX,u.stretch[1]=lens.stretchY,u.shift[0]=lens.shiftX,u.shift[1]=0,setVec3(u.frostCenter,lens.frostCenter??tokens.frostCenter),setVec3(u.frostEdge,lens.frostEdge??tokens.frostEdge),(refresh||!v.surface)&&(v.surface=getComputedStyle(v.canvas).getPropertyValue("--glass-surface").trim()||tokens.surface),setVec3(u.surface,v.surface.startsWith("#")?v.surface:tokens.surface),u.lensOn=lens.visible===!1?0:1,u.fgHide=spec.fgUnderLens??0,v.lensX=lens.x,v.lensY=lens.y,v.lensHx=lens.visible===!1?0:lens.hx*lens.stretchX,v.lensHy=lens.visible===!1?0:lens.hy*lens.stretchY,aimLight(v,spec),present(v),v.renders++,v.renderMs+=performance.now()-t0}let last=0;function tick(now){raf=0;let dt=last?Math.min((now-last)/1e3,1/30):1/60;last=now;let mixTarget=pointer.active?1:0,mixBefore=pointer.mix;pointer.mix=reducedMotion.matches?mixTarget:pointer.mix+(mixTarget-pointer.mix)*Math.min(1,dt*6),Math.abs(pointer.mix-mixTarget)<.002&&(pointer.mix=mixTarget);let relight=pointer.moved||pointer.mix!==mixBefore;pointer.moved=!1;let running=pointer.mix!==mixTarget;for(let v of views){let spec=v.spec(),moving=spec.step?.(dt,reducedMotion.matches)??!1;if(moving&&(running=!0),!v.visible)continue;let lit=pointerLight(v,spec,dt,reducedMotion.matches);if(lit.moving&&(running=!0),moving||v.dirty||spec.alwaysRender){let refresh=v.dirty;v.dirty=!1,render(v,refresh),spec.alwaysRender&&(running=!0)}else if(relight&&v.devW>0){let spec2=v.spec();(spec2.cursorLight&&aimLight(v,spec2)||lit.changed)&&present(v)}else lit.changed&&v.devW>0&&present(v)}running?raf=requestAnimationFrame(tick):last=0}return wake(),{async createView(canvas,spec){let view={canvas,ctx:canvas.getContext("2d",{willReadFrequently:!1}),spec,bgCanvas:makeLayer(),fgCanvas:makeLayer(),bgTex:null,fgTex:null,u:createUniforms(),devW:0,devH:0,dpr:0,dirty:!0,visible:!0,surface:"",lensX:0,lensY:0,aim:9999,lensHx:0,lensHy:0,light:{glow:{x:0,v:0},x:0,y:0,press:!1,key:!1},renders:0,renderMs:0};return views.add(view),io.observe(canvas),resizeLayers(view,spec()),wake(),{invalidate:()=>{view.dirty=!0,wake()},stats:()=>({renders:view.renders,ms:view.renderMs}),dispose:()=>{views.delete(view),io.unobserve(canvas),gl.deleteTexture(view.bgTex),gl.deleteTexture(view.fgTex)}}}}}var RUNTIME_KEY="__LIQUID_GLASS_CONTROLS_RUNTIME__";function getGlassRuntime(){let g=globalThis;if(!g[RUNTIME_KEY]||typeof g[RUNTIME_KEY].createView!=="function"){try{g[RUNTIME_KEY]=createRuntime()}catch(e){console.warn("[liquid-glass] createRuntime failed",e);g[RUNTIME_KEY]={async createView(){return{invalidate:()=>{},stats:()=>({renders:0,ms:0}),dispose:()=>{}}}}}}return g[RUNTIME_KEY]}function mountGlassCanvas(canvas,getSpec){let handle=null,alive=!0;try{let rt=getGlassRuntime();if(rt&&typeof rt.createView==="function"){rt.createView(canvas,getSpec).then(h=>{if(!alive){h?.dispose?.();return}handle=h}).catch(e=>console.warn("[liquid-glass] view error",e))}}catch(e){console.warn("[liquid-glass] mount error",e)}return{invalidate:()=>handle?.invalidate?.(),destroy:()=>{alive=!1;handle?.dispose?.();handle=null}}}
export { mountGlassCanvas, getGlassRuntime, glassTokens };
