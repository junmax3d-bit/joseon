import {bossShotPop,SHOT_LOOK} from './boss-shots.js';
// 적 종류 (로그라이트 1단계): 좀비(근접) · 돌팔매 좀비 · 풍선 좀비 · 돌진 좀비 · 그물 좀비
// 모든 공격은 예고가 먼저 보이고(조준선 · 빨간 원 · 돌진 선), 그걸 보고 피할 수 있어야 함.
// 숫자만 바꾸면 난이도가 바뀝니다. hp는 그 방 좀비 체력의 배수, speed는 초당 이동 거리(플레이어 약 2.8).
import {hurtGrunt,killGrunt} from './horde.js';
import {fireNet} from './net-trap.js';
import {foeK,newKindStep} from './foe-variants.js';
export const KINDS={
 grunt:{name:'좀비',hp:1,speed:2.4,scale:1},
 // 돌팔매 좀비: range 안에 들면 멈춰서 aim초 조준선 → 총알 1발. keep보다 가까우면 뒤로 물러남. 동시에 조준하는 수 maxAim
 shooter:{name:'돌팔매 좀비',hp:1.5,speed:2.0,scale:1,range:6.5,keep:3.4,aim:.65,cool:2.2,maxAim:3,shot:{speed:4.2,dmg:11,r:.3}},
 // 풍선 좀비: trigger 거리까지 달려와 fuse초 깜빡인 뒤 radius 안을 폭발. 먼저 베면 그 자리에서 터져 주변 적만 다침
 bomber:{name:'풍선 좀비',hp:.55,speed:3.8,scale:.85,trigger:1.9,fuse:.85,radius:2.3,dmg:15,blastHurt:22},
 // 돌진 좀비: range 안에서 windup초 빨간 선 → dashSpeed로 dashTime초 돌진. 벽에 박으면 stun초 멍함
 // 보따리 좀비: 플레이어에게서 도망다님. escape초 안에 못 잡으면 땅속으로 사라짐. 잡으면 기운 구슬(=즉시 각성)
 carrier:{name:'보따리 좀비',hp:1.3,speed:2.55,scale:.95,escape:9},
 // 그물 좀비: range 안에서 플레이어 발밑에 노란 원(aim초, 처음 track 비율 동안은 따라옴) → 그물. 원 안이면 묶임(net-trap.js). 맞으면 조준 취소
 netter:{name:'그물 좀비',hp:1,speed:2.1,scale:.95,range:7,keep:4,aim:.55,track:.5,cool:2.6},
 // 약초 좀비·땅굴 좀비 (foe-variants.js 행동). 약초 좀비: keep~far 거리에서 맴돌다 every초마다 range 안 다친 적 하나를 heal 비율만큼 고침
 // 땅굴 좀비: 땅속으로 under초 다가와 rise초 빨간 원 → 튀어나오며 반경 r 안 dmg, 그다음 up초 동안 땅 위(이때만 맞음)
 medic:{name:'약초 좀비',hp:1.3,speed:1.9,scale:.95,keep:5,far:8,every:4,range:6.5,heal:.3},
 mole:{name:'땅굴 좀비',hp:1.6,speed:3.2,scale:1.05,under:2.3,rise:.85,up:2.6,r:1.5,dmg:13},
 charger:{name:'돌진 좀비',hp:2.4,speed:1.8,scale:1.22,range:7,windup:.8,dashSpeed:11,dashTime:.65,dmg:14,stun:1.4,cool:2.2},
};
// 보스 탄막: 보스방에서 몇 초마다 둥글게 퍼지는 총알
export const BOSS_RING={every:5.2,rageEvery:3.2,count:10,rageCount:12,shot:{speed:2.8,dmg:8,r:.42,life:7,big:true}};

