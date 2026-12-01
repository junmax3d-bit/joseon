// 엽전 자석: 가끔 좀비가 떨어뜨리는 아이템. 주우면 바닥에 남은 엽전이 전부 주인공에게 날아와 주워짐.
// 평소엔 엽전 가까이 가야만 주워짐 (COIN.magnet 거리). 방을 깨면 못 주운 엽전·자석은 사라짐.
// 숫자는 MAGNET 표만 고치면 됨. horde.js가 떨어뜨리고(magnetDrop)·움직이고(magnetTick), render.js가 그림(drawMagnets).
import { defineSprite } from './sprites.js';

export const MAGNET = {
  chance: 0,         // 조선 검객: 자석은 이제 카드(run-cards.js magnet)로 → 바닥 자석은 안 떨어짐 (옛 값 .012)      // 보통 좀비가 떨어뜨릴 확률 (1.2%)
  strongChance: 0,   // 옛 값 .08 // 특수 좀비(돌팔매·보따리 등)가 떨어뜨릴 확률
  max: 1,            // 바닥에 한 번에 있을 수 있는 자석 수
  life: 18,          // 안 주우면 사라지는 시간(초). 마지막 3초는 깜빡임
  pickR: 1.2,        // 주인공이 이 거리 안에 오면 주움
  pull: 2.2,         // 주운 뒤 이 시간(초) 동안 바닥 엽전을 전부 끌어옴
  size: .95,         // 그림 크기
};

function canvas(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return c; }
// 말굽 자석: 빨간 몸 + 하얀 끝 + 굵은 외곽선 (단순·납작)
defineSprite('magnetItem', () => canvas(128, (g, n) => {
  const c = n / 2, L = '#12152A';
  const arc = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.arc(c, n * .5, n * .27, Math.PI, 0); g.lineTo(c + n * .27, n * .82); g.moveTo(c - n * .27, n * .5); g.lineTo(c - n * .27, n * .82); g.stroke(); };
  arc(n * .27, L); arc(n * .19, '#e5483b');
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = n * .05; g.beginPath(); g.arc(c, n * .5, n * .3, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
  for (const x of [c - n * .27, c + n * .27]) { g.fillStyle = L; g.fillRect(x - n * .135, n * .7, n * .27, n * .2); g.fillStyle = '#f2f4f7'; g.fillRect(x - n * .095, n * .72, n * .19, n * .14); }
}));
defineSprite('magnetGlow', () => canvas(64, (g, n) => {
  const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  r.addColorStop(0, 'rgba(255,220,120,.9)'); r.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n);
}));

// 좀비가 쓰러질 때 (horde.js killGrunt)
export function magnetDrop(a, g) {
  if (!a.run) return;
  const M = a.magnets || (a.magnets = []);
  if (M.length >= MAGNET.max) return;
  const p = g.kind && g.kind !== 'grunt' ? MAGNET.strongChance : MAGNET.chance;
  if (a.random() < p) M.push({ x: g.x, z: g.z, age: 0 });
}

// 매 프레임 (horde.js updateLoot 맨 앞). 끌어오는 중이면 true
export function magnetTick(a, dt) {
  if (a.lootPull > 0) a.lootPull -= dt;
  const M = a.magnets; if (!M || !M.length) return a.lootPull > 0;
  const P = a.fighters[0];
  for (let i = M.length - 1; i >= 0; i--) {
    const m = M[i]; m.age += dt;
    if (m.age > MAGNET.life) { M.splice(i, 1); continue; }
    if (P && P.respawn <= 0 && Math.hypot(P.x - m.x, P.z - m.z) < MAGNET.pickR) {
      M.splice(i, 1); a.lootPull = MAGNET.pull;
      a.event('magnetPick', '엽전 자석! 바닥의 엽전이 모두 날아와요', { owner: 0, x: P.x, y: 2.6, z: P.z });
    }
  }
  return a.lootPull > 0;
}

// 방을 깰 때 (run.js roomDone)
export function magnetClear(a) { if (a.magnets) a.magnets.length = 0; a.lootPull = 0; }

export function drawMagnets(r, a) {
  const S = r.sprites, M = a.magnets; if (!S || !M || !M.length) return;
  const t = r.clock;
  for (const m of M) {
    const left = MAGNET.life - m.age; if (left < 3 && Math.sin(t * 18) < 0) continue;   // 사라지기 전 깜빡
    const pop = Math.min(1, m.age / .25);
    S.add('magnetGlow', { x: m.x, y: .2, z: m.z, h: 1.5 * pop * (.9 + .1 * Math.sin(t * 5)), flat: true, glow: true, alpha: .6 });
    S.add('magnetItem', { x: m.x, y: .55 + Math.sin(t * 3) * .12, z: m.z, h: MAGNET.size * pop, rot: Math.sin(t * 2) * .2 });
  }
}
