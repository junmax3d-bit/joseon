// 보물 상자: 싸움 중에 바닥에 떨어지고, 검객이 직접 가서 주움 → 판이 끝나면 결과 화면에서 하나씩 열어 장비가 나옴
// - 나무 상자(0): 정예·특수 좀비가 가끔(ELITE_CHANCE), 방 3개를 깰 때마다
// - 청동 상자(1): 중간 보스
// - 황금 상자(2): 보스 (마지막 방)
// - 쓰러져도 그때까지 주운 상자는 가져감.
// - (2026-11-28 사용자 요청) 상자는 모두 직접 가서 주워야 함. 방을 깨면 상자 줍기 시간(run.js LOOT_WAIT)이 있고,
//   그동안 안 주우면 사라짐. 저절로 날아오는 건 판이 이겨서 끝날 때뿐
// 그림: GPT 요청 14_보물상자 → assets/chests/<wood|bronze|gold>.webp (닫힘), <...>-open.webp (열림). 오기 전엔 아래 코드 임시 그림
import { SPRITES, defineSprite } from './sprites.js';
import { CHEST_ART } from './chest-art.js';   // GPT 그림이 들어온 것 목록

export const CHESTS = [
  { id: 'wood', name: '나무 상자', color: '#b07a45', glow: '#ffd9a0', items: 2, odds: [[0, .72], [1, .26], [2, .02]] },
  { id: 'bronze', name: '청동 상자', color: '#4fb0a0', glow: '#9ffcff', items: 2, odds: [[1, .58], [2, .36], [3, .06]] },
  { id: 'gold', name: '황금 상자', color: '#f5b83a', glow: '#fff1a0', items: 3, odds: [[2, .75], [3, .22], [4, .03]] },   // 2026-11-29: 전설 8→3% (초반에 전설이 너무 빨리 나옴)
];
export const ELITE_CHANCE = .01;      // 특수 좀비가 나무 상자를 떨어뜨릴 확률
export const ROOM_EVERY = 3;          // 방 n개마다 나무 상자
const PICK_R = 1.3, VANISH_T = .4, AUTO_T = 1.4;   // 줍는 거리 · 사라지는 시간 · 방을 깬 뒤 저절로 날아오기까지(초)

// 바닥에 떨어뜨리기
export function dropChest(a, x, z, tier) {
  if (!a.run) return;
  const L = a.chestDrops || (a.chestDrops = []);
  const ang = Math.random() * 6.3;
  L.push({ tier, x, z, y: 1.6, vy: 7, vx: Math.sin(ang) * 1.2, vz: Math.cos(ang) * 1.2, age: 0, t: 0 });
  a.event('chestDrop', '', { owner: 0, x, z });
}
// 판 결과에 쓰는 주운 상자 목록
export const pickedChests = a => a.run?.chests || [];
function collect(a, c) { c.done = true; (a.run.chests || (a.run.chests = [])).push(c.tier); a.event('chestPick', CHESTS[c.tier].name + ' 획득!', { owner: 0, x: c.x, y: 2, z: c.z }); }

export function updateChests(a, dt) {
  const L = a.chestDrops; if (!L || !L.length || !a.run) return;
  const p = a.fighters[0];
  for (const c of L) {
    if (c.done) continue;
    c.age += dt;
    if (c.vanish != null) { c.vanish += dt; if (c.vanish >= VANISH_T) c.done = true; continue; }   // 안 주워서 사라지는 중
    if (c.fly) {   // 검객에게 날아감
      c.t = Math.min(1, c.t + dt * 2.6); const u = c.t;
      c.x += (p.x - c.x) * u; c.z += (p.z - c.z) * u; c.y = 1 + Math.sin(u * Math.PI) * 1.5;
      if (c.t >= 1) collect(a, c);
      continue;
    }
    // 떨어져서 통통 튐
    c.vy -= 22 * dt; c.y = Math.max(0, c.y + c.vy * dt); c.x += c.vx * dt; c.z += c.vz * dt;
    if (c.y <= 0 && c.vy < 0) { c.vy = Math.abs(c.vy) > 2 ? -c.vy * .35 : 0; c.vx *= .5; c.vz *= .5; }
    // 엽전 자석 카드(run-cards.js magnet)가 있으면 상자도 끌어당김 (2026-11-28 사용자 요청):
    //  1·2단계 = 끌어오는 거리 +70%씩(그 안에 들면 날아옴), 3단계 = 방을 깨면 남은 상자가 전부 날아옴. 바닥 자석 아이템(lootPull)도 같음
    const d = Math.hypot(p.x - c.x, p.z - c.z), reach = PICK_R * ((p.coinReach || 1) + (a.options?.runReach || 0));   // 복주머니 장비가 더함
    if (p.respawn <= 0 && c.age > .5 && d < PICK_R) collect(a, c);
    else if (p.respawn <= 0 && c.age > .5 && (d < reach || a.lootPull > 0 || (p.coinSweep && a.run.phase === 'loot'))) c.fly = true;
    else if (a.finished && a.run.won) c.fly = true;   // 이겨서 판이 끝남
    // 2026-12-06 사용자 「상자는 보상인데 안 먹으면 못 먹은 줄 앎」: 보상은 절대 안 사라짐 — 방을 깬 뒤 떨어진 상자는 잠깐 보여 주고 저절로 검객에게 날아옴
    else if (a.run.phase === 'loot' && (c.lootAge = (c.lootAge || 0) + dt) > AUTO_T) c.fly = true;   // 방을 깬 뒤 AUTO_T초
    else if (a.run.phase !== 'fight' && a.run.phase !== 'loot') c.fly = true;   // 다음 방으로 넘어가도 남은 상자는 받음 (전: 사라짐)
  }
  a.chestDrops = L.filter(c => !c.done);
}

