// 돌파길 (2026-12-03 사용자 요청): 한 마당에 갇혀 싸우지 않고, 위로 길을 뚫고 나아가는 느낌
// - 세로 화면 도전(run)에서 마당을 세로(x축, 화면 위 = -x)로 화면 2장쯤 길게 늘림 (xScale 1.45 → ROAD.x)
// - 주인공은 구간 아래쪽에서 출발, 좀비는 주로 화면 위(앞)에서 걸어 내려옴
// - 구간을 깨면 위 성문이 부서지고, 성문을 지나면 다음 구간 아래쪽으로 이어짐 (화면은 끊기지 않게 함께 밀어 줌)
export const ROAD = {
  on: true,
  x: 2.6,          // 세로 길이 배율 (예전 마당 1.45). 클수록 구간이 김
  start: 7.6,      // 구간 시작 자리 (기본 단위, ×xScale) — 아래쪽 울타리(+10) 조금 위
  gate: 9.3,       // 위 성문 자리 (기본 단위, -gate×xScale). 주인공이 이 줄을 넘으면 다음 구간
  gateHalf: 2.4,   // 성문 열린 너비(반, 월드 z)
  ahead: 16,       // 좀비가 나오는 곳: 주인공보다 이만큼 위(화면 위 끝 — 기어 나오는 게 살짝 보이게, 예전 21은 화면 밖)
  side: .22,
  pass: 1.2,       // 성문 줄을 이만큼 더 지나가면 다음 구간으로
  wallGap: 1.6,    // 성문(담장) 그림을 성문 줄보다 이만큼 위에 세움       // 그중 옆(좌우 끝, 주인공보다 앞쪽)에서 나오는 비율
};
export const isRoad = a => !!(ROAD.on && a?.layout?.road);
// 구간 이동 길이: 위 성문 → 다음 구간 아래쪽 같은 자리로. 바닥·카메라·소품을 같은 길이만큼 밀어 이음새를 숨김
export const roadShift = a => (ROAD.gate + ROAD.start) * (a.layout?.xScale || 1) + ROAD.pass;
// 주인공·정예가 올라갈 수 있는 위 끝: 성문 줄. 구간을 깨고 성문이 열리면(phase 'march') 주인공만 성문 너비 안에서 통과
export function roadTop(a, f, xs) {
  if (!isRoad(a)) return -9.5 * xs;
  const g = ROAD.gate * xs;
  if (f.id === 0 && a.run?.phase === 'march' && Math.abs(f.z) < ROAD.gateHalf) return -g - 2.5;
  return -g;
}
// 아래 끝: 구간 출발 자리 바로 아래 (= 지나온 부서진 성문 줄). 한번 통과한 성문 아래로는 다시 못 내려감 (2026-12-03 사용자 요청)
ROAD.back = .45;
// 2026-12-05 사용자 「처음 시작할 때 뒤가 바로 막혀 답답 → 뒤를 한참 내려서 성벽(닫힌 성문)으로 막기」: 첫 구간(아직 성문을 안 지난 때)만 뒤로 firstBack칸 더 갈 수 있음. 그 끝에 닫힌 성문 (arena-frame.js)
ROAD.firstBack = 6.5;
ROAD.firstGateGap = 6.3;   // 성문 그림 발(바닥)을 뒤 끝보다 이만큼 아래에 — 성문 지붕 끝에 주인공 발이 닿을 즈음 멈춤
export const firstSection = a => !!a?.run && !a.run.roadOff;
export function roadBottom(a, xs) { return isRoad(a) ? ROAD.start * xs + (firstSection(a) ? ROAD.firstBack : ROAD.back) : 9.5 * xs; }
// 카메라: 주인공보다 이만큼 위를 비춤(앞을 더 보게) · 위 끝을 성문 너머로 이만큼 더 보여 줌
ROAD.camLead = 3;
ROAD.camTop = 7;

