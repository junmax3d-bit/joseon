import { OVER_SWORD } from './hero-combo.js';
// 뼈대 동작: 게임 상태 → 조각마다 회전·밀기·늘이기.
// 각도 규칙(원래 그림은 왼쪽을 봄, 숫자는 "도"):
//  - 아래로 늘어진 팔다리: −면 앞(왼쪽)으로, +면 뒤로 감. 좀비 팔은 앞으로 뻗어 있어서 −면 위로, +면 아래로.
//  - 몸통·몸 전체(ra): +면 앞으로 숙임.
//  - 몸 전체: rx·ry 밀기(px, 512 기준), rsx·rsy 늘이기
// 동작은 "열쇠 자세"(준비 → 휘두름 → 따라감 → 돌아옴)를 시간에 맞춰 부드럽게 이어서 만든다.

const D = Math.PI / 180;
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const outCubic = x => { x = clamp01(x); return 1 - (1 - x) ** 3; };
const outBack = x => { x = clamp01(x); const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const inQuad = x => clamp01(x) ** 2;

// 열쇠 자세 목록 [[시간, 자세, 이 구간 부드럽기]] 에서 time 때 자세
function sample(keys, time) {
  if (time <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, b, e = smooth] = keys[i], [t0, a] = keys[i - 1];
    if (time <= t1) return mix(a, b, e((time - t0) / Math.max(1e-4, t1 - t0)));
  }
  return keys[keys.length - 1][1];
}
// 두 자세 섞기 (없는 값은 0, 늘이기는 1)
function mix(a, b, k) {
  const o = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = n === 'rsx' || n === 'rsy' ? 1 : 0;
    o[n] = (a[n] ?? d) + ((b[n] ?? d) - (a[n] ?? d)) * k;
  }
  return o;
}
// 자세(도) → skeleton.js가 읽는 꼴
function toPose(p, extra = {}) {
  const P = { root: { x: p.rx || 0, y: p.ry || 0, a: (p.ra || 0) * D, sx: p.rsx ?? 1, sy: p.rsy ?? 1 } };
  for (const [n, v] of Object.entries(p)) if (n[0] !== 'r' || n === 'rags') P[n] = { a: v * D };
  for (const [n, v] of Object.entries(extra)) P[n] = { ...(P[n] || { a: 0 }), ...v };
  return P;
}

// ── 주인공 ─────────────────────────────────────────────────────
const UPPER = ['torso', 'head', 'armF_up', 'armF_lo', 'sword', 'armB_up', 'armB_lo', 'sash', 'skirt'];