// ── 그림 (납작·단색·외곽선). 닫힌 상자 + 바닥 빛
const INK = '#12152A';
function chestCanvas(t) {
  const C = CHESTS[t], k = document.createElement('canvas'); k.width = 256; k.height = 224; const g = k.getContext('2d');
  g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK;
  const band = t === 0 ? '#6b4a2a' : t === 1 ? '#c98a3a' : '#fff1a0';
  // 몸통
  g.fillStyle = C.color; g.beginPath(); g.roundRect(28, 100, 200, 110, 12); g.fill(); g.stroke();
  // 뚜껑 (둥근 지붕)
  g.beginPath(); g.moveTo(28, 104); g.lineTo(28, 70); g.bezierCurveTo(28, 22, 228, 22, 228, 70); g.lineTo(228, 104); g.closePath(); g.fill(); g.stroke();
  // 띠 3줄
  g.fillStyle = band; for (const x of [52, 182]) { g.beginPath(); g.rect(x, 34, 22, 176); g.fill(); g.stroke(); }
  g.beginPath(); g.rect(28, 96, 200, 18); g.fill(); g.stroke();
  // 자물쇠
  g.fillStyle = t === 2 ? '#e8463a' : '#f2d36a'; g.beginPath(); g.roundRect(108, 92, 40, 46, 8); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(128, 110, 6, 0, 7); g.fill(); g.fillRect(125, 112, 6, 14);
  return k;
}
for (let t = 0; t < 3; t++) { const id = CHESTS[t].id; if (CHEST_ART[id]) SPRITES['chest' + t] = { file: CHEST_ART[id], footY: .97, faces: -1, lazy: true }; else { defineSprite('chest' + t, () => chestCanvas(t)); Object.assign(SPRITES['chest' + t], { footY: .95, lazy: true }); } }
// 바닥 빛 (흰 동그라미 → tint로 등급 색)
defineSprite('chestGlow', () => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, '#ffffffcc'); gr.addColorStop(.6, '#ffffff55'); gr.addColorStop(1, '#ffffff00'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return k; });
Object.assign(SPRITES.chestGlow, { footY: .5, lazy: true });
// 결과 화면용 그림 주소 (진짜 그림이 오면 assets/chests 로)
const urlCache = {};
export function chestImg(t, open = false) { const id = CHESTS[t].id + (open ? '-open' : ''); if (CHEST_ART[id]) return CHEST_ART[id]; if (open) return ''; return urlCache[t] ??= chestCanvas(t).toDataURL(); }

export function drawChests(r, a) {
  const S = r.sprites, L = a.chestDrops; if (!S || !L) return;
  for (const c of L) {
    const C = CHESTS[c.tier], pulse = .5 + .5 * Math.sin(r.clock * 6 + c.x);
    const v = c.vanish != null ? Math.max(0, 1 - c.vanish / VANISH_T) : 1;   // 사라질 때 작아지며 옅어짐
    if (v < 1) { S.add('chest' + c.tier, { x: c.x, y: c.y + (1 - v) * .6, z: c.z, h: (1.05 + c.tier * .15) * v, sx: 256 / 224, alpha: v }); continue; }
    if (!c.fly) S.add('chestGlow', { x: c.x, y: .2, z: c.z, h: 1.6, flat: true, glow: true, alpha: .35 + pulse * .3, tint: hex(C.glow) });
    S.add('chest' + c.tier, { x: c.x, y: c.y, z: c.z, h: c.fly ? .8 : 1.05 + (c.tier * .15), sx: 256 / 224, rot: c.y > .05 ? Math.sin(c.age * 18) * .12 : 0 });
  }
}
const hex = s => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
