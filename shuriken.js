// 표창: 미사일 대신 조선 검객이 던지는 암기.
// - 표창 카드: 가까운 좀비 쪽으로 몇 초마다 자동으로 휙 던짐. 빙글빙글 돌며 곧게 날아가 좀비 몇 마리를 꿰뚫음
// - 표창 회오리(합체, 2026-11-28 사용자 요청으로 바꿈): 고르면 표창들이 내 주변을 계속 빙빙 돌며 닿는 좀비를 벰
//   (예전: 대시가 끝난 자리에서 사방으로 표창이 퍼짐)
// 숫자는 SHURI 표만 고치면 됨. 날아가고 맞히는 건 shots.js(kind 'shuriken'), 그림은 아래 drawShuriken.
import { spawnShot, nearestTarget, targets, hit } from './shots.js';
import { defineSprite } from './sprites.js';
import { drawEvoRain } from './evolve.js';

export const SHURI = {
  every: [1.6, 1.35, 1.1],   // 2026-12-05 밸런스: 표창 3단계가 공격 ×6 → 낮춤 (전 1.5·1.2·.95)   // 단계별 던지는 간격(초)
  count: [1, 1, 2],         // 단계별 한 번에 던지는 수 (2026-12-04 사용자 「표창이 너무 셈」→ 절반쯤: 1·2·3 → 1·1·2)
  dmg: lv => 6 + 3 * lv,    // 2026-12-05 밸런스 9·12·15 (전 11·15·19)    // 단계별 피해 (2026-12-04 16·22·28 → 11·15·19)
  spread: .2,               // 여러 개 던질 때 벌어지는 각도(라디안)
  speed: 14, life: .75, r: .32,
  pierce: 1,                // 2026-12-05 밸런스 (전 2)                // 몇 마리까지 더 꿰뚫는지 (2 = 모두 3마리)
  maxN: 3,                  // 2026-12-06 사용자 「최대 4개 → 3개」: 한 번에 던지는 표창 최대 수 (3단계 2개 + 세트 5개 1개 더)
  range: 8.5,               // 이 거리 안에 좀비가 있을 때만 던짐
  stormN: 8,                // (옛 방식) 대시 끝 표창 수
  orbit: { n: 2, r: 2.4, spin: 3.6, hitR: .75, every: .4, dmgK: .7, size: 1.35 },   // 표창 회오리: 도는 표창 수 · 반지름 · 도는 빠르기(라디안/초) · 맞는 거리 · 같은 적 다시 때리는 간격(초) · 피해 배율 · 그림 크기
  storm: { size: 1.6, speed: 9, life: 1.1, curl: 3.4, pierce: 4 },   // 회오리 표창: 크게 · 느리게 · 휘며 날아감 · 더 많이 꿰뚫음
  size: .62, spin: 22,      // 그림 크기, 도는 빠르기
};

// 표창 그림: 네 날 별, 쇠빛 + 하늘색 테두리 (코드로 그림, 나중에 GPT 그림이 오면 같은 이름으로 바꿔 끼움)
function canvas(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return c; }
defineSprite('shuriken', () => canvas(128, (g, n) => {
  const c = n / 2, R = n * .46, r = n * .13;
  const star = (R0, r0) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, k = i % 2 ? r0 : R0; const x = c + Math.cos(a) * k, y = c + Math.sin(a) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  g.lineJoin = 'round';
  star(R, r * 1.15); g.fillStyle = '#12152A'; g.lineWidth = n * .07; g.strokeStyle = '#12152A'; g.stroke(); g.fill();
  star(R * .9, r); g.fillStyle = '#c9d3df'; g.fill();
  // 날 한쪽만 밝게 (단순한 두 색)
  g.save(); star(R * .9, r); g.clip(); g.fillStyle = '#eef4fa'; g.beginPath(); g.moveTo(c, c); g.lineTo(c - R, c - R); g.lineTo(c + R, c - R); g.closePath(); g.fill(); g.restore();
  star(R * .9, r); g.lineWidth = n * .03; g.strokeStyle = '#49D3FF'; g.stroke();
  g.fillStyle = '#12152A'; g.beginPath(); g.arc(c, c, n * .06, 0, Math.PI * 2); g.fill();
}));

function throwOne(a, P, ang, dmg, size, lead, storm) {
  const W = SHURI.storm;
  spawnShot(a, storm
    ? { kind: 'shuriken', storm: true, x: P.x, z: P.z, ang, speed: W.speed, life: W.life, curl: W.curl, r: SHURI.r * size * W.size, dmg, pierceN: W.pierce, knock: 4, lead }
    : { kind: 'shuriken', x: P.x, z: P.z, ang, speed: SHURI.speed, life: SHURI.life, r: SHURI.r * size, dmg, pierceN: SHURI.pierce, knock: 3, lead });
}