// 베기 열쇠 자세 (도). 0 = 원래 그림 자세
// 머리가 큰 3등신이라 팔을 머리 뒤로 들면 가려짐 → 칼은 얼굴 앞쪽 위로 들어 올려 갓 위로 칼날이 보이게
const SLASH = {
  // 1타: 칼을 앞 위로 번쩍 들었다가 앞 아래로 내려베기
  1: {
    ready: { torso: -8, head: 6, armF_up: -138, armF_lo: -22, sword: -33, armB_up: 18, armB_lo: -25, legF: -10, legB: 8, ra: -3, rsy: 1.04, rsx: .97, sash: 15, skirt: -3 },
    hit: { torso: 16, head: -6, armF_up: -72, armF_lo: -6, sword: 18, armB_up: 30, armB_lo: -35, legF: -28, legB: 22, ra: 6, rx: -10, rsy: .94, rsx: 1.06, sash: 35, skirt: 8 },
    over: { torso: 20, head: -8, armF_up: -52, armF_lo: -10, sword: 24, armB_up: 34, armB_lo: -40, legF: -30, legB: 24, ra: 7, rx: -12, rsy: .96, rsx: 1.04, sash: 45, skirt: 10 },
  },
  // 2타: 앞 아래에서 앞 위로 되돌려 올려베기 (1타 준비 자세로 돌아가는 길 → 연타가 이어짐)
  2: {
    ready: { torso: 16, head: -4, armF_up: -40, armF_lo: -18, sword: 22, armB_up: 26, armB_lo: -20, legF: -22, legB: 16, ra: 5, rx: -6, rsy: .95, rsx: 1.04, sash: 30, skirt: 6 },
    hit: { torso: -10, head: 9, armF_up: -124, armF_lo: -14, sword: -8, armB_up: 10, armB_lo: -30, legF: -14, legB: 18, ra: -3, rx: -14, rsy: 1.05, rsx: .97, sash: 10, skirt: -5 },
    over: { torso: -13, head: 11, armF_up: -134, armF_lo: -18, sword: -12, armB_up: 6, armB_lo: -32, legF: -14, legB: 18, ra: -4, rx: -15, rsy: 1.06, rsx: .96, sash: 5, skirt: -6 },
  },
  // 3타: 펄쩍 뛰어 칼을 머리 위 높이 들었다가 온몸으로 내려찍기
  3: {
    ready: { torso: -14, head: 8, armF_up: -158, armF_lo: -18, sword: -38, armB_up: 28, armB_lo: -20, legF: -18, legB: 22, ry: 26, ra: -5, rsy: 1.08, rsx: .94, sash: -20, skirt: -10 },
    hit: { torso: 28, head: -10, armF_up: -62, armF_lo: -6, sword: 16, armB_up: -24, armB_lo: -26, legF: -34, legB: 30, ry: 0, ra: 9, rx: -14, rsy: .85, rsx: 1.11, sash: 50, skirt: 14 },
    over: { torso: 31, head: -12, armF_up: -46, armF_lo: -10, sword: 22, armB_up: -20, armB_lo: -26, legF: -35, legB: 32, ra: 10, rx: -15, rsy: .89, rsx: 1.08, sash: 55, skirt: 16 },
  },
  // 4타: 회오리 베기 — 몸을 낮춰 칼을 뒤로 감았다가, 칼을 옆으로 쭉 뻗고 한 바퀴 (몸이 도는 건 core.js가 바라보는 쪽을 돌림)
  4: {
    ready: { torso: 20, head: -8, armF_up: 62, armF_lo: 24, sword: 46, armB_up: -42, armB_lo: -30, legF: -30, legB: 30, ra: 8, ry: -8, rsy: .86, rsx: 1.1, sash: 20, skirt: 6 },
    hit: { torso: 4, head: -4, armF_up: -96, armF_lo: -2, sword: -4, armB_up: 70, armB_lo: 10, legF: -34, legB: 34, ra: 2, ry: 14, rsy: 1.05, rsx: .98, sash: 85, skirt: 26 },
    over: { torso: 2, head: -2, armF_up: -98, armF_lo: 0, sword: -2, armB_up: 76, armB_lo: 12, legF: -32, legB: 32, ra: 0, ry: 8, rsy: 1.02, rsx: 1, sash: 90, skirt: 28 },
  },
};

function slashPose(f, combo, rest) {
  const K = SLASH[combo] || SLASH[1];
  const dur = f.attackDuration || .45, hit = f.attackHitTime || (combo === 3 ? .16 : .1);
  const t = dur - f.attack;
  const ready = hit * (combo >= 3 ? .62 : .58);
  if (combo === 4) return sample([           // 회오리: 칼을 뻗은 채 오래 돌다가 착지
    [0, rest],
    [ready, K.ready, outCubic],
    [hit, K.hit, inQuad],
    [dur * .78, K.over],
    [dur, rest, smooth],
  ], t);
  return sample([
    [0, rest],
    [ready, K.ready, outCubic],            // 준비: 빠르게 들어 올리고 살짝 멈춘 듯
    [hit, K.hit, inQuad],                  // 휘두름: 점점 빨라지며 탁
    [hit + .07, K.over, outCubic],         // 따라감: 칼이 조금 더 지나감
    [hit + .12, K.over],                   // 잠깐 멈춤 (손맛)
    [dur, rest, smooth],                   // 돌아옴
  ], t);
}