const solid=(a,x,z,r=.2)=>a.blocks.some(b=>b.alive&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
const by=a=>a.fighters.length>1?1:-1;
const turnTo=(from,to,step)=>{let d=((to-from+Math.PI*3)%(Math.PI*2))-Math.PI;return from+Math.max(-step,Math.min(step,d));};

// 총알 발사 / 이동 / 맞음
export function fire(a,x,z,ang,S){const s=a.shots||(a.shots=[]);if(s.length>=90)s.shift();s.push({x:x+Math.sin(ang)*.7,z:z+Math.cos(ang)*.7,vx:Math.sin(ang)*S.speed,vz:Math.cos(ang)*S.speed,life:S.life||4,dmg:S.dmg,r:S.r||.3,big:!!S.big,look:S.look,slow:S.slow||0});}
export function updateShots(a,dt){const s=a.shots;if(!s||!s.length)return;const p=a.fighters[0],L=a.layout||{},bx=9.6*(L.xScale||1),bz=7.7*(L.zScale||1);for(const b of s){b.life-=dt;b.x+=b.vx*dt;b.z+=b.vz*dt;if(Math.abs(b.x)>bx||Math.abs(b.z)>bz){b.life=0;continue;}if(solid(a,b.x,b.z,.05)){b.life=0;a.burst(b.x,b.z,0xff7a4a,4);if(b.look)bossShotPop(a,b);continue;}if(p.respawn<=0&&p.y<1.2&&Math.hypot(p.x-b.x,p.z-b.z)<b.r+.45){if(p.inv>0){a.dashGraze?.(p);continue;}b.life=0;if(b.look)bossShotPop(a,b);if(b.slow){p.slow=Math.max(p.slow||0,b.slow);const L=SHOT_LOOK[b.look];if(L?.name)a.event('bossMove',L.name,{owner:0,x:p.x,y:2.6,z:p.z});}if(a.damage(p,b.dmg,by(a),b.vx,b.vz,false,false,'warning')){const l=Math.hypot(b.vx,b.vz)||1;p.knockX+=b.vx/l*2.5;p.knockZ+=b.vz/l*2.5;a.effects.push({type:'impact',x:p.x,z:p.z,y:1,heavy:false,life:.2,max:.2});a.event('shotHit','',{owner:0});}}}a.shots=s.filter(b=>b.life>0);}

// 풍선 좀비 폭발. fused=true: 스스로 터짐(플레이어도 다침) / false: 먼저 베여서 터짐(주변 적만 다침)
export function bomberBlast(a,g,fused){if(g.exploded)return;g.exploded=true;const K=foeK(g),R=fused?K.radius:K.radius*.85;a.effects.push({type:'shockRing',x:g.x,z:g.z,y:.25,life:.4,max:.4,big:true});a.effects.push({type:'impact',x:g.x,z:g.z,y:.8,heavy:true,life:.3,max:.3});if(K.frost){a.burst(g.x,g.z,0x9fe8ff,26);a.burst(g.x,g.z,0xffffff,12);}else{a.burst(g.x,g.z,0xff5a2a,22);a.burst(g.x,g.z,0xffe08a,14);}a.shake=Math.max(a.shake,.25);a.event('bomberBlast','',{owner:0,x:g.x,z:g.z});const p=a.fighters[0];if(fused&&p.respawn<=0&&p.y<1){const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz);if(d<R&&a.damage(p,K.dmg,by(a),dx||.01,dz,true,false,'warning')){const l=d||1;p.knockX+=dx/l*8;p.knockZ+=dz/l*8;if(K.frost){p.frostT=K.frost;a.event('frosted','얼었어요! 잠깐 느려짐',{owner:0,x:p.x,y:2.4,z:p.z});}}}for(const o of a.horde.grunts)if(o!==g&&!o.dead&&o.landed){const dx=o.x-g.x,dz=o.z-g.z;if(Math.hypot(dx,dz)<R)hurtGrunt(a,o,K.blastHurt,dx||.01,dz,7,true);}if(!g.dead)killGrunt(a,g,0,0,true);}

