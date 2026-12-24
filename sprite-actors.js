// 그림 캐릭터의 움직임: 게임 상태(걷기·공격·대시·맞음)를 그림의 통통·기울기·찌그러짐으로 바꾼다.
// render.js의 drawCharacter / drawGrunt 맨 앞에서 부르고, 그렸으면 true → 예전 상자 모양은 안 그림.
import { attackPose, gaitPose } from './robot-motion.js';
import { facingOf, useArt } from './sprites.js';
import { RIGS } from './rigs.js';
import { currentOutfit, outfitSheet } from './outfits.js';   // 도포 색·문양 (도색)
// 주인공 뼈대: 도포를 바꿔 입었으면 옷 바꾼 부위 그림으로 (준비 전엔 기본 그림)
const outfitRigs = {};
function heroRig(B) {
  const id = currentOutfit(); if (!B || id === 'standard') return RIGS.hero;
  const sid = 'hero-' + id;
  if (!B.sheets[sid]) { B.sheets[sid] = { t: null }; outfitSheet(id)?.then(c => B.sheet(sid, c)).catch(() => {}); }
  if (!B.sheets[sid].t) return RIGS.hero;
  return outfitRigs[id] ??= { ...RIGS.hero, sheetId: sid };
}
import { heroPose, zombiePose, fallPose, TEMP_BASE } from './skel-anims.js';

// 키(그림 한 장 높이, 월드 단위). 그림 안에 위아래 여백이 있어 실제 몸은 이 값의 약 0.8
export const LOOK = {
  heroH: 2.7,         // 주인공 (좀비보다 조금만 크게)
  heroOverK: 1.3,     // 각성 때 크기
  heroLift: .26,      // 주인공 발이 바닥 그림 속에 묻히지 않게 살짝 띄움 (월드 단위)
  zombieH: 2.45,      // 기본 좀비 (GRUNT_SIZE·종류 크기 곱하기 전)
  eliteK: 1.35,       // 큰 적(예전 좀비 자리)
  bossZombie: true,   // 보스도 로봇 대신 큰 좀비로 그림
  bossK: 2.1,         // 보스 크기 (기본 좀비 대비)
  bossTint: { crusher: [1.2, .8, .78], furnace: [1.25, .85, .6], volt: [1.15, 1.1, .7], frost: [.8, 1.0, 1.25], reactor: [1.1, .8, 1.2] },
  heroRim: [0.45, 0.9, 1.0, 0.95],   // 하늘색 빛 테두리
  overRim: [1.0, 0.82, 0.3, 1.0],    // 각성: 금빛
};

// 좀비 종류마다 살짝 다른 색 (종류별 그림이 오기 전까지 구분용)
const KIND_TINT = {
  grunt: [1.14, 1.18, 1.14],     // 그림이 차분해서 떼 속에서 조금 밝게
  shooter: [0.94, 0.94, 1.08],
  roller: [1.16, 1.02, 0.8],     // 바위 굴리는 좀비: 흙빛
  sickler: [0.88, 1.04, 1.16],   // 낫 던지는 좀비: 푸르스름
  logger: [1.05, 1.14, 0.82],    // 통나무 굴리는 좀비: 풀빛
  bomber: [1.12, 0.92, 0.88],
  charger: [1.08, 1.0, 0.9],
  carrier: [1.1, 1.08, 0.88],
  netter: [0.93, 1.07, 0.95],
  medic: [1.07, 0.95, 1.05],
  mask: [1.22, 1.1, 1.04],
  fog: [.86, .96, 1.12],     // 안개 좀비 (임시): 푸르스름 · 멀면 옅게 (g.fogA)   // 탈 좀비 (임시): 희고 밝게
};

