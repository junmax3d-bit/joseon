import {FRAMES,PETS,UPGRADES,pickedForm,evoName,robotLevel,robotTrainingCost,petLevel,petProgress,upgradeCost,ROBOT_PATHS,petText} from './progression.js';
// 성장 알림: 부적·특화 탭은 숨겼으므로 그 알림도 내지 않는다
import {milestones} from './growth.js';
export function growthReady(p){const id=pickedForm(p),n=p.robots?.[id]?.training||0;return {robots:n<3&&robotLevel(p)>=[3,6,9][n]&&p.coins>=robotTrainingCost(p)?[id]:[],upgrades:Object.keys(UPGRADES).filter(k=>p.upgrades[k]<UPGRADES[k].max&&p.coins>=upgradeCost(p,k)),pets:[].filter(t=>!p.pets.owned.includes(t.id)&&petProgress(p,t)>=t.goal).map(t=>t.id)};}
export function growthEvents(before,p){const events=[],add=(id,title,desc,target,subject,kind='unlock')=>events.push({id,title,desc,target,subject,kind});
if(p.level>before.level)add('level:'+p.level,'LEVEL UP · LV '+p.level,`LV ${before.level} → ${p.level} · 레벨업 보너스 +${(p.level-before.level)*15} 엽전`,'upgrade',p.frame,'level');
{const id=pickedForm(p),b=robotLevel(before,id),n=robotLevel(p,id),look=id;
 if(n>b)add(`robot:${id}:${n}`,evoName(look)+' · LV '+n,'경험치 성장 · 이동 능력 상승'+(Math.floor((n-1)/3)>Math.floor((b-1)/3)?' · 생명 상승':''),'robot',look,'robot');
 for(const l of [3,6,9])if(b<l&&n>=l)add(`training:${id}:${l}`,'단련 단계 개방',ROBOT_PATHS[id].desc+' · '+robotTrainingCost(p)+' 엽전 필요','upgrade',look);if(b<3&&n>=3)add('perk:'+id,'전용 기능 개방',ROBOT_PATHS[id].perk,'robot',look);}
for(const t of PETS){const owned=p.pets.owned.includes(t.id);if(owned&&!before.pets.owned.includes(t.id))add('pet:'+t.id,'새 동료 획득 · '+t.name,t.desc,'pets',t.id,'pet');const b=petLevel(before,t.id),n=petLevel(p,t.id);if(owned&&n>b)add(`pet-level:${t.id}:${n}`,t.name+' · LV '+n,petText(t.id,n),'pets',t.id,'pet');if(!owned&&petProgress(p,t)>=t.goal&&petProgress(before,t)<t.goal)add('pet-ready:'+t.id,'새 동료 획득 가능 · '+t.name,t.desc,'pets',t.id,'pet');}
for(const m of milestones)if(before.level<m.level&&p.level>=m.level)add('milestone:'+m.level,'영구 능력 강화',m.text,'upgrade');
return events;}
export function unseenGrowthEvents(before,p){const seen=new Set(p.growthEventsSeen||[]),events=growthEvents(before,p).filter(e=>!seen.has(e.id));p.growthEventsSeen=[...seen,...events.map(e=>e.id)].slice(-200);return events;}
export function nextLevelUnlock(p){const next=milestones.find(m=>m.level>p.level);return next?'다음 레벨 보상 · LV '+next.level+' · '+next.text:'레벨 보상 모두 획득 · 검객과 펫 성장에 도전하세요';}