// 성문을 지나면: 세상을 L만큼 아래로 밀어 다음 구간 아래쪽에 서게 함. 바닥 무늬·카메라·기둥도 같이 밀어서 끊김이 안 보임
export function shiftRoad(a) {
  const L = roadShift(a), r = a.run;
  const mv = o => { if (o && Number.isFinite(o.x)) o.x += L; };
  for (const f of a.fighters || []) mv(f);
  for (const list of [a.pickups, a.loot, a.chestDrops, a.pets, a.effects, a.decals, a.gruntParts, a.debris, a.robotDebris, a.particles, a.clones, a.projectiles, a.netShots, a.roadEvents, a.revItems, a.revAllies, a.warns, a.pots, a.fires, a.wisps, a.mire]) for (const o of list || []) mv(o);
  if (a.horde) a.horde.grunts = a.horde.grunts.filter(g => !g.dead && g.landed).map(g => (mv(g), g));
  r.roadOff = (r.roadOff || 0) - L;
  a.camJump = (a.camJump || 0) + L;
  // 지나온 성문을 바리케이드로 다시 막음 (그림은 arena-frame.js road-barricade): 쿵! 먼지·흔들림
  r.barAt = typeof performance !== 'undefined' ? performance.now() + 250 : 0;
  r.barBoom = .25;
  r.dark = null;   // 아래 어둠은 다음 구간에서 사라짐
  // 2026-12-05 사용자 「방을 깨고 바로 들어가면 포졸이 못 따라와 밖(아래)에 갇혔다가 들어옴」: 성문을 지나면 동료는 주인공 바로 뒤(안쪽)에 함께 세움
  { const p = a.fighters?.[0], zs = a.layout?.zScale || 1, lim = 6 * zs; if (p) (a.revAllies || []).forEach((al, i) => { if (al.gone) return; const row = Math.floor(i / 2), sd = i % 2 ? 1 : -1;
    al.x = p.x - .3 - row * .9; al.z = Math.max(-lim, Math.min(lim, p.z + sd * (1.3 + row * .4)));   /* 2026-12-06 「항상 포졸이 갇혀있다가 나옴」: 뒤(+1.3)에 세우면 지나온 성문 그림에 가려 밖에 갇힌 듯 보임 → 주인공 옆·조금 앞에 */ al.foe = null; al.catchUp = 4; }); }
}
// 성문을 지나갔는지 (구간을 깨고 카드까지 고른 뒤 'march' 단계에서)
export const pastGate = a => { const p = a.fighters[0], xs = a.layout?.xScale || 1; return p && p.x < -(ROAD.gate * xs + ROAD.pass); };

