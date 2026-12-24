import { isRoad, pastGate, shiftRoad, tickBarricade, tickDark } from './road.js';
import {fortunePulls,fortuneAuto} from './fortune.js';
import {magnetClear} from './magnet-item.js';
import {dropChest,ROOM_EVERY} from './chests.js';
import {TEST} from './test-mode.js';
import {ROAD} from './road.js';
import {ISSEN} from './dash-heat.js';
// 2026-12-04 성문 보상 고르기 (하데스처럼 문에 보상이 미리 보임): 방을 깨고 성문이 열리면 성문 왼쪽·오른쪽에 보상 현판 2개 → 지나간 쪽 보상을 받음
// coin 엽전 2배 · heal 체력 회복(최대의 heal) · rare 희귀 카드(챕터 1 빼고) · chest 깨면 상자 하나 더 · issen 일섬을 들고 시작
export const GATE_REWARDS={coin:{name:'엽전 2배',icon:'💰'},heal:{name:'체력 회복',icon:'❤️'},rare:{name:'희귀 카드',icon:'🃏'},chest:{name:'보물 상자',icon:'🎁'},issen:{name:'일섬 들고 시작',icon:'⚔️'}};
// 2026-12-05 사용자 「문 앞 간판 2개 빼」 → on:false (보상 고르기 끔, 간판 안 나옴)
export const GATE_REW={on:false,heal:.25,z:1.25,lift:2.6};
function rollGateRewards(a,r){if(!GATE_REW.on)return null;const nx=RUN_ROOMS[r.room];if(!nx||nx.boss)return null;const pool=Object.keys(GATE_REWARDS).filter(k=>!(k==='rare'&&(r.chapter||0)===0)),out=[];while(out.length<2&&pool.length)out.push(pool.splice(Math.floor(a.random()*pool.length),1)[0]);return out;}
function takeGateReward(a,r,p){const L=r.gateRew;r.gateRew=null;r.reward=null;if(!L||!p)return;const k=p.z<0?L[0]:L[1];r.reward=k;if(k==='heal'){const hp=Math.round(p.maxHp*GATE_REW.heal);p.hp=Math.min(p.maxHp,p.hp+hp);}a.event('gateReward',`${GATE_REWARDS[k].icon} ${GATE_REWARDS[k].name}`,{owner:0,x:p.x,y:3,z:p.z,kind:k});}
export const gateRewardSigns=a=>{const r=a.run;if(!r?.gateRew||r.phase!=='march')return null;const xs=a.layout?.xScale||1,x=-ROAD.gate*xs+GATE_REW.lift;return r.gateRew.map((k,i)=>({k,x,z:(i?1:-1)*GATE_REW.z}));};
import {placeNests} from './horde.js';
import {HORDE_ROOMS,roomSpawn,ROOM_COUNT,ROOM_HP,GRUNT_COUNT,GRUNT_PLAN,WAVE,roomGrow} from './horde-plan.js';
// 로그라이트 도전(시험판): 한 판 = 방 10개. 방마다 좀비 무리를 쓸고, 깨면 강화 3개 중 하나를 고름.
// 5번 방은 정예, 10번 방은 보스. 쓰러지면 그 판은 끝(엽전은 깬 방 수만큼).
// 숫자만 바꾸면 난이도가 바뀝니다.
// 방 구성 (궁수의 전설식: 방마다 정해진 적 묶음, 새 적은 한 종류씩 소개)
// spawn: 그 방에 나올 적 {종류:수}, alive: 동시에 나와 있는 최대 수, hp: 좀비 기준 체력(종류별 배수는 enemies.js)
const cut=v=>v>0?Math.max(1,Math.round(v*ROOM_COUNT)):0;   /* 방 좀비 수·체력 배율 (horde-plan.js ROOM_COUNT·ROOM_HP) */
export const RUN_ROOMS=HORDE_ROOMS.map(c=>({spawn:Object.fromEntries(Object.entries(roomSpawn(c)).map(([k,v])=>[k,cut(v)])),alive:cut(c.alive),hp:Math.round(c.hp*ROOM_HP),dmg:c.dmg||1,elite:c.elite,boss:c.boss,gap:c.gap,surge:(c.surge||[]).map(([t,n])=>[t,cut(n)])}));
/* 일반 좀비 솎기 (GRUNT_COUNT): 종류 정리(limitKinds) 뒤 목록에서 그냥 'grunt'를 고르게 GRUNT_COUNT만 남김. 돌려주는 값 = 방 전체 수가 줄어든 비율 */
/* 2026-12-04 사용자 요청: 활을 쓰니 돌팔매 좀비(shooter와 그 변종)를 2배로 — 한 마리마다 하나 더 (SHOOTER_MUL) */
export const SHOOTER_MUL=2;
function moreShooters(list){let n=list.filter(k=>k==='shooter'||String(k).startsWith('shooter:')).length;for(let i=list.length-1;i>=0;i--){const k=list[i];if(k==='shooter'||String(k).startsWith('shooter:'))for(let j=1;j<SHOOTER_MUL&&n<SHOOTER_CAP;j++,n++)list.splice(i+1,0,k);}}
const SHOOTER_CAP=7;   /* 2026-12-04: 돌팔매가 한 방에 16마리까지 불어나 다른 종류를 덮음 → 늘려도 7마리까지 */
function thinGrunts(list,target){const n0=list.length;let g=list.filter(k=>k==='grunt').length;if(target==null)target=Math.round(g*GRUNT_COUNT);/* 많으면 고르게 빼고, 모자라면 고르게 끼워 넣음 */const drop=g-target;if(drop>0){let acc=0;for(let i=list.length-1;i>=0;i--){if(list[i]!=='grunt')continue;acc+=drop/g;if(acc>=1){acc-=1;list.splice(i,1);}}}else for(let i=0;i<-drop;i++)list.splice(Math.floor((i+.5)/(-drop)*(list.length+1)),0,'grunt');if(!list.length)list.push('grunt');return n0?list.length/n0:1;}
// 새 적이 처음 나올 때 한 줄 안내
export const KIND_INTRO={carrier:'보따리 좀비 — 도망가기 전에 잡으면 엽전 와르르!',shooter:'새 적 · 돌팔매 좀비 — 조준선 보이면 옆으로!',roller:'새 적 · 바위 굴리는 좀비 — 빨간 길이 보이면 옆으로! 바위는 좀비도 깔아요',sickler:'새 적 · 낫 던지는 좀비 — 낫은 갔다가 되돌아와요! 돌아오는 길도 조심',logger:'새 적 · 통나무 굴리는 좀비 — 넓은 빨간 길! 길 끝으로 돌아 피해요',bomber:'새 적 · 풍선 좀비 — 깜빡이면 원 밖으로!',charger:'새 적 · 돌진 좀비 — 빨간 선 피하면 벽에 쾅!',netter:'새 적 · 그물 좀비 — 노란 원 밖으로! 걸리면 조이스틱 흔들기',firepot:'새 적 · 불항아리 좀비 — 빨간 원 밖으로! 불바다는 좀비도 태워요',spear:'새 적 · 죽창 좀비 — 겨누면 옆으로! 빗나가면 휘청',wisp:'새 적 · 도깨비불 좀비 — 도깨비불은 칼로 베어 꺼요',mask:'새 적 · 탈 좀비 — 연기 나면 등 뒤를 조심!',spitter:'새 적 · 독침 좀비 — 초록 웅덩이를 밟으면 느려져요',fog:'새 적 · 안개 좀비 — 흐릿한 그림자가 덮쳐요 · 옆으로!',archer:'새 적 · 궁수 좀비 — 화살 비! 빨간 원 밖으로',cannon:'새 적 · 화포 좀비 — 큰 원이 뜨면 일찍 피하고, 화포를 먼저 베요'};
export const roomCount=c=>Object.values(c.spawn).reduce((n,v)=>n+v,0);
// 방 사이 쉬는 시간(초), 방을 깰 때마다 회복하는 체력
export const RUN_GAP=.35,RUN_ROOM_HEAL=5;
// 로그라이트용 강화 (간편 조작에서 의미 있는 것만). core.js의 PERKS에 이름·설명이 있음
export const RUN_PERKS=['blade','armor','repair','dash','anchor','dashCd','blast','vamp','swift','turret','bigHit'];
export const BOSS_RUN_HP=9,MID_BOSS_HP=5;   /* MID_BOSS_HP: 5번 방 중간 보스(정예) 체력 배수 — 2026-12-06 난이도 곡선: 중간 보스가 30초·피해 0으로 끝나 쉬어 가는 방이 됨 */
// 자동 장승 카드: 고르는 즉시 내 옆에 설치, 판이 끝날 때까지 유지. 최대 개수
export const RUN_TURRETS_MAX=3;
export function placeRunTurret(a){const p=a.fighters[0],n=a.turrets.filter(t=>t.owner===0&&t.runTurret).length;if(n>=RUN_TURRETS_MAX)return;const ang=(p.angle||0)+Math.PI*.5+n*2.1;let x=p.x+Math.sin(ang)*1.4,z=p.z+Math.cos(ang)*1.4;if(a.blocks.some(b=>b.alive&&Math.abs(x-b.x)<b.w/2+.6&&Math.abs(z-b.z)<b.d/2+.6)){x=p.x;z=p.z;}a.turrets.push({anchor:false,x,z,life:1e6,maxLife:1e6,hp:60,cool:.3,age:0,owner:0,type:'cannon',module:null,runTurret:true});a.effects.push({type:'shockRing',x,z,y:.2,life:.35,max:.35});a.event('assemble','수호 장승을 세웠어요!',{owner:0});}
// 보스·정예가 벽이나 구석에 끼면 빼 줌, 등장은 플레이어에게서 먼 빈자리
function freeSpot(a){const p=a.fighters[0],L=a.layout,xs=L.xScale||1,zs=L.zScale||1,c=[[-6*xs,0],[6*xs,0],[0,-4.5*zs],[0,4.5*zs],[-4*xs,-3*zs],[4*xs,3*zs]].filter(([x,z])=>!a.blocks.some(b=>b.alive&&Math.abs(x-b.x)<b.w/2+1.4&&Math.abs(z-b.z)<b.d/2+1.4));c.sort((u,v)=>Math.hypot(v[0]-p.x,v[1]-p.z)-Math.hypot(u[0]-p.x,u[1]-p.z));return c[0]||[0,0];}
function unstick(a,e,dt){const r=a.run,p=a.fighters[0];if(r.lx===undefined){r.lx=e.x;r.lz=e.z;r.stuck=0;}const moved=Math.hypot(e.x-r.lx,e.z-r.lz);r.lx=e.x;r.lz=e.z;const far=Math.hypot(p.x-e.x,p.z-e.z)>3.2;if(far&&moved<dt*.8&&!(e.bossSlam>0)&&!(e.hitstun>0))r.stuck+=dt;else r.stuck=Math.max(0,r.stuck-dt*2);if(r.stuck>.9){r.stuck=0;const dx=-e.x,dz=-e.z,d=Math.hypot(dx,dz)||1,qx=p.x-e.x,qz=p.z-e.z,q=Math.hypot(qx,qz)||1;e.knockX+=(dx/d*.65+qx/q*.35)*9;e.knockZ+=(dz/d*.65+qz/q*.35)*9;}}

