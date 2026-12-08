// 조선 검객 판 짜기: 좀비가 떼로 몰려오는 게임.
// - 방 1~2: 몇 마리씩 슬슬 → 갈수록 많아지고, 가끔 한쪽에서 "떼"가 한꺼번에 몰려옴
// - 5번 방: 중간 보스(정예), 10번 방: 보스 (보스 방에도 좀비가 계속 몰려옴)
// 숫자만 바꾸면 난이도가 바뀜.
//   n: 그 방 좀비 수 · alive: 한 번에 나와 있는 최대 수 · hp: 좀비 체력
//   gap: 한 마리씩 나오는 간격(초) · surge: [몇 초에, 몇 마리] 한쪽에서 한꺼번에 몰려오는 떼
//   charger: 그중 돌진 좀비 수 · mix: 그중 다른 종류 좀비 수 (shooter 돌팔매, bomber 풍선, carrier 보따리, netter 그물,
//     medic 약초, mole 땅굴, 'grunt:shield' 방패). 나머지는 보통 좀비
// 2026-12-03 밸런스(사용자 요청: 첫판은 5번 방쯤에서 쓰러지고, 대장간 강화 한두 번 뒤에 깨게)
//   hp: 예전 16→30 (2배 안 됨) → 16→45, dmg: 좀비 공격 배수 (5번 정예 방 1.3배, 9번 방 1.58배, 보스 방 1.3배)
// 2026-12-04 사용자 요청 '좀비가 한 방에 다 쓰러져 재미없음 → 수 30% 줄이고 체력 30% 올려 최소 두 번은 베게':
//   아래 표는 그대로 두고 run.js가 방을 만들 때 수(n·alive·surge·mix)×ROOM_COUNT, 체력×ROOM_HP. 떼 몰려오기 덤(WAVE.extra)도 10 → 7
export const ROOM_COUNT = .7, ROOM_HP = 1.82;   // 2026-12-05 사용자 「좀비 체력 40% 다 올려」: 1.3 → 1.82 (×1.4)
// 2026-12-04 사용자 요청: 일반 좀비(그냥 'grunt')만 수를 절반으로, 대신 체력 1.5배(enemies.js KINDS.grunt.hp). 동시 수·떼 크기도 줄어든 비율만큼, 엽전은 줄어든 만큼 한 마리당 늘림
export const GRUNT_COUNT = .5;
// 2026-12-05 사용자 「1방은 괜찮은데 2·3방부터 좀비 수가 지금보다 20%씩 점점 늘어야」: 방 번호마다 +20% (2방 1.2배, 3방 1.4배 …). 정예·보스 방은 그대로
export const ROOM_GROW = .2;
export const roomGrow = (room, c) => (c?.boss || c?.elite) ? 1 : 1 + ROOM_GROW * room;
// 2026-12-04 사용자 요청: 방마다 일반 좀비 수가 들쭉날쭉(6→11→17→18→12→26…45) → 방 번호대로 고르게 늘게 고정. 챕터 count 배수(chapters.js)를 곱함. 마지막(보스) 방은 적게
export const GRUNT_PLAN = [6, 7, 8, 9, 11, 11, 14, 15, 16, 9];   /* 2026-12-06 난이도 곡선: 4번 10→9 · 6번 12→11 */   // 2026-12-04 사용자 「좀비 수 줄이기」(활만 쓸 때): 약 30% 줄임 (전 8,10,12,14,16,18,20,22,24,12)
export const HORDE_ROOMS = [
  { n: 18,  alive: 14,  hp: 16, dmg: 1, gap: .5,  surge: [[8, 8]], mix: { shooter: 2, bomber: 1, firepot: 2 } },
  { n: 32,  alive: 24,  hp: 18, dmg: 1, gap: .4,  surge: [[6, 10], [16, 12]], mix: { shooter: 3, bomber: 3, carrier: 1, roller: 3, firepot: 3, sickler: 2 } },
  { n: 48,  alive: 36,  hp: 21, dmg: 1.05, gap: .32, surge: [[5, 14], [15, 16]], charger: 3, mix: { netter: 2, 'grunt:shield': 3, carrier: 1, roller: 3, shooter: 2, bomber: 2, firepot: 3, sickler: 3 } },
  { n: 66,  alive: 34,  hp: 24, dmg: 1, gap: .28, surge: [[5, 14], [14, 16], [23, 14]], charger: 3,   /* 2026-12-06 난이도 곡선: 4번 방이 벽 → 한꺼번에 덜, 덜 아프게 */ mix: { shooter: 3, bomber: 4, medic: 2, mole: 3, roller: 3, netter: 2, firepot: 3, sickler: 3, logger: 2 } },
  { n: 40,  alive: 32,  hp: 30, dmg: 1.3, gap: .3,  surge: [[6, 14]], elite: true, mix: { shooter: 3, 'grunt:shield': 3, bomber: 3 } },            // 중간 보스
  { n: 85,  alive: 52,  hp: 30, dmg: 1.2, gap: .24, surge: [[5, 18], [13, 20], [21, 18]], charger: 4,   /* 2026-12-06 난이도 곡선: 6번 방이 벽 → 한꺼번에 덜, 덜 아프게 */ mix: { shooter: 4, netter: 3, medic: 2, mole: 4, 'grunt:shield': 5, carrier: 1, roller: 3, sickler: 3, logger: 2, firepot: 3 } },
  { n: 105, alive: 80,  hp: 36, dmg: 1.4, gap: .2,  surge: [[3, 26], [11, 28], [19, 26]], charger: 8, mix: { shooter: 5, netter: 3, medic: 3, mole: 5, 'grunt:shield': 6, bomber: 6, carrier: 1, roller: 3, sickler: 4, logger: 2, firepot: 4 } },
  { n: 125, alive: 95,  hp: 40, dmg: 1.48, gap: .18, surge: [[3, 30], [10, 32], [17, 30], [24, 28]], charger: 10, mix: { shooter: 6, netter: 4, medic: 3, mole: 6, 'grunt:shield': 8, bomber: 8, carrier: 2, roller: 4, sickler: 4, logger: 3, firepot: 4 } },
  { n: 150, alive: 115, hp: 45, dmg: 1.58, gap: .16, surge: [[3, 36], [9, 38], [15, 36], [22, 34]], charger: 12, mix: { shooter: 8, netter: 4, medic: 4, mole: 6, 'grunt:shield': 10, bomber: 10, carrier: 2, roller: 4, sickler: 5, logger: 3, firepot: 5 } },
  { n: 60,  alive: 45,  hp: 30, dmg: 1.3, gap: .3,  surge: [[8, 20], [20, 20]], boss: true, mix: { shooter: 4, bomber: 4, 'grunt:shield': 4 } },     // 보스
];
// 떼가 한꺼번에 나올 때 퍼지는 폭(월드), 한 프레임에 최대 몇 마리씩 떨어뜨릴지(끊김 방지)
export const SURGE = { spread: 3.2, perFrame: 6 };
// 떼가 몰려온다 (2026-12-03, 돌파길에서만): 방의 마지막 떼는 경고(큰북·붉은 띠) warn초 뒤 앞길에서 extra마리 더 얹어 한꺼번에 쏟아짐 → 다 베면 엽전 bolts개
// 2026-12-04 사용자: 정해진 초에 떠서 타이밍·수가 안 맞음 → 방 좀비의 share만큼을 떼 몫으로 남겨 두고, 그 앞 좀비가 다 나오고 남은 게 calm마리 이하일 때(숨 돌릴 때) 경고 → 남겨 둔 떼가 한꺼번에. 떼 수 = 알림 숫자 그대로
export const WAVE = { on: true, warn: 1.8, extra: 0, share: .3, min: 5, calm: 3, bolts: 14, fromRoom: 1 };
// 무리 전체 최대 수 (폰에서도 버티게)
export const HORDE_CAP = 150;

