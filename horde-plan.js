// 조선 검객 판 짜기: 좀비가 떼로 몰려오는 게임.
// - 방 1~2: 몇 마리씩 슬슬 → 갈수록 많아지고, 가끔 한쪽에서 "떼"가 한꺼번에 몰려옴
// - 5번 방: 중간 보스(정예), 10번 방: 보스 (보스 방에도 좀비가 계속 몰려옴)
// 숫자만 바꾸면 난이도가 바뀜.
//   n: 그 방 좀비 수 · alive: 한 번에 나와 있는 최대 수 · hp: 좀비 체력
//   gap: 한 마리씩 나오는 간격(초) · surge: [몇 초에, 몇 마리] 한쪽에서 한꺼번에 몰려오는 떼
//   charger: 그중 돌진 좀비 수 · mix: 그중 다른 종류 좀비 수 (shooter 돌팔매, bomber 풍선, carrier 보따리, netter 그물,
//     medic 약초, mole 땅굴, 'grunt:shield' 방패). 나머지는 보통 좀비
export const HORDE_ROOMS = [
  { n: 18,  alive: 14,  hp: 16, gap: .5,  surge: [[8, 8]], mix: { shooter: 2 } },
  { n: 32,  alive: 24,  hp: 18, gap: .4,  surge: [[6, 10], [16, 12]], mix: { shooter: 3, bomber: 3, carrier: 1 } },
  { n: 48,  alive: 36,  hp: 20, gap: .32, surge: [[5, 14], [15, 16]], charger: 3, mix: { netter: 2, 'grunt:shield': 3, carrier: 1 } },
  { n: 66,  alive: 50,  hp: 22, gap: .26, surge: [[4, 18], [13, 20], [22, 16]], charger: 5, mix: { shooter: 3, bomber: 4, medic: 2, mole: 3 } },
  { n: 40,  alive: 32,  hp: 22, gap: .3,  surge: [[6, 14]], elite: true, mix: { shooter: 3, 'grunt:shield': 3, bomber: 3 } },            // 중간 보스
  { n: 85,  alive: 65,  hp: 24, gap: .22, surge: [[4, 22], [12, 24], [20, 22]], charger: 6, mix: { shooter: 4, netter: 3, medic: 2, mole: 4, 'grunt:shield': 5, carrier: 1 } },
  { n: 105, alive: 80,  hp: 26, gap: .2,  surge: [[3, 26], [11, 28], [19, 26]], charger: 8, mix: { shooter: 5, netter: 3, medic: 3, mole: 5, 'grunt:shield': 6, bomber: 6, carrier: 1 } },
  { n: 125, alive: 95,  hp: 28, gap: .18, surge: [[3, 30], [10, 32], [17, 30], [24, 28]], charger: 10, mix: { shooter: 6, netter: 4, medic: 3, mole: 6, 'grunt:shield': 8, bomber: 8, carrier: 2 } },
  { n: 150, alive: 115, hp: 30, gap: .16, surge: [[3, 36], [9, 38], [15, 36], [22, 34]], charger: 12, mix: { shooter: 8, netter: 4, medic: 4, mole: 6, 'grunt:shield': 10, bomber: 10, carrier: 2 } },
  { n: 60,  alive: 45,  hp: 26, gap: .3,  surge: [[8, 20], [20, 20]], boss: true, mix: { shooter: 4, bomber: 4, 'grunt:shield': 4 } },     // 보스
];
// 떼가 한꺼번에 나올 때 퍼지는 폭(월드), 한 프레임에 최대 몇 마리씩 떨어뜨릴지(끊김 방지)
export const SURGE = { spread: 3.2, perFrame: 6 };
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
