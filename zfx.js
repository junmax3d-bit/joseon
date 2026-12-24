// 조선 검객 효과 (전체이용가 · 가볍게)
// 예전 검객 효과(불꽃 알갱이·쇳조각·충격 고리·폭발·먹물 얼룩)는 끄고 이것만 씀. 피는 절대 없음.
//   맞을 때: 하얀 칼빛 반짝 (아주 짧게)
//   쓰러질 때: 몽글몽글 흙먼지 연기 한 번 + 하늘색 혼불이 살랑살랑 올라가며 사라짐
//   대시로 쓰러뜨릴 때(heavy): 바닥에 하늘색 둥근 바람 자국 하나 더
// 최적화: 효과 하나 = 그림 한 장. 움직임은 태어난 시각만 저장하고 그릴 때 계산(따로 갱신 없음). 전체 최대 ZFX.cap개.
import { defineSprite, SPRITES } from './sprites.js';
import { GATE_REWARDS, gateRewardSigns } from './run.js';

// 좀비 등장: 땅속 depth만큼 아래에서 time초 동안 기어 올라옴
// rumble: 처음 이 비율 동안은 땅속에서 흙만 들썩임 → 그다음 툭 튀어 오름(살짝 넘쳤다 내려앉음)
export const RISE = { depth: 1.8, time: 1.05, rumble: .32, ambush: .6 };   // ambush: 뒤·옆 매복 좀비는 더 빨리 탁 솟음 (road.js ROAD.ambush)