// 종류별 그림이 있으면 그 뼈대, 아직 그림이 안 올라왔으면 기본 좀비
const KIND_RIG = { firepot: 'z_firepot', spear: 'z_spear', wisp: 'z_wisp', mask: 'z_mask', spitter: 'z_spitter', fog: 'z_fog', archer: 'z_archer', cannon: 'z_cannon', shooter: 'z_shooter', bomber: 'z_bomber', carrier: 'z_carrier', netter: 'z_netter', medic: 'z_medic', mole: 'z_mole', charger: 'z_charger', roller: 'z_roller', sickler: 'z_sickler', logger: 'z_logger' };
const ART_TINT = [1.06, 1.06, 1.06];
// 챕터 2 새 좀비: 진짜 그림(GPT 41번)이 오기 전 임시로 비슷한 몸 + 색만 바꿈 (불항아리 = 붉게, 죽창 = 대나무 초록)
const KIND_ART_TINT = {};   // 2026-12-04 GPT 41번 진짜 그림이 들어와 임시 색 바꾸기는 끔
// 챕터 일반 좀비 생김새 (GPT 41번): 챕터 2 나무꾼 · 3 내관 · 4 어부 · 5 병졸 (챕터 1은 기본 좀비)
const CH_GRUNT = [null, 'z_wood', 'z_eunuch', 'z_fisher', 'z_soldier'];
const rigIdOf = (r, g) => g.tiler && RIGS.z_tiler ? 'z_tiler' : g.mod === 'shield' && !(g.guard <= 0 && DECO_OK.shieldBroken) ? 'z_shield' : (!g.kind || g.kind === 'grunt') ? CH_GRUNT[r.chap | 0] : KIND_RIG[g.kind];
// 종류별 빛 테두리 (2026-11-28 사용자 요청: 폰 화면이 작아서 돌팔매 좀비가 일반 좀비와 잘 구분 안 됨 → 주황 테두리)
const KIND_RIM = { shooter: [1.0, 0.55, 0.12, 1] };   // 종류 그림은 색이 이미 달라서 살짝 밝게만
function rigFor(B, id) { const rig = id && RIGS[id]; return rig && B.ready(rig) ? rig : null; }

