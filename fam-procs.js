// 스킬(카드 계열)이 일한 기록: 언제 터졌는지(왼쪽 배지 번쩍임) + 이번 판에 낸 피해·회복(일시정지·결과 화면)
// 카드 효과 코드(run-cards.js·shots.js·horde.js)가 famHit를 부르고, game.js가 famPings를 보고 배지를 번쩍이게 한다.
// 숫자는 '카드 효과가 직접 낸 것'만 셈: 폭발·칼바람·발사체·장승·치명타/관통으로 더 들어간 피해, 카드 회복.
// (기본 공격력 +4 같은 늘 켜진 효과는 셈하지 않음)
import {CARDS,FAMILIES,PAIRS} from './run-cards.js';

// 숫자만 고치면 됨 ↓
export const FAM_FX={
  gap:400,     // 같은 배지가 다시 번쩍이기까지 최소 간격 (ms) → 정신없지 않게
  bigMs:900,   // 세트 3·5 켜질 때 크게 번쩍이는 시간 (ms)
  topN:5,      // 화면에 보여 줄 계열 수
};

// 카드 → 계열 (합체 카드는 계열이 없어서 첫 재료 카드의 계열을 따름)
export function cardFam(id){const c=CARDS[id];if(!c)return null;return c.fam||(c.from?CARDS[c.from[0]]?.fam:null)||null;}

// 기록 하나: fam = 'blade' 같은 계열 또는 'pair:gunner' 같은 짝 보너스
export function famHit(a,fam,amount=0,kind='dmg'){
  if(!a?.run||!fam)return;
  const S=a.run.famStats||(a.run.famStats={}),s=S[fam]||(S[fam]={dmg:0,heal:0,procs:0});
  if(kind==='heal'||kind==='dmg')s[kind]+=Math.max(0,amount);else s[kind]=(s[kind]||0)+Math.max(0,amount); // block·cool·bolt
  s.procs++;
  const P=a.famPings||(a.famPings={});P[fam]=(P[fam]||0)+1;
}
// 세트 3·5가 켜지는 순간 (배지 크게 번쩍)
export function famBig(a,fam){if(!a||!fam)return;const B=a.famBigs||(a.famBigs={});B[fam]=(B[fam]||0)+1;}

// 이 안에서 들어간 피해는 fam 계열 것으로 셈 (폭발·칼바람 같은 카드 효과를 감쌀 때)
export function withFam(a,fam,fn){const prev=a.dmgFam;a.dmgFam=fam;try{return fn();}finally{a.dmgFam=prev;}}

// hurtGrunt가 부름: base = 원래 피해, hit = 카드 배율이 붙은 실제 피해
export function tallyHit(a,base,hit){
  if(!a?.run)return;
  if(a.dmgFam)famHit(a,a.dmgFam,hit);
  else famHit(a,'blade',hit); // 2026-12-06: 계열 없는 피해 = 자동 칼 베기. 예전엔 치명타로 더 들어간 몫만 세어 「검술 피해 7 · 활 217」처럼 칼이 거의 일 안 하는 것처럼 보였음
}

// 일시정지·결과 화면용: 많이 일한 순서 [{fam,name,color,dmg,heal}]
export function famReport(a){
  const S=a?.run?.famStats||{};
  return Object.entries(S).map(([fam,s])=>{
    const pair=fam.startsWith('pair:')?PAIRS[fam.slice(5)]:null,F=pair?null:FAMILIES[fam];
    return {fam,name:pair?pair.name:F?.name||fam,color:pair?'#ffe27a':F?.color||'#cfd8e0',dmg:Math.round(s.dmg),heal:Math.round(s.heal)};
  }).filter(r=>r.dmg>0||r.heal>0).sort((x,y)=>(y.dmg+y.heal)-(x.dmg+x.heal)).slice(0,FAM_FX.topN);
}

export function famReportHtml(a){
  const rows=famReport(a);if(!rows.length)return '';
  const top=Math.max(...rows.map(r=>r.dmg+r.heal),1);
  return `<div class="famReport"><b class="frHead">이번 판 스킬 활약</b>${rows.map((r,i)=>`<div class="frRow${i===0?' best':''}" style="--fc:${r.color};--w:${Math.max(6,Math.round((r.dmg+r.heal)/top*100))}%"><span class="frName">${r.name}</span><i class="frBar"></i><span class="frNum">${r.dmg?`피해 ${r.dmg.toLocaleString()}`:''}${r.dmg&&r.heal?' · ':''}${r.heal?`회복 ${r.heal.toLocaleString()}`:''}</span></div>`).join('')}</div>`;
}