// 좀비 나올 자리 (돌파길): 주인공보다 ROAD.ahead 만큼 위(화면 밖 앞쪽)에서, 길 너비 아무 데나.
// 가끔(ROAD.side) 좌우 끝 앞쪽에서. 떼(pk)는 늘 앞에서 한 무더기로. 위 끝은 성문 줄 아래까지만
export function roadSpot(a, pk, t) {
  const p = a.fighters[0], xs = a.layout?.xScale || 1, zs = a.layout?.zScale || 1, R = () => a.random(), top = -ROAD.gate * xs + .6;
  // 2026-12-04 사용자 요청: 주인공이 어느 정도(ROAD.climb) 올라오면 아래(지나온 길)에서도 좀비가 올라옴 — 혼자 나올 땐 ROAD.behind 비율, 떼는 ROAD.behindPack 비율
  const bot = ROAD.start * xs + ROAD.back - .4, climbed = ROAD.start * xs - p.x;
  // 2026-12-04 사용자: 문 앞(출발 자리) 바로 밖에서 튀어나오면 어색 → 꽤 올라간 뒤(ROAD.climb)에만, 그리고 지나온 문에서 ROAD.gateClear 이상 떨어진 길 위에서만
  // 2026-12-06 「문 앞에서 생김」: 화면 안(8.5칸 아래)에서 땅을 뚫고 나오면 문 앞에서 생기는 것처럼 보임 → 화면 아래 밖(behindGap)에서 생겨 걸어 올라옴. 화면 밖이라 문과 가까워도 됨
  if (climbed > ROAD.climb && bot - 1 - p.x > ROAD.behindGap) {
    if (pk && pk.back === undefined) { pk.back = R() < ROAD.behindPack; if (pk.back) a.event?.('hordeBehind', '뒤에서도 온다!', { owner: 0, x: p.x, y: 3, z: p.z }); }
    if (pk ? pk.back : R() < ROAD.behind) return [Math.min(bot - 1, p.x + ROAD.behindGap + R() * (pk ? 1.5 : 3)), t * ROAD.walk * zs];
  }
  // 2026-12-05 사용자 「늘 위에서만 내려와 뻔함 → 올라가다 보면 뒤·옆에서 탁 기어 올라와야 긴장감」: 매복 — 혼자 나오는 좀비 일부가
  // 주인공 바로 뒤·옆(화면 안, ambushD칸)에서 빠르게(horde.js g.ambush) 기어 나옴. 조금만 올라와도(ambushClimb) 시작
  // 2026-12-06 사용자 「문 앞에서 좀비가 생김 → 좀 올라간 뒤에 밑에서 나와야」: 매복도 지나온 문에서 gateClear칸 넘게 떨어진 곳에서만 (아니면 매복 안 함)
  if (!pk && !a._noAmb && climbed > ROAD.ambushClimb && R() < ROAD.ambush) {
    const d = ROAD.ambushD[0] + R() * (ROAD.ambushD[1] - ROAD.ambushD[0]), an = (R() - .5) * 2.4, wz = (ROAD.walk - .7) * zs, ax = p.x + Math.cos(an) * d;
    if (ax <= bot - ROAD.gateClear) { a._amb = true; return [ax, Math.max(-wz, Math.min(wz, p.z + Math.sin(an) * d))]; }
  }
  // 2026-12-05 사용자 「다 지붕(길 가장자리)에서 생겨 있고, 땅에서 기어 나오는 게 안 보임 · 길이 긴데 한쪽에서만 나옴」:
  // ① 화면 안 앞쪽(frontD칸 위) 길 아무 데서나 땅을 뚫고 기어 나옴 → 보고 그쪽으로 올라가게
  // ② 보통 좀비 일부는 길가 지붕 위에 나타났다가 길로 훌쩍 뛰어내림 (horde.js g.jump). 지붕에 머무는 건 돌팔매 좀비만
  const wz = (ROAD.walk - .9) * zs;
  // 2026-12-05 사용자 「위에 좀비가 나타나면 바로 다가오지 말고, 그쪽으로 가게 유도 → 가면 우르르」: 앞쪽 무리 자리(h.campX)에 모여서 기다림 (horde.js CAMP)
  if (!pk && R() < ROAD.front) { const h = a.horde, room = a.run?.room ?? -1; if (h.campRoom !== room || h.campX === undefined || p.x - h.campX < ROAD.campMove) { h.campRoom = room; h.campX = Math.max(top + 2, p.x - ROAD.frontD[0] - R() * (ROAD.frontD[1] - ROAD.frontD[0])); } a._camp = true; return [Math.max(top + .5, h.campX + (R() - .5) * 5), (R() * 2 - 1) * wz]; }
  if (!pk && !a._noAmb && R() < ROAD.drop) { const x = Math.max(top + 1 + R() * 3, p.x - ROAD.dropD[0] - R() * (ROAD.dropD[1] - ROAD.dropD[0])); a._drop = true; return [x, (R() < .5 ? 1 : -1) * (ROAD.walk - 1.3) * zs]; }
  if (!pk) a._camp = true;
  const x = Math.max(top, p.x - ROAD.ahead - R() * (pk ? 3 : 6));
  return [x, t * ROAD.walk * zs];
}
// 성문이 열린 뒤(빈 길) 달리는 빠르기 배율 — 걸어 올라가는 시간이 지루하지 않게
ROAD.marchSpeed = 2.2;
ROAD.ambush = .15;       // 혼자 나오는 좀비 중 매복(뒤·옆 가까이) 비율
ROAD.ambushClimb = 8;    // 출발 자리에서 이만큼 올라와야 매복 시작 (2026-12-06 3 → 8: 출발하자마자 문 앞에서 나오던 것)
ROAD.quiet = { climb: 9, t: 9 };   // 2026-12-06 「2번 방 앞부분에 좀비가 많이 나옴 → 좀 더 올라가서 나오게」: 2번 방부터 주인공이 climb칸 올라오기 전(또는 t초 전)엔 길 좀비·방 사건이 안 나옴
export const roadQuiet = (a, p) => { const Q = ROAD.quiet, r = a.run; if (!Q || !isRoad(a) || !r || !(r.room > 0) || !p) return false; const xs = a.layout?.xScale || 1; return ROAD.start * xs - p.x < Q.climb && (a.horde?.roomT || 0) < Q.t; };
ROAD.ambushD = [4.7, 6.3]; // 주인공에서 이만큼 떨어진 곳 (4.5보다 가까우면 spawnGrunt가 안 씀)
ROAD.front = .6;        // 혼자 나오는 좀비 중 화면 안 앞쪽 땅에서 기어 나오는 비율 (나머지는 화면 밖 위에서)
ROAD.frontD = [12, 16];  // 주인공보다 이만큼 위 (무리 자리 — 화면 위쪽에 보이게)
ROAD.campMove = 9;       // 주인공이 무리 자리에 이만큼 다가오면 다음 무리 자리는 더 위에
ROAD.drop = .2;          // 남은 보통 좀비 중 지붕에서 뛰어내리는 비율
ROAD.dropD = [3, 13];    // 주인공보다 이만큼 위 지붕
ROAD.climb = 14;         // 구간 출발 자리에서 이만큼 올라오면 아래에서도 나옴
ROAD.behind = .1;        // (2026-12-05 「밑에서만 계속 나옴」 .3 → .1) 혼자 나오는 좀비 중 아래에서 나오는 비율
ROAD.behindPack = .15;    // 떼 중 아래에서 몰려오는 비율
ROAD.gateClear = 5;      // 지나온 문(아래 끝)에서 이만큼은 떨어진 곳에서만 나옴
ROAD.behindGap = 15.5;   // 주인공보다 이만큼 아래 = 화면 아래 끝 밖 (폰 세로 화면은 주인공 아래 약 14칸까지 보임). 2026-12-06 8.5 → 15.5
// GPT 34번 성문 그림을 assets/stage/road/gate-closed.webp·gate-broken.webp 로 넣었으면 true
ROAD.art = true;
// GPT 34번 길바닥이 들어온 지역 번호 (assets/floors/road-<번호>.webp). 비어 있으면 예전 마당 바닥을 씀
ROAD.floors = [1, 2, 3, 4, 5];
// 길바닥·성문 그림 한 장(assets/floors/road-art.webp, 시험판 파일 수 한도 때문에 묶음): 길바닥 칸 1024×1376 가로 3·세로 2, 6번째 칸에 성문 닫힘·부서짐(1024×512)
ROAD.atlas = { file: 'road-art.webp', w: 1024, h: 1376 };
ROAD.floorHalf = 9.6;   // 길바닥 그림 가로 반 너비 (기본 단위, ×zScale). 그림 가운데 55~60%가 길
ROAD.gateW = 15.5;       // GPT 성문 그림 너비 (×zScale, 양옆 돌담 포함)
ROAD.walk = 5.4;        // 길 위에서 다닐 수 있는 좌우 반 너비 (×zScale) — 길가 집·지붕 위로 안 올라가게

