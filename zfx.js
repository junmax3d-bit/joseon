// 조선 검객 효과 (전체이용가 · 가볍게)
// 예전 검객 효과(불꽃 알갱이·쇳조각·충격 고리·폭발·먹물 얼룩)는 끄고 이것만 씀. 피는 절대 없음.
//   맞을 때: 하얀 칼빛 반짝 (아주 짧게)
//   쓰러질 때: 몽글몽글 흙먼지 연기 한 번 + 하늘색 혼불이 살랑살랑 올라가며 사라짐
//   대시로 쓰러뜨릴 때(heavy): 바닥에 하늘색 둥근 바람 자국 하나 더
// 최적화: 효과 하나 = 그림 한 장. 움직임은 태어난 시각만 저장하고 그릴 때 계산(따로 갱신 없음). 전체 최대 ZFX.cap개.
import { defineSprite } from './sprites.js';

// 좀비 등장: 땅속 depth만큼 아래에서 time초 동안 기어 올라옴
// rumble: 처음 이 비율 동안은 땅속에서 흙만 들썩임 → 그다음 툭 튀어 오름(살짝 넘쳤다 내려앉음)
export const RISE = { depth: 1.8, time: 1.05, rumble: .32 };

export const ZFX = {
  cap: 220,                       // 한 번에 떠 있는 효과 최대 수 (넘으면 오래된 것부터 지움)
  hit:  { life: .12, size: .9 },  // 칼빛 반짝
  puff: { life: .42, size: 1.9 }, // 흙먼지 연기
  soul: { life: .75, size: .85, rise: 1.5 }, // 혼불
  ring: { life: .3, size: 2.2 },
  dig:  { life: 1.5, size: 1.4, alpha: .6 }, // 땅 갈라진 흙 자국 (올라오는 동안 + 조금 더)
  dust: { life: .5, size: 1.1 },  // 흙이 갈라질 때 작은 먼지
  clods: { life: .95, n: 5, size: .34, h: 1.5, r: 1.05 },   // 튀어 오르는 흙덩이 (한 항목에 n개)
  mist: { life: 1.1, size: .85, rise: 1.1, alpha: .35 },             // 구멍에서 스며 나오는 검보랏빛 안개 (이야기의 검은 안개)
  land: { life: .45, size: 1.6 },                         // 다 올라와 발 디딜 때 흙먼지 고리
  goo:  { life: .5, n: 6, nHeavy: 9, size: .32, sp: 3.2, h: .75, spread: .7 },   // 벨 때 뒤로 튀는 초록 좀비 물방울 (한 항목에 n개)
  splat: { life: .9, size: 1.05, alpha: .6, max: 5 },   // max: 바닥에 한 번에 남는 얼룩 최대 수 (떼로 벨 때 화면이 초록으로 덮이지 않게)          // 쓰러질 때 뒤쪽 바닥에 남는 초록 얼룩
  gooGap: .03,                    // 물방울도 이 간격보다 자주 안 띄움
  hitGap: .05,                    // 칼빛은 이 간격(초)보다 자주 안 띄움 (떼를 한꺼번에 벨 때)
};

function canvas(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return c; }

// 흙먼지 연기: 동그란 구름 세 덩이, 연한 잿빛 보라 + 진한 외곽선 (만화처럼 단순하게)
defineSprite('zfxPuff', () => canvas(128, (g, n) => {
  const blobs = [[.5, .56, .3], [.33, .48, .2], [.67, .46, .21], [.5, .36, .19]];
  g.fillStyle = '#2a2740';
  for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x * n, y * n, r * n + n * .025, 0, 7); g.fill(); }
  g.fillStyle = '#b9b3cc';
  for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x * n, y * n, r * n, 0, 7); g.fill(); }
  g.fillStyle = '#dcd7ea';
  for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x * n - r * n * .25, y * n - r * n * .3, r * n * .45, 0, 7); g.fill(); }
}));

// 혼불: 위로 뾰족한 하늘색 불꽃, 가운데 하얀 심 (더해 그리는 빛)
defineSprite('zfxSoul', () => canvas(64, (g, n) => {
  const flame = (w, top, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(n * .5, n * top); g.bezierCurveTo(n * (.5 + w), n * .45, n * (.5 + w), n * .88, n * .5, n * .88); g.bezierCurveTo(n * (.5 - w), n * .88, n * (.5 - w), n * .45, n * .5, n * top); g.fill(); };
  flame(.36, .04, 'rgba(73,211,255,.45)');
  flame(.24, .2, 'rgba(120,230,255,.85)');
  flame(.12, .42, 'rgba(255,255,255,.95)');
}));

