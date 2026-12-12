import { useLayoutEffect, useRef, useState } from "react";
import { animate, useMotionValue } from "motion/react";
import type { Lighting } from "./renderer";

// Camera coordinates are in the 1700 x 1280 reference. The source cuts
// between the controls, badge, type and a second crop of the controls.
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

// Smooth the pointer between 12-frame samples without easing the clip clock.
function coordinate(path: number[], frame: number, axis: 0 | 1) {
  const index = Math.floor(frame / 12);
  const t = frame / 12 - index;
  const at = (i: number) => path[Math.max(0, Math.min(path.length - 2, i * 2)) + axis];
  const a = at(index - 1), b = at(index), c = at(index + 1), d = at(index + 2);
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

const rimLights = [[-1, 1.31, 2.77], [1.31, 3.1, -1.16], [3.1, 5.0, 2.22], [5.0, 7.5, 1.25]];
const badgeLights = [[5.23, 6.63, -2.8], [6.63, 8.55, -1.85], [8.55, 10, -2.9]];
const phases = [0.21, 0.426, 0.26, 0.21];

export function useSequence(width: number, height: number) {
  const [shot, setShot] = useState(-1);
  const playing = shot !== -1;
  const light = useRef<Lighting | null>(null);
  const x = useMotionValue((paths[0][0] - 850) / magnification);
  const y = useMotionValue((paths[0][1] - 640) / magnification);
  const fit = Math.min(width / 1700, height / 1280);
  const view = useRef({ width, height, fit });
  view.current = { width, height, fit };

  useLayoutEffect(() => {
    if (!playing) return;
    let currentShot = 0;
    const update = (frame: number) => {
      const scene = frame >= cuts[3] ? 3 : frame >= cuts[2] ? 2 : frame >= cuts[1] ? 1 : 0;
      if (scene !== currentShot) {
        currentShot = scene;
        setShot(scene);
      }
      const path = paths[scene];
      const px = coordinate(path, frame - cuts[scene], 0) - 850;
      const py = coordinate(path, frame - cuts[scene], 1) - 640;
      x.set(px / magnification);
      y.set(py / magnification);
      const time = frame / 60 - (scene === 3 ? 12.58 : 0);
      const lights = scene === 1 ? badgeLights : rimLights;
      const [start, end, angle] = lights.find(([, end]) => time < end) ?? lights[0];
      const { width: vw, height: vh, fit: vf } = view.current;
      light.current = {
        x: vw / 2 + px * vf, y: vh / 2 + py * vf, time,
        phase: time * 0.3 + phases[scene],
        spotX: Math.cos(angle), spotY: Math.sin(angle),
        strength: Math.max(0, Math.min(1, (time - start) * 4, (end - time) * 4)),
      };
    };
    const stop = () => setShot(-1);
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") stop(); };
    update(0);
    const animation = animate(0, 1183, { duration: 1183 / 60, ease: "linear", onUpdate: update, onComplete: stop });
    window.addEventListener("keydown", key);
    return () => {
      animation.stop();
      light.current = null;
      window.removeEventListener("keydown", key);
    };
  }, [playing, x, y]);

  return { playing, shot, light, x, y, zoom: fit * magnification, toggle: () => setShot(playing ? -1 : 0) };
}
