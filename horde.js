import {TEST} from './test-mode.js';
import {updateChests,dropChest,ELITE_CHANCE} from './chests.js';   // 보물 상자
import {SURGE,HORDE_CAP,NO_GUNS,GUN_FOES,DEATH_FX} from './horde-plan.js';
import {zfxHit,zfxDeath,zfxDig,zfxLand,RISE} from './zfx.js';
import {magnetDrop,magnetTick} from './magnet-item.js';
// 무리전: 작은 좀비가 몰려오고, 맞을수록 갑옷 조각이 떨어지다 산산조각 나는 시스템.
// 시험판으로 경기 2·3(stage 1·2)에만 켜져 있음. HORDE_STAGES에 경기 번호를 넣으면 다른 경기도 무리전이 됨.
// goal: 베어야 하는 검객 수, maxAlive: 동시에 나와 있는 최대 수, hp: 좀비 체력
import {parseKind,varHp,variantInit,foeK,variantHurt,variantDeath,variantTick} from './foe-variants.js';
import {lowGravOn,LOW_GRAV} from './run-rules.js';
import {KINDS,kindStep,updateShots,bomberBlast,chargerWall} from './enemies.js';
import {dropRunCore,AWAKEN_ON} from './run.js';
import {cardDamage,cardOnKill,cardOnCount,cardLoot,cardOnPlate} from './run-cards.js';
import {tallyHit,withFam,famHit} from './fam-procs.js';
export const HORDE_STAGES={1:{goal:45,maxAlive:7,hp:18},2:{goal:60,maxAlive:8,hp:20}};
// 좀비: 이동 속도, 공격 거리, 공격 예고(초), 피해, 동시에 공격 준비할 수 있는 수, 새로 떨어지는 간격(초)
// 도전에서 좀비 근접 공격 피해 배수
export const RUN_MELEE=2.2;
export const GRUNT_SPEED=2.4,GRUNT_REACH=1.6,GRUNT_WINDUP=.62,GRUNT_DAMAGE=5,GRUNT_MAX_WINDUP=2,GRUNT_SPAWN_GAP=.45;
// 좀비 크기(1 = 기본), 간편 조작: 자동 공격 거리, 대시 베기 재사용 대기(초)
export const GRUNT_SIZE=1.2,AUTO_RANGE=2.4,DASH_COOL=.9;
export const AUTO_SLASH=true,AUTO_SLASH_R=2.6;   // 자동 베기 켜기, 저절로 베기 시작하는 거리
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
export function loot(a,x,z,n,most=COIN.most,tier){const L=a.loot||(a.loot=[]);const k=Math.max(1,Math.min(n,most));for(let i=0;i<k;i++){const v=Math.floor(n/k)+(i<n%k?1:0),ang=a.random()*6.3,sp=1.6+a.random()*2.2;if(L.length>=COIN.cap){const o=L.find(b=>!b.f0);if(o){o.v=(o.v||1)+v;continue;}}L.push({x,y:.9,z,vx:Math.sin(ang)*sp,vz:Math.cos(ang)*sp,vy:5+a.random()*2.5,age:0,wait:.45,v,tier,spin:a.random()*6.3,first:i===0,last:i===k-1,side:(i%2?1:-1)*(.7+(i*37%10)/11),rate:.9+(i*53%7)/23});}}
function updateLoot(a,dt){const pull=magnetTick(a,dt),L=a.loot;if(!L||!L.length)return;const p=a.fighters[0];for(const b of L){b.age+=dt;if(b.age<(b.wait??.38)||p.respawn>0||(!b.f0&&!pull&&!b.sweep&&Math.hypot(p.x-b.x,p.z-b.z)>COIN.magnet*((p.coinReach||1)+(a.options?.runReach||0)))){b.vy-=20*dt;b.x+=b.vx*dt;b.y=Math.max(.25,b.y+b.vy*dt);b.z+=b.vz*dt;if(b.y<=.25&&b.vy<0){b.vy=-b.vy*.45;b.vx*=.6;b.vz*=.6;}b.vx*=.97;b.vz*=.97;continue;}const ty=(p.y||0)+1.3;if(!b.f0){b.f0=[b.x,b.y,b.z];b.t=0;}b.t=Math.min(1,b.t+dt*(3+b.t*6)*(b.rate||1));const t=b.t,u=1-t,[x0,y0,z0]=b.f0,hx=p.x-x0,hz=p.z-z0,hl=Math.hypot(hx,hz)||1,s=(b.side||1)*Math.min(1.6,.5+hl*.35),cx=(x0+p.x)/2-hz/hl*s,cz=(z0+p.z)/2+hx/hl*s,cy=Math.max(y0,ty)+1.4;b.px=b.x;b.py=b.y;b.pz=b.z;b.x=u*u*x0+2*u*t*cx+t*t*p.x;b.y=u*u*y0+2*u*t*cy+t*t*ty;b.z=u*u*z0+2*u*t*cz+t*t*p.z;if(t>=1){b.done=true;a.boltsPicked=(a.boltsPicked||0)+(b.v||1);a.event('boltPick','',{owner:0,n:a.boltsPicked});a.effects.push({type:'boltSpark',x:p.x,z:p.z,y:ty,r:a.random()*6.3,life:.22,max:.22});if(b.first||b.last)a.effects.push({type:'lootFlash',x:p.x,z:p.z,y:ty,life:b.last?.3:.18,max:b.last?.3:.18});if(b.last)a.effects.push({type:'boltBurst',x:p.x,z:p.z,y:ty,r:a.random()*6.3,life:.4,max:.4});continue;}}a.loot=L.filter(b=>!b.done);}
export function bolts(a,x,y,z,ux,uz,n){for(let i=0;i<n;i++)piece(a,i%3===2?'scrap-plate':'grunt-bolt',x,y,z,ux,uz,4+a.random()*3,i%3===2?.8:1);}
// 일반 좀비가 KO될 때도 작은 부스러기를 흩뿌림
export function scrap(a,x,z,dx,dz){const l=Math.hypot(dx,dz)||1;bolts(a,x,1.1,z,dx/l,dz/l,7);}