// 서 있기: 숨쉬기 + 띠·도포가 살랑
function idlePose(t) {
  const b = Math.sin(t * 2.2), b2 = Math.sin(t * 2.2 - .9);
  return {
    torso: b * 1.2, head: Math.sin(t * 2.2 - .5) * 1.6, rsy: 1 + b * .012, rsx: 1 - b * .006, ry: 0,
    armF_up: 2 + b2 * 2, armF_lo: -4 + b2 * 2, sword: b2 * 1.5,
    armB_up: -2 - b2 * 2, armB_lo: -5 - b2 * 1.5,
    sash: 6 + Math.sin(t * 1.6) * 5, skirt: Math.sin(t * 1.6 - .6) * 1.2,
    legF: 0, legB: 0,
  };
}

// 걷기·뛰기: 한 걸음 주기 p(0~1). 다리 앞뒤, 반대 팔, 몸 오르내림, 띠는 늦게 따라옴
// 2026-12-04 발 미끄러짐 고침 (사용자 요청: 주인공 속도 +20%, 발 안 미끄러지게): 예전엔 다리를 ±30°만 흔드는데 한 걸음 주기를 1.7로 잡아
//   땅을 딛는 발이 몸보다 덜 움직여(발 0.5~0.65, 몸 0.85) 앞으로 스르륵 밀렸음 → 다리 ±40°, 주기는 발이 땅에서 움직이는 거리에 맞춤
export const LEG_SWING = 40, HERO_STRIDE = 1.45;
function walkPose(p, t) {
  const w = p * Math.PI * 2, s = Math.sin(w), c = Math.cos(w);
  const lag = Math.sin(w - 1.1);
  return {
    legF: -LEG_SWING * s, legB: LEG_SWING * s,
    ry: Math.abs(c) * 9 - 2, rsy: 1 - Math.abs(s) * .025 + Math.abs(c) * .015,
    ra: 4, torso: 5 + c * 2.5 * Math.sign(s || 1) * .5, head: -3 - Math.abs(c) * 2,
    armF_up: 16 + 9 * s, armF_lo: -12 - 4 * Math.max(0, -s), sword: 34 + 4 * lag,   // 칼은 낮게 뒤로 끌 듯 들고 뜀
    armB_up: -26 * s, armB_lo: -14 - 8 * Math.max(0, s),
    sash: 32 + 12 * lag, skirt: -6 * s + 3, rx: 0,
  };
}

export function heroPose(f, t, moving) {
  const step = moving && f.gaitMoving;
  const p = ((f.walkDistance || 0) / HERO_STRIDE) % 1;
  let base = step ? walkPose(p, t) : idlePose(t);
  // 다리 들기 (걸을 때 앞으로 가는 발을 살짝 들어 올림)
  const w = p * Math.PI * 2;
  const lift = step ? { legF: { y: Math.max(0, -Math.cos(w)) * 7 * (Math.sin(w) < 0 ? 1 : .3) }, legB: { y: Math.max(0, Math.cos(w)) * 7 * (Math.sin(w) > 0 ? 1 : .3) } } : {};

  let pose = base;
  if (f.dashState === 'prepare') {
    // 대시 준비: 몸을 낮추고 칼을 뒤로 당겨 힘을 모음 (살짝 떨림)
    const q = Math.sin(t * 60) * .6;
    pose = { torso: 22, head: -10, armF_up: 70 + q, armF_lo: 30, sword: 40, armB_up: -35, armB_lo: -30,
      legF: -32, legB: 34, ra: 10, ry: -6, rsy: .88, rsx: 1.08, sash: 20, skirt: 6 };
  } else if (f.dashState === 'charge' || f.lungeTimer > 0) {
    // 돌진: 칼끝을 앞으로 내밀고 몸을 길게, 띠·도포는 뒤로 날림
    const fl = Math.sin(t * 28);
    pose = { torso: 16, head: -14, armF_up: -88, armF_lo: -4, sword: -8, armB_up: 62, armB_lo: 30,
      legF: -52, legB: 58, ra: 24, rx: -6, rsy: .95, rsx: 1.08,
      sash: 78 + fl * 8, skirt: 22 + fl * 3 };
  } else if (f.attack > 0) {
    const combo = f.combo >= 2 && f.combo <= 4 ? f.combo : 1;
    const act = slashPose(f, combo, mix(base, {}, 0));
    // 걸으면서 베면 다리는 걷기를 조금 남김
    pose = step ? { ...act, legF: base.legF * .5 + act.legF * .5, legB: base.legB * .5 + act.legB * .5 } : act;
  } else if (f.windup > 0) {
    const combo = f.windupCombo === 3 ? 3 : 1;
    pose = mix(base, SLASH[combo].ready, .8);
  }

  const bow = f.bowOn && !f.swordOn && !(f.dashState || f.lungeTimer > 0 || f.attack > 0 || f.windup > 0);
  if (bow) pose = bowPose(f, pose, t);
  // 맞음: 뒤로 젖혀지며 납작 → 탄력 있게 돌아옴
  const hit = clamp01((f.flash || 0) * 4);
  if (hit > 0) {
    const k = outBack(hit) * hit;
    pose = mix(pose, { ...pose, torso: (pose.torso || 0) - 20, head: (pose.head || 0) - 16, ra: (pose.ra || 0) - 8,
      rx: (pose.rx || 0) + 10, armF_up: (pose.armF_up || 0) + 25, armB_up: (pose.armB_up || 0) + 30,
      sash: (pose.sash || 0) - 25, rsx: (pose.rsx ?? 1) * 1.12, rsy: (pose.rsy ?? 1) * .9 }, k);
  }
  const P = toPose(pose, lift);
  // 각성: 칼이 커짐 (칼자루를 축으로)
  if (f.robot > 0) { const k = OVER_SWORD * (f._overPop ? 1 + f._overPop * .4 : 1); P.sword = { ...(P.sword || { a: 0 }), sx: k, sy: k }; }
  if (f.bowOn) gearPose(f, P, bow);
  return P;
}

