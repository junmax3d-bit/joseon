// 뼈대 데이터: 캐릭터마다 조각이 부위 그림 어디에 있고(rect), 관절이 어디이며(pivot), 쉬는 자세에서 어디 붙는지(at).
// - rect·pivot: 부위 그림(시트) 안 px.  at: 만들기 그림(ref × ref) 안에서 그 관절이 있는 px
// - parent: 붙어 있는 조각(없으면 몸 전체 기준 = 엉덩이 쪽).  order: 뒤 → 앞 그리는 순서
// - GPT 부위 그림이 오기 전까지는 코드로 그린 임시 조각(PLACEHOLDER)을 씀. 그림이 오면 sheet 파일과 숫자만 바꾸면 됨.

import { RIG_DATA } from './rig-data.js';
import { RIG_KINDS } from './rig-kinds.js';
import { ALLY_RIGS } from './ally-rig-data.js';   // 동료 6명 뼈대 (tools/make_ally_rigs.py가 만듦, 그림은 sheetUrl 글자로)   // 좀비 종류(z_*)·보스(b_*) 뼈대 (tools/fit_kinds.py가 만듦)

const REF = 512;

// ── 주인공 ───────────────────────────────────────────
// 임시 조각: [이름, 폭, 높이, 관절(조각 안 x, y), 만들기 자리 at, 부모, 그리는 법]
const HERO_PARTS = [
  ['armB_up', 34, 78, [17, 10], [298, 232], 'torso', (g, w, h) => limb(g, w, h, '#2a2d52', '#e9e4f0')],
  ['armB_lo', 30, 70, [15, 8], [300, 298], 'armB_up', (g, w, h) => limb(g, w, h, '#2a2d52', '#f2c9a6', true)],
  ['legB', 40, 150, [20, 12], [282, 328], null, (g, w, h) => leg(g, w, h)],
  ['legF', 42, 152, [21, 12], [238, 330], null, (g, w, h) => leg(g, w, h)],
  ['skirt', 150, 118, [75, 10], [258, 318], 'torso', (g, w, h) => skirt(g, w, h)],
  ['torso', 112, 128, [56, 120], [258, 336], null, (g, w, h) => torso(g, w, h)],
  ['sash', 34, 74, [12, 8], [282, 330], 'torso', (g, w, h) => sash(g, w, h)],
  ['head', 168, 158, [84, 150], [254, 224], 'torso', (g, w, h) => head(g, w, h, false)],
  ['sword', 26, 190, [13, 30], [208, 370], 'armF_lo', (g, w, h) => sword(g, w, h)],
  ['armF_up', 36, 80, [18, 10], [214, 236], 'torso', (g, w, h) => limb(g, w, h, '#33376a', '#f4eef8')],
  ['armF_lo', 32, 72, [16, 8], [210, 302], 'armF_up', (g, w, h) => limb(g, w, h, '#33376a', '#f2c9a6', true)],
];

// ── 좀비 ─────────────────────────────────────────────
const ZOMBIE_PARTS = [
  ['armB', 34, 120, [17, 12], [292, 248], 'torso', (g, w, h) => limb(g, w, h, '#5c5866', '#9fc4bd', true)],
  ['legB', 38, 140, [19, 12], [280, 336], null, (g, w, h) => leg(g, w, h, '#a39c90', '#3b3540')],
  ['legF', 40, 142, [20, 12], [240, 338], null, (g, w, h) => leg(g, w, h, '#a39c90', '#3b3540')],
  ['rags', 130, 70, [65, 8], [258, 326], 'torso', (g, w, h) => skirt(g, w, h, '#6d6875', true)],
  ['torso', 104, 120, [52, 112], [258, 340], null, (g, w, h) => torso(g, w, h, '#5c5866', '#b9b1a4')],
  ['head', 150, 150, [75, 140], [256, 236], 'torso', (g, w, h) => head(g, w, h, true)],
  ['armF', 36, 124, [18, 12], [220, 252], 'torso', (g, w, h) => limb(g, w, h, '#625e6d', '#9fc4bd', true)],
];

// GPT 부위 그림이 있으면 그걸 쓰고(rig-data.js), 없으면 임시 조각
export const RIGS = {
  hero: RIG_DATA.hero ? artRig('hero', RIG_DATA.hero) : makeRig('hero', HERO_PARTS, { height: 3.3, footY: .91 }),
  zombie: RIG_DATA.zombie ? artRig('zombie', RIG_DATA.zombie) : makeRig('zombie', ZOMBIE_PARTS, { height: 2.45, footY: .91 }),
};
for (const [id, d] of Object.entries(RIG_KINDS)) RIGS[id] = artRig(id, d);
// 동료: 몸(발끝~머리끝) 높이가 1이 되게 → 그릴 때 scale = 동료 키
for (const [id, d] of Object.entries(ALLY_RIGS)) RIGS['ally_' + id] = artRig('ally_' + id, { ...d, height: 1 / d.body });

function artRig(id, d) {
  const parts = d.parts, chain = [], seen = new Set();
  const visit = n => { if (seen.has(n)) return; const p = parts[n].parent; if (p) visit(p); seen.add(n); chain.push(n); };
  Object.keys(parts).forEach(visit);
  return { ...d, id, sheetId: id + '-art', parts, chain, temp: false };
}

