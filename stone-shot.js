// 돌팔매 좀비가 던지는 돌 (빛 구슬 대신). render.js drawShots에서 b.stone이면 이걸로 그림
import { defineSprite, useArt, SPRITES } from './sprites.js';
function canvas(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return c; }
defineSprite('stoneShot', () => canvas(128,   // 크기는 꼭 2의 거듭제곱(64·128…) — 아니면 WebGL1에서 검은 네모로 나옴
 (g, n) => {
  const pts = [[.22, .38], [.42, .18], [.7, .22], [.84, .45], [.76, .74], [.5, .84], [.24, .7]].map(([x, y]) => [x * n, y * n]);
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  g.lineJoin = 'round'; g.lineWidth = n * .1; g.strokeStyle = '#1b1820'; path(); g.stroke();
  g.fillStyle = '#8d8794'; path(); g.fill();
  g.save(); path(); g.clip(); g.fillStyle = '#6a6472'; g.beginPath(); g.ellipse(n * .62, n * .7, n * .36, n * .22, -.4, 0, 7); g.fill();
  g.fillStyle = '#b9b3c0'; g.beginPath(); g.ellipse(n * .42, n * .36, n * .14, n * .08, -.5, 0, 7); g.fill(); g.restore();
}));
useArt('stoneShot', 's21-pebble');   // GPT 21번 작은 돌멩이 그림이 있으면 그걸로
// 2026-12-04 사용자 「돌이 잘 안 보임」: 돌 뒤에 밝은 원 + 진한 테두리 (어느 바닥에서도 보이게)
defineSprite('stoneHalo', () => canvas(128, (g, n) => {
  const c = n / 2;
  g.fillStyle = 'rgba(255,243,196,.9)'; g.beginPath(); g.arc(c, c, n * .4, 0, 7); g.fill();
  g.lineWidth = n * .09; g.strokeStyle = '#1b1820'; g.beginPath(); g.arc(c, c, n * .4, 0, 7); g.stroke();
  g.lineWidth = n * .035; g.strokeStyle = '#ff5a3a'; g.beginPath(); g.arc(c, c, n * .46, 0, 7); g.stroke();
}));
// 낫 던지는 좀비의 낫: 초승달 날 + 나무 자루 + 두꺼운 외곽선 (빙글빙글 돌며 날아감)
defineSprite('sickleSpin', () => canvas(128, (g, n) => {
  const c = n / 2;
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#1b1820';
  g.lineWidth = n * .16; g.beginPath(); g.moveTo(c, c); g.lineTo(c - n * .3, c + n * .3); g.stroke();
  g.lineWidth = n * .09; g.strokeStyle = '#8a5a2e'; g.beginPath(); g.moveTo(c, c); g.lineTo(c - n * .3, c + n * .3); g.stroke();
  const blade = () => { g.beginPath(); g.arc(c + n * .02, c - n * .02, n * .36, -Math.PI * .95, .15); g.arc(c + n * .1, c + n * .06, n * .26, .1, -Math.PI * .85, true); g.closePath(); };
  g.lineWidth = n * .07; g.strokeStyle = '#1b1820'; blade(); g.stroke(); g.fillStyle = '#dfe6ee'; blade(); g.fill();
  g.lineWidth = n * .03; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(c + n * .02, c - n * .02, n * .33, -Math.PI * .8, -.1); g.stroke();
}));
// 통나무 굴리는 좀비의 통나무: 가로로 누운 굵은 통나무 (그림 가운데 띠) + 두꺼운 외곽선 + 나이테
defineSprite('rollLog', () => canvas(256, (g, n) => {
  const y0 = n * .4, hh = n * .2;
  g.lineJoin = 'round'; g.lineWidth = n * .035; g.strokeStyle = '#1b1820';
  g.fillStyle = '#8a5a2e'; g.fillRect(n * .06, y0, n * .88, hh); g.strokeRect(n * .06, y0, n * .88, hh);
  g.fillStyle = '#6a4220'; for (let i = 0; i < 7; i++) g.fillRect(n * (.12 + i * .12), y0 + hh * (.2 + .25 * (i % 3)), n * .07, hh * .12);
  for (const x of [.06, .94]) { g.fillStyle = '#d9b07a'; g.beginPath(); g.ellipse(n * x, y0 + hh / 2, n * .035, hh * .55, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(n * x, y0 + hh / 2, n * .015, hh * .25, 0, 0, 7); g.stroke(); }
}));
// 바위 굴리는 좀비의 큰 바위 (enemies.js rollRock): 둥근 바위 + 두꺼운 외곽선 + 금 (굴러가며 돌아감)
defineSprite('rollRock', () => canvas(128, (g, n) => {
  const c = n / 2, R = n * .42;
  g.lineJoin = 'round'; g.lineWidth = n * .08; g.strokeStyle = '#1b1820';
  g.fillStyle = '#9a8f80'; g.beginPath(); for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI * 2, r = R * (.9 + .1 * Math.sin(i * 2.3)); g[i ? 'lineTo' : 'moveTo'](c + Math.cos(t) * r, c + Math.sin(t) * r); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#6f6558'; g.beginPath(); g.ellipse(c + n * .1, c + n * .12, n * .24, n * .16, -.4, 0, 7); g.fill();
  g.fillStyle = '#c9bfae'; g.beginPath(); g.ellipse(c - n * .12, c - n * .14, n * .12, n * .07, -.5, 0, 7); g.fill();
  g.lineWidth = n * .03; g.beginPath(); g.moveTo(c - n * .05, c - n * .3); g.lineTo(c + n * .04, c - n * .05); g.lineTo(c - n * .1, c + n * .18); g.moveTo(c + n * .04, c - n * .05); g.lineTo(c + n * .26, c + n * .02); g.stroke();
}));
export function drawStone(r, b) {
  const S = r.sprites; if (!S) return false;
  r.draw('gruntShadow', b.x, 0, b.z, 0, b.r * .8, 0, 0, .4);
  S.add('stoneHalo', { x: b.x, y: .9, z: b.z, h: .95, alpha: .85 + .15 * Math.sin(r.clock * 20) });
  S.add('stoneShot', { x: b.x, y: .9, z: b.z, h: .7, rot: r.clock * 12, top: true });
  return true;
}

// ── 챕터 2 대숲길 새 좀비 그림 (2026-12-04): 날아가는 불항아리 · 불바다 · 대나무 창 · 죽창 겨눔 줄 ──
// 진짜 그림(GPT 41번)이 오면 바꿈. 지금은 캔버스로 그린 임시 그림
defineSprite('firepotJar', () => canvas(128, (g, n) => {
  g.lineJoin = 'round'; g.lineWidth = n * .07; g.strokeStyle = '#1b1820';
  g.fillStyle = '#9a4a2a'; g.beginPath(); g.ellipse(n * .5, n * .6, n * .3, n * .27, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#7a3a22'; g.fillRect(n * .38, n * .26, n * .24, n * .1); g.strokeRect(n * .38, n * .26, n * .24, n * .1);
  g.fillStyle = '#d8b25a'; g.fillRect(n * .22, n * .55, n * .56, n * .07);
  g.fillStyle = '#ffb02a'; g.beginPath(); g.moveTo(n * .5, n * .02); g.quadraticCurveTo(n * .66, n * .18, n * .5, n * .27); g.quadraticCurveTo(n * .36, n * .16, n * .5, n * .02); g.fill();
  g.fillStyle = '#fff2a0'; g.beginPath(); g.ellipse(n * .5, n * .19, n * .05, n * .06, 0, 0, 7); g.fill();
}));
defineSprite('firePatch', () => canvas(256, (g, n) => {
  const c = n / 2, R = n * .46;
  const grd = g.createRadialGradient(c, c, R * .1, c, c, R); grd.addColorStop(0, 'rgba(255,230,120,.95)'); grd.addColorStop(.45, 'rgba(255,140,40,.85)'); grd.addColorStop(.85, 'rgba(200,50,20,.55)'); grd.addColorStop(1, 'rgba(120,20,10,0)');
  g.fillStyle = grd; g.beginPath(); for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI * 2, r = R * (.82 + .18 * Math.sin(i * 2.7)); g[i ? 'lineTo' : 'moveTo'](c + Math.cos(t) * r, c + Math.sin(t) * r); } g.fill();
  g.fillStyle = 'rgba(255,250,200,.9)'; for (const [x, y, r] of [[.42, .45, .06], [.6, .52, .05], [.5, .62, .04]]) { g.beginPath(); g.arc(x * n, y * n, r * n, 0, 7); g.fill(); }
}));
defineSprite('spearPole', () => canvas(256, (g, n) => {
  // 세로로 선 대나무 창 (rot으로 기울임). 위가 창끝
  g.lineJoin = 'round'; g.strokeStyle = '#1b1820'; g.lineWidth = n * .03;
  g.fillStyle = '#8fbf4a'; g.fillRect(n * .47, n * .16, n * .06, n * .8); g.strokeRect(n * .47, n * .16, n * .06, n * .8);
  g.fillStyle = '#5e8f2a'; for (let y = .3; y < .95; y += .16) g.fillRect(n * .465, n * y, n * .07, n * .02);
  g.fillStyle = '#d9e8b0'; g.beginPath(); g.moveTo(n * .5, n * .02); g.lineTo(n * .56, n * .18); g.lineTo(n * .44, n * .18); g.closePath(); g.fill(); g.stroke();
}));
// ── 챕터 3 도깨비 궁궐 새 좀비 임시 그림: 도깨비불 · 하회탈 ──
defineSprite('wispOrb', () => canvas(128, (g, n) => {
  const c = n / 2, grd = g.createRadialGradient(c, c * 1.1, n * .05, c, c * 1.1, n * .46);
  grd.addColorStop(0, 'rgba(230,250,255,1)'); grd.addColorStop(.35, 'rgba(110,200,255,.95)'); grd.addColorStop(.8, 'rgba(60,110,255,.5)'); grd.addColorStop(1, 'rgba(40,60,200,0)');
  g.fillStyle = grd; g.beginPath(); g.moveTo(c, n * .04); g.quadraticCurveTo(n * .86, n * .44, n * .8, n * .7); g.quadraticCurveTo(n * .7, n * .96, c, n * .96); g.quadraticCurveTo(n * .3, n * .96, n * .2, n * .7); g.quadraticCurveTo(n * .14, n * .44, c, n * .04); g.fill();
  g.fillStyle = '#1b1830'; for (const x of [.4, .6]) { g.beginPath(); g.ellipse(n * x, n * .66, n * .05, n * .075, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; for (const x of [.41, .61]) { g.beginPath(); g.arc(n * x, n * .64, n * .018, 0, 7); g.fill(); }
}));
defineSprite('maskFace', () => canvas(128, (g, n) => {
  // 웃는 하회탈 (왼쪽을 봄): 살구빛 나무 탈, 초승달 눈, 크게 웃는 입
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#2a1c14'; g.lineWidth = n * .05;
  g.fillStyle = '#e9c48e'; g.beginPath(); g.ellipse(n * .5, n * .5, n * .36, n * .44, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#d99a66'; for (const x of [.3, .7]) { g.beginPath(); g.ellipse(n * x, n * .58, n * .07, n * .05, 0, 0, 7); g.fill(); }
  g.lineWidth = n * .045; for (const x of [.36, .64]) { g.beginPath(); g.arc(n * x, n * .44, n * .08, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.beginPath(); g.arc(n * .5, n * .6, n * .2, Math.PI * .15, Math.PI * .85); g.stroke();
  g.lineWidth = n * .03; g.beginPath(); g.moveTo(n * .3, n * .27); g.quadraticCurveTo(n * .5, n * .2, n * .7, n * .27); g.stroke();
}));
// ── 챕터 4 안개 늪 새 좀비 임시 그림: 독침 · 독 웅덩이 ──
defineSprite('spitGlob', () => canvas(64, (g, n) => {
  const c = n / 2, grd = g.createRadialGradient(c * .8, c * .8, n * .04, c, c, n * .42);
  grd.addColorStop(0, '#f0c8ff'); grd.addColorStop(.5, '#a24ad8'); grd.addColorStop(1, '#4a1a6a');
  g.fillStyle = grd; g.beginPath(); g.arc(c, c, n * .36, 0, 7); g.fill(); g.strokeStyle = '#1c3a12'; g.lineWidth = n * .05; g.stroke();
}));
defineSprite('mirePatch', () => canvas(128, (g, n) => {
  const c = n / 2; g.fillStyle = 'rgba(60,120,30,.55)'; g.beginPath();
  for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, r = n * (.4 + .06 * Math.sin(i * 2.7)); g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill();
  g.fillStyle = 'rgba(140,220,70,.6)'; g.beginPath(); g.ellipse(c, c, n * .3, n * .26, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(220,255,160,.75)'; for (const [x, y, r] of [[.38, .42, .05], [.6, .55, .04], [.5, .36, .03], [.44, .62, .035]]) { g.beginPath(); g.arc(n * x, n * y, n * r, 0, 7); g.fill(); }
}));
// ── 챕터 5 산성 새 좀비 임시 그림: 화살 · 포탄 ──
defineSprite('arrowShaft', () => canvas(64, (g, n) => {
  g.lineCap = 'round'; g.strokeStyle = '#3a2a1a'; g.lineWidth = n * .07; g.beginPath(); g.moveTo(n * .5, n * .12); g.lineTo(n * .5, n * .88); g.stroke();
  g.fillStyle = '#d8d8d0'; g.beginPath(); g.moveTo(n * .5, n * .98); g.lineTo(n * .38, n * .8); g.lineTo(n * .62, n * .8); g.fill();
  g.fillStyle = '#c84a3a'; g.beginPath(); g.moveTo(n * .5, n * .26); g.lineTo(n * .34, n * .06); g.lineTo(n * .5, n * .14); g.lineTo(n * .66, n * .06); g.fill();
}));
// 화살 궤적 꼬리: 아래(머리 쪽)가 밝고 위(꼬리)로 갈수록 사라지는 가는 빛줄기
defineSprite('arrowTrail', () => canvas(64, (g, n) => {
  const grd = g.createLinearGradient(0, 0, 0, n); grd.addColorStop(0, 'rgba(255,240,200,0)'); grd.addColorStop(.7, 'rgba(255,236,180,.55)'); grd.addColorStop(1, 'rgba(255,255,240,.95)');
  g.fillStyle = grd; g.beginPath(); g.moveTo(n * .5, 0); g.lineTo(n * .62, n); g.lineTo(n * .38, n); g.closePath(); g.fill();
}));
// 좀비 머리 위 예고: 빨간 「!」(곧 달려듦) · 금관(우두머리)
// 활 합체 꼬리: 불화살(주황 불꽃) · 번개 화살(하늘색 번개)
for (const [id, c0, c1, c2] of [['arrowTrailFire', 'rgba(255,80,20,0)', 'rgba(255,120,30,.75)', 'rgba(255,240,150,1)'], ['arrowTrailZap', 'rgba(80,180,255,0)', 'rgba(110,220,255,.8)', 'rgba(235,252,255,1)']])
  defineSprite(id, () => canvas(64, (g, n) => { const grd = g.createLinearGradient(0, 0, 0, n); grd.addColorStop(0, c0); grd.addColorStop(.6, c1); grd.addColorStop(1, c2);
    g.fillStyle = grd; g.beginPath(); g.moveTo(n * .5, 0); g.lineTo(n * .78, n); g.lineTo(n * .22, n); g.closePath(); g.fill(); }));
defineSprite('aiAlert', () => canvas(64, (g, n) => {
  g.lineJoin = 'round'; g.fillStyle = '#ff3b2f'; g.strokeStyle = '#2a0a06'; g.lineWidth = n * .08;
  g.beginPath(); g.moveTo(n * .38, n * .08); g.lineTo(n * .62, n * .08); g.lineTo(n * .56, n * .64); g.lineTo(n * .44, n * .64); g.closePath(); g.stroke(); g.fill();
  g.beginPath(); g.arc(n * .5, n * .82, n * .1, 0, 7); g.stroke(); g.fill();
}));
defineSprite('aiCrown', () => canvas(64, (g, n) => {
  g.lineJoin = 'round'; g.fillStyle = '#ffc93a'; g.strokeStyle = '#3a2406'; g.lineWidth = n * .06;
  g.beginPath(); g.moveTo(n * .12, n * .78); g.lineTo(n * .16, n * .3); g.lineTo(n * .34, n * .52); g.lineTo(n * .5, n * .18); g.lineTo(n * .66, n * .52); g.lineTo(n * .84, n * .3); g.lineTo(n * .88, n * .78); g.closePath(); g.stroke(); g.fill();
  g.fillStyle = '#e8402e'; g.beginPath(); g.arc(n * .5, n * .62, n * .07, 0, 7); g.fill();
}));
defineSprite('cannonBall', () => canvas(64, (g, n) => {
  const c = n / 2, grd = g.createRadialGradient(c * .75, c * .75, n * .03, c, c, n * .42);
  grd.addColorStop(0, '#9a9a9a'); grd.addColorStop(.6, '#3a3a3e'); grd.addColorStop(1, '#151518');
  g.fillStyle = grd; g.beginPath(); g.arc(c, c, n * .4, 0, 7); g.fill();
  g.strokeStyle = '#ffb04a'; g.lineWidth = n * .05; g.beginPath(); g.moveTo(c + n * .2, c - n * .3); g.quadraticCurveTo(c + n * .36, c - n * .46, c + n * .3, c - n * .48); g.stroke();
}));
export function drawChapterFoes(r, arena) {
  const S = r.sprites; if (!S) return;
  for (const m of arena.mire || []) { const k = Math.max(0, Math.min(1, m.life / .6, (m.max - m.life) / .2 + .3)), w = 1 + .04 * Math.sin(r.clock * 4 + m.x);
    S.add('mirePatch', { x: m.x, y: .2, z: m.z, h: m.r * 2.2 * w, flat: true, rot: m.z, alpha: .9 * k }); }
  for (const o of arena.wisps || []) { const k = Math.min(1, o.life / .4, o.age / .25), y = 1.1 + Math.sin(r.clock * 5 + o.x) * .15;
    r.draw('gruntShadow', o.x, 0, o.z, 0, .35, 0, 0, .3 * k); S.add('wispOrb', { x: o.x, y, z: o.z, h: .95 * k, alpha: .95 * k, rot: Math.sin(r.clock * 7 + o.z) * .15 }); }
  for (const f of arena.fires || []) { const k = Math.min(1, f.life / .5, (3.2 - f.life) / .2 + .3), w = 1 + .05 * Math.sin(r.clock * 9 + f.x);
    S.add('firePatch', { x: f.x, y: .21, z: f.z, h: f.r * 2.2 * w, flat: true, rot: r.clock * .6 + f.z, alpha: .9 * Math.max(0, Math.min(1, k)) });
    if (Math.random() < .25) arena.burst?.(f.x + (Math.random() - .5) * f.r * 1.4, f.z + (Math.random() - .5) * f.r * 1.4, 0xff9a3a, 1); }
  for (const o of arena.pots || []) { const k = 1 - o.t / o.max, x = o.fx + (o.x - o.fx) * k, z = o.fz + (o.z - o.fz) * k, y = 1.1 + Math.sin(k * Math.PI) * 3.2;
    if (o.arrow) { const yy = 6.5 * (1 - k) + .3; S.add('arrowShaft', { x: o.x, y: yy, z: o.z, h: 1.1, rot: -Math.PI / 2, alpha: Math.min(1, k * 3) }); continue; }
    const yy = o.shell ? 1.2 + Math.sin(k * Math.PI) * 5 : y;
    r.draw('gruntShadow', x, 0, z, 0, o.shell ? .8 : .5, 0, 0, .35); S.add(o.shell ? 'cannonBall' : o.poison ? 'spitGlob' : 'firepotJar', { x, y: yy, z, h: o.shell ? .75 : o.poison ? .5 : .7, rot: r.clock * 9 }); }
  for (const g of arena.horde?.grunts || []) if (g.kind === 'spear' && g.charge > 0 && g.dashAng !== undefined) {
    const sx = Math.sin(g.dashAng), cz = Math.cos(g.dashAng), k = 1 - g.charge / .7, L = 12 * .22 + 1.9, n = Math.round(L / .45);
    for (let i = 1; i <= n; i++) { if (i / n > k * 1.2 + .15) break; const d = i * .45; r.draw('charge-light', g.x + sx * d, .25, g.z + cz * d, g.dashAng, 1, .5, 0, .35 + .5 * k); } }
}

// GPT 41번 던지는 것 그림이 들어와 있으면 위 임시 코드 그림을 그 그림으로 바꿈 (도깨비불·독 웅덩이·화살·포탄·불항아리)
// <ART41> tools/import_art_41.py 가 채움 — 손으로 고치지 않기
export const ART41 = {"firepotJar": "./assets/x/a018d4cbe8bd.webp", "fireBall": "./assets/x/84fd7930f963.webp", "wispOrb": "./assets/x/356e4285c18a.webp", "mirePatch": "./assets/x/41e1e52a2aa1.webp", "arrowShaft": "./assets/x/7e5f51b6f485.webp", "cannonBall": "./assets/x/a1e5dd431ab8.webp"};
// </ART41>
for (const [k, f] of Object.entries(ART41)) SPRITES[k] = { file: f, footY: .5, faces: -1, lazy: true };
// GPT 43번 던지는 좀비 물건 (바위·낫·바위 조각·통나무) — 위 코드 그림 대신 씀
// <ART43> tools/import_art_43.py 가 채움 — 손으로 고치지 않기
export const ART43 = {"rollRock": "./assets/x/e66d51115335.webp", "sickleSpin": "./assets/x/66e46f56ec26.webp", "rockBits": "./assets/x/aaed325362c1.webp", "rollLog": "./assets/x/cf3254601615.webp"};
// </ART43>
for (const [k, f] of Object.entries(ART43)) SPRITES[k] = { file: f, footY: .5, faces: -1, lazy: true };