// 총·미사일·장승처럼 조선 검객에 안 어울리는 것 빼기 (나중에 표창으로 바꿀 자리)
export const NO_GUNS = true;
export const GUN_CARDS = new Set(['shoulderMissile', 'scatterShot', 'turret', 'missileTurret', 'missileStorm', 'jackpot', 'overScatter']);
export const GUN_FOES = new Set([]);   // 돌팔매·그물·풍선·보따리는 조선 좀비 그림이 생겨서 다시 나옴 (08_좀비_종류)
export const GUN_BOSS_MOVES = new Set([]);   // 부채꼴·폭격은 보스마다 돌·도깨비불·거미줄·고드름·우박으로 바뀌어 다시 씀 (boss.js BOSS_TYPES)

// 방 구성 → 기존 run.js 방 표 모양으로
export function roomSpawn(c) {
  const out = {}, extra = { ...(c.mix || {}) };
  if (c.charger) extra.charger = c.charger;
  let rest = c.n;
  for (const [k, v] of Object.entries(extra)) { out[k] = v; rest -= v; }
  return { grunt: Math.max(0, rest), ...out };
}

// 좀비 죽을 때 효과 줄이기 (떼가 많으니 한 마리당 조금만)
export const DEATH_FX = { shards: 3, heavyShards: 5, burst: 4, shake: .06, hitstopHeavyOnly: true };
