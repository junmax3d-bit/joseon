import { ROAD, isRoad, roadSpot, roadQuiet } from './road.js';
import {TEST} from './test-mode.js';
import {updateChests,dropChest,ELITE_CHANCE} from './chests.js';   // 보물 상자
import {SURGE,WAVE,HORDE_CAP,NO_GUNS,GUN_FOES,DEATH_FX} from './horde-plan.js';
import {zfxHit,zfxDeath,zfxDig,zfxLand,zfxSeal,zfxDust,RISE,nestLook} from './zfx.js';
import {issenGain} from './dash-heat.js';
// 2026-12-04 처형: 단단한 좀비(변종·챕터 대표·돌진·화포)는 생명이 at 아래로 떨어지면 time초 무릎 꿇음(빨간 「斬」 도장) → 아무 공격이나 닿으면 처형: 한 방 + 엽전 coins닢 + 체력 heal(최대의 비율)
export const EXEC={at:.38,time:1.7,coins:6,heal:.05};
const execable=g=>!!g.mod||isSig(g.kind)||g.kind==='charger'||g.kind==='cannon'||g.kind==='mole';
import {magnetDrop,magnetTick} from './magnet-item.js';
// 무리전: 작은 좀비가 몰려오고, 맞을수록 갑옷 조각이 떨어지다 산산조각 나는 시스템.
// 시험판으로 경기 2·3(stage 1·2)에만 켜져 있음. HORDE_STAGES에 경기 번호를 넣으면 다른 경기도 무리전이 됨.
// goal: 베어야 하는 검객 수, maxAlive: 동시에 나와 있는 최대 수, hp: 좀비 체력
import {parseKind,varHp,variantInit,foeK,variantHurt,variantDeath,variantTick,SIGNATURE} from './foe-variants.js';
// 2026-12-04 잡는 맛: 첫 타는 더 크게 밀리며 휘청 · 쓰러진 좀비는 맞은 쪽으로 튕겨 나가며 넘어짐(corpses) · 챕터 대표 좀비는 엽전 더
export const FEEL={firstKnock:1.7,firstStagger:.45,fly:5,flyHeavy:7.5,flyPower:13,flyTime:.3,corpseLife:.95,corpseMax:14,sigCoins:2,sigValue:2};
let SIG_KINDS=null;const isSig=k=>(SIG_KINDS||(SIG_KINDS=new Set(SIGNATURE.flat()))).has(k);
import {lowGravOn,LOW_GRAV} from './run-rules.js';
import {KINDS,kindStep,updateShots,bomberBlast,chargerWall,ROOF_SHOOTER} from './enemies.js';
import {dropRunCore,AWAKEN_ON} from './run.js';
import {cardDamage,cardOnKill,cardOnCount,cardLoot,cardOnPlate} from './run-cards.js';
import {tallyHit,withFam,famHit} from './fam-procs.js';
export const HORDE_STAGES={1:{goal:45,maxAlive:7,hp:18},2:{goal:60,maxAlive:8,hp:20}};
// 좀비: 이동 속도, 공격 거리, 공격 예고(초), 피해, 동시에 공격 준비할 수 있는 수, 새로 떨어지는 간격(초)
// 도전에서 좀비 근접 공격 피해 배수
export const RUN_MELEE=2.2;
export const WHIFF_STAGGER=.55;
/* 2026-12-05 사용자 「근접할 땐 적도 빨리 들어와야, 위험을 감수하고 들어가는 것」: 붙어 있으면 좀비가 더 빨리 휘두르고, 가벼운 타격으론 휘두르기가 안 끊김(끝타·강타만 끊음) */
export const CLOSE={on:true,r:1.25,windup:.3,cool:[.5,.3],maxWind:3,armorKnock:.25,knock:1.2,heavyKnock:2.2,stagger:0,arrive:.12};   /* 2026-12-06 사용자 「좀비가 붙으면 머뭇거리지 말고 바로 공격」: 예고 .42→.3초, 다음 공격 .8~1.3→.5~.8초, 칼에 맞아도 안 휘청, 코앞에 오면 기다림을 arrive초로 줄임 */   /* knock·stagger: 코앞에서 가벼운 베기에 맞으면 조금만 밀리고 짧게 휘청 → 곧바로 맞받아침 (예전엔 4칸 넘게 튕겨 나가 못 때렸음) */
export const GRUNT_SPEED=1.36,GRUNT_REACH=1.6,GRUNT_WINDUP=.62,GRUNT_DAMAGE=5,GRUNT_MAX_WINDUP=2,GRUNT_SPAWN_GAP=.45;
// 좀비 크기(1 = 기본), 간편 조작: 자동 공격 거리, 대시 베기 재사용 대기(초)
export const GRUNT_SIZE=1.2,AUTO_RANGE=2.4,DASH_COOL=.9;
export const MELEE={off:false};   /* 2026-12-06 사용자 「칼을 핵심으로」: 자동 칼 베기 다시 켬 (좀비가 코앞이면 칼, 멀면 활) */   // 시뮬레이션에서 바꿔 볼 수 있게 객체로
export const MELEE_OFF=MELEE.off;   /* 2026-12-04 사용자 「근접 공격 빼고 발사만, 일단 임시로」: true면 칼(자동 베기·공격 버튼) 안 씀, 좀비가 붙어도 활만. 되돌리려면 false */
export const INK_SWORD=.5;   /* 칼로 벤 좀비 1마리 = 먹 기운 1.5마리 몫 (2026-12-06 「너무 금방 참」 2 → 1.5) */
export const AUTO_SLASH=true,AUTO_SLASH_R=1.8;   /* 2026-12-04: 칼은 좀비가 코앞(1.8칸)에 왔을 때만, 나머지는 활 (전엔 2.6) */   // 자동 베기 켜기, 저절로 베기 시작하는 거리
// (대시 횟수·과열 규칙은 dash-heat.js로 옮김 — 아래 DASH_CHARGES·DASH_RECHARGE는 예전 숫자, 지금은 안 씀)
// 대시 사이 최소 간격 DASH_GAP초, 대시 앞부분 무적 DASH_INV초. 무적 중에 공격을 피하면(아슬아슬 회피) 열이 한 칸 내려감
export const DASH_CHARGES=2,DASH_RECHARGE=1.05,DASH_GAP=.22,DASH_INV=.2;
// 쇠붙이 갑옷(양날 카드)은 dashLess만큼 줄임, 최소 1번
// 대시 횟수·과열은 dash-heat.js
export {dashMax} from './dash-heat.js';
// 정예(기존 적) KO = 좀비 몇 대 몫, 몇 대마다 기운 구슬을 떨어뜨리는지, 연속 깨기로 치는 간격(초)
// RUN_CORE_EVERY: 로그라이트 도전에서는 기운 구슬이 덜 나옴(바닥에 쌓이지 않게)
export const RUN_CORE_EVERY=10;
export const ELITE_KO_KILLS=3,GRUNT_CORE_EVERY=4,GRUNT_CHAIN_GAP=.9;
const PIECES_MAX=120,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// 갑옷 조각 자리: 가슴 앞, 왼 어깨, 오른 어깨 [옆, 높이, 앞, 회전]
export const PLATE_SLOTS=[[0,.98,.36,0],[-.47,1.12,0,Math.PI/2],[.47,1.12,0,-Math.PI/2]].map(([x,y,z,r])=>[x*1.2,y*1.2,z*1.2,r]);

