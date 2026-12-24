// 싸움터 둘레 2D 그림 (리벳 아레나의 3D 울타리·공장 소품·회색 땅 대신)
import { ROAD, roadShift } from './road.js';
// - 뒤 담장: 맵 위쪽 끝(z = -8)에 길게 세운 담장 그림. 가로로 이어 붙여도 이음새가 없는 띠 그림을 여러 장 나란히
// - 앞 울타리: 맵 아래쪽 끝(z = +8)에 낮은 울타리 띠 (검객을 가리지 않게 낮게)
// - 옆 기둥: 맵 왼쪽·오른쪽 끝(x = ±10)에 기둥(소품)을 줄지어 세움
// - 바깥 소품: 담장 밖에 큰 소품 2가지(집·나무 등)를 몇 개 세움
// - 바깥 땅: floor-tex.js drawOuter (지역 바닥 그림을 어둡게 넓게 깖)
// 그림: assets/stage/<지역번호 1~5>/wall.webp · fence.webp · post.webp · prop1.webp · prop2.webp (GPT_요청/12_맵_둘레)
// 그림이 아직 없으면 아래 코드로 그린 단순한 임시 그림을 씀 (납작·단색·외곽선)
import { SPRITES, defineSprite } from './sprites.js';
import { STAGE_ART } from './stage-art.js';   // 들어온 그림 목록·담 높이 비율 (tools/import_stage_art.py가 만듦)

// <DECO28> tools/import_outer_deco.py 가 채움 — 손으로 고치지 않기
export const DECO28 = {"1-1": "./assets/x/02ccfae20b3d.webp", "1-2": "./assets/x/931598b3db55.webp", "1-3": "./assets/x/af9013d4200f.webp", "1-4": "./assets/x/0934c3e6b346.webp", "1-5": "./assets/x/4e9f6fb7c23f.webp", "1-6": "./assets/x/364575c3799c.webp", "2-1": "./assets/x/2d1c677f91cb.webp", "2-2": "./assets/x/63efdca6a658.webp", "2-3": "./assets/x/7992f4dc7e07.webp", "2-4": "./assets/x/d6837b98879a.webp", "2-5": "./assets/x/50511210b31f.webp", "2-6": "./assets/x/074fa2880f45.webp", "3-1": "./assets/x/567250f3f918.webp", "3-2": "./assets/x/56e96b24b538.webp", "3-3": "./assets/x/15f63e381c0f.webp", "3-4": "./assets/x/6ad53ec4d3e9.webp", "3-5": "./assets/x/21c830eaa425.webp", "3-6": "./assets/x/22935ff7e6c0.webp", "4-1": "./assets/x/37732fb7d5d2.webp", "4-2": "./assets/x/ce41d477069d.webp", "4-3": "./assets/x/65673b6d30e2.webp", "4-4": "./assets/x/85c2c6074ab4.webp", "4-5": "./assets/x/265d68b62c39.webp", "4-6": "./assets/x/2ee2b68278da.webp", "5-1": "./assets/x/da57ba952cde.webp", "5-2": "./assets/x/f7b6327a63d5.webp", "5-3": "./assets/x/67e3dad4488d.webp", "5-4": "./assets/x/baee3ce0f5cf.webp", "5-5": "./assets/x/4fa5b902f2ef.webp", "5-6": "./assets/x/5661ee6346c6.webp", "_size": {"1-1": [0.848, 0.941], "1-2": [0.941, 0.75], "1-3": [0.941, 0.793], "1-4": [0.941, 0.559], "1-5": [0.941, 0.809], "1-6": [0.941, 0.59], "2-1": [0.762, 0.941], "2-2": [0.941, 0.441], "2-3": [0.914, 0.941], "2-4": [0.535, 0.941], "2-5": [0.941, 0.746], "2-6": [0.941, 0.742], "3-1": [0.941, 0.742], "3-2": [0.816, 0.941], "3-3": [0.848, 0.941], "3-4": [0.656, 0.941], "3-5": [0.895, 0.941], "3-6": [0.891, 0.941], "4-1": [0.883, 0.941], "4-2": [0.941, 0.695], "4-3": [0.941, 0.555], "4-4": [0.84, 0.941], "4-5": [0.941, 0.699], "4-6": [0.941, 0.875], "5-1": [0.941, 0.59], "5-2": [0.656, 0.941], "5-3": [0.941, 0.773], "5-4": [0.941, 0.824], "5-5": [0.902, 0.941], "5-6": [0.836, 0.941]}};
// </DECO28>
// 지역마다 임시 그림 색: [담 아래 돌, 벽, 기와, 나무]
const PAL = [
  ['#8a7a66', '#efe3c8', '#3a3f52', '#9a6a3a'],   // 1 장터 마당
  ['#5f6b58', '#dfe6cf', '#2f4038', '#6f8a4a'],   // 2 대숲길
  ['#6d6a7c', '#e9dcd6', '#3a3050', '#a0384a'],   // 3 도깨비 궁궐
  ['#5a5a4c', '#cfd6c8', '#2c3a3c', '#6a6a50'],   // 4 안개 늪
  ['#6a6068', '#d9d0d0', '#352c3c', '#7a5a4a'],   // 5 무너진 산성
];
const INK = '#12152A';