// 정해진 자리에 적 하나 추가(보스 호출 등)
export function spawnAt(a,kindIn,x,z){let [kind,mod]=parseKind(kindIn);if(NO_GUNS&&GUN_FOES.has(kind))kind='grunt';const h=a.horde,p=a.fighters[0],KH=Math.round(h.hp*(KINDS[kind]?.hp||1)*varHp(mod));const g={id:'g'+(++h.uid),grunt:true,kind,aim:0,fuse:0,charge:0,dashT:0,x,z,y:-RISE.depth*(a.random()*0+1),vy:0,angle:Math.atan2(p.x-x,p.z-z),hp:KH,maxHp:KH,plates:3,knockX:0,knockZ:0,flash:0,windup:0,cool:.8+a.random(),stagger:0,walk:a.random()*6,landed:false,slam:0,respawn:0,life:1};h.grunts.push(g);return variantInit(g,mod);}
function spawnGrunt(a,pk){const h=a.horde,L=a.layout,xs=L.xScale||1,zs=L.zScale||1,p=a.fighters[0];for(let tries=0;tries<14;tries++){const side=pk?pk.side:Math.floor(a.random()*4),t=pk?Math.max(-1,Math.min(1,pk.c+(a.random()-.5)*SURGE.spread/(side<2?4.8*zs:6.4*xs))):a.random()*2-1;const x=side<2?(side?1:-1)*7.4*xs:t*6.4*xs,z=side<2?t*4.8*zs:(side===2?1:-1)*5.8*zs;if(blockedAt(a,x,z,.7)||Math.hypot(x-p.x,z-p.z)<4.5)continue;let [kind,mod]=parseKind(h.queue?.length?h.queue.shift():'grunt');if((TEST.calm&&kind==='bomber')||(NO_GUNS&&GUN_FOES.has(kind)))kind='grunt';const KH=Math.round(h.hp*(KINDS[kind]?.hp||1)*varHp(mod));h.grunts.push({id:'g'+(++h.uid),grunt:true,kind,aim:0,fuse:0,charge:0,dashT:0,x,z,y:-RISE.depth*(a.random()*0+1),vy:0,angle:Math.atan2(p.x-x,p.z-z),hp:KH,maxHp:KH,plates:3,knockX:0,knockZ:0,flash:0,windup:0,cool:.8+a.random(),stagger:0,walk:a.random()*6,landed:false,slam:0,respawn:0,life:1});variantInit(h.grunts[h.grunts.length-1],mod);h.spawned++;return true;}return false;}

