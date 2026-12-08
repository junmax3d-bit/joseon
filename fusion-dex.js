// 합체 도감: 도전에서 한 번이라도 고른 합체 카드를 기기에 모아 둔다.
// - 처음 찾은 합체마다 엽전 DEX_REWARD.first, 도감을 다 모으면 한 번 DEX_REWARD.all
// - 저장 칸: profile.fusionDex (찾은 id 목록), profile.dexDone (다 모은 보상 받음)
// - 이 파일은 아무것도 import 하지 않는다 (progression.js ↔ run-cards.js 순환을 피하려고).
//   그래서 합체 id 목록을 여기에 따로 적고, 시험(tests/fusion-dex.mjs)이 run-cards.js FUSIONS와 같은지 확인한다.

export const DEX_IDS=['fireArrow','thunderArrow','arrowRain','shurikenStorm','sawDash','regenArmor','crossWave','executeHit','galeDash','netRipper','shockArmor'];   // 2026-12-06 불타는 기운(reactorHeart)은 토벌에 각성이 없어 못 만듦 → 도감에서 뺌 (11칸)
// 2026-12-06 총 합체(미사일 장승·미사일 폭풍·잭팟·각성 폭죽)는 총을 빼서 못 얻음 → 도감에서 뺌, 활·표창 합체 4장 넣음
export const DEX_REWARD={first:60,all:500};
// 단계 보상: 도감 n장을 채우면 한 번씩 (12장 = 예전 '다 모으면 500'과 같음)
export const DEX_MILES=[{n:3,coins:150},{n:6,coins:250},{n:9,coins:350},{n:DEX_IDS.length,coins:DEX_REWARD.all}];
export const nextMile=p=>DEX_MILES.find(m=>!(p.dexMiles||[]).includes(m.n))||null;

// 저장된 값 정리 (모르는 id·중복은 버림, 예전 저장엔 칸이 없으니 빈 목록)
export function cleanDex(p){
  const found=Array.isArray(p?.fusionDex)?DEX_IDS.filter(id=>p.fusionDex.includes(id)):[];
  const done=p?.dexDone===true&&found.length===DEX_IDS.length;
  // 받은 단계 보상 (예전 저장: 다 모아 500을 이미 받았으면 12장 단계는 받은 것으로)
  const miles=DEX_MILES.map(m=>m.n).filter(n=>Array.isArray(p?.dexMiles)&&p.dexMiles.includes(n)||n===DEX_IDS.length&&done);
  return {fusionDex:found,dexDone:done,dexMiles:miles};
}

// 판이 끝날 때 한 번 (progression.js award가 부름): 이번 판에 고른 합체를 도감에 넣고 엽전 보상
export function recordFusions(p,run){
  const got=[...new Set(run?.fused||[])].filter(id=>DEX_IDS.includes(id)&&!p.fusionDex.includes(id));
  p.fusionDex.push(...got);
  let coins=got.length*DEX_REWARD.first,all=false;const miles=[];p.dexMiles=p.dexMiles||[];
  for(const m of DEX_MILES)if(p.fusionDex.length>=m.n&&!p.dexMiles.includes(m.n)){p.dexMiles.push(m.n);coins+=m.coins;miles.push(m.n);}
  if(!p.dexDone&&p.fusionDex.length===DEX_IDS.length){p.dexDone=true;all=true;}
  p.coins+=coins;
  return got.length||miles.length?{found:got,coins,all,miles,total:p.fusionDex.length}:null;
}

export const dexCount=p=>(p.fusionDex||[]).length;
