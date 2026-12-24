// 전투력 계산(순수 함수만, import 없음 → run-meta.js와 power.js가 같이 씀)
// 계산: √(버티는 힘 × 때리는 힘) × 10 + 방 회복·특성 덤
export function powerOf(o){
  const shield=(o.runStartShield||0)*.5+(o.shieldInterval?o.shieldAmount*10/o.shieldInterval:0);
  const tank=(o.hp+shield)/(1-Math.min(.25,o.damageReduction||0));
  const hit=(14+(o.damageBonus||0))*(1+(o.runCrit||0)/2);
  const extra=(5+(o.runRoomHeal||0))*3+(o.runRoomShield||0)*2+(o.speedBonus||0)*20
    +(o.runStartCards?.length||0)*30+(o.runFirstRare?20:0)+(o.runBolt||0)*10+(o.runRerolls||0)*10+(o.runReach||0)*25+(o.runOverTime||0)*50+(o.inkPow||0)*100/* 붓 다듬기: 단계당 +3 */+(o.petCoreEvery?60/o.petCoreEvery:0);
  return Math.max(1,Math.round(Math.sqrt(Math.max(1,tank)*Math.max(1,hit))*10+extra));
}

// 전투력 우위: 내 전투력 ÷ 챕터 권장 전투력(ratio)에 따라 적 공격·체력을 바꿈 (2026-12-03부터 챕터 1도 — 처음 검객은 권장보다 약해 5번 방쯤에서 막히고, 대장간 강화로 풀림)
// - 권장보다 높으면 적이 약해지고, 모자라면 강해짐 → 대장간 강화가 확실히 도움이 되게
// - 숫자: dmg = ratio^-dmgPow (min~max), hp = ratio^-hpPow (min~max)
export const EDGE={from:0,dmgPow:1.3,dmgMin:.85,dmgMax:1.2,hpPow:.9,hpMin:.9,hpMax:1.12};   // 2026-11-29 밸런스: 권장보다 세도 덜 약해지게 (예전 공격 .62·체력 .72까지 내려감)
export function powerEdge(have,need,chapter=0){
  if(chapter<EDGE.from||!need)return {dmg:1,hp:1,ratio:1};
  const r=Math.max(.3,have/need),c=(v,a,b)=>Math.max(a,Math.min(b,v));
  return {ratio:r,dmg:c(r**-EDGE.dmgPow,EDGE.dmgMin,EDGE.dmgMax),hp:c(r**-EDGE.hpPow,EDGE.hpMin,EDGE.hpMax)};
}
