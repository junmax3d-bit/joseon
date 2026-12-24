// 조선 검객: 수호 장승 (예전 로봇 포탑 자리). 그림 한 장 세워 그림 — 가볍게
// 쏠 때(t.fire>0) 살짝 앞으로 끄덕이며 '던지기' 얼굴로 바뀜. 로봇 포탑 모양·불빛 고리는 안 그림.
// GPT 지시서 20 그림(천하대장군·지하여장군 기본/던지기 + 돌 + 흙더미)이 아래 ART19_20 에 들어 있으면 그 그림을 씀 (2026-11-29)
// 장승이 여러 개면 남녀를 번갈아 세움. 소환 장승이 솟아날 때·들어갈 때 발밑에 흙더미.
import { SPRITES, defineSprite } from './sprites.js';

export const JANG = { on: true, h: 1.9 };

// <STOMP29> tools/import_jang_stomp.py 가 채움 — 손으로 고치지 않기
export const STOMP29 = {"crackA": "./assets/x/9557ac471f26.webp", "crackB": "./assets/x/c6768d2c7277.webp", "dustA": "./assets/x/2a01595d0689.webp", "dustB": "./assets/x/9df4bb31afd3.webp", "clods": "./assets/x/264970517d50.webp", "splash": "./assets/x/363cd6a6977e.webp"};
// </STOMP29>

// <ART19_20> tools/import_fortune_jang.py 가 채움 — 손으로 고치지 않기
export const ART19_20 = {"orb": "./assets/x/f65c11fc05dd.webp", "book": "./assets/x/c63f97ecabe7.webp", "ink": "./assets/x/08a60666d814.webp", "soul": "./assets/x/7f1c963834c5.webp", "herb": "./assets/x/5985b327091b.webp", "frame": "./assets/x/f654c3f8949b.webp", "bell": "./assets/x/674d0bdd47d3.webp", "jang-m": "./assets/x/6bb8708bc345.webp", "jang-mT": "./assets/x/e6c2569faf74.webp", "jang-f": "./assets/x/44c66072d31e.webp", "jang-fT": "./assets/x/40a84266ecdc.webp", "jang-stone": "./assets/x/57876a1c2b9b.webp", "jang-mound": "./assets/x/f8f57392d2a0.webp"};
// </ART19_20>

// 그림 글자(data URL) → 미리 풀어 둠. 장승은 처음 쓸 때(lazy) 캔버스로 옮겨 그림
const IMG = {};
if (typeof Image !== 'undefined') for (const k of Object.keys(ART19_20)) if (k.startsWith('jang-')) { IMG[k] = new Image(); IMG[k].src = ART19_20[k]; }
function fromImg(k, w, h, fallback) {
  const im = IMG[k];
  if (!im?.complete || !im.naturalWidth) return fallback ? fallback() : null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); return c;
}

function codeJang() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  const L = '#12152A', R = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  R(30, 40, 68, 210, 22, L); R(36, 46, 56, 198, 18, '#b07848');            // 나무 기둥
  R(40, 120, 10, 110, 5, '#c98f5c');                                        // 밝은 결
  R(14, 8, 100, 46, 16, L); R(20, 14, 88, 34, 12, '#2b2f44');               // 검은 모자
  R(44, 0, 40, 20, 8, L); R(48, 4, 32, 14, 6, '#2b2f44');
  for (const x of [46, 82]) { g.fillStyle = L; g.beginPath(); g.arc(x, 82, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 82, 11, 0, 7); g.fill(); g.fillStyle = L; g.beginPath(); g.arc(x, 84, 5, 0, 7); g.fill(); }
  g.strokeStyle = L; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(32, 62); g.lineTo(58, 70); g.moveTo(96, 62); g.lineTo(70, 70); g.stroke();   // 눈썹
  R(60, 92, 8, 26, 4, L);                                                    // 코
  R(40, 126, 48, 22, 10, L); R(44, 129, 40, 12, 6, '#fff');                 // 웃는 입
  R(50, 160, 28, 70, 6, L); R(54, 164, 20, 62, 4, '#e04848');               // 붉은 이름 띠
  return c;
}
defineSprite('jangseung', codeJang);
const HAS = !!ART19_20['jang-m'];
if (HAS) {
  for (const k of ['m', 'mT', 'f', 'fT']) { defineSprite('jang-' + k, () => fromImg('jang-' + k, 256, 256, codeJang)); Object.assign(SPRITES['jang-' + k], { footY: .99, lazy: true }); }
  defineSprite('jang-stone', () => fromImg('jang-stone', 128, 128)); SPRITES['jang-stone'].lazy = true;
  defineSprite('jang-mound', () => fromImg('jang-mound', 256, 128)); Object.assign(SPRITES['jang-mound'], { footY: .97, lazy: true });
}

