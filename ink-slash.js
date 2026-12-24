// 일필휘지(一筆揮之) 베기 — 우리 게임만의 필살기
// 1) 좀비를 벨 때마다 먹 기운이 참 (INKS.kills 마리면 가득) → 붓 버튼이 빛남
// 2) 붓 버튼(또는 L 키)을 누르면 시간이 아주 느려지고, 화면에 손가락(마우스)으로 획을 긋는다
// 3) 손을 떼면 검객이 그 획을 따라 순식간에 달리며 바닥에 먹선을 남긴다 (그동안 무적)
// 4) 잠깐 멈췄다가 먹선이 번쩍 → 먹선 위 좀비가 한꺼번에 베임 (큰 좀비·보스는 큰 피해)
import { defineSprite } from './sprites.js';
import { hurtGrunt, spawnAt } from './horde.js';
import { INK_CARD, cardLevel } from './run-cards.js';
import { TEST } from './test-mode.js';
import { drawInkScrolls } from './ink-scroll.js';
import { classifyJamo, JAMO, JAMO_ORDER, markJamo, jamoFound } from './ink-jamo.js';

export const INKS = {
  kills: TEST.inkFast ? 25 : 150,   // 2026-12-06 사용자 「너무 금방 참」 90 → 150 (처음 1번은 맛보기로 빨리 참: INK_TEACH)   // (붓 시험 중엔 25) 이만큼 베면 먹 기운 가득 (한 판 좀비 약 730마리 → 한 판에 약 8번). 일필휘지로 벤 좀비는 안 셈
  firstKills: 45,   // 2026-12-24 판마다 첫 먹 한 단만 빨리 (그 뒤로는 kills 그대로) — 첫 획을 늦어도 2번 방 안에 긋게
  jamoLen: 1.9,     // 한글 비급: 먹물이 떨어져도 글자는 끝까지 (획 길이 최대 이만큼 배)
  dryTime: 2.2,     // 먹물이 떨어진 뒤 글자를 마저 쓸 시간(초)
  slow: .1,         // 획 긋는 동안 게임 시간 배율
  drawMax: 3,       // 획 긋기 최대 시간(초, 진짜 시간)
  speed: 30,        // 검객이 획을 따라 달리는 빠르기(월드/초). 긴 획은 runTime 안에 끝나게 더 빨라짐
  runTime: .8,      // 아무리 긴 획도 이 시간(초) 안에 다 달림
  maxLen: 20,       // 먹물 양 = 그린 획 최대 길이(월드, 싸움터 가로 약 17). 그리는 중에 다 쓰면 획이 저절로 끝남. 검객 자리에서 획 시작점까지 가는 길은 안 셈
  wait: .32,        // 다 달린 뒤 먹선이 터지기까지(초)
  width: 1.35,      // 먹선에서 이 거리 안의 좀비가 베임
  dmg: 40,          // 일반 좀비: 남은 생명만큼(최소 이만큼) → 한 방
  bigDmg: .14,      // 큰 좀비·보스: 최대 생명의 이 비율 (최소 45)
  fade: 1.3,        // 터진 뒤 먹선이 사라지는 시간
  ringWait: .65,    // 결계: 좀비를 가운데로 끌어당기는 시간
  boomR: 2.3,       // 꺾임 폭발 반지름
  shapes: false,    // 획 모양 알아보기(관통·결계·꺾임 폭발) — 끔: 자유롭게 그은 대로 베기만
  jamo: true,      // 2026-11-30 숨은 비급: 자음(ㄱㄴㄷㄹㅁ)을 쓰면 덤 기술 (ink-jamo.js). 안내판 없음
  stacks: 3,
  panel: true,      // 2026-12-04 사용자 요청: 획 긋는 칸을 화면 오른쪽에 고정 — 칸 가운데 = 검객 자리, 칸 안에 그은 획을 panelK배로 넓혀 싸움터에 그음
  panelK: 0,        // 0이면 칸이 화면 전체만큼 넓어지게 저절로 맞춤        // 먹 기운을 최대 몇 단까지 모아 둘 수 있나 (안 쓰고 더 베면 1단 → 2단 → 3단)
};
// 모아 쓰기: 쓰면 모은 단을 한꺼번에 다 씀. 단이 오르면 '먹물 양(획 길이)'과 '그릴 수 있는 시간'만 늘어남 (피해·굵기는 같음)
// 밸런스: 1단 2번 = 획 길이 합 2배 / 2단 1번 = 한 획 2배 → 총량은 같고, 대신 한 획으로 길게 이어 그릴 수 있음 (모으는 동안 못 쓰는 위험을 진 값)
export const INK_LV = [null, { len: .55, time: 2.5, name: '' }, { len: 1.1, time: 3.5, name: '2단' }, { len: 3, time: 6, name: '3단' }];   /* 2026-12-06 사용자 「1·2단은 세면 안 되고 3단이 아주 세고 오래」: 획 길이 1·2·3배 → .55·1.1·3배, 그을 시간 3·4.5·6 → 2.5·3.5·6초 */
// 단계별 위력: 1단·2단은 일반 좀비에 정해진 피해만(한 방이 아님), 3단만 먹선 위 일반 좀비를 모두 한 방에. big = 큰 좀비·보스 최대 생명 비율
export const INK_POW = [null, { dmg: 22, kill: false, big: .04 }, { dmg: 40, kill: false, big: .08 }, { dmg: 0, kill: true, big: .18 }];
export const inkLevel = a => Math.min(INKS.stacks, Math.floor(st(a).gauge));
let curMax = INKS.maxLen, curTime = INKS.drawMax;   // 이번 획의 먹물 양·그릴 시간 (단계에 따라 늘어남)
// ── 획 모양 (외우는 게 아니라 그은 모양을 알아봄) ──────────
// curve 기본 베기 · line 곧은 직선 → 관통(획 끝에서 칼바람이 벽까지) · ring 동그라미 → 결계(안의 좀비를 끌어당겨 한꺼번에 폭발)
// zig 꺾인 획(크게 꺾인 곳 2개 이상) → 꺾인 자리마다 먹 폭발. 여러 개에 걸리면 ring > zig > line > curve
export const SHAPE_NAME = { curve: '베기', line: '관통!', ring: '결계!', zig: '꺾임 폭발!' };
function resample(D, step) {
  const out = [D[0]]; let carry = 0;
  for (let i = 1; i < D.length; i++) { const a = D[i - 1], b = D[i], l = Math.hypot(b.x - a.x, b.z - a.z); if (!l) continue; let d = step - carry; while (d <= l) { out.push({ x: a.x + (b.x - a.x) * d / l, z: a.z + (b.z - a.z) * d / l }); d += step; } carry = l - (d - step); }
  return out;
}
export function classifyStroke(D, L, snap = false) {
  if (D.length < 3 || L < 2) return { kind: 'curve' };
  const a = D[0], b = D[D.length - 1], gap = Math.hypot(b.x - a.x, b.z - a.z);
  // 얼마나 빙 돌았나 (먹물이 떨어져 다 못 닫아도 거의 한 바퀴면 결계로)
  const T = resample(D, .5); let turn = 0;
  for (let i = 2; i < T.length; i++) { const a1 = Math.atan2(T[i - 1].z - T[i - 2].z, T[i - 1].x - T[i - 2].x), a2 = Math.atan2(T[i].z - T[i - 1].z, T[i].x - T[i - 1].x); let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn += d; }
  if ((snap && L > 4) || (L > 6 && (gap < Math.max(1.6, L * .15) || (Math.abs(turn) > 3.9 && gap < L * .4)))) { let cx = 0, cz = 0; for (const p of D) { cx += p.x; cz += p.z; } return { kind: 'ring', c: { x: cx / D.length, z: cz / D.length }, poly: D.slice() }; }
  const R = resample(D, .6), corners = [];
  for (let i = 2; i < R.length - 2; i++) {
    const v1x = R[i].x - R[i - 2].x, v1z = R[i].z - R[i - 2].z, v2x = R[i + 2].x - R[i].x, v2z = R[i + 2].z - R[i].z;
    const ang = Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1z * v2z) / ((Math.hypot(v1x, v1z) * Math.hypot(v2x, v2z)) || 1))));
    if (ang < 1.35) continue;
    const last = corners[corners.length - 1];
    if (last && Math.hypot(last.x - R[i].x, last.z - R[i].z) < 1.5) { if (ang > last.ang) Object.assign(last, { x: R[i].x, z: R[i].z, ang }); }
    else corners.push({ x: R[i].x, z: R[i].z, ang });
  }
  if (corners.length >= 2) return { kind: 'zig', corners };
  if (L > 3 && gap / L > .94) return { kind: 'line', dir: { x: (b.x - a.x) / gap, z: (b.z - a.z) / gap } };
  return { kind: 'curve' };
}
function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c; } return c; }