// 큰 적·보스 걸음: 움직인 거리만큼 걸음 주기를 돌림 (좀비 떼 horde.js stepWalk와 같은 꼴, 몸이 크면 보폭이 큼)
function stepFoe(f, dt, size) {
  const px = f._wx ?? f.x, pz = f._wz ?? f.z, d = Math.hypot(f.x - px, f.z - pz); f._wx = f.x; f._wz = f.z;
  if (!(dt > 0) || d > 2) return;
  f.walk = (f.walk || 0) + Math.min(d * 4.2 / Math.max(.6, size), 26 * dt);
  const on = d / dt > .4 ? 1 : 0; f.walkK = (f.walkK || 0) + (on - (f.walkK || 0)) * Math.min(1, dt * (on ? 10 : 5));
}
// 주인공(그리고 보스가 아닌 큰 적). 그렸으면 true
export function drawFighterSprite(r, f, moving, boss) {
  const S = r.sprites;
  if (!S || (boss && !LOOK.bossZombie) || f.portrait) return false;
  const hero = f.id === 0;
  const id = hero ? 'hero' : 'zombie';
  if (!S.ready(id)) return false;

  const over = f.robot > 0;
  // 뼈대 조각이 준비됐으면 뼈대로 (진짜 동작). 아니면 아래 한 장 그림 흔들기
  const B = r.parts, bossRig = boss && B ? rigFor(B, 'b_' + f.look) : null;
  const rig = bossRig || (hero ? heroRig(B) : RIGS[id]);
  if (B && B.ready(rig)) {
    f._face = facingOf(f._face, f.angle, r.view);
    if (hero) r.draw('spawnRing', f.x, .23, f.z, 0, over ? 1.25 : .95, .35 + Math.sin(r.clock * 5) * .08);
    if (!hero) stepFoe(f, r._dt || 0, LOOK.eliteK * (f.bossScale || 1) * (boss ? LOOK.bossK / LOOK.eliteK : 1));
    const G = hero && f.bowOn ? gearRig(B) : null;
    if (hero && f.bowOn) aimTilt(r, f);
    const P = hero ? heroPose(f, r.clock, moving) : zombiePose(f, r.clock, rig.temp ? TEMP_BASE.zombie : {});
    const o = {
      x: f.x, y: (f.y || 0) + (hero ? LOOK.heroLift : 0), z: f.z, facing: f._face,
      scale: hero ? (over ? LOOK.heroOverK : 1) : boss ? LOOK.bossK * (over ? 1.12 : 1) : LOOK.eliteK * (f.bossScale || 1),
      flash: f.flash > 0 ? .35 + Math.min(.55, f.flash * 3) : 0,
      tint: hero ? [1, 1, 1] : bossRig ? [1, 1, 1] : boss ? (LOOK.bossTint[f.look] || [1.15, .8, .8]) : [1.15, .8, .8],
      rim: hero ? (over ? LOOK.overRim : LOOK.heroRim) : null,
      top: hero,
    };
    if (G) B.add(G, { ...P, order: GEAR_BACK }, o);   // 등에 멘 칼집·활 (몸 뒤)
    B.add(rig, P, o);
    if (G) B.add(G, { ...P, order: GEAR_FRONT }, o);  // 손에 든 활·화살 (몸 앞)
    return true;
  }
  const pose = attackPose(f);
  const gait = gaitPose(f, 1, moving);
  const t = r.clock;
  f._face = facingOf(f._face, f.angle, r.view);

  // 키와 기본 위치
  let h = hero ? LOOK.heroH * (over ? LOOK.heroOverK : 1) : LOOK.zombieH * LOOK.eliteK * (f.bossScale || 1);
  const step = moving && f.gaitMoving;
  const bob = step ? gait.bob * 9 : Math.sin(t * 2.2 + f.id) * .025;            // 걸을 때 통통, 서 있을 땐 숨쉬기
  const breathe = step ? 0 : Math.sin(t * 2.2 + f.id) * .015;

  // 앞으로 기울기: 걷기 조금, 공격·대시는 크게
  const dashing = f.dashState === 'charge' || f.lungeTimer > 0;
  let lean = (step ? .1 : 0) + pose.strike * .28 - pose.load * .18 + (dashing ? .35 : 0);
  lean *= f._face;

  // 찌그러짐: 맞으면 납작, 힘 모으면 웅크림, 대시는 옆으로 늘어남
  const hit = Math.min(.5, (f.flash || 0) * 2.2);
  let sx = 1 + hit * .35 + pose.load * .06 + (dashing ? .14 : 0);
  let sy = 1 - hit * .28 - pose.load * .07 + pose.strike * .05 - (dashing ? .08 : 0) + breathe;

  // 주인공 발밑 하늘색 빛 고리 (떼 속에서 내 위치 찾기)
  if (hero) r.draw('spawnRing', f.x, .23, f.z, 0, over ? 1.25 : .95, .35 + Math.sin(t * 5) * .08);

  S.add(id, {
    x: f.x + Math.sin(f.angle) * pose.lunge, y: (f.y || 0) + bob, z: f.z + Math.cos(f.angle) * pose.lunge,
    h, sx, sy, lean, facing: f._face,
    flash: f.flash > 0 ? .35 + Math.min(.55, f.flash * 3) : 0,
    tint: hero ? [1, 1, 1] : [1.15, .8, .8],
    rim: hero ? (over ? LOOK.overRim : LOOK.heroRim) : null,
    rimW: hero ? .009 : 0,
    top: hero,
  });
  return true;
}

