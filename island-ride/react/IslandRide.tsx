import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "name": "Onur K.",
  "rating": 4.8,
  "dest": "To 278 Post St, San Francisco",
  "etaMin": 2,
  "route": "M312 66 L222 66 L170 124"
};

function createRideViews(): IslandView[] {
  return [
    {
      c: 1,
      s: [210, 42, 21],
      h: (d: any) =>
        '<div class="p cp"><div class="b" style="width:28px;height:28px;background:linear-gradient(135deg,#f59e0b,#7c3aed);font-size:11px">OK</div><i class="nt"></i><b class="n" style="font-size:13px">' + d.etaMin + ' min</b></div>',
    },
    {
      fx: 1,
      s: [372, 172, 36],
      h: (d: any) => {
        const g = Array.from({ length: 7 }, (_: any, i: any) => 'M' + (-20 + i * 70) + ' 0L' + (60 + i * 70) + ' 176').join('');
        return '<div class="p" style="padding:0"><svg viewBox="0 0 372 172" width="100%" height="100%" style="position:absolute;inset:0"><path d="' + g + 'M0 40L372 90M0 120L372 70M0 150L372 150" stroke="#1d1d20" stroke-width="9" fill="none"/>' +
          '<path d="' + d.route + '" fill="none" stroke="#3a3300" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path class="rt" d="' + d.route + '" fill="none" stroke="#fcd116" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="170" cy="124" r="9" fill="#fcd116"/><g class="rd"><circle r="9" fill="#fcd116"/><path d="M-4-4L5 0-4 4z" fill="#000"/></g></svg>' +
          '<div style="position:relative;padding:16px 18px" class="r sb"><div class="r" style="gap:12px"><div class="b" style="width:56px;height:56px;background:linear-gradient(135deg,#f59e0b,#7c3aed);font-size:18px">OK</div><div class="col" style="gap:5px"><span class="r" style="gap:8px"><b style="font-size:19px">' + d.name + '</b><span style="color:#fcd116;font-weight:600">★ ' + d.rating + '</span></span><span class="g" style="font-size:12px">' + d.dest + '</span></div></div><b class="n eta" style="font-size:16px;align-self:flex-start">' + d.etaMin + ' min</b></div>' +
          '<button type="button" class="b" style="position:absolute;right:16px;bottom:14px;width:46px;height:46px;background:#111c">' + I$('x', 20) + '</button></div>';
      },
      i: (e: any, d: any, { ev, dismiss }: any) => {
        const rt = e.querySelector('.rt');
        const rd = e.querySelector('.rd');
        const L = rt.getTotalLength();
        const eta = e.querySelector('.eta');
        rt.style.strokeDasharray = String(L);
        let p = 0;
        ev(() => {
          p = Math.min(1, p + 0.0016);
          const a = rt.getPointAtLength(L * p);
          const b = rt.getPointAtLength(Math.min(L, L * p + 2));
          rd.setAttribute('transform', 'translate(' + a.x + ' ' + a.y + ') rotate(' + (Math.atan2(b.y - a.y, b.x - a.x) * 57.3) + ')');
          rt.style.strokeDashoffset = String(-L * p);
          const m = Math.ceil((1 - p) * d.etaMin);
          const t = p >= 1 ? 'Arrived' : m + ' min';
          if (eta.textContent !== t) {
            eta.textContent = t;
            pop(eta);
          }
        }, 40);
        e.querySelector('button').onclick = () => dismiss();
      },
    },
  ];
}

export interface IslandRideProps {
  fullViewport?: boolean;
}

export function IslandRide({ fullViewport = true }: IslandRideProps) {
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
      views: createRideViews(),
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
        aria-label="Dynamic Island Ride Tracker"
      />
    </div>
  );
}

export default IslandRide;