// ── 그림 ──────────────────────────────────────────
function canvas(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return c; }
// 먹 붓자국 한 점: 진한 먹 + 마른 붓 가장자리
defineSprite('inkBrush', () => canvas(128, (g, n) => {
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = n / 2;
  g.fillStyle = 'rgba(14,16,28,.95)';
  g.beginPath(); g.ellipse(c, c, n * .4, n * .3, 0, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 14; i++) { const a = R() * 6.28, d = n * (.3 + R() * .14); g.beginPath(); g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d * .8, n * (.02 + R() * .05), 0, 7); g.fill(); }
}));
// 터질 때 먹선 위 빛
defineSprite('inkFlash', () => canvas(128, (g, n) => {
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(170,240,255,.8)'); gr.addColorStop(1, 'rgba(60,170,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
}));

// 낙뢰 벼락 (세로로 긴 번개)
defineSprite('inkBolt', () => canvas(128, (g, n) => {
  let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts = []; for (let y = 0; y <= n; y += n / 9) pts.push([n / 2 + (R() - .5) * n * .34, y]);
  for (const [w, c] of [[16, 'rgba(120,200,255,.35)'], [8, 'rgba(190,235,255,.85)'], [3, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
}));
// 룡 몸통 (먹 구슬 + 푸른 빛 테두리 + 비늘) · 머리 (금빛 눈)
defineSprite('inkDragon', () => canvas(128, (g, n) => { const c = n / 2; g.fillStyle = 'rgba(110,235,255,.9)'; g.beginPath(); g.arc(c, c, n * .46, 0, 7); g.fill(); g.fillStyle = '#12152A'; g.beginPath(); g.arc(c, c, n * .38, 0, 7); g.fill(); g.strokeStyle = 'rgba(110,235,255,.55)'; g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(c, c - n * .3 + i * n * .2, n * .16, .3, Math.PI - .3); g.stroke(); } }));
defineSprite('inkDragonHead', () => canvas(128, (g, n) => { const c = n / 2; g.fillStyle = 'rgba(255,214,90,.95)'; g.beginPath(); g.moveTo(c - n * .3, c - n * .2); g.lineTo(c - n * .42, n * .04); g.lineTo(c - n * .12, c - n * .3); g.moveTo(c + n * .3, c - n * .2); g.lineTo(c + n * .42, n * .04); g.lineTo(c + n * .12, c - n * .3); g.fill(); g.fillStyle = 'rgba(110,235,255,.95)'; g.beginPath(); g.arc(c, c + 4, n * .4, 0, 7); g.fill(); g.fillStyle = '#12152A'; g.beginPath(); g.arc(c, c + 4, n * .33, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; for (const x of [-1, 1]) { g.beginPath(); g.ellipse(c + x * n * .14, c - 2, n * .08, n * .06, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.fillRect(c - n * .18, c + n * .16, n * .36, n * .05); }));
// 도깨비불 (푸른 불덩이)
defineSprite('inkFire', () => canvas(128, (g, n) => {
  const c = n / 2, gr = g.createRadialGradient(c, c * 1.15, 0, c, c * 1.1, c * .8);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.3, 'rgba(150,255,220,.95)'); gr.addColorStop(.7, 'rgba(40,200,190,.6)'); gr.addColorStop(1, 'rgba(20,120,160,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(c, n * .08); g.bezierCurveTo(c + n * .42, n * .45, c + n * .36, n * .92, c, n * .92); g.bezierCurveTo(c - n * .36, n * .92, c - n * .42, n * .45, c, n * .08); g.fill();
}));

// ── 상태 ──────────────────────────────────────────
// a.ink = { gauge 0~1, kills(지난 수), mode: null|'draw'|'run'|'wait'|'burst', path:[{x,z}], len, at(달린 거리), t }
const st = a => a.ink ??= { gauge: a.options?.inkStart ? 1 : 0, first: !!a.options?.inkStart, seen: a.horde?.kills || 0, mode: null, path: [], len: 0, at: 0, t: 0 };
export const inkReady = a => st(a).gauge >= 1 && !st(a).mode;
// 2026-12-06 「칼이 핵심 · 처음 30초 안에 획을 보여 주기」: 처음 하는 사람은 1번 방에서 몇 마리만 베면 먹이 가득 차고, 붓 버튼 옆에 「눌러서 획을 그어 보세요」, 획 칸엔 손가락이 긋는 시늉
export const INK_TEACH = { key: 'joseonInkTaught', kills: 6 };
export const inkTaught = () => { try { return localStorage.getItem(INK_TEACH.key) === '1'; } catch { return true; } };
const markTaught = () => { try { localStorage.setItem(INK_TEACH.key, '1'); } catch {} };
export const inkGauge = a => st(a).gauge;
export const inkBusy = a => !!st(a).mode;
// 게임 시간 배율 (획 긋는 동안 느리게)
export const inkTimeScale = a => (a?.ink?.mode === 'draw' ? INKS.slow : 1);

// ── 화면 → 땅 위치 ─────────────────────────────────
function inv4(m) {
  const a = m, o = new Float64Array(16);
  const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5],
    b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6], b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12],
    b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
  const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!det) return null; const d = 1 / det;
  o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
  o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
  o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
  o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
  return o;
}
const mulV = (m, x, y, z) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w]; };
export function screenToGround(renderer, cx, cy) {
  const c = renderer.canvas, r = c.getBoundingClientRect(), I = renderer.vp && inv4(renderer.vp); if (!I) return null;
  const nx = (cx - r.left) / r.width * 2 - 1, ny = 1 - (cy - r.top) / r.height * 2;
  const p0 = mulV(I, nx, ny, -1), p1 = mulV(I, nx, ny, 1), dy = p1[1] - p0[1]; if (Math.abs(dy) < 1e-6) return null;
  const t = -p0[1] / dy; return { x: p0[0] + (p1[0] - p0[0]) * t, z: p0[2] + (p1[2] - p0[2]) * t };
}