// ── 활 (멀면 활 · 가까우면 칼, shots.js bowTick) ──
// 활은 앞팔(armF_lo) 손에, 칼은 등 칼집에. 겨눌 때 앞팔을 목표 쪽(화면에서 위아래 기울기 f._bowE)으로 들고 뒷손으로 시위를 당김.
// 활·칼집 조각은 sprite-actors.js 의 GEAR 뼈대가 같은 자세(P)를 읽어서 그림 (bowP·bow0~2·arrow·sheath…)
export const BOW_POSE = { size: .78, lowArm: -10, lowLo: -20, bowLow: -75, eLo: -55, eHi: 58, back: 20, backLo: -60, raise: 14, recoil: .16,
  order: ['legB', 'legF', 'skirt', 'torso', 'sash', 'head', 'armB_up', 'armB_lo', 'armF_up', 'armF_lo'] };
function bowPose(f, base, t) {
  const B = BOW_POSE, dt = Math.max(0, Math.min(.1, t - (f._bowClock ?? t))); f._bowClock = t;
  const want = f.bowAim ? 1 : 0;
  f._bowRaise = (f._bowRaise ?? 0) + (want - (f._bowRaise ?? 0)) * Math.min(1, dt * B.raise);
  const k = f._bowRaise, e = Math.max(B.eLo, Math.min(B.eHi, f._bowE || 0)), rel = clamp01((f.bowRel || 0) / B.recoil);
  const low = { ...base, armF_up: (base.armF_up || 0) * .5 + B.lowArm, armF_lo: B.lowLo };
  const aim = { ...base, torso: -4, head: -3, ra: -2, armF_up: -90 - e + 6 * rel, armF_lo: 0, armB_up: -90 - e + B.back + 28 * rel, armB_lo: B.backLo + 20 * rel,
    sash: (base.sash || 0) + 6 };
  return mix(low, aim, smooth(k));
}
function gearPose(f, P, bow) {
  const B = BOW_POSE, k = smooth(f._bowRaise || 0);
  const drawing = bow && f.bowAim && !(f.bowCool > 0) && !(f.bowRel > 0);
  const dk = drawing ? clamp01((f.bowT || 0) / (f.bowNeed || .3)) : 0;
  const frame = dk < .12 ? 0 : dk < .55 ? 1 : 2;
  P.bowP = { a: (B.bowLow + (0 - B.bowLow) * k) * D, sx: B.size, sy: B.size };   // 활 크기 (2026-12-04: 너무 큼 → .78)
  for (let i = 0; i < 3; i++) P['bow' + i] = { a: 0, hide: !bow || i !== frame };
  P.arrow = { a: 0, y: frame * .5 * (f._gearPull || 0), hide: !drawing || k < .5 };
  P.sheathFull = { a: -30 * D, hide: !bow };
  P.sheathEmpty = { a: -30 * D, hide: bow };
  P.bowBack = { a: -110 * D, sx: B.size, sy: B.size, hide: bow };
  P.sword = { ...(P.sword || { a: 0 }), hide: bow };
  if (bow && k > .3) P.order = B.order;
}