export function hordeConfig(options){if(options.mode!=='campaign')return null;return HORDE_STAGES[options.stage]||null;}
export function setupHorde(a){const c=hordeConfig(a.options);a.gruntParts=[];a.decals=[];if(!c){a.horde=null;return;}a.blocks=a.blocks.filter(b=>b.solid);a.horde={goal:c.goal,maxAlive:c.maxAlive,hp:c.hp,kills:0,spawned:0,grunts:[],spawnTimer:1.2,uid:0,chain:0,chainAt:-9,started:false};}
const blockedAt=(a,x,z,r=.45)=>a.blocks.some(b=>b.alive&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
const local=(g,lx,ly,lz)=>{const c=Math.cos(g.angle||0),s=Math.sin(g.angle||0);return [g.x+lx*c+lz*s,ly,g.z-lx*s+lz*c];};const K=1.2;

// 날아가는 조각 하나
export function piece(a,mesh,x,y,z,ux,uz,speed,s=1,angle=0){return;/* 예전 쇳조각: 안 씀 */const parts=a.gruntParts||(a.gruntParts=[]);if(parts.length>=PIECES_MAX)parts.shift();const r=()=>a.random();parts.push({mesh,x,y,z,vx:ux*speed*(.55+r()*.8)+(r()-.5)*3.2,vz:uz*speed*(.55+r()*.8)+(r()-.5)*3.2,vy:3+r()*4.5,angle:angle+(r()-.5)*1.5,spin:(r()-.5)*14,pitch:0,pspin:(r()-.5)*18,life:2.4+r()*.9,s,floor:.06*s+.02,rest:false});}
// 나사·파편 부스러기
// 작은 파편: 빠르게 튀고 짧게 남음 (타격감용)
export function shard(a,mesh,x,y,z,ux,uz,boost=1){return;/* 예전 쇳조각: 안 씀 */const parts=a.gruntParts||(a.gruntParts=[]);if(parts.length>=PIECES_MAX)parts.shift();const r=()=>a.random(),sp=(7+r()*8)*boost;parts.push({mesh,x,y,z,vx:ux*sp*.7+(r()-.5)*sp*1.1,vz:uz*sp*.7+(r()-.5)*sp*1.1,vy:2+r()*5.5,angle:r()*6.3,spin:(r()-.5)*26,pitch:0,pspin:(r()-.5)*30,life:.45+r()*.45,s:.6+r()*.7,floor:.04,rest:false});}
// 보상 엽전: 튀어올랐다가 내 검객 쪽으로 빨려 들어옴 (눈으로 보는 보상)
// 엽전: 좀비가 쓰러지면 바닥에 떨어져 남음. 주인공이 가까이 가야 빨려 들어와 들어옴 (자동으로 안 들어옴)
export const COIN={magnet:1.7,most:3,cap:260};
export const CARRIER_BOLTS=15;   // 보따리 좀비를 잡으면 쏟아지는 엽전 (보통 좀비 3~5닢)
// 좀비 한 마리 = 엽전 한 닢(most 1). tier: 0 쇠 · 1 동 · 2 은 · 3 금 (보통 좀비 0, 대시로 베면 +1, 강한 좀비 +2). 없으면 값으로 정함
export function loot(a,x,z,n,most=COIN.most,tier){const L=a.loot||(a.loot=[]);const k=Math.max(1,Math.min(n,most));/* 2026-12-05 사용자 「지붕 좀비가 죽으면 엽전이 지붕에 떨어져 못 감」: 길 밖이면 길 안쪽 가장자리로 옮기고 안쪽(길 가운데)으로 튀게 */const LY=a.layout||{},bx=(9.3-1.1)*(LY.xScale||1),bz=((isRoad(a)?ROAD.walk:7.4)-1.1)*(LY.zScale||1),out=Math.abs(x)>bx||Math.abs(z)>bz,ox=x,oz=z;if(out){x=Math.max(-bx,Math.min(bx,x));z=Math.max(-bz,Math.min(bz,z));}for(let i=0;i<k;i++){const v=Math.floor(n/k)+(i<n%k?1:0),ang=out?Math.atan2(Math.abs(ox)>bx?-Math.sign(ox):0,Math.abs(oz)>bz?-Math.sign(oz):0)+(a.random()-.5)*1.2:a.random()*6.3,sp=1.6+a.random()*2.2;if(L.length>=COIN.cap){const o=L.find(b=>!b.f0);if(o){o.v=(o.v||1)+v;continue;}}L.push({x,y:.9,z,vx:Math.sin(ang)*sp,vz:Math.cos(ang)*sp,vy:5+a.random()*2.5,age:0,wait:.45,v,tier,spin:a.random()*6.3,first:i===0,last:i===k-1,side:(i%2?1:-1)*(.7+(i*37%10)/11),rate:.9+(i*53%7)/23});}}
function updateLoot(a,dt){const pull=magnetTick(a,dt),L=a.loot;if(!L||!L.length)return;const p=a.fighters[0];for(const b of L){b.age+=dt;if(b.age<(b.wait??.38)||p.respawn>0||(!b.f0&&!pull&&!b.sweep&&Math.hypot(p.x-b.x,p.z-b.z)>COIN.magnet*((p.coinReach||1)+(a.options?.runReach||0)))){b.vy-=20*dt;b.x+=b.vx*dt;b.y=Math.max(.25,b.y+b.vy*dt);b.z+=b.vz*dt;if(b.y<=.25&&b.vy<0){b.vy=-b.vy*.45;b.vx*=.6;b.vz*=.6;}b.vx*=.97;b.vz*=.97;continue;}const ty=(p.y||0)+1.3;if(!b.f0){b.f0=[b.x,b.y,b.z];b.t=0;}b.t=Math.min(1,b.t+dt*(3+b.t*6)*(b.rate||1));const t=b.t,u=1-t,[x0,y0,z0]=b.f0,hx=p.x-x0,hz=p.z-z0,hl=Math.hypot(hx,hz)||1,s=(b.side||1)*Math.min(1.6,.5+hl*.35),cx=(x0+p.x)/2-hz/hl*s,cz=(z0+p.z)/2+hx/hl*s,cy=Math.max(y0,ty)+1.4;b.px=b.x;b.py=b.y;b.pz=b.z;b.x=u*u*x0+2*u*t*cx+t*t*p.x;b.y=u*u*y0+2*u*t*cy+t*t*ty;b.z=u*u*z0+2*u*t*cz+t*t*p.z;if(t>=1){b.done=true;a.boltsPicked=(a.boltsPicked||0)+(b.v||1);a.event('boltPick','',{owner:0,n:a.boltsPicked});a.effects.push({type:'boltSpark',x:p.x,z:p.z,y:ty,r:a.random()*6.3,life:.22,max:.22});if(b.first||b.last)a.effects.push({type:'lootFlash',x:p.x,z:p.z,y:ty,life:b.last?.3:.18,max:b.last?.3:.18});if(b.last)a.effects.push({type:'boltBurst',x:p.x,z:p.z,y:ty,r:a.random()*6.3,life:.4,max:.4});continue;}}a.loot=L.filter(b=>!b.done);}
export function bolts(a,x,y,z,ux,uz,n){for(let i=0;i<n;i++)piece(a,i%3===2?'scrap-plate':'grunt-bolt',x,y,z,ux,uz,4+a.random()*3,i%3===2?.8:1);}
// 일반 좀비가 KO될 때도 작은 부스러기를 흩뿌림
export function scrap(a,x,z,dx,dz){const l=Math.hypot(dx,dz)||1;bolts(a,x,1.1,z,dx/l,dz/l,7);}

// 정해진 자리에 적 하나 추가(보스 호출 등)
export function spawnAt(a,kindIn,x,z){let [kind,mod]=parseKind(kindIn);if(NO_GUNS&&GUN_FOES.has(kind))kind='grunt';const h=a.horde,p=a.fighters[0],KH=Math.round(h.hp*(KINDS[kind]?.hp||1)*varHp(mod));const g={id:'g'+(++h.uid),grunt:true,kind,aim:0,fuse:0,charge:0,dashT:0,x,z,y:-RISE.depth*(a.random()*0+1),vy:0,angle:Math.atan2(p.x-x,p.z-z),hp:KH,maxHp:KH,plates:3,knockX:0,knockZ:0,flash:0,windup:0,cool:.8+a.random(),stagger:0,walk:a.random()*6,landed:false,slam:0,respawn:0,life:1};h.grunts.push(g);return variantInit(g,mod);}
// 지붕에서 길로 훌쩍 뛰어내림 (2026-12-05 사용자 「위에서 내려오는 연출도 섞어서」): 지붕 위에서 잠깐 웅크렸다가 → 포물선으로 길에 쿵
// 무리 자리 (2026-12-05 사용자 「위에 나타난 좀비는 바로 오지 말고 그쪽으로 가게 유도 → 다가가면 그쪽에서 우르르」):
// 앞쪽에 나온 좀비는 제자리에서 어슬렁거리며 기다림(camp). 주인공이 wake칸 안에 오거나·맞거나·patience초가 지나면 깨어나 덤빔.
// 하나가 깨면 chain칸 안 무리도 줄줄이 깨고, 그 자리 둘레 땅에서 burst마리가 더 솟아 우르르. 무리만 있고 가까이 싸울 좀비가 없으면 call초 뒤 「진격하라」 안내(game.js goGoTick)
export const CAMP={on:false,wake:10,chain:6,patience:12,burst:3,burstCool:5,call:1.2,near:9};
function campTick(a,g,p,dt){const d=Math.hypot(p.x-g.x,p.z-g.z);g.campT=(g.campT||0)+dt;if(g.campWake!==undefined){g.campWake-=dt;if(g.campWake<=0)wakeCamp(a,g,false);return [0,0];}if(d<CAMP.wake||g.hp<g.maxHp||g.campT>CAMP.patience){wakeCamp(a,g,true);return [0,0];}g.angle=turn(g.angle,Math.atan2(p.x-g.x,p.z-g.z),dt*3);const w=Math.sin(a.elapsed*.8+(g.walk||0)*3),an=(g.walk||0)*7;return [Math.cos(an)*.14*w,Math.sin(an)*.14*w];}
function wakeCamp(a,g,lead){const h=a.horde;g.camp=0;g.campWake=undefined;g.ai='walk';g.aiT=0;for(const o of h.grunts)if(o!==g&&!o.dead&&o.camp&&o.campWake===undefined&&Math.hypot(o.x-g.x,o.z-g.z)<CAMP.chain)o.campWake=.08+a.random()*.45;if(!lead)return;a.event('campWake','',{x:g.x,z:g.z});a.shake=Math.max(a.shake||0,.1);if(a.elapsed-(h.burstAt??-99)>CAMP.burstCool){h.burstAt=a.elapsed;h.campBurst={x:g.x,z:g.z,n:CAMP.burst,t:.15};}}
function campCall(a,h,p,dt){if(h.nestN&&h.grunts.some(g=>g.nest&&!g.dead)){let nest=false,near=false;for(const g of h.grunts){if(g.dead)continue;const d=Math.hypot(g.x-p.x,g.z-p.z);if(g.nest){if(d<NEST.range-3)near=true;else nest=true;}else if(d<CAMP.near&&!g.roof)near=true;}h.callT=nest&&!near&&a.run?.phase==='fight'?(h.callT||0)+dt:0;h.campCall=h.callT>CAMP.call;return;}let camp=false,near=false;for(const g of h.grunts){if(g.dead)continue;const d=Math.hypot(g.x-p.x,g.z-p.z);if(g.camp||(g.roof&&d>CAMP.near))camp=true;else if(d<CAMP.near)near=true;}h.callT=camp&&!near&&a.run?.phase==='fight'?(h.callT||0)+dt:0;h.campCall=h.callT>CAMP.call;}
// ── 좀비 둥지 (2026-12-05 사용자 「위에서 가만히 서 있는 건 어색 → 플레이어가 계속 올라가게」, 1번 둥지 부수기 고름) ──
// 돌파길 보통 방마다 길 위쪽 여러 곳에 무덤 둥지(kind 'nest'). 주인공이 range칸 안에 오면 둥지 둘레 땅에서 좀비가 튀어나와 바로 덤빔.
// 둥지는 화살로 부숨(체력 = 그 방 좀비 hpK배). 둥지가 남아 있으면 좀비는 끝없이 나옴(엽전 노가다 막으려 가까운 둥지가 없으면 거의 안 나옴).
// 둥지를 다 부수면 남은 좀비만 잡으면 방 끝. 가까운 둥지가 없으면 「좀비 둥지를 부숴라!」 안내 (game.js goGoTick)
export const THROW_FIRST=.35;   /* 2026-12-05 「던지기 전에 죽음」: 돌팔매는 땅에서 올라오자마자 곧 조준 (전 .8~1.8초) */
export const NEST={on:true,firstLater:25,dustBig:8,/* 2026-12-05 사용자 「두 번째 방부터 둥지가 입구에 가까워 뒤 성문이 화면에 붙음」: 둘째 방부터 첫 둥지를 출발 자리보다 25칸 위에 (첫 방은 뒤가 넓어 first) */stockK:.5,stockMin:3,roadMin:5,view:15,burstGap:.1,trickle:5.5,trickleAlive:10,throwK:.3,throwMax:3,roofK:.5,throwFirst:.1,n:[2,2,3,3,3,3,3,3,3,3],hpK:4,extraAlive:5,extraGap:1.3,range:21,share:.8,leak:.15,first:19,lastGap:4.5,side:2.2};
export function placeNests(a,c){const h=a.horde;h.nestN=0;h.wrecks=[];if(!NEST.on||!isRoad(a)||!a.run||c?.boss||c?.elite)return;const xs=a.layout.xScale||1,zs=a.layout.zScale||1,R=()=>a.random(),n=NEST.n[a.run.room]??3,x0=ROAD.start*xs-(a.run.room?NEST.firstLater:NEST.first),x1=-ROAD.gate*xs+NEST.lastGap,hp=Math.round(h.hp*NEST.hpK),free=h.goal-(h.waveN||0);/* 둥지 몫: 떼 몫을 뺀 좀비의 stockK만큼, 길에서 나올 몫은 roadMin마리 이상 남김 */for(let i=0;i<n;i++){const x=n>1?x0+(x1-x0)*i/(n-1):x0,z=(R()*2-1)*(ROAD.walk*zs-NEST.side);h.grunts.push({id:'g'+(++h.uid),grunt:true,kind:'nest',nest:1,x:x+(R()-.5)*2,z,y:0,vy:0,angle:0,hp,maxHp:hp,plates:0,knockX:0,knockZ:0,flash:0,windup:0,cool:0,stagger:0,walk:0,landed:true,slam:0,respawn:0,life:1,pulse:0,seed:R()*6,stock:Math.max(NEST.stockMin,Math.min(Math.round(free*NEST.stockK/n),Math.floor((free-NEST.roadMin)/n))),seen:0,burstLeft:0,burstT:0,trickleT:0});}h.nestN=n;r_nestCue(a);/* 둥지는 처치 수(goal)에 안 셈 — 방 끝은 run.js가 둥지까지 다 없어졌는지 봄 */}
function r_nestCue(a){a.event('nestIntro','좀비 둥지를 부숴라!',{owner:0});}
const nestsAlive=h=>h.grunts.filter(g=>g.nest&&!g.dead);
function nearNest(h,p){let best=null,bd=NEST.range;for(const g of h.grunts){if(!g.nest||g.dead)continue;const d=Math.hypot(g.x-p.x,g.z-p.z);if(d<bd){bd=d;best=g;}}return best;}
function nestTick(a,g,dt){g.knockX=g.knockZ=0;g.stagger=0;g.pulse=Math.max(0,(g.pulse||0)-dt);}
function nestDown(a,g){const h=a.horde;/* GPT 46 부서진 서낭당 잔해: 그 방 끝날 때까지 남김 (zfx.js drawZfx) */(h.wrecks||(h.wrecks=[])).push({x:g.x,z:g.z,v:nestLook(g),seed:g.seed||0});a.shake=Math.max(a.shake||0,.4);a.hitstop=Math.max(a.hitstop||0,.12);zfxSeal(a,g.x,g.z,true);a.effects.push({type:'shockRing',x:g.x,z:g.z,y:.3,life:.6,max:.6,big:true});for(let i=0;i<3;i++)a.burst?.(g.x,g.z,i?0x7a5a3a:0x9cff7a,16);const left=nestsAlive(h).length;a.event('nestDown',left?`둥지 부숨! 남은 둥지 ${left}`:'둥지를 모두 부쉈다!',{owner:0,x:g.x,y:3,z:g.z});g.burstLeft=0;/* 2026-12-05 사용자 「빨리 가서 부수면 좀비가 안 나와 버림 → 안 됨」: 둥지 몫은 보이는 순간 다 쏟아지므로 부숴도 방 좀비 수는 그대로. 부수면 「한 마리씩 계속」만 멈춤 */}
export const DROP={wait:.45,time:.55,peak:2.6};
export function startJump(g,z0,z1,wait=DROP.wait){g.jump={t:0,wait,z0,z1};g.z=z0;g.y=0;g.landed=false;g.riseK=1;g.roof=false;}
function dropTick(a,g,dt){const J=g.jump,p=a.fighters[0];J.t+=dt;if(p)g.angle=Math.atan2(p.x-g.x,p.z-g.z);if(J.t<J.wait){g.y=0;return;}if(!J.go){J.go=true;a.event('gruntJump','',{x:g.x,z:g.z});}const u=Math.min(1,(J.t-J.wait)/DROP.time);g.z=J.z0+(J.z1-J.z0)*u;g.y=4*DROP.peak*u*(1-u);if(u>=1){g.y=0;g.jump=null;g.landed=true;g.stagger=.3;zfxLand(a,g);a.burst?.(g.x,g.z,0xc9a46a,12);a.shake=Math.max(a.shake||0,.08);a.event('gruntLand','',{x:g.x,z:g.z});}}
function spawnGrunt(a,pk){const h=a.horde,L=a.layout,xs=L.xScale||1,zs=L.zScale||1,p=a.fighters[0];for(let tries=0;tries<14;tries++){const side=pk?pk.side:Math.floor(a.random()*4),t=pk?Math.max(-1,Math.min(1,pk.c+(a.random()-.5)*SURGE.spread/(side<2?4.8*zs:6.4*xs))):a.random()*2-1;a._amb=false;a._drop=false;a._camp=false;a._noAmb=!!(h.queue?.length&&parseKind(h.queue[0])[0]!=='grunt');/* 매복은 보통 좀비만 — 던지는 좀비는 늘 위쪽에서 */const B=a._burst,[x,z]=B?[B.x+(a.random()-.5)*4,Math.max(-(ROAD.walk-.9)*zs,Math.min((ROAD.walk-.9)*zs,B.z+(a.random()-.5)*5))]:isRoad(a)?roadSpot(a,pk,t):[side<2?(side?1:-1)*7.4*xs:t*6.4*xs,side<2?t*4.8*zs:(side===2?1:-1)*5.8*zs];if(blockedAt(a,x,z,.7)||Math.hypot(x-p.x,z-p.z)<4.5)continue;const raw=h.queue?.length?h.queue.shift():'grunt';let [kind,mod]=parseKind(raw);/* 2026-12-05 사용자 「던지는 좀비가 초반에 아예 없음 · 30%는 둥지에서 후루룩 나와 바로 던지게」: 둥지 덤 좀비 일부를 돌팔매로 (엽전 없음, 한 번에 NEST.throwMax마리까지) */if(raw==='grunt:extra'&&a.random()<NEST.throwK&&h.grunts.filter(o=>!o.dead&&o.kind==='shooter'&&o.nestThrow).length<NEST.throwMax)kind='shooter';if((TEST.calm&&kind==='bomber')||(NO_GUNS&&GUN_FOES.has(kind)))kind='grunt';const KH=Math.round(h.hp*(KINDS[kind]?.hp||1)*varHp(mod));h.grunts.push({id:'g'+(++h.uid),grunt:true,kind,aim:0,fuse:0,charge:0,dashT:0,x,z,y:-RISE.depth*(a.random()*0+1),vy:0,angle:Math.atan2(p.x-x,p.z-z),hp:KH,maxHp:KH,plates:3,knockX:0,knockZ:0,flash:0,windup:0,cool:kind==='shooter'?(B?NEST.throwFirst:THROW_FIRST)+a.random()*.3:.8+a.random(),nestThrow:kind==='shooter'&&B?1:0,stagger:0,walk:a.random()*6,landed:false,slam:0,respawn:0,life:1,ambush:(a._amb||B)?1:0,camp:a._camp&&CAMP.on&&!B?1:0,noLoot:raw==='grunt:extra'?1:0});a._amb=false;a._camp=false;variantInit(h.grunts[h.grunts.length-1],mod);if(a._drop){/* 지붕 위에 나타나 길로 뛰어내림 (road.js ROAD.drop) */const ng=h.grunts[h.grunts.length-1];startJump(ng,Math.sign(ng.z)*ROOF_SHOOTER.z*zs,ng.z,DROP.wait+a.random()*.3);a._drop=false;}if(kind==='shooter'&&!pk?.wave&&isRoad(a)&&a.random()<(B?NEST.roofK:ROOF_SHOOTER.chance)){/* 지붕 위 돌팔매: 주인공 앞쪽 길가 지붕에 */const ng=h.grunts[h.grunts.length-1],RS=ROOF_SHOOTER;ng.roof=true;ng.camp=0;ng.nestThrow=0;ng.cool=THROW_FIRST;{/* 2026-12-05 지붕 돌팔매 둘이 한자리에 겹침 → 이미 있는 지붕 좀비와 3칸 넘게 떨어진 자리(양쪽 지붕·앞뒤)를 몇 번 골라 봄 */const others=h.grunts.filter(o=>o!==ng&&!o.dead&&o.roof);for(let k=0;k<8;k++){ng.z=(a.random()<.5?1:-1)*RS.z*zs;ng.x=Math.max(-ROAD.gate*xs+1,Math.min(9*xs,p.x-RS.ahead[0]-a.random()*(RS.ahead[1]-RS.ahead[0])));if(!others.some(o=>Math.sign(o.z)===Math.sign(ng.z)&&Math.abs(o.x-ng.x)<3))break;}}}if(pk?.wave)h.grunts[h.grunts.length-1].wave=1;h.spawned++;return true;}return false;}

// 좀비를 때림. 맞을 때마다 갑옷 조각이 떨어지고, 체력이 다하면 산산조각.
export function hurtGrunt(a,g,dmg,dx,dz,knock=3,heavy=false){if(lowGravOn(a))knock*=LOW_GRAV;if(!a.horde||g.dead||!g.landed)return false;dmg=variantHurt(a,g,dmg,dx,dz);if(dmg<0)return false;knock*=foeK(g).heavy||1;if(g.execUntil>a.elapsed)return execute(a,g,dx,dz);const pc=a.fighters[0],armor=CLOSE.on&&g.windup>0&&(!heavy||(pc&&Math.hypot(g.x-pc.x,g.z-pc.z)<GRUNT_REACH+.4)),/* 2026-12-06 칼 다시 켬: 코앞에서 휘두르기 시작한 좀비는 끝타로도 안 끊김 → 붙어 싸우면 맞을 각오 */close=CLOSE.on&&!heavy&&pc&&Math.hypot(g.x-pc.x,g.z-pc.z)<GRUNT_REACH+.4;if(armor)knock*=CLOSE.armorKnock;const fresh=g.hp>=g.maxHp;if(fresh&&!armor&&!close)knock*=FEEL.firstKnock;if(close)knock=Math.min(knock,CLOSE.knock);else if(CLOSE.on&&heavy&&pc&&Math.hypot(g.x-pc.x,g.z-pc.z)<GRUNT_REACH+.4)knock=Math.min(knock,CLOSE.heavyKnock);/* 2026-12-06 칼 다시 켬: 코앞 끝타도 멀리 안 날려서 붙어 싸우는 위험이 남음 */const l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;const hit=cardDamage(a,g,dmg);tallyHit(a,dmg,hit);g.hp-=hit;if(hit>=1)a.event('gruntDamage',`${Math.round(hit)}`,{owner:0,x:g.x,y:2,z:g.z,heavy,crit:!!g.lastCrit,amount:hit});zfxHit(a,g,ux,uz,heavy);g.flash=.14;if(!armor){g.stagger=Math.max(g.stagger,heavy?.5:close?CLOSE.stagger:fresh?FEEL.firstStagger:.3);g.windup=0;g.aim=0;g.charge=0;g.reRush=1;}g.knockX+=ux*knock;g.knockZ+=uz*knock;const keep=Math.max(0,Math.ceil(g.hp/g.maxHp*3));while(g.plates>keep){g.plates--;const [lx,ly,lz,ra]=PLATE_SLOTS[g.plates],[px,py,pz]=local(g,lx,ly,lz);piece(a,'grunt-plate',px,py,pz,ux,uz,6.5,K,(g.angle||0)+ra);cardOnPlate(a,g,px,pz);}a.hitSparks(g.x,0,g.z,ux,uz,heavy);a.hitstop=Math.max(a.hitstop,heavy?.045:.03);bolts(a,g.x,1.05,g.z,ux,uz,heavy?3:2);if(g.hp<=0)killGrunt(a,g,ux,uz,heavy);else if(a.run&&!g.execDone&&execable(g)&&g.hp<=g.maxHp*EXEC.at){g.execDone=true;g.execUntil=a.elapsed+EXEC.time;g.stagger=Math.max(g.stagger,EXEC.time);g.knockX*=.3;g.knockZ*=.3;a.event('execReady','처형!',{owner:0,x:g.x,y:2.8,z:g.z});}return true;}
// 처형: 무릎 꿇은 좀비에 공격이 닿으면
function execute(a,g,dx,dz){const p=a.fighters[0],l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,left=g.hp;g.execUntil=0;tallyHit(a,left,left);a.event('gruntDamage',`${Math.round(left)}`,{owner:0,x:g.x,y:2,z:g.z,heavy:true,crit:true,amount:left});zfxSeal(a,g.x,g.z);killGrunt(a,g,ux,uz,true);loot(a,g.x,g.z,EXEC.coins,3,2);if(p&&p.respawn<=0){const hp=Math.round(p.maxHp*EXEC.heal);p.hp=Math.min(p.maxHp,p.hp+hp);}a.hitstop=Math.max(a.hitstop,.16);a.shake=Math.max(a.shake,.38);a.event('execute','처형!',{owner:0,x:g.x,y:3,z:g.z});return true;}

export function killGrunt(a,g,ux,uz,heavy=false,ringOut=false){const h=a.horde;if(g.dead)return;g.dead=true;g.hp=0;/* 2026-12-06 칼이 핵심: 칼로 벤 좀비는 먹 기운이 더 참 (ink-slash.js가 a.inkBonus를 더함) */if(!g.nest&&(a.dmgFam==null||a.dmgFam==='blade')&&(a.fighters[0].attack>0||a.fighters[0].swordT>0))a.inkBonus=(a.inkBonus||0)+INK_SWORD;if(g.nest){loot(a,g.x,g.z,8,4,2);nestDown(a,g);return;}variantDeath(a,g);if(g.kind==='bomber'&&!g.exploded)bomberBlast(a,g,false);if(g.kind==='carrier'&&a.run){dropRunCore(a,g.x,g.z);loot(a,g.x,g.z,CARRIER_BOLTS,10,2);/* 2026-11-29: 보따리 좀비 = 엽전 뭉치 (각성·상자는 없음) *//* 2026-11-29 장비 너무 많이 나옴(판당 상자 13~21개) → 구슬 나르는 좀비는 상자 안 떨굼 */}if(a.run&&((g.kind&&g.kind!=='grunt')||g.mod)&&Math.random()<ELITE_CHANCE)dropChest(a,g.x,g.z,0);/* 특수 좀비: 가끔 나무 상자 */if(!ringOut){/* 쓰러짐: 흙먼지 연기 + 혼불 (zfx.js). 예전 쇳조각·불꽃·충격 고리는 뺌. 난수 순서는 그대로 */for(let i=0;i<8;i++)a.random();zfxDeath(a,g,heavy);{/* 엽전은 모두 금색. 좋은 좀비일수록 여러 닢 흘림: 일반 1닢 · 특수 좀비 3닢(+값 2) · 크게 쓰러뜨리면 +1닢 */const sp=g.kind&&g.kind!=='grunt',sig=isSig(g.kind),n=cardLoot(a,(heavy?5:3)+(sp?2:0)+(sig?FEEL.sigCoins:0));if(!g.noLoot)loot(a,g.x,g.z,n,(sp?3:1)+(heavy?1:0)+(sig?FEEL.sigCoins:0),(sp?2:0)+(heavy?1:0)+(sig?FEEL.sigValue:0));}if(!g.under&&!g.hide){const C=a.corpses||(a.corpses=[]);if(C.length>=FEEL.corpseMax)C.shift();const v=g.powerFly?FEEL.flyPower:heavy?FEEL.flyHeavy:FEEL.fly;/* 활 센 한 방(shots.js BOW_POWER)이면 멀리 날아가 자빠짐 */g.corpseT=0;g.windup=g.aim=g.charge=0;g.y=0;C.push({g,vx:(ux||0)*v,vz:(uz||1)*v});}magnetDrop(a,g);if(a.run&&a.options?.petBolt)a.run.petBolt=(a.run.petBolt||0)+Math.round(a.options.petBolt*(a.run.boltMul||1));cardOnKill(a,g);a.random();a.random();}if(heavy||!DEATH_FX.hitstopHeavyOnly)a.hitstop=Math.max(a.hitstop,heavy?.07:.05);a.shake=Math.max(a.shake,heavy?.16:DEATH_FX.shake);countKill(a,g.x,g.z,1);issenGain(a);lastKill(a,g);brainOnDeath(a,g);}
// 방 마지막 한 마리: 느린 화면 + 크게 흔들림 + 「방 정리!」 (2026-12-04)
function lastKill(a,g){const r=a.run,h=a.horde;if(!r||r.phase!=='fight'||r.lastKillDone||r.eliteOn||h.kills<h.goal||h.grunts.some(x=>!x.dead))return;r.lastKillDone=true;a.hitstop=Math.max(a.hitstop,.2);a.shake=Math.max(a.shake,.45);zfxSeal(a,g.x,g.z,true);a.event('lastKill','방 정리!',{owner:0,x:g.x,y:3,z:g.z});}

function countKill(a,x,z,n){const h=a.horde,CE=a.run?RUN_CORE_EVERY:GRUNT_CORE_EVERY;h.kills+=n;if(a.elapsed-h.chainAt<GRUNT_CHAIN_GAP)h.chain++;else h.chain=1;h.chainAt=a.elapsed;a.metrics.gruntKills=(a.metrics.gruntKills||0)+n;if(!a.run&&h.kills%2===0)a.pickups.push({type:'part',value:1,x,z,age:0,magnet:true});if(!a.run&&Math.floor(h.kills/CE)>Math.floor((h.kills-n)/CE))a.pickups.push({type:'core',x,z,age:0,lockedFrom:-1,lock:.3,settle:.28,magnet:true});a.event('gruntDown','',{owner:0,x,y:1.5,z,kills:h.kills,goal:h.goal});if(h.chain>=2)a.event('gruntChain',`${h.chain}연속 깨기!`,{owner:0,chain:h.chain,x,y:2.6,z});{const P=a.fighters[0];cardOnCount(a);}if(h.kills>=h.goal&&!a.finished&&!a.run){a.event('hordeClear','좀비 떼 전멸!',{owner:0,x,y:3,z});a.finish();}}

// 정예(기존 적)를 KO하면 좀비 여러 대 몫
export function eliteDown(a){if(!a.horde||a.finished)return;countKill(a,a.fighters[1]?.x||0,a.fighters[1]?.z||0,ELITE_KO_KILLS);}

// 집기: 가까운 좀비를 들어 올림 (던지면 다른 좀비에 부딪혀 함께 부서짐)
export function grabGrunt(a,f,box){if(!a.horde)return false;const g=a.horde.grunts.filter(g=>!g.dead&&g.landed&&Math.hypot(g.x-f.x,g.z-f.z)<1.8).sort((p,q)=>Math.hypot(p.x-f.x,p.z-f.z)-Math.hypot(q.x-f.x,q.z-f.z))[0];if(!g||box&&Math.hypot(box.x-f.x,box.z-f.z)+.4<Math.hypot(g.x-f.x,g.z-f.z))return false;g.dead=true;f.held='grunt';f.heldPlates=g.plates;f.actionMotion='grab';f.actionTime=.35;a.event('grab','좀비를 들었습니다! 무리에 던지세요',{owner:f.id});return true;}

// 내 투사체(포탄·상자·던진 좀비)가 좀비에 맞았는지. true면 그 투사체는 끝.
export function hordeProjectile(a,p){const h=a.horde;if(p.grunt){const L=a.layout,hitG=h.grunts.find(g=>!g.dead&&g.landed&&Math.hypot(g.x-p.x,g.z-p.z)<1.1),hitF=a.fighters.find(f=>f.id!==0&&f.respawn<=0&&Math.hypot(f.x-p.x,f.z-p.z)<1.2),out=Math.abs(p.x)>9.4*(L.xScale||1)||Math.abs(p.z)>7.4*(L.zScale||1);if(!hitG&&!hitF&&!out&&!blockedAt(a,p.x,p.z,.25)&&p.life>.03)return false;p.life=0;const l=Math.hypot(p.vx,p.vz)||1,ux=p.vx/l,uz=p.vz/l;if(hitF)a.damage(hitF,30,0,ux,uz,true,true,'normal');let n=0;for(const g of h.grunts){const dx=g.x-p.x,dz=g.z-p.z,d=Math.hypot(dx,dz);if(!g.dead&&d<1.9&&hurtGrunt(a,g,34,dx||ux,dz||uz,8,true))n++;}killGrunt(a,{x:p.x,z:p.z,angle:Math.atan2(ux,uz),plates:p.plates??1},ux,uz,true);a.event('throwHit','',{owner:0,heavy:true,hits:n});return true;}
 const g=h.grunts.find(g=>!g.dead&&g.landed&&Math.hypot(g.x-p.x,g.z-p.z)<1&&p.y<2.2);if(!g)return false;withFam(a,p.fam||null,()=>hurtGrunt(a,g,p.ball?(p.damage||23):34,p.vx,p.vz,p.ball?1.5:7,!p.ball));if(p.fam)famHit(a,p.fam);p.life=0;a.event(p.ball?'hit':'throwHit','',{owner:0,heavy:!p.ball});return true;}

// 2026-12-05 사용자 「좀비들이 포졸을 공격 안 함」: 일반 좀비는 곁(ALLY_AGGRO.r)에 동료(포졸 등 road-events.js revAllies)가 주인공보다 가까이 있으면 그 동료에게 달려들어 침
export const ALLY_AGGRO={r:4.5,closer:.85,dmg:8,every:.5};
function allyFoe(a,g,p){if(!(a.revAllies?.length)||g.roof)return null;g.allyT=(g.allyT||0)-1;if(g.allyT>0&&g.allyFoe&&!g.allyFoe.gone&&g.allyFoe.hp>0)return g.allyFoe;g.allyT=Math.round(ALLY_AGGRO.every*60);
  const dp=p.respawn<=0?Math.hypot(p.x-g.x,p.z-g.z):1e9;let best=null,bd=ALLY_AGGRO.r;for(const al of a.revAllies){if(al.gone||al.hp<=0)continue;const d=Math.hypot(al.x-g.x,al.z-g.z);if(d<bd&&d<dp*ALLY_AGGRO.closer){bd=d;best=al;}}return g.allyFoe=best;}
function strikeAlly(a,g,al){a.effects.push({type:'slash',x:g.x,z:g.z,y:.9,angle:g.angle,combo:1,life:.2,max:.2});g.swing=.25;if(!al||al.gone||al.hp<=0||Math.hypot(al.x-g.x,al.z-g.z)>GRUNT_REACH+.6)return;
  al.hp-=ALLY_AGGRO.dmg*(foeK(g).dmgMul||1);al.flash=.18;const d=Math.hypot(al.x-g.x,al.z-g.z)||1;al.x+=(al.x-g.x)/d*.25;al.z+=(al.z-g.z)/d*.25;a.burst?.(al.x,al.z,0xd94b3a,6);a.event('allyHurt','',{owner:0,x:al.x,z:al.z});}
function strike(a,g,p){const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1;a.effects.push({type:'slash',x:g.x,z:g.z,y:.9,angle:g.angle,combo:1,life:.2,max:.2});g.swing=.25;if(p.respawn>0||p.y>1||d>GRUNT_REACH+.3||(dx*Math.sin(g.angle)+dz*Math.cos(g.angle))/d<.2){/* 2026-12-04 헛손질: 피하면 좀비가 잠깐 휘청 → 반격할 틈 (공격이 보이고 피하는 맛) */if(p.respawn<=0){g.stagger=Math.max(g.stagger||0,WHIFF_STAGGER);g.cool+=.3;}return;}const by=a.fighters.length>1?1:-1;if(a.damage(p,GRUNT_DAMAGE*(a.run?RUN_MELEE:1)*(foeK(g).dmgMul||1),by,dx,dz,false,false,'normal')){p.knockX+=dx/d*3.2;p.knockZ+=dz/d*3.2;}}
const turn=(from,to,step)=>{let d=((to-from+Math.PI*3)%(Math.PI*2))-Math.PI;return from+Math.max(-step,Math.min(step,d));};

export function updateHorde(a,dt){const parts=a.gruntParts||(a.gruntParts=[]),L0=a.layout||{},ex=10*(L0.xScale||1),ez=8*(L0.zScale||1);for(const q of parts){q.life-=dt;if(q.rest)continue;q.vy-=20*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.angle+=q.spin*dt;q.pitch+=q.pspin*dt;const inside=Math.abs(q.x)<ex&&Math.abs(q.z)<ez;if(!inside&&q.y<-3)q.life=0;if(inside&&q.y<q.floor){q.y=q.floor;if(Math.abs(q.vy)>2.2){q.vy=Math.abs(q.vy)*.34;q.vx*=.55;q.vz*=.55;q.spin*=.6;q.pspin*=.5;}else{q.rest=true;q.vx=q.vz=q.vy=0;q.pitch=Math.round(q.pitch/(Math.PI/2))*(Math.PI/2);}}}a.gruntParts=parts.filter(q=>q.life>0);updateLoot(a,dt);updateChests(a,dt);{const me=a.fighters[0];if(me&&me.respawn<=0)for(const k of a.pickups||[])if(k.magnet&&k.age>.45){const dx=me.x-k.x,dz=me.z-k.z,d=Math.hypot(dx,dz)||1,sp=Math.min(18,4+(k.age-.45)*30)*dt;if(d>.05){const m=Math.min(d,sp);k.x+=dx/d*m;k.z+=dz/d*m;}}}
 const h=a.horde;if(!h||a.training||a.finished||!a.running)return;updateShots(a,dt);const p=a.fighters[0],L=a.layout,xs=L.xScale||1,zs=L.zScale||1;
 if(!h.started){h.started=true;a.event('hordeStart',`몰려오는 좀비 ${h.goal}마리를 베세요!`,{owner:0});}
 if(!roadQuiet(a,p))h.spawnTimer-=dt;/* 2번 방부터: 조금 올라오기 전엔 길 좀비 안 나옴 (road.js ROAD.quiet) */let alive=h.grunts.filter(g=>!g.dead&&!g.nest).length;const cap=Math.min(h.maxAlive,HORDE_CAP);const rsv=h.waveN&&(!h.waveGo||h.warn)?h.waveN:0;/* 경고 중에도 떼 몫은 남겨 둠 (평소 생성이 먼저 써 버리던 것) *//* 떼 몫은 남겨 둠 *//* 2026-12-05 사용자 「둥지가 화면에 보이는 순간 그 둥지 몫 좀비가 우르르 다 나와야 · 안 부수면 적당한 간격으로 한 마리씩 계속」 */const nests=h.nestN?h.grunts.filter(g=>g.nest&&!g.dead):[];let held=0;for(const N of nests){if(!N.seen&&p&&p.x-N.x<NEST.view){N.seen=1;N.burstLeft=N.stock;N.burstT=0;N.trickleT=NEST.trickle;N.pulse=.6;a.shake=Math.max(a.shake||0,.3);zfxDust(a,N.x,N.z,NEST.dustBig,2.4,1.7);a.burst?.(N.x,N.z,0xc9a46a,22);a.event('nestBurst','둥지에서 좀비가 쏟아진다!',{owner:0,x:N.x,y:3,z:N.z});}if(!N.seen)held+=N.stock;else if(N.burstLeft>0){held+=N.burstLeft;N.burstT-=dt;if(N.burstT<=0&&alive<HORDE_CAP&&h.queue?.length&&h.kills+alive<h.goal-rsv){N.burstT=NEST.burstGap;N.burstLeft--;held--;a._burst={x:N.x,z:N.z};N.pulse=.35;zfxDust(a,N.x,N.z,1,1.8,1.3);spawnGrunt(a);a._burst=null;alive++;}else if(!h.queue?.length||h.kills+alive>=h.goal-rsv)N.burstLeft=0;}else{N.trickleT-=dt;if(N.trickleT<=0&&alive<NEST.trickleAlive){N.trickleT=NEST.trickle;h.queue.unshift('grunt:extra');h.goal++;a._burst={x:N.x,z:N.z};N.pulse=.35;zfxDust(a,N.x,N.z,2,1.4,1.2);spawnGrunt(a);a._burst=null;alive++;}}}if(h.spawnTimer<=0&&alive<cap&&h.kills+alive<h.goal-rsv-held){h.spawnTimer=h.spawned<5?.2:(h.gap||GRUNT_SPAWN_GAP);spawnGrunt(a);alive++;}/* 둥지 몫(held)을 뺀 나머지는 길에서 평소대로 */
 /* 떼: 정해진 초가 되면 한쪽 끝에서 한꺼번에 몰려옴 (주인공이 먼 쪽에서 주로) */ h.roomT=(h.roomT||0)+dt;if(h.waveN&&!h.waveGo&&!h.warn&&!h.pack&&isRoad(a)&&h.kills+alive>=h.goal-h.waveN&&alive<=WAVE.calm){/* 떼가 몰려온다: 앞 좀비를 거의 다 베었을 때 경고 → 남겨 둔 떼가 앞길에서 쏟아짐 */h.waveGo=true;h.surge=[];h.warn={t:WAVE.warn,n:h.waveN,dust:0};a.event('hordeWave',`떼가 몰려온다! ${h.waveN}마리`,{owner:0});}
 if(h.warn){const w=h.warn,pp=a.fighters[0];w.t-=dt;w.dust-=dt;if(w.dust<=0&&pp){w.dust=.18;const zs=L.zScale||1;for(let i=0;i<3;i++)a.burst?.(pp.x-11-a.random()*2,(a.random()*2-1)*5*zs,0xc9a46a,6);a.shake=Math.max(a.shake||0,.05);}if(w.t<=0){h.pack={n:w.n,side:0,c:a.random()*.6-.3,wave:true,back:false};h.warn=null;h.waveOn=true;a.shake=Math.max(a.shake||0,.3);a.event('hordeRush','',{owner:0});}}
 if(h.waveOn&&!h.pack&&!h.warn&&!h.grunts.some(g=>g.wave&&!g.dead)){h.waveOn=false;const pp=a.fighters[0];if(pp&&pp.respawn<=0){loot(a,pp.x,pp.z,WAVE.bolts);a.event('hordeWaveClear',`떼를 물리쳤다! 엽전 +${WAVE.bolts}`,{owner:0,x:pp.x,y:3,z:pp.z});}}
 if(h.surge?.length&&h.surge[0].t<=h.roomT&&!h.pack){const s=h.surge.shift(),pp=a.fighters[0],far=Math.abs(pp.x)>Math.abs(pp.z)*1.4?(pp.x>0?0:1):(pp.z>0?3:2);h.pack={n:s.n,side:a.random()<.7?far:Math.floor(a.random()*4),c:a.random()*1.2-.6};a.event('hordeSurge','',{owner:0});}
 if(h.pack){const lim=h.goal-(h.pack.wave?0:rsv)-held;for(let k=0;k<SURGE.perFrame&&h.pack.n>0&&alive<HORDE_CAP&&h.kills+alive<lim&&h.queue?.length;k++){spawnGrunt(a,h.pack);h.pack.n--;alive++;}if(h.pack.n<=0||!h.queue?.length||h.kills+alive>=lim)h.pack=null;}
 if(h.campBurst){const B=h.campBurst;B.t-=dt;if(B.t<=0){B.t=.16;if(B.n>0&&alive<HORDE_CAP&&h.kills+alive<h.goal-rsv&&h.queue?.length){a._burst=B;spawnGrunt(a);a._burst=null;alive++;}B.n--;if(B.n<=0)h.campBurst=null;}}
 if(isRoad(a))campCall(a,h,p,dt);
 squadTick(a,dt,p);a._rushN=0;for(const o of h.grunts)if(!o.dead&&(o.ai==='rush'||o.ai==='prep'))a._rushN++;let winding=h.grunts.filter(g=>g.windup>0).length;/* 밀어내기: 1.25칸으로 나눠 이웃 칸만 봄 (떼가 많아도 가볍게) */const GRID=new Map();for(const o of h.grunts){if(o.dead||!o.landed||o.under)continue;const k=(Math.floor(o.x/1.25)+64)*256+(Math.floor(o.z/1.25)+64);let c=GRID.get(k);if(!c)GRID.set(k,c=[]);c.push(o);}h.aiming=h.grunts.filter(g=>g.aim>0).length;h.netAiming=h.grunts.filter(g=>g.net&&!g.dead).length;
 for(const g of h.grunts){if(g.dead)continue;g.flash=Math.max(0,g.flash-dt);g.cool-=dt;g.swing=Math.max(0,(g.swing||0)-dt);g.slam=Math.max(0,g.slam-dt);
  if(g.nest){nestTick(a,g,dt);continue;}
  if(g.jump){dropTick(a,g,dt);continue;}
  if(!g.landed){/* 땅에서 기어 올라옴: 흙이 갈라지고 → 천천히 솟아오름 (zfx.js dig) */if(g.rise===undefined){g.rise=0;g.riseT=g.ambush?RISE.ambush:RISE.time*(.85+((parseInt(String(g.id).slice(1))||0)%7)*.05);zfxDig(a,g,g.riseT);if(g.ambush){a.shake=Math.max(a.shake||0,.14);a.event('gruntAmbush','',{x:g.x,z:g.z});}}g.rise+=dt;const u=Math.min(1,g.rise/g.riseT),q=Math.max(0,(u-RISE.rumble)/(1-RISE.rumble)),c1=1.9,e=q<=0?0:1+(c1+1)*Math.pow(q-1,3)+c1*Math.pow(q-1,2);g.y=-RISE.depth*(1-e);g.riseK=u;if(u>=1){g.y=0;g.landed=true;g.stagger=.25;zfxLand(a,g);a.event('gruntLand','',{x:g.x,z:g.z});}continue;}
  if(g.fuse>0){g.fuse-=dt;if(g.fuse<=0){bomberBlast(a,g,true);continue;}}
  const ks=Math.hypot(g.knockX,g.knockZ);let mx=0,mz=0;const sx0=g.x,sz0=g.z;   // 걸음은 실제로 움직인 거리로 셈 (아래 stepWalk)
  if(g.stagger>0){g.stagger-=dt;if(g.net){g.net=null;g.cool=1.2;}}
  else if(g.camp){const m=campTick(a,g,p,dt);mx=m[0];mz=m[1];}
  else if(g.kind&&g.kind!=='grunt'){const m=kindStep(a,g,p,dt);if(m){mx=m[0];mz=m[1];}}
  else if(g.windup>0){g.windup-=dt;if(g.windup<=0){g.windup=0;if(g.windAlly){strikeAlly(a,g,g.windAlly);g.windAlly=null;}else strike(a,g,p);const pd=Math.hypot(p.x-g.x,p.z-g.z);g.cool=pd<CLOSE.r+.3?CLOSE.cool[0]+a.random()*CLOSE.cool[1]:1.3+a.random()*.9;}}
  else if(allyFoe(a,g,p)){const al=g.allyFoe,dx=al.x-g.x,dz=al.z-g.z,d=Math.hypot(dx,dz)||1;g.angle=turn(g.angle,Math.atan2(dx,dz),dt*7);g.ai='walk';if(d<GRUNT_REACH&&g.cool<=0&&winding<GRUNT_MAX_WINDUP+1){g.windup=GRUNT_WINDUP;g.windAlly=al;winding++;}else if(d>1.1){mx=dx/d;mz=dz/d;}}
  else if(p.respawn<=0&&p.hp>0){const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1;g.angle=turn(g.angle,Math.atan2(dx,dz),dt*7);if(CLOSE.on&&d<CLOSE.r&&g.cool>CLOSE.arrive&&!g.closeIn){g.cool=CLOSE.arrive;}g.closeIn=d<CLOSE.r+.4;if(d<GRUNT_REACH&&g.cool<=0&&winding<(d<CLOSE.r?CLOSE.maxWind:GRUNT_MAX_WINDUP)&&g.ai!=='fear'){g.windup=d<CLOSE.r?CLOSE.windup:GRUNT_WINDUP;winding++;}else{const m=gruntBrain(a,g,p,dt,dx,dz,d);mx=m[0];mz=m[1];}}
  if(!g.under){const cx=Math.floor(g.x/1.25)+64,cz=Math.floor(g.z/1.25)+64;for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++){const c=GRID.get((cx+ix)*256+cz+iz);if(c)for(const o of c){if(o===g||o.dead)continue;const dx=g.x-o.x,dz=g.z-o.z,d=Math.hypot(dx,dz);if(d<1.25&&d>.001){mx+=dx/d*(1.25-d)*2.4;mz+=dz/d*(1.25-d)*2.4;}}}}
  if(g.detour>0){g.detour-=dt;mx=g.dvx;mz=g.dvz;}
  if(g.roof){mx=mz=0;g.knockX=g.knockZ=0;g.detour=0;}
  else if(!g.kind||g.kind==='grunt'){/* 2026-12-04 사용자 「어색함」: 걸음을 부드럽게 — 원하는 방향으로 서서히 빨라지고 서서히 멈춤 (돌진은 빠르게) */const kk=Math.min(1,dt*(g.ai==='rush'?14:FEEL_MOVE.acc));g.mvx=(g.mvx||0)+(mx-(g.mvx||0))*kk;g.mvz=(g.mvz||0)+(mz-(g.mvz||0))*kk;mx=g.mvx;mz=g.mvz;
   {const sp=Math.hypot(mx,mz),ax=p.x-g.x,az=p.z-g.z,al=Math.hypot(ax,az)||1;if(sp>.3&&g.ai!=='back'&&!(g.windup>0)&&(mx*ax+mz*az)/(sp*al)<-.15)g.angle=turn(g.angle,Math.atan2(mx,mz),dt*18);}}   /* 주인공에게서 멀어지는 걸음(자리 옮기기·도망·물러나기)은 돌아서서 걸음 — 뒷걸음질(문워크) X. 조심스러운 한 발 물러남(back)만 얼굴을 주인공 쪽 */   /* 지붕 위 돌팔매는 밀리지 않음 */
  const ox=g.x,oz=g.z;const SP=foeK(g).speed||GRUNT_SPEED;g.x+=(mx*SP+g.knockX)*dt;g.z+=(mz*SP+g.knockZ)*dt;const decay=Math.pow(.02,dt);g.knockX*=decay;g.knockZ*=decay;
  let wall=false;if(blockedAt(a,g.x,g.z)){if(!blockedAt(a,g.x,oz))g.z=oz;else if(!blockedAt(a,ox,g.z))g.x=ox;else{g.x=ox;g.z=oz;}wall=true;/* 벽에 막히면 옆으로 돌아감 */if(!(g.detour>0)&&Math.hypot(mx,mz)>.5){const px=-mz,pz=mx,sd=blockedAt(a,g.x+px*1.3,g.z+pz*1.3)?-1:blockedAt(a,g.x-px*1.3,g.z-pz*1.3)?1:(a.random()<.5?1:-1);g.dvx=px*sd;g.dvz=pz*sd;g.detour=.75;}}
  if(!g.under)for(const f of a.fighters)if(f.respawn<=0&&f.y<1){const dx=g.x-f.x,dz=g.z-f.z,d=Math.hypot(dx,dz);if(d<1.05){const n=d>.001?d:1;g.x=f.x+(d>.001?dx/n:1)*1.05;g.z=f.z+(d>.001?dz/n:0)*1.05;}}
  const bx=9.3*xs,bz=(isRoad(a)?ROAD.walk:7.4)*zs;if(!g.roof&&Math.abs(g.z)>bz&&ks>6&&a.inEdgeGap?.(g.x)){a.burst(g.x,clamp(g.z,-bz,bz),0x6fc8ff,14);a.event('gruntRingOut','바다로 퐁당!',{owner:0,x:g.x,y:1.5,z:clamp(g.z,-bz,bz)});killGrunt(a,g,0,0,false,true);continue;}
  if(!g.roof&&(Math.abs(g.x)>bx||Math.abs(g.z)>bz)){g.x=clamp(g.x,-bx,bx);g.z=clamp(g.z,-bz,bz);wall=true;}
  if(wall&&g.dashT>0){chargerWall(a,g);}else if(wall&&ks>7.5&&g.slam<=0){g.slam=.5;const kx=g.knockX,kz=g.knockZ;g.knockX=g.knockZ=0;a.effects.push({type:'impact',x:g.x,z:g.z,y:.8,heavy:true,life:.25,max:.25});a.event('gruntSlam','',{owner:0,x:g.x,y:1.5,z:g.z});hurtGrunt(a,g,14,-kx,-kz,0,true);}stepWalk(g,sx0,sz0,g.dashT>0?0:ks,dt);}
 h.grunts=h.grunts.filter(g=>!g.dead);variantTick(a,dt);tickCorpses(a,dt);for(const d of a.decals||[])d.life-=dt;if(a.decals)a.decals=a.decals.filter(d=>d.life>0);}