// ── 획 모양 안내 (획 긋기 화면 맨 아래 4칸). GPT 그림(GPT_요청 18)이 오면 GUIDE_ART=true → assets/ui/ink-guide-<모양>.webp 를 씀
const GUIDE_ART = true;
const GUIDE = [
  { k: 'curve', name: '베기', how: '아무렇게나', fx: '닿은 좀비 베기',
    svg: '<path d="M10 46 Q30 8 54 30" class="s"/><path d="M40 16 l6 6 M46 26 l7 3" class="e"/>' },
  { k: 'line', name: '관통!', how: '곧게 쭉', fx: '벽까지 뚫음',
    svg: '<path d="M8 50 L40 18" class="s"/><path d="M40 18 L56 4" class="e d"/><path d="M48 6 h8 v8" class="e"/>' },
  { k: 'ring', name: '결계!', how: '빙 둘러', fx: '끌어모아 베기',
    svg: '<path d="M32 8 A23 23 0 1 1 30 8" class="s"/><circle cx="32" cy="31" r="4" class="f"/><path d="M18 22 l6 4 M46 22 l-6 4 M20 42 l6 -4 M44 42 l-6 -4" class="e"/>' },
  { k: 'zig', name: '꺾임 폭발!', how: '꺾어서', fx: '꺾인 곳 펑',
    svg: '<path d="M6 46 L22 14 L38 46 L56 14" class="s"/><circle cx="22" cy="14" r="7" class="b"/><circle cx="38" cy="46" r="7" class="b"/>' },
];
function guideHtml() {
  return '<div class="inkGuide">' + GUIDE.map((c, i) => `<div class="g-${c.k}" style="animation-delay:${i * .06}s"><i>${GUIDE_ART ? `<img src="assets/ui/ink-guide-${c.k}.webp" alt="">` : `<svg viewBox="0 0 64 64">${c.svg}</svg>`}</i><b>${c.name}</b><small>${c.how}</small><em>${c.fx}</em></div>`).join('') + '</div>';
}

// ── 획 긋기 화면 (붓 버튼 누르면 뜸) ────────────────────
let touched = false;
export const INK_GRACE = { normal: 2.5, teach: 8 };   // 붓 버튼을 누른 뒤 손가락을 대기까지 기다려 주는 시간(초, 진짜 시간). 이 안에 안 대면 칸이 닫힘(먹은 안 씀)
let brushImg = null, pad = null, padCtx = null, pts = [], drawing = false, began = 0, onDone = null, scrLen = 0, closeNear = false;
let padMap = null;   // 오른쪽 칸 → 화면 자리 바꾸기 (inkBegin에서 정함)
function ensurePad() {
  if (pad) return pad;
  pad = document.createElement('div'); pad.id = 'inkPad'; pad.hidden = true;
  pad.innerHTML = '<canvas></canvas><div class="inkHint"><b>일필휘지</b><span>먹물이 떨어지기 전에 한 획을 그으세요</span><span class="inkShapes">곧게 → 관통 · 빙 둘러 → 결계 · 꺾어서 → 폭발</span><span class="inkClose">손을 떼면 결계!</span><div class="inkMeter"><em>먹물</em><i><b></b></i></div><div class="inkTime"><i></i></div></div>';
  if (INKS.shapes) pad.insertAdjacentHTML('beforeend', guideHtml());
  document.getElementById('app').append(pad);
  const cv = pad.querySelector('canvas'); padCtx = cv.getContext('2d');
  const size = () => { const r = pad.getBoundingClientRect(), k = devicePixelRatio || 1; cv.width = r.width * k; cv.height = r.height * k; padCtx.setTransform(k, 0, 0, k, 0, 0); };
  const pos = e => { const r = pad.getBoundingClientRect(), m = INKS.panel && padMap; if (m) { const k = INKS.panelK || m.k(r); return { x: e.clientX - r.left, y: e.clientY - r.top, cx: m.hx + (e.clientX - r.left - r.width / 2) * k, cy: m.hy + (e.clientY - r.top - r.height / 2) * k }; } return { x: e.clientX - r.left, y: e.clientY - r.top, cx: e.clientX, cy: e.clientY }; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); size(); drawing = true; pts = [pos(e)]; scrLen = 0; closeNear = false; inkUsed = 0; dryAt = 0; pad.classList.remove('inkDry'); lastG = padRenderer ? screenToGround(padRenderer, e.clientX, e.clientY) : null; meter(); pad.setPointerCapture(e.pointerId); pad.classList.remove('teach'); if (!touched) { touched = true; began = performance.now(); const t = pad.querySelector('.inkTime i'); if (t) { t.style.animation = 'none'; void t.offsetWidth; t.style.animation = `inkTime ${curTime}s linear forwards`; } } pad.classList.add('drawing'); });
  pad.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e), q = pts[pts.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) < 4) return; scrLen += Math.hypot(p.x - q.x, p.y - q.y); pts.push(p);
    closeNear = INKS.shapes && scrLen > 200 && Math.hypot(p.x - pts[0].x, p.y - pts[0].y) < 56; pad.classList.toggle('closeNear', closeNear); paintStroke();
    // 먹물: 땅 위 길이로 셈. 다 쓰면 획이 저절로 끝남
    const g = padRenderer && screenToGround(padRenderer, p.cx, p.cy); if (g) { if (lastG) inkUsed += Math.hypot(g.x - lastG.x, g.z - lastG.z); lastG = g; }
    meter();
    // 2026-12-24 한글 비급(ㄹ·ㅁ)은 먹물 한 단으로는 다 못 써서 15번에 1번만 나갔음 → 먹물이 떨어져도 잠깐 더 쓸 수 있고(마른 붓), 글자로 읽히면 그대로 나감. 글자가 아니면 먹물이 있던 데까지만 베임
    if (inkUsed >= curMax && !dryAt) { dryAt = performance.now(); pad.classList.add('inkDry'); } });
  const up = e => { if (!drawing) return; drawing = false; finish(true); };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  return pad;
}
// 남은 먹물·시간 줄
let inkUsed = 0, lastG = null, padRenderer = null, dryAt = 0;
function meter() { if (!pad) return; const k = Math.max(0, 1 - inkUsed / curMax); const b = pad.querySelector('.inkMeter b'); if (b) { b.style.width = (k * 100) + '%'; pad.classList.toggle('inkLow', k < .25); } }
// 붓글씨처럼: 빠르게 그은 곳은 가늘게, 천천히 그은 곳은 굵게
function paintStroke() {
  const g = padCtx, W = pad.clientWidth, H = pad.clientHeight; g.clearRect(0, 0, W, H);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], sp = Math.hypot(b.x - a.x, b.y - a.y), w = Math.max(6, Math.min(22, 26 - sp * .35)) * (pass ? .45 : 1);
    g.strokeStyle = pass ? (pad.dataset.lv === '3' ? 'rgba(255,110,90,.95)' : pad.dataset.lv === '2' ? 'rgba(242,193,78,.95)' : 'rgba(120,230,255,.9)') : 'rgba(14,16,28,.92)'; g.lineWidth = w;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  // 붓 끝: 손가락 자리에 붓 그림 (붓털 끝이 그림 왼쪽 아래)
  if (drawing && pts.length) { const q = pts[pts.length - 1]; if (!brushImg) { brushImg = new Image(); brushImg.src = 'assets/ui/ink-brush.webp'; } if (brushImg.complete && brushImg.naturalWidth) g.drawImage(brushImg, q.x - 8, q.y - 92, 100, 100); }
  // 시작점: 끝이 가까워지면 금빛으로 커짐 → 손 떼면 이어져서 결계
  if (pts.length) { const s = pts[0]; g.lineWidth = 4; g.strokeStyle = '#12152A'; g.fillStyle = closeNear ? '#F2C14E' : 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(s.x, s.y, closeNear ? 16 : 8, 0, 7); g.fill(); g.stroke(); }
}
function finish(ok) { if (!pad || pad.hidden) return; drawing = false; const cv = padCtx.canvas; padCtx.save(); padCtx.setTransform(1, 0, 0, 1, 0, 0); padCtx.clearRect(0, 0, cv.width, cv.height); padCtx.restore(); pad.hidden = true; pad.classList.remove('drawing', 'closeNear'); const p = pts; pts = []; const snap = closeNear; closeNear = false; onDone?.(ok ? p : null, snap); }