function makeRig(id, list, { height, footY }) {
  const parts = {};
  for (const [name, w, h, pv, at, parent] of list) parts[name] = { w, h, pv, at, parent };
  // 부모가 먼저 오게 정렬
  const chain = [], seen = new Set();
  const visit = n => { if (seen.has(n)) return; const p = parts[n].parent; if (p) visit(p); seen.add(n); chain.push(n); };
  Object.keys(parts).forEach(visit);
  return { id, sheetId: id + '-temp', ref: REF, height, footY, parts, chain, order: list.map(l => l[0]), list, temp: true };
}

// 임시 조각 그림 만들기: 조각을 시트에 줄지어 놓고 rect·pivot을 채워 넣음
export function buildTempSheet(rig) {
  const pad = 8, size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  let x = pad, y = pad, rowH = 0;
  for (const [name, w, h, pv, , , draw] of rig.list) {
    if (x + w + pad > size) { x = pad; y += rowH + pad; rowH = 0; }
    g.save(); g.translate(x, y); draw(g, w, h); g.restore();
    rig.parts[name].rect = [x, y, w, h];
    rig.parts[name].pivot = [x + pv[0], y + pv[1]];
    x += w + pad; rowH = Math.max(rowH, h);
  }
  return c;
}

// ── 임시 조각 그리는 도구 (외곽선 + 2단 명암, 그림체 흉내) ──
const LINE = '#16131f';
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function ink(g, fill, shade, path) {
  g.fillStyle = fill; path(); g.fill();
  if (shade) { g.save(); path(); g.clip(); g.fillStyle = shade; g.fillRect(0, 0, 9999, 9999); g.restore(); }
  g.lineWidth = 3; g.strokeStyle = LINE; path(); g.stroke();
}
function limb(g, w, h, cloth, end, hand) {
  ink(g, cloth, null, () => rr(g, 2, 2, w - 4, h - (hand ? 18 : 4), w / 2 - 2));
  if (hand) ink(g, end, null, () => { g.beginPath(); g.arc(w / 2, h - 13, w / 2 - 5, 0, Math.PI * 2); });
  else { g.fillStyle = end; g.fillRect(4, h - 14, w - 8, 8); }
}
function leg(g, w, h, pants = '#1d1b2c', shoe = '#141218') {
  ink(g, pants, null, () => rr(g, 3, 2, w - 6, h - 26, 12));
  ink(g, shoe, null, () => rr(g, 0, h - 30, w, 28, 10));
}
function skirt(g, w, h, col = '#27294f', torn) {
  ink(g, col, null, () => {
    g.beginPath(); g.moveTo(w * .25, 2); g.lineTo(w * .75, 2); g.lineTo(w - 3, h - 4);
    if (torn) for (let i = 1; i < 6; i++) g.lineTo(w - 3 - i * (w - 6) / 6, h - 4 - (i % 2) * 14);
    g.lineTo(3, h - 4); g.closePath();
  });
}
function torso(g, w, h, col = '#2b2e58', collar = '#eee9f6') {
  ink(g, col, null, () => rr(g, 3, 3, w - 6, h - 6, 22));
  g.strokeStyle = collar; g.lineWidth = 7;
  g.beginPath(); g.moveTo(w * .3, 8); g.lineTo(w * .55, h * .55); g.lineTo(w * .75, 8); g.stroke();
  if (col === '#2b2e58') { ink(g, '#e2302f', null, () => rr(g, 4, h - 34, w - 8, 22, 6)); }
}
function sash(g, w, h) { ink(g, '#e2302f', null, () => { g.beginPath(); g.moveTo(4, 2); g.lineTo(w - 4, 2); g.lineTo(w - 8, h - 4); g.lineTo(6, h - 12); g.closePath(); }); }
function head(g, w, h, zombie) {
  const cx = w / 2, cy = h - 62;
  ink(g, zombie ? '#9fc4bd' : '#f6d2b4', null, () => { g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2); });
  // 눈
  g.fillStyle = zombie ? '#ffe14a' : '#2d2a4a';
  g.beginPath(); g.ellipse(cx - 20, cy + 4, 7, zombie ? 6 : 10, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(cx + 12, cy + 4, 7, zombie ? 6 : 10, 0, 0, Math.PI * 2); g.fill();
  if (zombie) {
    ink(g, '#46414f', null, () => { g.beginPath(); g.arc(cx + 4, cy - 30, 46, Math.PI, 0); g.closePath(); });
    ink(g, '#46414f', null, () => { g.beginPath(); g.arc(cx + 6, cy - 70, 18, 0, Math.PI * 2); });
  } else {
    ink(g, '#1b1a26', null, () => { g.beginPath(); g.ellipse(cx, cy - 40, w / 2 - 3, 20, 0, 0, Math.PI * 2); });
    ink(g, '#1b1a26', null, () => rr(g, cx - 34, 6, 68, cy - 46, 10));
  }
}
function sword(g, w, h) {
  ink(g, '#1b1a26', null, () => rr(g, w / 2 - 6, 0, 12, 34, 4));
  ink(g, '#d4b24a', null, () => rr(g, 1, 32, w - 2, 8, 3));
  g.shadowColor = '#5fe6ff'; g.shadowBlur = 10;
  ink(g, '#bff6ff', null, () => { g.beginPath(); g.moveTo(w / 2 - 6, 40); g.lineTo(w / 2 + 6, 40); g.lineTo(w / 2 + 2, h - 4); g.lineTo(w / 2 - 2, h - 10); g.closePath(); });
}