// 걸음: 실제로 옮겨 간 거리만큼 다리를 굴림 (밀려난 거리는 빼고). 빨리 가면 발도 빨라짐 · 돌진은 뛰는 걸음
// g.walk = 걸음 주기(라디안), g.walkK = 지금 걷는 정도 0~1 (멈추면 다리를 천천히 모음)
/* 2026-12-04 발 맞춤: 좀비 그림의 딛는 발은 한 걸음에 약 0.5(크기 1) 뒤로 감 → 한 주기(2π) = 1.0 거리. 예전 10/2.4(주기 1.5)는 발이 앞으로 미끄러졌음. 큰 좀비는 보폭도 큼 */
const STRIDE=Math.PI*2/1.0,STEP_MAX=26;
export function stepWalk(g,x0,z0,ks,dt,own){if(!(dt>0)||(g.tiler&&!own))return;   /* 기왓장 좀비는 run-rules.js가 지붕 위에서 옮기며 직접 부름 */const d=Math.max(0,Math.hypot(g.x-x0,g.z-z0)-ks*dt*.9);g.walk=(g.walk||0)+Math.min(d*STRIDE/(foeK(g).scale||1),STEP_MAX*dt);const on=d/dt>.35?1:0;g.walkK=(g.walkK||0)+(on-(g.walkK||0))*Math.min(1,dt*(on?10:5));}
export function autoTarget(a,range=AUTO_RANGE){const p=a.fighters[0];let best=null,bd=range;for(const e of [...a.fighters.filter(f=>f.id!==0&&f.respawn<=0&&f.dropIn<=0&&f.y<1),...(a.horde?.grunts||[]).filter(g=>g.landed&&!g.dead&&!g.under)]){const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<bd){bd=d;best=e;}}return best;}
export function autoAttack(a){const p=a.fighters[0];if(MELEE.off&&a.simple)return false;if(!a.simple||p.respawn>0||p.attack>0||p.lungeTimer>0||p.dashState||p.hitstun>0||(p.recover||0)>0||p.charging||p.held||p.grabTimer>0||p.dropIn>0||p.robot>0&&p.ultimate>0)return false;/* 예전엔 가까이 오면 저절로 때림 → 이제 공격 버튼을 누르고 있거나(holdAttack) 미리 누른 것(queuedAttack)만 *//* 자동 베기 (2026-11-28 사용자 요청): 칼 닿는 거리(AUTO_SLASH_R)에 좀비가 있으면 저절로 4타 연속 베기. 베기 버튼은 없앰 */if(AUTO_SLASH&&!a.holdAttack&&!(p.queuedAttack>0)){const t=autoTarget(a,AUTO_SLASH_R);return t?a.attack(0,t):false;}if(!(a.holdAttack||p.queuedAttack>0))return false;const near=autoTarget(a,3.5);if(!near&&!(p.queuedAttack>0)&&autoTarget(a,14))return false;/* 누르고 있는데 멀리만 있으면 다가가는 중(game.js chaseMove) */return a.attack(0,near);}