// 붓 버튼 눌렀을 때
// 점괘판 '먹' 보상: 먹 기운 +1단
export function inkFill(a) { const s = st(a); s.gauge = Math.min(INKS.stacks, s.gauge + 1); }
export function inkBegin(a, renderer) {
  const s = st(a); if (s.gauge < 1 || s.mode) return false;
  if (a.run && ['gap', 'clear'].includes(a.run.phase)) return false;   // 방 사이(문 닫힘·클리어)엔 못 씀
  const teach = !inkTaught(); if (teach) markTaught();
  s.lv = inkLevel(a); s.teach = teach; dryAt = 0; curMax = INKS.maxLen * INK_LV[s.lv].len * (1 + (a.options?.inkLen || 0)); curTime = INK_LV[s.lv].time;
  ensurePad(); pad.dataset.lv = s.lv; padRenderer = renderer; { const c = renderer.canvas, cr = c.getBoundingClientRect(), f0 = a.fighters[0], h = renderer.project?.(f0.x, 0, f0.z); padMap = h ? { hx: cr.left + h.x, hy: cr.top + h.y, k: r => Math.max(cr.width / r.width, cr.height / r.height) * .8 } : null; } pad.classList.toggle('panel', !!INKS.panel); inkUsed = 0; lastG = null; meter(); pad.hidden = false; pad.classList.toggle('teach', teach); if (teach && !pad.querySelector('.inkFinger')) { const fi = document.createElement('i'); fi.className = 'inkFinger'; pad.append(fi); } began = performance.now() + (teach ? INK_GRACE.teach : INK_GRACE.normal) * 1000; touched = false; { const t = pad.querySelector('.inkTime i'); if (t) { t.style.animation = 'none'; } } s.mode = 'draw';   /* 2026-12-06 시간은 손가락을 댄 때부터 (처음 하는 사람이 안내를 읽다 칸이 닫혀 버렸음) */ a.event('inkFocus', '', { x: a.fighters[0].x, z: a.fighters[0].z });
  if (teach) teachLine(a, renderer);
  onDone = (p, snap) => {
    s.mode = null; if (!p || p.length < 2) return;
    const jm = INKS.jamo ? classifyJamo(p) : null, maxL = curMax * (jm ? INKS.jamoLen : 1);
    // 화면 점 → 땅 점, 검객 자리부터 시작해서 이어 달림
    const f = a.fighters[0], L = a.layout || {}, ex = 9.6 * (L.xScale || 1), ez = 7.6 * (L.zScale || 1);
    const path = [{ x: f.x, z: f.z }];
    for (const q of p) { const w = screenToGround(renderer, q.cx, q.cy); if (!w) continue; w.x = Math.max(-ex, Math.min(ex, w.x)); w.z = Math.max(-ez, Math.min(ez, w.z)); const l = path[path.length - 1]; if (Math.hypot(w.x - l.x, w.z - l.z) > .25) path.push(w); }
    let len = 0, drawn = 0; for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z); if (i > 1 && drawn + d > maxL) { path.length = i; break; } len += d; if (i > 1) drawn += d; }
    if (len < 1.5) return;
    let shape = INKS.shapes ? classifyStroke(path.slice(1), drawn, snap) : { kind: 'curve' };
    if (jm) shape = jamoShape(jm, path);
    if (shape.kind === 'ring') { const a0 = path[1], z0 = path[path.length - 1], d = Math.hypot(a0.x - z0.x, a0.z - z0.z); path.push({ x: a0.x, z: a0.z }); len += d; }
    Object.assign(s, { shape, fx: [], mode: 'run', path, len, at: 0, t: 0, gauge: Math.max(0, s.gauge - s.lv), speed: Math.max(INKS.speed, len / INKS.runTime) });
    a.event('inkDraw', '', { x: f.x, z: f.z });
  };
  return true;
}
// 2026-12-24 첫 획은 꼭 맞게: 손가락 시늉이 가리키는 방향으로 좀비 7마리를 한 줄로 세움 (처음 한 번만).
// 남은 줄의 보통 좀비 → 나와 있는 좀비 차례로 쓰고, 그래도 모자라면 덤으로 더 세움 (처음 한 번뿐)
const TEACH_LINE = { n: 7, from: 1.9, gap: 1.05, width: 3 };
function teachLine(a, renderer) {
  const h = a.horde, f = a.fighters[0]; if (!h || !padMap) return;
  const r = pad.getBoundingClientRect(), k = padMap.k(r), g0 = screenToGround(renderer, padMap.hx, padMap.hy), g1 = screenToGround(renderer, padMap.hx - 55 * k, padMap.hy - 120 * k); if (!g0 || !g1) return;
  const L = a.layout || {}, ex = 9 * (L.xScale || 1), ez = 4.6 * (L.zScale || 1); let ux = g1.x - g0.x, uz = g1.z - g0.z; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
  const near = (h.grunts || []).filter(g => !g.dead && g.landed && !g.nest && !g.under && g.kind === 'grunt').sort((p, q) => Math.hypot(p.x - f.x, p.z - f.z) - Math.hypot(q.x - f.x, q.z - f.z));
  for (let i = 0; i < TEACH_LINE.n; i++) {
    const d = TEACH_LINE.from + i * TEACH_LINE.gap, x = Math.max(-ex, Math.min(ex, f.x + ux * d)), z = Math.max(-ez, Math.min(ez, f.z + uz * d));
    let g = null; const qi = (h.queue || []).indexOf('grunt');
    if (qi >= 0) { h.queue.splice(qi, 1); spawnAt(a, 'grunt', x, z); g = h.grunts[h.grunts.length - 1]; } else if (near.length) g = near.shift(); else if (a.run?.phase === 'fight') { spawnAt(a, 'grunt', x, z); g = h.grunts[h.grunts.length - 1]; h.goal++; if (a.run.need) a.run.need++; }   // 모자라면 덤으로 더 세움
    if (!g) break;
    Object.assign(g, { x, z, y: 0, vy: 0, vx: 0, vz: 0, landed: true, camp: 0, windup: 0, stagger: 2.2, knockX: 0, knockZ: 0, angle: Math.atan2(f.x - x, f.z - z) });
    a.burst?.(x, z, 0x6b5a48, 6);
  }
}
export const inkCancel = () => finish(false);
// 자음 → 터질 때 쓸 모양 정보. ㄱ은 관통(line), ㅁ은 결계(ring)를 바탕으로 더 세게
function jamoShape(j, path) {
  if (j === 'ㄱ') {   // 강풍: 마지막 획(세로) 방향으로 칼바람
    let L = 0; for (let i = 2; i < path.length; i++) L += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
    const e = path[path.length - 1], q = pointAt(path.slice(1), L * .7), dx = e.x - q.x, dz = e.z - q.z, l = Math.hypot(dx, dz) || 1;
    return { kind: 'line', jamo: j, dir: { x: dx / l, z: dz / l } };
  }
  if (j === 'ㅁ') { const poly = path.slice(1); let cx = 0, cz = 0; for (const p of poly) { cx += p.x; cz += p.z; } return { kind: 'ring', jamo: j, poly, c: { x: cx / poly.length, z: cz / poly.length } }; }
  return { kind: 'jamo', jamo: j };
}

