// 검객 도포(옷) 꾸미기 = 도색. 검객은 한 명이고, 옷 색과 전통 문양만 바꿔 입는다 (능력치 변화 없음, 꾸미기만)
// - 그림을 새로 그리지 않고 주인공 부위 그림(hero-parts.png)·소개 그림(hero-show.webp)에서
//   도포(짙은 남보라 천) 부분만 골라 색을 바꾸고 문양을 찍는다. 갓·얼굴·붉은 띠·칼은 그대로
// - 문양: 구름무늬·칠보무늬·번개무늬(뇌문)·대나무·용비늘·연꽃 (코드로 그린 납작한 선 무늬)
// - 문양 그림이 GPT로 오면 assets/outfit/<문양>.webp(가로세로 이어지는 무늬 한 장)를 자동으로 씀
import { RIG_DATA } from './rig-data.js';

// price: 엽전. base: 도포 색, trim: 흰 깃·소매 끝 색, pat: 문양, patCol: 문양 색
export const OUTFITS = [
  { id: 'standard', name: '흑포', desc: '처음 입은 검은 도포', price: 0 },
  { id: 'cheong', name: '청운포', desc: '푸른 도포 · 구름무늬', price: 600, base: [52, 96, 176], trim: [236, 244, 255], pat: 'cloud', patCol: [168, 210, 255] },
  { id: 'hong', name: '홍포', desc: '붉은 도포 · 칠보무늬', price: 1200, base: [170, 44, 56], trim: [255, 236, 200], pat: 'chilbo', patCol: [255, 204, 110] },
  { id: 'baek', name: '백학포', desc: '흰 도포 · 번개무늬', price: 2000, base: [222, 226, 236], trim: [60, 72, 120], pat: 'noe', patCol: [86, 104, 168] },
  { id: 'muk', name: '묵죽포', desc: '먹빛 초록 도포 · 대나무', price: 3000, base: [44, 74, 62], trim: [226, 240, 220], pat: 'bamboo', patCol: [130, 200, 140] },
  { id: 'yeon', name: '연화포', desc: '분홍 도포 · 연꽃무늬', price: 4000, base: [214, 120, 150], trim: [255, 246, 250], pat: 'lotus', patCol: [255, 226, 236] },
  { id: 'gold', name: '황금포', desc: '금빛 도포 · 용비늘 무늬', price: 6000, base: [222, 168, 40], trim: [255, 246, 200], pat: 'scale', patCol: [255, 240, 160] },
];
export const outfitOf = id => OUTFITS.find(o => o.id === id) || OUTFITS[0];
export function cleanOutfits(list) { const ok = Array.isArray(list) ? list.filter(id => OUTFITS.some(o => o.id === id)) : []; return ['standard', ...new Set(ok.filter(id => id !== 'standard'))]; }

// 지금 입은 옷 (게임 화면 주인공) — game.js가 정해 줌
let current = 'standard';
export const setOutfit = id => { current = outfitOf(id).id; };
export const currentOutfit = () => current;

