// 주인공 발사체 (도전 모드): 칼날파·유도 미사일·산탄 + 각성 중 빛줄기.
// 발사체는 arena.pshots 배열에 들어가고, 매 프레임 updatePlayerShots가 움직이고 맞힘. 그림은 fx.js가 그림.
// 좀비는 hurtGrunt로, 정예·보스는 arena.damage로 맞힘. 숫자는 run-cards.js(카드 표)에서 정함.
import {hurtGrunt} from './horde.js';
import {famHit} from './fam-procs.js';
import {blockShotMul} from './boss-gimmicks.js';

// 발사체 하나 쏘기. o = {kind, x, z, ang, speed, life, r(맞는 반지름), dmg, pierce(true면 뚫고 감), home(유도), blast(맞으면 폭발 반지름)}
export function spawnShot(a,o){
  (a.pshots||(a.pshots=[])).push({vx:Math.sin(o.ang)*o.speed,vz:Math.cos(o.ang)*o.speed,age:0,hit:new Set(),...o});
}

// 맞힐 수 있는 적 목록: 착지한 좀비 + 싸우는 중인 정예·보스
export function targets(a){
  const list=[];for(const g of a.horde?.grunts||[])if(!g.dead&&g.landed)list.push(g);
  const e=a.fighters[1];if(a.run?.eliteArmed&&e&&e.respawn<=0)list.push(e);
  return list;
}
// src: 보스 기믹이 쓰는 피해 종류 ('shot' 발사체 · 'blast' 폭발)
export function hit(a,t,dmg,ux,uz,knock,src='shot'){
  if(t.grunt)hurtGrunt(a,t,dmg,ux||.01,uz,knock,false);
  else{a.damage(t,dmg,0,ux,uz,false,false,'normal',src);famHit(a,a.dmgFam,dmg);} // 정예·보스 피해도 스킬 기록에
}
function explode(a,x,z,r,dmg){
  a.effects.push({type:'shockRing',x,z,y:.25,life:.3,max:.3,big:true},{type:'fxBlast',x,z,y:.5,lv:1,life:.45,max:.45});
  for(const t of targets(a))if(Math.hypot(t.x-x,t.z-z)<r+(t.grunt?0:.6))hit(a,t,dmg,t.x-x,t.z-z,5,'blast');
  for(const b of a.blocks)if(b.alive&&b.prop&&Math.hypot(b.x-x,b.z-z)<r+.5)a.hitBlock(b,dmg*blockShotMul(a,b),0);
}
// 가장 가까운 적 (유도 미사일 목표)
export function nearestTarget(a,x,z,max=99){let best=null,bd=max;for(const t of targets(a)){const d=Math.hypot(t.x-x,t.z-z);if(d<bd){bd=d;best=t;}}return best;}

// 유도 미사일 비행 (이런 게임에서 흔한 모양): 어깨에서 톡 튀어 오름 → 불이 붙으며 빨라짐 → 목표로 휘어 들어가며 내려꽂힘.
// 꺾는 힘이 시간이 갈수록 세져서 목표 주위를 빙빙 돌지 않음. 높이(s.y)는 그림용, 맞히는 판정은 바닥 기준 그대로.
export const MISSILE_FLIGHT={launch:.16,pop:.3,boost:3.2,top:1.6,turnGrow:3,turnMax:16};
function steerMissile(a,s,dt){const M=MISSILE_FLIGHT,base=s.top??(s.top=s.speed),y0=s.y??(s.y=1.35);
  let cur=Math.atan2(s.vx,s.vz),sp;
  if(s.age<M.launch){s.lit=false;sp=base*M.pop;s.vy=4.5*(1-s.age/M.launch);}
  else{if(!s.lit){s.lit=true;if(s.lead)a.event?.('missileIgnite','',{owner:0});}
    const k=s.age-M.launch;sp=Math.min(base*M.top,base*(M.pop+k*M.boost));
    if(!s.target||s.target.dead||s.target.respawn>0)s.target=nearestTarget(a,s.x,s.z,9);
    let want=1.7;
    if(s.target){const dx=s.target.x-s.x,dz=s.target.z-s.z,d=Math.hypot(dx,dz),turn=Math.min(M.turnMax,(s.home||5)*(1+k*M.turnGrow));
      let diff=((Math.atan2(dx,dz)-cur+Math.PI*3)%(Math.PI*2))-Math.PI;cur+=Math.max(-turn*dt,Math.min(turn*dt,diff));want=.9+Math.min(1.1,d*.22);}
    s.vy=(want-y0)*Math.min(8,1/Math.max(dt,.001))*.6;}
  s.y=y0+s.vy*dt;s.speed=sp;s.vx=Math.sin(cur)*sp;s.vz=Math.cos(cur)*sp;}

