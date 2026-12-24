import { cleanOutfits } from './outfits.js';
import { cleanAttend, cleanMail } from './retention.js';
import { cleanGear, gearTotals, openChests, firstGearGift } from './gear.js';   // 장비 6칸   // 도포(도색) 산 목록
import {cleanStory} from './story.js';
import {campaignPlayerCount} from './enemy-themes.js';
import {progressOutcome} from './end-transition.js';
import {cleanAdState} from './ad-rewards.js';
import {campaignChallenge,campaignZone} from './campaign-growth.js';
import {themeForStage} from './stage-themes.js';
import {deviceLoadout,cleanDeviceLoadouts} from './device-loadout.js';
import {cleanChapters,finishChapter,chapterOf} from './chapters.js';
import {cleanDex,recordFusions} from './fusion-dex.js';
// 검객 6종. hp·damage·speed는 모든 모드 공통 기본 능력, run은 도전(로그라이트) 시작 특성 (run-meta.js가 읽음)
// run: cards=시작 카드, startShield=시작 보호막, damageReduction=받는 피해 감소, shieldInterval/shieldAmount=주기 보호막, firstRare=첫 카드 희귀 이상, bolt=벤 좀비 엽전 +
export const FRAMES=[
 {id:'scout',good:'보스 공격을 피하며 싸우기 좋아요 · 처음 쓰기 쉬움',name:'검객',role:'기동형',trait:'과열 짧음 · 대시 멀리',desc:'과열 −15% · 대시 멀리 · 이동 +0.5',unlock:0,hp:0,damage:0,speed:.5,craft:0,run:{}},
 {id:'heavy',good:'맞으면서 버텨요 · 용광로·단전처럼 아픈 챕터',name:'불워크',role:'중갑옷형',trait:'시작 보호막 40 · 받는 피해 −10%',desc:'시작 보호막 40 · 받는 피해 −10% · 생명 +20 · 느림',unlock:3,price:120,hp:20,damage:0,speed:-.35,craft:0,run:{startShield:40,damageReduction:.1}},
 {id:'engineer',good:'멀리서 칼날파로 무리를 정리 · 적이 많은 챕터',name:'검객',role:'던지기형',trait:'칼날파를 들고 시작',desc:'칼날파를 들고 시작 · 대시하면 칼날 발사 · 타격 −1',unlock:6,price:180,hp:-5,damage:-1,speed:0,craft:0,run:{cards:['bladeWave']}},
 {id:'striker',good:'보스를 빨리 녹여요 · 보스가 단단한 뒤 챕터',name:'브레이커',role:'타격형',trait:'첫 강화 카드 희귀 이상 · 공격 +2',desc:'첫 강화 카드 희귀 이상 · 공격 +2 · 생명 −10',unlock:9,price:250,hp:-10,damage:2,speed:-.1,craft:0,run:{firstRare:true}},
 {id:'runner',good:'엽전을 많이 모아요 · 강화 엽전 모으기',name:'벡터',role:'고속형',trait:'아주 빠름 · 벤 좀비 엽전 +1',desc:'이동 +0.9 · 벤 좀비 엽전 +1 · 생명 −10',unlock:12,price:250,hp:-10,damage:0,speed:.9,craft:0,run:{bolt:1}},
 {id:'sentinel',good:'보호막으로 오래 버텨요 · 마지막 단전',name:'바스티온',role:'방어형',trait:'생명 +30 · 12초마다 보호막 12',desc:'생명 +30 · 12초마다 보호막 12 · 타격 −1 · 느림',unlock:16,price:320,hp:30,damage:-1,speed:-.45,craft:0,run:{shieldInterval:12,shieldAmount:12}}
];
// 검객 6대: 처음엔 3대만 열려 있고(나머지 3대는 챕터 1·2·3 보스 보상), 홈(경기 화면)에서 하나를 골라 토벌한다(profile.frame).
// 검객마다 특기가 다르고, 레벨(숙련)·경험치·단련도 검객마다 따로 쌓인다 → 나한테 맞는 검객을 찾아 키우는 구조.
// (구조는 쉽게: 진화 없이 고르기만 — 처음 들어가면 4대를 보여 주고 고르게 하자는 의견)
// 5·6번째 벡터·바스티온은 처음엔 잠겨 있고, unlock 번째 챕터 보스를 처음 깨면 열린다 (새로 하는 분이 고를 게 많지 않게)
// add: 그 검객만의 능력 · role: 성격 · short: 한 줄 하는 법 · perk: 특기 설명
export const ROSTER=[
 {id:'scout',role:'조선 검객',short:'빠르게 치고 빠지기',perk:'자동 칼 베기 · 이동 +0.6',add:{speed:.6,dashRate:.8,lunge:1.15}},
];
// 열렸는지: 처음엔 3대(검객·불워크·검객)만. 브레이커는 챕터 1, 벡터는 챕터 2, 바스티온은 챕터 3 보스를 한 번 깨면 열림 (토벌 칸 윗줄 3대 열림 · 아랫줄 3대 잠김)
// kept: 예전부터 쓰던 검객(경험치가 있으면) 업데이트해도 안 잠김 — 저장 지키기
export const robotOpen=(p,id)=>{const r=ROSTER.find(x=>x.id===id);return !!r&&(!r.unlock||(p?.chapter?.clears?.[r.unlock-1]||0)>0||!!r.kept&&(p?.robots?.[id]?.xp||0)>0);};
export const unlockText=id=>{const r=ROSTER.find(x=>x.id===id);return r?.unlock?`챕터 ${r.unlock} 보스를 깨면 열려요`:'';};
// 이번 판에 새로 열린 검객 (챕터 보스 첫 격파로 다음 챕터가 열릴 때)
export const robotsOpenedBy=res=>res?.opened!=null?ROSTER.filter(r=>r.unlock===res.opened):[];
export const MY_ROBOT='scout';   // 처음 골라져 있는 검객
// 예전 이름(진화) 그대로 쓰는 곳을 위해: 모두 LV 1부터 열림
export const EVOLUTION=ROSTER.map(r=>({...r,lv:1,gift:r.perk}));
export const isRoster=id=>ROSTER.some(r=>r.id===id);
export const pickedForm=p=>isRoster(p?.frame)&&robotOpen(p,p.frame)?p.frame:MY_ROBOT;
export function pickForm(p,id){if(!isRoster(id)||!robotOpen(p,id))return false;p.frame=id;return true;}
export const evoOf=id=>ROSTER.find(r=>r.id===id)||ROSTER[0];
export const evoStage=p=>Math.max(0,ROSTER.findIndex(r=>r.id===pickedForm(p)));
export const evoLook=p=>pickedForm(p);
export const evoName=id=>FRAMES.find(f=>f.id===id)?.name||'검객';
export const nextEvo=()=>null;
// 고른 검객의 특기 능력
export function evoTotals(p,id=pickedForm(p)){const t={hp:0,damage:0,speed:0,cards:[],startShield:0,damageReduction:0,firstRare:false,bolt:0,shieldInterval:0,shieldAmount:0,roomHeal:0,crit:0};
 for(const [k,v] of Object.entries(evoOf(id).add)){if(k==='cards')t.cards.push(...v);else if(k==='firstRare')t.firstRare=true;else t[k]=v;}return t;}
