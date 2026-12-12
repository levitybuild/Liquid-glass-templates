import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "model": "Mercedes GT Coupé",
  "pct": 54,
  "kmPer": 6.6,
  "hPer": 0.065
};

function createEvChargeViews(): IslandView[] {
  let C = null;
  const star = (z: number) =>
    '<svg viewBox="0 0 40 40" width="' + z + '" height="' + z + '" fill="none" stroke="#d5d8dc" stroke-width="2"><circle cx="20" cy="20" r="17"/><path d="M20 3v17l-14.7 8.5M20 20l14.7 8.5"/></svg>';
  const car =
    '<svg viewBox="0 0 260 70" width="230" height="62" style="display:block;margin:auto"><path d="M6 56C12 40 60 34 92 30 120 20 166 22 186 36c32 4 52 10 56 20z" fill="#b9c6d6"/><path d="M96 30c26-8 62-8 84 6H92z" fill="#4b5563" opacity=".7"/><circle cx="62" cy="55" r="14" fill="#222"/><circle cx="62" cy="55" r="8" fill="#c9a24a"/><circle cx="198" cy="55" r="14" fill="#222"/><circle cx="198" cy="55" r="8" fill="#c9a24a"/></svg>';
  function cSync(r, d) {
    const p = Math.round(C.pct);
    r.querySelectorAll('.pc').forEach((n: any) => cnt(n, p, (v: number) => Math.round(v: number) + '%', 700));
    r.querySelectorAll('.arc').forEach((a: any) => (a.style.strokeDashoffset = String(100.5 * (1 - p / 100))));
    r.querySelectorAll('.km').forEach((n: any) => cnt(n, Math.round(p * d.kmPer), Math.round, 700));
    r.querySelectorAll('.lf').forEach((n: any) => (n.textContent = Math.max(0, Math.ceil((100 - p) * d.hPer)) + 'h left'));
    r.querySelectorAll('.bf').forEach((n: any) => (n.style.width = p + '%'));
  }
  const cIni = (e: any, d: any, { ev }) => {
    C = C || { pct: d.pct };
    setTimeout(() => cSync(e: any, d: any), 150);
    ev(() => {
      if (C.pct < 100) {
        C.pct++;
        cSync(e: any, d: any);
      }
    }, 1700);
  };
  return [
    {
      c: 1,
      s: [196, 42, 21],
      h: () => '<div class="p cp"><span class="r" style="gap:7px">' + star(22) + '<span style="font-size:12px">Charging</span></span><i class="nt"></i>' + ring(26, 'pc') + '</div>',
      i: cIni,
    },
    {
      s: [372, 92, 46],
      h: (d: any) =>
        '<div class="p cp" style="padding:12px 22px">' + star(50) + '<div style="text-align:center"><div style="font-size:13px">Charging</div><b style="font-size:20px;font-weight:500">' + d.model + '</b></div>' + ring(58, 'pc') + '</div>',
      i: cIni,
    },
    {
      s: [372, 250, 46],
      h: () =>
        '<div class="p"><div class="r sb" style="align-items:flex-start"><div class="col" style="align-items:center;gap:8px;width:110px">' + star(34) + '<b class="n km" style="font-size:32px;font-weight:500">0</b><span style="margin-top:-6px;font-size:11px" class="g">KM · <span class="lf"></span></span></div>' +
        '<div class="col" style="align-items:center;gap:12px;margin-top:20px;width:100px"><span class="bolt">' + I$('bolt', 26) + '</span><div class="trk" style="width:100%;height:5px"><i class="bf" style="width:0;background:linear-gradient(90deg,#38bdf8,#0ea5e9)"></i></div></div>' +
        '<div class="col" style="align-items:center;gap:6px;width:110px"><span>' + I$('plug', 34) + '</span><b class="n pc" style="font-size:32px;font-weight:500">0%</b><span style="margin-top:-6px;font-size:11px" class="lf g"></span></div></div><div style="margin-top:6px">' + car + '</div></div>',
      i: cIni,
    },
  ];
}

export interface IslandEvChargeProps {
  fullViewport?: boolean;
}

export function IslandEvCharge({ fullViewport = true }: IslandEvChargeProps) {
  const filterId = useId().replace(/:/g, '');
  const stageRef = useRef<HTMLDivElement>(null);
  const gooRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const islRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    const gooEl = gooRef.current;
    const bgEl = bgRef.current;
    const islEl = islRef.current;
    if (!stageEl || !gooEl || !bgEl || !islEl) return;

    const controller = attachDynamicIsland({
      stageEl,
      gooEl,
      bgEl,
      islEl,
      views: createEvChargeViews(),
      data: DATA,
      auto: true,
      scoped: !fullViewport,
    });

    return () => {
      controller.destroy();
    };
  }, [fullViewport]);

  return (
    <div
      ref={stageRef}
      data-di-root=""
      data-di-scoped={fullViewport ? undefined : ''}
      className={fullViewport ? 'di-stage' : 'di-stage relative h-[580px] w-full overflow-hidden'}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" />
          <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -10" />
        </filter>
      </svg>
      <div
        ref={gooRef}
        className="di-goo off"
        style={{ filter: `url(#${filterId})` }}
      >
        <div ref={bgRef} className="di-bg" />
      </div>
      <div
        ref={islRef}
        className="di-isl"
        role="region"
        aria-label="Dynamic Island EV Charge"
      />
    </div>
  );
}

export default IslandEvCharge;