// 크기·자리 (월드 단위). 고치면 바로 반영
export const FRAME = {
  wallH: 2.6, wallAspect: 3, wallZ: -8.75,           // 뒤 담장 높이, 그림 가로:세로, 자리
  fenceH: .85, fenceAspect: 4, fenceZ: 8.7,          // 앞 울타리
  postH: 1.7, postX: 10.75, postGap: 2.2,             // 옆 기둥: 높이, 자리, 간격
  postInRot: 8.75,                                    // 세로 화면일 때 옆 기둥 자리(가운데에서 거리) — 마당 맨 끝
  propH: [3.6, 3.2],                                 // 바깥 소품 높이 (prop1, prop2)
  // 바깥 소품 자리 [x, z, 어느 소품(0/1), 뒤집기]. x는 맵 가로 배율, z는 세로 배율을 곱함
  props: [[-14.5, -10.5, 0, 1], [-5, -11.5, 1, 1], [6, -11.2, 0, -1], [15, -10, 1, -1],
          [-14, -2, 1, 1], [14.2, 1, 1, -1], [-14.6, 6, 0, 1], [14.6, 7, 0, -1]],
  // 세로 화면 아래쪽 울타리 밖 소품 [화면 가로 비율(-1~1), 울타리에서 아래로 거리, 어느 소품, 뒤집기] — 카메라가 아래 끝까지 따라가면 보임 (2026-11-29)
  // 세로 화면 위·아래 공터 꾸밈 (2026-11-29 사용자 요청: 담장 위·울타리 아래가 빈 공터 같음)
  // [화면 가로 비율(-1~1), 담장(위)·울타리(아래)에서 바깥으로 거리, 그림, 키, 뒤집기]
  // 그림: p1·p2 = 지역 바깥 소품 2가지, jm·jf = 수호 장승(남·여), dirt = 작은 흙무덤
  // d1~d6 = 28번 GPT 소품 (지역마다 6가지, 키 0 = 지역 키표 DECO_H 를 씀)
  topDeco: [
    [-.28, 2.7, 'jm', 2.8, 1], [.28, 2.7, 'jf', 2.8, -1],
    [-.82, 1.9, 'd2', 0, 1], [.8, 2.0, 'd4', 0, -1],
    [-.55, 4.2, 'd1', 0, 1], [.1, 4.5, 'dirt', 1.0, 1], [.6, 4.8, 'd3', 0, -1],
    [-.9, 6.6, 'p1', 3.4, -1], [-.15, 7.0, 'd6', 0, 1], [.5, 7.6, 'd5', 0, 1],
    [.9, 9.0, 'p2', 2.8, -1], [-.5, 9.4, 'd3', 0, -1], [.15, 10.2, 'd1', 0, 1],
  ],
  bottomDeco: [
    [-.75, 2.4, 'd6', 0, 1], [.05, 2.1, 'dirt', 1.0, 1], [.75, 3.0, 'd2', 0, -1],
    [-.3, 4.6, 'd4', 0, -1], [-.85, 6.0, 'd5', 0, 1], [.45, 6.4, 'd1', 0, -1],
    [.95, 8.4, 'p2', 2.6, 1], [-.2, 9.0, 'd3', 0, -1], [-.9, 9.8, 'p1', 3.4, 1],
  ],
};

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
const box = (g, x, y, w, h, fill, lw = 6) => { g.fillStyle = fill; g.fillRect(x, y, w, h); g.lineWidth = lw; g.strokeStyle = INK; g.strokeRect(x, y, w, h); };

