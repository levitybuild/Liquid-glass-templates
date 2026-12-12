import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw } from './effect.js';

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

function createErrorLogViews() {
  let E = null;
  const moodOf = () => (E.count >= E.crit ? 'crit' : E.count >= E.warn ? 'warn' : 'safe');
  function eSync(r) {
    E.count = E.hourly.reduce((a, b) => a + b, 0);
    const k = moodOf();
    const M = E.moods[k];
    const mx = Math.max(4, ...E.hourly);
    r.style.setProperty('--mc', M.c);
    r.querySelectorAll('.n').forEach((n) => cnt(n, E.count, Math.round, 800));
    r.querySelectorAll('.st').forEach((s) => {
      if (s._k !== k) {
        s._k = k;
        swap(s, M.label);
      }
    });
    r.querySelectorAll('.bars i').forEach((b, i) => {
      b.style.height = Math.max(8, (E.hourly[i] / mx) * 100) + '%';
    });
    r.querySelectorAll('.mo').forEach((p) => {
      const a = p._m || [19, 25];
      const b = M.m;
      tw(0, 1, 900, (t) => {
        const y = a.map((v, i) => v + (b[i] - v) * t);
        p.setAttribute('d', 'M9 ' + y[0] + ' Q16 ' + y[1] + ' 23 ' + y[0]);
        p._m = y;
      }, ez.elastic);
    });
  }
  function eIni(e, d, { ev }) {
    if (!E) E = { ...d, hourly: [...d.hourly] };
    ev(() => {
      if (Math.random() < 0.5) {
        E.hourly[23] += 1 + ((Math.random() * 2) | 0);
        eSync(e);
      }
    }, 2600);
    eSync(e);
  }
  return [
    {
      c: 1,
      s: [230, 42, 21],
      h: (d) => {
        if (!E) E = { ...d, hourly: [...d.hourly] };
        return '<div class="p cp mood"><span class="r" style="gap:8px"><span>' + I$('tri', 16) + '</span><b class="n" style="font-size:15px">0</b></span><i class="nt"></i>' + face(26) + '</div>';
      },
      i: eIni,
    },
    {
      s: [372, 214, 38],
      h: (d) =>
        '<div class="p mood"><div class="glow"></div><div class="r sb"><span class="tag">WIDGET</span><span class="g" style="font-size:12px">' + I$('tri', 10) + ' ' + d.project + ' · ' + d.win + '</span></div>' +
        '<div class="r sb" style="margin-top:12px"><div class="col" style="gap:6px"><div class="r" style="align-items:baseline;gap:8px"><b class="n" style="font-size:58px;letter-spacing:-2px;line-height:1">0</b><span class="g">errors today</span></div><div class="st" style="font-size:13px;color:#d4d4d8;min-height:15px"></div></div>' + face(70) + '</div>' +
        '<div class="bars" style="margin-top:12px">' + d.hourly.map((_, i) => '<i style="--i:' + i + '"></i>').join('') + '</div>' +
        '<div class="r" style="gap:8px;margin-top:12px;position:relative"><button type="button" class="b" style="flex:1;height:38px" data-a="spike">Spike +</button><button type="button" class="b on" style="flex:1;height:38px" data-a="fix">Resolve</button></div></div>',
      i: (e, d, helpers) => {
        eIni(e, d, helpers);
        e.querySelectorAll('[data-a]').forEach((b) => {
          b.onclick = () => {
            if (b.dataset.a === 'spike') E.hourly[23] += 8 + ((Math.random() * 7) | 0);
            else for (let i = 23; i > 15; i--) E.hourly[i] = 0;
            eSync(e);
          };
        });
      },
    },
  ];
}

const stageEl = document.querySelector('[data-di-root]');
const gooEl = stageEl?.querySelector('[data-di-goo]');
const bgEl = stageEl?.querySelector('[data-di-bg]');
const islEl = stageEl?.querySelector('[data-di-isl]');

if (stageEl && gooEl && bgEl && islEl) {
  attachDynamicIsland({
    stageEl,
    gooEl,
    bgEl,
    islEl,
    views: createErrorLogViews(),
    data: DATA,
    auto: true,
  });
}