import {applyVariants,limitKinds} from './foe-variants.js';
import {petCue} from './pet-cues.js';
import {updateWarns,BOSS_TYPES} from './boss.js';
import {hurtGrunt} from './horde.js';
import {cardOnRoomClear,offerCards,cardCarrierEscape,cardCoreMul,cardUpdate,CARDS,cardLevel,cardMaxed,applyCard,RELIC_AT,DASH_CARDS} from './run-cards.js';
import {pickRoomShape,applyRoomShape,updateRoom,clutterKeep,OPEN_ROOM_BONUS} from './run-rooms.js';
import {chapterOf} from './chapters.js';
import {REGIONS,runRegion,applyRegion,offerDoors,rollSpawn,doorMods,DOORS,REPAIR_HEAL,repairHeal,REPAIR_BOLTS,NODES,buildRunMap,mapChoices,setNode} from './run-map.js';
import {applyRule,updateRule,clearRule} from './run-rules.js';
import {AD_RULES} from './ad-rewards.js';
const RUN_REROLLS=2;
// 검객 시작 특성: 시작 카드(run-meta.js runStartCards)와 시작 보호막
function startTraits(a,me){for(const id of a.options.runStartCards||[])if(CARDS[id])applyCard(a,me,id,placeRunTurret);if(a.options.runStartShield)me.shield=Math.max(me.shield||0,a.options.runStartShield);me.baseDash=a.options.runBaseDash||1;me.baseExtra=a.options.runBaseExtra||0;me.baseLunge=a.options.runBaseLunge||1;}
export function setupRun(a){a.boltsPicked=0;a.fortunePending=null;a.ink=null;a.inkGift=0;a.inkBonus=0;/* 2026-12-24 지난 판 엽전이 다음 판에 또 들어오던 것 고침 */if(!a.options.run||!a.horde){a.run=null;return;}a.pshots=[];a.netShots=[];a.dashWas=false;a.missileT=1;a.run={coreBank:0,rerolls:RUN_REROLLS+(a.options.runRerolls||0),offerMin:null,firstRare:!!a.options.runFirstRare,room:0,rooms:RUN_ROOMS.length,cleared:0,phase:'gap',timer:1.2,won:false,dead:false,eliteOn:false,base:null,door:'fight',region:-1,boltMul:1,chapter:a.options.runChapter??null,hard:a.options.runHard||false,bossLook:a.options.runChapter!=null?chapterOf(a.options.runChapter).boss:['crusher','furnace','volt'][Math.floor(a.random()*3)]};a.crates=[];a.run.map=buildRunMap(a,RUN_ROOMS);a.run.pos=0;a.shopPending=null;a.shopStart=false;/* 출발 전 장터: 판 시작 때 한 번만 */if(START_SHOP){a.run.phase='startShop';a.shopPending=rollShop(a,true);a.shopStart=true;a.startPurse=START_PURSE;a.event('runShop','출발 전 장터 — 모아 둔 엽전으로 사세요',{owner:0});}applyRegion(a);const me=a.fighters[0];if(me){/* 2026-12-05 사용자 「가운데 섰다가 아래로 또 옮겨짐(2번 움직임)」: 돌파길은 처음부터 아래 출발 자리에 세움 */me.x=isRoad(a)?ROAD.start*(a.layout?.xScale||1):0;me.z=0;if(isRoad(a))me.angle=-Math.PI/2;startTraits(a,me);}a.perkTotal=RUN_ROOMS.length-1;a.perkStep=0;a.horde.goal=0;a.horde.maxAlive=0;a.horde.started=true;const e=a.fighters[1];if(e){e.respawn=1e9;e.score=0;}for(const f of a.fighters.slice(2))f.respawn=1e9;}