// ── 좀비 ───────────────────────────────────────────────────────
// 원래 그림이 이미 두 팔을 앞으로 내민 자세. 팔: −면 위로, +면 아래로
export function zombiePose(g, t, base = {}) {
  const id = (g.uid || parseInt(String(g.id || 0).replace(/\D/g, '')) || 0) * 1.7;   // id가 'g19' 같은 글자라 숫자만 뽑음 (전엔 NaN → 기어 나올 때 안 보였음)
  const w = g.walk || 0, s = Math.sin(w), c = Math.cos(w);
  const sway = Math.sin(w * .5 + id);                      // 두 걸음에 한 번 좌우로 기우뚱
  const limp = .65 + .35 * Math.sin(id * 3.1);              // 좀비마다 절뚝이는 정도가 다름
  let p = {
    legF: -24 * s, legB: 24 * s * limp,
    ry: Math.abs(c) * 5, rsy: 1 - Math.abs(s) * .02,
    ra: 5 + sway * 4, torso: 6 + sway * 3 + c * 2,
    head: 4 + Math.sin(w * .5 + id - .8) * 12,             // 머리는 몸보다 늦게 흔들림
    armF: Math.sin(w - .9) * 7 + 2, armB: Math.sin(w - .3) * 7 + 4,
    rags: -6 * s,
  };
  // 걷는 정도(horde.js stepWalk: 실제로 움직인 만큼). 멈추면 다리를 천천히 모으고 숨쉬기만
  const wk = base.still ? 0 : g.walkK ?? (g.walk > 0 ? 1 : 0);
  if (wk < 1) {
    const b = Math.sin(t * 1.8 + id);
    p = mix({ ...p, legF: 0, legB: 0, ry: 0, ra: 3 + b * 2, head: 5 + Math.sin(t * 1.1 + id) * 8, armF: b * 4, armB: b * 4 + 3, rsy: 1 + b * .01, rags: 0 }, p, wk);
  }
  if (g.jump) { // 지붕에서 뛰어내림: 웅크림 → 공중에서 두 팔 번쩍·다리 접기 (horde.js dropTick)
    const J = g.jump, air = J.t > J.wait;
    p = air ? { ...p, armF: -140, armB: -125, legF: -30, legB: 32, torso: -8, head: -12, rsy: 1.05, rsx: .96 }
            : { ...p, armF: 40, armB: 35, torso: 22, head: 10, legF: -22, legB: 24, rsy: .86, rsx: 1.1 };
  } else if (g.landed === false && g.riseK !== undefined) { // 땅에서 기어 나옴: 두 팔을 번갈아 위로 허우적, 몸은 좌우로 비틀
    const k = g.riseK, claw = Math.sin(t * 11 + id), e = 1 - k;
    p = { ...p, armF: -120 * e - 20 + claw * 28 * e, armB: -105 * e - 10 - claw * 28 * e, head: -10 * e + Math.sin(t * 7 + id) * 10,
      torso: 14 * e + claw * 5, ra: Math.sin(t * 6 + id) * 9 * e, legF: 0, legB: 0, rsy: 1 + .04 * Math.sin(t * 11 + id) };
  }
  if (g.windup > 0) {                       // 팔을 머리 위로 번쩍 (뒤로 젖힘)
    const k = outCubic(Math.min(1, (.6 - g.windup) / .25 + .2));
    p = mix(p, { ...p, armF: -78, armB: -70, torso: -9, head: -8, ra: -4, rsy: 1.06, rsx: .96, legF: -10, legB: 12 }, k);
  }
  if (g.swing > 0) {                        // 내려치기: 휙 → 쿵
    const k = clamp01(1 - g.swing / .25);
    const slam = { ...p, armF: 62, armB: 55, torso: 13, head: 4, ra: 6, rx: -8, rsy: .9, rsx: 1.07, legF: -18, legB: 16 };
    p = mix({ ...p, armF: -78, armB: -70, torso: -9, head: -8, ra: -4, rsy: 1.06, rsx: .96 }, slam, outBack(k * 1.4));
  }
  let run = false;
  if (g.dashT > 0) {                        // 돌진: 앞으로 고꾸라질 듯 팔을 뻗고 쿵쿵 달림 (다리 크게, 몸이 튀어 오름)
    run = true;
    p = { ...p, ra: 20, torso: 12, head: -14 + c * 4, armF: -14 + s * 14, armB: -8 - s * 14, legF: -55 * s, legB: 55 * s,
      ry: Math.abs(c) * 12, rsy: 1 - Math.abs(s) * .05, rsx: 1.05, rags: -14 * s };
  } else if (g.charge > 0) {                // 돌진 준비: 몸을 낮추고 뒷발로 땅을 긁음
    const paw = Math.sin(t * 16 + id);
    p = { ...p, ra: 16, torso: 14, head: -10, armF: 10, armB: 16, legF: -20, legB: 30 + paw * 18, ry: -2, rsy: .94, rsx: 1.05 };
  }
  if (g.stagger > 0) {                      // 휘청: 머리·몸이 크게 흔들
    p.head += Math.sin(t * 22 + id) * 22; p.torso -= 12; p.ra = (p.ra || 0) - 8 + Math.sin(t * 9 + id) * 6;
    p.armF += 30; p.armB += 30;
  }
  if (g.fuse > 0) {                         // 자폭 직전: 부들부들 떨며 부풀기
    p.rx = Math.sin(t * 70 + id) * 3; p.rsx = 1.08 + Math.sin(t * 25) * .05; p.rsy = 1.06 - Math.sin(t * 25) * .03;
    p.armF = -40 + Math.sin(t * 50) * 10; p.armB = -35 + Math.cos(t * 47) * 10; p.head = Math.sin(t * 40) * 8;
  }
  // ── 종류마다 몸짓 (그림: 08_좀비_종류). 들고 있는 물건(item)은 팔을 따라 움직임
  const ex = {};
  if (g.kind === 'shooter' || g.kind === 'firepot' || g.kind === 'spitter' || g.kind === 'archer') {   // 불항아리 좀비도 같은 던지기 몸짓 (임시로 돌팔매 몸 씀)
    if (g.aim > 0) { const k = outCubic(clamp01(1 - g.aim / (g.kind === 'firepot' ? .55 : g.kind === 'spitter' ? .6 : g.kind === 'archer' ? .8 : .65))); p = mix(p, { ...p, armF: -125, torso: -10, head: -6, ra: -6, legF: 10, legB: -8 }, k); }
    else if (g.cool > 1.7) { const k = clamp01((g.cool - 1.7) / .5); p = mix(p, { ...p, armF: 70, torso: 14, head: 6, ra: 8 }, k); }   // 던진 뒤 팔이 앞으로
    if (!(g.aim > 0) && g.cool > 1.1) ex.item = { hide: true };                 // 던진 돌은 손에서 사라졌다가 다시 쥠
  } else if (g.kind === 'netter') {
    if (g.net) { const sp = t * 14 + id; p = { ...p, armF: -110 + Math.sin(sp) * 25, armB: -95 + Math.cos(sp) * 25, torso: -6 + Math.sin(sp) * 3, ra: Math.sin(sp) * 4 }; }   // 그물을 머리 위로 빙빙
    else if (g.cool > 2.2) p = { ...p, armF: 55, armB: 45, torso: 12 };        // 던진 뒤
  } else if (g.kind === 'medic') {
    if (g.beam) p = { ...p, armF: -55, torso: -6, head: -10, ra: -4 };         // 약초를 내밀어 낫게 함
    else p = { ...p, torso: p.torso + 6, ra: (p.ra || 0) + 3 };               // 허리 굽은 할아버지
  } else if (g.kind === 'mole') {
    if (g.mstate === 'rise') { const q = Math.sin(t * 40 + id); p = { ...p, armF: -100 + q * 15, armB: -90 - q * 15, head: -12, rsy: 1.08, rx: q * 3 }; }
    else if (g.mstate === 'up' && g.mt < .45) { const k = clamp01(1 - g.mt / .45), dig = Math.sin(k * Math.PI * 3); p = { ...p, armF: 40 + dig * 35, armB: 35 + dig * 30, torso: 22 * k, head: 10 * k, ra: 14 * k }; }   // 삽으로 파고 들어감
  } else if (g.kind === 'carrier') {
    if (wk > .3) p = { ...p, armF: -55 + Math.sin(w * 2 + id) * 30, armB: -50 - Math.sin(w * 2 + id) * 30, head: p.head - 8, ra: (p.ra || 0) + 8 };   // 허둥지둥 도망
  } else if (g.mod === 'shield' && g.guard > 0) {
    p = { ...p, armB: -35 + Math.sin(t * 2 + id) * 3, torso: (p.torso || 0) - 3 };   // 방패를 앞으로
  }
  const hit = clamp01((g.flash || 0) * 5);
  if (hit > 0) { p.rsx = (p.rsx ?? 1) * (1 + .2 * hit); p.rsy = (p.rsy ?? 1) * (1 - .16 * hit); p.head = (p.head || 0) - 20 * hit; p.torso = (p.torso || 0) - 10 * hit; p.rx = (p.rx || 0) + 6 * hit; }
  const up = run ? 10 : 5 * wk;               // 발 들기 (뛰면 높이)
  const lift = { legF: { y: Math.max(0, s) * up }, legB: { y: Math.max(0, -s) * up * (run ? 1 : limp) } };
  return toPose(p, run || wk > .05 ? { ...lift, ...ex } : ex);
}

