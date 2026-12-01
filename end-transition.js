import {HORDE_STAGES} from './horde.js';
export const END_DURATION=2800;
export const END_DEAD=1300;   // 쓰러져 끝날 때 띠 시간 (앞에 1.5초 느린 쓰러짐 장면이 있어 합쳐 약 2.8초)
export const isCheckpoint=stage=>[4,9,14,19,23,29].includes(stage);
export function clearCondition(stage,goal=2){if(HORDE_STAGES[stage])return `검객 ${Math.ceil(HORDE_STAGES[stage].goal*.6)}대 베기`;return isCheckpoint(stage)?'우승 필수 · 공동 1위는 재도전':`${goal} KO · 상위 2위 또는 우승`;}
import {runOutcome} from './run.js';
export function progressOutcome(arena,clearGoal=2){if(arena.run){const o=runOutcome(arena);return {...o,checkpoint:false,rank:o.won?1:2};}if(arena.horde){const h=arena.horde,won=h.kills>=h.goal;return {won,passed:won||h.kills>=Math.ceil(h.goal*.6),checkpoint:false,rank:won?1:2};}const f=arena.fighters[0],best=Math.max(...arena.fighters.map(v=>v.score)),leaders=arena.fighters.filter(v=>v.score===best).length,checkpoint=arena.options.mode==='campaign'&&isCheckpoint(arena.options.stage),won=f.score>0&&f.score===best&&(!checkpoint||leaders===1),rank=1+arena.fighters.filter(v=>v.score>f.score).length,passed=won||(arena.options.mode==='campaign'&&!checkpoint&&rank<=2&&f.score>=clearGoal);return {won,passed,checkpoint,rank};}
export function celebrationOutcome(arena,clearGoal=2){const {won,passed,checkpoint}=progressOutcome(arena,clearGoal),cleared=arena.options.mode==='campaign'&&passed;return {won,cleared,kind:cleared?'clear':won?'win':'finish',title:cleared?(won?'우승 클리어!':'도전 클리어!'):won?'승리!':checkpoint?'관문 재도전':'경기 종료',cue:cleared&&won?'roundClear':cleared?'victory':won?'victory':'defeat'};}
export function matchOutcome(fighters){const sorted=[...fighters].sort((a,b)=>b.score-a.score||b.hp-a.hp),best=sorted[0].score,winners=sorted.filter(f=>f.score===best);return {sorted,best,title:winners.length>1?'공동 1위':sorted[0].id===0?'당신의 승리!':sorted[0].name+' 승리!',names:winners.map(f=>f.id===0?'나':f.name).join(' · ')};}
// Tracks physical inputs across the battle/result boundary, including held attack keys.
export class EndTransition {
 constructor(){this.held=new Set();this.active=false;this.approved=false;this.releasedAt=0;}
 begin(now,dur=END_DURATION){this.dur=dur;this.active=true;this.startedAt=now;this.releasedAt=now;this.approved=false;}
 enterResults(now){this.cancel(now);}
 reset(){this.active=false;this.approved=false;}
 ready(now){return this.active&&now-this.startedAt>=(this.dur||END_DURATION)&&this.held.size===0&&now-this.releasedAt>=300;}
 press(token,now){if(this.held.has(token))return;this.approved=this.active&&this.ready(now);this.held.add(token);}
 release(token,now){if(this.held.delete(token)&&this.active)this.releasedAt=now;}
 cancel(now){this.held.clear();this.releasedAt=now;this.approved=false;}
}

export function strategyReview(arena){const m=arena.metrics;if(m.hazardDamage>=30)return {title:'위험 구간에서 '+Math.round(m.hazardDamage)+' 피해를 받았습니다',text:'다음 판에는 황색 예고가 보이면 중앙 분출과 벽 톱니에서 먼저 벗어나세요. 기운 구슬 경쟁은 작동이 끝난 뒤 다시 시작하세요.'};if(m.enemyDamage>=40&&(m.weakHits||0)<2)return {title:'약점 공격 '+(m.weakHits||0)+'회 · 상대 공격 피해 '+Math.round(m.enemyDamage),text:'다음 판에는 붉은 강타 예고를 옆으로 피하고 노란 약점이 열릴 때 공격하세요. 약점 타격은 갑옷을 무시하고 1.5배 피해를 줍니다.'};const enemyTransforms=(m.transformCounts||[]).slice(1).reduce((a,b)=>a+b,0);if((m.enemyRepairRestored||0)>=10&&(m.repairDevicesBroken||0)===0)return {title:`상대가 치료 부적으로 ${Math.round(m.enemyRepairRestored)} HP 회복했습니다`,text:'다음 판에는 상대보다 치료 부적을 먼저 공격해 회복 거점을 없애보세요.'};if(enemyTransforms>0&&(m.coreInterrupts||0)===0)return {title:`상대 각성을 ${enemyTransforms}회 허용했습니다`,text:'기운 구슬 2개를 가진 상대를 상자 던지기나 강타로 견제하면 기운 구슬을 떨어뜨릴 수 있습니다.'};if(m.breachCoreClaims>0)return {title:`벽 깨기 뒤 기운 구슬을 ${m.breachCoreClaims}회 확보했습니다`,text:'다음 판에도 기운 구슬 출현 위치를 보고 벽을 베어 접근 경로를 만들어보세요.'};if(m.coreInterrupts>0)return {title:`각성 직전 기운 구슬을 ${m.coreInterrupts}회 떨어뜨렸습니다`,text:'기운 구슬 2개를 모은 상대를 먼저 견제하는 전략을 이어가세요.'};if(m.repairDevicesBroken>0)return {title:`상대 치료 부적을 ${m.repairDevicesBroken}개 깼습니다`,text:'회복 거점을 없앤 뒤 상대를 압박하는 전략을 이어가세요.'};return null;}