// 싸우지 않는 방(쉼터·상점·수상한 방) = 보상 방.
// 방에 들어가면 화면에 그 방 주인(약초꾼·상인·보물 상자) 카드가 뜨고, 카드를 누르면 대화 창(rest-talk.js)이 열린다.
// 대화 창의 버튼을 누르면 talkRest()로 보상이 열린다. (예전: 방 안 상자를 부수거나 상인에게 다가가야 했음 — 어색했음)
// 보상(알림·카드·상점 창)은 미리 뽑아 두고(restHold) 열릴 때 한꺼번에 내보낸다. 안 누르면 REST_AUTO초 뒤 저절로 열림.
// restKind = 대화 상대: repair(약초꾼) · shop(쇠붙이 상인) · deal(수상한 상인) · chest(보물 상자)
export const REST_TIME=.3,REST_AUTO=14;
// 쉼터 치료 장면: '치료 받기'를 누르면 REPAIR_SHOW초 동안 체력이 차오르고 렌치 불꽃이 튐 → 끝나면 '치료 완료!' + 엽전, REPAIR_AFTER초 보여 준 뒤 다음으로
// (예전엔 0.3초 만에 끝나서 무슨 일이 있었는지 몰랐음)
export const REPAIR_SHOW=2.2,REPAIR_AFTER=1.1,REPAIR_TICK=.4;
function restRoom(a,name,open,after){const r=a.run,n=a.events.length;open();r.restHold={events:a.events.splice(n),perk:a.perkPending,deal:a.dealPending,shop:a.shopPending,after};
 r.restKind=name==='쉼터'?'repair':name==='주막 장터'?'shop':a.dealPending?'deal':'chest';a.perkPending=a.dealPending=a.shopPending=null;r.restName=name;r.phase='rest';r.restWait=true;r.timer=REST_AUTO;
 a.event('runRest',`보상 방 · ${name} — 싸움 없음! 카드를 눌러 보세요`,{owner:0});}
// 대화 끝 → 보상 공개
function openRest(a){const r=a.run,h=r.restHold||{},p=a.fighters[0];r.restWait=false;r.timer=REST_TIME;if(r.restKind==='repair'){r.repairT=REPAIR_SHOW;r.repairHealed=0;r.repairTick=0;r.timer=REPAIR_SHOW+REPAIR_AFTER;}a.effects.push({type:'shockRing',x:p.x,z:p.z,y:.3,life:.55,max:.55,big:true});
 if(h.after)h.after();a.event('runChest','',{owner:0});if(h.events){a.events.push(...h.events);h.events=null;}}
// 화면의 대화 창에서 '받기'를 누름 (rest-talk.js)
export function talkRest(a){const r=a.run;if(r?.phase!=='rest'||!r.restWait)return false;openRest(a);return true;}
function endRest(a,undo=false){const r=a.run,h=r.restHold||{};r.restHold=null;r.restWait=false;if(undo)for(let i=a.events.length-1;i>=0;i--)if(a.events[i].type==='runRest')a.events.splice(i,1);a.perkPending=h.perk||null;a.dealPending=h.deal||null;a.shopPending=h.shop||null;if(h.events)a.events.push(...h.events);if(!undo)r.phase='pick';}
function updateRest(a,dt){const r=a.run;r.timer-=dt;if(!r.restWait){if(r.repairT>0)repairStep(a,dt);if(r.timer<=0)endRest(a);return;}if(r.timer<=0)openRest(a);}
// 치료 장면 한 걸음: 앞 75% 동안 체력이 고르게 차오르고, REPAIR_TICK초마다 렌치 불꽃·딸깍 소리. 끝나면 엽전 + '치료 완료!'
function repairStep(a,dt){const r=a.run,p=a.fighters[0],fill=REPAIR_SHOW*.75;
 const RH=repairHeal(p.maxHp),want=Math.min(RH,RH*Math.min(1,(REPAIR_SHOW-r.repairT+dt)/fill)),add=want-r.repairHealed;if(add>0){r.repairHealed=want;p.hp=Math.min(p.maxHp,p.hp+add);}
 r.repairTick-=dt;if(r.repairTick<=0&&r.repairT>dt){r.repairTick=REPAIR_TICK;a.effects.push({type:'shockRing',x:p.x,z:p.z,y:.4,life:.4,max:.4});a.burst?.(p.x,p.z,0x7dff8a,10);a.event('repairTick','',{owner:0,x:p.x,y:2.4,z:p.z});}
 r.repairT-=dt;if(r.repairT>0)return;r.repairT=0;a.boltsPicked=(a.boltsPicked||0)+REPAIR_BOLTS;
 a.effects.push({type:'shockRing',x:p.x,z:p.z,y:.3,life:.6,max:.6,big:true},{type:'shockRing',x:p.x,z:p.z,y:.45,life:.4,max:.4,big:true});a.burst?.(p.x,p.z,0x7dff8a,26);a.shake=Math.max(a.shake||0,.18);
 a.event('runRepair',`치료 완료! 체력 +${repairHeal(a.fighters[0].maxHp)} · 엽전 +${REPAIR_BOLTS}`,{owner:0});}