// 쓰러진 몸 (f.respawn > 0 동안). 로봇처럼 부서지지 않고 사람처럼 털썩 쓰러져 누움
const inQ = x => x * x;
export function drawFallen(r, f) {
  const B = r.parts, S = r.sprites; if (!B || !S || f.portrait) return;
  const hero = f.id === 0, boss = !!f.boss;
  const bossRig = boss ? rigFor(B, 'b_' + f.look) : null, rig = bossRig || (hero ? heroRig(B) : RIGS.zombie);
  if (!B.ready(rig)) return;
  // 새로 죽으면(남은 부활 시간이 다시 늘어나면) 시간을 처음부터
  if (!f._fall || f.respawn > f._fall.last + .01) f._fall = { t0: r.clock, x: f.x, z: f.z, face: f._face || 1,
    dx: f.fallX || 0, dz: f.fallZ || 0 };
  const fl = f._fall; fl.last = f.respawn;
  const t = r.clock - fl.t0, slide = Math.min(1, t / .5), l = Math.hypot(fl.dx, fl.dz) || 1, push = Math.min(1.2, l * .08) * (1 - (1 - slide) ** 2);
  const base = hero ? heroPose({ ...f, attack: 0, flash: 0, dashState: null, lungeTimer: 0, windup: 0 }, r.clock, false)
    : zombiePose({ ...f, walkK: 0 }, r.clock, rig.temp ? TEMP_BASE.zombie : {});
  const P = fallPose(f, t, hero, base);
  // 일어나기 직전에 스르르 사라짐. 적은 다시 안 일어날 수도 있어서(떼 경기의 큰 적) 쓰러지고 1.6초 뒤 사라짐
  let alpha = f.respawn < .35 ? Math.max(0, f.respawn / .35) : 1;
  if (!hero) alpha = Math.min(alpha, 1 - (t - 1.6) / .5);
  if (alpha <= 0) return;
  B.add(rig, P, {
    x: fl.x + fl.dx / l * push, y: (hero ? LOOK.heroLift : .1) + .2 * inQ(Math.min(1, t / .5)), z: fl.z + fl.dz / l * push, facing: fl.face,
    scale: hero ? 1 : boss ? LOOK.bossK : LOOK.eliteK * (f.bossScale || 1),
    alpha, flash: t < .12 ? .6 : 0,
    tint: hero || bossRig ? [1, 1, 1] : [1.15, .8, .8],
  });
}

// 좀비 떼 하나. flip=true는 들려서 던져지는 좀비(빙글빙글). 그렸으면 true
// ── 좀비 변종 장식 (GPT 23번, 2026-11-29): 좀비 그림 위에 작은 장식을 겹쳐 붙여 변종을 한눈에 ──
// 자리(좀비 키 h 비율): x = 앞(+)/뒤(-), y = 발에서 위로, s = 크기, f = 좌우 뒤집기(바라보는 쪽 따라)
const DECO = {
  swift:    { id: 'fin',     x: -.2,  y: .6,  s: .34, f: true },    // 날쌘 · 등 지느러미
  brute:    { id: 'horns',   x: 0,    y: .88, s: .36 },             // 덩치 · 뿔 한 쌍
  split:    { id: 'crack',   x: .04,  y: .52, s: .26 },             // 분열 · 가슴 금
  frost:    { id: 'crystal', x: -.08, y: .9,  s: .28 },             // 얼음 풍선 · 얼음 조각
  sniper:   { id: 'pole',    x: -.05, y: .66, s: .55, f: true },    // 멀리 쏘는 돌팔매 · 긴 장대
  volatile: { id: 'bomb',    x: .1,   y: .44, s: .24 },             // 폭주 · 가슴 불씨 구슬
  bigBoom:  { id: 'crestO',  x: 0,    y: .95, s: .3, f: true },     // 큰 풍선 · 주황 볏
  burst:    { id: 'crestT',  x: 0,    y: .95, s: .3, f: true },     // 세 발 돌팔매 · 청록 볏
  twin:     { id: 'crestP',  x: 0,    y: .95, s: .3, f: true },     // 날뛰는 · 보라 볏
  mini:     { id: 'crestY',  x: 0,    y: .97, s: .34, f: true },    // 꼬마 · 노랑 볏
};
const DECO_OK = {};
for (const k of ['fin', 'horns', 'crack', 'crystal', 'pole', 'bomb', 'crestO', 'crestT', 'crestP', 'crestY', 'shieldBroken', 'shieldBits']) DECO_OK[k] = useArt('deco-' + k, 'v23-' + k);
function drawDeco(r, g, h, oy, face) {
  const S = r.sprites; if (!S) return;
  const y0 = (g.y || 0) + oy, bob = Math.abs(Math.sin(g.walk || 0)) * .05 * h;
  // 탈 좀비: 얼굴에 하회탈 (임시 그림, 기본 좀비 몸에 씌움)
  if (g.kind === 'mask' && !RIGS.z_mask && S.ready('maskFace')) S.add('maskFace', { x: g.x, y: y0 + .6 * h + bob, z: g.z + .06, h: .34 * h, facing: face, flash: g.flash > 0 ? .6 : 0 });
  // 죽창 좀비: 대나무 창 (겨눌 땐 앞으로 눕히고, 찌를 땐 앞으로 쭉)
  if (g.kind === 'spear' && !RIGS.z_spear && S.ready('spearPole')) { const aim = g.charge > 0 || g.dashT > 0, push = g.dashT > 0 ? .35 : 0;
    S.add('spearPole', { x: g.x + (.18 + push) * h * face * -1, y: y0 + (aim ? .36 : .5) * h + bob, z: g.z + .04, h: 1.15 * h, rot: (aim ? 1.42 : .55) * face, facing: -1, flash: g.flash > 0 ? .6 : 0 }); }
  const d = DECO[g.mod];
  if (d && DECO_OK[d.id]) S.add('deco-' + d.id, { x: g.x + d.x * h * face, y: y0 + d.y * h + bob, z: g.z + .02, h: d.s * h, facing: d.f ? face : -1, flash: g.flash > 0 ? .6 : 0 });
  // 방패 좀비: 방패가 깨지면 깨진 방패를 들고, 깨지는 순간 조각이 튐
  if (g.mod === 'shield' && g.guard <= 0 && DECO_OK.shieldBroken) {
    S.add('deco-shieldBroken', { x: g.x + .24 * h * face, y: y0 + .42 * h + bob, z: g.z + .03, h: .36 * h, facing: face, flash: g.flash > 0 ? .6 : 0 });
    g._sb ??= r.clock; const k = (r.clock - g._sb) / .5;
    if (k < 1 && DECO_OK.shieldBits) S.add('deco-shieldBits', { x: g.x + .3 * h * face, y: y0 + (.45 + k * .3) * h, z: g.z + .04, h: (.35 + k * .45) * h, rot: k * 3 * face, alpha: 1 - k });
  }
}

