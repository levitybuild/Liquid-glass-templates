import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw } from './effect.js';

const DATA = {
  "sub": "Deep and slow breathing",
  "phases": [
    "Exhale",
    "Inhale"
  ],
  "secs": 4,
  "total": 245
};

function createBreathingViews() {
  return [
    {
      c: 1,
      s: [210, 38, 19],
      h: () =>
        '<div class="p cp"><span style="color:#e4f77a">' + I$('wind', 18) + '</span><i class="nt"></i><b class="n" style="color:#e4f77a;font-size:14px">4:12</b></div>',
    },
    {
      s: [372, 184, 40],
      h: (d) =>
        '<div class="p" style="--mc:#c6f21b"><div class="glow" style="bottom:-62px;height:100px;opacity:.9;animation:none;transform:scale(1,.6);transition:transform 4s cubic-bezier(.45,0,.55,1)"></div>' +
        '<div style="color:#8a9a5a;font-size:13px">' + d.sub + '</div><div class="r sb" style="margin-top:2px;color:#f2f9c8"><b class="ph" style="font-size:36px;letter-spacing:-1px"></b><b class="n tm" style="font-size:44px;letter-spacing:-1px">0:00</b></div>' +
        '<div class="r" style="gap:10px;margin-top:14px;position:relative">' + ['x', 'pause', 'pods'].map((k) => '<button type="button" class="b" data-k="' + k + '" style="flex:1;height:48px;background:#1e2a14cc;color:#f2f9c8;border-radius:18px">' + I$(k, 20) + '</button>').join('') + '</div></div>',
      i: (e, d, { ev, dismiss }) => {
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
        tm.textContent = mmss(t);
        ev(() => {
          if (pa) return;
          t--;
          tm.textContent = mmss(t);
          if ((d.total - t) % d.secs === 0) set();
        }, 1000);
        e.querySelectorAll('.b').forEach((b) => {
          b.onclick = () => {
            const q = b.dataset.k;
            if (q === 'x') dismiss();
            else if (q === 'pause') {
              pa = !pa;
              b.innerHTML = I$(pa ? 'play' : 'pause', 20);
              pop(b);
              gl.style.opacity = pa ? '0.35' : '0.9';
            } else {
              b.classList.toggle('on');
              pop(b);
            }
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
    views: createBreathingViews(),
    data: DATA,
    auto: true,
  });
}