function startRoom(a){const r=a.run,c=RUN_ROOMS[r.room],h=a.horde,p=a.fighters[0];applyRegion(a);applyRoomShape(a,pickRoomShape(a,r.room,c));const reg=runRegion(r);if(reg!==r.region){r.region=reg;a.event('runRegion',`챕터 ${r.chapter+1} · ${REGIONS[reg].intro}`,{owner:0,region:reg});}
 if(r.door==='repair'&&!c.elite&&!c.boss){r.cleared++;restRoom(a,'쉼터',()=>{},null);return;}
 if(r.door==='event'&&!c.elite&&!c.boss){let out;restRoom(a,'보물 방',()=>{out=rollEvent(a);});if(out!=='ambush'){r.cleared++;r.dealRoom=r.room;return;}endRest(a,true);r.door='risk';}
 const mods=doorMods(r.door);r.boltMul=mods.boltMul*chapterOf(r.chapter,r.hard).bolt/ROOM_COUNT/(chapterOf(r.chapter,r.hard).count||1);/* 2026-12-06 장마다 좀비 수(count)를 늘리면 엽전도 같이 늘어 장 2가 한 판 7천 닢 → 수만큼 나눠 장 엽전은 bolt로만 정함 *//* 좀비 수를 줄인 만큼 한 마리 엽전을 늘려 판 전체 엽전은 그대로 */r.minRarity=r.reward==='rare'?'rare':mods.minRarity;r.phase='fight';r.foeRoom=c.dmg||1;/* 방마다 좀비 공격 배수 (horde-plan.js dmg) */r.eliteArmed=false;r.hurt=false;r.lastHp=undefined;{const p=a.fighters[0],s=a.options.runRoomShield||0,ce=a.options.petCoreEvery||0;if(p&&s)p.shield=Math.max(p.shield||0,s);if(p&&a.options.petRoomShield)petCue(a,'보호막 '+a.options.petRoomShield);if(p&&ce&&r.room>0&&r.room%ce===0){bankCore(a,p);petCue(a,'기운 구슬 +1');}}const list=[],cnt=chapterOf(r.chapter,r.hard).count||1;for(const [k,n] of Object.entries(rollSpawn(a,r.room,c.spawn,r.door)))for(let i=0;i<Math.round(n*cnt);i++)list.push(k);if(r.room>0&&!c.boss&&!c.elite&&clutterKeep(r.chapter||0,r.room)<=0)for(let i=0;i<OPEN_ROOM_BONUS;i++)list.push('grunt');for(let i=list.length-1;i>0;i--){const j=Math.floor(a.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}if(r.door==='hunt')list.splice(1,0,'carrier','carrier','carrier');applyVariants(a,list,r.room,c);applyRule(a,list);limitKinds(a,list,r.chapter||0,r.room,(r.door==='hunt'||r.rule==='coreRain')?'carrier':null);/* 2026-12-06 「보따리 떼」 규칙의 보따리 좀비 +2가 종류 제한에 걸려 사라지던 것 고침 */const thinK=thinGrunts(list,GRUNT_PLAN[r.room]!=null?Math.round(GRUNT_PLAN[r.room]*(chapterOf(r.chapter,r.hard).count||1)):null);r.boltMul/=thinK;/* 줄어든 만큼 한 마리 엽전 늘림 */moreShooters(list);if(r.dangerNext){const extra=Math.ceil(list.length*(r.dangerNext-1));for(let i=0;i<extra;i++)list.push(list[i%list.length]);r.dangerNext=0;r.boltMul*=1.5;}{const gk=roomGrow(r.room,c);if(gk>1){const extra=Math.round(list.length*(gk-1));for(let i=0;i<extra;i++)list.push(list[i%list.length]);r.boltMul/=gk;/* 늘어난 만큼 한 마리 엽전 줄여 판 전체 엽전은 그대로 */}}h.queue=list;a.shots=[];a.rocks=[];a.rockBits=[];a.sickles=[];r.start=h.kills;r.need=list.length;h.goal=h.kills+list.length;h.grunts=h.grunts.filter(g=>!g.nest);placeNests(a,c);a.warns=[];a.pots=[];a.fires=[];a.wisps=[];a.mire=[];a.corpses=[];r.seen=r.seen||[];for(const k of Object.keys(c.spawn))if(KIND_INTRO[k]&&!r.seen.includes(k)){r.seen.push(k);if(!TEST.quiet)r.intro=KIND_INTRO[k];}const ch=chapterOf(r.chapter,r.hard),fh=a.options.runFoeHp||1;h.maxAlive=Math.round(c.alive*(1+((ch.count||1)-1)*.5))+ch.alive;h.hp=Math.round(c.hp*mods.hpMul*ch.hp*fh);h.spawnTimer=.6;h.gap=c.gap||0;h.surge=(c.surge||[]).map(([t,n])=>({t,n:Math.max(1,Math.round(n*thinK))}));h.maxAlive=Math.max(4,Math.round(h.maxAlive*thinK));r.lastKillDone=false;if(r.reward==='coin')r.boltMul*=2;if(r.reward==='issen'&&p)p.issenCharge=ISSEN.kills;h.waveGo=false;h.waveN=isRoad(a)&&WAVE.on&&r.room>=WAVE.fromRoom&&!c.boss?Math.min(list.length-1,Math.max(WAVE.min,Math.round(list.length*WAVE.share))):0;/* 떼 몫 (horde.js) */h.pack=null;h.roomT=0;h.started=true;const e=a.fighters[1];r.eliteOn=false;if(e&&(c.elite||c.boss)){if(!r.base)r.base={maxHp:Math.round(e.maxHp*ch.hp*fh),dmg:e.damageBonus||0};const bt=BOSS_TYPES[r.bossLook]?r.bossLook:'crusher';e.bossType=c.boss?bt:null;e.look=c.boss?(BOSS_TYPES[bt].look||bt):'hunter';if(c.boss){e.boss=true;e.bossScale=BOSS_TYPES[bt].scale||1.35;e.maxHp=Math.round(r.base.maxHp*BOSS_RUN_HP*(ch.bossHp||1));e.bossCool=3.2;e.bossSlam=0;e.bossRage=false;e.name='보스 · '+BOSS_TYPES[bt].name;}else{e.boss=false;e.bossScale=1;e.maxHp=Math.round(r.base.maxHp*MID_BOSS_HP);e.name='정예 검객';/* 2026-12-06 옛 이름 「떠도는 좀비 · 보따리」가 KO 알림에 나옴 */}e.respawn=.05;r.eliteOn=true;r.eliteDown=false;}
if(c.boss)a.inkGift=1;/* 2026-12-24 보스 방에 들어갈 때 먹 한 단: 마지막 싸움에서 붓을 꼭 한 번 쓰게 */
a.event('runRoom',c.boss?`${chapterOf(r.chapter,r.hard).name} 보스 등장 — ${(BOSS_TYPES[r.bossLook]||BOSS_TYPES.crusher).name}!`:c.elite?`방 ${r.room+1} · 정예 검객 등장! 깨면 점괘판`:`방 ${r.room+1} / ${r.rooms}`+(r.door!=='fight'&&DOORS[r.door]?` · ${DOORS[r.door].name}`:''),{owner:0});r.intro=null;/* 2026-12-05 사용자: 방 시작 때 뜨던 「새 적 · …」 상자 없앰 */}

/* 상자 줍기 시간 (2026-11-28 사용자 요청: 보상 상자도 직접 주움): 방을 깼을 때 바닥에 상자가 있으면 LOOT_WAIT초 동안 기다림.
   다 주우면 바로, 시간이 지나면 남은 상자는 사라지고 카드 고르기(마지막 방이면 결과)로 넘어감 */
export const LOOT_WAIT=6;
const chestsLeft=a=>(a.chestDrops||[]).some(c=>!c.done&&c.vanish==null);
function roomDone(a){const r=a.run,p=a.fighters[0];
if(!r.looted){r.looted=true;if((r.cleared+1)%ROOM_EVERY===0||r.reward==='chest')dropChest(a,p.x+1.2,p.z,0);/* 방 3개마다 나무 상자 */if(chestsLeft(a)){r.phase='loot';r.lootT=LOOT_WAIT;a.horde.maxAlive=0;for(const g of a.horde.grunts)if(!g.dead&&!g.landed)g.dead=true;a.event('runLoot','보상 상자!',{owner:0});return;}}
r.looted=false;r.cleared++;/* 조선 검객: 방을 깨면 못 주운 엽전은 사라짐 (빨아들이기는 나중에 자석 아이템으로) */if(a.loot)a.loot=p.coinSweep?a.loot.filter(b=>!b.done).map(b=>(b.sweep=1,b.wait=0,b)):a.loot.filter(b=>b.f0&&!b.done);/* 엽전 자석 카드 3단계: 남은 엽전 전부 끌어옴 */magnetClear(a);clearRule(a);r.phase='clear';a.horde.maxAlive=0;for(const g of a.horde.grunts)if(!g.dead&&!g.landed)g.dead=true;p.hp=Math.min(p.maxHp,p.hp+RUN_ROOM_HEAL+(a.options.runRoomHeal||0));if(a.options.petRoomHeal)petCue(a,'생명 +'+a.options.petRoomHeal);if(r.petBolt){petCue(a,'엽전 +'+r.petBolt);r.petBolt=0;}if(r.room>=r.rooms-1){r.won=true;a.event('runClear','보스 격파! 도전 성공',{owner:0});a.horde.kills=Math.max(a.horde.kills,a.horde.goal);a.finish();return;}a.hitstop=Math.max(a.hitstop||0,.14);a.shake=Math.max(a.shake||0,.22);a.effects.push({type:'shockRing',x:p.x,z:p.z,y:.3,life:.7,max:.7,big:true});const c=RUN_ROOMS[r.room],fortune=c.elite&&!c.boss;cardOnRoomClear(a);if(!r.hurt)r.cleanRooms=(r.cleanRooms||0)+1;r.hurt=false;a.event('runRoomClear',`방 ${r.room+1} 클리어!`,{owner:0,sub:fortune?'점괘판이 열려요!':undefined});if(fortune){a.fortunePending={pulls:fortunePulls(r),done:0,log:[],cards:null};r.firstRare=false;a.perkStep=r.room+1;a.perkMid=false;r.phase='pick';a.event('runSlot','점괘판!',{owner:0,pulls:a.fortunePending.pulls,x:p.x,y:3,z:p.z});return;}/* 점괘판(fortune.js): 정예 방은 카드 대신 점괘판 → 다 당긴 뒤 카드 */const relic=ROOM_CARDS&&(r.relicN||0)<RELIC_AT.length&&r.room>=RELIC_AT[r.relicN||0]&&r.room<r.rooms-1;const out=ROOM_CARDS?offerCards(a,p,3,r.offerMin=relic?'relic':c.elite||r.firstRare?'rare':r.minRarity):[];if(relic&&out.length){r.relicN=(r.relicN||0)+1;a.event('relicOffer','유물 발견! 하나 고르세요',{owner:0});}r.firstRare=false;a.perkStep=r.room+1;a.perkMid=false;if(out.length){a.perkPending=out;a.event('perkOffer','',{owner:0,choices:out});}r.phase='pick';}

// 매 프레임: 방 진행 상태 확인
export function updateRun(a,dt){const r=a.run;if(!r||a.finished||!a.running)return;tickBarricade(a,dt);tickDark(a,dt);applyRegion(a);a.carrierBonus=cardCarrierEscape(a);cardUpdate(a,dt);updateRoom(a,dt);updateRule(a,dt);a.time=Math.max(a.time,60);const p=a.fighters[0],e=a.fighters[1];
 // 쓰러짐: 이어하기(광고)를 물어볼 수 있으면 멈추고 기다림(a.onDowned가 true) → revivePlayer 또는 giveUpRun
 /* 쓰러지는 장면 (2026-11-29 사용자 요청: 팍 끝나지 말고 느린 화면으로 쓰러지는 모습을 보여 주고 끝) — 진짜 시간 DYING_TIME초, 그동안 game.js가 시간을 DYING_SLOW배로 늦춤 */
 if(p.respawn>0&&!r.dead&&!r.downed){if(r.dyingT==null){r.dyingT=DYING_TIME;a.event('runDying','',{owner:0});}if(r.dyingT>0){r.dyingT-=dt/DYING_SLOW;return;}}
 if(p.respawn>0&&!r.dead){if(r.downed)return;if(!r.revived&&a.onDowned?.(a)){r.downed=true;a.running=false;return;}endRun(a);return;}
 if(r.eliteOn&&e){if(e.respawn<=0){if(!r.eliteArmed){const [sx,sz]=freeSpot(a);e.x=sx;e.z=sz;r.lx=undefined;}r.eliteArmed=true;unstick(a,e,dt);}else if(r.eliteArmed&&e.respawn<1e8){r.eliteOn=false;r.eliteDown=true;e.respawn=1e9;}}
 updateWarns(a,dt);runCores(a,dt);if(r.phase==='fight'){if(p.hp<(r.lastHp??p.hp)-.01)r.hurt=true;r.lastHp=p.hp;/* 점괘판 보너스: 안 맞고 깬 방 세기 */const c=RUN_ROOMS[r.room],alive=a.horde.grunts.some(g=>!g.dead);if(r.hold)return;levelTick(a);midCard(a);if(a.horde.kills>=a.horde.goal&&!alive&&!r.eliteOn)roomDone(a);else if(a.horde.kills>=a.horde.goal&&!a.horde.grunts.some(g=>g.nest&&!g.dead))a.horde.maxAlive=0;return;}
 if(r.phase==='loot'){r.lootT-=dt;if(!chestsLeft(a)||r.lootT<=0)roomDone(a);return;}
 if(r.phase==='pick'){if(a.fortunePending){if(typeof document==='undefined')fortuneAuto(a);return;}if(a.perkPending||a.dealPending||a.shopPending)return;if(r.dealRoom!==r.room){r.dealRoom=r.room;const deals=rollDeal(a);if(deals){a.dealPending=deals;a.event('dealOffer','도깨비가 거래를 걸어요!',{owner:0,choices:deals});return;}}r.room++;if(r.map){const ch=mapChoices(r);if(ch.length>1){a.roomPending=ch.slice();a.event('roomOffer','',{owner:0,choices:ch,map:true});r.phase='path';}else{setNode(r,ch[0]??0);r.phase='gap';r.timer=RUN_GAP;}return;}const nx=RUN_ROOMS[r.room],doors=offerDoors(a,r.room,!nx||nx.elite||nx.boss);if(doors){a.roomPending=doors;a.event('roomOffer','',{owner:0,choices:doors});r.phase='path';}else{r.door='fight';r.phase='gap';r.timer=RUN_GAP;}return;}
 if(r.phase==='startShop'){if(a.shopPending)return;a.shopStart=false;r.phase='gap';r.timer=1.2;return;}
 if(r.phase==='rest'){updateRest(a,dt);return;}
 if(r.phase==='path'){if(a.roomPending)return;r.phase='gap';r.timer=RUN_GAP;return;}
 if(r.phase==='march'){if(pastGate(a)){takeGateReward(a,r,a.fighters[0]);shiftRoad(a);r.marched=true;r.phase='gap';r.timer=.05;}return;}
 if(r.phase==='gap'){/* 돌파길: 다음 방으로 가기 전에 성문을 열고 걸어 올라가게 함 */if(isRoad(a)&&r.room>0&&!r.marched){r.phase='march';a.horde.maxAlive=0;r.gateRew=rollGateRewards(a,r);a.event('roadMarch',r.gateRew?'성문이 열렸다! 원하는 보상 쪽으로 지나가세요':'성문이 열렸다! 위로 나아가세요',{owner:0});return;}r.timer-=dt;if(r.timer<=0){r.marched=false;startRoom(a);}}}

// 기운 구슬(도전 전용): 보따리 좀비를 잡으면 하나 떨어짐. 하나만 주워도 바로 각성. RUN_CORE_LIFE초 안에 안 주우면 사라짐
export const RUN_CORE_LIFE=8,RUN_CORE_SHOCK=30;
// 각성 없앰 (사용자 요청 2026-11-28): 기운 구슬이 안 떨어지면 각성 버튼·저장도 안 생김. 되살리려면 true
export const AWAKEN_ON=false;
export function dropRunCore(a,x,z){if(!AWAKEN_ON)return;const L=a.layout||{},bx=8.4*(L.xScale||1),bz=6.4*(L.zScale||1);x=Math.max(-bx,Math.min(bx,x));z=Math.max(-bz,Math.min(bz,z));a.pickups.push({type:'core',run:true,x,z,y:0,age:0,settle:.55,life:RUN_CORE_LIFE*cardCoreMul(a),magnet:true});a.effects.push({type:'shockRing',x,z,y:.3,life:.5,max:.5,big:true});a.burst(x,z,0x7ff6ff,22);a.burst(x,z,0xffd559,16);a.shake=Math.max(a.shake,.2);a.hitstop=Math.max(a.hitstop||0,.08);a.event('runCoreDrop','기운 구슬 등장! 주우면 각성',{owner:0,x,y:2.4,z});}
function runCores(a,dt){const p=a.fighters[0];for(const q of a.pickups){if(!q.run)continue;q.settle=Math.max(0,(q.settle||0)-dt);q.life-=dt;const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);const R=3.2*cardCoreMul(a);if(q.settle<=0&&d<R&&d>.05&&p.respawn<=0){const k=Math.min(1,(R-d)/R)*7*dt;q.x+=dx/d*k;q.z+=dz/d*k;}if(q.life<=0)a.event('runCoreFade','기운 구슬이 꺼졌어요…',{owner:0,x:q.x,y:1.5,z:q.z});}a.pickups=a.pickups.filter(q=>!q.run||q.life>0);}
export function runCorePickup(a,f,q){a.hitstop=Math.max(a.hitstop||0,.12);a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3,life:.55,max:.55,big:true});a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.4,life:.35,max:.35,big:true});a.effects.push({type:'coreCollect',x:q.x,z:q.z,y:.25,life:.4,max:.4});a.burst(f.x,f.z,0x7ff6ff,30);a.burst(f.x,f.z,0xffd559,24);a.shake=Math.max(a.shake,.35);for(const g of a.horde.grunts){if(g.dead||!g.landed)continue;const dx=g.x-f.x,dz=g.z-f.z,d=Math.hypot(dx,dz);if(d<4.2)hurtGrunt(a,g,RUN_CORE_SHOCK,dx||.01,dz,9,true);}a.metrics.cells=(a.metrics.cells||0)+1;bankCore(a,f);}

