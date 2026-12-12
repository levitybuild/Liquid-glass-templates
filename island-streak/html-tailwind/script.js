import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw } from './effect.js';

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

function createStreakViews() {
  let ST = null;
  const st0 = (d) => (ST = ST || { n: d.streak, left: d.ends, name: d.name, sent: 0, busy: 0 });
  const hm = (s) => Math.floor(s / 3600) + 'h ' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + 'm';
  const ph = (c, i) =>
    'background:radial-gradient(circle at ' + (66 + (i % 3) * 6) + '% ' + (26 + (i % 2) * 6) + '%,#fffc 0 8%,transparent 9%),linear-gradient(165deg,' + c[0] + ',' + c[1] + ')';
  const stTick = (e, d, { ev }) => {
    const u = () =>
      e.querySelectorAll('.lf').forEach((n) => {
        const t = (n.dataset.p || '') + (ST.sent ? 'Streak kept' : hm(ST.left) + ' left');
        if (n.textContent !== t) n.textContent = t;
      });
    u();
    e.querySelectorAll('.sn').forEach((n) => {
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
      h: (d) => {
        st0(d);
        return '<div class="p cp"><span class="r" style="gap:7px;color:#ff9f0a">' + I$('flame', 20, 'currentColor') + '<b class="n sn" style="font-size:16px;color:#fff"></b></span><i class="nt"></i><span class="g n lf" style="font-size:12px;font-weight:600"></span></div>';
      },
      i: stTick,
    },
    {
      s: [372, 0, 40],
      h: (d) => {
        st0(d);
        return '<div class="p"><div class="r sb"><div class="r" style="gap:12px"><div class="b" style="width:46px;height:46px;background:linear-gradient(135deg,#ffb340,#ff453a);color:#fff">' + I$('flame', 22, 'currentColor') + '</div><div class="col" style="gap:5px"><b style="font-size:17px">Keep your streak</b><span class="g lf" data-p="with ' + d.name + ' · " style="font-size:12px"></span></div></div><div class="col" style="align-items:flex-end"><b class="n sn" style="font-size:32px;line-height:1"></b><span class="g" style="font-size:10px;margin-top:4px;letter-spacing:.1em">DAYS</span></div></div>' +
          '<div class="sc">' + d.photos.map((p, i) => '<button type="button" class="b th' + (i ? '' : ' sel') + '" style="' + ph(p.c, i) + '"></button>').join('') + '</div>' +
          '<button type="button" class="b sb_" style="width:100%;height:50px;border-radius:17px;margin-top:6px;background:' + (ST.sent ? '#32d74b' : '#fff') + ';color:#000;font-size:15px"><i class="fl"></i><span class="bt" style="position:relative">' + (ST.sent ? 'Streak kept' : 'Send to ' + d.name) + '</span></button></div>';
      },
      i: (e, d, helpers) => {
        stTick(e, d, helpers);
        const sc = e.querySelector('.sc');
        const th = [...e.querySelectorAll('.th')];
        const sb = e.querySelector('.sb_');
        const fl = e.querySelector('.fl');
        const bt = e.querySelector('.bt');
        th.forEach((b) => {
          b.onclick = () => {
            th.forEach((x) => x.classList.toggle('sel', x === b));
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
            e.querySelectorAll('.sn').forEach((n) => cnt(n, ST.n, Math.round, 600));
            sb.style.background = '#32d74b';
            fl.style.opacity = '0';
            bt.innerHTML = '<span class="lab r" style="gap:8px">' + I$('chk', 18) + 'Streak kept</span>';
            pop(sb);
            e.querySelectorAll('.lf').forEach((n) => {
              n.textContent = (n.dataset.p || '') + 'Streak kept';
            });
          }, 1200);
        };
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
    views: createStreakViews(),
    data: DATA,
    auto: true,
  });
}