// 임시 담장: 돌 받침 + 흰 벽 + 나무 기둥 + 기와 지붕 (가로로 이어 붙여도 이음새 없음)
function tempWall(p) {
  return canvas(1024, 512, (g, W, H) => {
    const roofY = 150, wallY = 205, stoneY = 380;
    box(g, -10, stoneY, W + 20, H - stoneY - 4, p[0]);
    g.strokeStyle = INK; g.lineWidth = 4;
    for (let r = 0; r < 3; r++) for (let i = -1; i < 9; i++) { const x = i * 128 + (r % 2) * 64, y = stoneY + r * 42; g.strokeRect(x, y, 128, 42); }
    box(g, -10, wallY, W + 20, stoneY - wallY, p[1]);
    for (let i = 0; i < 4; i++) box(g, i * 256 + 118, wallY, 20, stoneY - wallY, p[3], 5);
    g.fillStyle = p[2]; g.beginPath(); g.moveTo(-10, wallY + 6); g.lineTo(-10, roofY); g.lineTo(W + 10, roofY); g.lineTo(W + 10, wallY + 6); g.closePath(); g.fill();
    g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 4; for (let i = 0; i < 32; i++) { const x = i * 32 + 16; g.beginPath(); g.moveTo(x, roofY + 4); g.lineTo(x, wallY + 2); g.stroke(); }
    box(g, -10, roofY - 26, W + 20, 30, p[2]);
  });
}
// 임시 앞 울타리: 낮은 나무 울짱
function tempFence(p) {
  return canvas(1024, 256, (g, W, H) => {
    box(g, -10, 110, W + 20, 26, p[3], 5); box(g, -10, 190, W + 20, 26, p[3], 5);
    for (let i = 0; i < 8; i++) { const x = i * 128 + 52; g.fillStyle = p[3]; g.beginPath(); g.moveTo(x, 70); g.lineTo(x + 12, 50); g.lineTo(x + 24, 70); g.lineTo(x + 24, 250); g.lineTo(x, 250); g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  });
}
// 임시 옆 기둥: 기와 모자 쓴 돌기둥
function tempPost(p) {
  return canvas(256, 512, (g, W, H) => {
    box(g, 78, 150, 100, 350, p[0]);
    box(g, 70, 470, 116, 36, p[0]);
    g.fillStyle = p[2]; g.beginPath(); g.moveTo(40, 160); g.lineTo(128, 96); g.lineTo(216, 160); g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  });
}

// 28번 소품이 화면에 보이는 키 (지역 → 소품 1~6)
// 장터: 우물·장독대·짚가리·손수레·좌판·들꽃 / 대숲: 대나무·통나무·정자·동자석·고사리·샘물
// 궁궐: 연못·해시계·드므·괴석·매화나무·누각 / 늪: 갈대·그루터기·바위·서낭당·징검다리·풀숲 / 산성: 성돌·봉수대·방패·항아리·나무통·소나무
const DECO_H = { 1: [2.6, 1.5, 2.2, 1.6, 1.9, 1.3], 2: [3.6, 1.2, 3.4, 1.5, 1.3, 1.5], 3: [1.3, 1.6, 1.5, 2.0, 3.6, 3.9], 4: [2.3, 1.3, 1.2, 2.8, 1.0, 1.6], 5: [1.4, 3.5, 1.6, 1.4, 1.5, 3.6] };
for (let n = 1; n <= 5; n++) for (let k = 1; k <= 6; k++) {
  const f = DECO28[`${n}-${k}`]; if (f) SPRITES[`st-${n}-d${k}`] = { file: f, footY: .99, faces: -1, lazy: true };
}

// 그림 이름 등록: 진짜 그림(st-<n>-wall) + 임시 그림(st-<n>-wall-temp)
for (let n = 1; n <= 5; n++) {
  const p = PAL[n - 1];
  const foot = { wall: 1, fence: 1, post: .99, prop1: .99, prop2: .99 };
  // lazy: 다섯 지역 그림을 처음에 다 받으면 휴대폰 그림 메모리가 모자라 캐릭터까지 안 그려졌음 → 지금 지역 것만 쓸 때 받음
  for (const part of STAGE_ART[n]?.has || []) SPRITES[`st-${n}-${part}`] = { file: `../stage/${n}/${part}.webp`, footY: foot[part], faces: -1, lazy: true };
  defineSprite(`st-${n}-wall-temp`, () => tempWall(p)); Object.assign(SPRITES[`st-${n}-wall-temp`], { footY: .99, lazy: true });
  defineSprite(`st-${n}-fence-temp`, () => tempFence(p)); Object.assign(SPRITES[`st-${n}-fence-temp`], { footY: .98, lazy: true });
  defineSprite(`st-${n}-post-temp`, () => tempPost(p)); Object.assign(SPRITES[`st-${n}-post-temp`], { footY: .99, lazy: true });
}

// 진짜 그림이 왔으면 그것, 아니면 임시 그림 (prop은 임시 그림 없음 → null)
function pick(S, n, part) { const id = `st-${n}-${part}`; if (S.ready(id)) return id; if (SPRITES[id] && !S.tex[id]?.failed) return null;   // 진짜 그림 받는 중이면 임시 그림 안 만듦
  const t = id + '-temp'; return SPRITES[t] && S.ready(t) ? t : null; }

// 돌파길 성문 (road.js): 구간 끝(화면 위) 길을 막는 나무 성문. 닫힘 → 구간을 깨면 부서짐. GPT 그림(34번)이 오기 전 임시 그림
function tempGate(broken) {
  return canvas(1024, 512, (g, W, H) => {
    const wood = '#6b4a2e', dark = '#3e2a1a', roof = '#3a3f4a', iron = '#1d1f26';
    box(g, 40, 120, 90, 392, dark, 6); box(g, W - 130, 120, 90, 392, dark, 6);            // 양옆 기둥
    g.fillStyle = roof; g.beginPath(); g.moveTo(0, 150); g.lineTo(90, 40); g.lineTo(W - 90, 40); g.lineTo(W, 150); g.closePath(); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 4; for (let i = 0; i < 26; i++) { const x = 70 + i * 34; g.beginPath(); g.moveTo(x, 52); g.lineTo(x - 6, 146); g.stroke(); }
    const door = (x0, x1, hole) => { for (let x = x0; x < x1; x += 44) { const top = hole ? 170 + ((x * 37) % 90) : 160, bot = hole ? 512 - 150 - ((x * 53) % 120) : 512;
        if (hole && Math.abs(x + 22 - W / 2) < 150) continue;                             // 가운데가 뚫림
        box(g, x, top, 44, (hole ? 512 : bot) - top, wood, 4); }
      if (!hole) { box(g, x0, 220, x1 - x0, 26, iron, 4); box(g, x0, 420, x1 - x0, 26, iron, 4); } };
    if (!broken) { door(130, W / 2, false); door(W / 2, W - 130, false); box(g, 180, 300, W - 360, 34, '#8a6038', 5);
      g.fillStyle = '#c8a04a'; for (const x of [W / 2 - 40, W / 2 + 40]) { g.beginPath(); g.arc(x, 360, 18, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); } }
    else { door(130, W - 130, true);
      g.save(); g.translate(260, 330); g.rotate(-.5); box(g, -90, -16, 180, 32, '#8a6038', 5); g.restore();
      g.save(); g.translate(W - 260, 360); g.rotate(.6); box(g, -90, -16, 180, 32, '#8a6038', 5); g.restore(); }
  });
}
defineSprite('road-gate-closed-temp', () => tempGate(false)); Object.assign(SPRITES['road-gate-closed-temp'], { footY: .99 });
defineSprite('road-gate-broken-temp', () => tempGate(true)); Object.assign(SPRITES['road-gate-broken-temp'], { footY: .99 });
// 진짜 그림(GPT 34번)이 assets/stage/road/ 에 들어오면 그걸 씀
if (ROAD.art) SPRITES['road-gate-closed'] = { file: '../floors/' + ROAD.atlas.file, crop: [2048, 1376, 1024, 512], footY: .8, faces: -1, lazy: true };
if (ROAD.art) SPRITES['road-gate-broken'] = { file: '../floors/' + ROAD.atlas.file, crop: [2048, 1888, 1024, 512], footY: .8, faces: -1, lazy: true };
// 지나온 성문을 다시 막은 바리케이드 (2026-12-04 사용자 요청: 지나간 부서진 문은 다시 막혀 못 지나가는 느낌으로)
// 성문 그림(1024×512, 땅 줄 80%)과 같은 크기 · 가운데 뚫린 곳(가로 약 390~630)을 말뚝·엇댄 널빤지·모래 자루로 막음
function barricade() {
  return canvas(1024, 512, (g) => {
    const base = 410, wood = '#9a6a3e', dark = '#6e4626', rope = '#d9b878';
    g.lineJoin = 'round';
    const poly = (pts, fill, lw = 7) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) g.lineTo(q[0], q[1]); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
    // 뾰족한 말뚝 줄
    const tops = [205, 182, 214, 176, 198, 186, 210];
    for (let i = 0; i < tops.length; i++) { const x = 392 + i * 34, t = tops[i]; poly([[x, base], [x, t + 26], [x + 15, t], [x + 30, t + 26], [x + 30, base]], i % 2 ? wood : dark, 6); }
    // 엇댄 큰 널빤지 두 장 (X)
    const plank = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2;
      poly([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], '#b07a46', 7);
      g.fillStyle = '#2a2a30'; for (const k of [.12, .88]) { g.beginPath(); g.arc(x0 + dx * k, y0 + dy * k, 6, 0, 7); g.fill(); } };
    plank(362, 215, 660, 395, 40); plank(660, 215, 362, 395, 40);
    plank(350, 292, 674, 300, 34);
    // 새끼줄로 묶은 매듭
    g.fillStyle = rope; g.beginPath(); g.ellipse(512, 300, 20, 26, 0, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    // 아래 모래 자루·돌 무더기
    const bag = (x, y, w, h, c) => { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); };
    for (const [x, y, w, c] of [[400, 398, 46, '#c9b48a'], [478, 402, 50, '#bfa97e'], [560, 400, 50, '#c9b48a'], [636, 398, 44, '#bfa97e'], [440, 366, 44, '#d4c096'], [520, 368, 48, '#c9b48a'], [600, 366, 42, '#d4c096']]) bag(x, y, w, 22, c);
  });
}
defineSprite('road-barricade', barricade); Object.assign(SPRITES['road-barricade'], { footY: .8 });
// 성문이 열리면 주인공 앞에 노란 화살표(▲)를 띄워 위로 가라고 알려 줌
defineSprite('road-arrow', () => canvas(256, 256, (g) => { g.lineJoin = 'round'; for (const [y, c] of [[150, '#ffd54a'], [70, '#ffe98a']]) { g.beginPath(); g.moveTo(40, y + 60); g.lineTo(128, y - 20); g.lineTo(216, y + 60); g.lineTo(176, y + 60); g.lineTo(128, y + 20); g.lineTo(80, y + 60); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); } }));
Object.assign(SPRITES['road-arrow'], { footY: .95 });
const gateId = (S, broken) => { const id = broken ? 'road-gate-broken' : 'road-gate-closed'; return SPRITES[id] && S.ready(id) ? id : S.ready(id + '-temp') ? id + '-temp' : null; };