// 칼빛 반짝: 하얀 네 갈래 별 (더해 그리는 빛)
defineSprite('zfxHit', () => canvas(64, (g, n) => {
  const c = n / 2;
  g.fillStyle = 'rgba(160,235,255,.7)'; g.beginPath(); g.arc(c, c, n * .16, 0, 7); g.fill();
  g.fillStyle = '#fff';
  for (const [w, h] of [[.07, .48], [.48, .07]]) { g.beginPath(); g.ellipse(c, c, n * w, n * h, 0, 0, 7); g.fill(); }
}));

// 바닥 바람 자국: 얇은 하늘색 고리
defineSprite('zfxRing', () => canvas(128, (g, n) => {
  const c = n / 2; g.lineWidth = n * .06; g.strokeStyle = 'rgba(120,225,255,.9)'; g.beginPath(); g.arc(c, c, n * .42, 0, 7); g.stroke();
}));

// 땅 갈라진 흙 자국: 짙은 흙빛 타원 + 갈라진 금 + 흙덩이 몇 개 (바닥에 눕힘)
defineSprite('zfxDig', () => canvas(128, (g, n) => {
  const c = n / 2;
  g.fillStyle = 'rgba(92,66,44,.7)'; g.beginPath(); g.ellipse(c, c, n * .4, n * .3, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(52,36,26,.75)'; g.beginPath(); g.ellipse(c, c, n * .2, n * .13, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(60,42,30,.7)'; g.lineWidth = n * .03; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; g.beginPath(); g.moveTo(c + Math.cos(a) * n * .3, c + Math.sin(a) * n * .22); g.lineTo(c + Math.cos(a + .15) * n * .4, c + Math.sin(a + .15) * n * .31); g.lineTo(c + Math.cos(a - .1) * n * .47, c + Math.sin(a - .1) * n * .38); g.stroke(); }
  for (let i = 0; i < 7; i++) { const a = i * .9 + .2, d = n * (.3 + (i % 3) * .05); g.fillStyle = i % 2 ? '#5a4232' : '#7a5a40'; g.beginPath(); g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d * .75, n * (.035 + (i % 2) * .015), 0, 7); g.fill(); }
}));


// 흙덩이: 갈색 돌멩이 + 진한 외곽선 + 밝은 윗면
defineSprite('zfxClod', () => canvas(64, (g, n) => {
  const pts = [[.2, .45], [.38, .22], [.66, .2], [.84, .42], [.76, .74], [.46, .84], [.22, .7]];
  const poly = (k, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => { const X = n * (.5 + (x - .5) * k), Y = n * (.5 + (y - .5) * k); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); };
  poly(1.12, '#1e140e'); poly(1, '#7a5638'); g.fillStyle = '#a0764e'; g.beginPath(); g.ellipse(n * .45, n * .38, n * .18, n * .1, -.3, 0, 7); g.fill();
}));

// 검은 안개: 가운데 진하고 가장자리 흐린 검보라 동그라미 (보통 그리기, 빛 아님)
defineSprite('zfxMist', () => canvas(64, (g, n) => {
  const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  r.addColorStop(0, 'rgba(60,34,84,.85)'); r.addColorStop(.55, 'rgba(48,28,70,.5)'); r.addColorStop(1, 'rgba(40,24,60,0)');
  g.fillStyle = r; g.fillRect(0, 0, n, n);
}));

