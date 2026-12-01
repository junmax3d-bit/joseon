// 돌팔매 좀비가 던지는 돌 (빛 구슬 대신). render.js drawShots에서 b.stone이면 이걸로 그림
import { defineSprite, useArt } from './sprites.js';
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
export function drawStone(r, b) {
  const S = r.sprites; if (!S) return false;
  r.draw('gruntShadow', b.x, 0, b.z, 0, b.r * .8, 0, 0, .4);
  S.add('stoneShot', { x: b.x, y: .9, z: b.z, h: .55, rot: r.clock * 12 });
  return true;
}
