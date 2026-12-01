// 보스 발사체 (리벳 아레나의 3D 덩어리 대신): 보스마다 어울리는 납작한 2D 그림 + 꼬리 + 터지는 모습
// - rock 좀비 대장: 돌덩이 (빙글빙글)
// - fire 불 도깨비: 붉은 도깨비불
// - web  거미 요괴: 거미줄 뭉치 — 맞으면 잠깐 느려짐
// - ice  얼음 귀신: 고드름 조각 — 맞으면 아주 잠깐 느려짐
// - wisp 도깨비 왕: 푸른 도깨비불
// boss.js가 쏠 때 look을 붙이고, render.js drawShots가 drawBossShot으로 그림. 맞거나 벽에 닿으면 bossShotPop
import { SPRITES, defineSprite, useArt } from './sprites.js';

export const SHOT_LOOK = {
  rock: { slow: 0, col: '#c9b8a0', name: '' },
  fire: { slow: 0, col: '#ff8a2a', name: '' },
  web: { slow: 1.6, col: '#f2f0ff', name: '거미줄!' },
  ice: { slow: .9, col: '#9fe6ff', name: '꽁꽁!' },
  wisp: { slow: 0, col: '#6ad8ff', name: '' },
};
const INK = '#12152A';
const cv = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return c; };
// 불꽃 모양 (위로 타오르는 물방울): 바깥 색 · 안쪽 색
function flame(outer, inner) {
  return cv(128, (g, n) => {
    const path = (s, oy) => { g.beginPath(); g.moveTo(n * .5, n * (.08 + oy)); g.bezierCurveTo(n * (.5 + .34 * s), n * (.36 + oy), n * (.5 + .36 * s), n * (.6 + oy), n * (.5 + .3 * s), n * (.76 + oy)); g.arc(n * .5, n * (.66 + oy), n * .3 * s, .3, Math.PI - .3); g.bezierCurveTo(n * (.5 - .36 * s), n * (.6 + oy), n * (.5 - .34 * s), n * (.36 + oy), n * .5, n * (.08 + oy)); g.closePath(); };
    g.lineJoin = 'round'; g.lineWidth = n * .07; g.strokeStyle = INK; path(1, 0); g.stroke(); g.fillStyle = outer; g.fill();
    g.fillStyle = inner; path(.55, .1); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(n * .5, n * .74, n * .07, n * .09, 0, 0, 7); g.fill();
  });
}
defineSprite('bsFire', () => flame('#ff5a2a', '#ffd24a'));
defineSprite('bsWisp', () => flame('#3a8cff', '#bff4ff'));
// 거미줄 뭉치: 흰 동그라미 + 방사선 + 고리
defineSprite('bsWeb', () => cv(128, (g, n) => {
  const c = n / 2, R = n * .4;
  g.lineWidth = n * .07; g.strokeStyle = INK; g.fillStyle = '#e9e6f5'; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = '#8a86a6'; g.lineWidth = n * .025;
  for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(t) * R, c + Math.sin(t) * R); g.stroke(); }
  for (const k of [.35, .68]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI * 2, x = c + Math.cos(t) * R * k, y = c + Math.sin(t) * R * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
}));
// 고드름 조각: 길쭉한 마름모 얼음
defineSprite('bsIce', () => cv(128, (g, n) => {
  const p = [[.5, .04], [.7, .4], [.5, .96], [.3, .4]].map(([x, y]) => [x * n, y * n]);
  const path = () => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  g.lineJoin = 'round'; g.lineWidth = n * .07; g.strokeStyle = INK; path(); g.stroke(); g.fillStyle = '#8fe0ff'; path(); g.fill();
  g.fillStyle = '#e6fbff'; g.beginPath(); g.moveTo(n * .5, n * .1); g.lineTo(n * .6, n * .4); g.lineTo(n * .5, n * .7); g.closePath(); g.fill();
}));
// 터질 때 퍼지는 고리 (흰색 → tint로 색)
defineSprite('bsPop', () => cv(128, (g, n) => { g.lineWidth = n * .09; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(n / 2, n / 2, n * .38, 0, 7); g.stroke(); g.fillStyle = '#ffffff66'; g.beginPath(); g.arc(n / 2, n / 2, n * .3, 0, 7); g.fill(); }));
for (const id of ['bsFire', 'bsWisp', 'bsWeb', 'bsIce', 'bsPop']) Object.assign(SPRITES[id], { footY: .5, lazy: true });

// GPT 21번 그림이 있으면 그걸로 (돌덩이는 돌팔매 돌을 키워 쓰던 것 → 보스 전용 바위)
for (const [id, k] of [['bsFire', 'fire'], ['bsWisp', 'wisp'], ['bsWeb', 'web'], ['bsIce', 'ice']]) useArt(id, 's21-' + k);
const ROCK = useArt('bsRock', 's21-rock') ? 'bsRock' : 'stoneShot';
const SPR = { rock: ROCK, fire: 'bsFire', web: 'bsWeb', ice: 'bsIce', wisp: 'bsWisp' };
const hex = s => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];

export function drawBossShot(r, b) {
  const S = r.sprites, id = SPR[b.look]; if (!S || !id) return false;
  const big = b.r * 2.7, y = .95, sp = Math.hypot(b.vx, b.vz) || 1, ux = b.vx / sp, uz = b.vz / sp;
  r.draw('gruntShadow', b.x, 0, b.z, 0, b.r * .9, 0, 0, .4);
  const tint = hex(SHOT_LOOK[b.look].col);
  if (b.look === 'fire' || b.look === 'wisp') {   // 꼬리: 뒤로 작아지며 옅어지는 불꽃 3개 + 은은한 빛
    S.add('chestGlow', { x: b.x, y: .2, z: b.z, h: big * 1.4, flat: true, glow: true, alpha: .45, tint });
    for (let i = 3; i >= 1; i--) S.add(id, { x: b.x - ux * i * .32, y, z: b.z - uz * i * .32, h: big * (1 - i * .2), alpha: .55 - i * .13 });
    S.add(id, { x: b.x, y, z: b.z, h: big * (1 + Math.sin(r.clock * 22 + b.x) * .06) });
  } else if (b.look === 'rock') S.add(id, { x: b.x, y, z: b.z, h: big, rot: r.clock * 9 });
  else if (b.look === 'web') S.add(id, { x: b.x, y, z: b.z, h: big, rot: r.clock * 3 });
  else S.add(id, { x: b.x, y, z: b.z, h: big * 1.15, rot: Math.atan2(ux, -uz) + r.clock * 6 });
  return true;
}
// 맞거나 벽에 닿아 사라질 때 (enemies.js updateShots가 부름)
export function bossShotPop(a, b) { (a.bossPops || (a.bossPops = [])).push({ x: b.x, z: b.z, look: b.look, t: 0 }); if (a.bossPops.length > 30) a.bossPops.shift(); }
export function drawBossPops(r, a, dt) {
  const L = a.bossPops, S = r.sprites; if (!L || !L.length || !S) return;
  for (const o of L) { o.t += dt; const k = o.t / .35; if (k >= 1) continue; S.add('bsPop', { x: o.x, y: .9, z: o.z, h: .6 + k * 1.4, alpha: 1 - k, tint: hex(SHOT_LOOK[o.look]?.col || '#ffffff') }); }
  a.bossPops = L.filter(o => o.t < .35);
}