// 매 프레임 (run-cards.js shotUpdate가 부름). lv: 표창 카드 단계, storm: 대시가 막 끝났고 표창 회오리가 있음
// 표창 회오리: 매 프레임 내 주변을 도는 표창 위치를 정하고, 닿은 적을 벰 (같은 적은 every초마다 한 번)
export function orbitTick(a, P, dt, on, lv, mul, size, double) {
  if (!on || !P || P.respawn > 0) { a.shuriOrbit = null; return; }
  const W = SHURI.orbit, O = a.shuriOrbit || (a.shuriOrbit = { ang: 0, hit: new WeakMap(), blades: [] });
  const n = W.n + (double ? 2 : 0), R = W.r * Math.max(1, size), now = a.elapsed || 0, dmg = SHURI.dmg(Math.max(1, lv)) * mul * W.dmgK;
  O.ang += dt * W.spin; O.size = size; O.blades.length = 0;
  for (let i = 0; i < n; i++) {
    const ang = O.ang + i * Math.PI * 2 / n, x = P.x + Math.sin(ang) * R, z = P.z + Math.cos(ang) * R;
    O.blades.push({ x, z, ang });
    for (const t of targets(a)) {
      if (Math.hypot(t.x - x, t.z - z) > W.hitR * Math.max(1, size) + (t.grunt ? 0 : .5)) continue;
      const last = O.hit.get(t); if (last != null && now - last < W.every) continue;
      O.hit.set(t, now);
      hit(a, t, dmg, t.x - P.x || .01, t.z - P.z, 3);
    }
  }
}

export function shurikenTick(a, P, dt, lv, storm, mul, size, double) {
  if (false && storm) {   // 옛 방식(대시 끝에 사방으로) 끔 — 표창 회오리는 orbitTick
    for (let i = 0; i < SHURI.stormN; i++) throwOne(a, P, i * Math.PI * 2 / SHURI.stormN + (a.elapsed || 0), SHURI.dmg(Math.max(1, lv)) * mul, size, i === 0, true);
    (a.shuriStorms || (a.shuriStorms = [])).push({ x: P.x, z: P.z, t: 0 });   // 바닥 소용돌이 그림
    a.shake = Math.max(a.shake || 0, .1);
    a.event('pshot', '', { owner: 0 });
  }
  if (!lv || P.respawn > 0) return;
  a.shuriT = (a.shuriT ?? .4) - dt;
  if (a.shuriT > 0) return;
  const t = nearestTarget(a, P.x, P.z, SHURI.range);
  if (!t) { a.shuriT = .2; return; }
  a.shuriT = SHURI.every[lv - 1];
  const n = Math.min(SHURI.maxN, SHURI.count[lv - 1] * (double ? 2 : 1)), base = Math.atan2(t.x - P.x, t.z - P.z);
  for (let i = 0; i < n; i++) throwOne(a, P, base + (i - (n - 1) / 2) * SHURI.spread, SHURI.dmg(lv) * mul, size, i === 0);
  a.event('pshot', '', { owner: 0 });
}