// 매 프레임 (game.js). dt = 게임 시간, real = 진짜 시간
export function updateInk(a, dt, real) {
  const s = st(a), f = a.fighters[0];
  // 새 방(또는 쓰러짐·끝남)이면 그리던 획·바닥 먹선을 모두 지움
  // 실제 흐른 시간 (프레임이 떨어져도 먹선이 늘어지지 않게). 멈춤 중(real=0)엔 안 흐름
  const now = performance.now(), wall = real > 0 && s.last ? Math.min(.25, (now - s.last) / 1000) : 0; s.last = now; real = wall;
  const newRoom = s.room !== a.horde || (a.horde?.kills || 0) < s.seen;
  if (newRoom || f.respawn > 0 || a.finished) { if (s.mode === 'draw') finish(false); if (s.mode || s.path.length) { s.mode = null; s.path = []; } if (newRoom) { s.room = a.horde; s.seen = a.horde?.kills || 0; } }
  // 먹 기운: 좀비 벤 수만큼
  const k = a.horde?.kills || 0; if (k > s.seen && !s.mode) s.gauge = Math.min(INKS.stacks, s.gauge + (k - s.seen) / (s.first ? INKS.kills : Math.min(INKS.kills, INKS.firstKills))); s.seen = k; if (s.gauge >= 1) s.first = true;
  if (a.inkGift) { if (!s.mode) { s.gauge = Math.min(INKS.stacks, s.gauge + a.inkGift); a.inkGift = 0; } }   // 보스 방에 들어갈 때 먹 한 단 (run.js)
  if (!s.taughtFill && a.run && !(a.run.room > 0) && (a.horde?.kills || 0) >= INK_TEACH.kills && s.gauge < 1 && !s.mode && !inkTaught()) { s.gauge = 1; s.taughtFill = true; a.event?.('inkTeach', '일필휘지 준비! 붓 버튼을 눌러 보세요', { owner: 0 }); }
  if (a.inkBonus) { if (!s.mode) s.gauge = Math.min(INKS.stacks, s.gauge + a.inkBonus / INKS.kills); a.inkBonus = 0; }   // 칼로 벤 좀비는 덤 (horde.js INK_SWORD)
  if (s.mode === 'draw' && performance.now() - began > curTime * 1000 + (dryAt ? INKS.dryTime * 1000 : 0)) finish(true);
  else if (s.mode === 'draw' && dryAt && performance.now() - dryAt > INKS.dryTime * 1000) finish(true);
  if (s.mode === 'run') {
    s.at = Math.min(s.len, s.at + (s.speed || INKS.speed) * real);
    const p = pointAt(s.path, s.at), ahead = pointAt(s.path, Math.min(s.len, s.at + .3));
    f.x = p.x; f.z = p.z; f.vx = f.vz = 0; f.inv = Math.max(f.inv || 0, .4);
    if (Math.hypot(ahead.x - p.x, ahead.z - p.z) > .01) f.angle = Math.atan2(ahead.x - p.x, ahead.z - p.z);
    if (s.at >= s.len) { s.mode = 'wait'; s.t = 0; }
  } else if (s.mode === 'wait') {
    f.inv = Math.max(f.inv || 0, .3); s.t += real;
    if (s.shape?.kind === 'ring') {   // 결계: 안에 든 좀비를 가운데로 끌어당김
      const c = s.shape.c, k = Math.min(1, real * 5);
      for (const g of a.horde?.grunts || []) if (!g.dead && g.landed && inPoly(s.shape.poly, g.x, g.z)) { g.x += (c.x - g.x) * k * .8; g.z += (c.z - g.z) * k * .8; g.vx = g.vz = 0; }
    }
    if (s.t >= (s.shape?.kind === 'ring' ? INKS.ringWait : INKS.wait)) { s.mode = 'burst'; s.t = 0; burst(a, s); }
  } else if (s.mode === 'burst') {
    s.t += real;
    for (const o of s.fires || []) {
      if (o.done) continue; o.t += real; if (o.t < 0) continue;
      const g = o.g, dx = g.x - o.x, dz = g.z - o.z, l = Math.hypot(dx, dz), step = 18 * real;
      if (g.dead || (o.big && g.respawn > 0)) { o.done = true; continue; }
      if (l <= step + .4) { o.done = true; o.x = g.x; o.z = g.z; const ux = dx / (l || 1), uz = dz / (l || 1); if (o.big) a.damage(g, Math.max(30, Math.round((g.maxHp || 300) * .05)), 0, ux * 2, uz * 2, true); else hurtGrunt(a, g, Math.max(g.hp || 0, INKS.dmg), ux, uz, 3, true); }
      else { o.x += dx / l * step; o.z += dz / l * step; }
    }
    if (s.echo && s.t >= INK_CARD.echoAt) { const E = s.echo; s.echo = null; echoCut(a, s, E); }
    if (s.t >= INKS.fade) { s.mode = null; s.path = []; s.fires = []; s.bolts = null; s.dragon = false; }
  }
}
function pointAt(path, d) {
  for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], l = Math.hypot(b.x - a.x, b.z - a.z); if (d <= l || i === path.length - 1) { const t = l ? Math.min(1, d / l) : 0; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }; } d -= l; }
  return path[path.length - 1] || { x: 0, z: 0 };
}
function nearPath(path, x, z) {
  let best = 1e9, nx = 0, nz = 0;
  for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2)), px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; nx = x - px; nz = z - pz; } }
  return { d: best, nx, nz };
}
// 되돌이 획 카드: 같은 먹선이 잠시 뒤 한 번 더 베임
function echoCut(a, s, E) {
  const f = a.fighters[0];
  for (const g of a.horde?.grunts || []) { if (g.dead || !g.landed) continue; const n = nearPath(s.path, g.x, g.z), l = Math.hypot(n.nx, n.nz) || 1; if (n.d <= E.w) hurtGrunt(a, g, E.kill ? Math.max(g.hp || 0, E.dmg) : E.dmg, n.nx / l, n.nz / l, 3, true); }
  for (const e of a.fighters) { if (e.id === 0 || e.respawn > 0 || e.dropIn > 0) continue; const n = nearPath(s.path, e.x, e.z), l = Math.hypot(n.nx, n.nz) || 1; if (n.d <= E.w + .4) a.damage(e, Math.max(10, Math.round((e.maxHp || 300) * E.big)), 0, n.nx / l * 2, n.nz / l * 2, true); }
  s.fx = s.fx || []; for (let d = 1; d < s.len; d += 3) { const p = pointAt(s.path, d); s.fx.push({ x: p.x, z: p.z, h: 2.4 }); }
  a.shake = Math.max(a.shake || 0, .35); a.event('inkDraw', '', { x: f.x, z: f.z });
}
function burst(a, s) {
  if (a.metrics) a.metrics.inkStrokes = (a.metrics.inkStrokes || 0) + 1;   // 2026-12-06 업적 「한 판에 일필휘지 3번」(한 판 ≈ 490마리 = 획 약 3.8번)(전 「도전에서 각성」은 토벌에 각성이 없어 못 땀)
  let hit = 0; const sh = s.shape || { kind: 'curve' }, L = a.layout || {}, ex = 9.6 * (L.xScale || 1), ez = 7.6 * (L.zScale || 1);
  s.fx = [];
  // 관통: 획 끝에서 같은 방향으로 벽까지 칼바람이 더 뻗음
  if (sh.kind === 'line') {
    const e = s.path[s.path.length - 1], d = sh.dir; let t = 30;
    if (d.x) t = Math.min(t, ((d.x > 0 ? ex : -ex) - e.x) / d.x); if (d.z) t = Math.min(t, ((d.z > 0 ? ez : -ez) - e.z) / d.z);
    if (t > .5) { s.path.push({ x: e.x + d.x * t, z: e.z + d.z * t }); s.len += t; }
  }
  const me = a.fighters[0], CL = id => cardLevel(me, id), C = INK_CARD, bigUp = 1 + (a.options?.inkPow || 0) + C.deep * CL('inkDeep');
  const LV = { mul: 1 }, J = sh.jamo, W = Math.max(INKS.width * (J === 'ㄹ' ? 1.9 : 1) * (1 + C.wide * CL('inkWide')), s.teach ? TEACH_LINE.width : 0), BR = J === 'ㄴ' ? 1.9 : INKS.boomR;
  if (J === 'ㄴ') { sh.strikes = []; for (let d = .8; d <= s.len; d += 2.1) sh.strikes.push(pointAt(s.path, d)); s.bolts = sh.strikes; }
  if (J === 'ㄹ') s.dragon = true;
  const booms = sh.kind === 'zig' ? sh.corners : sh.strikes || null;
  const bigMul = (J === 'ㅁ' ? 1.8 : J === 'ㄹ' ? 1.6 : sh.kind === 'curve' || sh.kind === 'zig' || sh.kind === 'jamo' ? 1 : 1.5) * LV.mul * bigUp;
  const PW = INK_POW[Math.min(3, s.lv || 1)], fell = [];
  const hitG = (g, nx, nz) => { const l = Math.hypot(nx, nz) || 1; hurtGrunt(a, g, PW.kill || s.teach ? Math.max(g.hp || 0, INKS.dmg * LV.mul) : PW.dmg * LV.mul * bigUp, nx / l, nz / l, 4, true); hit++; if (g.dead && fell.length < C.bleedN) fell.push({ x: g.x, z: g.z }); };
  const hitBig = (e, nx, nz, mul) => { const l = Math.hypot(nx, nz) || 1; a.damage(e, Math.max(PW.kill ? 45 : 15, Math.round((e.maxHp || 300) * PW.big * mul)), 0, nx / l * 3, nz / l * 3, true); hit++; };
  const inRing = (x, z) => sh.kind === 'ring' && inPoly(sh.poly, x, z);
  const nearBoom = (x, z, R) => booms && booms.find(c => Math.hypot(c.x - x, c.z - z) < R);
  for (const g of a.horde?.grunts || []) {
    if (g.dead || !g.landed) continue; const n = nearPath(s.path, g.x, g.z);
    if (n.d <= W) { hitG(g, n.nx, n.nz); continue; }
    if (inRing(g.x, g.z)) { hitG(g, g.x - sh.c.x, g.z - sh.c.z); continue; }
    const b = nearBoom(g.x, g.z, BR); if (b) hitG(g, g.x - b.x, g.z - b.z);
  }
  for (const e of a.fighters) {
    if (e.id === 0 || e.respawn > 0 || e.dropIn > 0) continue; const n = nearPath(s.path, e.x, e.z);
    if (n.d <= W + .4) { hitBig(e, n.nx, n.nz, bigMul); continue; }
    if (inRing(e.x, e.z)) { hitBig(e, e.x - sh.c.x, e.z - sh.c.z, 1.5 * LV.mul); continue; }
    const b = nearBoom(e.x, e.z, BR + .4); if (b) hitBig(e, e.x - b.x, e.z - b.z, .7 * LV.mul);
  }
  if (sh.kind === 'ring') s.fx.push({ x: sh.c.x, z: sh.c.z, h: 7 });
  if (sh.kind === 'zig') for (const c of sh.corners) s.fx.push({ x: c.x, z: c.z, h: BR * 2.2 });
  if (J === 'ㄴ') for (const c of sh.strikes) s.fx.push({ x: c.x, z: c.z, h: 2.2 });
  // 도깨비불: 남은 좀비 중 획 가까운 것부터 불덩이가 쫓아감 (단계마다 더 많이)
  s.fires = [];
  if (J === 'ㄷ') {
    const n = 5 + 3 * (s.lv || 1), list = [];
    for (const g of a.horde?.grunts || []) if (!g.dead && g.landed) { const d = nearPath(s.path, g.x, g.z).d; if (d < 11) list.push([d, g]); }
    list.sort((p, q) => p[0] - q[0]);
    const tg = list.slice(0, n).map(v => ({ g: v[1], big: false }));
    for (const e of a.fighters) if (e.id !== 0 && !(e.respawn > 0) && !(e.dropIn > 0) && nearPath(s.path, e.x, e.z).d < 11) tg.push({ g: e, big: true });
    tg.forEach((o, i) => { const p = pointAt(s.path, s.len * ((i * .618) % 1)); s.fires.push({ x: p.x, z: p.z, g: o.g, big: o.big, t: -.08 - i * .045 }); });
    hit += Math.min(n, list.length);
  }
  // 붓 카드: 번지는 먹(쓰러진 자리에서 먹이 터짐) · 낙관(많이 베면 회복) · 되돌이 획
  { const b = CL('inkBleed'); if (b) for (const c of fell.slice()) { s.fx.push({ x: c.x, z: c.z, h: 2.6 }); for (const g of a.horde?.grunts || []) if (!g.dead && g.landed) { const dx = g.x - c.x, dz = g.z - c.z, d = Math.hypot(dx, dz); if (d < C.bleedR) hurtGrunt(a, g, C.bleedDmg * b, dx / (d || 1), dz / (d || 1), 3, true); } } }
  { const b = CL('inkSeal'); if (b && hit >= C.sealHit && me.hp > 0) { me.hp = Math.min(me.maxHp, me.hp + C.sealHeal * b); me.spawnGlow = Math.max(me.spawnGlow || 0, .6); } }
  { const b = CL('inkEcho'); s.echo = b ? { w: W, dmg: (PW.dmg || INKS.dmg) * bigUp * C.echo[b - 1], kill: PW.kill && b > 1, big: PW.big * bigUp * C.echo[b - 1] } : null; }
  const big = sh.kind !== 'curve' || hit >= 20 || (s.lv || 1) > 1;
  a.shake = Math.max(a.shake || 0, big ? .7 : .45); a.hitstop = Math.max(a.hitstop || 0, big ? .2 : .12);
  shapeTag(a, s, sh, hit);
  a.event('inkBurst', '', { x: a.fighters[0].x, z: a.fighters[0].z });
  a.event('inkSeal', '', { x: a.fighters[0].x, z: a.fighters[0].z });   // 쾅 + 낙관 찍는 소리 (화면 가운데 '일필휘지' 도장과 함께)
  s.hit = hit;
}