// 결과 판정: 목표 수를 다 베면 우승, 60% 이상이면 통과
export function hordeOutcome(arena){const h=arena.horde,won=h.kills>=h.goal;return {won,passed:won||h.kills>=Math.ceil(h.goal*.6),checkpoint:false,rank:won?1:2};}

// 쓰러진 좀비: flyTime초 동안 맞은 쪽으로 미끄러지듯 튕겨 나감(점점 느려짐) · 그동안 fallPose로 뒤로 넘어짐 · corpseLife초 뒤 사라짐
function tickCorpses(a,dt){const C=a.corpses;if(!C?.length)return;const L=a.layout||{},bx=9.5*(L.xScale||1),bz=6.5*(L.zScale||1);
 for(const c of C){const g=c.g,k=Math.max(0,1-g.corpseT/FEEL.flyTime);g.corpseT+=dt;g.flash=Math.max(0,(g.flash||0)-dt);g.x=Math.max(-bx,Math.min(bx,g.x+c.vx*k*k*dt));g.z=Math.max(-bz,Math.min(bz,g.z+c.vz*k*k*dt));}
 a.corpses=C.filter(c=>c.g.corpseT<FEEL.corpseLife);}

// ── 좀비 머리 (2026-12-04 사용자 요청: 다가오기만 해서 멍청함 → 달려들기·멈칫·뒤로 물러나기·옆으로 돌아오기) ──
// 좀비마다 성격(style)이 하나: rusher 돌격형 · flanker 옆으로 돌아오는 형 · cautious 조심형 · plain 보통.
// 상태(ai): walk 걷기(살짝 갈지자) · hold 멈칫 · prep 몸을 웅크림(달려들기 예고) → rush 달려들기 · back 뒤로 물러남 · dodge 옆으로 피함
// 주인공이 활로 그 좀비를 겨누고 당기는 중이면 몇몇은 옆으로 피함. 화살에 맞으면 몇몇은 움찔 물러남(shots.js BOW.flinch)
export const BRAIN={retreat:false,reRush:{k:2,time:.9,min:1.8},holdChance:0,hideOn:false,   // 2026-12-05 사용자 「두 마리 중 한 마리만 맞았는데 둘 다 안 다가옴」: 괜히 멈춰 서기(hold)·다른 좀비 뒤에 숨기(hide) 끔   // 2026-12-04: 일반 좀비는 물러나지 않고 계속 몰려옴 (retreat true면 예전처럼 조심형이 물러남)
  rush:{k:2.3,time:.75,prep:.32,min:3.2,max:8.5,cool:[2.5,5],maxN:3},hold:[.25,.5],back:{k:.6,time:[.35,.6]},
  dodge:{k:1.6,time:.36,chance:.25,cool:2.6,fwd:.7},flank:{ang:.9,until:3},weave:.32,
  feint:{chance:.4,stop:2.35,hold:.5,k:2.7,time:.42},bowGap:1.22,hide:{r:3.2,back:1.4},
  styles:[['rusher',.3],['flanker',.3],['cautious',.22],['plain',.18]]};