// ── 각성 타이밍: 기운 구슬은 주우면 저장(최대 3개), 각성 버튼으로 원할 때 각성. 많이 모아 쓸수록 길고 셈
export const CORE_BANK_MAX=3;
export const OVERLOAD={1:{name:'각성',mul:1,pow:1,shock:4.2},2:{name:'강한 각성',mul:1.45,pow:1.2,shock:5},3:{name:'완전 각성',mul:2,pow:1.5,shock:6.5}};
function bankCore(a,f){const r=a.run,full=(r.coreBank||0)>=CORE_BANK_MAX;
 if(!full)r.coreBank=(r.coreBank||0)+1;else if(f.robot>0){f.robot=f.robotMax;f.inv=Math.max(f.inv,.7);}
 const n=r.coreBank;a.event('runCore',full?'기운 구슬 가득! 각성 버튼을 눌러요':`기운 구슬 저장 ${n} / ${CORE_BANK_MAX}`,{owner:0,n,x:f.x,y:3,z:f.z});
 if(!r.coreHelp){r.coreHelp=true;a.event('runIntro','기운 구슬 저장! 각성 버튼으로 각성 — 3개 모아 쓰면 완전 각성',{owner:0});}}
// 각성 버튼: 저장한 기운 구슬을 전부 써서 각성. 1개 = 보통, 2개 = 1.45배 길고 공격 1.2배, 3개 = 2배 길고 공격 1.5배 + 큰 충격파
export function useOverload(a){const r=a.run,f=a.fighters[0];if(!r||!f||!a.running||a.finished||!(r.coreBank>0)||f.robot>0||f.respawn>0||r.phase!=='fight'&&r.phase!=='gap')return false;
 const n=Math.min(CORE_BANK_MAX,r.coreBank),O=OVERLOAD[n];r.coreBank=0;r.overloads=(r.overloads||0)+1;
 f.transformCooldown=0;a.transform(f);f.robot*=O.mul;f.robotMax=f.robot;f.overPow=O.pow;f.inv=Math.max(f.inv||0,.6);
 for(let i=0;i<n;i++)a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3+i*.1,life:.45+i*.15,max:.45+i*.15,big:true});
 if(n>=3)a.effects.push({type:'fxOverBlast',x:f.x,z:f.z,y:.5,life:.8,max:.8});
 a.burst(f.x,f.z,0x7ff6ff,20+n*12);a.shake=Math.max(a.shake,.25+n*.1);a.hitstop=Math.max(a.hitstop||0,.08+n*.04);
 for(const g of a.horde.grunts){if(g.dead||!g.landed)continue;const dx=g.x-f.x,dz=g.z-f.z;if(Math.hypot(dx,dz)<O.shock)hurtGrunt(a,g,RUN_CORE_SHOCK*n,dx||.01,dz,8+n*2,true);}
 a.event('overload',n>=3?'완전 각성! 공격 1.5배':`${O.name}!`,{owner:0,n,x:f.x,y:3.4,z:f.z});return true;}