// 좀비를 때림. 맞을 때마다 갑옷 조각이 떨어지고, 체력이 다하면 산산조각.
export function hurtGrunt(a,g,dmg,dx,dz,knock=3,heavy=false){if(lowGravOn(a))knock*=LOW_GRAV;if(!a.horde||g.dead||!g.landed)return false;dmg=variantHurt(a,g,dmg,dx,dz);if(dmg<0)return false;knock*=foeK(g).heavy||1;const l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;const hit=cardDamage(a,g,dmg);tallyHit(a,dmg,hit);g.hp-=hit;if(hit>=1)a.event('gruntDamage',`${Math.round(hit)}`,{owner:0,x:g.x,y:2,z:g.z,heavy,crit:!!g.lastCrit,amount:hit});zfxHit(a,g,ux,uz,heavy);g.flash=.14;g.stagger=Math.max(g.stagger,heavy?.5:.3);g.windup=0;g.aim=0;g.charge=0;g.knockX+=ux*knock;g.knockZ+=uz*knock;const keep=Math.max(0,Math.ceil(g.hp/g.maxHp*3));while(g.plates>keep){g.plates--;const [lx,ly,lz,ra]=PLATE_SLOTS[g.plates],[px,py,pz]=local(g,lx,ly,lz);piece(a,'grunt-plate',px,py,pz,ux,uz,6.5,K,(g.angle||0)+ra);cardOnPlate(a,g,px,pz);}a.hitSparks(g.x,0,g.z,ux,uz,heavy);a.hitstop=Math.max(a.hitstop,heavy?.045:.03);bolts(a,g.x,1.05,g.z,ux,uz,heavy?3:2);if(g.hp<=0)killGrunt(a,g,ux,uz,heavy);return true;}

export function killGrunt(a,g,ux,uz,heavy=false,ringOut=false){const h=a.horde;if(g.dead)return;g.dead=true;g.hp=0;variantDeath(a,g);if(g.kind==='bomber'&&!g.exploded)bomberBlast(a,g,false);if(g.kind==='carrier'&&a.run){dropRunCore(a,g.x,g.z);loot(a,g.x,g.z,CARRIER_BOLTS,10,2);/* 2026-11-29: 보따리 좀비 = 엽전 뭉치 (각성·상자는 없음) *//* 2026-11-29 장비 너무 많이 나옴(판당 상자 13~21개) → 구슬 나르는 좀비는 상자 안 떨굼 */}if(a.run&&((g.kind&&g.kind!=='grunt')||g.mod)&&Math.random()<ELITE_CHANCE)dropChest(a,g.x,g.z,0);/* 특수 좀비: 가끔 나무 상자 */if(!ringOut){/* 쓰러짐: 흙먼지 연기 + 혼불 (zfx.js). 예전 쇳조각·불꽃·충격 고리는 뺌. 난수 순서는 그대로 */for(let i=0;i<8;i++)a.random();zfxDeath(a,g,heavy);{/* 엽전은 모두 금색. 좋은 좀비일수록 여러 닢 흘림: 일반 1닢 · 특수 좀비 3닢(+값 2) · 크게 쓰러뜨리면 +1닢 */const sp=g.kind&&g.kind!=='grunt',n=cardLoot(a,(heavy?5:3)+(sp?2:0));loot(a,g.x,g.z,n,(sp?3:1)+(heavy?1:0),(sp?2:0)+(heavy?1:0));}magnetDrop(a,g);if(a.run&&a.options?.petBolt)a.run.petBolt=(a.run.petBolt||0)+Math.round(a.options.petBolt*(a.run.boltMul||1));cardOnKill(a,g);a.random();a.random();}if(heavy||!DEATH_FX.hitstopHeavyOnly)a.hitstop=Math.max(a.hitstop,heavy?.07:.05);a.shake=Math.max(a.shake,heavy?.16:DEATH_FX.shake);countKill(a,g.x,g.z,1);}