// 예전 저장(검객 하나만 키우던 때) → 4대 고르기: 키운 경험치를 4대 모두에게 똑같이 줌 (손해 없게). 한 번만.
export function migrateRoster(q){q.robots??={};const xp=Math.max(0,...ROSTER.map(r=>q.robots[r.id]?.xp||0));for(const r of ROSTER.filter(x=>!x.unlock)){q.robots[r.id]??={xp:0,training:0};q.robots[r.id].xp=Math.max(q.robots[r.id].xp||0,xp);}}
// Each encounter introduces a readable tactical change; later encounters combine them.
const themeStageNames=['첫 대결','재료의 발견','에너지 경쟁','갑옷 돌파','투척 야드','제작 용광로','첫 분출','화염 기운 구슬','제련 쉼터','교차 분출','전력 스프린트','발전소 챔피언','송전 회랑','고번개 야드','방전 투척장','냉각 대장간 사수','냉각 질주','쌍둥이 냉각구','극저온 대장간','빙결 운송로','단전 치료전','플라스마 회랑','중력 붕괴','마지막 술법'];
const encounters=[
 ['첫 대결','표준 난투','공격 예고를 피하고 반격하세요',{}],
 ['재료의 발견','재료 풍년','필드 표시 1·2·3칸에 따라 재료를 얻습니다',{}],
 ['에너지 경쟁','고속 충전','에너지 생성이 빨라져 각성 경쟁이 시작됩니다',{}],
 ['갑옷 돌파','강화 수호자','강해진 타격에 맞서 상자와 강타를 활용하세요',{}],
 ['투척 야드','상자 대장간','상자가 5초마다 돌아옵니다 · 투척 피해 +10',{crateRespawn:5,throwBonus:10}],
 ['제작 전쟁','재료 풍년','고급 보급을 확보하고 상대 제작형의 부적을 경계하세요',{}],
 ['첫 분출','분출 경보','중앙 링이 2초 예고 후 분출합니다',{hazardPeriod:22}],
 ['중앙 충전','고속 충전','중앙에 모이는 에너지 · 각성 타이밍을 잡으세요',{}],
 ['회복 대장간','회수 치료','재료를 주우면 생명 6 회복 · 벽을 두고 싸우세요',{scrapHeal:6}],
 ['교차 분출','분출 경보','두 위험 구역 사이로 안전한 길을 찾으세요',{hazardPeriod:19}],
 ['짧은 결전','상자 대장간','90초 안에 승부 · 상자 피해 +10',{seconds:90,throwBonus:10}],
 ['공장 챔피언','강화 수호자','4인 난투와 분출을 모두 이겨내세요',{hazardPeriod:18}],
 ['컨베이어 진입','컨베이어','지면이 좌우로 밀어냅니다 · 이동으로 벗어나세요',{belt:1.8}],
 ['달의 야드','저중력','가벼운 잔해 · 움직이며 공격을 피하세요',{gravity:10}],
 ['투척 폭주','상자 대장간','상자 4초 재생 · 투척 피해 +15',{crateRespawn:4,throwBonus:15}],
 ['대장간 사수','회수 치료','고급 보급과 회복 · 부적 제작으로 버티세요',{scrapHeal:8,richParts:true}],
 ['충전 질주','고속 충전','컨베이어 위 에너지 경쟁 · 각성해 추격하세요',{belt:2.2}],
 ['쌍둥이 분출','분출 경보','12초마다 교차 분출 · 링 예고를 보고 이동하세요',{hazardPeriod:12,extraHazards:true}],
 ['공중 대장간','재료 풍년','풍부한 재료로 부적을 조합하세요',{gravity:10}],
 ['용광로 운송','컨베이어','컨베이어와 중앙 분출 · 착지 위치가 중요합니다',{belt:2,hazardPeriod:15}],
 ['약초꾼 결전','회수 치료','모든 상대가 제작형 · 재료를 먼저 확보하세요',{enemyRoles:['engineer','engineer','engineer'],scrapHeal:8,richParts:true}],
 ['포격 회랑','상자 대장간','모든 상대가 투척형 · 상자 피해 +15',{enemyRoles:['thrower','thrower','thrower'],throwBonus:15,crateRespawn:4}],
 ['중력 붕괴','고속 충전','저중력과 교차 분출 · 공중에서 각성을 노리세요',{gravity:10,hazardPeriod:12,extraHazards:true}],
 ['마지막 술법','강화 수호자','컨베이어·교차 분출·강화 상대의 최종전',{belt:2,hazardPeriod:12,extraHazards:true}]
];
encounters.push(
 ['항만 심화전','상자 대장간','투척으로 기동형을 멈추고 기운 구슬 길을 확보하세요',{crateRespawn:6,throwBonus:5}],
 ['용광로 거점전','회수 치료','치료 부적을 베면 제작형의 약점이 열립니다',{scrapHeal:4,hazardPeriod:18}],
 ['전력 돌파전','강화 수호자','강타와 돌진을 피하고 열린 약점을 집중 공격하세요',{hazardPeriod:17}],
 ['냉각 추격전','재료 풍년','가속 부적과 투척으로 기동형을 제압하세요',{hazardPeriod:15}],
 ['단전 방어전','회수 치료','보호막 부적을 먼저 깨고 수호기를 공격하세요',{scrapHeal:6,hazardPeriod:14}],
 ['최종 만들기 결전','강화 수호자','회피·거점 깨기·약점 공격을 조합해 우승하세요',{hazardPeriod:13,extraHazards:true}]
);
export const STAGES=encounters.map(([name,rule,hint,mechanics],i)=>{const theme=themeForStage(i),m={...mechanics};if(i>=5){m.hazardPeriod=Math.max(10,Math.min(m.hazardPeriod||theme.period,theme.period));m.hazardDamage=theme.damage;if(i===9)m.hazardSpots=[{x:0,z:0},{x:4,z:0}];hint=hint.replace('2초 예고','3초 예고');hint+=' · '+theme.event+'：3초 예고 후 3초 작동';}return {id:i,name:themeStageNames[i]||name,rule,hint,mechanics:m,mapVariant:i%5+1,theme:theme.id,themeName:theme.name,goal:i<4?[3,4,5,5][i%4]:i<12?5:6,seconds:mechanics.seconds||[120,150,150,180][i%4],level:i+1,clearGoal:i<12?2:3,playerCount:campaignPlayerCount(i)};});
// 영구 강화 3종 (저장 키 power·armor·craft는 그대로). 좀비를 한 방에 부수지 않도록 작게: 공격 최대 +5, 생명 최대 +30, 방 회복 최대 +10
// 영구 강화 (엽전으로 삼). 챕터마다 적이 1.1~3.1배로 세지므로 공격·생명은 20단계까지 (궁수의 전설식으로 오래 키움)
// stat/per = 강화 화면에 보여 줄 능력치와 단계당 오르는 양, art = 강화 화면 그림
export const UPGRADES={power:{name:'칼 벼리기',desc:'단계당 공격 +2',max:20,stat:'타격',per:2,art:'assets/ui/up-power.webp'},armor:{name:'갑옷 강화',desc:'단계당 생명 +8',max:20,stat:'생명',per:8,art:'assets/ui/up-armor.webp'},craft:{name:'약초 보따리',desc:'단계당 방을 깰 때 생명 +2 회복',max:10,stat:'방 회복',per:2,art:'assets/ui/up-craft.webp'},ink:{name:'붓 다듬기',desc:'단계당 붓 한 획의 피해 +3%',max:20,stat:'붓 피해 %',per:3,art:'assets/ui/ink-brush.webp'}};
export function newProfile(){return {version:2,adClaims:[],ads:{day:''},growthEventsSeen:[],coins:0,xp:0,level:1,stars:Array(STAGES.length).fill(0),upgrades:{power:0,armor:0,craft:0,ink:0},frame:'scout',outfits:['standard'],gear:cleanGear(),evo:2,strategyTrials:{},ownedFrames:[],reinforcementsSeen:[],roundIntrosSeen:[],deviceLoadouts:{},robots:{},wins:0,matches:0,kos:0,bestSurvival:0,medals:[],rewarded:[],bestRun:0,runs:{count:0,wins:0,rooms:0,bolts:0,cores:0,kills:0},chapter:cleanChapters(),mastery:{},daily:null,attend:{day:'',n:0},mail:[],paint:'standard',pets:{owned:[],equipped:null,xp:{},totals:{blocks:0,crafts:0,transforms:0}},fusionDex:[],dexDone:false,dexMiles:[],story:cleanStory()};}
export function cleanProfile(p){const q=newProfile();if(!p||p.version!==2)return q;const safe=(v,max=1000000)=>Number.isInteger(v)?Math.max(0,Math.min(max,v)):0;for(const k of ['coins','xp','wins','matches','kos','bestSurvival'])q[k]=safe(p[k]);q.bestRun=safe(p.bestRun,10);for(const k of Object.keys(q.runs))q.runs[k]=safe(p.runs?.[k]);q.chapter=cleanChapters(p.chapter,q.bestRun);q.level=Math.max(1,safe(p.level,30));q.stars=q.stars.map((_,i)=>safe(p.stars?.[i],3));for(const k of Object.keys(UPGRADES))q.upgrades[k]=safe(p.upgrades?.[k],UPGRADES[k].max);q.frame=FRAMES.some(f=>f.id===p.frame)?p.frame:'scout';q.ownedFrames=Array.isArray(p.ownedFrames)?FRAMES.filter(f=>p.ownedFrames.includes(f.id)).map(f=>f.id):[];q.medals=Array.isArray(p.medals)?p.medals.filter(x=>['first','ko25','craft','combo','tour'].includes(x)):[];q.adClaims=Array.isArray(p.adClaims)?p.adClaims.filter(x=>typeof x==='string').slice(-100):[];q.rewarded=Array.isArray(p.rewarded)?p.rewarded.filter(x=>typeof x==='string').slice(-30):[];for(const id of ['pulse','scrap','flux','guard','repair','drive'])q.mastery[id]=safe(p.mastery?.[id],3);if(p.daily&&/^\d{4}-\d{2}-\d{2}$/.test(p.daily.day))q.daily={v:p.daily.v===2?2:1,day:p.daily.day,progress:[0,1,2].map(i=>safe(p.daily.progress?.[i],100000)),claimed:[0,1,2].map(i=>p.daily.claimed?.[i]===true),complete:p.daily.complete===true,jamo:p.daily.jamo===true,gifts:Array.isArray(p.daily.gifts)?p.daily.gifts.filter(x=>x===0||x===1||x===2).slice(-20):[]};q.outfits=cleanOutfits(p.outfits);q.gear=cleanGear(p.gear);q.gearGift=!!p.gearGift;q.paint=q.outfits.includes(p.paint)?p.paint:'standard';q.deviceLoadouts=cleanDeviceLoadouts({...q,deviceLoadouts:p.deviceLoadouts},FRAMES.map(f=>f.id));q.strategyTrials=Object.fromEntries(['steal','build','power'].filter(k=>p.strategyTrials?.[k]===true).map(k=>[k,true]));q.robots=Object.fromEntries(FRAMES.map(f=>[f.id,{xp:safe(p.robots?.[f.id]?.xp,ROBOT_XP_MAX),training:safe(p.robots?.[f.id]?.training,3)}]));if(p.evo!==1&&p.evo!==2)migrateEvo(q);if(p.evo!==2)migrateRoster(q);q.evo=2;q.frame=pickedForm(q);q.roundIntrosSeen=Array.from({length:STAGES.length},(_,i)=>i).filter(id=>p.roundIntrosSeen?.includes(id));q.reinforcementsSeen=[5,14].filter(id=>p.reinforcementsSeen?.includes(id));q.growthEventsSeen=Array.isArray(p.growthEventsSeen)?[...new Set(p.growthEventsSeen.filter(x=>typeof x==='string'&&x.length<80))].slice(-200):[];{/* 검객 하나로 합침: 예전 여러 검객 중 가장 많이 키운 경험치·단련을 검객(scout)에게 */const R=Object.values(q.robots),s0=q.robots.scout;if(s0){s0.xp=Math.max(s0.xp||0,...R.map(r=>r.xp||0));s0.training=Math.max(s0.training||0,...R.map(r=>r.training||0));}}q.pets=cleanPets(p.pets);Object.assign(q,cleanDex(p));q.ads=cleanAdState(p.ads);q.attend=cleanAttend(p.attend);q.mail=cleanMail(p.mail);q.story=cleanStory(p.story);ensureFirstPet(q);return q;}
export const cleared=p=>p.stars.filter(s=>s>0).length;
// 해금 진행도: 예전 경기 클리어 수와 도전 방 누적 돌파 수 중 큰 값 (0~30). 검객·러시·랭크 해금이 이 값을 본다
export const progress=p=>Math.max(cleared(p),Math.min(30,p.runs?.rooms||0));
export function frameUnlocked(p,id){return robotOpen(p,id);}
export function buyFrame(){return false;}
// 예전 저장(검객을 골라 쓰던 때) → 진화 방식: 가장 많이 키운 검객의 경험치를 내 검객으로, 엽전으로 산 검객값·다른 검객 수련값은 엽전으로 돌려줌.
// 다른 검객의 기록(robots·ownedFrames)은 지우지 않고 그대로 둠.
export function migrateEvo(q){const R=q.robots,best=Math.max(...FRAMES.map(f=>R[f.id]?.xp||0));R[MY_ROBOT].xp=Math.min(ROBOT_XP_MAX,best);
 let back=0;for(const id of q.ownedFrames||[])back+=FRAMES.find(f=>f.id===id)?.price||0;for(const f of FRAMES)if(f.id!==MY_ROBOT)for(let n=0;n<(R[f.id]?.training||0);n++)back+=60+n*40;
 q.coins=Math.min(1000000,q.coins+back);q.evoRefund=back;return back;}