// 바리케이드가 쿵 내려앉는 순간(shiftRoad 뒤 .25초): 먼지·흔들림·소리 (run.js updateRun에서 부름)
export function tickBarricade(a, dt) {
  const r = a.run; if (!r || !(r.barBoom > 0)) return;
  r.barBoom -= dt; if (r.barBoom > 0) return;
  const xs = a.layout?.xScale || 1, x = -(ROAD.gate * xs + ROAD.wallGap) + roadShift(a);
  for (const z of [-2.2, 0, 2.2]) { a.burst?.(x, z, 0xb89868, 14); a.burst?.(x, z, 0x7a5a3a, 8); }
  a.effects?.push({ type: 'shockRing', x, z: 0, y: .3, life: .45, max: .45 });
  a.shake = Math.max(a.shake || 0, .28);
  a.event?.('roadBarricade', '', { owner: 0, x, z: 0 });
}

// 2026-12-05 사용자 「방을 깨면 밑에 남아 있으면 안 됨 → 아래에서 어두운 기운(영혼들)이 올라오고, 그 안에 있으면 피해」
// 방을 깬 뒤(상자 줍기·성문 열림) 아래 끝에서 어둠 줄(front)이 점점 빨라지며 위로 올라옴. 주인공이 그 아래(+x)에 있으면 tick마다 피해 + 위로 살짝 밀림
// 카드 고르기 같은 창이 떠 있는 단계에선 멈춤. 다음 구간 시작(성문 통과)에서 사라짐. 그림은 zfx.js drawDark
// 2026-12-05 사용자 「'진격하라!'가 뜨는 순간(성문 열림)부터 올라오는 게 보여야」: march 단계에서만, 화면 아래 끝(주인공보다 view칸 아래)에서 바로 시작
ROAD.dark = { on: true, delay: .15, speed: 1.3, accel: .22, max: 3.6, dmg: 6, tick: .5, push: .35, view: 8.5, phases: ['march'] };
export function tickDark(a, dt) {
  const r = a.run, D = ROAD.dark, p = a.fighters?.[0];
  if (!r || !p) return;
  if (!D.on || !isRoad(a) || r.room >= r.rooms - 1) { r.dark = null; return; }
  if (!D.phases.includes(r.phase)) { if (r.phase === 'fight' || r.phase === 'gap' && r.marched) r.dark = null; return; }
  const xs = a.layout?.xScale || 1;
  if (!r.dark) { r.dark = { x: Math.min(roadBottom(a, xs) + 1.5, p.x + D.view), v: D.speed, wait: D.delay, tick: 0, said: false }; }
  const d = r.dark;
  if (d.wait > 0) { d.wait -= dt; return; }
  if (!d.said) { d.said = true; d.wail = 2.4; a.event('darkRise', '아래에서 어둠이 올라온다! 위로 피하세요', { owner: 0 }); }
  d.wail = (d.wail ?? 0) - dt;   // 원혼 우는 소리: 어둠이 올라오는 동안 2~3.5초마다 살짝
  if (d.wail <= 0) { d.wail = 2 + a.random() * 1.5; a.event('darkWail', '', { owner: 0 }); }
  d.v = Math.min(D.max, d.v + D.accel * dt);
  d.x = Math.max(-ROAD.gate * xs + 1, d.x - d.v * dt);
  d.tick -= dt;
  if (p.respawn <= 0 && p.x > d.x && d.tick <= 0) {
    d.tick = D.tick;
    a.damage(p, D.dmg, a.fighters.length > 1 ? 1 : -1, -1, (a.random() - .5) * .2, false, false, 'warning');
    p.x -= D.push;
    a.burst?.(p.x, p.z, 0x3a1a5a, 6);
  }
}