export const ZFX = {
  cap: 320,                       // 한 번에 떠 있는 효과 최대 수 (넘으면 오래된 것부터 지움)
  hit:  { life: .14, size: 1.5 },  // 칼빛 반짝 (2026-12-04 타격감: .9 → 1.5)
  arcInk: { life: .6 },
  arc:  { life: .2, inkLife: .6, size: 1.08, inkAlpha: .5 },   // 2026-12-04 사용자 「탁 칠 때 땅에 촥 그려지게, 범위 넓게」: 벤 범위만큼 바닥에 초승달 칼자국 (빛 + 오래 남는 먹 자국)
  // 2026-12-04 사용자 「죽을 때 터지는 효과가 너무 작아 안 보임」→ 연기·혼불·물방울·자국을 크게, 터지는 빛(pop)·고리를 모든 처치에
  puff: { life: .55, size: 3.0 }, // 흙먼지 연기 (예전 .42·1.9)
  pop:  { life: .22, size: 2.8 }, // 쓰러지는 순간 노란 빛살 펑
  soul: { life: .9, size: 1.3, rise: 1.9 }, // 혼불
  ring: { life: .35, size: 3.2 },
  dig:  { life: 1.5, size: 1.4, alpha: .6 }, // 땅 갈라진 흙 자국 (올라오는 동안 + 조금 더)
  dust: { life: .5, size: 1.1 },  // 흙이 갈라질 때 작은 먼지
  clods: { life: .95, n: 5, size: .34, h: 1.5, r: 1.05 },   // 튀어 오르는 흙덩이 (한 항목에 n개)
  mist: { life: 1.1, size: .85, rise: 1.1, alpha: .35 },             // 구멍에서 스며 나오는 검보랏빛 안개 (이야기의 검은 안개)
  land: { life: .45, size: 1.6 },                         // 다 올라와 발 디딜 때 흙먼지 고리
  goo:  { life: .6, n: 9, nHeavy: 13, size: .46, sp: 4.4, h: 1.1, spread: .8 },   // 벨 때 뒤로 튀는 초록 좀비 물방울 (한 항목에 n개)
  splat: { life: 2.2, size: 1.7, alpha: .7, max: 8 },   // (2026-12-05 .9초 → 2.2초 남게)
  // 2026-12-05 사용자 「좀비 터질 때 바닥에 촥 — 타격감 확실히」: 쓰러진 자리 바닥에 크게 촥 퍼지는 먹빛·연두 얼룩(맞은 쪽으로 길게) + 바닥 번쩍 충격 별
  splash: { life: 1.8, size: 3.1, alpha: .85, max: 7, sx: 1.2 },
  slam: { life: .2, size: 3.4 },   // max: 바닥에 한 번에 남는 얼룩 최대 수 (떼로 벨 때 화면이 초록으로 덮이지 않게)          // 쓰러질 때 뒤쪽 바닥에 남는 초록 얼룩
  gooGap: .03,                    // 물방울도 이 간격보다 자주 안 띄움
  hitGap: .025,
  stroke: { life: .36, size: 2.1 },   // 2026-12-04 먹 획: 쓰러질 때 몸을 가로지르는 붓 자국 (피 아님 · 먹)
  strokeGap: .04,
  inkLine: { life: 1.15, w: 1.25 },   // 일섬이 지나간 바닥 먹선 (t0 뒤 wait초에 번쩍)
  inkFlash: { life: .3, w: 1.6 },
  seal: { life: .8, size: 1.5 },      // 붉은 낙관 「斬」 (처형·방 정리)
                    // 칼빛은 이 간격(초)보다 자주 안 띄움 (떼를 한꺼번에 벨 때)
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


// 좀비 둥지 (horde.js NEST): 흙무덤 + 기울어진 깨진 비석 + 연두빛 틈. 굵은 외곽선·납작한 색 (캐주얼)
defineSprite('zNest', () => canvas(256, (g, n) => {
  const c = n / 2, ln = n * .035;
  g.lineJoin = 'round'; g.lineCap = 'round';
  // 흙무덤
  g.fillStyle = '#1c130d'; g.beginPath(); g.ellipse(c, n * .78, n * .46, n * .2, 0, Math.PI, 0); g.lineTo(c + n * .46, n * .8); g.ellipse(c, n * .8, n * .46, n * .08, 0, 0, Math.PI); g.closePath(); g.fill();
  g.fillStyle = '#8f6a46'; g.beginPath(); g.ellipse(c, n * .78, n * .43, n * .175, 0, Math.PI, 0); g.lineTo(c + n * .43, n * .79); g.ellipse(c, n * .79, n * .43, n * .06, 0, 0, Math.PI); g.closePath(); g.fill();
  g.fillStyle = '#b08658'; g.beginPath(); g.ellipse(c - n * .08, n * .68, n * .22, n * .06, -.1, 0, 7); g.fill();
  // 비석 (기울어짐, 금 감)
  g.save(); g.translate(c + n * .04, n * .64); g.rotate(.16);
  g.fillStyle = '#1c130d'; g.beginPath(); g.roundRect(-n * .13 - ln, -n * .5 - ln, n * .26 + ln * 2, n * .5 + ln * 2, n * .1); g.fill();
  g.fillStyle = '#b4bccb'; g.beginPath(); g.roundRect(-n * .13, -n * .5, n * .26, n * .5, n * .09); g.fill();
  g.fillStyle = '#6c7282'; g.fillRect(n * .03, -n * .46, n * .08, n * .44);
  g.strokeStyle = '#1c130d'; g.lineWidth = ln * .8; g.beginPath(); g.moveTo(-n * .02, -n * .5); g.lineTo(n * .03, -n * .36); g.lineTo(-n * .04, -n * .26); g.lineTo(n * .02, -n * .14); g.stroke();
  g.restore();
  // 연두빛 틈 (무덤 앞 갈라진 땅)
  g.fillStyle = '#1c130d'; g.beginPath(); g.ellipse(c - n * .05, n * .8, n * .2, n * .055, 0, 0, 7); g.fill();
  g.fillStyle = '#9cff7a'; g.beginPath(); g.moveTo(c - n * .22, n * .8); g.lineTo(c - n * .1, n * .78); g.lineTo(c - n * .02, n * .815); g.lineTo(c + n * .12, n * .79); g.lineTo(c + n * .02, n * .8); g.lineTo(c - n * .1, n * .79); g.closePath(); g.fill();
  // 해골 대신 귀여운 손 하나 (좀비 손이 쑥)
  g.fillStyle = '#1c130d'; g.beginPath(); g.ellipse(c - n * .26, n * .62, n * .06, n * .09, -.3, 0, 7); g.fill();
  g.fillStyle = '#7fc8a0'; g.beginPath(); g.ellipse(c - n * .26, n * .62, n * .045, n * .075, -.3, 0, 7); g.fill();
  for (let i = 0; i < 3; i++) { g.fillStyle = '#1c130d'; g.beginPath(); g.ellipse(c - n * .3 + i * n * .035, n * .54, n * .018, n * .04, -.3 + i * .2, 0, 7); g.fill(); }
}));

// 좀비 둥지 GPT 그림 (46번 홀린 서낭당 3종 + 부서진 3종) — 있으면 코드 그림 zNest 대신 씀
// <ART46> tools/import_art_46.py 가 채움 — 손으로 고치지 않기
export const ART46 = {"nest46_0": "./assets/x/2391d17cfccd.webp", "nestWreck46_0": "./assets/x/a715fd483057.webp", "nest46_1": "./assets/x/003873a6a420.webp", "nestWreck46_1": "./assets/x/559a44a8e3a8.webp", "nest46_2": "./assets/x/0f51e84839d3.webp", "nestWreck46_2": "./assets/x/cf9f81513770.webp"};
// </ART46>
export const NEST_LOOK = { h: 3.9, mid: .44 };   // 둥지 그림 키(정사각 칸), mid: 칸 가운데~바닥 비율(그림 바닥이 칸의 .94 → .5-.06)
export const nestLook = g => Math.floor(Math.abs(g.seed || 0) * 1000) % 3;   // 둥지 생김새 3종 (서낭나무 돌무더기·솟대·신당 단)
export const NEST_ART = typeof ART46 !== 'undefined' && Object.keys(ART46).length > 0;
if (NEST_ART) for (const [k, f] of Object.entries(ART46)) SPRITES[k] = { file: f, footY: .5, faces: -1, lazy: true };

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
  // 2026-12-05 사용자 「발바닥 모양 같아 어색 → 쫙 퍼지며 그라데이션」: 외곽선 없는 부드러운 얼룩 (가운데 진하고 가장자리로 흐려짐)
  const c = n / 2, blob = (x, y, r, a0) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(58,128,44,${a0})`); gr.addColorStop(.55, `rgba(70,150,50,${a0 * .55})`); gr.addColorStop(1, 'rgba(80,160,60,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  blob(c, c, n * .46, .8); blob(c + n * .12, c - n * .06, n * .24, .5); blob(c - n * .1, c + n * .1, n * .2, .45);
}));

// 촥 얼룩: 가운데 큰 웅덩이 + 바퀴살처럼 뻗은 굵기 다른 줄기 9개 + 끝 방울 (바닥에 눕힘). 진한 외곽선·연두 (피 아님)
defineSprite('zfxSplash', () => canvas(256, (g, n) => {
  // 2026-12-05 사용자 「발바닥 모양 같아 어색 → 쫙 퍼지면서 자연스럽게, 그라데이션」: 그림 +x(오른쪽) = 화살이 날아간 쪽
  // 외곽선 없이: 부드러운 물얼룩(눈물 모양) + 앞쪽 부채꼴로 가늘어지며 흐려지는 물줄기 + 멀수록 작고 옅은 방울. 그림은 처음 한 번만 만듦(프레임 영향 없음)
  const cx = n * .3, cy = n * .5; let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const soft = (x, y, r, col, a0) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${a0})`); gr.addColorStop(.6, `rgba(${col},${a0 * .45})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 6; i++) soft(cx + i * n * .06, cy, n * (.19 - i * .022), '52,120,40', .75 - i * .08);   // 눈물 모양 얼룩 (앞으로 갈수록 가늘고 옅게)
  /* (줄기 모양은 뾰족한 풀처럼 보여 안 씀) */ const streak = (ang, len, w, col, a0) => { const ex = cx + Math.cos(ang) * len, ey = cy + Math.sin(ang) * len, px = -Math.sin(ang) * w, py = Math.cos(ang) * w;
    const gr = g.createLinearGradient(cx, cy, ex, ey); gr.addColorStop(0, `rgba(${col},${a0})`); gr.addColorStop(.7, `rgba(${col},${a0 * .55})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(cx + px, cy + py); g.quadraticCurveTo(cx + Math.cos(ang) * len * .5 + px * .6, cy + Math.sin(ang) * len * .5 + py * .6, ex, ey); g.quadraticCurveTo(cx + Math.cos(ang) * len * .5 - px * .6, cy + Math.sin(ang) * len * .5 - py * .6, cx - px, cy - py); g.closePath(); g.fill(); };
  // 물줄기: 앞쪽 부채꼴로 뻗는 줄기마다 부드러운 방울을 이어 붙여(멀수록 작고 옅게) 쫙 퍼진 물보라처럼
  for (let i = 0; i < 11; i++) { const t = (i / 10) * 2 - 1, ang = t * .85 + (R() - .5) * .12, L = n * (.6 - Math.abs(t) * .22) * (.75 + R() * .25), w0 = n * (.055 - Math.abs(t) * .02);
    for (let j = 0; j < 9; j++) { const f = j / 8, d = n * .06 + f * L, r = w0 * (1 - f * .72); soft(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, r * 1.6, '64,150,48', .72 * (1 - f * .55)); }
    const ex = cx + Math.cos(ang) * (n * .08 + L), ey = cy + Math.sin(ang) * (n * .08 + L); g.fillStyle = 'rgba(110,205,80,.75)'; g.beginPath(); g.ellipse(ex, ey, w0 * .55, w0 * .38, ang, 0, 7); g.fill(); }
  for (let i = 0; i < 18; i++) { const ang = (R() * 2 - 1) * .95, d = n * (.3 + R() * .38), k = 1 - (d / n - .3) / .38, x = cx + Math.cos(ang) * d, y = cy + Math.sin(ang) * d;   // 흩어진 작은 방울: 멀수록 작고 옅게
    g.fillStyle = `rgba(110,205,80,${.25 + k * .5})`; g.beginPath(); g.arc(x, y, n * (.004 + k * .009), 0, 7); g.fill(); }
  for (let i = 0; i < 5; i++) { const ang = Math.PI + (R() - .5) * 1.6, d = n * (.12 + R() * .08); g.fillStyle = 'rgba(96,190,70,.45)'; g.beginPath(); g.arc(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, n * (.004 + R() * .006), 0, 7); g.fill(); }   // 뒤로 살짝 튄 방울
  soft(cx - n * .01, cy - n * .01, n * .07, '200,255,170', .55);   // 가운데 젖은 빛
}));
// 땅안개 (2026-12-05 사용자 「마을이 너무 밝아 좀비 나오는데 어색 → 안개 끼고 으스스하게」): 가장자리가 흐린 잿빛 보라 구름 (바닥에 눕혀 깔림)
defineSprite('zFog', () => canvas(128, (g, n) => {
  const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  r.addColorStop(0, 'rgba(206,202,230,.9)'); r.addColorStop(.5, 'rgba(190,186,220,.5)'); r.addColorStop(1, 'rgba(180,176,210,0)');
  g.fillStyle = r; g.fillRect(0, 0, n, n);
}));
// 2026-12-05 사용자 「방을 깨면 아래에서 어두운 기운·영혼이 올라오게」 (road.js tickDark): 검보라 안개 + 위로 떠오르는 원혼
defineSprite('darkMist', () => canvas(128, (g, n) => {
  const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  r.addColorStop(0, 'rgba(14,6,26,.95)'); r.addColorStop(.45, 'rgba(26,10,44,.8)'); r.addColorStop(.75, 'rgba(40,16,64,.35)'); r.addColorStop(1, 'rgba(40,16,64,0)');
  g.fillStyle = r; g.fillRect(0, 0, n, n);
}));
defineSprite('darkSoul', () => canvas(96, (g, n) => {
  // 원혼: 둥근 머리 + 아래로 흐느적 꼬리 (위는 연보라, 꼬리 끝은 투명)
  const gr = g.createLinearGradient(0, n * .08, 0, n * .98);
  gr.addColorStop(0, 'rgba(226,214,255,.95)'); gr.addColorStop(.45, 'rgba(160,130,230,.75)'); gr.addColorStop(1, 'rgba(90,60,170,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(n * .5, n * .08);
  g.bezierCurveTo(n * .8, n * .08, n * .82, n * .4, n * .7, n * .55);
  g.bezierCurveTo(n * .62, n * .7, n * .7, n * .82, n * .56, n * .98);
  g.bezierCurveTo(n * .5, n * .8, n * .4, n * .72, n * .36, n * .6);
  g.bezierCurveTo(n * .18, n * .45, n * .2, n * .08, n * .5, n * .08); g.fill();
  g.fillStyle = 'rgba(30,10,50,.85)';
  g.beginPath(); g.ellipse(n * .42, n * .27, n * .045, n * .07, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(n * .58, n * .27, n * .045, n * .07, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(n * .5, n * .4, n * .04, n * .055, 0, 0, 7); g.fill();
}));
export const DARK_LOOK = { step: 2.7, size: 5.2, depth: 26, souls: 7, soulLife: 1.8, soulRise: 3.4, soulSize: 1.35, edge: 2.6 };
function drawDark(S, a, now) {
  const d = a.run?.dark, L = a.darkSouls || (a.darkSouls = []);
  if (!d) { L.length = 0; return; }
  const D = DARK_LOOK, zs = a.layout?.zScale || 1, half = 6.3 * zs + 1.5, show = d.wait > 0 ? Math.max(0, 1 - d.wait / 1.2) : 1;
  // 바닥: 앞줄은 넘실넘실, 뒤로 갈수록 빽빽하게 진함
  for (let x = 0; x < D.depth; x += D.step) for (let z = -half; z <= half; z += D.step) {
    const ph = z * 1.7 + x * .9, wob = Math.sin(now * 1.6 + ph) * .55, edge = x < D.step * 1.5;
    S.add('darkMist', { x: d.x + x + wob + (edge ? .6 : 0), y: .24 + x * .002, z: z + Math.sin(now * .8 + ph) * .5, h: D.size * (edge ? .85 + .15 * Math.sin(now * 3 + ph) : 1.15), flat: true, rot: ph, alpha: show * (edge ? .7 : .92) });
  }
  // 앞쪽 끝: 서 있는 검은 연기가 일렁이며 피어오름
  for (let z = -half; z <= half; z += 1.6) { const ph = z * 2.3, u = (now * .7 + ph * .1) % 1;
    S.add('darkMist', { x: d.x + .5 + Math.sin(ph) * .3, y: .6 + u * 1.2, z: z + Math.sin(now + ph) * .3, h: D.edge * (.7 + u * .5), rot: ph, alpha: show * .55 * (1 - u) }); }
  // 원혼: 어둠 속에서 하나씩 솟아 흔들리며 올라가다 사라짐
  if (show > .5 && L.length < 40 && Math.random() < D.souls * (1 / 60)) for (let i = 0; i < 1 + (Math.random() < .3); i++)
    L.push({ x: d.x + .5 + Math.random() * 9, z: (Math.random() * 2 - 1) * half * .9, t0: now, s: .75 + Math.random() * .5, ph: Math.random() * 6 });
  let w = 0;
  for (const o of L) { const u = (now - o.t0) / D.soulLife; if (u >= 1 || u < 0) continue; L[w++] = o;
    const al = u < .2 ? u / .2 : (1 - u) / .8;
    S.add('darkSoul', { x: o.x - u * .8, y: .5 + u * D.soulRise, z: o.z + Math.sin(u * 6 + o.ph) * .4, h: D.soulSize * o.s, rot: Math.sin(u * 5 + o.ph) * .18, alpha: al * .9 }); }
  L.length = w;
}
export const FOG = { on: false,   /* 2026-12-05 사용자 「안개 잠깐 빼기」 */  step: 3.2, alpha: .17, size: 6.5 };

// 바닥 충격 별: 납작한 네 갈래 + 여덟 갈래 하얀·노란 빛 (더해 그리는 빛, 아주 짧게)
defineSprite('zfxSlam', () => canvas(128, (g, n) => {
  const c = n / 2;
  const star = (k, r1, r2, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < k * 2; i++) { const a = i * Math.PI / k, r = (i % 2 ? r2 : r1) * n; i ? g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r) : g.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.closePath(); g.fill(); };
  star(8, .48, .14, 'rgba(255,214,90,.55)'); star(4, .4, .08, 'rgba(255,250,220,.95)');
}));

// 먹 붓 획: 가운데 굵고 양끝이 가늘어지는 먹 한 획 + 마른 붓 결 (보통 그리기)
defineSprite('zfxInk', () => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  const body = (k, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(6, 34); g.bezierCurveTo(60, 34 - 22 * k, 190, 34 - 20 * k, 250, 30); g.bezierCurveTo(190, 34 + 16 * k, 60, 34 + 20 * k, 6, 34); g.fill(); };
  body(1.12, 'rgba(10,8,8,.55)'); body(1, '#141010'); body(.45, '#2a2220');
  g.strokeStyle = 'rgba(20,16,16,.7)'; g.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const y = 18 + i * 4.6, x0 = 150 + (i * 37) % 60; g.lineWidth = 1.2 + (i % 3) * .6; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 40 + (i * 13) % 40, y + (i % 2 ? 1 : -1) * 1.5); g.stroke(); }
  for (let i = 0; i < 5; i++) { g.fillStyle = '#141010'; g.beginPath(); g.arc(30 + i * 47 + (i * 17) % 20, 34 + ((i * 29) % 30) - 15, 1.6 + (i % 2) * 1.4, 0, 7); g.fill(); }
  return c; });