function countKill(a,x,z,n){const h=a.horde,CE=a.run?RUN_CORE_EVERY:GRUNT_CORE_EVERY;h.kills+=n;if(a.elapsed-h.chainAt<GRUNT_CHAIN_GAP)h.chain++;else h.chain=1;h.chainAt=a.elapsed;a.metrics.gruntKills=(a.metrics.gruntKills||0)+n;if(!a.run&&h.kills%2===0)a.pickups.push({type:'part',value:1,x,z,age:0,magnet:true});if(!a.run&&Math.floor(h.kills/CE)>Math.floor((h.kills-n)/CE))a.pickups.push({type:'core',x,z,age:0,lockedFrom:-1,lock:.3,settle:.28,magnet:true});a.event('gruntDown','',{owner:0,x,y:1.5,z,kills:h.kills,goal:h.goal});if(h.chain>=2)a.event('gruntChain',`${h.chain}연속 깨기!`,{owner:0,chain:h.chain,x,y:2.6,z});{const P=a.fighters[0];cardOnCount(a);}if(h.kills>=h.goal&&!a.finished&&!a.run){a.event('hordeClear','좀비 떼 전멸!',{owner:0,x,y:3,z});a.finish();}}

// 정예(기존 적)를 KO하면 좀비 여러 대 몫
export function eliteDown(a){if(!a.horde||a.finished)return;countKill(a,a.fighters[1]?.x||0,a.fighters[1]?.z||0,ELITE_KO_KILLS);}

// 집기: 가까운 좀비를 들어 올림 (던지면 다른 좀비에 부딪혀 함께 부서짐)
export function grabGrunt(a,f,box){if(!a.horde)return false;const g=a.horde.grunts.filter(g=>!g.dead&&g.landed&&Math.hypot(g.x-f.x,g.z-f.z)<1.8).sort((p,q)=>Math.hypot(p.x-f.x,p.z-f.z)-Math.hypot(q.x-f.x,q.z-f.z))[0];if(!g||box&&Math.hypot(box.x-f.x,box.z-f.z)+.4<Math.hypot(g.x-f.x,g.z-f.z))return false;g.dead=true;f.held='grunt';f.heldPlates=g.plates;f.actionMotion='grab';f.actionTime=.35;a.event('grab','좀비를 들었습니다! 무리에 던지세요',{owner:f.id});return true;}

// 내 투사체(포탄·상자·던진 좀비)가 좀비에 맞았는지. true면 그 투사체는 끝.
export function hordeProjectile(a,p){const h=a.horde;if(p.grunt){const L=a.layout,hitG=h.grunts.find(g=>!g.dead&&g.landed&&Math.hypot(g.x-p.x,g.z-p.z)<1.1),hitF=a.fighters.find(f=>f.id!==0&&f.respawn<=0&&Math.hypot(f.x-p.x,f.z-p.z)<1.2),out=Math.abs(p.x)>9.4*(L.xScale||1)||Math.abs(p.z)>7.4*(L.zScale||1);if(!hitG&&!hitF&&!out&&!blockedAt(a,p.x,p.z,.25)&&p.life>.03)return false;p.life=0;const l=Math.hypot(p.vx,p.vz)||1,ux=p.vx/l,uz=p.vz/l;if(hitF)a.damage(hitF,30,0,ux,uz,true,true,'normal');let n=0;for(const g of h.grunts){const dx=g.x-p.x,dz=g.z-p.z,d=Math.hypot(dx,dz);if(!g.dead&&d<1.9&&hurtGrunt(a,g,34,dx||ux,dz||uz,8,true))n++;}killGrunt(a,{x:p.x,z:p.z,angle:Math.atan2(ux,uz),plates:p.plates??1},ux,uz,true);a.event('throwHit','',{owner:0,heavy:true,hits:n});return true;}
 const g=h.grunts.find(g=>!g.dead&&g.landed&&Math.hypot(g.x-p.x,g.z-p.z)<1&&p.y<2.2);if(!g)return false;withFam(a,p.fam||null,()=>hurtGrunt(a,g,p.ball?(p.damage||23):34,p.vx,p.vz,p.ball?1.5:7,!p.ball));if(p.fam)famHit(a,p.fam);p.life=0;a.event(p.ball?'hit':'throwHit','',{owner:0,heavy:!p.ball});return true;}