// ── 문양 한 칸(T×T, 가로세로 이어짐) ──────────────────
const INK = 'rgba(0,0,0,1)';
function tile(kind, T) {
  const c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = INK; g.lineCap = g.lineJoin = 'round';
  const lw = T * .075; g.lineWidth = lw;
  const at = (fn) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } };
  if (kind === 'cloud') at(() => {          // 구름무늬: 말린 구름 둘
    const curl = (x, y, r, d) => { g.beginPath(); g.arc(x, y, r, Math.PI, Math.PI * 2.6 * d, d < 0); g.stroke();
      g.beginPath(); g.arc(x + r * 1.6, y, r * .8, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r * 2.6, y); g.stroke(); };
    curl(T * .18, T * .32, T * .1, 1); curl(T * .62, T * .78, T * .1, 1);
  });
  else if (kind === 'chilbo') at(() => {    // 칠보무늬: 겹친 동그라미
    for (const [x, y] of [[0, 0], [T, 0], [0, T], [T, T], [T / 2, T / 2]]) { g.beginPath(); g.arc(x, y, T * .5, 0, Math.PI * 2); g.stroke(); }
  });
  else if (kind === 'noe') at(() => {       // 번개무늬(뇌문): 네모 소용돌이
    const s = T / 8; g.beginPath(); g.moveTo(s, T - s); g.lineTo(s, s); g.lineTo(T - s, s); g.lineTo(T - s, T - s * 3);
    g.lineTo(s * 3, T - s * 3); g.lineTo(s * 3, s * 3); g.lineTo(T - s * 3, s * 3); g.lineTo(T - s * 3, T - s * 5); g.stroke();
    g.beginPath(); g.moveTo(0, T - s); g.lineTo(T, T - s); g.stroke();
  });
  else if (kind === 'bamboo') at(() => {    // 대나무: 줄기 마디 + 잎
    g.lineWidth = lw * 1.2; g.beginPath(); g.moveTo(T * .3, 0); g.lineTo(T * .3, T); g.stroke();
    for (const y of [T * .15, T * .65]) { g.beginPath(); g.moveTo(T * .22, y); g.lineTo(T * .38, y); g.stroke(); }
    g.lineWidth = lw; const leaf = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(T * .14, 0, T * .14, T * .04, 0, 0, Math.PI * 2); g.fill(); g.restore(); };
    leaf(T * .32, T * .4, -.5); leaf(T * .32, T * .44, .4); leaf(T * .34, T * .9, -.3);
  });
  else if (kind === 'lotus') at(() => {     // 연꽃: 꽃잎 다섯
    for (const [cx, cy] of [[T * .25, T * .3], [T * .75, T * .8]]) {
      for (let i = 0; i < 5; i++) { g.save(); g.translate(cx, cy); g.rotate(-Math.PI / 2 + (i - 2) * .55); g.beginPath(); g.ellipse(T * .1, 0, T * .1, T * .045, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
    }
  });
  else if (kind === 'scale') at(() => {     // 용비늘: 반원 비늘 엇갈림
    const r = T / 4; for (let row = 0; row < 3; row++) for (let i = -1; i < 3; i++) { const x = i * r * 2 + (row % 2) * r + r, y = row * r * 2 - r * .5; g.beginPath(); g.arc(x, y + r, r, 0, Math.PI); g.stroke(); }
  });
  return c;
}

// GPT 문양 그림이 있으면 그걸 씀 (흰 배경이면 어두운 선만 무늬로)
// <OUTFIT_ART> tools/import_outfit_art.py 가 채움 — 손으로 고치지 않기
export const OUTFIT_ART = {"cloud": "./assets/x/a4a9474ecc4b.webp", "chilbo": "./assets/x/0a7aaa626727.webp", "noe": "./assets/x/ad9852789071.webp", "bamboo": "./assets/x/2533601ea8ff.webp", "lotus": "./assets/x/5d311d96e31d.webp", "scale": "./assets/x/ed5ae675e81d.webp"};
// </OUTFIT_ART>
const tileImgs = {};
function tileImg(kind) {
  if (!(kind in tileImgs)) { const im = new Image(); tileImgs[kind] = null; im.onload = () => { tileImgs[kind] = im; }; if (OUTFIT_ART[kind]) im.src = OUTFIT_ART[kind]; }   // 그림이 없는 문양은 코드 무늬 (예전엔 없는 파일을 불러 404)
  return tileImgs[kind];
}
if (typeof Image !== 'undefined') for (const k of Object.keys(OUTFIT_ART)) tileImg(k);   // 미리 풀어 둠 (옷 그림을 처음 만들 때 이미 준비되게)
function patternMask(kind, w, h, T) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const gi = tileImg(kind);
  let t;
  if (gi) { t = document.createElement('canvas'); t.width = t.height = T; const tg = t.getContext('2d'); tg.drawImage(gi, 0, 0, T, T);
    const d = tg.getImageData(0, 0, T, T); for (let i = 0; i < d.data.length; i += 4) { const v = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; d.data[i + 3] = Math.round(d.data[i + 3] * Math.max(0, Math.min(1, (200 - v) / 120))); } tg.putImageData(d, 0, 0); }
  else t = tile(kind, T);
  g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(0, 0, w, h);
  return g.getImageData(0, 0, w, h).data;
}

// 도포 천인지: 채도 낮은 짙은 남보라 (갓 테두리 선·검은 외곽선·피부·금·붉은 띠·칼빛은 아님)
const robeOf = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = mx / 255, s = mx ? (mx - mn) / mx : 0;
  if (L > .8 && s < .12) return 2;                    // 흰 깃·소매 끝
  if (L < .1 || L > .66 || s > .5 || b < r - 14 || g > b + 6) return 0;
  return 1; };

