import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "sub": "Deep and slow breathing",
  "phases": [
    "Exhale",
    "Inhale"
  ],
  "secs": 4,
  "total": 245
};

function createBreathingViews(): IslandView[] {
  return [
    {
      c: 1,
      s: [210, 38, 19],
      h: () =>
        '<div class="p cp"><span style="color:#e4f77a">' + I$('wind', 18) + '</span><i class="nt"></i><b class="n" style="color:#e4f77a;font-size:14px">4:12</b></div>',
    },
    {
      s: [372, 184, 40],
      h: (d: any) =>
        '<div class="p" style="--mc:#c6f21b"><div class="glow" style="bottom:-62px;height:100px;opacity:.9;animation:none;transform:scale(1,.6);transition:transform 4s cubic-bezier(.45,0,.55,1)"></div>' +
        '<div style="color:#8a9a5a;font-size:13px">' + d.sub + '</div><div class="r sb" style="margin-top:2px;color:#f2f9c8"><b class="ph" style="font-size:36px;letter-spacing:-1px"></b><b class="n tm" style="font-size:44px;letter-spacing:-1px">0:00</b></div>' +
        '<div class="r" style="gap:10px;margin-top:14px;position:relative">' + ['x', 'pause', 'pods'].map((k: string) => '<button type="button" class="b" data-k="' + k + '" style="flex:1;height:48px;background:#1e2a14cc;color:#f2f9c8;border-radius:18px">' + I$(k, 20) + '</button>').join('') + '</div></div>',
      i: (e: any, d: any, { ev, dismiss }) => {
        let t = d.total;
        let k = 0;
        let pa = 0;
        const ph = e.querySelector('.ph');
        const tm = e.querySelector('.tm');
        const gl = e.querySelector('.glow');
        const set = () => {
          const n = d.phases[k % 2];
          swap(ph, n);
          gl.style.transform = n === 'Inhale' ? 'scale(1.05,1.9)' : 'scale(1,.6)';
          k++;
        };
        set();
        tm.textContent = mmss(t: number);
        ev(() => {
          if (pa) return;
          t--;
          tm.textContent = mmss(t: number);
          if ((d.total - t) % d.secs === 0) set();
        }, 1000);
        e.querySelectorAll('.b').forEach((b: any) => {
          b.onclick = () => {
            const q = b.dataset.k;
            if (q === 'x') dismiss();
            else if (q === 'pause') {
              pa = !pa;
              b.innerHTML = I$(pa ? 'play' : 'pause', 20);
              pop(b: any);
              gl.style.opacity = pa ? '0.35' : '0.9';
            } else {
              b.classList.toggle('on');
              pop(b: any);
            }
          };
        });
      },
    },
  ];
}

export interface IslandBreathingProps {
  fullViewport?: boolean;
}

export function IslandBreathing({ fullViewport = true }: IslandBreathingProps) {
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
      views: createBreathingViews(),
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
        aria-label="Dynamic Island Breathing"
      />
    </div>
  );
}

export default IslandBreathing;