function gruntBrain(a,g,p,dt,dx,dz,d){
  const B=BRAIN,R=()=>a.random(),ux=dx/d,uz=dz/d,D=a.horde.dir;
  if(!g.style){let r=R(),acc=0;for(const [st,w] of B.styles){acc+=w;if(r<acc){g.style=st;break;}}g.style??='plain';g.side=R()<.5?-1:1;g.ai='walk';g.aiT=R()*1.4;g.rushCool=1+R()*2;}
  g.aiT=(g.aiT||0)-dt;g.rushCool=(g.rushCool||0)-dt;g.dodgeCool=(g.dodgeCool||0)-dt;
  /* 우두머리: 동료가 남아 있으면 뒤(5~7칸)에서 옆으로 맴돌며 지휘. 동료가 거의 없으면 직접 덤빔 */
  /* 2026-12-04 사용자 「멈칫·뒷걸음 → 긴장감 X」: 맞으면 잠깐(flinchT) 멈췄다가 그대로 다시 옴 */
  if(g.flinchT>0){g.flinchT-=dt;if(g.ai==='back'||g.ai==='hold')g.ai='walk';return [0,0];}
  /* 2026-12-05 사용자 「맞으면 멈칫하다가 다시 달려오질 않음(느릿느릿 걷기만)」: 맞고 멈칫(stagger·flinch)이 끝나면 바로 다시 달려듦 */
  if(g.reRush){g.reRush=0;if(d>B.reRush.min&&g.ai!=='dodge'&&!(g.alpha&&D&&D.alpha===g)){g.ai='rush';g.aiT=B.reRush.time;g.rx=ux;g.rz=uz;g.rushK=B.reRush.k;g.feint=false;a.burst?.(g.x,g.z,0xc9a46a,5);}}
  if(g.alpha&&D&&D.alpha===g&&(D.n||0)>=2){if(g.ai==='fear')g.ai='walk';if(g.alert>0)return [0,0];const [k0,k1]=SQUAD.keep;
    if(g.aiT<=0){g.aiT=1.4+R()*2;g.side=-g.side;}
    if(d<k0)return [-ux*.6-uz*g.side*.35,-uz*.6+ux*g.side*.35];if(d>k1)return [ux*.9,uz*.9];return [-uz*g.side*.45,ux*g.side*.45];}
  if(p.bowAim===g&&p.bowT>.3&&g.dodgeCool<=0&&g.ai!=='rush'&&g.ai!=='prep'&&g.ai!=='feint'&&d>2.5){g.dodgeCool=B.dodge.cool;
    if(R()<(g.style==='cautious'?.4:g.style==='rusher'?.1:B.dodge.chance)){g.ai='dodge';g.aiT=B.dodge.time;g.side=R()<.5?-1:1;}}
  const startRush=()=>{g.ai='prep';g.aiT=B.rush.prep;g.rushK=0;g.feint=g.style==='rusher'&&R()<B.feint.chance;g.rushCool=B.rush.cool[0]+R()*(B.rush.cool[1]-B.rush.cool[0]);};
  switch(g.ai){
    case 'prep':if(g.aiT<=0){g.ai='rush';g.aiT=B.rush.time;g.rx=ux;g.rz=uz;a.burst?.(g.x,g.z,0xc9a46a,6);}return [0,0];
    case 'rush':{const k=g.rushK||B.rush.k;
      if(g.feint&&d<B.feint.stop){g.ai='feint';g.aiT=B.feint.hold;g.feint=false;return [0,0];}   /* 헛돌격: 칼 닿기 바로 앞에서 멈칫 → 휘두름을 헛치게 한 뒤 덮침 */
      if(g.aiT<=0||d<1.35){g.ai='walk';g.aiT=.8+R();g.rushK=0;}return [g.rx*k,g.rz*k];}
    case 'feint':if(g.aiT<=0){g.ai='rush';g.aiT=B.feint.time;g.rx=ux;g.rz=uz;g.rushK=B.feint.k;a.burst?.(g.x,g.z,0xc9a46a,5);}return [-ux*.12,-uz*.12];
    case 'hold':if(g.aiT<=0){if(g.rushCool<=0&&a._rushN<rushMax(a,p)&&g.style!=='cautious'){a._rushN++;startRush();}else{g.ai='walk';g.aiT=.6+R();}}return [0,0];
    case 'back':if(g.aiT<=0){g.ai='hold';g.aiT=B.hold[0]+R()*(B.hold[1]-B.hold[0]);}return [-ux*B.back.k,-uz*B.back.k];
    case 'dodge':if(g.aiT<=0){g.ai='walk';g.aiT=.7;}return [-uz*g.side*B.dodge.k+ux*B.dodge.fwd,ux*g.side*B.dodge.k+uz*B.dodge.fwd];   /* 옆으로 피하면서도 앞으로 다가옴 */
    case 'fear':if(g.aiT<=0){g.ai='walk';g.aiT=.6+R();}return [-ux*SQUAD.fear.k-uz*g.side*.3,-uz*SQUAD.fear.k+ux*g.side*.3];
  }
  /* 무리 동료: 모으기 = 주인공 둘레 자기 자리로 · 신호 = 웅크림 · 숨 고르기 = 바깥으로 물러남 */
  if(D&&g.squad&&g.squad===D.id&&D.alpha){
    if(D.phase==='build'){const sx=p.x+Math.sin(g.slot)*SQUAD.ring,sz=p.z+Math.cos(g.slot)*SQUAD.ring,vx=sx-g.x,vz=sz-g.z,l=Math.hypot(vx,vz);
      if(l<.35)return [0,0];let mx=vx/l,mz=vz/l;if(d<SQUAD.ring-.5){mx-=ux*.9;mz-=uz*.9;}const m=Math.hypot(mx,mz)||1,k=Math.min(1.25,.45+l*.3);return [mx/m*k,mz/m*k];}
    if(D.phase==='signal')return [0,0];
    if(D.phase==='relief'){return [ux*.55-uz*g.side*.3,uz*.55+ux*g.side*.3];}   /* 돌격 뒤 숨 고르기: 물러나지 않고 천천히 조여 옴 */
  }
  /* 공격 차례(token): 가까이 붙어 때리는 건 몇 마리만. 나머지는 한 발 밖에서 으르렁대며 옆으로 맴돌다 차례가 오면 들어옴 */
  if(!g.token&&d<TOKEN.ring&&g.ai==='walk'){const o=d<TOKEN.ring-.5?-.5:0;return [ux*o-uz*g.side*TOKEN.strafe,uz*o+ux*g.side*TOKEN.strafe];}
  if(g.aiT<=0){g.aiT=.7+R()*1.1;
    if(d>B.rush.min&&d<B.rush.max&&g.rushCool<=0&&a._rushN<rushMax(a,p)&&R()<(g.style==='rusher'?.65:g.style==='plain'?.25:.12)){a._rushN++;startRush();return [0,0];}
    if(B.retreat&&g.style==='cautious'&&d<5.5&&d>2.2&&R()<.45){g.ai='back';g.aiT=B.back.time[0]+R()*(B.back.time[1]-B.back.time[0]);return [-ux*B.back.k,-uz*B.back.k];}
    if(d>4&&R()<B.holdChance){g.ai='hold';g.aiT=B.hold[0]+R()*(B.hold[1]-B.hold[0]);return [0,0];}}
  if(d<=1.3)return [0,0];
  /* 활을 막 쏜 뒤(다시 당기는 사이)엔 그 틈을 노려 빨리 다가옴 */
  const gap=p.bowCool>0&&g.style!=='cautious'?B.bowGap:1;
  /* 조심형: 활을 든 주인공과 나 사이에 다른 좀비를 방패로 둠 */
  if(B.hideOn&&g.style==='cautious'&&p.bowOn&&!p.swordOn&&d>3){g.hideT=(g.hideT||0)-dt;if(g.hideT<=0){g.hideT=.5;g.hideO=null;let bd=B.hide.r;for(const o of a.horde.grunts){if(o===g||o.dead||!o.landed||o.under)continue;const od=Math.hypot(o.x-p.x,o.z-p.z),gd=Math.hypot(o.x-g.x,o.z-g.z);if(od<d-.5&&gd<bd){bd=gd;g.hideO=o;}}}
    const o=g.hideO;if(o&&!o.dead){const ox=o.x-p.x,oz=o.z-p.z,ol=Math.hypot(ox,oz)||1,tx=o.x+ox/ol*B.hide.back-g.x,tz=o.z+oz/ol*B.hide.back-g.z,tl=Math.hypot(tx,tz);if(tl>.3)return [tx/tl*.9,tz/tl*.9];return [0,0];}}
  let vx=ux,vz=uz;
  /* 옆으로 도는 형: 주인공이 바라보지 않는 쪽(등 뒤)으로 돌아 들어옴 */
  if(g.style==='flanker'&&d>B.flank.until){const fa=p.angle||0,bx=p.x-Math.sin(fa)*2.2-g.x,bz=p.z-Math.cos(fa)*2.2-g.z,s=(-uz*bx+ux*bz)>=0?1:-1,w=B.flank.ang*Math.min(1,(d-B.flank.until)/3);vx=ux*(1-w*.4)-uz*s*w;vz=uz*(1-w*.4)+ux*s*w;const l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;}
  let ang=0;if(d>2.5)ang=Math.sin(a.elapsed*2.2+(g.uid||0)*1.7)*B.weave;
  const c=Math.cos(ang),sn=Math.sin(ang);return [(vx*c-vz*sn)*gap,(vz*c+vx*sn)*gap];
}
function rushMax(a,p){return p.hp/(p.maxHp||100)<SQUAD.lowHp?2:BRAIN.rush.maxN;}