// 그림: 카메라를 보는 별이 빙글빙글 (좀비 사이에서도 보이게 서 있는 그림). 뒤에 옅은 잔상 두 개
export function drawShuriken(r, s) {
  const S = r.sprites; if (!S || !S.ready('shuriken')) return false;
  if (s.evo && drawEvoRain(r, s)) return true;   // 천 개의 표창 (evolve.js, GPT 35번)
  const h = s.storm ? SHURI.size * (s.r / SHURI.r) : SHURI.size, rot = s.age * SHURI.spin, fade = Math.min(1, (s.life - s.age) / .12);
  const sp = Math.hypot(s.vx, s.vz) || 1, ux = s.vx / sp, uz = s.vz / sp;
  if (s.storm) {
    // 회오리 표창: 휘어 온 길을 따라 잔상 여러 개 + 금빛 빛
    const tail = 5, cu = s.curl || 0;
    for (let k = tail; k >= 1; k--) {
      const b = -cu * k * .035, c = Math.cos(b), n = Math.sin(b), bx = ux * c + uz * n, bz = -ux * n + uz * c;
      S.add('shuriken', { x: s.x - bx * k * .3, y: 1, z: s.z - bz * k * .3, h: h * (1 - k * .06), rot: rot - k * .4, alpha: .3 * (1 - k / (tail + 1)) * fade, glow: true, tint: [1.3, 1.05, .5] });
    }
    S.add('shuriGlow', { x: s.x, y: 1, z: s.z, h: h * 1.35, alpha: .4 * fade, glow: true });
    S.add('shuriken', { x: s.x, y: 1, z: s.z, h, rot, alpha: fade, top: true });
    return true;
  }
  // 2026-12-06 사용자 「표창도 화살처럼 날아갈 때 이펙트 느낌」: 지나온 길에 연보라 빛 꼬리(화살 하늘색과 구분)(잔상 5개, 뒤로 갈수록 작고 옅게) + 몸통 뒤 옅은 빛
  // 빛줄기: 대시 꼬리와 같은 하늘색 줄(fx.js fx-streak-violet-light)을 표창 뒤로 길게 — 날기 시작하면 0.15초 동안 늘어남
  { const L = Math.min(1, s.age / .15), len = 3.2 * L, back = .3 * len; if (r.meshes?.['fx-taper-violet-light'] && len > .05) { const yaw = Math.atan2(ux, uz); r.draw('fx-taper-violet-light', s.x - ux * back, 1, s.z - uz * back, yaw, [2.4, 1, len], 1.05, 0, .85 * fade); r.draw('fx-taper-violet-light', s.x - ux * back * .6, 1, s.z - uz * back * .6, yaw, [5, 1, len * .55], .9, 0, .35 * fade); } }
  const tail = 5;
  for (let k = tail; k >= 1; k--) S.add('shuriken', { x: s.x - ux * k * .26, y: 1, z: s.z - uz * k * .26, h: h * (1 - k * .1), rot: rot - k * .45, alpha: .42 * (1 - k / (tail + 1)) * fade, glow: true, tint: [1.15, .55, 1.6] });
  S.add('shuriGlow', { x: s.x - ux * .12, y: 1, z: s.z - uz * .12, h: h * 1.25, alpha: .32 * fade, glow: true });
  S.add('shuriken', { x: s.x, y: 1, z: s.z, h, rot, alpha: fade, top: true });
  return true;
}

// 회오리 표창 빛무리 (금빛 둥근 빛)
defineSprite('shuriGlow', () => canvas(128, (g, n) => {
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,240,180,.9)'); gr.addColorStop(.4, 'rgba(255,200,90,.45)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
}));
// 바닥 소용돌이: 대시가 끝난 자리에 바람 고리가 돌며 퍼짐 (combo-fx.js의 slashRing 그림을 빌려 씀)
export function drawShuriStorms(r, a, dt) {
  const S = r.sprites;
  // 표창 회오리: 내 주변을 도는 표창 (금빛 잔상 + 빛)
  const O = a.shuriOrbit;
  if (S && O && O.blades.length && S.ready('shuriken')) {
    const h = SHURI.size * SHURI.orbit.size * Math.max(1, O.size || 1), rot = (r.clock || 0) * SHURI.spin, R = SHURI.orbit.r * Math.max(1, O.size || 1);
    const P = a.fighters?.[0];
    for (const b of O.blades) {
      for (let k = 3; k >= 1; k--) {   // 돌아온 길 뒤쪽 잔상
        const ang = b.ang - k * .16, x = (P?.x ?? b.x) + Math.sin(ang) * R, z = (P?.z ?? b.z) + Math.cos(ang) * R;
        S.add('shuriken', { x, y: 1, z, h: h * (1 - k * .08), rot: rot - k * .5, alpha: .28 * (1 - k / 4), glow: true, tint: [1.3, 1.05, .5] });
      }
      S.add('shuriGlow', { x: b.x, y: 1, z: b.z, h: h * 1.3, alpha: .35, glow: true });
      S.add('shuriken', { x: b.x, y: 1, z: b.z, h, rot, top: true });
    }
  }
  const L = a.shuriStorms; if (!S || !L || !L.length) return;
  for (const w of L) {
    w.t += dt; const k = w.t / .55, fade = 1 - k;
    if (fade <= 0) continue;
    S.add('slashRing', { x: w.x, y: .35, z: w.z, h: 2 + k * 9, flat: true, glow: true, rot: -w.t * 14, alpha: fade * .9 });
    S.add('slashRing', { x: w.x, y: .5, z: w.z, h: 1.5 + k * 6, flat: true, glow: true, rot: -w.t * 18 + 2, alpha: fade * .6 });
  }
  a.shuriStorms = L.filter(w => w.t < .55);
}
