// 엽전: 좀비가 떨어뜨린 돈. 바닥에서 빙글빙글 돌며 반짝이고, 가까이 가면 주인공에게 빨려 들어옴
// 그림은 코드로 그림(캔버스). 나중에 GPT 그림이 오면 'coin' 이름으로 바꿔 끼우면 됨.
import { defineSprite } from './sprites.js';

export const COIN_LOOK = {
  size: .5,         // 엽전 크기(월드) (예전 .62는 너무 컸고 .42는 바닥에서 잘 안 보였음)
  gold: true,       // 모든 엽전을 금색 하나로 (등급 색이 바닥에서 잘 안 보여서). 좋은 좀비는 대신 더 많이 흘림
  glow: 1.0,       // 바닥 금빛 번짐 크기
  spin: 3.2,        // 바닥에서 도는 빠르기
};

function canvas(n, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  draw(c.getContext('2d'), n);
  return c;
}

// 엽전 등급: 값(v)이 클수록 좋은 쇠붙이. 쇠(1) < 동(2) < 은(3~4) < 금(5 이상)
// c: [밝은색, 가운데색, 어두운색, 무늬색], glow: 바닥 번짐 색
export const COIN_TIERS = [
  { id: 'iron',   min: 1, c: ['#d8dde2', '#8f979f', '#4a5058', 'rgba(40,46,54,.85)'],  glow: [170, 180, 190] },
  { id: 'copper', min: 2, c: ['#ffc9a0', '#d27a45', '#7a3a18', 'rgba(90,40,14,.85)'],  glow: [255, 150, 90] },
  { id: 'silver', min: 3, c: ['#ffffff', '#c9d6e4', '#7c8ea4', 'rgba(70,86,110,.85)'], glow: [200, 230, 255] },
  { id: 'gold',   min: 5, c: ['#fff1a0', '#f2b93a', '#b06a12', 'rgba(120,70,10,.85)'],  glow: [255, 214, 90] },
];
export const coinTier = v => { let t = COIN_TIERS[0]; for (const k of COIN_TIERS) if ((v || 1) >= k.min) t = k; return t; };

// 엽전: 둥근 돈, 가운데 네모 구멍, 두꺼운 외곽선 (등급마다 색만 다름)
function paintCoin(g, n, [hi, mid, lo, ink]) {
  const c = n / 2, R = n * .44, h = n * .11;
  const body = () => { g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.rect(c + h, c - h, -2 * h, 2 * h); };
  g.fillStyle = '#1b1407'; g.beginPath(); g.arc(c, c, R + n * .035, 0, Math.PI * 2); g.rect(c + h * .7, c - h * .7, -1.4 * h, 1.4 * h); g.fill('evenodd');
  const grad = g.createLinearGradient(c - R, c - R, c + R, c + R);
  grad.addColorStop(0, hi); grad.addColorStop(.45, mid); grad.addColorStop(1, lo);
  g.fillStyle = grad; body(); g.fill('evenodd');
  g.strokeStyle = ink; g.lineWidth = n * .035;
  g.beginPath(); g.arc(c, c, R * .78, 0, Math.PI * 2); g.stroke();
  g.strokeRect(c - h * 1.55, c - h * 1.55, h * 3.1, h * 3.1);
  g.fillStyle = ink;
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { g.beginPath(); g.arc(c + dx * R * .56, c + dy * R * .56, n * .035, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.75)';
  g.beginPath(); g.ellipse(c - R * .45, c - R * .5, R * .2, R * .09, -.7, 0, Math.PI * 2); g.fill();
}
for (const t of COIN_TIERS) defineSprite('coin-' + t.id, () => canvas(128, (g, n) => paintCoin(g, n, t.c)));
defineSprite('coin', () => canvas(128, (g, n) => paintCoin(g, n, COIN_TIERS[3].c)));   // 예전 이름 (금)

// 바닥 금빛 번짐 (더해 그리는 빛)
defineSprite('coinGlow', () => canvas(64, (g, n) => {
  const r = n / 2, grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, 'rgba(255,255,255,.9)'); grad.addColorStop(.4, 'rgba(255,255,255,.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, n, n);
}));

// 그렸으면 true. render.js의 예전 엽전 그리기 대신 부름
export function drawCoins(r, list, clock) {
  const S = r.sprites;
  if (!S || !S.ready('coin-iron') || !S.ready('coinGlow')) return false;
  const L = COIN_LOOK;
  for (const b of list) {
    const fly = b.f0 && b.t > 0, t = b.t || 0;
    const spin = (b.spin || 0) + clock * (fly ? 14 : L.spin);
    const k = fly ? 1 - .45 * t * t : 1;                         // 빨려 들어가며 작아짐
    const big = L.gold ? 1 : 1 + (b.tier != null ? b.tier * .1 : Math.min(.6, ((b.v || 1) - 1) * .12));   // 좋은 돈은 조금 크게
    const ground = !fly && b.y <= .3, T = L.gold ? COIN_TIERS[3] : b.tier != null ? COIN_TIERS[Math.min(3, b.tier)] : coinTier(b.v), gl = T.glow;
    if (ground) S.add('coinGlow', { x: b.x, y: .2, z: b.z, h: L.glow * big * (.85 + .15 * Math.sin(clock * 5 + b.x * 3)), flat: true, glow: true, alpha: T.id === 'iron' ? .25 : .7, tint: [gl[0] / 255, gl[1] / 255, gl[2] / 255] });
    S.add('coin-' + T.id, {
      x: b.x, y: b.y + (ground ? .18 + Math.sin(clock * 4 + b.z * 2) * .06 : 0), z: b.z,
      h: L.size * big * k, sx: Math.max(.12, Math.abs(Math.cos(spin))), flash: fly ? .25 : 0,
    });
  }
  return true;
}

// 기운 구슬 (run.js dropRunCore): 2026-12-06 사용자 「캐릭터 머리에 사각 큐브 박스가 떠 있음」 — 옛 로봇 시절 네모 3D 상자('core' 메시) 대신 둥근 빛 구슬
// 납작한 단색 + 남색 외곽선 + 흰 반짝임 (조선 검객 UI 규칙)
defineSprite('runCoreOrb', () => { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), m = n / 2;
  g.fillStyle = '#1b1820'; g.beginPath(); g.arc(m, m, n * .44, 0, 7); g.fill();
  g.fillStyle = '#3fd4ff'; g.beginPath(); g.arc(m, m, n * .37, 0, 7); g.fill();
  g.fillStyle = '#1a9fd6'; g.beginPath(); g.arc(m, m + n * .05, n * .37, .15, Math.PI - .15); g.fill();
  g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(m, m, n * .14, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(m - n * .13, m - n * .16, n * .09, n * .05, -.6, 0, 7); g.fill();
  return c; });