// ── 그리기 (render.js) ──────────────────────────────
export function drawInkSlash(r, a) {
  drawInkScrolls(r, a);
  const S = r.sprites, s = a.ink; if (!S || !s || !s.path.length || !S.ready('inkBrush')) return;
  const upto = s.mode === 'run' ? s.at : s.len, step = .32, burstK = s.mode === 'burst' ? s.t / INKS.fade : 0;
  const alpha = s.mode === 'burst' ? Math.max(0, 1 - burstK * burstK) : 1;
  let i = 0;
  for (let d = 0; d <= upto; d += step, i++) {
    // 2026-12-06 「칼이 핵심」: 붓글씨 획처럼 — 시작은 꾹 눌러 굵게(먹 고임), 끝으로 갈수록 가늘어지다 붓털이 갈라져 날아감(갈필)
    const u = d / Math.max(1, s.len), press = u < .06 ? 1.3 - u * 3 : 1, taper = Math.min(1, (1 - u) / .3), p = pointAt(s.path, d);
    const w = (1.05 + Math.sin(i * 1.7) * .18 + Math.sin(u * Math.PI) * .25) * press * (.35 + .65 * taper);
    S.add('inkBrush', { x: p.x, y: .2, z: p.z, h: w, flat: true, rot: i * 1.3, alpha: .9 * alpha * (.55 + .45 * taper) });
    if (u > .62 && i % 2 === 0) { const q = pointAt(s.path, Math.min(s.len, d + .2)), tx = q.x - p.x, tz = q.z - p.z, tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl, sp = .22 + (u - .62) * 1.1;
      for (const side of [-1, 1]) S.add('inkBrush', { x: p.x + nx * sp * side, y: .21, z: p.z + nz * sp * side, h: w * .42, flat: true, rot: i * 2.1 + side, alpha: .7 * alpha * taper }); }
    if (s.mode === 'burst' && burstK < .5 && i % 3 === 0) S.add('inkFlash', { x: p.x, y: .5, z: p.z, h: 1.5 * (1 - burstK), glow: true, alpha: .55 * (1 - burstK * 2) });
  }
  // 결계·꺾임 폭발: 큰 먹 번짐 + 빛
  if (s.mode === 'burst' && s.fx) for (const o of s.fx) { const k = Math.min(1, burstK * 2.2); S.add('inkBrush', { x: o.x, y: .22, z: o.z, h: o.h * (.6 + k * .5), flat: true, rot: o.x, alpha: .85 * alpha }); if (burstK < .45) S.add('inkFlash', { x: o.x, y: .6, z: o.z, h: o.h * (1 - burstK), glow: true, alpha: .9 * (1 - burstK * 2.2) }); }
  // 결계가 닫히는 동안: 안쪽이 빛으로 차오름
  if (s.mode === 'wait' && s.shape?.kind === 'ring') { const k = Math.min(1, s.t / INKS.ringWait); S.add('inkFlash', { x: s.shape.c.x, y: .4, z: s.shape.c.z, h: 2 + k * 4, glow: true, alpha: .35 + k * .4 }); }
  // 낙뢰: 획 위 자리마다 벼락 (앞에서부터 차례로)
  if (s.mode === 'burst' && s.bolts && burstK < .6) for (const [i, b] of s.bolts.entries()) { const k = burstK * 2.4 - i * .05; if (k < 0 || k > 1) continue; S.add('inkBolt', { x: b.x, y: 3.2, z: b.z, h: 6.5, glow: true, alpha: 1 - k * k }); }
  // 도깨비불
  if (s.fires) for (const o of s.fires) if (!o.done && o.t >= 0) { S.add('inkFire', { x: o.x, y: 1.3, z: o.z, h: 2.1, glow: true, alpha: 1 }); S.add('inkFlash', { x: o.x, y: 1.2, z: o.z, h: 3, glow: true, alpha: .45 }); }
  // 룡: 먹물 용이 획을 따라 휘감고 지나감
  if (s.mode === 'burst' && s.dragon) { const k = burstK * 1.7; if (k < 1.25) { const head = k * (s.len + 4); for (let i = 0; i < 18; i++) { const d = head - i * .58; if (d < 0) break; if (d > s.len) continue; const p = pointAt(s.path, d), q = pointAt(s.path, Math.min(s.len, d + .3)), tx = q.x - p.x, tz = q.z - p.z, tl = Math.hypot(tx, tz) || 1, w = Math.sin(d * 1.6) * .7, hh = i === 0 ? 2.1 : 1.45 * (1 - i / 24); const X = p.x - tz / tl * w, Y = 1.4 + Math.sin(d * 1.1) * .45, Z = p.z + tx / tl * w; if (i % 2 === 0) S.add('inkFlash', { x: X, y: Y, z: Z, h: hh * 1.6, glow: true, alpha: .45 }); S.add(i === 0 ? 'inkDragonHead' : 'inkDragon', { x: X, y: Y, z: Z, h: hh, top: true, topOrder: -1 }); } } }
  // 달리는 동안 검객 뒤 잔상 빛
  if (s.mode === 'run') { const p = pointAt(s.path, s.at); S.add('inkFlash', { x: p.x, y: 1, z: p.z, h: 2.4, glow: true, alpha: .7 }); }
}