// 종류별 행동. 이동 방향 [x,z]를 돌려줌 (null이면 기본 근접 좀비 행동)
export function kindStep(a,g,p,dt){const K=foeK(g);if(!KINDS[g.kind]||g.kind==='grunt')return null;if(g.kind==='medic'||g.kind==='mole')return newKindStep(a,g,p,dt,turnTo);const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1,alive=p.respawn<=0&&p.hp>0;
 if(g.kind==='shooter'){
  if(g.aim>0){g.aim-=dt;if(g.aim>K.aim*.35&&alive)g.aimAng=turnTo(g.aimAng,Math.atan2(dx,dz),dt*5);g.angle=g.aimAng;if(g.aim<=0){g.aim=0;for(const o of K.spread||[0]){fire(a,g.x,g.z,g.aimAng+o,K.shot);a.shots[a.shots.length-1].stone=true;}g.cool=K.cool+a.random()*.8;a.event('shooterFire','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.range+1.2&&(a.horde.aiming||0)<K.maxAim){a.horde.aiming=(a.horde.aiming||0)+1;g.aim=K.aim;g.aimAng=Math.atan2(dx,dz);a.event('shooterAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.85,-dz/d*.85];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.35*side,-dx/d*.35*side];}
 if(g.kind==='bomber'){if(g.fuse>0||!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*9);if(d<K.trigger){g.fuse=K.fuse;a.event('bomberFuse','',{x:g.x,z:g.z});return [0,0];}return [dx/d,dz/d];}
 if(g.kind==='carrier'){g.age=(g.age||0)+dt;if(g.age>=K.escape+(a.carrierBonus||0)){carrierEscape(a,g);return [0,0];}const L=a.layout||{},bx=8.4*(L.xScale||1),bz=6.4*(L.zScale||1);let vx=-dx/d,vz=-dz/d;if(g.x>bx-1.8)vx-=1.4;if(g.x<-bx+1.8)vx+=1.4;if(g.z>bz-1.8)vz-=1.4;if(g.z<-bz+1.8)vz+=1.4;const side=g.side||(g.side=a.random()<.5?-1:1);vx+=dz/d*.45*side;vz+=-dx/d*.45*side;const l=Math.hypot(vx,vz)||1;g.angle=turnTo(g.angle,Math.atan2(vx,vz),dt*8);return d>7?[vx/l*.4,vz/l*.4]:[vx/l,vz/l];}
 if(g.kind==='netter'){const n=g.net;if(g.fired>0)g.fired-=dt;
  if(n){n.t-=dt;if(n.t>K.aim*(1-K.track)&&alive){const k=Math.min(1,dt*7);n.x+=(p.x-n.x)*k;n.z+=(p.z-n.z)*k;}g.angle=turnTo(g.angle,Math.atan2(n.x-g.x,n.z-g.z),dt*8);if(n.t<=0){g.net=null;g.cool=K.cool+a.random()*1.2;fireNet(a,g,n.x,n.z);}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.range&&!(a.horde.netAiming>0)&&!(p.netted>0)&&!(p.netImmune>0)){a.horde.netAiming=1;g.net={x:p.x,z:p.z,t:K.aim};a.event('netAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.8,-dz/d*.8];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.4*side,-dx/d*.4*side];}
 if(g.kind==='charger'){
  if(g.dashT>0){g.dashT-=dt;g.knockX=Math.sin(g.dashAng)*K.dashSpeed;g.knockZ=Math.cos(g.dashAng)*K.dashSpeed;if(!g.hitDone&&alive&&d<1.3&&p.y<1){g.hitDone=true;if(a.damage(p,K.dmg,by(a),dx||.01,dz,true,false,'warning')){p.knockX+=Math.sin(g.dashAng)*7;p.knockZ+=Math.cos(g.dashAng)*7;}}if(g.dashT<=0){g.knockX*=.2;g.knockZ*=.2;g.cool=K.cool;if(K.twin&&!g.twinDone&&alive){g.twinDone=true;g.charge=.42;g.dashAng=Math.atan2(dx,dz);g.cool=0;}else g.twinDone=false;}return [0,0];}
  if(g.charge>0){g.charge-=dt;if(g.charge>K.windup*.45&&alive)g.dashAng=turnTo(g.dashAng,Math.atan2(dx,dz),dt*3.5);g.angle=g.dashAng;if(g.charge<=0){g.charge=0;g.dashT=K.dashTime;g.hitDone=false;a.event('chargerDash','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*5);if(g.cool<=0&&d<K.range){g.charge=K.windup;g.dashAng=Math.atan2(dx,dz);a.event('chargerPrep','',{x:g.x,z:g.z});return [0,0];}return d>1.6?[dx/d,dz/d]:[0,0];}
 return null;}

// 보따리 좀비가 도망침: 땅속으로 사라짐(기운 구슬 없음). 방은 계속 진행되도록 처치 수에 넣음
export function carrierEscape(a,g){g.dead=true;g.hp=0;a.horde.kills++;a.effects.push({type:'smoke',x:g.x,z:g.z,y:.5,life:.8,max:.8,puffs:[0,1,2,3].map(i=>({a:i*1.57,d:.4,s:.9}))});a.burst(g.x,g.z,0x9fe8ff,12);a.event('carrierEscape','보따리 좀비가 도망쳤어요…',{owner:0,x:g.x,y:2,z:g.z});}
// 돌진 중 벽에 박음 → 멍해짐 (공격 기회)
export function chargerWall(a,g){if(!(g.dashT>0))return false;g.dashT=0;g.knockX=g.knockZ=0;g.stagger=KINDS.charger.stun;g.cool=KINDS.charger.cool;a.effects.push({type:'impact',x:g.x,z:g.z,y:1,heavy:true,life:.3,max:.3});a.shake=Math.max(a.shake,.15);a.event('chargerStun','',{owner:0,x:g.x,y:2.4,z:g.z});return true;}
