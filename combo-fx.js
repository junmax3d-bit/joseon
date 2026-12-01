// 내 검객 4타 연속 베기 궤적 (hero-combo.js): 바닥과 나란히 누운 빛 붓질
// 1·2타 = 초승달 붓질(서로 반대로 휨), 3타 = 크고 굵은 초승달, 4타 = 한 바퀴 회오리 고리
// core.js가 arena.effects에 {type:'slash', hc:true, combo, angle, range, life, max}를 넣으면 render.js가 여기서 그림
import { defineSprite } from './sprites.js';

function canvas(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return c; }   // n은 꼭 2의 거듭제곱

// 붓질 한 획: 가운데가 굵고 양 끝이 가늘어지는 호. a0~a1(라디안, 캔버스 기준 위쪽 = -π/2)
function stroke(g, n, r, a0, a1, w, col) {
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = a0 + (a1 - a0) * t, k = Math.sin(Math.PI * Math.min(1, t * 1.15)) ** .8;
    const x = n / 2 + Math.cos(a) * r, y = n / 2 + Math.sin(a) * r, rr = Math.max(.6, w * k);
    g.fillStyle = col; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
  }
}
defineSprite('slashArc', () => canvas(256, (g, n) => {
  const a0 = -Math.PI / 2 - 1.25, a1 = -Math.PI / 2 + 1.25;
  stroke(g, n, n * .4, a0, a1, n * .07, 'rgba(120,235,255,.45)');
  stroke(g, n, n * .4, a0, a1, n * .045, 'rgba(210,250,255,.9)');
  stroke(g, n, n * .41, a0 + .15, a1 - .15, n * .018, '#ffffff');
}));
defineSprite('slashRing', () => canvas(256, (g, n) => {
  for (let j = 0; j < 3; j++) {
    const a0 = j * Math.PI * 2 / 3, a1 = a0 + Math.PI * 2 / 3 + .5;
    stroke(g, n, n * (.4 - j * .025), a0, a1, n * .06, 'rgba(255,210,110,.45)');
    stroke(g, n, n * (.4 - j * .025), a0, a1, n * .035, 'rgba(255,246,205,.95)');
  }
}));

export function drawComboFx(r, arena) {
  const S = r.sprites; if (!S) return;
  const over = arena.fighters?.[0]?.robot > 0, tint = over ? GOLD : undefined;
  for (const e of arena.effects || []) {
    if (e.type !== 'slash' || !e.hc) continue;
    const k = 1 - e.life / (e.max || .3), fade = 1 - k * k, y = (e.y ?? 1) - .25;
    if (e.combo === 4) {
      const R = (e.range || 3.3) * (1 + k * .15);
      S.add('slashRing', { x: e.x, y, z: e.z, h: R * 2.5, flat: true, glow: true, rot: -k * 7, alpha: fade, tint });
      S.add('slashRing', { x: e.x, y: y + .35, z: e.z, h: R * 2, flat: true, glow: true, rot: -k * 9 + 1, alpha: fade * .6, tint });
    } else {
      const big = e.combo === 3, R = (e.range || 2.3) * (big ? 1.25 : 1.05) * (1 + k * .12);
      S.add('slashArc', { x: e.x, y, z: e.z, h: R * 2.5, sy: big ? 1.1 : 1, flat: true, glow: true, rot: e.angle + Math.PI,
        facing: e.combo === 2 ? 1 : -1, alpha: fade, tint });
      if (big) S.add('slashArc', { x: e.x, y: y + .3, z: e.z, h: R * 2.1, flat: true, glow: true, rot: e.angle + Math.PI, alpha: fade * .55, tint });
    }
  }
}

// ── 각성 효과 ─────────────────────────────────────────────
// 각성 중: 발밑 금빛 고리가 돌고, 몸에 금빛 기운이 일렁이고, 불티가 위로 솟음. 베기 궤적도 금빛·크게
// 각성 순간: 금빛 고리 두 겹이 크게 퍼지고 번쩍 + 화면 흔들림 + 칼이 '뿅' 하고 더 커졌다 돌아옴(f._overPop)
defineSprite('auraFlame', () => canvas(256, (g, n) => {
  const gr = g.createRadialGradient(n / 2, n * .62, n * .05, n / 2, n * .6, n * .5);
  gr.addColorStop(0, 'rgba(255,240,170,.95)'); gr.addColorStop(.35, 'rgba(255,200,80,.55)'); gr.addColorStop(1, 'rgba(255,150,40,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(n / 2, n * .6, n * .34, n * .48, 0, 0, Math.PI * 2); g.fill();
}));
defineSprite('auraDot', () => canvas(64, (g, n) => {
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(.4, 'rgba(255,210,90,.7)'); gr.addColorStop(1, 'rgba(255,170,40,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
}));
const GOLD = [1.3, 1.0, .55];
export function drawAwaken(r, arena, dt) {
  const S = r.sprites, f = arena.fighters?.[0]; if (!S || !f) return;
  const on = f.robot > 0 && f.respawn <= 0;
  if (on && !f._wasOver) { f._burst = 0; f._overPop = 1; arena.shake = Math.max(arena.shake || 0, .3); }
  f._wasOver = on;
  if (f._overPop > 0) f._overPop = Math.max(0, f._overPop - dt * 3);
  const t = r.clock;
  if (f._burst != null) {
    f._burst += dt; const k = f._burst / .7;
    if (k >= 1) f._burst = null;
    else {
      const fade = 1 - k;
      S.add('slashRing', { x: f.x, y: .3, z: f.z, h: 2 + k * 14, flat: true, glow: true, rot: k * 6, alpha: fade, tint: GOLD });
      S.add('slashRing', { x: f.x, y: .5, z: f.z, h: 1 + k * 9, flat: true, glow: true, rot: -k * 8, alpha: fade * .8, tint: GOLD });
      S.add('auraFlame', { x: f.x, y: 0, z: f.z, h: 3 + k * 5, glow: true, alpha: fade * .9 });
    }
  }
  if (!on) return;
  const left = f.robot / (f.robotMax || 8), blink = left < .2 ? .5 + .5 * Math.sin(t * 20) : 1;   // 끝날 때쯤 깜빡임
  S.add('slashRing', { x: f.x, y: .22, z: f.z, h: 3.4, flat: true, glow: true, rot: -t * 3, alpha: .55 * blink, tint: GOLD });
  S.add('auraFlame', { x: f.x, y: 0, z: f.z, h: 4.2 + Math.sin(t * 7) * .25, sx: .8, glow: true, alpha: (.5 + Math.sin(t * 11) * .1) * blink });
  for (let i = 0; i < 9; i++) {
    const ph = (t * .9 + i * .37) % 1, a = i * 2.39 + Math.floor(t * .9 + i * .37) * 1.7;
    S.add('auraDot', { x: f.x + Math.cos(a) * .7, y: .2 + ph * 3.2, z: f.z + Math.sin(a) * .45, h: .32 * (1 - ph * .6), glow: true, alpha: (1 - ph) * .9 * blink });
  }
}