// 29번 그림: 쿵 할 때 바닥 갈라짐(눕힌 그림) · 흙먼지 4뭉치 · 흙덩이 · 흙 튀김 (core.js jangStomp 효과 따라)
for (const k of Object.keys(STOMP29)) SPRITES['stomp-' + k] = { file: STOMP29[k], footY: k.startsWith('crack') || k === 'clods' ? .5 : .98, faces: -1, lazy: true };
function drawStompFx(S, a) {
  for (const e of a.effects || []) {
    if (e.type !== 'jangStomp' || !STOMP29.crackA) continue;
    const q = 1 - e.life / e.max, R = e.r || 2.4, fade = q < .55 ? 1 : 1 - (q - .55) / .45;
    S.add((Math.round(e.x * 7 + e.z * 3) & 1) ? 'stomp-crackB' : 'stomp-crackA', { x: e.x, y: .03, z: e.z, h: R * 1.7 * Math.min(1, q * 6 + .4), flat: 1, alpha: fade * .95 });
    for (let i = 0; i < 4; i++) {
      const ang = i * Math.PI / 2 + .6, d = R * (.35 + q * .55);
      S.add(i & 1 ? 'stomp-dustB' : 'stomp-dustA', { x: e.x + Math.sin(ang) * d, y: 0, z: e.z + Math.cos(ang) * d, h: 1 + q * .8, facing: i & 1 ? -1 : 1, alpha: fade * .9 });
    }
    if (q < .5) S.add('stomp-splash', { x: e.x, y: 0, z: e.z + .05, h: 1.7 * Math.min(1, q * 5), alpha: 1 - q * 2 });
    S.add('stomp-clods', { x: e.x, y: .3 + Math.sin(Math.min(1, q * 1.3) * Math.PI) * 1.2, z: e.z, h: .9 + q * .5, alpha: fade });
  }
}

// 발밑 박자 시계 (2026-11-29): 울림 범위 원이 늘 옅게 깔리고, 테두리가 시계처럼 차오름 → 다 차면 쿵.
// 쿵 1초 전부터 붉게. 그림은 ARC_N 단계로 미리 만들어 둠 (매 장면 새로 그리지 않게)
const ARC_N = 24;
function ringCanvas(k, warn) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = 118;
  g.fillStyle = warn ? 'rgba(230,70,50,.16)' : 'rgba(255,240,200,.09)'; g.beginPath(); g.arc(128, 128, R, 0, 7); g.fill();
  g.lineWidth = 5; g.strokeStyle = warn ? 'rgba(240,80,60,.55)' : 'rgba(255,240,205,.35)'; g.beginPath(); g.arc(128, 128, R, 0, 7); g.stroke();
  if (k > 0) { g.lineWidth = 11; g.lineCap = 'round'; g.strokeStyle = warn ? '#ff5a3c' : '#ffd25a';
    g.beginPath(); g.arc(128, 128, R - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k / ARC_N); g.stroke(); }
  return c;
}
for (let k = 0; k <= ARC_N; k++) for (const w of [0, 1]) { const id = `jang-arc-${w}-${k}`; defineSprite(id, () => ringCanvas(k, w)); Object.assign(SPRITES[id], { footY: .5, lazy: true }); }
// 남은 쿵 횟수 구슬 (머리 위 3개, 쓸 때마다 하나씩 꺼짐)
function beadCanvas(on) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#12152A'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill();
  g.fillStyle = on ? '#ffd25a' : '#4a4f66'; g.beginPath(); g.arc(32, 32, 19, 0, 7); g.fill();
  if (on) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(25, 25, 6, 0, 7); g.fill(); }
  return c;
}
for (const on of [0, 1]) { defineSprite('jang-bead-' + on, () => beadCanvas(on)); Object.assign(SPRITES['jang-bead-' + on], { lazy: true }); }
function drawBeads(r, S, t) {   // 발 바로 아래 땅에 눕혀 그림 (머리 위는 장승 그림의 투명한 윗부분에 가려 안 보였음)
  if (t.left == null || t.left <= 0) return;
  for (let i = 0; i < 3; i++) { const d = (i - 1) * .52;   // 화면 가로로 늘어놓고, 화면 아래쪽으로 0.7 (세로 화면: 화면 아래 = 월드 +x, 가로 = 월드 -z)
    S.add('jang-bead-' + (i < t.left ? 1 : 0), r.rotated ? { x: t.x + .7, y: .06, z: t.z - d, h: .48, flat: 1 } : { x: t.x + d, y: .06, z: t.z + .7, h: .48, flat: 1 }); }
}
function drawBeat(S, t, R) {
  if (t.per == null || t.rem == null) return;
  const p = Math.max(0, Math.min(1, 1 - t.rem / t.per)), warn = t.rem < Math.min(1, t.per * .45) ? 1 : 0;
  S.add(`jang-arc-${warn}-${Math.round(p * ARC_N)}`, { x: t.x, y: .04, z: t.z, h: R * 2 * 1.085, flat: 1, alpha: warn ? 1 : .85 });
}