export function upgradeCost(p,k){const n=p.upgrades[k];return 80+n*60+n*n*10;}   // 2026-11-29 밸런스: 예전 30+25n (20단계 다 올리는 데 1.6만 = 1지역 대여섯 판) → 뒤로 갈수록 비싸게 (약 11만)
export function buyUpgrade(p,k){if(!UPGRADES[k]||p.upgrades[k]>=UPGRADES[k].max||p.coins<upgradeCost(p,k))return false;p.coins-=upgradeCost(p,k);p.upgrades[k]++;return true;}
export function battleOptions(p,stage=0,mode='campaign'){const T=evoTotals(p),f={id:MY_ROBOT,hp:T.hp,damage:T.damage,speed:T.speed,craft:0},s=STAGES[stage];return {look:pickedForm(p),devices:deviceLoadout(p),robotLevel:p.level,stage,playerCount:mode==='survival'?4:s.playerCount,frame:f.id,theme:s.theme,goal:mode==='survival'?999:s.goal,seconds:mode==='survival'?180:s.seconds,difficulty:Math.min(stage,14),mode,rule:s.rule,...s.mechanics,...(mode==='campaign'?campaignChallenge(stage):{}),frameLevel:robotLevel(p),hp:100+f.hp+p.upgrades.armor*UPGRADES.armor.per+robotStats(p).hp+gearTotals(p).hp,damageBonus:f.damage+p.upgrades.power*UPGRADES.power.per+robotStats(p).damage+gearTotals(p).damage,speedBonus:f.speed+robotStats(p).speed+gearTotals(p).speed,turretBonus:(f.craft||0),...petBonuses(p)};}
// 계정 레벨 n → n+1 에 필요한 경험치: 기본 60+30n, 처음 레벨은 할인(LV1 45% → LV8부터 100%).
// 지금 레벨 안의 진행(p.xp)만 저장하므로 바꿔도 저장된 레벨은 그대로
export const levelXpNeed=level=>Math.round((60+level*30)*Math.min(1,.45+.08*(level-1)));
/* 2026-12-06 엽전 수급 점검 (로봇 15판 × 4): 첫 3판은 판마다 강화 2~3번, 4판째부터는 쓰러진 판의 30~50%가 강화 0번 — 그중 상당수는 「몇십 닢 모자라서」.
   사용자 「약간 부족해야 여러 번 접속함 · 너무 풍족하면 희귀성을 못 느낌」 → 공짜로 채워 주지 않고, 처음 runs판 안에서 방을 rooms개 이상 깨고
   모자란 엽전이 다음 강화값의 gap 이하일 때만 그만큼 채워 줌(「거의 다 모았어요」). 일찍 죽거나 한참 모자라면 없음, 보스를 깬 판도 없음 */
