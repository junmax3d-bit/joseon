// Device-local replay goals. No paid skips, streak penalties, or network dependency.
export const MODULES=[
 {id:'pulse',name:'임팩트 기운 구슬',tag:'강타 특화',desc:'3번째 강타 피해 +8 · 최대 체력 −10',hp:-10,finisherBonus:8,color:0xf5ae66},
 {id:'scrap',name:'만들기 키트',tag:'부적 특화',desc:'재료 1개로 시작 · 부적 +6초 · 타격 −2',parts:1,turret:6,damage:-2,color:0xffd666},
 {id:'flux',name:'고속 기운 병',tag:'각성 특화',desc:'기운 구슬 3개로 각성 · 지속 10초 · 체력 −10',hp:-10,cells:3,duration:10,color:0x69e8d3},
 {id:'guard',name:'중갑옷 패널',tag:'생존 특화',desc:'최대 체력 +25 · 이동 속도 −0.4',hp:25,speed:-.4,color:0x9caee2},
 {id:'repair',name:'회수 술법',tag:'회복 특화',desc:'재료 수집 시 체력 +8 · 타격 −1',heal:8,damage:-1,color:0x95dc87},
 {id:'drive',name:'경량 구동계',tag:'기동 특화',desc:'이동 속도 +0.7 · 최대 체력 −15',hp:-15,speed:.7,color:0xd99cec}
];
export const MODULE_UNLOCKS={pulse:1,scrap:2,flux:3,guard:5,repair:7,drive:9};
export function availableModules(profile){const n=profile.stars.filter(Boolean).length;return MODULES.filter(m=>n>=MODULE_UNLOCKS[m.id]);}
export const EVOLUTION_LEVELS=[1,4,8,12];
const EVOLUTIONS={
 pulse:[['강타 피해 +12',{finisherBonus:12}],['강타로 인접 벽 최대 3개 연쇄 깨기',{wallChain:3}],['강타 범위 +0.5 · 피해 +16',{finisherRange:.5,finisherBonus:16}]],
 scrap:[['부적 던지기 간격 0.75초',{turretRate:.75}],['부적 만들기 시 생명 +12',{craftHeal:12}],['부적 던지기 간격 0.6초',{turretRate:.6}]],
 flux:[['각성 지속 11초',{duration:11}],['기운 병 수집 시 생명 +5',{coreHeal:5}],['각성 지속 12초 · 각성 시 보호막 15',{duration:12,transformShield:15}]],
 guard:[['받는 피해 8% 감소',{damageReduction:.08}],['12초마다 보호막 10 재충전',{shieldInterval:12,shieldAmount:10}],['받는 피해 12% 감소 · 보호막 15',{damageReduction:.12,shieldAmount:15}]],
 repair:[['재료 회복 +12',{heal:12}],['초과 회복을 보호막으로 저장 · 최대 15',{overhealShield:15}],['재료 회복 +16 · 보호막 최대 25',{heal:16,overhealShield:25}]],
 drive:[['이동 속도 +1.0',{speed:1}],['강타 피해 +6',{finisherBonus:6}],['이동 속도 +1.2 · 강타 피해 +10',{speed:1.2,finisherBonus:10}]]
};
export function evolvedModule(id,level=1){const base=MODULES.find(m=>m.id===id);if(!base)return null;const tier=EVOLUTION_LEVELS.filter(l=>level>=l).length;let m={...base,tier};const active=[];for(let i=0;i<tier-1;i++){Object.assign(m,EVOLUTIONS[id][i][1]);active.push(EVOLUTIONS[id][i][0]);}const descriptions={pulse:'3번째 강타 피해 +'+m.finisherBonus+' · 최대 체력 −10'+(m.wallChain?' · 인접 벽 최대 '+m.wallChain+'개 연쇄 깨기':'')+(m.finisherRange?' · 강타 범위 +0.5':''),scrap:'재료 1개로 시작 · 부적 +6초 · 타격 −2'+(m.turretRate?' · 던지기 '+m.turretRate+'초 간격':'')+(m.craftHeal?' · 만들기 시 생명 +12':''),flux:'기운 구슬 3개로 각성 · 지속 '+m.duration+'초 · 체력 −10'+(m.coreHeal?' · 기운 병 회복 +5':'')+(m.transformShield?' · 각성 보호막 15':''),guard:base.desc+(m.damageReduction?' · 피해 '+Math.round(m.damageReduction*100)+'% 감소':'')+(m.shieldInterval?' · 12초마다 보호막 '+m.shieldAmount:''),repair:'재료 수집 시 체력 +'+m.heal+' · 타격 −1'+(m.overhealShield?' · 초과 회복 보호막 최대 '+m.overhealShield:''),drive:'이동 속도 +'+m.speed+' · 최대 체력 −15'+(m.finisherBonus?' · 강타 피해 +'+m.finisherBonus:'')};m.desc=descriptions[id];m.next=tier<4?'LV '+EVOLUTION_LEVELS[tier]+' · '+EVOLUTIONS[id][tier-1][0]:'최종 진화 완료';return m;}
export function evolutionUnlocks(before,after){return EVOLUTION_LEVELS.slice(1).filter(l=>before<l&&after>=l);}
export function offers(profile,stage){const offset=(profile.matches+stage*2)%MODULES.length;return [0,1,3].map(i=>evolvedModule(MODULES[(offset+i)%MODULES.length].id,profile.level));}
export function equip(options,id,paint='standard'){const m=evolvedModule(id,options.robotLevel||1);return {...options,module:m?.id||'standard',moduleTier:m?.tier||0,paint,wallChain:m?.wallChain||0,finisherRange:m?.finisherRange||0,turretRate:m?.turretRate||.9,craftHeal:m?.craftHeal||0,coreHeal:m?.coreHeal||0,transformShield:m?.transformShield||0,damageReduction:m?.damageReduction||0,shieldInterval:m?.shieldInterval||0,shieldAmount:m?.shieldAmount||0,overhealShield:m?.overhealShield||0,jumpEvade:m?.jumpEvade||0,jumpCooldown:m?.jumpCooldown||0,evadeFinisher:m?.evadeFinisher||0,hp:options.hp+(m?.hp||0),damageBonus:options.damageBonus+(m?.damage||0),speedBonus:options.speedBonus+(m?.speed||0),turretBonus:options.turretBonus+(m?.turret||0),startParts:m?.parts||0,playerCells:3,playerDuration:(m?.duration||8)+(options.petDuration||0),finisherBonus:m?.finisherBonus||0,partHeal:m?.heal||0};}
export function dayKey(date=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);}
export function contracts(profile,date=new Date()){
 const day=dayKey(date),rotation=Math.floor(Date.parse(day+'T00:00:00+09:00')/86400000)%3;
 if(!profile.daily||profile.daily.day!==day)profile.daily={day,progress:[0,0,0],claimed:[false,false,false],complete:false};
 return [{id:'kos',title:'누적 5 KO',goal:5},{id:'matches',title:'경기 2회 완료',goal:2},[{id:'crafts',title:'부적 2회 만들기',goal:2},{id:'throws',title:'상자 3회 던지기',goal:3},{id:'finishers',title:'강타 3회 적중',goal:3}][rotation]].map((t,i)=>({...t,value:Math.min(t.goal,profile.daily.progress[i]||0),claimed:!!profile.daily.claimed[i]}));
}
export function awardLoop(profile,arena,reward,date=new Date()){
 const tasks=contracts(profile,date);let bonus=0,completed=[];
 for(let i=0;i<3;i++){const t=tasks[i],amount=t.id==='matches'?1:t.id==='kos'?arena.fighters[0].score:arena.metrics[t.id]||0;profile.daily.progress[i]=Math.min(t.goal,(profile.daily.progress[i]||0)+amount);if(!profile.daily.claimed[i]&&profile.daily.progress[i]>=t.goal){profile.daily.claimed[i]=true;bonus+=30;completed.push(t.title);}}
 if(profile.daily.claimed.every(Boolean)&&!profile.daily.complete){profile.daily.complete=true;bonus+=30;completed.push('오늘의 의뢰 모두 완료');}
 let mastery=null;const module=MODULES.find(m=>m.id===arena.options.module);
 if(module&&reward.passed){const previous=profile.mastery[module.id]||0;profile.mastery[module.id]=Math.min(3,previous+1);mastery={name:module.name,value:profile.mastery[module.id],unlocked:previous<3&&profile.mastery[module.id]===3};if(mastery.unlocked)bonus+=40;}
 profile.coins+=bonus;return {bonus,completed,mastery};
}
export const painted=profile=>MODULES.filter(m=>(profile.mastery[m.id]||0)>=3);