// 임시 조각(코드 그림)은 팔이 아래로 늘어져 있어 좀비 팔을 앞으로 들어 줌. 진짜 그림은 이미 앞으로 → {}
export const TEMP_BASE = { zombie: { armF: -1.15, armB: -1.0 }, hero: {} };

// ── 쓰러짐 (KO) ────────────────────────────────────────────────
// t: 쓰러진 뒤 지난 초. 맞은 듯 뒤로 젖혀졌다가 → 무릎이 꺾이며 뒤로 털썩 → 바닥에서 한 번 튐 → 축 늘어짐
const FALL_HERO = { torso: -16, head: -24, armF_up: -125, armF_lo: -25, sword: -40, armB_up: -95, armB_lo: -20, legF: -26, legB: 18, sash: -45, skirt: -12 };
const FALL_ZOMBIE = { torso: -14, head: -22, armF_up: -60, armF_lo: -20, armB_up: -50, armB_lo: -15, legF: -24, legB: 16 };
export function fallPose(f, t, hero, P0) {
  const k = clamp01(t / .5), drop = inQuad(k);                         // 중력처럼 점점 빨리 쓰러짐
  const bounce = t > .5 ? Math.sin(Math.min(1, (t - .5) / .22) * Math.PI) * 9 * (1 - k * 0) : 0;   // 바닥에 닿고 한 번 튐(도)
  const limbs = hero ? FALL_HERO : FALL_ZOMBIE;
  const P = P0 || toPose({});
  for (const [n, v] of Object.entries(limbs)) {
    if (!P[n] && !hero) continue;
    const a0 = P[n]?.a || 0; P[n] = { ...(P[n] || {}), a: a0 + (v * D - a0) * outCubic(t / .35) };
  }
  // 몸 전체를 뒤로 눕힘 (발을 축으로) + 바닥에 닿을 때 살짝 납작
  const lie = -92 * drop + bounce;
  const squash = t > .5 ? 1 - .1 * Math.sin(Math.min(1, (t - .5) / .18) * Math.PI) : 1;
  P.root = { ...(P.root || {}), a: lie * D, x: (P.root?.x || 0) + 40 * drop, y: (P.root?.y || 0), sx: (P.root?.sx ?? 1), sy: (P.root?.sy ?? 1) * squash };
  return P;
}
