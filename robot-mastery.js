// 숙련 보너스: 어떤 검객이든 LV 5 · 10 · 15에 닿으면, 그 검객 성격에 맞는 영구 보너스가 '모든 검객'에 붙는다.
// → 안 쓰던 검객도 키울 이유가 생김 (첫 검객이 버려지지 않게). 저장은 따로 없음: 검객 레벨에서 바로 계산.
// add 의 열쇠는 도전 출전 설정(run-meta.js runOptions) 숫자 이름 그대로.
import {ROSTER,robotLevel,evoName,robotOpen} from './progression.js';

export const MASTERY_LV=[5,10,15];
export const MASTERY={
 scout:[{text:'이동 +0.1',add:{speedBonus:.1}},{text:'방 회복 +2',add:{runRoomHeal:2}},{text:'이동 +0.15',add:{speedBonus:.15}}],
 heavy:[{text:'생명 +8',add:{hp:8}},{text:'받는 피해 −3%',add:{damageReduction:.03}},{text:'생명 +12',add:{hp:12}}],
 engineer:[{text:'방 회복 +2',add:{runRoomHeal:2}},{text:'시작 보호막 +10',add:{runStartShield:10}},{text:'생명 +10',add:{hp:10}}],
 striker:[{text:'공격 +1',add:{damageBonus:1}},{text:'치명타 +3%',add:{runCrit:.03}},{text:'공격 +2',add:{damageBonus:2}}],
 runner:[{text:'방 회복 +2',add:{runRoomHeal:2}},{text:'벤 좀비 엽전 +1',add:{runBolt:1}},{text:'생명 +10',add:{hp:10}}],
 sentinel:[{text:'생명 +8',add:{hp:8}},{text:'시작 보호막 +10',add:{runStartShield:10}},{text:'받는 피해 −3%',add:{damageReduction:.03}}],
};

// 검객 하나의 숙련 단계 (0~3)
export const masteryTier=(p,id)=>MASTERY_LV.filter(l=>robotLevel(p,id)>=l).length;
// 지금 켜진 보너스 목록 [{id,lv,text,add}]
export function masteryList(p){const out=[];for(const r of ROSTER){if(!robotOpen(p,r.id))continue;const t=masteryTier(p,r.id);(MASTERY[r.id]||[]).slice(0,t).forEach((m,i)=>out.push({id:r.id,lv:MASTERY_LV[i],...m}));}return out;}
// 켜진 보너스 합
export function masteryTotals(p){const t={};for(const m of masteryList(p))for(const [k,v] of Object.entries(m.add))t[k]=(t[k]||0)+v;return t;}
// 출전 설정에 더하기 (받는 피해 감소는 전체 한도 25% 그대로)
export function applyMastery(p,o){const t=masteryTotals(p);for(const [k,v] of Object.entries(t))o[k]=(o[k]||0)+v;if(o.damageReduction)o.damageReduction=Math.min(.25,o.damageReduction);return o;}
// 레벨이 from → to 로 오를 때 새로 켜진 보너스 (결과 화면 알림용)
export function masteryGained(id,from,to){return MASTERY_LV.map((lv,i)=>({lv,i})).filter(({lv})=>from<lv&&to>=lv).map(({lv,i})=>({id,lv,...MASTERY[id][i]}));}
// 그 검객의 다음 숙련 단계 (없으면 null)
export function nextMastery(p,id){const t=masteryTier(p,id);return t>=MASTERY_LV.length?null:{lv:MASTERY_LV[t],...MASTERY[id][t]};}
export const masteryLine=m=>`${evoName(m.id)} LV ${m.lv} → 모든 검객 ${m.text}`;
