// 먹물 터짐: 좀비가 쓰러지면 피 대신 먹물이 튄다.
// - 튀는 조각(horde.js의 gruntParts: 날아가고·튀고·멈추는 물리는 그대로)을 먹물 방울로 그림
// - 조각이 바닥에 멈추면 바닥에 번진 먹물 얼룩이 되어 천천히 사라짐
// - 막 생긴 조각 자리에는 먹 연기 구름이 확 퍼졌다 사라지고, 몇 개는 하늘색 네온 불티로 반짝
// 그림은 코드로 그림(캔버스). 나중에 GPT 효과 그림이 오면 같은 이름으로 바꿔 끼우면 됨.
import { defineSprite } from './sprites.js';

export const INK = {
  drop: .55,        // 날아가는 먹물 방울 크기
  splat: 1.15,      // 바닥 얼룩 크기
  splatAlpha: .8,
  cloud: 1.5,       // 먹 연기 구름 크기
  cloudTime: .38,   // 구름이 퍼졌다 사라지는 시간(초)
  sparkEvery: 3,    // 조각 몇 개마다 네온 불티 하나
  spark: .5,
  sparkColor: [.45, .95, 1],
};

// ── 코드로 그리는 효과 그림 ───────────────────────────
function canvas(n, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  draw(c.getContext('2d'), n);
  return c;
}
// 늘 같은 모양이 나오게 고정 난수
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// 먹물 방울: 진한 먹 + 가장자리 살짝 청록 번짐
defineSprite('inkDrop', () => canvas(64, (g, n) => {
  const r = n / 2, grad = g.createRadialGradient(r * .8, r * .8, 0, r, r, r);
  grad.addColorStop(0, 'rgba(18,20,34,1)');
  grad.addColorStop(.62, 'rgba(14,16,30,.95)');
  grad.addColorStop(.8, 'rgba(40,90,110,.5)');
  grad.addColorStop(1, 'rgba(20,40,60,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(r, r, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(160,220,255,.55)';             // 작은 하이라이트
  g.beginPath(); g.arc(r * .7, r * .66, r * .14, 0, Math.PI * 2); g.fill();
}));

// 바닥 먹물 얼룩: 가운데 큰 덩어리 + 튄 가시 + 작은 점들
defineSprite('inkSplat', () => canvas(128, (g, n) => {
  const c = n / 2, R = rng(11);
  g.fillStyle = 'rgba(12,14,26,.92)';
  g.beginPath(); g.arc(c, c, n * .2, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + R() * .4, len = n * (.24 + R() * .2), w = n * (.04 + R() * .04);
    g.save(); g.translate(c, c); g.rotate(a);
    g.beginPath(); g.ellipse(len * .55, 0, len * .55, w, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(len + w, 0, w * .9, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  for (let i = 0; i < 10; i++) {
    const a = R() * Math.PI * 2, d = n * (.3 + R() * .17);
    g.beginPath(); g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, n * (.012 + R() * .02), 0, Math.PI * 2); g.fill();
  }
  // 가장자리 얇은 청록 빛 (네온 판타지 느낌)
  g.globalCompositeOperation = 'source-atop';
  const edge = g.createRadialGradient(c, c, n * .15, c, c, n * .5);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(60,140,160,.6)');
  g.fillStyle = edge; g.fillRect(0, 0, n, n);
}));

// 먹 연기 구름: 뭉게뭉게 겹친 동그라미
defineSprite('inkCloud', () => canvas(128, (g, n) => {
  const c = n / 2, R = rng(5);
  for (let i = 0; i < 9; i++) {
    const a = R() * Math.PI * 2, d = n * R() * .16, r = n * (.14 + R() * .12);
    const x = c + Math.cos(a) * d, y = c + Math.sin(a) * d;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(30,34,52,.85)');
    grad.addColorStop(.7, 'rgba(36,44,64,.5)');
    grad.addColorStop(1, 'rgba(40,60,80,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
}));

// 네온 불티: 가운데 하얗고 바깥이 하늘색
defineSprite('inkSpark', () => canvas(64, (g, n) => {
  const r = n / 2, grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(.25, 'rgba(150,240,255,.9)');
  grad.addColorStop(1, 'rgba(60,180,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, n, n);
}));

// ── 그리기 ───────────────────────────────────────────
// render.js가 매 프레임 부름. 그렸으면 true (예전 조각 그림은 건너뜀)
export function drawInkParts(r, parts) {
  const S = r.sprites;
  if (!S || !S.ready('inkDrop') || !S.ready('inkSplat')) return false;
  const now = r.clock;
  let i = 0;
  for (const q of parts) {
    i++;
    q._born ??= now;
    q._life0 ??= q.life;
    const age = now - q._born, s = q.s || 1;
    const fade = Math.min(1, q.life / .9);            // 마지막 0.9초 동안 사라짐

    // 막 튀어나온 순간: 먹 연기 구름
    if (age < INK.cloudTime && i % 2 === 0 && S.ready('inkCloud')) {
      const k = age / INK.cloudTime;
      S.add('inkCloud', { x: q.x, y: .5 + k * .6, z: q.z, h: INK.cloud * s * (.6 + k * .9), rot: q.angle, alpha: (1 - k) * .8 });
    }

    if (q.rest || q.y < .25) {
      // 바닥 얼룩: 닿는 순간 톡 커졌다가 자리 잡음
      q._landed ??= now;
      const pop = Math.min(1, (now - q._landed) / .12);
      S.add('inkSplat', { x: q.x, y: .19, z: q.z, h: INK.splat * s * (.55 + .45 * pop), rot: q.angle, flat: true, alpha: INK.splatAlpha * fade });
    } else {
      // 날아가는 먹물 방울 (빠를수록 길쭉)
      const speed = Math.hypot(q.vx || 0, q.vz || 0, q.vy || 0);
      const stretch = 1 + Math.min(.8, speed * .05);
      S.add('inkDrop', { x: q.x, y: q.y, z: q.z, h: INK.drop * s, sx: 1 / stretch, sy: stretch, rot: Math.atan2(q.vx || 0, q.vy || 1), alpha: fade });
      if (i % INK.sparkEvery === 0 && age < .6 && S.ready('inkSpark')) {
        const tw = .6 + .4 * Math.sin(now * 40 + i);
        S.add('inkSpark', { x: q.x, y: q.y - .1, z: q.z, h: INK.spark * tw, glow: true, alpha: 1 - age / .6, tint: INK.sparkColor });
      }
    }
  }
  return true;
}