function strike(a,g,p){const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1;a.effects.push({type:'slash',x:g.x,z:g.z,y:.9,angle:g.angle,combo:1,life:.2,max:.2});g.swing=.25;if(p.respawn>0||p.y>1||d>GRUNT_REACH+.3||(dx*Math.sin(g.angle)+dz*Math.cos(g.angle))/d<.2)return;const by=a.fighters.length>1?1:-1;if(a.damage(p,GRUNT_DAMAGE*(a.run?RUN_MELEE:1)*(foeK(g).dmgMul||1),by,dx,dz,false,false,'normal')){p.knockX+=dx/d*3.2;p.knockZ+=dz/d*3.2;}}
const turn=(from,to,step)=>{let d=((to-from+Math.PI*3)%(Math.PI*2))-Math.PI;return from+Math.max(-step,Math.min(step,d));};

export function updateHorde(a,dt){const parts=a.gruntParts||(a.gruntParts=[]),L0=a.layout||{},ex=10*(L0.xScale||1),ez=8*(L0.zScale||1);for(const q of parts){q.life-=dt;if(q.rest)continue;q.vy-=20*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.angle+=q.spin*dt;q.pitch+=q.pspin*dt;const inside=Math.abs(q.x)<ex&&Math.abs(q.z)<ez;if(!inside&&q.y<-3)q.life=0;if(inside&&q.y<q.floor){q.y=q.floor;if(Math.abs(q.vy)>2.2){q.vy=Math.abs(q.vy)*.34;q.vx*=.55;q.vz*=.55;q.spin*=.6;q.pspin*=.5;}else{q.rest=true;q.vx=q.vz=q.vy=0;q.pitch=Math.round(q.pitch/(Math.PI/2))*(Math.PI/2);}}}a.gruntParts=parts.filter(q=>q.life>0);updateLoot(a,dt);updateChests(a,dt);{const me=a.fighters[0];if(me&&me.respawn<=0)for(const k of a.pickups||[])if(k.magnet&&k.age>.45){const dx=me.x-k.x,dz=me.z-k.z,d=Math.hypot(dx,dz)||1,sp=Math.min(18,4+(k.age-.45)*30)*dt;if(d>.05){const m=Math.min(d,sp);k.x+=dx/d*m;k.z+=dz/d*m;}}}
 const h=a.horde;if(!h||a.training||a.finished||!a.running)return;updateShots(a,dt);const p=a.fighters[0],L=a.layout,xs=L.xScale||1,zs=L.zScale||1;
 if(!h.started){h.started=true;a.event('hordeStart',`몰려오는 좀비 ${h.goal}마리를 베세요!`,{owner:0});}
 h.spawnTimer-=dt;let alive=h.grunts.filter(g=>!g.dead).length;const cap=Math.min(h.maxAlive,HORDE_CAP);if(h.spawnTimer<=0&&alive<cap&&h.kills+alive<h.goal){h.spawnTimer=h.spawned<5?.2:(h.gap||GRUNT_SPAWN_GAP);spawnGrunt(a);alive++;}
 /* 떼: 정해진 초가 되면 한쪽 끝에서 한꺼번에 몰려옴 (주인공이 먼 쪽에서 주로) */ h.roomT=(h.roomT||0)+dt;if(h.surge?.length&&h.surge[0].t<=h.roomT&&!h.pack){const s=h.surge.shift(),pp=a.fighters[0],far=Math.abs(pp.x)>Math.abs(pp.z)*1.4?(pp.x>0?0:1):(pp.z>0?3:2);h.pack={n:s.n,side:a.random()<.7?far:Math.floor(a.random()*4),c:a.random()*1.2-.6};a.event('hordeSurge','',{owner:0});}
 if(h.pack){for(let k=0;k<SURGE.perFrame&&h.pack.n>0&&alive<HORDE_CAP&&h.kills+alive<h.goal&&h.queue?.length;k++){spawnGrunt(a,h.pack);h.pack.n--;alive++;}if(h.pack.n<=0||!h.queue?.length||h.kills+alive>=h.goal)h.pack=null;}
 let winding=h.grunts.filter(g=>g.windup>0).length;/* 밀어내기: 1.25칸으로 나눠 이웃 칸만 봄 (떼가 많아도 가볍게) */const GRID=new Map();for(const o of h.grunts){if(o.dead||!o.landed||o.under)continue;const k=(Math.floor(o.x/1.25)+64)*256+(Math.floor(o.z/1.25)+64);let c=GRID.get(k);if(!c)GRID.set(k,c=[]);c.push(o);}h.aiming=h.grunts.filter(g=>g.aim>0).length;h.netAiming=h.grunts.filter(g=>g.net&&!g.dead).length;
 for(const g of h.grunts){if(g.dead)continue;g.flash=Math.max(0,g.flash-dt);g.cool-=dt;g.swing=Math.max(0,(g.swing||0)-dt);g.slam=Math.max(0,g.slam-dt);
  if(!g.landed){/* 땅에서 기어 올라옴: 흙이 갈라지고 → 천천히 솟아오름 (zfx.js dig) */if(g.rise===undefined){g.rise=0;g.riseT=RISE.time*(.85+((parseInt(String(g.id).slice(1))||0)%7)*.05);zfxDig(a,g,g.riseT);}g.rise+=dt;const u=Math.min(1,g.rise/g.riseT),q=Math.max(0,(u-RISE.rumble)/(1-RISE.rumble)),c1=1.9,e=q<=0?0:1+(c1+1)*Math.pow(q-1,3)+c1*Math.pow(q-1,2);g.y=-RISE.depth*(1-e);g.riseK=u;if(u>=1){g.y=0;g.landed=true;g.stagger=.25;zfxLand(a,g);a.event('gruntLand','',{x:g.x,z:g.z});}continue;}
  if(g.fuse>0){g.fuse-=dt;if(g.fuse<=0){bomberBlast(a,g,true);continue;}}
  const ks=Math.hypot(g.knockX,g.knockZ);let mx=0,mz=0;const sx0=g.x,sz0=g.z;   // 걸음은 실제로 움직인 거리로 셈 (아래 stepWalk)
  if(g.stagger>0){g.stagger-=dt;if(g.net){g.net=null;g.cool=1.2;}}
  else if(g.kind&&g.kind!=='grunt'){const m=kindStep(a,g,p,dt);if(m){mx=m[0];mz=m[1];}}
  else if(g.windup>0){g.windup-=dt;if(g.windup<=0){g.windup=0;strike(a,g,p);g.cool=1.3+a.random()*.9;}}
  else if(p.respawn<=0&&p.hp>0){const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1;g.angle=turn(g.angle,Math.atan2(dx,dz),dt*7);if(d<GRUNT_REACH&&g.cool<=0&&winding<GRUNT_MAX_WINDUP){g.windup=GRUNT_WINDUP;winding++;}else if(d>1.3){mx=dx/d;mz=dz/d;}}
  if(!g.under){const cx=Math.floor(g.x/1.25)+64,cz=Math.floor(g.z/1.25)+64;for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++){const c=GRID.get((cx+ix)*256+cz+iz);if(c)for(const o of c){if(o===g||o.dead)continue;const dx=g.x-o.x,dz=g.z-o.z,d=Math.hypot(dx,dz);if(d<1.25&&d>.001){mx+=dx/d*(1.25-d)*2.4;mz+=dz/d*(1.25-d)*2.4;}}}}
  if(g.detour>0){g.detour-=dt;mx=g.dvx;mz=g.dvz;}
  const ox=g.x,oz=g.z;const SP=foeK(g).speed||GRUNT_SPEED;g.x+=(mx*SP+g.knockX)*dt;g.z+=(mz*SP+g.knockZ)*dt;const decay=Math.pow(.02,dt);g.knockX*=decay;g.knockZ*=decay;
  let wall=false;if(blockedAt(a,g.x,g.z)){if(!blockedAt(a,g.x,oz))g.z=oz;else if(!blockedAt(a,ox,g.z))g.x=ox;else{g.x=ox;g.z=oz;}wall=true;/* 벽에 막히면 옆으로 돌아감 */if(!(g.detour>0)&&Math.hypot(mx,mz)>.5){const px=-mz,pz=mx,sd=blockedAt(a,g.x+px*1.3,g.z+pz*1.3)?-1:blockedAt(a,g.x-px*1.3,g.z-pz*1.3)?1:(a.random()<.5?1:-1);g.dvx=px*sd;g.dvz=pz*sd;g.detour=.75;}}
  if(!g.under)for(const f of a.fighters)if(f.respawn<=0&&f.y<1){const dx=g.x-f.x,dz=g.z-f.z,d=Math.hypot(dx,dz);if(d<1.05){const n=d>.001?d:1;g.x=f.x+(d>.001?dx/n:1)*1.05;g.z=f.z+(d>.001?dz/n:0)*1.05;}}
  const bx=9.3*xs,bz=7.4*zs;if(Math.abs(g.z)>bz&&ks>6&&a.inEdgeGap?.(g.x)){a.burst(g.x,clamp(g.z,-bz,bz),0x6fc8ff,14);a.event('gruntRingOut','바다로 퐁당!',{owner:0,x:g.x,y:1.5,z:clamp(g.z,-bz,bz)});killGrunt(a,g,0,0,false,true);continue;}
  if(Math.abs(g.x)>bx||Math.abs(g.z)>bz){g.x=clamp(g.x,-bx,bx);g.z=clamp(g.z,-bz,bz);wall=true;}
  if(wall&&g.dashT>0){chargerWall(a,g);}else if(wall&&ks>7.5&&g.slam<=0){g.slam=.5;const kx=g.knockX,kz=g.knockZ;g.knockX=g.knockZ=0;a.effects.push({type:'impact',x:g.x,z:g.z,y:.8,heavy:true,life:.25,max:.25});a.event('gruntSlam','',{owner:0,x:g.x,y:1.5,z:g.z});hurtGrunt(a,g,14,-kx,-kz,0,true);}stepWalk(g,sx0,sz0,g.dashT>0?0:ks,dt);}
 h.grunts=h.grunts.filter(g=>!g.dead);variantTick(a,dt);for(const d of a.decals||[])d.life-=dt;if(a.decals)a.decals=a.decals.filter(d=>d.life>0);}