// 좀비 물: 연두 물방울 + 진한 외곽선 + 하얀 윤기 (전체이용가: 피 아님, 만화 슬라임 느낌)
defineSprite('zfxGoo', () => canvas(64, (g, n) => {
  const c = n / 2;
  g.fillStyle = '#183a1c'; g.beginPath(); g.ellipse(c, c, n * .44, n * .36, 0, 0, 7); g.fill();
  g.fillStyle = '#6fd34a'; g.beginPath(); g.ellipse(c, c, n * .37, n * .29, 0, 0, 7); g.fill();
  g.fillStyle = '#a8f07a'; g.beginPath(); g.ellipse(c - n * .08, c - n * .07, n * .17, n * .11, -.4, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(c - n * .12, c - n * .1, n * .05, 0, 7); g.fill();
}));
// 바닥 얼룩: 가운데 둥근 웅덩이 + 둘레 작은 방울들 (바닥에 눕힘)
defineSprite('zfxSplat', () => canvas(128, (g, n) => {
  const c = n / 2, drops = [[.0, .0, .26], [.26, -.08, .1], [-.24, .12, .09], [.14, .24, .08], [-.18, -.22, .07], [.36, .16, .05], [-.36, -.04, .05]];
  g.fillStyle = 'rgba(24,58,28,.9)'; for (const [x, y, r] of drops) { g.beginPath(); g.arc(c + x * n, c + y * n, r * n + n * .02, 0, 7); g.fill(); }
  g.fillStyle = '#5fbf3e'; for (const [x, y, r] of drops) { g.beginPath(); g.arc(c + x * n, c + y * n, r * n, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(170,240,120,.8)'; g.beginPath(); g.ellipse(c - n * .07, c - n * .07, n * .1, n * .06, -.4, 0, 7); g.fill();
}));

let lastHit = -1, lastGoo = -1;
function push(a, k, x, y, z, s = 1) {
  const L = a.zfx || (a.zfx = []);
  if (L.length >= ZFX.cap) L.shift();
  L.push({ k, x, y, z, s, t0: a.elapsed || 0, seed: (x * 7.3 + z * 3.1) % 6.28 });
}

// 좀비가 맞았을 때 (horde.js hurtGrunt)
// ux,uz = 칼이 민 방향 → 물방울은 그 방향(좀비 뒤쪽)으로 튐
export function zfxHit(a, g, ux = 0, uz = 1, heavy = false) {
  const t = a.elapsed || 0; g.hitDir = [ux, uz];
  if (!(t - lastGoo < ZFX.gooGap && t >= lastGoo)) { lastGoo = t; goo(a, g, ux, uz, heavy ? ZFX.goo.nHeavy : ZFX.goo.n, heavy ? 1.15 : 1); }
  if (t - lastHit < ZFX.hitGap && t >= lastHit) return; lastHit = t;
  push(a, 'hit', g.x, 1.1, g.z);
}
function goo(a, g, ux, uz, n, s) {
  push(a, 'goo', g.x, 1.05, g.z, s); const e = a.zfx[a.zfx.length - 1]; e.dx = ux; e.dz = uz; e.n = n;
}
// 좀비가 쓰러졌을 때 (horde.js killGrunt)
export function zfxDeath(a, g, heavy) {
  const [ux, uz] = g.hitDir || [0, 1];
  goo(a, g, ux, uz, heavy ? 8 : 6, 1.15);
  if (a.zfx.filter(e => e.k === 'splat').length < ZFX.splat.max) { push(a, 'splat', g.x + ux * .55, .21, g.z + uz * .55, heavy ? 1.2 : 1); a.zfx[a.zfx.length - 1].rot = Math.atan2(uz, ux); }
  push(a, 'puff', g.x, .7, g.z, heavy ? 1.2 : 1);
  push(a, 'soul', g.x, .9, g.z);
  if (heavy) push(a, 'ring', g.x, .21, g.z);
}

// 좀비가 땅에서 올라오기 시작할 때 (horde.js). time = 올라오는 시간
export function zfxDig(a, g, time) {
  push(a, 'dig', g.x, .2, g.z, 1);
  push(a, 'dust', g.x, .35, g.z, 1);
  push(a, 'mist', g.x, .3, g.z, 1);
  // 흙덩이는 땅이 터지는 순간(들썩임이 끝날 때)에 맞춰 늦게 시작
  const L = a.zfx; push(a, 'clods', g.x, .2, g.z, 1); L[L.length - 1].t0 += (time || RISE.time) * RISE.rumble * .9;
}
// 다 올라와 발 디딜 때 (horde.js)
export function zfxLand(a, g) { push(a, 'land', g.x, .2, g.z, 1); }

// 그리기 (render.js가 캐릭터와 함께 부름). 다 끝난 것은 여기서 지움
export function drawZfx(r, a) {
  const L = a.zfx, S = r.sprites; if (!L || !L.length || !S) return;
  const now = a.elapsed || 0; let w = 0;
  for (const e of L) {
    const C = ZFX[e.k], u = (now - e.t0) / C.life;
    if (u >= 1) continue;
    L[w++] = e;
    if (u < 0) continue;   // 아직 시작 전 (늦게 시작하는 흙덩이)
    if (e.k === 'hit') S.add('zfxHit', { x: e.x, y: e.y, z: e.z, h: C.size * (.6 + u * .6), rot: e.seed, alpha: 1 - u, glow: true });
    else if (e.k === 'puff') { const o = 1 - (1 - u) * (1 - u); S.add('zfxPuff', { x: e.x, y: e.y + u * .35, z: e.z, h: C.size * e.s * (.55 + o * .65), rot: e.seed * .3, alpha: (1 - u) * (1 - u * .3) }); }
    else if (e.k === 'soul') S.add('zfxSoul', { x: e.x + Math.sin(u * 7 + e.seed) * .18, y: e.y + u * C.rise, z: e.z, h: C.size * (1 - u * .45), alpha: u < .15 ? u / .15 : (1 - u) / .85, glow: true });
    else if (e.k === 'dig') { const grow = Math.min(1, u * 5), fade = u > .7 ? (1 - u) / .3 : 1; S.add('zfxDig', { x: e.x, y: e.y, z: e.z, h: C.size * (.5 + grow * .5), flat: true, rot: e.seed, alpha: fade * C.alpha }); }
    else if (e.k === 'dust') { const o = 1 - (1 - u) * (1 - u); S.add('zfxPuff', { x: e.x, y: e.y + u * .25, z: e.z, h: C.size * (.5 + o * .6), rot: e.seed, alpha: (1 - u) * .7, tint: [.95, .85, .75] }); }
    else if (e.k === 'clods') {   // 포물선으로 튀었다 떨어짐. 그릴 때 계산(따로 갱신 없음)
      for (let i = 0; i < C.n; i++) {
        const an = e.seed + i * 6.283 / C.n + (i % 2) * .4, sp = C.r * (.7 + ((i * 37) % 10) / 22), hh = C.h * (.75 + (i % 3) * .2);
        const y = .15 + hh * 4 * u * (1 - u), fade = u > .8 ? (1 - u) / .2 : 1;
        S.add('zfxClod', { x: e.x + Math.cos(an) * sp * u, y: e.y + y, z: e.z + Math.sin(an) * sp * u * .8, h: C.size * (.8 + (i % 2) * .4), rot: an + u * 9, alpha: fade });
      }
    }
    else if (e.k === 'mist') {    // 구멍에서 두 줄기가 꼬물꼬물 올라가며 흐려짐
      for (let i = 0; i < 2; i++) {
        const v = (u + i * .4) % 1, a2 = v < .2 ? v / .2 : (1 - v) / .8, fade = u > .75 ? (1 - u) / .25 : 1;
        S.add('zfxMist', { x: e.x + Math.sin(v * 6 + e.seed + i * 2) * .3, y: e.y + v * C.rise, z: e.z + (i ? .2 : -.15), h: C.size * (.6 + v * .7), alpha: a2 * fade * C.alpha });
      }
    }
    else if (e.k === 'land') { const o = 1 - (1 - u) * (1 - u); S.add('zfxPuff', { x: e.x, y: e.y + .2, z: e.z, h: C.size * (.6 + o * .7), alpha: (1 - u) * .55, tint: [.95, .85, .75] }); }
    else if (e.k === 'goo') {     // 뒤쪽으로 부채꼴로 튀어 포물선을 그리며 떨어짐. 그릴 때 계산
      const C2 = ZFX.goo, base = Math.atan2(e.dz, e.dx), o = 1 - (1 - u) * (1 - u);
      for (let i = 0; i < e.n; i++) {
        const k = ((i * 53 + e.seed * 10) % 17) / 17, an = base + (k - .5) * 2 * C2.spread, sp = C2.sp * e.s * (.45 + ((i * 29) % 11) / 16);
        const hh = C2.h * (.5 + ((i * 7) % 5) / 6), y = e.y - .15 + hh * 4 * u * (1 - u) - u * u * .8;
        if (y < .2) continue;
        S.add('zfxGoo', { x: e.x + Math.cos(an) * sp * o * .5, y, z: e.z + Math.sin(an) * sp * o * .5, h: C2.size * (.7 + k * .7) * (1 - u * .35), rot: an, alpha: u > .8 ? (1 - u) / .2 : 1 });
      }
    }
    else if (e.k === 'splat') { const grow = Math.min(1, u * 8), fade = u > .6 ? (1 - u) / .4 : 1; S.add('zfxSplat', { x: e.x, y: e.y, z: e.z, h: C.size * e.s * (.4 + grow * .6), flat: true, rot: e.rot || 0, alpha: fade * C.alpha }); }
    else if (e.k === 'ring') S.add('zfxRing', { x: e.x, y: e.y, z: e.z, h: C.size * (.4 + u * .8), flat: true, alpha: (1 - u) * .8, glow: true });
  }
  L.length = w;
}
