import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "name": "Maya",
  "streak": 12,
  "ends": 11520,
  "photos": [
    {
      "c": [
        "#fdba74",
        "#e11d48"
      ]
    },
    {
      "c": [
        "#7dd3fc",
        "#4338ca"
      ]
    },
    {
      "c": [
        "#86efac",
        "#0f766e"
      ]
    },
    {
      "c": [
        "#f0abfc",
        "#7e22ce"
      ]
    },
    {
      "c": [
        "#fde68a",
        "#ea580c"
      ]
    }
  ]
};

function createStreakViews(): IslandView[] {
  let ST: any = null;
  const st0 = (d: any) => (ST = ST || { n: d.streak, left: d.ends, name: d.name, sent: 0, busy: 0 });
  const hm = (s: any) => Math.floor(s / 3600) + 'h ' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + 'm';
  const ph = (c: any, i: any) =>
    'background:radial-gradient(circle at ' + (66 + (i % 3) * 6) + '% ' + (26 + (i % 2) * 6) + '%,#fffc 0 8%,transparent 9%),linear-gradient(165deg,' + c[0] + ',' + c[1] + ')';
  const stTick = (e: any, d: any, { ev }: any) => {
    const u = () =>
      e.querySelectorAll('.lf').forEach((n: any) => {
        const t = (n.dataset.p || '') + (ST.sent ? 'Streak kept' : hm(ST.left) + ' left');
        if (n.textContent !== t) n.textContent = t;
      });
    u();
    e.querySelectorAll('.sn').forEach((n: any) => {
      n._v = ST.n;
      n.textContent = ST.n;
    });
    ev(() => {
      ST.left--;
      u();
    }, 1000);
  };
  return [
    {
      c: 1,
      s: [240, 42, 21],
      h: (d: any) => {
        st0(d);
        return '<div class="p cp"><span class="r" style="gap:7px;color:#ff9f0a">' + I$('flame', 20, 'currentColor') + '<b class="n sn" style="font-size:16px;color:#fff"></b></span><i class="nt"></i><span class="g n lf" style="font-size:12px;font-weight:600"></span></div>';
      },
      i: stTick,
    },
    {
      s: [372, 0, 40],
      h: (d: any) => {
        st0(d);
        return '<div class="p"><div class="r sb"><div class="r" style="gap:12px"><div class="b" style="width:46px;height:46px;background:linear-gradient(135deg,#ffb340,#ff453a);color:#fff">' + I$('flame', 22, 'currentColor') + '</div><div class="col" style="gap:5px"><b style="font-size:17px">Keep your streak</b><span class="g lf" data-p="with ' + d.name + ' · " style="font-size:12px"></span></div></div><div class="col" style="align-items:flex-end"><b class="n sn" style="font-size:32px;line-height:1"></b><span class="g" style="font-size:10px;margin-top:4px;letter-spacing:.1em">DAYS</span></div></div>' +
          '<div class="sc">' + d.photos.map((p: any, i: any) => '<button type="button" class="b th' + (i ? '' : ' sel') + '" style="' + ph(p.c, i) + '"></button>').join('') + '</div>' +
          '<button type="button" class="b sb_" style="width:100%;height:50px;border-radius:17px;margin-top:6px;background:' + (ST.sent ? '#32d74b' : '#fff') + ';color:#000;font-size:15px"><i class="fl"></i><span class="bt" style="position:relative">' + (ST.sent ? 'Streak kept' : 'Send to ' + d.name) + '</span></button></div>';
      },
      i: (e: any, d: any, helpers: any) => {
        stTick(e, d, helpers);
        const sc = e.querySelector('.sc');
        const th = [...e.querySelectorAll('.th')];
        const sb = e.querySelector('.sb_');
        const fl = e.querySelector('.fl');
        const bt = e.querySelector('.bt');
        th.forEach((b: any) => {
          b.onclick = () => {
            th.forEach((x: any) => x.classList.toggle('sel', x === b));
            sc.scrollTo({ left: b.offsetLeft - (sc.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
          };
        });
        sb.onclick = () => {
          if (ST.busy || ST.sent) return;
          ST.busy = 1;
          swap(bt, 'Sending');
          fl.style.transition = 'width 1.1s cubic-bezier(.6,0,.2,1)';
          fl.style.width = '100%';
          setTimeout(() => {
            ST.busy = 0;
            ST.sent = 1;
            ST.n++;
            e.querySelectorAll('.sn').forEach((n: any) => cnt(n, ST.n, Math.round, 600));
            sb.style.background = '#32d74b';
            fl.style.opacity = '0';
            bt.innerHTML = '<span class="lab r" style="gap:8px">' + I$('chk', 18) + 'Streak kept</span>';
            pop(sb);
            e.querySelectorAll('.lf').forEach((n: any) => {
              n.textContent = (n.dataset.p || '') + 'Streak kept';
            });
          }, 1200);
        };
      },
    },
  ];
}

export interface IslandStreakProps {
  fullViewport?: boolean;
}

export function IslandStreak({ fullViewport = true }: IslandStreakProps) {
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
      views: createStreakViews(),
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
        aria-label="Dynamic Island Streak"
      />
    </div>
  );
}

export default IslandStreak;