// ── 좀비 무리 지휘 (2026-12-04 사용자 요청: "긴장감 있게, 단순하지 않게") ──
// 우두머리 좀비(금관·큰 몸·체력 2.5배)가 뒤에서 무리를 이끔:
//  모으기(build) 동료들이 주인공 둘레에 고르게 자리 잡아 포위 → 신호(signal) 우두머리가 울부짖고 동료 머리 위 「!」 →
//  덮치기(pounce) 조금씩 시차를 두고 한꺼번에 달려듦 → 숨 고르기(relief) 바깥으로 물러났다가 다시 모으기
// 우두머리를 쓰러뜨리면 무리가 겁먹고 흩어짐 + 엽전. 주인공 체력이 낮으면 숨 고르기를 길게(봐줌)
export const TOKEN={n:99,low:99,   // 2026-12-04 「계속 몰려오게」: 차례 기다리며 맴돌기 끔 (예전 3·2)
  ring:3.3,strafe:.38};   // 한꺼번에 붙어 때리는 좀비 수 · 기다리는 거리 · 맴도는 빠르기
export const FEEL_MOVE={acc:6};   // 걸음 부드럽기 (클수록 즉각)
export const SQUAD={first:4,minN:5,cool:16,alphaHp:2.5,alphaScale:1.22,keep:[5.2,7.2],ring:4.3,build:[3.2,4.6],signal:.8,
  pounce:{k:2.45,time:.72,gap:.11},relief:[2.6,3.6],reliefR:5.8,members:6,lowHp:.35,fear:{t:1.9,k:1.3,r:2.6},bolts:6};