export const NEAR_BONUS={on:true,runs:10,rooms:2,gap:.35};
export const MEDAL_COIN=200;   // 2026-12-06 메달 보상 20 → 200 (한 판 엽전에 비해 너무 작았음)
export function award(p,arena,matchId){if(arena.options.mode==='rank-practice')return null;if(p.rewarded.includes(matchId))return null;p.rewarded.push(matchId);p.rewarded=p.rewarded.slice(-30);const f=arena.fighters[0],{won,passed}=progressOutcome(arena,STAGES[arena.options.stage]?.clearGoal||2);let stars=passed?1+(won?1:0)+(won&&(arena.horde||f.score>=arena.goal)&&arena.metrics.deaths<=1&&(arena.metrics.crafts>=1||arena.metrics.finishers>=2)?1:0):0;const first=!arena.run&&arena.options.mode==='campaign'&&p.stars[arena.options.stage]===0&&passed;const zone=campaignZone(arena.options.stage),zoneReward=first&&arena.options.stage===zone.end?{coins:zone.coins,xp:zone.xp,next:zone.next}:null;const coins=12+f.score*7+(arena.run?(arena.boltsPicked||0):(arena.horde?.kills||0)*2)+(won?20:0)+(first?30:0)+(zoneReward?.coins||0)+(arena.run?Math.round((arena.run.cleared*12+(arena.run.won?60:0))*chapterOf(arena.run.chapter??0,arena.run.hard).bolt):0),xp=25+f.score*10+(arena.horde?.kills||0)*3+(won?25:0)+(zoneReward?.xp||0);p.coins+=coins;p.xp+=xp;p.matches++;p.kos+=f.score;if(won)p.wins++;let paints=[];if(arena.run)paints=recordRun(p,arena);else if(arena.options.mode==='campaign')p.stars[arena.options.stage]=Math.max(p.stars[arena.options.stage],stars);else p.bestSurvival=Math.max(p.bestSurvival,f.score);let leveled=0;while(p.level<30&&p.xp>=levelXpNeed(p.level)){p.xp-=levelXpNeed(p.level);p.level++;p.coins+=15;leveled++;}const medals=[];// 업적 5개 (id는 저장 호환용 그대로): 첫 도전, 좀비 100대, 방 5개, 일필휘지 3번, 보스 격파
for(const [id,ok]of [['first',p.runs.count>=1||p.wins>=1],['ko25',p.runs.kills>=100],['craft',p.bestRun>=5],['combo',!!arena.run&&(arena.metrics.inkStrokes||0)>=3],['tour',p.runs.wins>=1]])if(ok&&!p.medals.includes(id)){p.medals.push(id);p.coins+=MEDAL_COIN;medals.push(id);}const chests=arena.run?openChests(p,[...(arena.run.chests||[]),...(arena.chestDrops||[]).filter(c=>!c.done).map(c=>c.tier)],arena.run.chapter??0):[];if(arena.chestDrops)arena.chestDrops.length=0;if(arena.loot)arena.loot.length=0;let giftCoins=0;if(arena.run&&!p.gearGift){p.gearGift=true;const g=firstGearGift(p);if(g)chests.unshift({tier:0,items:[g],gift:true});giftCoins=Math.max(0,Math.min(...Object.keys(p.upgrades).map(k=>upgradeCost(p,k)))-p.coins);p.coins+=giftCoins;}let nearBonus=0;if(arena.run&&!arena.run.won&&NEAR_BONUS.on&&p.runs.count<=NEAR_BONUS.runs&&(arena.run.cleared||0)>=NEAR_BONUS.rooms){const cost=Math.min(...Object.keys(p.upgrades).map(k=>upgradeCost(p,k))),short=cost-p.coins;if(short>0&&short<=cost*NEAR_BONUS.gap){nearBonus=short;p.coins+=short;arena.run.nearBonus=short;}}   /* 2026-12-05 사용자 「첫 판 죽고 나면 강화하고 장비를 껴 보게 안내」: 일찍 죽으면 장비가 0개라 「장비 끼기」 안내가 안 떴음 → 첫 토벌이 끝나면 고급 전복 한 벌을 꼭 주고, 엽전도 강화 한 번 할 만큼은 채워 줌 (강화 → 장비 끼기 안내가 차례로 뜸) */const gear=chests.flatMap(c=>c.items);const petReward=awardPets(p,arena,passed),robotReward=awardRobot(p,arena,passed),dex=arena.run?recordFusions(p,arena.run):null;return {zoneReward,robotReward,paints,dex,gear,chests,nearBonus,coins:coins+giftCoins+nearBonus+leveled*15+medals.length*20+paints.length*40+(dex?.coins||0),xp,stars,won,passed,leveled,medals,petReward};}