export function drawGruntSprite(r, g, K, oy, flip) {
  const S = r.sprites;
  const t = r.clock;
  const kind = g.kind || 'grunt';
  const h = LOOK.zombieH * (K / 1.2);
  const B = r.parts, kindRig = B ? rigFor(B, rigIdOf(r, g)) : null;   // 깨진 방패 그림이 있으면 깨진 뒤엔 방패 없는 몸 + 깨진 방패
  const rig = kindRig || RIGS.zombie;
  if (B && B.ready(rig)) {
    if (flip) { B.add(rig, { root: { a: t * 9, y: -60 } }, { x: g.x, y: (g.y || 0) + oy - h * .2, z: g.z, scale: K / 1.2, facing: -1 }); return true; }
    g._face = facingOf(g._face, g.angle || 0, r.view);
    const fuse = g.fuse > 0 ? (Math.sin(t * 30) > 0 ? .55 : 0) : 0;
    const hot = g.windup > 0 || g.aim > 0 || g.charge > 0 || g.dashT > 0;
    const tint0 = kindRig ? (KIND_ART_TINT[kind] || ART_TINT) : KIND_TINT[kind] || KIND_TINT.grunt;
    B.add(rig, zombiePose(g, t, rig.temp ? TEMP_BASE.zombie : {}), {
      x: g.x, y: (g.y || 0) + oy, z: g.z, scale: K / 1.2 * (g.alpha ? 1.22 : 1) * (g.tiler ? 1.3 : 1), facing: g._face,   /* 기왓장 좀비: 지붕 위라 작게 보여서 1.3배 (2026-12-06) */
      flash: g.flash > 0 ? .8 : fuse * .4,
      tint: fuse ? [1.6, .55, .45] : hot ? [tint0[0] * 1.15, tint0[1] * .95, tint0[2] * .9] : g.alpha ? [tint0[0] * 1.25, tint0[1] * 1.05, tint0[2] * .7] : g.alert > 0 ? [tint0[0] * 1.3, tint0[1] * .85, tint0[2] * .8] : tint0,
      ...(KIND_RIM[kind] ? { rim: KIND_RIM[kind], rimW: 34 } : {}),
      ...(g.fogA < 1 ? { alpha: g.fogA } : {}),
    });
    drawDeco(r, g, h, oy, g._face);
    return true;
  }
  if (!S || !S.ready('zombie')) return false;

  if (flip) {
    S.add('zombie', { x: g.x, y: (g.y || 0) + oy - h * .35, z: g.z, h, rot: t * 9, facing: -1 });
    return true;
  }

  g._face = facingOf(g._face, g.angle || 0, r.view);
  const walk = g.walk || 0;
  const bob = Math.abs(Math.sin(walk)) * .09;                  // 비틀비틀 통통
  const sway = Math.sin(walk) * .07;                           // 좌우로 흔들
  const wind = g.windup > 0, stag = g.stagger > 0;
  const hit = Math.min(.5, (g.flash || 0) * 2.5);
  // 자폭 좀비는 터지기 전 빨갛게 깜빡
  const fuse = g.fuse > 0 ? (Math.sin(t * 30) > 0 ? .55 : 0) : 0;
  const hot = wind || g.aim > 0 || g.charge > 0 || g.dashT > 0;

  let lean = sway + (wind ? -.22 : 0) + (g.swing > 0 ? .3 : 0) + (g.dashT > 0 ? .35 : 0);
  lean = g._face > 0 ? lean : -lean;
  if (stag) lean += Math.sin(t * 40) * .12;

  const base = KIND_TINT[kind] || KIND_TINT.grunt;
  const tint = fuse ? [1.6, .55, .45] : hot ? [base[0] * 1.15, base[1] * .95, base[2] * .9] : base;

  S.add('zombie', {
    x: g.x, y: (g.y || 0) + oy + bob, z: g.z,
    h, sx: 1 + hit * .4 + (wind ? .06 : 0), sy: 1 - hit * .3 - (wind ? .08 : 0),
    lean, facing: g._face,
    flash: g.flash > 0 ? .8 : fuse * .4,
    tint, ...(g.fogA < 1 ? { alpha: g.fogA } : {}),
  });
  return true;
}

