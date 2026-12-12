import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "project": "acme-web",
  "win": "Last 24h",
  "warn": 15,
  "crit": 35,
  "hourly": [
    1,
    0,
    0,
    2,
    1,
    0,
    0,
    0,
    1,
    0,
    1,
    2,
    0,
    0,
    1,
    0,
    0,
    2,
    1,
    0,
    0,
    0,
    0,
    0
  ],
  "moods": {
    "safe": {
      "label": "All clear · error rate nominal",
      "c": "#22c55e",
      "m": [
        19,
        25
      ]
    },
    "warn": {
      "label": "Elevated · keep an eye on it",
      "c": "#f59e0b",
      "m": [
        21,
        21
      ]
    },
    "crit": {
      "label": "Incident · errors spiking",
      "c": "#ef4444",
      "m": [
        25,
        16
      ]
    }
  }
};

function createErrorLogViews(): IslandView[] {
  let E = null;
  const moodOf = () => (E.count >= E.crit ? 'crit' : E.count >= E.warn ? 'warn' : 'safe');
  function eSync(r: any) {
    E.count = E.hourly.reduce((a: number, b: number) => a + b, 0);
    const k = moodOf();
    const M = E.moods[k];
    const mx = Math.max(4, ...E.hourly);
    r.style.setProperty('--mc', M.c);
    r.querySelectorAll('.n').forEach((n: any) => cnt(n, E.count, Math.round, 800));
    r.querySelectorAll('.st').forEach((s: any) => {
      if (s._k !== k) {
        s._k = k;
        swap(s, M.label);
      }
    });
    r.querySelectorAll('.bars i').forEach((b: any, i: number) => {
      b.style.height = Math.max(8, (E.hourly[i] / mx) * 100) + '%';
    });
    r.querySelectorAll('.mo').forEach((p: any) => {
      const a = p._m || [19, 25];
      const b = M.m;
      tw(0, 1, 900, (t: number) => {
        const y = a.map((v: number, i: number) => v + (b[i] - v) * t);
        p.setAttribute('d', 'M9 ' + y[0] + ' Q16 ' + y[1] + ' 23 ' + y[0]);
        p._m = y;
      }, ez.elastic);
    });
  }
  function eIni(e: any, d: any, { ev }) {
    if (!E) E = { ...d, hourly: [...d.hourly] };
    ev(() => {
      if (Math.random() < 0.5) {
        E.hourly[23] += 1 + ((Math.random() * 2) | 0);
        eSync(e: any);
      }
    }, 2600);
    eSync(e: any);
  }
  return [
    {
      c: 1,
      s: [230, 42, 21],
      h: (d: any) => {
        if (!E) E = { ...d, hourly: [...d.hourly] };
        return '<div class="p cp mood"><span class="r" style="gap:8px"><span>' + I$('tri', 16) + '</span><b class="n" style="font-size:15px">0</b></span><i class="nt"></i>' + face(26) + '</div>';
      },
      i: eIni,
    },
    {
      s: [372, 214, 38],
      h: (d: any) =>
        '<div class="p mood"><div class="glow"></div><div class="r sb"><span class="tag">WIDGET</span><span class="g" style="font-size:12px">' + I$('tri', 10) + ' ' + d.project + ' · ' + d.win + '</span></div>' +
        '<div class="r sb" style="margin-top:12px"><div class="col" style="gap:6px"><div class="r" style="align-items:baseline;gap:8px"><b class="n" style="font-size:58px;letter-spacing:-2px;line-height:1">0</b><span class="g">errors today</span></div><div class="st" style="font-size:13px;color:#d4d4d8;min-height:15px"></div></div>' + face(70) + '</div>' +
        '<div class="bars" style="margin-top:12px">' + d.hourly.map((_: any, i: number) => '<i style="--i:' + i + '"></i>').join('') + '</div>' +
        '<div class="r" style="gap:8px;margin-top:12px;position:relative"><button type="button" class="b" style="flex:1;height:38px" data-a="spike">Spike +</button><button type="button" class="b on" style="flex:1;height:38px" data-a="fix">Resolve</button></div></div>',
      i: (e, d, helpers) => {
        eIni(e, d, helpers);
        e.querySelectorAll('[data-a]').forEach((b: any) => {
          b.onclick = () => {
            if (b.dataset.a === 'spike') E.hourly[23] += 8 + ((Math.random() * 7) | 0);
            else for (let i = 23; i > 15; i--) E.hourly[i] = 0;
            eSync(e: any);
          };
        });
      },
    },
  ];
}

export interface IslandErrorLogProps {
  fullViewport?: boolean;
}

export function IslandErrorLog({ fullViewport = true }: IslandErrorLogProps) {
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
      views: createErrorLogViews(),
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
        aria-label="Dynamic Island Error Log"
      />
    </div>
  );
}

export default IslandErrorLog;