// 펫 4종: 도전 기록으로 얻고, 도전에서 쓰는 효과를 준다 (run-meta.js가 읽음)
// key: 얻는 조건이 보는 기록 (runs=도전 횟수, kills=벤 좀비, rooms=돌파한 방, transforms=각성)
// 동료 그림: assets/pets/<id>.webp (GPT 요청 11_동료). 오기 전엔 카드 아이콘을 대신 씀
export const PET_ART={buddy:'pets/buddy.webp',scrapper:'pets/scrapper.webp',builder:'pets/builder.webp',battery:'pets/battery.webp'};
export const PETS=[
 {id:'buddy',name:'초롱이',desc:'첫 동료 · 도깨비불 초롱 · 방을 깰 때 생명 회복',goal:1,key:'runs',condition:'도전 1회 완료',color:0x74d9cc},
 {id:'scrapper',name:'까치',desc:'엽전 물어 오는 까치 · 벤 좀비 엽전 증가',goal:300,key:'kills',condition:'도전에서 좀비 300마리 베기',color:0xffd264},
 {id:'builder',name:'해치',desc:'지켜 주는 해치 · 방마다 보호막',goal:25,key:'rooms',condition:'도전 방 누적 25개 돌파',color:0x95dc87},
 {id:'battery',name:'반디',desc:'반딧불 동료 · 기운 구슬 충전 · 각성 시간 증가',goal:3,key:'transforms',condition:'각성 3회',color:0x9caee2}
];
// 펫 효과 숫자 (레벨 1~10). 화면 글도 이 함수를 쓴다
export function petPower(id,level=1){return id==='buddy'?{roomHeal:6+Math.floor((level-1)*2/3)}:id==='scrapper'?{bolt:level>=6?2:1}:id==='builder'?{roomShield:8+level}:id==='battery'?{overTime:.1+level*.02,coreEvery:level>=6?3:4}:{};}
export function petText(id,level=1){const e=petPower(id,level);return id==='buddy'?`방을 깰 때 생명 +${e.roomHeal}`:id==='scrapper'?`벤 좀비 엽전 +${e.bolt}`:id==='builder'?`방 시작 때 보호막 ${e.roomShield}`:id==='battery'?`방 ${e.coreEvery}개마다 기운 구슬 +1 · 각성 시간 +${Math.round(e.overTime*100)}%`:'';}
const PET_TOTALS=['blocks','crafts','transforms','kills'];
export function cleanPets(data){const safe=v=>Number.isInteger(v)?Math.max(0,Math.min(1000000,v)):0;const owned=PETS.filter(p=>data?.owned?.includes(p.id)).map(p=>p.id);return {owned,equipped:owned.includes(data?.equipped)?data.equipped:owned[0]||null,xp:Object.fromEntries(PETS.map(p=>[p.id,safe(data?.xp?.[p.id])])),totals:Object.fromEntries(PET_TOTALS.map(k=>[k,safe(data?.totals?.[k])]))};}
// 첫 펫 볼티: 예전 3경기 클리어 또는 도전 1회 완료
export const PET_OFF=true; // 조선 검객: 펫(동료) 기능 끔
export function ensureFirstPet(p){if(PET_OFF)return false;if((p.stars[2]>0||(p.runs?.count||0)>=1)&&!p.pets.owned.includes('buddy')){p.pets.owned.push('buddy');p.pets.equipped||='buddy';return true;}return false;}
export const petLevel=(p,id)=>Math.min(10,1+Math.floor((p.pets.xp[id]||0)/100));
export function petProgress(p,pet){return pet.key==='runs'?(p.stars[2]>0?1:p.runs?.count||0):pet.key==='rooms'?p.runs?.rooms||0:p.pets.totals[pet.key]||0;}
export function claimPet(p,id){const pet=PETS.find(x=>x.id===id);if(!pet||p.pets.owned.includes(id)||petProgress(p,pet)<pet.goal)return false;p.pets.owned.push(id);p.pets.equipped||=id;return true;}
export function petBonuses(p){const id=PET_OFF?null:p.pets.equipped,level=id?petLevel(p,id):1,e=petPower(id,level);return {pet:id,petLevel:level,partRange:1.15,petRoomHeal:e.roomHeal||0,petBolt:e.bolt||0,petRoomShield:e.roomShield||0,petOverTime:e.overTime||0,petCoreEvery:e.coreEvery||0,petName:PETS.find(x=>x.id===id)?.name||'',petColor:PETS.find(x=>x.id===id)?.color||0x74d9cc};}
export function awardPets(p,a,passed){const id=a.options.pet,previous=id?petLevel(p,id):0,gain=id?20+(passed?15:0)+Math.min(25,(a.run?a.run.cleared*2:a.fighters[0].score)*5):0;
if(id&&p.pets.owned.includes(id))p.pets.xp[id]=Math.min(900,(p.pets.xp[id]||0)+gain);
for(const key of ['blocks','crafts','transforms'])p.pets.totals[key]+=a.metrics[key]||0;
if(a.run)p.pets.totals.kills+=a.horde?.kills||0;
const first=ensureFirstPet(p);return {first,id,xp:gain,level:id?petLevel(p,id):0,leveled:id&&petLevel(p,id)>previous};}
// 도전 1판이 끝나면 기록을 쌓는다 (해금·펫·도색 조건이 이 기록을 본다)
export function recordRun(p,a){const r=a.run,R=p.runs;if(r.chapter!=null){const c=finishChapter(p.chapter,r.chapter,r.cleared,r.won,r.hard);if(c.chest!=null)(r.chests=r.chests||[]).push(c.chest);p.coins+=c.first;r.chapterResult=c;}p.bestRun=Math.max(p.bestRun||0,r.cleared);R.count++;if(r.won)R.wins++;R.rooms+=r.cleared;R.bolts+=a.boltsPicked||0;R.cores+=a.metrics?.transforms||0;R.kills+=a.horde?.kills||0;return unlockPaints(p);}
// 도색 6종: 도전 기록으로 연다 (저장은 예전처럼 mastery[id]=3). 열릴 때 40 엽전
export const PAINT_GOALS={pulse:{text:'보스 1회 격파',max:1,value:p=>p.runs?.wins||0},scrap:{text:'도전에서 엽전 누적 500개',max:500,value:p=>p.runs?.bolts||0},flux:{text:'도전에서 각성 누적 20회',max:20,value:p=>p.runs?.cores||0},guard:{text:'한 번에 방 8개 돌파',max:8,value:p=>p.bestRun||0},repair:{text:'도전 10회 완료',max:10,value:p=>p.runs?.count||0},drive:{text:'보스 3회 격파',max:3,value:p=>p.runs?.wins||0}};
export function unlockPaints(p){const out=[];for(const [id,g] of Object.entries(PAINT_GOALS))if((p.mastery[id]||0)<3&&g.value(p)>=g.max){p.mastery[id]=3;p.coins+=40;out.push(id);}return out;}