const plainGrunt=o=>!o.dead&&o.landed&&!o.under&&(!o.kind||o.kind==='grunt');
function squadTick(a,dt,p){const h=a.horde,D=h.dir||(h.dir={phase:'none',t:0,cool:SQUAD.first,alpha:null,id:0,n:0});
  for(const o of h.grunts)if(o.alert>0)o.alert-=dt;
  if(D.alpha&&D.alpha.dead)alphaDown(a,D);
  if(!p||p.respawn>0||p.hp<=0)return;
  const G=h.grunts.filter(plainGrunt);
  {const n=p.hp/(p.maxHp||100)<SQUAD.lowHp?TOKEN.low:TOKEN.n,L=G.filter(o=>!o.alpha).map(o=>[o,Math.hypot(o.x-p.x,o.z-p.z)]).sort((u,v)=>u[1]-v[1]);L.forEach(([o],i)=>{o.token=i<n||o.ai==='rush'||o.ai==='prep'||o.ai==='feint'||o.windup>0;});}
  if(!D.alpha){D.cool-=dt;if(D.cool>0||G.length<SQUAD.minN)return;let best=null,bd=4.5;for(const o of G){const d=Math.hypot(o.x-p.x,o.z-p.z);if(d>bd){bd=d;best=o;}}if(!best)return;
    best.alpha=true;best.hp=Math.round(best.hp*SQUAD.alphaHp);best.maxHp=Math.round(best.maxHp*SQUAD.alphaHp);best.ai='walk';best.aiT=0;best.squad=0;
    D.alpha=best;D.id++;D.phase='build';D.t=SQUAD.build[0]+a.random()*(SQUAD.build[1]-SQUAD.build[0]);
    a.event('alphaSpawn','우두머리 좀비!',{owner:0,x:best.x,y:3.4,z:best.z});return;}
  const low=p.hp/(p.maxHp||100)<SQUAD.lowHp;D.t-=dt;
  if(D.phase==='build'){
    const M=G.filter(o=>o!==D.alpha&&o.ai!=='rush'&&o.ai!=='prep'&&o.ai!=='feint'&&o.ai!=='fear'&&!(o.windup>0)).map(o=>({o,d:Math.hypot(o.x-p.x,o.z-p.z),ang:Math.atan2(o.x-p.x,o.z-p.z)})).sort((u,v)=>u.d-v.d).slice(0,low?4:SQUAD.members);
    for(const o of G)if(o.squad===D.id&&!M.some(m=>m.o===o))o.squad=0;
    M.sort((u,v)=>u.ang-v.ang);const n=M.length,base=n?M[0].ang:0;let ready=0;
    M.forEach((m,i)=>{const o=m.o;o.squad=D.id;o.slot=base+i*Math.PI*2/n;if(o.ai==='hold'||o.ai==='back')o.ai='walk';if(Math.hypot(o.x-p.x-Math.sin(o.slot)*SQUAD.ring,o.z-p.z-Math.cos(o.slot)*SQUAD.ring)<1.3)ready++;});
    D.n=n;
    if(n>=3&&(D.t<=0||(ready>=n-1&&D.t<SQUAD.build[0]-1.6))){D.phase='signal';D.t=SQUAD.signal;for(const m of M)m.o.alert=SQUAD.signal+.15;const A=D.alpha;A.alert=SQUAD.signal;
      a.event('packHowl','포위 돌격!',{owner:0,x:A.x,y:3.4,z:A.z});a.shake=Math.max(a.shake||0,.08);}
    else if(D.t<=0)D.t=1.2;}
  else if(D.phase==='signal'){if(D.t<=0){D.phase='pounce';D.t=SQUAD.pounce.time+SQUAD.pounce.gap*SQUAD.members+.3;
      const M=G.filter(o=>o.squad===D.id).sort((u,v)=>Math.hypot(u.x-p.x,u.z-p.z)-Math.hypot(v.x-p.x,v.z-p.z));let i=0;
      for(const o of M){o.ai='prep';o.aiT=.05+(i++)*SQUAD.pounce.gap;o.rushK=SQUAD.pounce.k;o.feint=false;}a.event('packPounce','',{owner:0});}}
  else if(D.phase==='pounce'){if(D.t<=0){D.phase='relief';D.t=(SQUAD.relief[0]+a.random()*(SQUAD.relief[1]-SQUAD.relief[0]))*(low?1.6:1);}}
  else if(D.phase==='relief'){if(D.t<=0){D.phase='build';D.t=SQUAD.build[0]+a.random()*(SQUAD.build[1]-SQUAD.build[0]);}}
}
function alphaDown(a,D){const A=D.alpha,h=a.horde;D.alpha=null;D.phase='none';D.cool=SQUAD.cool;D.n=0;
  for(const o of h.grunts){if(o.dead)continue;o.squad=0;o.alert=0;if(!o.kind||o.kind==='grunt'){o.ai='fear';o.aiT=SQUAD.fear.t*(.8+a.random()*.4);o.windup=0;}}
  loot(a,A.x,A.z,SQUAD.bolts);a.shake=Math.max(a.shake||0,.2);a.event('alphaDown','우두머리 격파! 좀비들이 겁먹었다',{owner:0,x:A.x,y:3.4,z:A.z});}
/* 동료가 쓰러지면 바로 옆의 겁 많은 좀비는 움찔 물러남 */
function brainOnDeath(a,g){const h=a.horde;if(!h||!BRAIN.retreat)return;for(const o of h.grunts){if(o.dead||o===g||o.alpha||o.ai==='rush'||o.ai==='prep'||o.ai==='feint')continue;if((o.style==='cautious'||o.style==='plain')&&Math.hypot(o.x-g.x,o.z-g.z)<SQUAD.fear.r){o.ai='back';o.aiT=.55;}}}
