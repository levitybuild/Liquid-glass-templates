import { attachDynamicIsland, cnt, ez, face, I$, mmss, pop, ring, S, swap, tw } from './effect.js';

const DATA = {
  "a": {
    "n": "You",
    "c": [
      "#fca5a5",
      "#be185d"
    ]
  },
  "b": {
    "n": "Sofia",
    "c": [
      "#fdba74",
      "#7c3aed"
    ]
  },
  "line": "You and Sofia liked each other"
};

function createMatchViews() {
  const ph = (c, i) =>
    'background:radial-gradient(circle at ' + (66 + (i % 3) * 6) + '% ' + (26 + (i % 2) * 6) + '%,#fffc 0 8%,transparent 9%),linear-gradient(165deg,' + c[0] + ',' + c[1] + ')';
  return [
    {
      c: 1,
      s: [250, 44, 22],
      h: (d) =>
        '<div class="p cp"><div class="r"><i class="mav" style="' + ph(d.a.c, 0) + '"></i><i class="mav" style="margin-left:-9px;' + ph(d.b.c, 1) + '"></i></div><i class="nt"></i><span class="r" style="gap:7px;font-weight:600;font-size:13px"><span style="color:#ff5e7e">' + I$('heart', 15, 'currentColor') + '</span>It’s a match</span></div>',
    },
    {
      s: [372, 0, 40],
      h: (d) =>
        '<div class="p"><div class="glow" style="opacity:.3;animation:none;height:80px;background:linear-gradient(90deg,#ff4d7d,#ff9a4d)"></div>' +
        '<div style="position:relative;height:124px"><div class="mp a" style="left:calc(50% - 94px);transform:translateX(-70px) rotate(-18deg) scale(.8);' + ph(d.a.c, 0) + '"><small>' + d.a.n + '</small></div><div class="mp z" style="left:calc(50% - 2px);transform:translateX(70px) rotate(18deg) scale(.8);' + ph(d.b.c, 1) + '"><small>' + d.b.n + '</small></div><div class="hb">' + I$('heart', 19, '#fff') + '</div></div>' +
        '<div style="text-align:center;margin-top:10px;position:relative"><b style="font-size:25px;letter-spacing:-.5px">It’s a match</b><div class="g" style="font-size:13px;margin-top:7px">' + d.line + '</div></div>' +
        '<div class="r" style="gap:8px;margin-top:18px;position:relative"><button type="button" class="b hi" style="flex:1;height:48px;border-radius:17px;background:#fff;color:#000;font-size:15px">Say hello</button><button type="button" class="b ks" style="flex:1;height:48px;border-radius:17px;font-size:15px">Keep swiping</button></div></div>',
      i: (e, _d, { dismiss }) => {
        setTimeout(() => {
          const a = e.querySelector('.mp.a');
          const z = e.querySelector('.mp.z');
          if (!a || !z) return;
          a.style.opacity = z.style.opacity = '1';
          a.style.transform = 'rotate(-6deg)';
          z.style.transform = 'translateY(8px) rotate(6deg)';
          e.querySelector('.hb').style.transform = 'scale(1)';
        }, 80);
        const hi = e.querySelector('.hi');
        hi.onclick = () => {
          hi.style.background = '#32d74b';
          hi.innerHTML = '<span class="lab r" style="gap:8px">' + I$('chk', 18) + 'Sent</span>';
          pop(hi);
        };
        e.querySelector('.ks').onclick = () => dismiss();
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
    views: createMatchViews(),
    data: DATA,
    auto: true,
  });
}
