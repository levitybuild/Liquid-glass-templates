import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "btc": {
    "price": 62635.41,
    "chg": 2.28,
    "spark": [
      40,
      42,
      41,
      44,
      43,
      47,
      45,
      46,
      50,
      48,
      49,
      53,
      51,
      55,
      52,
      54,
      58,
      56,
      57,
      61,
      59,
      62,
      60,
      64,
      63,
      66,
      65,
      69,
      67,
      70,
      72,
      69,
      73,
      71,
      75,
      78
    ]
  },
  "tesla": {
    "eta": "1hr 30 min",
    "pct": 75
  },
  "match": {
    "a": "PSG",
    "b": "ARS",
    "ca": "#1e3a8a",
    "cb": "#dc2626",
    "name": "UEFA Champions League",
    "when": "SAT, MAY 30 · 17:00"
  }
};

function createWidgetsViews(): IslandView[] {
  const spark = (a: number[], w = 340, h = 62) => {
    const mn = Math.min(...a);
    const mx = Math.max(...a);
    return a
      .map(
        (v: number, i: number) =>
          (i ? 'L' : 'M') +
          ((i / (a.length - 1)) * w).toFixed(1) +
          ' ' +
          (h - ((v - mn) / (mx - mn || 1)) * (h - 6) - 3).toFixed(1),
      )
      .join('');
  };
  return [
    {
      s: [372, 176, 36],
      h: (d: any) =>
        '<div class="p"><div class="r" style="gap:10px"><div class="b" style="width:34px;height:34px;background:#f7931a;font-size:18px">₿</div><span class="g">BTC</span><span class="b" style="margin-left:auto;background:#16c75a;color:#031;padding:3px 9px;font-size:12px;font-weight:700">+' + d.btc.chg + '%</span></div>' +
        '<div class="r sb" style="margin-top:2px"><b class="n pr" style="font-size:26px;letter-spacing:-.5px">$0</b></div>' +
        '<svg viewBox="0 0 340 62" width="100%" height="56" style="margin-top:4px;overflow:visible"><path class="sk" d="' + spark(d.btc.spark) + '" fill="none" stroke="#22e37a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="transition:stroke-dashoffset 1.6s cubic-bezier(.5,0,.2,1)"/></svg>' +
        '<div class="r" style="gap:8px;margin-top:6px"><button type="button" class="b" style="flex:1;height:36px;border-radius:14px">Send</button><button type="button" class="b" style="flex:1;height:36px;border-radius:14px;background:#a99cf5;color:#000">Receive</button></div></div>',
      i: (e: any, d: any, { ev }) => {
        const pr = e.querySelector('.pr');
        const sk = e.querySelector('.sk');
        const a = [...d.btc.spark];
        let p = d.btc.price;
        const f = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        cnt(pr, p, f, 1300);
        setTimeout(() => (sk.style.strokeDashoffset = '0'), 120);
        ev(() => {
          const dl = (Math.random() - 0.42) * 60;
          p += dl;
          a.push(a[a.length - 1] + (Math.random() - 0.45) * 2.5);
          a.shift();
          sk.style.transition = 'none';
          sk.setAttribute('d', spark(a: any));
          cnt(pr, p, f, 500);
        }, 1500);
      },
    },
    {
      s: [372, 176, 36],
      h: (d: any) =>
        '<div class="p"><div class="r sb"><b style="color:#e31937;font-size:22px">T</b><span class="r" style="gap:6px;color:#32d74b;font-weight:700"><b class="n pc">0%</b>' + S('<rect x="2" y="7" width="17" height="10" rx="2.5"/><path d="M22 11v2"/><rect x="4.5" y="9.5" width="9" height="5" rx="1" fill="currentColor"/>', 20) + '</span></div>' +
        '<div style="margin-top:-18px"><b style="font-size:14px">' + d.tesla.eta + '</b><div class="g" style="font-size:10px;margin-top:2px">Time until full charge</div></div>' +
        '<svg viewBox="0 0 280 80" width="210" height="62" style="display:block;margin:-6px auto 0"><path d="M14 62L64 34 196 18 262 48 270 62z" fill="#8b9096"/><path d="M64 34L196 18 262 48H40z" fill="#c8ccd0" opacity=".5"/><circle cx="70" cy="62" r="14" fill="#111"/><circle cx="214" cy="62" r="14" fill="#111"/></svg>' +
        '<div class="r" style="justify-content:center;gap:26px;color:#fff">' + ['lock', 'fan', 'ring', 'car'].map((k: string) => '<button type="button" class="b" style="width:34px;height:30px;background:none;border-radius:10px">' + I$(k, 20) + '</button>').join('') + '</div></div>',
      i: (e: any, d: any) => {
        cnt(e.querySelector('.pc'), d.tesla.pct, (v: number) => Math.round(v: number) + '%', 1300);
        e.querySelectorAll('.b').forEach((b: any) => {
          b.onclick = () => {
            b.classList.toggle('on');
            b.style.background = b.classList.contains('on') ? '#fff' : 'none';
            b.style.color = b.classList.contains('on') ? '#000' : '#fff';
          };
        });
      },
    },
    {
      s: [372, 176, 36],
      h: (d: any) =>
        '<div class="p" style="background:radial-gradient(120% 60% at 50% 125%,#1d4ed8 0,transparent 70%)"><div class="r sb" style="padding:0 6px"><div class="col" style="align-items:center;gap:6px;width:80px"><div class="b" style="width:40px;height:40px;background:' + d.match.ca + ';font-size:11px;font-weight:800">' + d.match.a + '</div><span style="font-size:11px;text-align:center">Paris Saint-Germain</span></div>' +
        '<div class="col" style="align-items:center;gap:4px"><span style="color:#cfd4ff">' + S('<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4v1a3 3 0 003 3M16 6h4v1a3 3 0 01-3 3M12 13v4M8 20h8"/>', 30) + '</span><b style="font-size:12px">' + d.match.name + '</b></div>' +
        '<div class="col" style="align-items:center;gap:6px;width:80px"><div class="b" style="width:40px;height:40px;background:' + d.match.cb + ';font-size:11px;font-weight:800">' + d.match.b + '</div><span style="font-size:11px">Arsenal F.C.</span></div></div>' +
        '<div class="g" style="text-align:center;font-size:10px;margin:8px 0">' + d.match.when + '</div>' +
        '<div class="r" style="gap:8px;position:relative"><button type="button" class="b mt" style="flex:1;height:34px;border-radius:14px;background:#0008">News</button><button type="button" class="b mt on" style="flex:1;height:34px;border-radius:14px">Buy Ticket</button></div></div>',
      i: (e: any) => {
        const m = e.querySelectorAll('.mt');
        m.forEach((b: any) => {
          b.onclick = () => {
            m.forEach((x: any) => {
              x.classList.toggle('on', x === b);
              x.style.background = x === b ? '#fff' : '#0008';
            });
            pop(b: any);
          };
        });
      },
    },
  ];
}

export interface IslandWidgetsProps {
  fullViewport?: boolean;
}

export function IslandWidgets({ fullViewport = true }: IslandWidgetsProps) {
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
      views: createWidgetsViews(),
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
        aria-label="Dynamic Island Widgets"
      />
    </div>
  );
}

export default IslandWidgets;