// 다음 방 문 고르기 (game.js 문 선택 화면에서 부름)
// 다시 뽑기: 한 도전에 RUN_REROLLS번. 같은 등급 조건으로 카드 3장을 새로 뽑는다
export function rerollPerks(a){const r=a.run;if(!r||!a.perkPending||!(r.rerolls>0))return false;const out=offerCards(a,a.fighters[0],3,r.offerMin);if(!out.length)return false;r.rerolls--;a.perkPending=out;a.event('perkReroll','',{owner:0,choices:out});return true;}
// ── 암시장 거래: 방을 깬 뒤 가끔 수상한 쇠붙이 상인이 나타나 거래를 건다. 지금 세지는 대신 무언가를 내놓는 선택
// 한 챕터에 최대 DEAL_MAX번(1번), 방 2~8 사이에 DEAL_CHANCE 확률 (방 6까지 한 번도 안 나왔으면 꼭 나옴). 하나 고르거나 그냥 지나감
// DEALS_ON: 게임을 단순하게 하려고 2026-11-24에 껐음 (방 깬 뒤 상인·수상한 방 상인 둘 다 안 나옴). 다시 켜려면 true
export const DEALS_ON=true;   // 2026-12-03 다시 켬: 「도깨비 거래」 (사용자 깊이 계획 2단계 — 위험과 보상을 직접 고르는 선택)
export const DEAL_MAX=1,DEAL_CHANCE=.35,DEAL_BOLTS=25,DEAL_HP=.8,DEAL_DANGER=1.5;
export const DEALS={
 blood:{name:'피 한 사발',cost:'최대 체력 20%',give:'전설 카드',art:'overBlast'},
 scrap:{name:'엽전 흥정',cost:`엽전 ${DEAL_BOLTS}개`,give:'카드 1장 강화',art:'boltLuck'},
 risky:{name:'도깨비 내기',cost:'다음 방 적 +50%',give:'희귀 카드 2장',art:'blast'},
 pawn:{name:'기운 구슬 담보',cost:'저장한 기운 구슬 1개',give:'뽑기 +2 · 완전 회복',art:'coreHunter'},
};
const pickFrom=(a,ids)=>ids.length?ids[Math.floor(a.random()*ids.length)]:null;
const freshCards=(f,rar)=>Object.keys(CARDS).filter(id=>CARDS[id].rarity===rar&&!cardMaxed(f,id)&&!DASH_CARDS.has(id));
export function dealCan(a,k){const r=a.run,f=a.fighters[0];if(!r||!f)return false;if((k==='blood'||k==='risky')&&(r.chapter??1)===0)return false;   // 희귀를 주는 거래는 챕터 2부터
 if(k==='blood')return f.maxHp>=60&&(freshCards(f,'epic').length||freshCards(f,'rare').length)>0;
 if(k==='scrap')return (a.boltsPicked||0)>=DEAL_BOLTS&&Object.keys(CARDS).some(id=>cardLevel(f,id)&&!cardMaxed(f,id));
 if(k==='risky'){const nx=RUN_ROOMS[r.room+1];return !!nx&&!nx.boss&&freshCards(f,'rare').length>0;}
 if(k==='pawn')return (r.coreBank||0)>0;return false;}