export function drawJangseung(r, a) {
  const S = r.sprites; if (!JANG.on || !S) return;
  drawStompFx(S, a);
  if (!a.turrets?.length) return;
  let i = 0;
  for (const t of a.turrets) {
    if (t.life <= 0) continue;
    const firing = t.fire > 0, nod = firing ? .12 : 0, born = Math.min(1, (t.age ?? 1) / .25, t.summon ? t.life / .4 : 1);   // 소환 장승: 땅에서 솟았다가 끝에 땅으로 쑥 들어감
    if (!HAS) { S.add('jangseung', { x: t.x, y: JANG.h * born / 2, z: t.z, h: JANG.h * born, rot: nod }); continue; }
    const id = 'jang-' + (i++ % 2 ? 'f' : 'm') + (firing ? 'T' : '');
    if (t.summon && born < 1) S.add('jang-mound', { x: t.x, y: 0, z: t.z + .05, h: .7, alpha: Math.min(1, (1 - born) * 3) });
    // 땅 울림 (core.js jangStomp): 기 모을 때(t.wind) 위로 쭉 늘어나며 살짝 뜸 → 쿵(t.slam) 납작하게 눌렸다 튕겨 올라옴
    if (t.runTurret && born >= 1) drawBeat(S, t, 2.4);
    const warnT = t.rem != null && t.rem < Math.min(1, (t.per || 3) * .45) && !(t.wind > 0), shake = warnT ? Math.sin(r.clock * 60) * .05 : 0;   // 쿵 1초 전: 부르르 떪
    const up = t.wind > 0 ? 1 - t.wind / .6 : 0, sq = t.slam > 0 ? t.slam / .3 : 0;
    const hs = 1 + up * .2 - sq * .25, ws = 1 - up * .08 + sq * .22;
    if (t.runTurret && born >= 1) drawBeads(r, S, t);
    S.add(id, { x: t.x + shake, y: up * .35, z: t.z, h: JANG.h * 1.1 * born * hs * (t.giant ? 2.6 : 1), sx: ws / hs });   // giant: 천하대장군(진화, evolve.js)   // 정사각 그림이라 조금 크게
  }
}

// 장승이 던지는 돌 (render.js 가 장승 탄환일 때 부름). 그림이 없으면 false → 예전 공 모양
export function drawJangStone(r, p) {
  const S = r.sprites; if (!HAS || !S) return false;
  // 던진 돌: 장승 손 높이(1.3)에서 떠서 위로 솟았다가 목표 자리 땅 근처로 떨어지는 포물선 (맞는 판정은 그대로 땅 위 거리)
  const k = p.life0 ? Math.min(1, Math.max(0, 1 - p.life / p.life0)) : .5, y = 1.3 + Math.sin(k * Math.PI) * 1.3 - k * 1.0;
  return S.add('jang-stone', { x: p.x, y, z: p.z, h: .6, rot: r.clock * 7 }) !== false;
}