// 분신술 카드의 분신 (clone.js): 주인공 뼈대를 먹빛으로 반쯤 비치게. 나타날 때 커지고 사라질 때 옅어짐
export function drawClones(r, a) {
  const B = r.parts; if (!B || !a.clones?.length) return;
  const rig = heroRig(B); if (!B.ready(rig)) return;
  for (const c of a.clones) {
    c._face = facingOf(c._face, c.angle, r.view);
    const born = Math.max(0, Math.min(1, (c.maxLife - c.life) / .25, c.life / .35));
    B.add(rig, heroPose(c, r.clock, c.gaitMoving), {
      x: c.x, y: LOOK.heroLift, z: c.z, facing: c._face, scale: .92 * (.55 + .45 * born),
      flash: 0, tint: [.55, .65, 1.15], alpha: .8 * born, rim: [.45, .65, 1, .95], top: false,
    });
  }
}

// 쓰러진 좀비 (horde.js corpses): 살아 있을 때 뼈대 그대로 fallPose로 뒤로 넘어지고 끝에 옅어짐. 맞은 쪽(뒤)으로 넘어지게 얼굴 방향은 그대로
export function drawCorpse(r, g, K) {
  const B = r.parts; if (!B) return;
  const kind = g.kind || 'grunt', rig = rigFor(B, rigIdOf(r, g)) || RIGS.zombie; if (!B.ready(rig)) return;
  const t = g.corpseT || 0, fade = Math.max(0, Math.min(1, (.95 - t) / .3));
  const P = fallPose(g, t * (g.powerFly ? 2.6 : 1.6), false,   /* 활 센 한 방이면 확 자빠짐 */ zombiePose(g, r.clock, rig.temp ? TEMP_BASE.zombie : {}));
  const kindRig = rig !== RIGS.zombie, tint0 = kindRig ? (KIND_ART_TINT[kind] || ART_TINT) : KIND_TINT[kind] || KIND_TINT.grunt;
  B.add(rig, P, { x: g.x, y: 0, z: g.z, scale: K / 1.2, facing: g._face || 1, flash: g.flash > 0 ? .8 : 0, tint: [tint0[0] * .85, tint0[1] * .85, tint0[2] * .85], alpha: fade });
}