function rollDeal(a){const r=a.run;if(!DEALS_ON||(r.deals||0)>=DEAL_MAX||r.room<1||r.room>r.rooms-3)return null;
 const force=r.room>=5&&!r.deals;if(!force&&a.random()>=DEAL_CHANCE)return null;
 const ok=Object.keys(DEALS).filter(k=>dealCan(a,k));for(let i=ok.length-1;i>0;i--){const j=Math.floor(a.random()*(i+1));[ok[i],ok[j]]=[ok[j],ok[i]];}
 if(!ok.length)return null;r.deals=(r.deals||0)+1;return ok.slice(0,3);}
// 거래 고르기 (k === 'skip'이면 그냥 지나감)
export function chooseDeal(a,k){const r=a.run,f=a.fighters[0];if(!a.dealPending)return false;if(k==='skip'){a.dealPending=null;a.event('dealSkip','도깨비가 아쉬워하며 사라져요',{owner:0});return true;}
 if(!a.dealPending.includes(k)||!dealCan(a,k))return false;a.dealPending=null;const got=[];
 const take=id=>{if(id&&applyCard(a,f,id,placeRunTurret))got.push(CARDS[id].name);};
 if(k==='blood'){f.maxHp=Math.round(f.maxHp*DEAL_HP);f.hp=Math.min(f.hp,f.maxHp);take(pickFrom(a,freshCards(f,'epic'))||pickFrom(a,freshCards(f,'rare')));}
 if(k==='scrap'){a.boltsPicked-=DEAL_BOLTS;take(pickFrom(a,Object.keys(CARDS).filter(id=>cardLevel(f,id)&&!cardMaxed(f,id))));}
 if(k==='risky'){r.dangerNext=DEAL_DANGER;take(pickFrom(a,freshCards(f,'rare')));take(pickFrom(a,freshCards(f,'rare')));}
 if(k==='pawn'){r.coreBank--;r.rerolls=(r.rerolls||0)+2;f.hp=f.maxHp;}
 a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3,life:.6,max:.6,big:true});a.burst?.(f.x,f.z,0xc58cff,26);a.shake=Math.max(a.shake||0,.2);
 a.event('dealPick',`거래 성사 — ${got.length?got.join(' · ')+'!':DEALS[k].give}`,{owner:0,deal:k,x:f.x,y:3,z:f.z});return true;}

// ── 주막 장터: 엽전(이번 판에 주운 것)로 산다. 물건 표와 값은 여기만 고치면 됨
export const SHOP_COST={card:24,rare:42,heal:18,reroll:12},SHOP_HEAL=40;
// 출발 전 장터: 지금은 끔(START_SHOP=false, 사용자 요청) — 켜면 판 시작 때만 열림. 모아 둔 엽전(profile.coins)으로 삼. 치료는 없음(처음엔 체력이 꽉 참)
// 방을 깬 뒤 카드 고르기: 켬 (사용자: 라운드마다 카드 나와야 함)
export const ROOM_CARDS=true;
// 큰 방(6~9번 방 = 0부터 세면 5~8)은 좀비를 절반(MID_CARD_AT) 잡았을 때 카드 한 번 더 → 한 판 약 13번 (2026-11-28 사용자와 정함)
export const MID_CARD_ROOMS=[],MID_CARD_AT=.5;   /* 2026-12-04 레벨업 카드(LEVEL)로 바뀌어서 끔 (전 [5,6,7,8]) */
// 판 안 레벨 (2026-12-04 사용자 「초반에 레벨업을 쉽게, 한 레벨 오를 때마다 강화 카드」): 좀비 1마리 = 경험치 1. need[레벨-1]마리 잡으면 레벨업 → 카드 3장 중 고르기
//   처음엔 3·4·5마리로 금방 오르고 점점 늘어남. 표에 없는 레벨은 마지막 값 + more씩. 판마다 1레벨부터
export const LEVEL={on:true,need:[3,5,8,12,16,21,27,34,42,50],more:10};   /* 2026-12-05 사용자 「3·4방부터 너무 세짐」: 시뮬레이션에서 판당 카드 26장 → 레벨업을 뒤로 갈수록 느리게 (전 3,4,5,…,14 / +2) */
export const levelNeed=lv=>LEVEL.need[lv-1]??(LEVEL.need[LEVEL.need.length-1]+(lv-LEVEL.need.length)*LEVEL.more);
function levelTick(a){const r=a.run,h=a.horde;if(!LEVEL.on||!ROOM_CARDS)return;r.lv=r.lv||1;r.xp=r.xp||0;if(r.xpK==null||r.xpK>h.kills)r.xpK=h.kills;if(h.kills>r.xpK){r.xp+=h.kills-r.xpK;r.xpK=h.kills;}r.xpNeed=levelNeed(r.lv);
 if(r.xp<r.xpNeed||a.perkPending||a.dealPending||a.shopPending)return;r.xp-=r.xpNeed;r.lv++;r.xpNeed=levelNeed(r.lv);const p=a.fighters[0];/* 레벨 업 글씨·소리는 game.js runTopTick 의 onLevel 이 냄 */a.effects.push({type:'shockRing',x:p.x,z:p.z,y:.3,life:.5,max:.5,big:true});
 const out=offerCards(a,p,3,r.minRarity);if(!out.length)return;a.perkMid=true;a.perkStep=r.room+1;a.perkPending=out;a.event('perkOffer','',{owner:0,choices:out});}
function midCard(a){const r=a.run,h=a.horde;if(!ROOM_CARDS||r.midRoom===r.room||!MID_CARD_ROOMS.includes(r.room)||a.perkPending||!(h.goal>0)||h.kills<h.goal*MID_CARD_AT)return;
 r.midRoom=r.room;const p=a.fighters[0],out=offerCards(a,p,3,r.minRarity);if(!out.length)return;a.perkMid=true;a.perkStep=r.room+1;a.perkPending=out;a.event('perkOffer','',{owner:0,choices:out});}