// ── 먹선이 터질 때 화면 연출 (2026-11-28 사용자 요청: 쓸 때 임팩트) ─────────────────
// 화면이 하얗게 번쩍 → 먹 붓 자국이 화면을 가로질러 쓸고 → 가운데에 '일필휘지' 큰 글씨가 쾅 찍히고 → 붉은 낙관(벤 수 등급) 도장 → 아래에 벤 수
// <INK_CUTIN> tools/import_ink_cutin.py 가 채움 — 손으로 고치지 않기
export const INK_CUTIN = {"1": "./assets/x/80df22ae8188.webp", "2": "./assets/x/da9cf9a3dba1.webp", "3": "./assets/x/d7eab59c0bfd.webp"};
// </INK_CUTIN>
// 비급(자음 기술) 이름: 가운데 큰 붓글씨 + 자음 도장. 처음 찾으면 '비급 깨침!'
function jamoTag(a, s, sh, hit) {
  const j = sh.jamo; { const M = a.metrics; if (M) { M.jamo = M.jamo || {}; M.jamo[j] = (M.jamo[j] || 0) + 1; } }
  const first = markJamo(j), n = jamoFound().length;
  a.event('inkJamo', j, { x: a.fighters[0].x, z: a.fighters[0].z, first });
  const app = document.getElementById('app'); if (!app) return;
  document.querySelector('.inkImpact')?.remove();
  const el = document.createElement('div'); el.className = 'inkImpact jamo graded' + (first ? ' first' : ''); el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<i class="iiFlash"></i><i class="iiSweep"></i><div class="iiWord"><b>${JAMO[j].name}!</b><em class="iiSeal">${j}</em></div><div class="iiCount">${hit ? hit + "마리 베기" : ""}</div>${first ? `<div class="iiFind">비급 깨침! <small>${n} / ${JAMO_ORDER.length}</small></div>` : ''}`;
  app.append(el); setTimeout(() => el.remove(), first ? 2200 : 1100);
}
// 단계(1·2·3단)마다 다른 GPT 컷인 그림 (지시서 27, 2026-11-29). 그림이 있으면 검은 먹 띠 대신 그림이 가운데서 '딱' 튀어나옴
const GRADES = [[40, '신필'], [20, '명필'], [10, '좋다']];
function shapeTag(a, s, sh, hit) {
  a.inkLast = { kind: sh.kind, hit, jamo: sh.jamo };
  if (sh.jamo) return jamoTag(a, s, sh, hit);
  const app = document.getElementById('app'); if (!app) return;
  document.querySelector('.inkImpact')?.remove();
  const g = GRADES.find(([n]) => hit >= n), lvN = INK_LV[s.lv || 1].name;
  const n = document.createElement('div'); const art = INK_CUTIN[Math.min(3, s.lv || 1)];
  n.className = 'inkImpact' + (s.lv > 1 ? ' lv' + s.lv : '') + (g ? ' graded' : '') + (art ? ' art' : ''); n.setAttribute('aria-hidden', 'true');
  n.innerHTML = `<i class="iiFlash"></i>${art ? `<img class="iiArt" src="${art}" alt="">` : '<i class="iiSweep"></i>'}<div class="iiWord"><b>일필휘지</b><em class="iiSeal">${g ? g[1] : '한획'}</em></div><div class="iiCount">${lvN ? `<u>${lvN}</u> ` : ''}${hit ? hit + '마리 베기' : ''}</div>`;
  app.append(n); setTimeout(() => n.remove(), 1700);
}