// ── 활·등 칼집 (2026-12-04): 주인공 뼈대와 같은 자세를 읽는 작은 뼈대. 그림은 tools/bow_art.py 가 코드로 그려 아래 BOW_SHEET 에 넣음 ──
const GEAR_BACK = ['bowBack', 'sheathFull', 'sheathEmpty'], GEAR_FRONT = ['bow0', 'bow1', 'bow2', 'arrow'];
let GEAR = null;
function gearRig(B) {
  if (!B) return null;
  if (!GEAR) {
    const parts = GEAR_RIG.parts, chain = [], seen = new Set();
    const visit = n => { if (seen.has(n)) return; const q = parts[n].parent; if (q) visit(q); seen.add(n); chain.push(n); };
    Object.keys(parts).forEach(visit);
    GEAR = { ...GEAR_RIG, id: 'heroGear', sheetId: 'heroGear', chain, order: GEAR_FRONT, temp: false };
  }
  if (!B.sheets.heroGear && !B.makers?.heroGear) B.lazy('heroGear', () => BOW_SHEET);
  return B.ready(GEAR) ? GEAR : null;
}
// 겨누는 목표가 화면에서 위·아래로 얼마나 기울었나(도) → 활 든 팔 각도. 당기는 거리(자세 px)도 넘김
function aimTilt(r, f) {
  f._gearPull = GEAR_RIG.pull / (GEAR_RIG.ref / 512);
  const t = f.bowAim, V = r.view; if (!t || !V) return;
  const dx = t.x - f.x, dz = t.z - f.z, sx = V[0] * dx + V[8] * dz, sy = V[1] * dx + V[9] * dz;
  f._bowE = Math.atan2(sy, Math.abs(sx) + 1e-6) * 180 / Math.PI;
}
export const GEAR_RIG = {"ref": 1254, "height": 2.7, "footY": 0.8939, "sheetSize": 1024, "parts": {"torso": {"at": [612.4, 749.3], "parent": null}, "armF_up": {"at": [537.9, 621.9], "parent": "torso"}, "armF_lo": {"at": [509.4, 672.2], "parent": "armF_up"}, "bowP": {"at": [465.7, 802.9], "parent": "armF_lo"}, "bow0": {"rect": [0, 40, 512, 440], "pivot": [256, 430], "at": [465.7, 802.9], "parent": "bowP", "sc": 1.15}, "bow1": {"rect": [512, 40, 512, 440], "pivot": [768, 430], "at": [465.7, 802.9], "parent": "bowP", "sc": 1.15}, "bow2": {"rect": [0, 552, 512, 440], "pivot": [256, 942], "at": [465.7, 802.9], "parent": "bowP", "sc": 1.15}, "arrow": {"rect": [512, 512, 48, 391], "pivot": [536, 520], "at": [465.7, 694.8], "parent": "bowP", "sc": 1.15}, "sheathFull": {"rect": [600, 520, 71, 457], "pivot": [635, 810], "at": [700, 690], "parent": "torso", "sc": 1.05}, "sheathEmpty": {"rect": [700, 649, 53, 328], "pivot": [726, 810], "at": [700, 690], "parent": "torso", "sc": 1.05}, "bowBack": {"rect": [0, 40, 512, 440], "pivot": [256, 430], "at": [710, 670], "parent": "torso", "sc": 1.035}}, "pull": 287.5};
export const BOW_SHEET = "./assets/x/a5599740faa0.png";