// 이미지 데이터 d(전체)에서 [x0,y0,x1,y1] 칸만 바꿈. pm: 문양 마스크
function paint(d, W, box, o, pm) {
  const [x0, y0, x1, y1] = box.map(Math.round);
  for (let y = Math.max(0, y0); y < Math.min(d.height, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
    const i = (y * W + x) * 4, a = d.data[i + 3]; if (a < 10) continue;
    const r = d.data[i], gg = d.data[i + 1], b = d.data[i + 2], kind = robeOf(r, gg, b); if (!kind) continue;
    const L = Math.max(r, gg, b) / 255;
    if (kind === 2) { const k = L; d.data[i] = o.trim[0] * k; d.data[i + 1] = o.trim[1] * k; d.data[i + 2] = o.trim[2] * k; continue; }
    const sh = Math.min(1.25, Math.max(.35, L / .36));   // 천 그늘 그대로
    let nr = o.base[0] * sh, ng = o.base[1] * sh, nb = o.base[2] * sh;
    const m = pm ? pm[i + 3] / 255 * .8 : 0;
    if (m > 0) { nr += (o.patCol[0] * Math.min(1, sh + .1) - nr) * m; ng += (o.patCol[1] * Math.min(1, sh + .1) - ng) * m; nb += (o.patCol[2] * Math.min(1, sh + .1) - nb) * m; }
    // 가장자리(외곽선에 가까운 어두운 천)는 살짝 어둡게 섞어 선이 살게
    const edge = Math.max(0, Math.min(1, (L - .1) / .08));
    d.data[i] = r + (nr - r) * edge; d.data[i + 1] = gg + (ng - gg) * edge; d.data[i + 2] = b + (nb - b) * edge;
  }
}

const loadImg = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
const cache = {};

// 게임용: 옷 바꾼 부위 그림 한 장 (canvas). 갓(head)·띠(sash)·칼(sword)은 그대로
const CLOTH = ['torso', 'skirt', 'armF_up', 'armF_lo', 'armB_up', 'armB_lo', 'legF', 'legB'];
export function outfitSheet(id) {
  const o = outfitOf(id); if (!o.base) return null;
  return cache['sheet-' + id] ??= loadImg('assets/chars/' + RIG_DATA.hero.sheetFile).then(im => {
    const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H), k = W / (RIG_DATA.hero.sheetSize || W), pm = patternMask(o.pat, W, H, Math.round(W * .085));
    for (const n of CLOTH) { const p = RIG_DATA.hero.parts[n]; if (!p) continue; const [x, y, w, h] = p.rect; paint(d, W, [x * k, y * k, (x + w) * k, (y + h) * k], o, pm); }
    g.putImageData(d, 0, 0); return c;
  });
}

// 대장간·주막 그림용: 소개 그림(hero-show)에서 갓·얼굴 아래만 옷 바꿈
export function outfitShow(id) {
  const o = outfitOf(id); if (!o.base) return null;
  return cache['show-' + id] ??= loadImg('assets/chars/hero-show.webp').then(im => {
    const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H), pm = patternMask(o.pat, W, H, Math.round(W * .1));
    // 머리(갓·머리카락) 아래: 어깨선 이하 + 양옆 소매는 조금 더 위까지
    paint(d, W, [0, H * .445, W, H], o, pm); paint(d, W, [0, H * .41, W * .3, H * .445], o, pm); paint(d, W, [W * .72, H * .41, W, H * .445], o, pm);
    g.putImageData(d, 0, 0); return c;
  });
}

// 작은 견본(버튼용): 도포 색 위에 문양
export function outfitSwatch(id, S = 96) {
  const o = outfitOf(id); const key = 'sw-' + id;
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const col = a => `rgb(${a.join(',')})`;
  g.fillStyle = o.base ? col(o.base) : '#2b2840'; g.fillRect(0, 0, S, S);
  if (o.pat) { const pm = patternMask(o.pat, S, S, Math.round(S * .5)), d = g.getImageData(0, 0, S, S);
    for (let i = 0; i < d.data.length; i += 4) { const m = pm[i + 3] / 255 * .85; for (let j = 0; j < 3; j++) d.data[i + j] += (o.patCol[j] - d.data[i + j]) * m; } g.putImageData(d, 0, 0); }
  g.fillStyle = o.trim ? col(o.trim) : '#e9e4f0'; g.fillRect(0, S * .8, S, S * .2);
  return cache[key] = c.toDataURL();
}