// 먹선 번쩍: 하얀 칼빛 띠 (빛처럼 더해 그림)
defineSprite('zfxInkGlow', () => { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
  const r = g.createLinearGradient(0, 0, 0, 32); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.5, 'rgba(255,250,230,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.beginPath(); g.moveTo(0, 16); g.quadraticCurveTo(128, -4, 256, 16); g.quadraticCurveTo(128, 36, 0, 16); g.fill(); return c; });
// 붉은 낙관 「斬」: 붉은 네모 도장 + 하얀 글씨 (처형·방 정리)
defineSprite('zfxSeal', () => canvas(128, (g, n) => {
  g.fillStyle = 'rgba(40,6,4,.6)'; g.fillRect(n * .1, n * .12, n * .82, n * .82);
  g.fillStyle = '#c8281c'; g.fillRect(n * .08, n * .08, n * .82, n * .82);
  g.strokeStyle = '#ffe8d8'; g.lineWidth = n * .04; g.strokeRect(n * .15, n * .15, n * .68, n * .68);
  g.fillStyle = '#fff4ea'; g.font = `900 ${Math.round(n * .56)}px "Noto Serif KR","Batang","Malgun Gothic",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('斬', n * .49, n * .52);
}));

// 성문 보상 현판 (run.js GATE_REWARDS): 납작한 나무 판 + 금빛 테두리 + 그림 글자 + 이름 (UI 단순하게 원칙)
const signSprite = k => { const id = 'gateSign-' + k; defineSprite(id, () => { const c = document.createElement('canvas'); c.width = 256; c.height = 208; const g = c.getContext('2d'), R = GATE_REWARDS[k];
  g.fillStyle = '#2a1a10'; g.fillRect(118, 150, 20, 58);
  g.fillStyle = '#120c08'; g.beginPath(); g.roundRect(6, 6, 244, 156, 16); g.fill();
  g.fillStyle = '#6b4226'; g.beginPath(); g.roundRect(12, 12, 232, 144, 12); g.fill();
  g.strokeStyle = '#f3c34a'; g.lineWidth = 6; g.beginPath(); g.roundRect(20, 20, 216, 128, 9); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '58px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.fillText(R.icon, 128, 66);
  g.font = '900 30px system-ui,"Malgun Gothic",sans-serif'; g.lineWidth = 7; g.strokeStyle = '#120c08'; g.strokeText(R.name, 128, 122); g.fillStyle = '#fff3c8'; g.fillText(R.name, 128, 122);
  return c; }); return id; };
const SIGN_IDS = {};

// 쓰러질 때 빛살: 노란·하얀 뾰족 빛 8갈래 + 가운데 동그란 빛 (더해 그림)
defineSprite('zfxPop', () => canvas(128, (g, n) => {
  const c = n / 2, ray = (k, w, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 16; i++) { const an = i * Math.PI / 8, r = i % 2 ? n * w : n * k * (i % 4 ? .8 : 1); g.lineTo(c + Math.cos(an) * r, c + Math.sin(an) * r); } g.closePath(); g.fill(); };
  ray(.5, .12, 'rgba(255,190,60,.85)'); ray(.36, .09, 'rgba(255,240,170,.95)');
  const r = g.createRadialGradient(c, c, 0, c, c, n * .22); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = r; g.beginPath(); g.arc(c, c, n * .22, 0, 7); g.fill();
}));

// 바닥 칼자국: 오른쪽(+x)으로 부푼 초승달. 가운데 굵고 양끝 가늘게 (빛 · 먹 두 장)
const arcPath = (g, n, w0) => { const c = n / 2, R = n * .48, A = 1.35; g.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24, an = -A + 2 * A * t; g.lineTo(c + Math.cos(an) * R, c + Math.sin(an) * R); } for (let i = 24; i >= 0; i--) { const t = i / 24, an = -A + 2 * A * t, w = n * w0 * Math.sin(Math.PI * t) ** .8; g.lineTo(c + Math.cos(an) * (R - w), c + Math.sin(an) * (R - w)); } g.closePath(); };
defineSprite('zfxArcGlow', () => canvas(256, (g, n) => { arcPath(g, n, .2); g.fillStyle = 'rgba(120,225,255,.75)'; g.fill(); arcPath(g, n, .11); g.fillStyle = '#ffffff'; g.fill(); }));
defineSprite('zfxArcInk', () => canvas(256, (g, n) => { arcPath(g, n, .16); g.fillStyle = 'rgba(28,20,16,.85)'; g.fill(); g.strokeStyle = 'rgba(28,20,16,.6)'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const an = -1.1 + i * .275, r0 = n * (.33 + (i % 3) * .03); g.lineWidth = 2 + (i % 2) * 2; g.beginPath(); g.moveTo(n / 2 + Math.cos(an) * r0, n / 2 + Math.sin(an) * r0); g.lineTo(n / 2 + Math.cos(an) * (r0 - n * .05), n / 2 + Math.sin(an) * (r0 - n * .05)); g.stroke(); } }));

let lastHit = -1, lastGoo = -1, lastStroke = -1;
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
  if (a.zfx.filter(e => e.k === 'splash').length < ZFX.splash.max) { push(a, 'splash', g.x + ux * .55, .2, g.z + uz * .55, heavy ? 1.3 : 1); a.zfx[a.zfx.length - 1].rot = Math.atan2(uz, ux) - Math.PI / 2; }   /* 바닥 그림 rot 0 = 화면 오른쪽(+z) → 맞은 방향으로 돌림 (화면에서 확인함) */
  push(a, 'slam', g.x, .23, g.z, heavy ? 1.3 : 1);
  if (a.zfx.filter(e => e.k === 'splat').length < ZFX.splat.max) { push(a, 'splat', g.x + ux * .55, .21, g.z + uz * .55, heavy ? 1.2 : 1); a.zfx[a.zfx.length - 1].rot = Math.atan2(uz, ux); }
  { const t = a.elapsed || 0; if (!(t - lastStroke < ZFX.strokeGap && t >= lastStroke)) { lastStroke = t; push(a, 'stroke', g.x, 1.0, g.z, heavy ? 1.25 : 1); a.zfx[a.zfx.length - 1].rot = (ux >= 0 ? -1 : 1) * (.45 + (Math.abs(g.x * 13 + g.z * 7) % 1) * .5); } }
  push(a, 'puff', g.x, .7, g.z, heavy ? 1.2 : 1);
  push(a, 'soul', g.x, .9, g.z);
  push(a, 'ring', g.x, .21, g.z, heavy ? 1.2 : .85);
  push(a, 'pop', g.x, 1.1, g.z, heavy ? 1.25 : 1);
}

// 일섬 먹선: (x0,z0)→(x1,z1) 바닥에 먹 한 획. wait초 뒤 번쩍(zfxInkFlash)
export function zfxInkLine(a, x0, z0, x1, z1, wait = .2) {
  const L = Math.hypot(x1 - x0, z1 - z0); if (L < .3) return;
  push(a, 'inkLine', (x0 + x1) / 2, .22, (z0 + z1) / 2, 1); const e = a.zfx[a.zfx.length - 1]; e.len = L + 1.2; e.rot = Math.atan2(-(z1 - z0), x1 - x0); e.wait = wait;
}
export function zfxInkFlash(a, c) {
  const L = Math.hypot(c.x1 - c.x0, c.z1 - c.z0); if (L < .3) return;
  push(a, 'inkFlash', (c.x0 + c.x1) / 2, .3, (c.z0 + c.z1) / 2, 1); const e = a.zfx[a.zfx.length - 1]; e.len = L + 1.6; e.rot = Math.atan2(-(c.z1 - c.z0), c.x1 - c.x0);
}
// 베기가 맞았을 때 바닥에 초승달 칼자국 (core.js resolveSwing). ang = 벤 방향(라디안, sin=x·cos=z), range = 벤 거리, full = 4타 회오리(한 바퀴)
export function zfxSlash(a, f, ang, range, full) {
  const rot = Math.atan2(-Math.cos(ang), Math.sin(ang)), s = range * 2 * ZFX.arc.size;
  for (const k of full ? [0, Math.PI * .66, Math.PI * 1.33] : [0]) { push(a, 'arc', f.x, .23, f.z, s); const e = a.zfx[a.zfx.length - 1]; e.rot = rot + k; push(a, 'arcInk', f.x, .21, f.z, s); a.zfx[a.zfx.length - 1].rot = rot + k; }
}
// 붉은 낙관 도장 (처형 · 방 마지막 한 마리)
export function zfxSeal(a, x, z, big = false) { push(a, 'seal', x, 1.6, z, big ? 1.5 : 1.1); }

// 좀비가 땅에서 올라오기 시작할 때 (horde.js). time = 올라오는 시간
export function zfxDig(a, g, time) {
  push(a, 'dig', g.x, .2, g.z, 1);
  push(a, 'dust', g.x, .35, g.z, 1);
  push(a, 'mist', g.x, .3, g.z, 1);
  // 흙덩이는 땅이 터지는 순간(들썩임이 끝날 때)에 맞춰 늦게 시작
  const L = a.zfx; push(a, 'clods', g.x, .2, g.z, 1); L[L.length - 1].t0 += (time || RISE.time) * RISE.rumble * .9;
}
// 다 올라와 발 디딜 때 (horde.js)
// 2026-12-05 사용자 「둥지에서 우르르 나올 때 먼지가 우르르」: 둘레에 흙먼지 연기 n개 (효과 하나 = 그림 한 장, ZFX.cap 안)
export function zfxDust(a, x, z, n = 1, spread = 1, s = 1.2) { for (let i = 0; i < n; i++) { const t = a.random() * 6.283, d = spread * Math.sqrt(a.random()); push(a, 'puff', x + Math.cos(t) * d, .5 + a.random() * .4, z + Math.sin(t) * d, s * (.8 + a.random() * .4)); } }
export function zfxLand(a, g) { push(a, 'land', g.x, .2, g.z, 1); }

// 그리기 (render.js가 캐릭터와 함께 부름). 다 끝난 것은 여기서 지움
export function drawZfx(r, a) {
  const L = a.zfx || [], S = r.sprites; if (!S) return;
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
    else if (e.k === 'splash') { const o = Math.min(1, u / .16), grow = 1 - (1 - o) * (1 - o) * (1 - o), fade = u > .45 ? (1 - u) / .55 : 1; S.add('zfxSplash', { x: e.x, y: e.y, z: e.z, h: C.size * e.s * (.35 + grow * .7), sx: C.sx * (.8 + grow * .2), flat: true, rot: e.rot || 0, alpha: fade * C.alpha }); }   // 쫙 퍼지며(처음 빠르고 끝에 느리게) 천천히 흐려짐
    else if (e.k === 'slam') { S.add('zfxSlam', { x: e.x, y: e.y, z: e.z, h: C.size * e.s * (.5 + u * .9), flat: true, rot: e.seed, alpha: 1 - u, glow: true }); }
    else if (e.k === 'splat') { const grow = Math.min(1, u * 8), fade = u > .6 ? (1 - u) / .4 : 1; S.add('zfxSplat', { x: e.x, y: e.y, z: e.z, h: C.size * e.s * (.4 + grow * .6), flat: true, rot: e.rot || 0, alpha: fade * C.alpha }); }
    else if (e.k === 'stroke') { const wipe = Math.min(1, u / .22), fade = u > .45 ? 1 - (u - .45) / .55 : 1; S.add('zfxInk', { x: e.x, y: e.y - .5, z: e.z, h: C.size * .32 * e.s, sx: 4 * wipe, rot: e.rot, alpha: fade * .95 }); }
    else if (e.k === 'inkLine') { const w = e.wait / C.life, grow = Math.min(1, u / Math.max(.05, w * .6)), fade = u > .55 ? 1 - (u - .55) / .45 : 1; S.add('zfxInk', { x: e.x, y: e.y, z: e.z, h: C.w, sx: e.len / C.w * grow, flat: true, rot: e.rot, alpha: fade * .92 }); }
    else if (e.k === 'inkFlash') { S.add('zfxInkGlow', { x: e.x, y: e.y, z: e.z, h: C.w * (1 + u * .6), sx: e.len / C.w, flat: true, rot: e.rot, alpha: (1 - u), glow: true }); }
    else if (e.k === 'seal') { const pop = u < .12 ? 1.6 - (u / .12) * .6 : 1, fade = u > .7 ? (1 - u) / .3 : 1; S.add('zfxSeal', { x: e.x, y: e.y + u * .3, z: e.z, h: C.size * e.s * pop, rot: -.12, alpha: fade, top: true }); }
    else if (e.k === 'arc') { const o = 1 - (1 - u) * (1 - u); S.add('zfxArcGlow', { x: e.x, y: e.y, z: e.z, h: e.s * (.9 + o * .14), flat: true, rot: e.rot, alpha: 1 - u, glow: true }); }
    else if (e.k === 'arcInk') S.add('zfxArcInk', { x: e.x, y: e.y, z: e.z, h: e.s, flat: true, rot: e.rot, alpha: (u < .1 ? u / .1 : 1 - (u - .1) / .9) * ZFX.arc.inkAlpha });
    else if (e.k === 'pop') S.add('zfxPop', { x: e.x, y: e.y, z: e.z, h: C.size * e.s * (.55 + u * .75), rot: e.seed, alpha: 1 - u * u, glow: true });
    else if (e.k === 'ring') S.add('zfxRing', { x: e.x, y: e.y, z: e.z, h: C.size * (e.s || 1) * (.4 + u * .8), flat: true, alpha: (1 - u) * .8, glow: true });
  }
  L.length = w;
  { const signs = gateRewardSigns(a); if (signs) for (const sg of signs) { const id = SIGN_IDS[sg.k] || (SIGN_IDS[sg.k] = signSprite(sg.k)); S.add(id, { x: sg.x, y: 1.15, z: sg.z, h: 2.1 + .06 * Math.sin(now * 4 + sg.z), facing: -1 }); } }
  drawDark(S, a, now);
  { const p = a.fighters?.[0]; if (FOG.on && p && a.run && a.layout?.road) {   // 땅안개: 세상에 붙어 천천히 흐름 (주인공 따라 안 움직임)
    const k0 = Math.floor((p.x - 26) / FOG.step), k1 = Math.ceil((p.x + 12) / FOG.step);
    for (let k = k0; k <= k1; k++) { const h1 = Math.sin(k * 12.9898) * 43758.5453, f = h1 - Math.floor(h1);
      for (let j = 0; j < 2; j++) { const ph = f * 6.28 + j * 3.1; S.add('zFog', { x: k * FOG.step + Math.sin(now * .05 + ph) * 1.2, y: .28 + j * .06, z: Math.sin(now * .06 + ph) * 6.5 + (j ? -2.2 : 2.2), h: FOG.size * (.85 + f * .5), flat: true, rot: ph, alpha: FOG.alpha * (.7 + f * .6) }); } } } }
  if (NEST_ART) for (const w of a.horde?.wrecks || []) S.add('nestWreck46_' + w.v, { x: w.x, y: NEST_LOOK.h * NEST_LOOK.mid, z: w.z, h: NEST_LOOK.h, facing: -1 });   // 부서진 서낭당 잔해
  for (const g of a.horde?.grunts || []) if (g.nest && !g.dead) {   // 좀비 둥지: 바닥 갈라짐 + 무덤 (맞거나 좀비를 뱉으면 움찔 커짐) + 연두 안개
    const k = 1 + (g.pulse || 0) * .5 + (g.flash > 0 ? .08 : 0), sh = g.flash > 0 ? Math.sin(now * 60) * .06 : 0;
    S.add('zfxDig', { x: g.x, y: .05, z: g.z, h: 4.2, flat: true, rot: g.seed, alpha: .85 });
    if (NEST_ART) S.add('nest46_' + nestLook(g), { x: g.x + sh, y: NEST_LOOK.h * NEST_LOOK.mid * k, z: g.z, h: NEST_LOOK.h * k, facing: -1 });
    else S.add('zNest', { x: g.x + sh, y: 1.55 * k, z: g.z, h: 3.5 * k, facing: -1 });
    const v = (now * .5 + g.seed) % 1; S.add('zfxMist', { x: g.x + Math.sin(now + g.seed) * .3, y: .6 + v * 1.8, z: g.z, h: 1 + v, alpha: (v < .2 ? v / .2 : (1 - v) / .8) * .55 });
  }
  for (const g of a.horde?.grunts || []) if (g.execUntil > now && !g.dead) { const k = .85 + .15 * Math.sin(now * 14); S.add('zfxSeal', { x: g.x, y: 2.5 * (g.size || 1), z: g.z, h: .85 * k, rot: -.12, alpha: .95, top: true }); }
}

// 시간 흐름 (2026-12-05 사용자 「마을이 너무 밝음 → 안개·으스스」 + 「하다 보면 어두워지게」. 날씨(비·눈·낙엽·번개)는 사용자 요청으로 뺌)
// - 방이 넘어갈수록 해 질 녘 → 한밤 (방 안에서도 조금씩 어두워짐). 화면 가장자리 어둠 + 색 (따뜻한 노을 → 푸른 밤)
// 화면 위 DOM 층(#mood)만 바꿈 — 게임 계산(arena)은 건드리지 않음
export const DUSK = {
  on: false,   // 2026-12-05 사용자 「맵·좀비가 뿌옇다 → 덮개 전부 빼서 원래 밝기로」 (다시 켜려면 true)
  dusk: { edge: .38, tint: [120, 64, 52, .16] },
  night: { edge: .68, tint: [18, 26, 70, .34] },
  roomCreep: .06,      // 방 안에서 시간이 갈수록 이만큼 더 어두워짐 (90초에 걸쳐)
};
let duskSt = { key: '', t0: 0 };
const lerp = (a, b, k) => a + (b - a) * k;

export function weatherTick(arena, started) {
  const run = arena?.run, on = DUSK.on && started && !!run && !!arena.layout?.road;
  let el = document.getElementById('mood');
  if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'mood'; el.innerHTML = '<i></i><i></i>'; document.getElementById('world').after(el); }
  el.classList.toggle('on', on); if (!on) return;
  const now = performance.now() / 1000, rooms = Math.max(2, run.rooms || 10), key = (run.chapter | 0) + ':' + (run.room | 0);
  if (key !== duskSt.key) duskSt = { key, t0: now };
  const k = Math.min(1, (run.room | 0) / (rooms - 1) + Math.min(1, (now - duskSt.t0) / 90) * DUSK.roomCreep), D = DUSK.dusk, N = DUSK.night;
  el.style.setProperty('--edge', lerp(D.edge, N.edge, k).toFixed(3));
  el.style.setProperty('--tint', `rgba(${D.tint.map((v, i) => i < 3 ? Math.round(lerp(v, N.tint[i], k)) : lerp(v, N.tint[i], k).toFixed(3)).join(',')})`);
}
