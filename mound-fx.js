// 땅속 좀비(두더지 변종)가 땅 밑으로 다닐 때 보이는 흙무더기 (리벳 아레나의 3D 'mole-mound' 대신 2D 그림)
// 납작·단색·외곽선: 갈색 흙더미 + 금 + 돌멩이, 바닥엔 갈라진 금. 올라오기 직전(mstate 'rise')엔 들썩이고 흙이 튐
import { SPRITES, defineSprite, useArt } from './sprites.js';
const INK = '#12152A';
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
// 흙더미 (서 있는 그림, 아래가 땅)
defineSprite('moundDirt', () => canvas(256, 128, g => {
  g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = INK;
  g.fillStyle = '#7a5434'; g.beginPath(); g.moveTo(14, 122); g.bezierCurveTo(30, 40, 90, 14, 128, 14); g.bezierCurveTo(166, 14, 226, 40, 242, 122); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#9a6e45'; g.beginPath(); g.moveTo(60, 70); g.bezierCurveTo(80, 36, 120, 26, 150, 30); g.bezierCurveTo(118, 44, 96, 58, 84, 80); g.closePath(); g.fill();
  g.lineWidth = 4; g.beginPath(); g.moveTo(128, 30); g.lineTo(118, 60); g.lineTo(134, 78); g.moveTo(170, 60); g.lineTo(186, 88); g.moveTo(80, 92); g.lineTo(96, 106); g.stroke();
  for (const [x, y, r] of [[52, 112, 9], [200, 108, 11], [150, 104, 7]]) { g.fillStyle = '#8a8a7a'; g.beginPath(); g.ellipse(x, y, r * 1.3, r, 0, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); }
}));
SPRITES.moundDirt.footY = .96;
// 바닥 금 (바닥에 눕힌 그림)
defineSprite('moundCrack', () => canvas(128, 128, g => {
  g.strokeStyle = '#2a1c12'; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = .7;
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + .3, r1 = 18, r2 = 46 + (i % 3) * 10; g.beginPath(); g.moveTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); g.lineTo(64 + Math.cos(a + .15) * (r1 + r2) / 2, 64 + Math.sin(a + .15) * (r1 + r2) / 2); g.lineTo(64 + Math.cos(a) * r2, 64 + Math.sin(a) * r2); g.stroke(); }
}));
SPRITES.moundCrack.footY = .5;
// 튀는 흙덩이
defineSprite('moundClod', () => canvas(32, 32, g => { g.fillStyle = '#7a5434'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(16, 16, 11, 0, 7); g.fill(); g.stroke(); }));
SPRITES.moundClod.footY = .5;

// GPT 24번 그림 (2026-11-29): 흙무덤 · 들썩이는 흙무덤 · 갈라진 땅 · 흙덩이 · 튀어나올 때 흙 터짐
useArt('moundDirt', 'm24-mound', { footY: .97 }); useArt('moundClod', 'm24-clod');
useArt('moundCrack', 'm24-crack');
const RISE = useArt('moundRise', 'm24-rise', { footY: .97 }) ? 'moundRise' : 'moundDirt';
const BURST = useArt('moundBurst', 'm24-burst') ? 'moundBurst' : null;

export function drawMound2D(r, g) {
  const S = r.sprites; if (!S) return false;
  const t = r.clock, rise = g.mstate === 'rise', w = Math.sin(t * 14 + g.x) * .05, shake = rise ? Math.sin(t * 40) * .08 : 0;
  S.add('moundCrack', { x: g.x, y: .19, z: g.z, h: rise ? 2.4 : 1.8, flat: true, rot: g.x * 3, alpha: rise ? .9 : .6 });
  g._mu = r.clock;   // 땅속에 있었음 (튀어나오는 순간 흙 터짐용)
  if (!S.add(rise ? RISE : 'moundDirt', { x: g.x + shake, y: 0, z: g.z, h: (.9 - w) * (rise ? 1.15 : 1), sx: (2 + w * 2) * (rise ? 1.05 : 1) })) return false;
  if (rise) for (let i = 0; i < 4; i++) {   // 올라오기 직전: 흙덩이가 튐
    const k = (t * 1.8 + i / 4) % 1, a = i * 1.7 + g.x;
    S.add('moundClod', { x: g.x + Math.cos(a) * k * .9, y: .3 + Math.sin(k * Math.PI) * .9, z: g.z + Math.sin(a) * k * .5, h: .22 * (1 - k * .5), rot: k * 6 + i });
  }
  return true;
}

// 땅굴 좀비가 땅을 뚫고 튀어나오는 순간: 사방으로 흙이 터짐 (0.45초). render.js drawGrunt 가 땅 위 좀비마다 부름
export function drawMoundBurst(r, g) {
  if (!g._mu || !BURST || !r.sprites) return;
  if (!g._mb) g._mb = r.clock;
  const k = (r.clock - g._mb) / .45; if (k >= 1) { g._mu = g._mb = 0; return; }
  r.sprites.add(BURST, { x: g.x, y: .25, z: g.z, h: 1.4 + k * 1.6, flat: true, alpha: 1 - k * k, rot: g.x });
  r.sprites.add('moundCrack', { x: g.x, y: .19, z: g.z, h: 2.2, flat: true, rot: g.x * 3, alpha: .8 * (1 - k) });
}
