import { useEffect, useId, useRef } from 'react';
import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw, type IslandView } from './effect';
import './effect.css';

const DATA = {
  "amount": 12345,
  "account": "My account",
  "week": [
    0.7,
    0.85,
    0.68,
    0.12,
    0,
    0,
    0.42
  ],
  "days": [
    "Mo",
    "Tu",
    "We",
    "Th",
    "Fr",
    "Sa",
    "Su"
  ],
  "people": [
    {
      "n": "Kofi",
      "c": [
        "#f87171",
        "#b91c1c"
      ]
    },
    {
      "n": "Marc",
      "c": [
        "#9ca3af",
        "#4b5563"
      ]
    },
    {
      "n": "Elin",
      "c": [
        "#fbbf24",
        "#d97706"
      ]
    },
    {
      "n": "Zuri",
      "c": [
        "#facc15",
        "#ea580c"
      ]
    },
    {
      "n": "Pia",
      "c": [
        "#f472b6",
        "#be185d"
      ]
    }
  ],
  "send": 50
};

function createPaymentsViews(): IslandView[] {
  const eur = (n: any) => Math.round(n).toLocaleString('de-DE') + ' €';
  const logo = (z: any) =>
    '<div style="width:' + z + 'px;height:' + z + 'px;border-radius:50%;background:#1d3fbb;display:grid;place-items:center;font:italic 800 ' + (z * 0.5) + 'px serif;flex:none">P</div>';
  let PAY: any = null;
  return [
    {
      c: 1,
      s: [300, 46, 23],
      h: (d: any) =>
        '<div class="p cp"><span class="r" style="gap:9px">' + logo(28) + '<b class="n am" style="font-size:15px">0</b></span><i class="nt"></i><span class="r" style="gap:8px"><span class="g">→</span><b style="font-size:14px">' + d.account + '</b></span></div>',
      i: (e: any, d: any) => cnt(e.querySelector('.am'), d.amount, eur),
    },
    {
      s: [372, 322, 40],
      h: (d: any) =>
        '<div class="p"><div class="r sb">' + logo(46) + '<div class="col" style="margin-left:10px;gap:3px"><span class="g" style="font-size:9px;letter-spacing:.1em">RECEIVED</span><b class="n am" style="font-size:17px">0</b></div><div class="dl"><i></i></div><div class="col" style="text-align:right;gap:3px"><span class="g" style="font-size:9px;letter-spacing:.1em">TO</span><b style="font-size:17px">' + d.account + '</b></div></div>' +
        '<div class="sl">Weekly flow</div><div class="wk">' + d.days.map((x: any, i: any) => '<div><div class="tk"><i data-i="' + i + '"></i></div>' + x + '</div>').join('') + '</div>' +
        '<div class="sl fp">Fast Pay</div><div class="r sb">' + d.people.map((p: any, i: any) => '<button type="button" class="b av" data-i="' + i + '" style="background:linear-gradient(135deg,' + p.c[0] + ',' + p.c[1] + ')">' + p.n[0] + '</button>').join('') + '</div></div>',
      i: (e: any, d: any) => {
        PAY = [...d.week];
        const am = e.querySelector('.am');
        let tot = d.amount;
        cnt(am, tot, eur, 1400);
        const fill = () =>
          e.querySelectorAll('.tk i').forEach((f: any) => {
            f.style.height = PAY[Number(f.dataset.i)] * 100 + '%';
          });
        setTimeout(() => {
          e.querySelectorAll('.tk i').forEach((f: any, i: any) => setTimeout(() => (f.style.height = PAY[i] * 100 + '%'), i * 70));
        }, 150);
        e.querySelectorAll('.av').forEach((b: any) => {
          b.onclick = () => {
            tot -= d.send;
            PAY[3] = Math.min(1, PAY[3] + 0.12);
            fill();
            cnt(am, tot, eur, 700);
            const l = e.querySelector('.fp');
            swap(l, '✓ Sent ' + d.send + ' € to ' + d.people[Number(b.dataset.i)].n);
            clearTimeout(l._t);
            l._t = setTimeout(() => swap(l, 'Fast Pay'), 1800);
          };
        });
      },
    },
  ];
}

export interface IslandPaymentsProps {
  fullViewport?: boolean;
}

export function IslandPayments({ fullViewport = true }: IslandPaymentsProps) {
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
      views: createPaymentsViews(),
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
        aria-label="Dynamic Island Payments"
      />
    </div>
  );
}

export default IslandPayments;