// bg: 1 = 캐릭터(부위 그림)보다 먼저 그림. 예전엔 담장이 나중에 그려져 위쪽 벽에 붙은 검객 머리를 덮었음 (2026-11-29)
export function drawArenaFrame(r, arena, theme) {
  const S = r.sprites; if (!S || arena.training) return;
  const n = (theme?.id ?? 0) + 1, F = FRAME, L = arena.layout || {}, xs = L.xScale || 1, zs = L.zScale || 1;
  const gap = (L.edgeGaps || [])[0], inGap = x => gap && Math.abs(x) < gap.half;
  const y = .17;
  // 세로 화면(휴대폰 세로)에서는 카메라가 90도 돌아감: 화면 위 = 월드 -x, 화면 오른쪽 = 월드 -z
  // → 담장은 x 끝(화면 위), 울타리는 +x 끝(화면 아래), 기둥은 z 양 끝(화면 좌우)을 따라 세움
  const rot = !!r.rotated;
  // 화면 기준 자리(u: 화면 가로, v: 화면 세로, 아래가 +) → 월드 자리
  const at = (u, v) => rot ? { x: v, z: -u } : { x: u, z: v };
  const halfU = rot ? 8 * zs : 10 * xs, halfV = rot ? 10 * xs : 8 * zs;   // 화면 가로·세로 방향 마당 반 크기
  const reach = (rot ? 16 : 24);                                          // 띠를 이어 붙일 화면 가로 길이(반)
  // 뒤 담장: 가운데부터 좌우로 이어 붙임
  // 진짜 그림(1024×512, 담은 아래쪽 fill 비율만큼)이면 그 비율로 키를 맞춤
  const A = STAGE_ART[n] || {};
  const band = (part, H, aspect) => { const id = pick(S, n, part); if (!id) return null; const real = !id.endsWith('-temp');
    return { id, h: real ? H / (A[part] || .5) : H, sx: real ? (A[part + 'Asp'] || 2) : aspect }; };
  const road = rot && arena.layout?.road, run = arena.run || {}, off = road ? (run.roadOff || 0) : 0, camV = r.cx ?? 0;
  const roadArt = road && ROAD.floors.includes(n);   // GPT 길바닥이 있으면 길가 집·지붕이 둘레 → 테마 담장·기둥 안 그림 (성문 그림에 양옆 돌담 있음)
  const wall = band('wall', F.wallH, F.wallAspect), wallV = road ? -(ROAD.gate * xs + ROAD.wallGap) : -(halfV + (-F.wallZ - 8) * (rot ? xs : zs));
  // 돌파길: 성문이 담장 가운데 칸을 대신함. 지금 구간 위 성문(싸우는 동안 닫힘) + 지나온 성문(부서짐, 아래)
  const gateW = wall ? wall.h * wall.sx : 8;
  if (road) { const open = run.phase && run.phase !== 'fight' && run.phase !== 'gap' && run.phase !== 'rest' && run.phase !== 'startShop';
    const put = (v, broken) => { const id = gateId(S, broken); if (!id) return; const w = id.endsWith('-temp') ? gateW : ROAD.gateW * zs; S.add(id, { ...at(0, v), y, h: w / 2, sx: 2, bg: 1 }); };
    put(wallV, open); if (!off && arena.run) put(ROAD.start * xs + ROAD.firstBack + ROAD.firstGateGap, false);   /* 첫 구간 뒤 끝: 닫힌 성문(양옆 돌담)으로 막음 */
    if (off) { const v = wallV + roadShift(arena); put(v, true);
      /* 지나온 성문: 부서진 자리를 바리케이드로 다시 막음. 막 지나간 때(run.barAt)는 위에서 쿵 떨어지듯 */
      if (S.ready('road-barricade')) { const gw = ROAD.gateW * zs, k = Math.min(1, Math.max(0, (performance.now() - (run.barAt || 0)) / 380)), drop = (1 - k * k) * 3.2;
        S.add('road-barricade', { ...at(0, v + .05), y: y + drop, h: gw / 2, sx: 2, bg: 1, alpha: Math.min(1, k * 3) }); } }
    const p = arena.fighters?.[0];
    if (run.phase === 'march' && p && S.ready('road-arrow')) { const t = (performance.now() / 1000) % 1; for (let k = 0; k < 3; k++) { const v = p.x - 2.6 - (k + t) * 2.4; if (v > wallV + 1) S.add('road-arrow', { x: v, z: 0, y: .2, h: 1.2, sx: 1, bg: 1 }); } }
    if (off && wall && !roadArt) { const v = wallV + roadShift(arena), w = gateW, k = Math.ceil(reach / w); for (let i = -k; i <= k; i++) if (i) S.add(wall.id, { ...at(i * w, v), y, h: wall.h, sx: wall.sx, bg: 1 }); } }
  if (wall && !roadArt) { const w = wall.h * wall.sx, k = Math.ceil(reach / w); for (let i = -k; i <= k; i++) { if (road && !i) continue; S.add(wall.id, { ...at(i * w, wallV), y, h: wall.h, sx: wall.sx, bg: 1 }); } }
  // 앞 울타리
  const fence = band('fence', F.fenceH, F.fenceAspect), fenceV = halfV + (F.fenceZ - 8) * (rot ? xs : zs);
  if (fence && !road) { const w = fence.h * fence.sx, k = Math.ceil(reach / w); for (let i = -k; i <= k; i++) { const u = i * w; if (!rot && inGap(u)) continue; S.add(fence.id, { ...at(u, fenceV), y, h: fence.h, sx: fence.sx, bg: 1 }); } }
  // 옆 기둥 (화면 좌우 끝)
  const post = pick(S, n, 'post'), postU = rot ? F.postInRot * zs : halfU + (F.postX - 10) * xs;   // 세로 화면은 좌우 끝이 화면 밖이라 안쪽으로 당김
  if (post && road && !roadArt) { const g = F.postGap, v0 = Math.ceil((camV - 28 + off) / g) * g - off; for (const sx of [-1, 1]) for (let v = v0; v <= camV + 28; v += g) S.add(post, { ...at(sx * postU, v), y, h: F.postH, sx: .5, facing: sx, bg: 1 }); }
  else if (post) for (const sx of [-1, 1]) for (let v = -halfV; v <= halfV + .01; v += F.postGap) S.add(post, { ...at(sx * postU, v), y, h: F.postH, sx: .5, facing: sx, bg: 1 });
  // 바깥 소품: 화면 기준 비율 자리 (가로 화면 10×8 기준 숫자를 지금 화면 크기에 맞춤)
  for (const [px, pz, k, flip] of F.props) {
    const id = `st-${n}-prop${k + 1}`; if (!S.ready(id)) continue;
    const u = px / 10 * halfU, v = pz / 8 * halfV;
    if (rot) continue;   // 세로 화면은 아래 topDeco·bottomDeco 로 꾸밈   // 세로 화면 아래쪽은 조작 버튼에 가려지니 안 세움
    S.add(id, { ...at(u, v), y: 0, h: F.propH[k], facing: flip, bg: 1 });
  }
  if (rot && !road) {
    const ID = { p1: `st-${n}-prop1`, p2: `st-${n}-prop2`, jm: 'jang-m', jf: 'jang-f', dirt: 'moundDirt' };
    for (let k = 1; k <= 6; k++) ID[`d${k}`] = `st-${n}-d${k}`;
    const put = (list, from, dir) => { for (const [fu, dv, k, h0, flip] of list) { const id = ID[k]; if (!S.ready(id)) continue;
      let h = h0; if (!h) { const i = +k[1], fh = DECO28._size?.[`${n}-${i}`]?.[1] || .9; h = (DECO_H[n]?.[i - 1] || 1.6) / fh; }   // 그림 안 여백만큼 키를 키움
      S.add(id, { ...at(fu * halfU, from + dir * dv), y: 0, h, facing: flip, bg: 1 }); } };
    put(F.topDeco, wallV, -1); put(F.bottomDeco, fenceV, 1);
  }
}