// 걸음: 실제로 옮겨 간 거리만큼 다리를 굴림 (밀려난 거리는 빼고). 빨리 가면 발도 빨라짐 · 돌진은 뛰는 걸음
// g.walk = 걸음 주기(라디안), g.walkK = 지금 걷는 정도 0~1 (멈추면 다리를 천천히 모음)
const STRIDE=10/GRUNT_SPEED,STEP_MAX=26;
function stepWalk(g,x0,z0,ks,dt){if(!(dt>0))return;const d=Math.max(0,Math.hypot(g.x-x0,g.z-z0)-ks*dt*.9);g.walk=(g.walk||0)+Math.min(d*STRIDE,STEP_MAX*dt);const on=d/dt>.35?1:0;g.walkK=(g.walkK||0)+(on-(g.walkK||0))*Math.min(1,dt*(on?10:5));}
export function autoTarget(a,range=AUTO_RANGE){const p=a.fighters[0];let best=null,bd=range;for(const e of [...a.fighters.filter(f=>f.id!==0&&f.respawn<=0&&f.dropIn<=0&&f.y<1),...(a.horde?.grunts||[]).filter(g=>g.landed&&!g.dead&&!g.under)]){const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<bd){bd=d;best=e;}}return best;}
export function autoAttack(a){const p=a.fighters[0];if(!a.simple||p.respawn>0||p.attack>0||p.lungeTimer>0||p.dashState||p.hitstun>0||(p.recover||0)>0||p.charging||p.held||p.grabTimer>0||p.dropIn>0||p.robot>0&&p.ultimate>0)return false;/* 예전엔 가까이 오면 저절로 때림 → 이제 공격 버튼을 누르고 있거나(holdAttack) 미리 누른 것(queuedAttack)만 *//* 자동 베기 (2026-11-28 사용자 요청): 칼 닿는 거리(AUTO_SLASH_R)에 좀비가 있으면 저절로 4타 연속 베기. 베기 버튼은 없앰 */if(AUTO_SLASH&&!a.holdAttack&&!(p.queuedAttack>0)){const t=autoTarget(a,AUTO_SLASH_R);return t?a.attack(0,t):false;}if(!(a.holdAttack||p.queuedAttack>0))return false;const near=autoTarget(a,3.5);if(!near&&!(p.queuedAttack>0)&&autoTarget(a,14))return false;/* 누르고 있는데 멀리만 있으면 다가가는 중(game.js chaseMove) */return a.attack(0,near);}

// 결과 판정: 목표 수를 다 베면 우승, 60% 이상이면 통과
export function hordeOutcome(arena){const h=arena.horde,won=h.kills>=h.goal;return {won,passed:won||h.kills>=Math.ceil(h.goal*.6),checkpoint:false,rank:won?1:2};}
