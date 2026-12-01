import {FRAMES,PETS,progress,petProgress,PAINT_GOALS,levelXpNeed} from './progression.js';
import {MODULES} from './retention.js';
// 계정 레벨 보상: 도전에서 쓰는 작은 특성 (공격력을 크게 올리지 않음 → 좀비가 한 방에 안 부서짐)
// rerolls=카드 다시 뽑기, hp=최대 생명, roomHeal=방을 깰 때 회복, firstRare=첫 강화 카드 희귀 이상
export const milestones=[{level:16,text:'카드 다시 뽑기 +1',rerolls:1},{level:20,text:'생명 +10',hp:10},{level:24,text:'방을 깰 때 생명 +3',roomHeal:3},{level:30,text:'첫 강화 카드 희귀 이상',firstRare:true}];
export function growthOptions(o){for(const m of milestones)if(o.robotLevel>=m.level)o={...o,hp:o.hp+(m.hp||0),runRerolls:(o.runRerolls||0)+(m.rerolls||0),runRoomHeal:(o.runRoomHeal||0)+(m.roomHeal||0),runFirstRare:o.runFirstRare||!!m.firstRare};return o;}
const ROOMS='도전 방 누적 돌파';
export function goals(p){const n=progress(p);return [...PETS.map(t=>({id:'pet:'+t.id,name:t.name,desc:t.desc,value:Math.min(t.goal,petProgress(p,t)),max:t.goal,owned:p.pets.owned.includes(t.id),unit:t.condition})),...MODULES.map(m=>{const g=PAINT_GOALS[m.id];return {id:'paint:'+m.id,name:m.name+' 의복',desc:'전용 의복 · 획득 시 40 엽전',value:Math.min(g.max,g.value(p)),max:g.max,owned:(p.mastery[m.id]||0)>=3,unit:g.text};})];}
export function nextGoal(p,id){const all=goals(p);return all.find(g=>g.id===id&&!g.owned)||all.find(g=>!g.owned)||null;}
export function xpText(p){return p.level>=30?'최대 레벨 달성':`LV ${p.level+1}까지 ${Math.max(0,levelXpNeed(p.level)-p.xp)} XP · 레벨업 +15 엽전`;}