export function updatePlayerShots(a,dt){
  const S=a.pshots;if(!S||!S.length)return;
  const L=a.layout||{},bx=9.2*(L.xScale||1),bz=7.2*(L.zScale||1);
  const prevFam=a.dmgFam;
  for(const s of S){
    s.age+=dt;a.dmgFam=s.fam===undefined?'shot':s.fam; // 발사체 피해 = 던지기 계열 (카드가 정해 주면 그 계열)
    if(s.kind==='missile')steerMissile(a,s,dt);
    else if(s.curl){ // 회오리: 날아가며 한쪽으로 휘어 소용돌이 모양
      const c=Math.cos(s.curl*dt),n=Math.sin(s.curl*dt),vx=s.vx*c+s.vz*n,vz=-s.vx*n+s.vz*c;s.vx=vx;s.vz=vz;
    }
    else if(s.home){ // 유도: 목표 쪽으로 조금씩 꺾음
      if(!s.target||s.target.dead||s.target.respawn>0)s.target=nearestTarget(a,s.x,s.z,9);
      if(s.target){const want=Math.atan2(s.target.x-s.x,s.target.z-s.z);let cur=Math.atan2(s.vx,s.vz),d=((want-cur+Math.PI*3)%(Math.PI*2))-Math.PI;cur+=Math.max(-s.home*dt,Math.min(s.home*dt,d));s.vx=Math.sin(cur)*s.speed;s.vz=Math.cos(cur)*s.speed;}
    }
    s.x+=s.vx*dt;s.z+=s.vz*dt;s.ang=Math.atan2(s.vx,s.vz);
    if(s.age>=s.life||Math.abs(s.x)>bx||Math.abs(s.z)>bz){s.done=true;if(s.blast)explode(a,s.x,s.z,s.blast,s.dmg);continue;}
    const pb=a.blocks.find(b=>b.alive&&b.prop&&!s.hit.has(b)&&Math.hypot(b.x-s.x,b.z-s.z)<s.r+.5);
    if(pb){s.hit.add(pb);if(s.blast){explode(a,s.x,s.z,s.blast,s.dmg);s.done=true;continue;}a.hitBlock(pb,s.dmg*blockShotMul(a,pb),0);if(!s.pierce){s.done=true;continue;}}
    for(const t of targets(a)){
      if(s.hit.has(t))continue;const rr=s.r+(t.grunt?.45:.9);if(Math.hypot(t.x-s.x,t.z-s.z)>rr)continue;
      s.hit.add(t);const len=s.speed||1;
      if(s.blast){explode(a,s.x,s.z,s.blast,s.dmg);s.done=true;break;}
      hit(a,t,s.dmg,s.vx/len,s.vz/len,s.knock||4);
      a.effects.push({type:'impact',x:t.x,z:t.z,y:1.1,life:.18,max:.18});
      if(s.pierceN>0){s.pierceN--;continue;}
      if(!s.pierce){s.done=true;break;}
    }
  }
  a.dmgFam=prevFam;
  a.pshots=S.filter(s=>!s.done);
}

// 각성 중 대시 베기 = 앞으로 굵은 빛줄기. 길이 len, 폭 w 안의 적이 모두 맞음
export function fireLaser(a,f,dmg,len=9,w=1.1){
  const ang=f.attackAngle??f.angle??0,ux=Math.sin(ang),uz=Math.cos(ang);
  for(const t of targets(a)){const dx=t.x-f.x,dz=t.z-f.z,along=dx*ux+dz*uz,side=Math.abs(dx*uz-dz*ux);if(along>-.5&&along<len&&side<w+(t.grunt?.3:.8))hit(a,t,dmg,ux,uz,7);}
  a.effects.push({type:'fxLaser',x:f.x,z:f.z,y:1.1,ang,len,w,life:.4,max:.4});
  a.shake=Math.max(a.shake||0,.22);a.event('laser','',{owner:0});
}
