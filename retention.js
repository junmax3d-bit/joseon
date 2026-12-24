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
// 2026-12-06 출시 준비: 오늘의 의뢰를 칼 게임에 맞게 (예전 로봇 경기 의뢰 「KO·상자 던지기」 → 좀비 베기·방 깨기·일필휘지)
export const QUEST_COIN=100;
// 2026-12-24 오늘의 글자: 날마다 바뀌는 한글 비급 하나를 토벌에서 붓으로 쓰면 상자. 의뢰를 모두 끝내도 상자
export const QUEST_CHEST=1,JAMO_DAY=['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ'],JAMO_CHEST=0;
export const todayJamo=(date=new Date())=>JAMO_DAY[Math.floor(Date.parse(dayKey(date)+'T00:00:00+09:00')/86400000)%JAMO_DAY.length];
export const questGifts=p=>p.daily?.gifts||[];
export function takeQuestGift(p){const g=questGifts(p);if(!g.length)return null;const t=g[0];p.daily.gifts=g.slice(1);return {chest:t};}
export function contracts(profile,date=new Date()){
 const day=dayKey(date),rotation=Math.floor(Date.parse(day+'T00:00:00+09:00')/86400000)%3;
 if(!profile.daily||profile.daily.day!==day||profile.daily.v!==2)profile.daily={v:2,day,progress:[0,0,0],claimed:[false,false,false],complete:false,jamo:false,gifts:[...(profile.daily?.gifts||[])]};/* v2: 예전 로봇 의뢰 진행은 버림 */
 return [{id:'kills',title:'좀비 150마리 베기',goal:150},{id:'rooms',title:'방 8개 깨기',goal:8},[{id:'ink',title:'일필휘지 5번 긋기',goal:5},{id:'bolts',title:'엽전 1,000닢 줍기',goal:1000},{id:'runs',title:'토벌 2번 떠나기',goal:2}][rotation]].map((t,i)=>({...t,value:Math.min(t.goal,profile.daily.progress[i]||0),claimed:!!profile.daily.claimed[i]}));
}
const questAmount=(id,a)=>id==='kills'?(a.horde?.kills||0):id==='rooms'?(a.run?.cleared||0):id==='ink'?(a.metrics?.inkStrokes||0):id==='bolts'?(a.boltsPicked||0):id==='runs'?1:0;
export function awardLoop(profile,arena,reward,date=new Date()){
 const tasks=contracts(profile,date);let bonus=0,completed=[];
 if(arena.run)for(let i=0;i<3;i++){const t=tasks[i];profile.daily.progress[i]=Math.min(t.goal,(profile.daily.progress[i]||0)+questAmount(t.id,arena));if(!profile.daily.claimed[i]&&profile.daily.progress[i]>=t.goal){profile.daily.claimed[i]=true;bonus+=QUEST_COIN;completed.push(t.title);}}
 if(profile.daily.claimed.every(Boolean)&&!profile.daily.complete){profile.daily.complete=true;profile.daily.gifts=[...questGifts(profile),QUEST_CHEST];completed.push('오늘의 의뢰 모두 완료');}
 if(arena.run&&!profile.daily.jamo&&(arena.metrics?.jamo?.[todayJamo(date)]||0)>0){profile.daily.jamo=true;profile.daily.gifts=[...questGifts(profile),JAMO_CHEST];completed.push(`오늘의 글자 「${todayJamo(date)}」`);}
 let mastery=null;const module=MODULES.find(m=>m.id===arena.options.module);
 if(module&&reward.passed){const previous=profile.mastery[module.id]||0;profile.mastery[module.id]=Math.min(3,previous+1);mastery={name:module.name,value:profile.mastery[module.id],unlocked:previous<3&&profile.mastery[module.id]===3};if(mastery.unlocked)bonus+=40;}
 profile.coins+=bonus;return {bonus,completed,mastery};
}
// ── 출석 보상 (2026-12-06 출시 준비): 하루 한 번, 7일을 돌면 다시 1일. 빠진 날이 있어도 벌 없이 이어서 받음
// 보상: coins 엽전 · chest 상자 등급(0 나무 · 1 청동 · 2 황금, gear.js openChests)
export const ATTEND=[{coins:300},{coins:400},{chest:0},{coins:600},{chest:1},{coins:800},{chest:2,coins:500}];
export const attendReady=(p,date=new Date())=>(p.attend?.day||'')!==dayKey(date);
export const attendIndex=p=>(p.attend?.n||0)%ATTEND.length;   // 다음에 받을 칸 (0~6)
export function claimAttend(p,date=new Date()){if(!attendReady(p,date))return null;const i=attendIndex(p),r=ATTEND[i];p.attend={day:dayKey(date),n:(p.attend?.n||0)+1};return {...r,day:i+1};}
export function cleanAttend(a){const n=Number.isInteger(a?.n)?Math.max(0,Math.min(100000,a.n)):0,day=typeof a?.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(a.day)?a.day:'';return {day,n};}
// ── 우편함 (2026-12-06 출시 준비): 서버가 없어 업데이트에 편지를 넣어 보냄. 한 번 받은 편지 id는 p.mail에 남음
// 새 선물을 보내려면 아래에 {id,title,body,coins,chest,from,until} 한 줄 추가 → 빌드 (id는 절대 바꾸지 말 것)
export const MAIL=[
 {id:'welcome',title:'검객님, 어서 오세요!',body:'좀비 떼가 조선을 덮쳤어요. 이 엽전과 상자로 칼을 벼리고 길을 떠나세요.',coins:500,chest:0},
 {id:'launch',title:'출시 기념 선물',body:'조선 검객 vs 좀비를 찾아 주셔서 고마워요. 작은 선물을 보내요.',coins:1000,chest:1,until:'2027-03-31'},
];
const mailLive=(m,date)=>{const d=dayKey(date);return (!m.from||d>=m.from)&&(!m.until||d<=m.until);};
export function mailbox(p,date=new Date()){const got=p.mail||[];return MAIL.filter(m=>mailLive(m,date)&&!got.includes(m.id));}
export function claimMail(p,id,date=new Date()){const m=mailbox(p,date).find(x=>x.id===id);if(!m)return null;p.mail=[...(p.mail||[]),m.id];return m;}
export const cleanMail=m=>Array.isArray(m)?[...new Set(m.filter(x=>typeof x==='string'&&x.length<40))].slice(-200):[];
export const painted=profile=>MODULES.filter(m=>(profile.mastery[m.id]||0)>=3);
