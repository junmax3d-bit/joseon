// 머리 위 체력바 (브롤스타즈처럼 깔끔하게): 납작한 단색 줄 + 검은 외곽선
// - 검객(나): 늘 보임, 굵게, 초록 + 체력 숫자. 20% 이하면 빨갛게 깜빡임
// - 보통 좀비: 늘 보임, 얇고 짧게, 빨강
// - 특수 좀비(종류·변종): 늘 보임, 조금 길게, 주황
// - 보스: 머리 위엔 없음 (화면 위 큰 보스 줄)
// 깎인 부분은 흰색으로 잠깐 남았다가 따라 줄어듦
import { SPRITES, defineSprite } from './sprites.js';

export const BAR = {
  hero: { w: 1.5, h: .22, y: 3.7, overY: 4.6 },   // 너비·높이(월드 단위), 발에서 높이 (각성 때 overY)
  grunt: { w: .8, h: .12, y: 2.85 },               // 보통 좀비 (좀비 크기 K/1.2 배)
  elite: { w: 1.05, h: .13 },
  show: 2.2,                                       // 보통 좀비 줄이 보이는 시간(초)
  trail: 2.2,                                      // 흰 자국이 줄어드는 빠르기 (초당 비율)
};
const INK = '#12152A';
function solid(c) { const k = document.createElement('canvas'); k.width = k.height = 4; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 4, 4); return k; }
// 바탕: 검은 외곽선 + 어두운 속 (늘여도 외곽선 두께가 크게 안 변하게 넓은 그림)
function back() { const k = document.createElement('canvas'); k.width = 256; k.height = 32; const g = k.getContext('2d'); g.fillStyle = INK; g.beginPath(); g.roundRect(0, 0, 256, 32, 8); g.fill(); g.fillStyle = '#2a2f45'; g.beginPath(); g.roundRect(5, 5, 246, 22, 5); g.fill(); return k; }
for (const [id, c] of [['hpG', '#5ee36a'], ['hpR', '#ff4a4a'], ['hpO', '#ffad3a'], ['hpW', '#ffffff']]) { defineSprite(id, () => solid(c)); SPRITES[id].footY = .5; }
defineSprite('hpBack', () => back()); SPRITES.hpBack.footY = .5;
// 숫자 그림 (값마다 한 번 만들어 둠): 흰 글자 + 굵은 검은 외곽선
function numSprite(n) {
  const id = 'hpN' + n; if (SPRITES[id]) return id;
  defineSprite(id, () => { const k = document.createElement('canvas'); k.width = 128; k.height = 48; const g = k.getContext('2d'); g.font = '900 38px system-ui,-apple-system,"Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK; g.strokeText(String(n), 64, 26); g.fillStyle = '#fff'; g.fillText(String(n), 64, 26); return k; });
  SPRITES[id].footY = 0; SPRITES[id].lazy = true; return id;
}

// 한 줄 그리기: 가운데 (x,y,z), 너비 w, 높이 h, 비율 k, 흰 자국 비율 tk, 색 sprite
function bar(r, x, y, z, w, h, k, tk, fill, alpha = 1) {
  const S = r.sprites, v = r.view; if (!S || !v) return;
  const rx = v[0], rz = v[8];                      // 화면 오른쪽 = 월드 방향
  const pad = h * .2, iw = w - pad * 2, ih = h - pad * 2;
  const at = (kk) => { const dx = -iw * (1 - kk) / 2; return { x: x + rx * dx, z: z + rz * dx }; };
  S.add('hpBack', { x, y, z, h, sx: w / h, top: true, topOrder: 0, over: true, alpha });
  if (tk > k + .005) S.add('hpW', { ...at(tk), y, h: ih, sx: iw * tk / ih, top: true, topOrder: .1, over: true, alpha: alpha * .9 });
  if (k > 0) S.add(fill, { ...at(k), y, h: ih, sx: iw * k / ih, top: true, topOrder: .2, over: true, alpha });
}
const trailOf = (o, k, dt) => { o._hpTrail = o._hpTrail == null || o._hpTrail < k ? k : Math.max(k, o._hpTrail - BAR.trail * dt * Math.max(.25, o._hpTrail - k + .2)); return o._hpTrail; };

// 검객 체력바
export function drawHeroBar(r, f, dt) {
  if (!f || f.respawn > 0 || f.hp <= 0) return;
  const max = f.maxHp || 100, k = Math.max(0, Math.min(1, f.hp / max)), tk = trailOf(f, k, dt), low = k <= .2;
  const y = f.y + (f.robot > 0 ? BAR.hero.overY : BAR.hero.y), B = BAR.hero;
  const blink = low && Math.sin(r.clock * 14) > 0;
  bar(r, f.x, y, f.z, B.w, B.h, k, tk, low ? (blink ? 'hpW' : 'hpR') : 'hpG');
  const id = numSprite(Math.max(0, Math.ceil(f.hp)));
  r.sprites.add(id, { x: f.x, y: y + B.h * .55, z: f.z, h: .42, sx: 128 / 48, top: true, topOrder: .3, over: true });
}

// 좀비 체력바 (drawGrunt에서 K와 함께 부름)
export function drawGruntBar(r, g, K, dt) {
  if (g.dead || g.under || !g.maxHp) return;
  const k = Math.max(0, Math.min(1, g.hp / g.maxHp));
  if (g._hpSeen == null) g._hpSeen = g.hp;
  if (g.hp < g._hpSeen - .01) g._hpShow = BAR.show;      // 방금 맞음
  g._hpSeen = g.hp;
  const special = (g.kind && g.kind !== 'grunt') || !!g.mod;
  if (special && k < 1) g._hpShow = Math.max(g._hpShow || 0, .5);   // 특수 좀비는 깎인 뒤로 계속
  // 좀비 전부 늘 보이게 (사용자 요청 2026-11-27). 땅에서 올라오는 중엔 안 보임
  if (g.landed === false && (g.riseK ?? 1) < .9) { g._hpTrail = k; return; }
  const s = K / 1.2, B = special ? BAR.elite : BAR.grunt, fade = 1;
  bar(r, g.x, (g.y || 0) + BAR.grunt.y * s, g.z, B.w * Math.max(.85, s), B.h, k, trailOf(g, k, dt), special ? 'hpO' : 'hpR', fade);
}

// 동료(포졸 등) 머리 위 체력바 (2026-12-04 사용자 「오른쪽 창 말고 포졸 머리 위에 HP」): 초록, 30% 이하면 빨강
export function drawAllyBar(r, al, top, dt) {
  if (!al || al.gone || !al.maxHp) return;
  const k = Math.max(0, Math.min(1, al.hp / al.maxHp));
  bar(r, al.x, top, al.z, .95, .15, k, trailOf(al, k, dt), k <= .3 ? 'hpR' : 'hpG');
}

// 정예 검객처럼 보스가 아닌 큰 적 (예전엔 리벳 아레나 3D 막대가 세로로 서서 몸에 꽂힌 작대기처럼 보였음)
export function drawFoeBar(r, f, dt) {
  if (!f || f.respawn > 0 || f.hp <= 0 || f.dropIn > 0) return;
  const k = Math.max(0, Math.min(1, f.hp / (f.maxHp || 100))), s = f.bossScale || 1;
  bar(r, f.x, (f.y || 0) + BAR.grunt.y * 1.35 * s, f.z, 1.5 * s, .17, k, trailOf(f, k, dt), 'hpO');
}
