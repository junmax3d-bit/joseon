// 주인공 발사체 (도전 모드): 칼날파·유도 미사일·산탄 + 각성 중 빛줄기.
// 발사체는 arena.pshots 배열에 들어가고, 매 프레임 updatePlayerShots가 움직이고 맞힘. 그림은 fx.js가 그림.
// 좀비는 hurtGrunt로, 정예·보스는 arena.damage로 맞힘. 숫자는 run-cards.js(카드 표)에서 정함.
import {hurtGrunt,autoTarget,AUTO_SLASH_R,MELEE} from './horde.js';
import {famHit} from './fam-procs.js';
import {blockShotMul} from './boss-gimmicks.js';
import {NEW_CARD,boomMul,boomR,famCount} from './run-cards.js';   // 2026-12-05 새 활·부적 카드 (함수 안에서만 씀 — 서로 불러오는 고리)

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
export function hit(a,t,dmg,ux,uz,knock,src='shot',heavy=false){
  if(t.grunt){const hs=a.hitstop||0;hurtGrunt(a,t,dmg,ux||.01,uz,knock,heavy);if(a.hitstop<.15)a.hitstop=hs;}   // 2026-12-05 사용자 「한 마리 맞으면 옆 좀비도 같이 멈칫」: 화살·표창이 맞을 땐 화면 전체 멈춤 없음 (방 정리·처형 같은 큰 멈춤만 남김)
  else{a.damage(t,dmg,0,ux,uz,false,false,'normal',src);famHit(a,a.dmgFam,dmg);} // 정예·보스 피해도 스킬 기록에
}
function explode(a,x,z,r,dmg,skip=null){
  a.effects.push({type:'shockRing',x,z,y:.25,life:.3,max:.3,big:true},{type:'fxBlast',x,z,y:.5,lv:1,life:.45,max:.45});
  for(const t of targets(a))if(t!==skip&&Math.hypot(t.x-x,t.z-z)<r+(t.grunt?0:.6))hit(a,t,dmg,t.x-x,t.z-z,5,'blast');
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
    s.x+=s.vx*dt;s.z+=s.vz*dt;s.ang=Math.atan2(s.vx,s.vz);if(s.pts){s.pts.push(s.x,s.z);if(s.pts.length>BOW_CRIT.trail*2)s.pts.splice(0,2);}   // 급소 화살: 휜 꼬리용 자취
    if(s.age>=s.life||Math.abs(s.x)>bx||Math.abs(s.z)>bz){s.done=true;if(s.blast)explode(a,s.x,s.z,s.blast,s.dmg);continue;}
    const pb=a.blocks.find(b=>b.alive&&b.prop&&!s.hit.has(b)&&Math.hypot(b.x-s.x,b.z-s.z)<s.r+.5);
    if(pb){s.hit.add(pb);if(s.blast){explode(a,s.x,s.z,s.blast,s.dmg);s.done=true;continue;}a.hitBlock(pb,s.dmg*blockShotMul(a,pb),0);if(!s.pierce){s.done=true;continue;}}
    for(const t of targets(a)){
      if(s.hit.has(t))continue;const rr=s.r+(t.grunt?.45:.9);if(Math.hypot(t.x-s.x,t.z-s.z)>rr)continue;
      s.hit.add(t);const len=s.speed||1;
      if(s.blast){explode(a,s.x,s.z,s.blast,s.dmg);s.done=true;break;}
      let dm=s.dmg,pow=!!s.power;if(s.bow&&s.crit>0&&a.random()<s.crit){dm*=BOW_CARD.critK;pow=true;a.event('bowCrit','급소!',{owner:0,x:t.x,y:2.6,z:t.z});}   // 카드 「급소 노리기」
      if(s.bow&&!t.grunt&&a.fighters[0]?.fireArrow)dm+=s.dmg*BOW_FUSE.fire.k;   /* 2026-12-24 「불화살」을 고르면 보스가 덜 아프던 것: 불꽃이 먼저 맞아 보스가 0.23초 무적 → 본 피해가 막혔음. 보스에겐 불꽃 몫을 한 번에 더해 줌 */
      if(pow&&t.grunt)t.powerFly=true;
      const light=s.bow&&!pow&&t.grunt;   // 2026-12-05 사용자 「달려오는 좀비가 맞으면 안 몰려옴」: 보통 화살은 좀비를 거의 안 밀고 아주 잠깐만 멈칫 (0.4초마다 쏘니 예전엔 계속 밀려나 못 다가옴)
      hit(a,t,dm,s.vx/len,s.vz/len,light?BOW.gruntKnock:(s.knock||4)*(pow?BOW_POWER.knockK:1),'shot',pow);
      if(s.bow)bowFuseHit(a,s,t);   // 불꽃·번개는 화살 본 피해 다음에
      if(light&&!t.dead){t.stagger=Math.min(t.stagger||0,BOW.gruntStagger);}
      if(pow)bowPowerFx(a,t,s.vx/len,s.vz/len);
      if(s.bow){const P=a.fighters[0];
        if(P?.boomArrow&&a.random()<NEW_CARD.boomArrow*P.boomArrow){const pf=a.dmgFam;a.dmgFam='boom';explode(a,t.x,t.z,NEW_CARD.boomArrowR*boomR(a),s.dmg*NEW_CARD.boomArrowK*boomMul(a));a.dmgFam=pf;famHit(a,'boom');a.burst?.(t.x,t.z,0xff5a48,12);}   // 부적 화살
        if(s.bounce>0){const o=targets(a).filter(o=>o!==t&&!o.dead&&!o.under&&!s.hit.has(o)&&Math.hypot(o.x-t.x,o.z-t.z)<NEW_CARD.bounceR).sort((u,v)=>Math.hypot(u.x-t.x,u.z-t.z)-Math.hypot(v.x-t.x,v.z-t.z))[0];   // 튕기는 화살
          if(o){const an=Math.atan2(o.x-t.x,o.z-t.z);spawnShot(a,{kind:'arrow',bow:true,x:t.x,z:t.z,x0:t.x,z0:t.z,ang:an,speed:s.speed,life:(NEW_CARD.bounceR+1)/s.speed,r:s.r,dmg:s.dmg*NEW_CARD.bounceK,knock:s.knock,fam:'shot',crit:0,power:false,look:s.look,bounce:s.bounce-1,hit:new Set([...s.hit])});s.bounce=0;}}}
      if(s.bow){a.hitstop=Math.max(a.hitstop||0,BOW.stop);a.shake=Math.max(a.shake||0,BOW.shake);a.effects.push({type:'shockRing',x:t.x,z:t.z,y:.3,life:.22,max:.22});a.event('bowHit','',{owner:0});(a.stuckArrows||(a.stuckArrows=[])).push({t,ang:s.ang,life:BOW.stuck,max:BOW.stuck,x:t.x,z:t.z});if(a.stuckArrows.length>24)a.stuckArrows.shift();if(t.grunt&&!t.dead&&!light){t.flinchT=BOW.flinchT;}}   // 화살 탁! — 꽂힌 화살이 잠깐 남고, 몇몇 좀비는 움찔 물러남
      if(s.kind==='shuriken'&&!s.storm){a.effects.push({type:'shockRing',x:t.x,z:t.z,y:.6,life:.16,max:.16});a.burst?.(t.x,t.z,0xcfeeff,7);a.shake=Math.max(a.shake||0,.05);a.hitstop=Math.max(a.hitstop||0,.025);a.event('bowHit','',{owner:0});if(t.grunt&&!t.dead)t.flinchT=Math.max(t.flinchT||0,.15);}   /* 2026-12-06 사용자 「표창 크기는 그대로, 맞을 때 탁! 타격감」: 쇳빛 불똥·작은 고리·살짝 멈칫·흔들림·맞는 소리 */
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

// ── 활 (2026-12-04 사용자 요청: 멀면 활, 가까우면 칼 — 따로 고르는 모드 없음) ──
// 궁수의 전설처럼: 멈춰 서면 활을 당겼다가(draw) 쏨 → 잠깐 쉼(cool) → 다시 당김. 움직이면 당기던 활이 풀림.
// 좀비가 칼 닿는 거리 가까이 오거나 베는 중이면 활을 등에 메고 칼을 뽑음(swordOn) → swordHold초 동안 아무도 가까이 안 오면 칼을 꽂고 다시 활.
// 그림·자세: sprite-actors.js(활·칼집), skel-anims.js(당기는 자세)
// 2026-12-04 사용자: 너무 빠름 → 한 발에 약 1.1초(전엔 .54초), 화살도 반 속도 이하로 날아 궤적이 보이게. 대신 한 발이 묵직하게(피해↑·멈칫·흔들림)
// 2차(같은 날): 아직 총 같다 → 한 발 약 1.6초: 당기기 .85초(끝까지 당긴 채 잠깐 버팀) + 쉬기 .75초. 화살은 초당 8.5칸(궤적이 보이게). 한 발 피해 26
// 2026-12-04 근접 공격을 끈 뒤(활만) 시뮬레이션으로 맞춤: 한 발 1.6초 → 0.85초 (draw .85→.45, cool .75→.4), 피해 26→30
export const BOW={range:10.5,draw:.45,first:.3,cool:.4,dmg:30,bonusK:.8,speed:23.4,r:.45,knock:7,stop:0,shake:.09,near:.25,swordHold:.5,stuck:.7,flinch:.35,flinchT:.22,gruntKnock:.35,gruntStagger:.05,still:.18,pierce:0,nestBias:4};
/* 명중률 (2026-12-04 사용자 요청 → 같은 날 고침: 빗나가는 게 아니라 「얼마나 제대로 맞나」)
   화살은 늘 맞음. 명중률 = 「정타」(제대로 꽂힘) 확률. 정타면 피해 ×1.0~1.3, 아니면 스침 ×0.55~0.8 → 맞을 때마다 피해 숫자가 달라짐
   명중률 = 기본 base + 올림(카드 「명궁의 눈」·장비 활) − 먼 거리 감점(far부터 한 칸마다 farK). min~max 사이. 성장표는 활_명중률_설계.md */
export const BOW_CARD={heavyDmg:5,heavyKnock:1.5,crit:.1,critK:2,twinAng:.2,twinK:.7,drawK:.88};   // 활 카드 숫자 (run-cards.js 카드 설명과 맞춤)
export const BOW_FUSE={fire:{r:1.4,k:.3},thunder:{n:2,r:4.5,k:.28},rain:{every:5,n:8,r:2.2,hitR:1.1,k:.55,fall:.5,gap:.07}};   /* 2026-12-05 밸런스: 합체 화살이 공격 ×10~15 → 낮춤 (전 fire .55 r1.7 · thunder .42 · rain 3발마다 10개 .8) */   // 활 합체 카드 숫자
// 센 한 방 (2026-12-04 사용자 「피해가 많이 들어간 한 방엔 좀비가 뒤로 확 자빠지고 이펙트가 확 터지게」):
//   정타 굴림이 roll 이상이거나 급소면 → 크게 밀려나며 휘청(살아 있으면) · 죽으면 시체가 멀리 날아가 자빠짐 · 금빛 터짐 + 큰 고리 + 화면 흔들림 + 멈칫
export const BOW_CRIT={arc:.95,turn:7.5,speedK:.8,trail:10};   // 급소 화살: 벌어지는 각도(라디안) · 꺾는 빠르기(라디안/초) · 속도 배율 · 꼬리 점 수
export const BOW_POWER={roll:1.18,knockK:.45,staggerMax:.35,/* 2026-12-05 사용자 「한 마리 맞으면 옆 좀비까지 멈칫, 안 다가옴」: 센 화살도 화면 전체를 멈추지 않고(stop 0) 맞은 놈만 살짝 밀림 (전 knockK 1 · stop .075 · 경직 .6) *//* 2026-12-05 2.4→1: 좀비가 계속 몰려오게 (센 화살도 너무 멀리 날리지 않음) */stop:0,shake:.22};
function bowPowerFx(a,t,ux,uz){a.hitstop=Math.max(a.hitstop||0,BOW_POWER.stop);a.shake=Math.max(a.shake||0,BOW_POWER.shake);
 a.effects.push({type:'shockRing',x:t.x,z:t.z,y:.3,life:.4,max:.4,big:true},{type:'impact',x:t.x,z:t.z,y:1.2,heavy:true,life:.3,max:.3},{type:'boltBurst',x:t.x,z:t.z,y:1.2,r:Math.atan2(ux,uz),life:.35,max:.35});
 a.burst?.(t.x,t.z,0xffd24a,22);a.burst?.(t.x,t.z,0xff6a3a,12);a.burst?.(t.x+ux*.8,t.z+uz*.8,0xfff4c0,8);
 if(t.grunt&&!t.dead)t.stagger=Math.max(t.stagger||0,BOW_POWER.staggerMax);a.event('bowPower','',{owner:0,x:t.x,y:2.4,z:t.z});}
export const BOW_ACC={base:.7,far:4,farK:.025,min:.35,max:.97,solid:[1,.3],graze:[.55,.25]};
export function bowHitChance(p,d){const A=BOW_ACC;return Math.max(A.min,Math.min(A.max,A.base+(p.bowAcc||0)+(p.gearBowAcc||0)-Math.max(0,d-A.far)*A.farK));}
// 활 합체: 맞은 순간 터지는 효과 (불화살·번개 화살)
function bowFuseHit(a,s,t){const p=a.fighters[0];if(!p)return;
  if(p.fireArrow){const F=BOW_FUSE.fire;a.burst?.(t.x,t.z,0xff7a2a,16);a.burst?.(t.x,t.z,0xffd36a,10);explode(a,t.x,t.z,F.r,s.dmg*F.k,t.grunt?null:t);a.event('fireArrow','',{owner:0});}
  if(p.thunderArrow){const T=BOW_FUSE.thunder;const L=targets(a).filter(o=>o!==t&&!o.dead&&!o.under&&Math.hypot(o.x-t.x,o.z-t.z)<T.r).sort((u,v)=>Math.hypot(u.x-t.x,u.z-t.z)-Math.hypot(v.x-t.x,v.z-t.z)).slice(0,T.n);let from=t;
    for(const o of L){a.effects.push({type:'repairLink',x:o.x,z:o.z,y:1,tx:from.x,tz:from.z,life:.35,max:.35,zap:true},{type:'boltBurst',x:o.x,z:o.z,y:1.1,r:a.random()*6.3,life:.35,max:.35});a.burst?.(o.x,o.z,0x8fe8ff,8);hit(a,o,s.dmg*T.k,o.x-from.x,o.z-from.z,3);from=o;}
    if(L.length)a.event('thunderArrow','',{owner:0});}}
// 화살비: 목표 둘레에 화살이 하나씩 떨어짐 (fx.js drawArrows가 그림)
function startRain(a,x,z,dmg){const R=BOW_FUSE.rain,Q=a.arrowRain||(a.arrowRain=[]);for(let i=0;i<R.n;i++){const an=a.random()*6.3,d=Math.sqrt(a.random())*R.r;Q.push({x:x+Math.sin(an)*d,z:z+Math.cos(an)*d,t:R.fall+i*R.gap,max:R.fall,dmg:dmg*R.k});}a.event('arrowRain','화살비!',{owner:0,x,y:3,z});}
function tickRain(a,dt){const Q=a.arrowRain;if(!Q?.length)return;const R=BOW_FUSE.rain;for(const q of Q){q.t-=dt;if(q.t<=0&&!q.done){q.done=true;a.effects.push({type:'impact',x:q.x,z:q.z,y:.3,life:.15,max:.15});a.burst?.(q.x,q.z,0xc9a46a,5);for(const o of targets(a))if(!o.dead&&!o.under&&Math.hypot(o.x-q.x,o.z-q.z)<R.hitR)hit(a,o,q.dmg,o.x-q.x||.01,o.z-q.z,3);(a.stuckArrows||(a.stuckArrows=[])).push({t:null,ang:0,life:.5,max:.5,x:q.x,z:q.z,ground:true});}}a.arrowRain=Q.filter(q=>!q.done);if(a.stuckArrows?.length>30)a.stuckArrows.splice(0,a.stuckArrows.length-30);}
/* 2026-12-05 사용자 「검 카드를 고르면 낮은 피해로 근접 공격」: 옆 베기
   검술 카드(fam blade)를 한 장이라도 고르면 p.swipe>0 (run-cards.js applyCard). 활을 멈추지 않고(시위·자세 그대로)
   코앞(r) 좀비만 cool초마다 한 번 쳐냄 · 피해는 화살의 k배로 약하게 · 대신 뒤로 밀어 활 쏠 거리를 만듦
   검술 카드: 날 선 검(damageBonus)·묵직한 칼등(punchBonus) 피해 +, 회전 베기(finishPow) 3번째마다 넓고 세게, 검술 장수가 늘면 조금 빨라짐 */
export const SWIPE={r:1.9,cool:1.05,coolPer:.06,coolMin:.75,k:.35,knock:8,max:3,finR:1.3,finK:.3};
function swipeTick(a,p,dt){
  if(!(p.swipe>0))return;p.swipeCool=Math.max(0,(p.swipeCool||0)-dt);
  if(p.swipeCool>0||p.respawn>0||p.hitstun>0||p.dropIn>0||p.held||p.grabTimer>0||a.finished)return;
  const n=(p.swipeN||0)+1,fin=p.finishPow>0&&n%3===0,R=SWIPE.r*(fin?SWIPE.finR:1);
  const near=[];for(const e of targets(a)){if(e.under||e.dead)continue;const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<R+(e.r||.4))near.push([d,e]);}
  if(!near.length)return;near.sort((x,y)=>x[0]-y[0]);
  p.swipeN=n;p.swipeCool=Math.max(SWIPE.coolMin,SWIPE.cool-SWIPE.coolPer*(p.swipe-1));
  const dmg=(BOW.dmg*SWIPE.k+(p.damageBonus||0)+(p.punchBonus||0))*(fin?1+SWIPE.finK*p.finishPow:1),t0=near[0][1],ang=Math.atan2(t0.x-p.x,t0.z-p.z);
  for(const [d,e] of near.slice(0,fin?SWIPE.max+2:SWIPE.max)){const l=d||1;hit(a,e,dmg,(e.x-p.x)/l,(e.z-p.z)/l,SWIPE.knock*(fin?1.3:1),'swipe');}
  a.effects.push({type:'slash',x:p.x,z:p.z,y:(p.y||0)+1,angle:ang,combo:fin?3:1+(n&1),hc:true,range:R,life:.24,max:.24});
  a.event(fin?'slash3':n&1?'slash1':'slash2','',{owner:0});
}
const COIL_NEAR=2.6;
export function bowTick(a,dt){
  tickRain(a,dt);
  const p=a.fighters[0];if(!p||!a.simple||!a.horde)return;
  if(a.stuckArrows?.length){for(const q of a.stuckArrows){q.life-=dt;if(q.t&&!q.t.dead){q.x=q.t.x;q.z=q.t.z;}}a.stuckArrows=a.stuckArrows.filter(q=>q.life>0);}
  p.bowOn=true;p.bowCool=Math.max(0,(p.bowCool||0)-dt);p.bowRel=Math.max(0,(p.bowRel||0)-dt);
  const near=autoTarget(a,AUTO_SLASH_R+BOW.near);
  if(!MELEE.off&&(near||p.attack>0||p.lungeTimer>0||p.dashState||p.robot>0))p.swordT=BOW.swordHold;else p.swordT=Math.max(0,(p.swordT||0)-dt);
  const sword=p.swordT>0;
  swipeTick(a,p,dt);   // 검술 카드가 있으면: 활은 그대로 쏘면서 코앞 좀비만 칼로 짧게 쳐냄
  if(sword!==!!p.swordOn){p.swordOn=sword;p.stanceT=0;p.bowT=0;a.event(sword?'swordDraw':'swordSheathe','',{owner:0});}
  p.stanceT=(p.stanceT||0)+dt;
  const inp=a.lastInput||{x:0,z:0},moving=Math.hypot(inp.x||0,inp.z||0)>BOW.still;
  const busy=sword||moving||p.respawn>0||p.hitstun>0||p.dropIn>0||p.held||p.grabTimer>0||p.charging||(p.recover||0)>0||a.finished;
  let t=null;if(!busy){let bd=BOW.range;for(const e of targets(a)){if(e.under||e.dead)continue;let d=Math.hypot(e.x-p.x,e.z-p.z);if(e.nest&&d<BOW.range-.5)d-=BOW.nestBias;/* 2026-12-05 좀비 둥지: 사거리 안이면 조금 더 먼저 노림 (좀비가 계속 나와도 둥지를 부술 수 있게) */if(d<bd){bd=d;t=e;}}
    /* 2026-12-24 거미 요괴 석등: 「석등부터 베세요」라면서 활이 안 노리던 것 → 사거리 안 석등을 먼저 쏨 (바로 앞에 붙은 좀비가 있으면 좀비부터) */
    if(!(t?.grunt&&bd<COIL_NEAR)){let cd=BOW.range;for(const b of a.blocks){if(!b.alive||b.prop!=='coil')continue;const d=Math.hypot(b.x-p.x,b.z-p.z);if(d<cd){cd=d;t=b;}}}}
  if(!t){p.bowT=0;p.bowAim=null;if(moving)p.bowFired=false;return;}   /* 2026-12-04 사용자 「움직이고 멈춘 뒤 쏘기까지 너무 김」: 멈추면 첫 발은 짧은 first(.3초)로 (전엔 계속 draw .85초) */
  p.bowAim=t;p.angle=Math.atan2(t.x-p.x,t.z-p.z);
  if(p.bowCool>0)return;
  const need=p.bowNeed=(p.bowFired?BOW.draw:BOW.first)*(p.bowDrawK||1)*(p.rushT>0&&p.bowRush?1-NEW_CARD.rush*p.bowRush:1);   // 연사   // 카드 「빠른 시위」
  if(!(p.bowT>0))a.event('bowDraw','',{owner:0});   // 시위 당기는 소리 (끼이익)
  p.bowT=(p.bowT||0)+dt;
  if(p.bowT<need)return;
  // 쏨: 목표가 움직이는 쪽을 조금 앞질러 겨눔
  const d=Math.hypot(t.x-p.x,t.z-p.z),lead=d/BOW.speed,tx=t.x+(t.vx||0)*lead*.5,tz=t.z+(t.vz||0)*lead*.5;
  let ang=Math.atan2(tx-p.x,tz-p.z);
  const A=BOW_ACC,solid=a.random()<bowHitChance(p,d),[k0,k1]=solid?A.solid:A.graze,rollK=k0+a.random()*k1;   // 정타 → 세게, 스침 → 약하게
  /* 활 카드 (run-cards.js): 무거운 화살 bowHeavy(피해·밀치기) · 관통 화살 bowPierce · 급소 노리기 bowCrit · 쌍시위 bowTwin(옆으로 한 발 더, 피해 BOW_CARD.twinK) */
  const shotSet=famCount(p,'shot'),dmg=(BOW.dmg+(p.damageBonus||0)*BOW.bonusK+(p.bowHeavy||0)*BOW_CARD.heavyDmg)*(shotSet>=3?1.1:1),knock=BOW.knock+(p.bowHeavy||0)*BOW_CARD.heavyKnock,pn=BOW.pierce+(p.bowPierce||0)+(shotSet>=5?1:0);   /* 활·표창 세트 3: 화살 +20% · 5: 1마리 더 뚫음 */
  const big=p.bowBig>0&&(p.bowBigN=(p.bowBigN||0)+1)%NEW_CARD.bigEvery[p.bowBig-1]===0,bounce=p.bowBounce||0;   /* 큰 화살 · 튕기는 화살 */
  const power=solid&&rollK>=BOW_POWER.roll;const shoot=(an,k)=>{const x0=p.x+Math.sin(an)*.5,z0=p.z+Math.cos(an)*.5;spawnShot(a,{kind:'arrow',bow:true,x:x0,z:z0,x0,z0,ang:an,speed:BOW.speed,life:(BOW.range+1)/BOW.speed,r:BOW.r,dmg:dmg*k,knock,fam:'shot',crit:0,power,look:p.fireArrow?'fire':p.thunderArrow?'zap':undefined,bounce,...(pn?{pierceN:pn}:{})});};
  if(p.arrowRain&&(p.bowShotN=(p.bowShotN||0)+1)%BOW_FUSE.rain.every===0)startRain(a,t.x,t.z,dmg);
  /* 급소 화살 (2026-12-04 사용자 「급소는 화살이 휘어서 촥 나가 딱 꽂히게」): 쏠 때 급소를 굴림 → 옆으로 크게 벌어져 나갔다가 휘어 목표에 꽂힘(유도) · 붉은 금빛 꼬리 · 맞으면 무조건 급소+센 한 방 */
  const critOn=p.bowCrit>0&&a.random()<p.bowCrit*BOW_CARD.crit;
  if(critOn){const sd=(p.bowCritSide=-(p.bowCritSide||1)),an=ang+sd*BOW_CRIT.arc,x0=p.x+Math.sin(an)*.5,z0=p.z+Math.cos(an)*.5;
    spawnShot(a,{kind:'arrow',bow:true,critShot:true,x:x0,z:z0,x0,z0,ang:an,speed:BOW.speed*BOW_CRIT.speedK,life:(BOW.range+4)/(BOW.speed*BOW_CRIT.speedK),r:BOW.r,dmg:dmg*Math.max(1,rollK),knock,fam:'shot',crit:1,power:true,home:BOW_CRIT.turn,target:t,pts:[],look:p.fireArrow?'fire':p.thunderArrow?'zap':'crit',...(pn?{pierceN:pn}:{})});
    a.event('bowCritShot','',{owner:0});}
  else if(big){const x0=p.x+Math.sin(ang)*.5,z0=p.z+Math.cos(ang)*.5;spawnShot(a,{kind:'arrow',bow:true,bigShot:true,x:x0,z:z0,x0,z0,ang,speed:BOW.speed,life:(BOW.range+1)/BOW.speed,r:BOW.r*NEW_CARD.bigR,dmg:dmg*Math.max(1,rollK)*NEW_CARD.bigK,knock:knock*1.5,fam:'shot',crit:0,power:true,pierceN:NEW_CARD.bigPierce,look:'crit',bounce});a.event('bowCritShot','',{owner:0});}
  else shoot(ang,rollK);
  /* 여러 발 쏘기 (bowTwin 1 = 2발, 2 = 3발): 2발이면 옆으로 번갈아 한 발, 3발이면 양옆 한 발씩 */
  if(p.bowTwin>=2){shoot(ang+BOW_CARD.twinAng,BOW_CARD.twinK*rollK);shoot(ang-BOW_CARD.twinAng,BOW_CARD.twinK*rollK);}
  else if(p.bowTwin){const sd=(p.bowTwinSide=-(p.bowTwinSide||1));shoot(ang+sd*BOW_CARD.twinAng,BOW_CARD.twinK*rollK);}
  p.bowT=0;p.bowCool=BOW.cool;p.bowRel=.16;p.bowFired=true;
  a.event('bowShot','',{owner:0});
}
