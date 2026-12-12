import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "music": {
    "title": "Final Form",
    "artist": "Everything Everything",
    "dur": 214
  },
  "call": {
    "name": "Cassie Evans",
    "sub": "Incoming Call"
  },
  "msg": {
    "name": "Linda",
    "text": "Hello Bezi, How Are You?"
  },
  "chg": {
    "from": 68,
    "to": 70
  }
};

function createLiveActivitiesViews(): IslandView[] {
  return [
    {
      s: [372, 138, 38],
      h: (d: any) =>
        '<div class="p"><div style="text-align:center"><b style="font-size:17px">' + d.music.title + '</b><div class="g" style="font-size:12px;margin-top:4px">' + d.music.artist + '</div></div>' +
        '<div class="r" style="justify-content:center;gap:22px;margin-top:10px"><span class="g b" style="background:none;width:34px;height:34px">' + I$('prev', 16) + '</span><button type="button" class="b pp" style="width:50px;height:50px;background:none;box-shadow:inset 0 0 0 2px #444">' + I$('pause', 20) + '</button><span class="g b" style="background:none;width:34px;height:34px">' + I$('next', 16) + '</span></div>' +
        '<div class="trk" style="margin-top:12px"><i class="pg" style="width:0;background:linear-gradient(90deg,#e9a8ff,#7c6cf5)"></i></div></div>',
      i: (e: any, d: any, { ev }) => {
        let t = 88;
        let run = 1;
        const pg = e.querySelector('.pg');
        setTimeout(() => (pg.style.width = (t / d.music.dur) * 100 + '%'), 200);
        ev(() => {
          if (run) {
            t += 1;
            pg.style.width = (t / d.music.dur) * 100 + '%';
          }
        }, 1000);
        e.querySelector('.pp').onclick = (ev2: any) => {
          run = !run;
          const b = ev2.currentTarget;
          b.innerHTML = I$(run ? 'pause' : 'play', 20);
          pop(b: any);
        };
      },
    },
    {
      s: [372, 76, 38],
      h: (d: any) =>
        '<div class="p cp" style="padding:0 14px"><button type="button" class="b red x" style="width:50px;height:50px">' + I$('ph', 22) + '</button><div style="text-align:center"><b style="font-size:17px">' + d.call.name + '</b><div class="g st" style="font-size:12px;margin-top:4px">' + d.call.sub + '</div></div><button type="button" class="b grn ok" style="width:50px;height:50px">' + I$('ph', 22) + '</button></div>',
      i: (e: any, d: any, { ev, go }) => {
        const st = e.querySelector('.st');
        const ok = e.querySelector('.ok');
        e.querySelector('.x').onclick = () => go(2, true);
        ok.onclick = () => {
          ok.style.transform = 'scale(0)';
          ok.style.width = '0';
          let s = 0;
          swap(st, 'Connected · 0:00');
          st.style.color = '#32d74b';
          ev(() => {
            s++;
            st.textContent = 'Connected · ' + mmss(s: any);
          }, 1000);
        };
      },
    },
    {
      s: [372, 76, 38],
      h: (d: any) =>
        '<div class="p cp" style="padding:0 16px"><div class="r" style="gap:12px"><div style="position:relative"><div class="b" style="width:50px;height:50px;background:linear-gradient(135deg,#f9a8d4,#9333ea);font-size:19px">L</div><div style="position:absolute;right:-3px;bottom:-3px;width:18px;height:18px;border-radius:6px;background:linear-gradient(45deg,#f59e0b,#db2777,#7c3aed);border:2px solid #000"></div></div><div class="col" style="gap:4px"><b style="font-size:17px">' + d.msg.name + '</b><span class="g" style="font-size:12px">' + d.msg.text + '</span></div></div>' +
        '<div class="col" style="gap:10px;align-items:center"><button type="button" class="b hrt" style="width:26px;height:20px;background:none;color:#8e8e93">' + I$('heart', 18) + '</button><button type="button" class="b" style="width:26px;height:20px;background:none;color:#8e8e93">' + I$('reply', 18) + '</button></div></div>',
      i: (e: any) => {
        const h = e.querySelector('.hrt');
        h.onclick = () => {
          const on = h.classList.toggle('lk');
          h.style.color = on ? '#ff375f' : '#8e8e93';
          h.innerHTML = I$('heart', 18, on ? '#ff375f' : 'none');
          pop(h);
        };
      },
    },
    {
      c: 1,
      s: [200, 38, 19],
      h: () =>
        '<div class="p cp"><span style="font-size:12px;font-weight:600">Charging</span><i class="nt"></i><span class="r n" style="gap:5px;color:#32d74b;font-size:12px;font-weight:700"><span class="pc">0</span><span style="width:24px;height:12px;border:1.5px solid #32d74b;border-radius:4px;padding:1.5px;display:block"><i class="bt" style="display:block;height:100%;width:0;background:#32d74b;border-radius:2px;transition:width 1s cubic-bezier(.34,1.5,.64,1)"></i></span></span></div>',
      i: (e: any, d: any, { ev }) => {
        const pc = e.querySelector('.pc');
        const bt = e.querySelector('.bt');
        let p = d.chg.from;
        const u = () => {
          cnt(pc, p, (v: number) => Math.round(v: number) + '%', 600);
          bt.style.width = p + '%';
        };
        setTimeout(u, 150);
        ev(() => {
          if (p < 100) {
            p++;
            u();
          }
        }, 2200);
      },
    },
  ];
}

export interface IslandLiveActivitiesProps {
  fullViewport?: boolean;
}

export function IslandLiveActivities({ fullViewport = true }: IslandLiveActivitiesProps) {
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
      views: createLiveActivitiesViews(),
      data: DATA,
      auto: false,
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
        aria-label="Dynamic Island Live Activities"
      />
    </div>
  );
}

export default IslandLiveActivities;