// 검객마다 그 검객으로 도전해야 자란다. 단련(단계 3개)은 작은 능력치, LV 3 전용 기능은 도전에서 쓰는 효과
export const ROBOT_PATHS={
 scout:{training:'기동 단련',desc:'단계당 이동 +0.05 · 생명 +2',perk:'방을 깰 때 생명 +4',key:'runRoomHeal',value:4},
 heavy:{training:'갑옷 단련',desc:'단계당 생명 +4',perk:'받는 피해 5% 감소',key:'damageReduction',value:.05},
 engineer:{training:'치료 단련',desc:'단계당 생명 +3',perk:'카드 다시 뽑기 +1',key:'runRerolls',value:1},
 striker:{training:'타격 단련',desc:'단계당 치명타 확률 +4%',perk:'각성 시간 +20%',key:'runOverTime',value:.2},
 runner:{training:'주행 단련',desc:'단계당 이동 +0.07',perk:'벤 좀비 엽전 +1',key:'runBolt',value:1},
 sentinel:{training:'방어 단련',desc:'단계당 생명 +4',perk:'방 시작 때 보호막 10',key:'runRoomShield',value:10}
};
// 검객 레벨 계단: ROBOT_STEPS[n-1] = 레벨 n → n+1 에 필요한 경험치. 처음은 짧고 위로 갈수록 길다.
// 합은 900 (예전 '100씩'과 끝이 같음). 어느 레벨에서도 예전보다 덜 필요 → 저장된 검객 레벨은 절대 내려가지 않음
// LV 10 뒤로 6칸을 늘려 진화 마지막 단계(LV 15)까지 키울 거리를 줌
export const ROBOT_STEPS=[60,80,100,110,110,110,110,110,110,130,150,170,190,210,230],ROBOT_XP_MAX=1980,ROBOT_MAX_LEVEL=16;
export function robotXpInfo(p,id=pickedForm(p)){const xp=Math.min(ROBOT_XP_MAX,p.robots?.[id]?.xp||0);let level=1,base=0;while(level<ROBOT_MAX_LEVEL&&xp>=base+ROBOT_STEPS[level-1]){base+=ROBOT_STEPS[level-1];level++;}const max=level>=ROBOT_MAX_LEVEL,need=max?0:ROBOT_STEPS[level-1],into=xp-base;return {level,xp,into,need,left:max?0:need-into,max};}
export const robotLevel=(p,id)=>robotXpInfo(p,id).level;
// 레벨 n이 되는 데 필요한 누적 경험치
export const robotXpFor=n=>ROBOT_STEPS.slice(0,Math.max(0,n-1)).reduce((s,v)=>s+v,0);
// 도전 한 판의 검객 경험치: 기본 + 깬 방 + 벤 좀비 + 클리어
// 2026-11-28: 위쪽 HUD 레벨 막대가 싸우는 내내 차오르게 — 좀비 경험치 한도를 늘림 (3마리당 1, 최대 90)
const RXP={base:35,room:6,roomMax:60,killDiv:3,killMax:90,win:25};
// 줄마다 나눈 것 (경험치 정산 화면이 한 줄씩 보여 줌). 합이 robotRunXp
export function robotRunXpParts(a){const r=a.run,k=a.horde?.kills||0,n=r.cleared||0;return [{label:'기본',xp:RXP.base},{label:`방 ${n}개 돌파`,xp:Math.min(RXP.roomMax,n*RXP.room)},{label:`좀비 ${k}마리 처치`,xp:Math.min(RXP.killMax,Math.floor(k/RXP.killDiv))},...(r.won?[{label:'챕터 클리어',xp:RXP.win}]:[])];}
export function robotRunXp(a){return robotRunXpParts(a).reduce((s,p)=>s+p.xp,0);}
// 싸우는 중 위쪽 HUD용: 저장된 검객 경험치 + 이번 판에서 지금까지 번 경험치(기본 보상은 판 끝에 줌) → 레벨·막대. 판이 끝나면 awardRobot이 실제로 저장
export function robotLiveXp(p,a){const id=pickedForm(p),xp=(p.robots?.[id]?.xp||0)+(a?.run?Math.max(0,robotRunXp(a)-RXP.base):0);return robotXpInfo({robots:{[id]:{xp}}},id);}
export function robotStats(p,id=pickedForm(p)){const n=p.robots?.[id]?.training||0,level=Math.min(10,robotLevel(p,id));return {hp:(level-1)*3+(id==='scout'?n*2:id==='engineer'?n*3:['heavy','sentinel'].includes(id)?n*4:0),damage:Math.floor((level-1)/3),crit:id==='striker'?n*.04:0,speed:(level-1)*(.02/.65)+(id==='scout'?n*.05:id==='runner'?n*.07:0),craft:0};}
export function robotTrainingCost(p,id=pickedForm(p)){return 60+(p.robots?.[id]?.training||0)*40;}
export function buyRobotTraining(p,id=pickedForm(p)){const n=p.robots?.[id]?.training||0;if(n>=3||robotLevel(p,id)<[3,6,9][n]||p.coins<robotTrainingCost(p,id))return false;p.robots??={};p.robots[id]??={xp:0,training:0};p.coins-=robotTrainingCost(p,id);p.robots[id].training++;return true;}
export function robotPerks(options){const path=ROBOT_PATHS[options.look]||ROBOT_PATHS[MY_ROBOT];if(!path||options.frameLevel<3)return options;const q={...options};q[path.key]=(q[path.key]||0)+path.value;if(q.damageReduction)q.damageReduction=Math.min(.25,q.damageReduction);return q;}
export function awardRobot(p,a,passed){const id=pickedForm(p);p.robots??={};p.robots[id]??={xp:0,training:0};const before=robotLevel(p),previous=p.robots[id].xp,gain=a.run?robotRunXp(a):25+Math.min(30,a.fighters[0].score*5)+(passed?15:0);p.robots[id].xp=Math.min(ROBOT_XP_MAX,previous+gain);return {id,look:id,from:previous,to:p.robots[id].xp,xp:p.robots[id].xp-previous,before,level:robotLevel(p),leveled:robotLevel(p)>before,perk:before<3&&robotLevel(p)>=3,evolved:null};}
// <ART52UP> tools/import_art_52.py 가 채움 — 손으로 고치지 않기
export const ART52UP = {"ink": "./assets/x/3a4b0602ef63.webp"};
// </ART52UP>
UPGRADES.ink.art = ART52UP.ink;   // GPT 52 붓 다듬기
