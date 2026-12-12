import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "tracks": [
    {
      "t": "Midnight Static",
      "a": "Aria Vale",
      "d": 214,
      "c": [
        "#ff6a88",
        "#5b3cc4"
      ]
    },
    {
      "t": "Glass Hours",
      "a": "Noor & The Tides",
      "d": 187,
      "c": [
        "#38bdf8",
        "#1e3a8a"
      ]
    },
    {
      "t": "Golden Fall",
      "a": "Kestrel",
      "d": 241,
      "c": [
        "#fbbf24",
        "#b45309"
      ]
    }
  ]
};

function createMusicViews(): IslandView[] {
  const MU: any = { i: 0, t: 62, run: true };
  const eqH = () => '<span class="eq' + (MU.run ? '' : ' ps') + '"><i></i><i></i><i></i><i></i></span>';
  const art = (c: any) =>
    'background:radial-gradient(circle at 28% 22%,#fff6 0,transparent 46%),linear-gradient(135deg,' + c[0] + ',' + c[1] + ')';
  return [
    {
      c: 1,
      s: [220, 42, 21],
      h: (d: any) =>
        '<div class="p cp"><div style="width:26px;height:26px;border-radius:8px;' + art(d.tracks[MU.i].c) + '"></div><i class="nt"></i>' + eqH() + '</div>',
    },
    {
      s: [372, 0, 40],
      h: (d: any) => {
        const k = d.tracks[MU.i];
        return '<div class="p mood" style="--mc:' + k.c[0] + '"><div class="glow" style="opacity:.28;animation:none;height:90px"></div>' +
          '<div class="r" style="gap:14px;position:relative"><div class="art" style="width:64px;height:64px;border-radius:16px;flex:none;box-shadow:0 8px 24px ' + k.c[1] + '66;' + art(k.c) + '"></div><div class="col" style="flex:1;min-width:0;gap:5px"><b class="ti" style="font-size:18px;letter-spacing:-.2px">' + k.t + '</b><span class="g ar" style="font-size:13px">' + k.a + '</span></div>' + eqH() + '</div>' +
          '<div style="margin-top:18px;position:relative"><div class="trk sk2" style="height:6px"><i class="pg" style="background:#fff;width:0;transition:width .25s linear"><u class="kn"></u></i></div><div class="r sb n g" style="font-size:11px;margin-top:9px"><span class="t0">0:00</span><span class="t1">-0:00</span></div></div>' +
          '<div class="r sb" style="padding:4px 6px 0;position:relative"><button type="button" class="b hr" style="width:40px;height:40px;background:none;color:#8e8e93">' + I$('heart', 20) + '</button><button type="button" class="b pv" style="width:46px;height:46px;background:none">' + I$('prev', 22, 'currentColor') + '</button><button type="button" class="b pp" style="width:60px;height:60px;background:#fff;color:#000">' + I$(MU.run ? 'pause' : 'play', 24, 'currentColor') + '</button><button type="button" class="b nx" style="width:46px;height:46px;background:none">' + I$('next', 22, 'currentColor') + '</button><button type="button" class="b rp" style="width:40px;height:40px;background:none;color:#8e8e93">' + I$('rep', 20) + '</button></div></div>';
      },
      i: (e: any, d: any, { ev }: any) => {
        const T = d.tracks;
        const r = e.firstChild;
        const pg = e.querySelector('.pg');
        const t0 = e.querySelector('.t0');
        const t1 = e.querySelector('.t1');
        const tr = e.querySelector('.trk');
        const ui = () => {
          const k = T[MU.i];
          pg.style.width = (MU.t / k.d) * 100 + '%';
          t0.textContent = mmss(MU.t);
          t1.textContent = '-' + mmss(k.d - MU.t);
        };
        const load = (n: any) => {
          MU.i = (MU.i + n + T.length) % T.length;
          MU.t = 0;
          const k = T[MU.i];
          const a = e.querySelector('.art');
          r.style.setProperty('--mc', k.c[0]);
          a.style.cssText = 'width:64px;height:64px;border-radius:16px;flex:none;box-shadow:0 8px 24px ' + k.c[1] + '66;' + art(k.c);
          pop(a);
          swap(e.querySelector('.ti'), k.t);
          swap(e.querySelector('.ar'), k.a);
          ui();
        };
        ui();
        ev(() => {
          if (MU.run) {
            MU.t += 0.25;
            if (MU.t >= T[MU.i].d) load(1);
            else ui();
          }
        }, 250);
        tr.onclick = (x: any) => {
          x.stopPropagation();
          const b = tr.getBoundingClientRect();
          MU.t = Math.max(0, Math.min(1, (x.clientX - b.left) / b.width)) * T[MU.i].d;
          ui();
        };
        const q = (s: any) => e.querySelector(s);
        q('.pp').onclick = () => {
          MU.run = !MU.run;
          q('.pp').innerHTML = I$(MU.run ? 'pause' : 'play', 24, 'currentColor');
          pop(q('.pp'));
          e.querySelectorAll('.eq').forEach((x: any) => x.classList.toggle('ps', !MU.run));
        };
        q('.nx').onclick = () => load(1);
        q('.pv').onclick = () => {
          if (MU.t > 3) {
            MU.t = 0;
            ui();
          } else load(-1);
        };
        q('.hr').onclick = () => {
          const h = q('.hr');
          const on = h.classList.toggle('lk');
          h.style.color = on ? '#ff375f' : '#8e8e93';
          h.innerHTML = I$('heart', 20, on ? '#ff375f' : 'none');
          pop(h);
        };
        q('.rp').onclick = () => {
          const h = q('.rp');
          h.classList.toggle('lk');
          h.style.color = h.classList.contains('lk') ? '#fff' : '#8e8e93';
          pop(h);
        };
      },
    },
  ];
}

export interface IslandMusicProps {
  fullViewport?: boolean;
}

export function IslandMusic({ fullViewport = true }: IslandMusicProps) {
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
      views: createMusicViews(),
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
        aria-label="Dynamic Island Music Player"
      />
    </div>
  );
}

export default IslandMusic;