export const START_SHOP=false,START_SHOP_COST={card:60,rare:120,reroll:30};
// 출발 엽전: 판마다 시작할 때 공짜로 주는 엽전. 장터에서 먼저 쓰이고, 모자라면 모아 둔 엽전으로. 남으면 출발할 때 사라짐
export const START_PURSE=120;
// 상점 희귀 칸: 챕터 2부터. 챕터 1은 일반 카드 3장
function rollShop(a,start=false){const p=a.fighters[0],r=a.run,C=start?START_SHOP_COST:SHOP_COST,rareOk=(r.chapter??1)>0,c=offerCards(a,p,rareOk?2:3,null),rare=rareOk?offerCards(a,p,3,'rare').filter(k=>!c.includes(k)).slice(0,1):[];
 return [...c.map(id=>({k:'card',id,cost:C.card})),...rare.map(id=>({k:'card',id,cost:C.rare,rare:true})),...(start?[]:[{k:'heal',cost:C.heal},{k:'reroll',cost:C.reroll}])];}
// 출발 전 장터 '다시 뽑기' 작은 버튼: 엽전 START_SHOP_COST.reroll 쓰고 안 산 카드를 새로 뽑음
export function rerollStartShop(a,wallet){const L=a.shopPending,C=START_SHOP_COST.reroll;if(!a.shopStart||!L||wallet.have()<C||!L.some(it=>!it.sold))return false;wallet.spend(C);const fresh=rollShop(a,true);for(let i=0;i<L.length;i++)if(!L[i].sold&&fresh[i])L[i]=fresh[i];a.event('shopBuy','',{owner:0,item:'reroll'});return true;}
// wallet: 출발 전 장터는 game.js가 모아 둔 엽전 지갑을 넘김 {have(),spend(n)}. 없으면 이번 판 엽전
export function buyShop(a,i,wallet=null){const it=a.shopPending?.[i],p=a.fighters[0],have=wallet?wallet.have():(a.boltsPicked||0);if(!it||it.sold||have<it.cost)return false;
 if(it.k==='heal'&&p.hp>=p.maxHp)return false;if(wallet)wallet.spend(it.cost);else a.boltsPicked-=it.cost;it.sold=true;
 if(it.k==='card'){applyCard(a,p,it.id,placeRunTurret);a.event('perkPick',CARDS[it.id].name+'!',{owner:0,key:it.id,x:p.x,y:p.y+2.6,z:p.z});}
 else if(it.k==='heal'){p.hp=Math.min(p.maxHp,p.hp+SHOP_HEAL);a.event('runRepair',`치료 +${SHOP_HEAL}`,{owner:0});}
 else if(it.k==='reroll'){a.run.rerolls=(a.run.rerolls||0)+1;}
 a.event('shopBuy','',{owner:0,item:it.k});return true;}
export function leaveShop(a){if(!a.shopPending)return false;a.shopPending=null;a.shopStart=false;a.startPurse=0;a.event('shopLeave','',{owner:0});return true;}
// ── 수상한 방(?): 상인 · 보물 상자 · 매복 중 하나. 'ambush'면 위험 구역 싸움이 된다
export const EVENT_WEIGHT={chest:1};   // 보물 방 = 늘 보물 상자 (상인·매복은 뺌 — 단순하게)
function rollEvent(a){const r=a.run,p=a.fighters[0],deals=Object.keys(DEALS).filter(k=>dealCan(a,k));
 const pool=Object.keys(EVENT_WEIGHT).filter(k=>k!=='merchant'||DEALS_ON&&deals.length>=2);let t=a.random()*pool.reduce((n,k)=>n+EVENT_WEIGHT[k],0),pick=pool[pool.length-1];for(const k of pool){t-=EVENT_WEIGHT[k];if(t<=0){pick=k;break;}}
 if(pick==='merchant'){for(let i=deals.length-1;i>0;i--){const j=Math.floor(a.random()*(i+1));[deals[i],deals[j]]=[deals[j],deals[i]];}a.dealPending=deals.slice(0,3);a.event('dealOffer','수상한 방 — 쇠붙이 상인이 기다리고 있어요',{owner:0,choices:a.dealPending});}
 else if(pick==='chest'){const out=offerCards(a,p,3,'rare');a.perkStep=r.room+1;if(out.length){a.perkPending=out;a.event('perkOffer','',{owner:0,choices:out});}a.event('eventChest',(r.chapter??1)===0?'보물 방 — 보물 상자! 카드 1장':'보물 방 — 보물 상자! 희귀 카드',{owner:0});}
 else a.event('eventAmbush','수상한 방 — 매복이다!',{owner:0});
 return pick;}
export function chooseDoor(a,door){const r=a.run;if(r?.map&&a.roomPending){const i=typeof door==='number'?door:a.roomPending.find(j=>r.map[r.room]?.[j]?.k===door);if(!a.roomPending.includes(i)||!setNode(r,i))return false;a.roomPending=null;const node=r.map[r.room][i];a.event('roomPick',NODES[node.k].name,{owner:0,door:node.k});return true;}if(!a.roomPending?.includes(door))return false;a.roomPending=null;a.run.door=door;a.event('roomPick',DOORS[door].name,{owner:0,door});return true;}
// 결과: 끝까지 깼는지, 몇 방 깼는지
export function runOutcome(a){const r=a.run;return {won:!!r.won,passed:r.cleared>=1};}

// 쓰러져서 판 끝
export const DYING_TIME=1.5,DYING_SLOW=.3;
function endRun(a){const r=a.run;r.downed=false;r.dead=true;a.event('runDead','쓰러졌습니다',{owner:0});a.finish();}
// 이어하기 (한 판에 1번): 그 자리에서 체력 절반, 잠깐 무적, 주변 좀비를 밀어냄
export function revivePlayer(a){const r=a.run,p=a.fighters[0];if(!r||!r.downed||r.revived)return false;
 r.downed=false;r.revived=true;r.dyingT=null;p.respawn=0;p.hp=Math.round(p.maxHp*AD_RULES.reviveHp);p.inv=AD_RULES.reviveInv;p.spawnGlow=2;p.knockX=p.knockZ=0;p.dropIn=.3;
 for(const g of a.horde.grunts){if(g.dead)continue;const dx=g.x-p.x,dz=g.z-p.z,d=Math.hypot(dx,dz)||1;if(d<AD_RULES.reviveRadius){g.knockX=(g.knockX||0)+dx/d*AD_RULES.reviveKnock;g.knockZ=(g.knockZ||0)+dz/d*AD_RULES.reviveKnock;}}
 a.effects.push({type:'respawn',id:0,x:p.x,z:p.z,y:.2,life:1.15,max:1.15});a.event('respawn','다시 일어났다! · 잠깐 무적',{owner:0});a.running=true;return true;}
// 이어하지 않음 → 판 끝
export function giveUpRun(a){if(!a.run?.downed)return false;endRun(a);return true;}
// 스스로 그만두기 (일시정지 창): 쓰러졌을 때와 똑같이 정산하되 「쓰러졌다」 알림은 없음
export function quitRun(a){const r=a.run;if(!r||a.finished)return false;r.downed=false;r.dyingT=null;r.dead=true;r.quit=true;a.finish();return true;}
export const _startRoom=startRoom;   // 시험용 (방 구성 세기)
