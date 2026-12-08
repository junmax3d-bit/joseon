// 내 검객 4타 연속 베기 (간편 조작 · 각성 안 했을 때)
// 공격 버튼을 이어 누르거나 누르고 있으면 1 → 2 → 3 → 4타. 4타는 한 바퀴 도는 회오리 베기.
// 타가 끝나고 COMBO_GAP초 안에 다시 누르면 다음 타, 늦으면 1타부터. 4타 뒤에는 REST초 숨 고르기.
// dur: 한 타 전체 시간, hit: 칼이 닿는 때, range: 베는 거리, knock: 좀비 밀어내기, step: 앞으로 내딛는 힘
// stop: 맞는 순간 화면 멈춤(초), shake: 화면 흔들림, text: 맞았을 때 머리 위 글자
// 2026-12-04 사용자 요청: 벨 때 좀비 쪽으로 자석처럼 끌려가지 않게 → 내딛기(step) 모두 0, 제자리에서 벰
export const HERO_COMBO = [
  { dur: .30, hit: .09, range: 2.3, knock: 3.5, step: 0, stop: .035, shake: .05, text: '' },
  { dur: .30, hit: .09, range: 2.3, knock: 4.5, step: 0, stop: .045, shake: .07, text: '2연격' },
  { dur: .40, hit: .16, range: 2.7, knock: 8, step: 0, stop: .07, shake: .12, text: '3연격' },
  { dur: .58, hit: .22, range: 2.4, knock: 12, step: 0, stop: .12, shake: .24, text: '회오리 베기!' },
];
// 2026-12-03 사용자 요청 '회오리가 주변 좀비를 너무 많이 죽임 → 절반으로': 4타 거리 3.3→2.4, 피해 30→24(dash-heat.js PUNCH) → 한 번에 잡는 수 약 3.0→1.6마리(로봇 시험)
export const COMBO_GAP = .42, REST = .28, HERO_HITS = 4;
// 각성 중에도 같은 4타 연속 베기 (칼이 커져서 베는 거리 OVER_REACH배)
export const heroCombo = (a, f) => f.id === 0 && a.simple;
export const OVER_REACH = 1.35, OVER_SWORD = 1.9;   // 각성: 베는 거리 배율, 칼 그림 크기 배율
export const comboOf = n => HERO_COMBO[Math.max(1, Math.min(HERO_HITS, n || 1)) - 1];
// 회오리(4타) 동안 몸이 한 바퀴 돎: 0 → 1
export const whirlT = f => f.combo === HERO_HITS && f.attack > 0 ? 1 - f.attack / (f.attackDuration || 1) : 0;
