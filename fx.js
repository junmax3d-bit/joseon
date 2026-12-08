import {KINDS} from './enemies.js';
// 손맛 이펙트 모음 (공장·철·전기·불꽃 느낌). 화면에만 보이고 게임 결과에는 영향 없음
// 1) 강화 카드마다 보이는 효과   fxDrain·fxCrit·fxPlate (run-cards.js가 arena.effects에 넣음). 폭발(fxBlast·fxOverBlast)은 vfx.js가 그림
//    합체 카드 효과              fxSaw(칼바람 고리)·fxMissile(날아가는 미사일)·fxRegen(초록 회복 고리)·fxFeed(청록 빛줄기)
// 2) 주인공 주위를 도는 재료      카드를 쌓을수록 늘어남 (일반 = 톱니, 희귀 = 파란 구슬, 전설 = 보라 구슬)
// 3) 대시 베기 꼬리 빛 + 불똥
// render.js가 buildFxMeshes → (효과마다) drawFx → (한 프레임에 한 번) drawFxWorld 순서로 부른다.
import {CARDS} from './run-cards.js';
import {evoSkip} from './evolve.js';
import {buildMissileMeshes,feedTrail,drawMissile,drawTrails,setTrailClock} from './missile-fx.js';

const LIMIT={trail:60};
const state={last:null,trail:[],seen:new WeakSet(),spin:0};

export function buildFxMeshes(r,Shape){
  const m=(n,s)=>r.mesh(n,s);
  m('fx-ember-light',new Shape().box(0,0,0,.08,.08,.08,0xffa53a));
  m('fx-spark-cyan-light',new Shape().box(0,0,0,.06,.06,.22,0x9ffcff));
  m('fx-spark-white-light',new Shape().box(0,0,0,.05,.05,.3,0xffffff));
  m('fx-drain-light',new Shape().bevel(0,0,0,.14,.14,.14,0xff3a5a,.04));
  m('fx-streak-light',new Shape().box(0,0,0,.16,.05,.55,0xff9a3a));
  m('fx-streak-cyan-light',new Shape().box(0,0,0,.08,.04,.6,0xbffcff));
  m('fx-streak-violet-light',new Shape().box(0,0,0,.08,.04,.6,0xa064ff));
  // 2026-12-06 「꼬리 끝이 네모」: 표창 꼬리는 앞(+z)이 넓고 뒤로 갈수록 뾰족해지는 납작한 판 (위에서 봄)
  {const s=new Shape();s.quad([-.006,0,-.3],[.006,0,-.3],[.04,0,.3],[-.04,0,.3],[0,1,0],0xa064ff);m('fx-taper-violet-light',s);}   // 2026-12-06 표창 꼬리: 화살(하늘색)과 다르게 연보라·은빛
  m('fx-hexring-orange-light',new Shape().ring(1,.12,0xffa040,6));
  m('fx-hexring-cyan-light',new Shape().ring(1,.1,0x7ff8ff,6));
  m('fx-ring-red-light',new Shape().ring(1,.07,0xff4a3a,28));
  {const s=new Shape().ring(.62,.07,0xff4a3a,24);for(const [x,z,w,d] of [[0,.62,.06,.34],[0,-.62,.06,.34],[.62,0,.34,.06],[-.62,0,.34,.06]])s.box(x,0,z,w,.03,d,0xff4a3a);s.box(0,0,0,.12,.03,.12,0xffe070);m('fx-reticle-light',s);}
  {const s=new Shape().cylinder(0,0,0,.16,.06,0xc9d0d6,10);for(let i=0;i<8;i++){const a=i*Math.PI/4;s.box(Math.cos(a)*.18,0,Math.sin(a)*.18,.07,.06,.07,0xb6bec6);}s.cylinder(0,.02,0,.06,.08,0xe8742a,8);m('fx-gear',s);}
  m('fx-orb-blue-light',new Shape().bevel(0,0,0,.2,.2,.2,0x7fd0ff,.07).bevel(0,0,0,.1,.24,.1,0xe0f6ff,.03));
  m('fx-orb-violet-light',new Shape().bevel(0,0,0,.22,.22,.22,0xd08cff,.08).bevel(0,0,0,.1,.26,.1,0xffe0ff,.03));
  // 칼바람 고리: 반지름 1, 톱니 16개 (render가 크기를 정함)
  {const s=new Shape().ring(1,.09,0xffb03a,32);for(let i=0;i<16;i++){const a=i*Math.PI/8;s.box(Math.cos(a)*1.08,0,Math.sin(a)*1.08,.16,.05,.16,i%2?0xfff0c0:0xff8a2a);}m('fx-saw-light',s);}
  buildMissileMeshes(r,Shape); // 미사일 몸통·불꽃·꼬리·연기 (missile-fx.js)
  // 발사체: 칼날파(초승달 모양 청록 칼날), 산탄 알, 빛줄기 기둥 (길이 1짜리, render가 늘림)
  {const s=new Shape();for(let i=-4;i<=4;i++){const a=i*.17,r=.9;s.box(Math.sin(a)*r,0,Math.cos(a)*r-.7,.26,.08,.12,Math.abs(i)<2?0xffffff:0x7ff8ff);}m('fx-wave-light',s);}
  m('fx-pellet-light',new Shape().bevel(0,0,0,.22,.22,.22,0xffd23a,.08));
  m('fx-beam-light',new Shape().box(0,0,.5,1,.6,1,0x5fe8ff));
  m('fx-beam-core-light',new Shape().box(0,0,.5,1,.6,1,0xffffff));
  m('fx-ring-green-light',new Shape().ring(1,.1,0x6fff8a,24));
  m('fx-plus-green-light',new Shape().box(0,0,0,.36,.1,.1,0x6fff8a).box(0,0,0,.1,.36,.1,0x6fff8a));
  m('fx-bolt',new Shape().cylinder(0,0,0,.09,.07,0xf2c230,6).cylinder(0,-.08,0,.04,.12,0xb8902a,6));
  // 바닥 흔적: 지역(테마 번호)마다 하나. 반지름 1짜리, render가 크기를 정함
}

// 카드 효과 하나 그리기. 처리했으면 true
export function drawFx(r,arena,e,t){
  switch(e.type){
    case 'fxPlate':{ // 파편 폭탄: 작은 주황 고리 + 불똥
      r.draw('fx-hexring-orange-light',e.x,.26,e.z,0,.3+t*1.6,1,0,(1-t)*.9);
      for(let j=0;j<6;j++){const a=j*1.047+e.x,d=.2+t*1.5;r.draw('fx-ember-light',e.x+Math.cos(a)*d,.35+Math.sin(t*Math.PI)*.9,e.z+Math.sin(a)*d,a,1-t*.6,1.3,0,1-t);}
      return true;}
    case 'fxDrain':{ // 흡수 술법: 빨간 전기 방울이 주인공에게 빨려 들어감
      const p=arena.fighters?.[0];if(!p)return true;
      for(let j=0;j<4;j++){const q=Math.max(0,Math.min(1,t*1.4-j*.12));if(q<=0||q>=1)continue;const s=q*q*(3-2*q),side=(j%2?1:-1)*.8*(1-s)*Math.sin(s*Math.PI);
        const dx=p.x-e.x,dz=p.z-e.z,len=Math.hypot(dx,dz)||1,nx=-dz/len,nz=dx/len;
        r.draw('fx-drain-light',e.x+dx*s+nx*side,1+Math.sin(s*Math.PI)*1.2+(p.y||0)*s,e.z+dz*s+nz*side,q*8,1-q*.4,1.4,0,.95);}
      if(t>.75)r.draw('fx-ring-red-light',p.x,.3,p.z,0,.4+(t-.75)*3,1,0,(1-t)*3.5);
      return true;}
    case 'fxCrit':{ // 약점 포착: 바닥 조준경이 조여들며 번쩍 + 흰 불꽃
      r.draw('fx-reticle-light',e.x,.27,e.z,t*2.4,1.6-t*.7,1.5,0,1-t);
      for(let j=0;j<4;j++){const a=j*Math.PI/2+.4,d=.3+t*1.1;r.draw('fx-spark-white-light',e.x+Math.sin(a)*d,1.1+t*.4,e.z+Math.cos(a)*d,a,1-t*.6,1.5,0,1-t);}
      return true;}
    case 'fxSaw':{ // 칼바람 돌진: 주인공 몸을 따라 빙글빙글 도는 주황 칼바람 고리
      const p=arena.fighters?.[0];if(!p)return true;const grow=Math.min(1,t*5),rr=(e.r||2.6)*.92*grow;
      r.draw('fx-saw-light',p.x,(p.y||0)+.6,p.z,r.clock*22,[rr,1,rr],1.6,0,1-t*t);
      for(let j=0;j<6;j++){const a=r.clock*22+j*1.047;r.draw('fx-ember-light',p.x+Math.cos(a)*rr,(p.y||0)+.65,p.z+Math.sin(a)*rr,a,1.1,1.5,0,1-t);}
      return true;}
    case 'fxMissile':{ // 미사일 장승: 장승에서 포물선으로 날아가는 미사일 + 연기 꼬리
      if(e.fox&&r.sprites?.ready('evo-fox'))return true;   // 도깨비불 사슬: evolve.js drawEvoAll 이 그림
      const at=q=>{const x=e.x+(e.tx-e.x)*q,z=e.z+(e.tz-e.z)*q;return [x,1+Math.sin(q*Math.PI)*2.4-q*.7,z];};
      const [x,y,z]=at(t),[x2,y2,z2]=at(Math.min(1,t+.05)),yaw=Math.atan2(x2-x,z2-z);
      drawMissile(r,x,y,z,yaw,Math.atan2(y-y2,Math.hypot(x2-x,z2-z)),1.2,true,e.x);feedTrail(r,e,x,y,z);
      r.draw('fx-reticle-light',e.tx,.27,e.tz,t*3,1.4-t*.4,1.5,0,.5+t*.5);
      return true;}
    case 'fxRegen':{ // 재생 갑옷: 주인공 발밑 초록 고리가 퍼지고 초록 십자가 떠오름
      const p=arena.fighters?.[0];if(!p)return true;
      r.draw('fx-ring-green-light',p.x,.3,p.z,0,.5+t*1.4,1.5,0,1-t);
      for(let j=0;j<3;j++){const a=j*2.09+e.x;r.draw('fx-plus-green-light',p.x+Math.cos(a)*.6,(p.y||0)+1+t*1.4+j*.2,p.z+Math.sin(a)*.6,0,1-t*.4,1.6,0,1-t);}
      return true;}
    case 'fxFeed':{ // 단전 심장: 벤 좀비 자리에서 청록 빛줄기가 주인공에게 빨려 들어감
      const p=arena.fighters?.[0];if(!p)return true;
      for(let j=0;j<5;j++){const q=Math.max(0,Math.min(1,t*1.5-j*.1));if(q<=0||q>=1)continue;const s=q*q;
        r.draw('fx-spark-cyan-light',e.x+(p.x-e.x)*s,1+Math.sin(s*Math.PI)*1.4+(p.y||0)*s,e.z+(p.z-e.z)*s,Math.atan2(p.x-e.x,p.z-e.z),1.3,1.7,0,1);}
      if(t>.6)r.draw('fx-hexring-cyan-light',p.x,.3,p.z,0,.5+(t-.6)*3,1.4,0,(1-t)*2.5);
      return true;}
    case 'fxLaser':{ // 각성 중 대시 = 빛줄기: 앞으로 뻗는 청록 기둥 + 흰 심 + 끝에 불꽃
      const grow=Math.min(1,t*6),fade=1-t,L=e.len*grow;
      r.draw('fx-beam-light',e.x,e.y,e.z,e.ang,[e.w*2*(1-t*.6),1,L],1.8,0,fade*.85);
      r.draw('fx-beam-core-light',e.x,e.y+.05,e.z,e.ang,[e.w*.7*(1-t*.6),1.1,L],2,0,fade);
      for(let j=0;j<6;j++){const d=L*(j+1)/6;r.draw('fx-spark-cyan-light',e.x+Math.sin(e.ang)*d,e.y+Math.sin(t*9+j)*.3,e.z+Math.cos(e.ang)*d,e.ang+j,1.2,1.6,0,fade);}
      return true;}
  }
  return false;
}

// 한 프레임에 한 번: 대시 꼬리, 도는 재료
export function drawFxWorld(r,arena){
  const now=r.clock,dt=state.last==null?0:Math.max(0,Math.min(.1,now-state.last));state.last=now;
  setTrailClock(arena.elapsed??now);
  const P=arena.fighters?.[0];
  if(P)drawTrail(r,P,dt);
  if(P&&arena.run)drawOrbiters(r,arena,P,dt);
  drawPlayerShots(r,arena);
  drawTrails(r);
}

// 5) 주인공 발사체 (shots.js의 arena.pshots): 칼날파 · 유도 미사일 + 연기 · 산탄
function drawPlayerShots(r,arena){
  for(const s of arena.pshots||[]){const k=Math.min(1,s.age/s.life),sz=(s.r||.5)/.5;
    if(evoSkip(r,s))continue;   // 진화 검기·불새는 evolve.js drawEvoAll 이 스프라이트로 그림 (GPT 35번)
    if(s.kind==='shuriken'){/* render.js가 캐릭터와 함께 그림 (shuriken.js) */}
    else if(s.kind==='arrow'){/* drawArrows 가 render.js 에서 캐릭터와 함께 그림 */}
    else if(s.kind==='wave'){r.draw('fx-wave-light',s.x,1,s.z,s.ang,[1.6*sz*(1+k*.4),1,1.1*sz],1.8,0,1-k*k);r.draw('fx-spark-cyan-light',s.x-Math.sin(s.ang)*.8,1,s.z-Math.cos(s.ang)*.8,s.ang,1.4,1.6,0,.7*(1-k));}
    else if(s.kind==='missile'){ // 살짝 흔들리며 날아감(그림만). 꼬리는 흔들린 자리를 따라감
      const sp=Math.hypot(s.vx,s.vz)||1,wob=(s.lit?.07:0)*Math.sin(s.age*24+(s.seed||0)),x=s.x+s.vz/sp*wob,z=s.z-s.vx/sp*wob,y=s.y??1.2;
      drawMissile(r,x,y,z,s.ang,Math.atan2(-(s.vy||0),sp),1.45*sz,s.lit!==false,s.seed||0);if(s.lit!==false)feedTrail(r,s,x,y,z);}
    else r.draw('fx-pellet-light',s.x,1,s.z,s.age*12,sz,1.5,0,1-k*.5);}
}

// 3) 대시 베기 꼬리: 지나간 자리에 주황 줄 + 청록 심 + 바닥 불똥
function drawTrail(r,P,dt){
  if(P.lungeTimer>0&&dt>0){const y=(P.y||0);state.trail.push({x:P.x,z:P.z,y:y+.75,a:P.angle||0,age:0,life:.32,kind:'streak'});
    const seed=(P.x*31+P.z*17)%6.28;state.trail.push({x:P.x+Math.cos(seed)*.35,z:P.z+Math.sin(seed)*.35,y:.26,a:seed,age:0,life:.7,kind:'ember'});}
  if(state.trail.length>LIMIT.trail)state.trail.splice(0,state.trail.length-LIMIT.trail);
  for(const s of state.trail){s.age+=dt;const k=Math.min(1,s.age/s.life);
    if(s.kind==='streak'){r.draw('fx-streak-light',s.x,s.y,s.z,s.a,[1.6*(1-k),1,1.2],1.3,0,(1-k)*.85);r.draw('fx-streak-cyan-light',s.x,s.y+.05,s.z,s.a,[1-k,1,1],1.6,0,(1-k)*.9);}
    else r.draw('fx-ember-light',s.x,s.y+k*.25,s.z,s.a+k*3,1-k*.7,1.4,0,1-k);}
  state.trail=state.trail.filter(s=>s.age<s.life);
}

// 2) 도는 재료: 가진 카드 종류마다 하나 (최대 8개). 각성 연장이 있으면 각성 중 발밑에 청록 육각 고리
// 조선 검객: 카드마다 주인공 둘레를 돌던 톱니·구슬은 끔 (ORBIT_OFF=false로 되살림)
export const ORBIT_OFF=true;
function drawOrbiters(r,arena,P,dt){
  if(ORBIT_OFF)return;
  if(P.respawn>0||P.dropIn>0)return;
  state.spin+=dt*(P.lungeTimer>0?6:2.1);
  const kinds=[...new Set(P.perks||[])].filter(k=>CARDS[k]).sort((x,y)=>(CARDS[y].rarity==='fusion')-(CARDS[x].rarity==='fusion')).slice(0,8),n=kinds.length,big=P.robot>0?1.3:1,y=(P.y||0)+1.35*big;
  for(let i=0;i<n;i++){const rar=CARDS[kinds[i]].rarity,a=state.spin+i*Math.PI*2/n,rad=(1.05+.08*Math.sin(r.clock*2+i))*big;
    const fuse=rar==='fusion',name=fuse||rar==='epic'?'fx-orb-violet-light':rar==='rare'?'fx-orb-blue-light':'fx-gear';
    r.draw(name,P.x+Math.sin(a)*rad,y+Math.sin(r.clock*3+i*1.7)*.12,P.z+Math.cos(a)*rad,a*2,fuse?1.1+.12*Math.sin(r.clock*5):rar==='common'?.9:.75,rar==='common'?.1:.9,rar==='common'?.6:0,1);}
  if(P.robot>0&&(P.perks||[]).includes('overTime'))r.draw('fx-hexring-cyan-light',P.x,.27,P.z,r.clock*1.5,1.6+.08*Math.sin(r.clock*6),1.2,0,.7);
}


// 화살 (주인공 활 · 동료 궁수). ★ render.js 가 그림 모음(sprites)을 그리기 전에 불러야 보임 (drawFxWorld 는 그린 뒤라 안 보였음 — 2026-12-04)
// 화면에 선 그림(세워 그림)으로, 날아가는 방향대로 돌려서 · 뒤에 밝은 궤적 꼬리(빛나는 층이라 좀비 위로도 보임)
export const ARROW_LOOK={h:1.05,allyH:.9,trail:3.6,trailW:.32,y:1.25};   // 2026-12-04: 화살이 너무 큼 → 줄임
export function drawArrows(r,arena){
  const S=r.sprites,V=r.view;if(!S||!V)return;
  for(const g of arena.horde?.grunts||[]){if(g.dead||!g.landed||g.under)continue;const top=(g.y||0)+(g.alpha?2.75:2.3);   // 좀비 머리 위 예고 (horde.js 무리 지휘)
    if(g.alpha)S.add('aiCrown',{x:g.x,y:top+Math.sin(r.clock*3)*.06,z:g.z,h:.62,top:true});
    if(g.alert>0||g.ai==='prep'||g.ai==='feint'){const b=1+.18*Math.abs(Math.sin(r.clock*14));S.add('aiAlert',{x:g.x,y:top+(g.alpha?.55:0),z:g.z,h:.62*b,top:true});}}
  const logRot=(ax,az)=>Math.atan2(V[1]*ax+V[9]*az,V[0]*ax+V[8]*az),logLen=(ax,az,w)=>2*w*Math.hypot(V[0]*ax+V[8]*az,V[1]*ax+V[9]*az)*1.14;   // 통나무: 축 방향을 화면 각도·길이로
  for(const q of arena.rocks||[]){if(q.w){for(const t of [-.6,0,.6])r.draw('gruntShadow',q.x+q.ax*q.w*t,0,q.z+q.az*q.w*t,0,.55,0,0,.45);S.add('rollLog',{x:q.x,y:q.r+.05*Math.abs(Math.sin(q.roll*2)),z:q.z,h:logLen(q.ax,q.az,q.w),rot:logRot(q.ax,q.az),top:true});continue;}r.draw('gruntShadow',q.x,0,q.z,0,q.r*1.05,0,0,.5);S.add('rollRock',{x:q.x,y:q.r*1.1,z:q.z,h:q.r*2.4,rot:-q.roll*Math.sign(V[0]*q.vx+V[8]*q.vz||1),top:true});}   // 바위 굴리는 좀비의 바위 (enemies.js tickRocks)
  for(const b of arena.rockBits||[]){const k=b.t/.55;S.add('rockBits',{x:b.x,y:.5+2.2*k*(1-k),z:b.z,h:1.1+1.2*k,alpha:1-k*k,rot:k*.6,top:true});}   // 부서진 바위 조각이 퍼지며 사라짐
  for(const s of arena.sickles||[]){r.draw('gruntShadow',s.x,0,s.z,0,.4,0,0,.4);S.add('stoneHalo',{x:s.x,y:1.1,z:s.z,h:1.05,alpha:.75});S.add('sickleSpin',{x:s.x,y:1.1,z:s.z,h:.95,rot:-r.clock*16,top:true});}   // 날아가는 낫 (enemies.js tickSickles)
  for(const g of arena.horde?.grunts||[]){if(g.dead||!g.landed||g.under)continue;
    if(g.kind==='sickler'&&!g.sickle&&(g.sAim>0||g.cool<.8)){const w=g.sAim>0?.5*Math.sin(r.clock*25):0;S.add('sickleSpin',{x:g.x,y:2.5,z:g.z,h:.9,rot:.4+w,top:true});}   // 머리 위로 치켜든 낫
    if(g.kind==='logger'&&(g.rollAim>0||g.cool<.8)){const an=g.rollAim>0?g.aimAng:g.angle,sx=Math.sin(an),cz=Math.cos(an),w=(KINDS.logger.rock.w)*.6;S.add('rollLog',{x:g.x+sx*.8,y:.5+(g.rollAim>0?.1*Math.abs(Math.sin(r.clock*12)):0),z:g.z+cz*.8,h:logLen(cz,-sx,w),rot:logRot(cz,-sx),top:true});}}   // 앞에 세워 둔 통나무
  for(const g of arena.horde?.grunts||[]){if(g.kind!=='roller'||g.dead||!g.landed||g.under||(g.cool>.6&&!(g.rollAim>0)))continue;const up=g.rollAim>0?.25*Math.sin(r.clock*30):0;S.add('rollRock',{x:g.x,y:2.55+up,z:g.z,h:1.5,top:true});}   // 머리 위에 든 바위 (곧 굴릴 때)
  for(const q of arena.arrowRain||[]){if(q.t>q.max)continue;const k=q.t/q.max;r.draw('gruntShadow',q.x,0,q.z,0,.3+.3*(1-k),0,0,.35);S.add('arrowShaft',{x:q.x,y:.4+7*k,z:q.z,h:1.15,rot:-Math.PI/2,top:true});}   // 화살비 (shots.js startRain): 떨어지는 화살 + 떨어질 자리 그림자
  for(const e of arena.effects||[]){if(!e.zap)continue;const k=e.life/e.max;let x0=e.tx,z0=e.tz;for(let i=1;i<=3;i++){const u=i/3,j=i<3?.45:0,x1=e.tx+(e.x-e.tx)*u+(Math.random()-.5)*j,z1=e.tz+(e.z-e.tz)*u+(Math.random()-.5)*j,dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz)||.01,sx=dx/L,cz=dz/L,px=V[0]*sx+V[8]*cz,py=V[1]*sx+V[9]*cz,pl=Math.hypot(px,py)||1,Ls=L*pl;
    S.add('arrowTrailZap',{x:(x0+x1)/2,y:1.1,z:(z0+z1)/2,h:Ls,sx:.35/Ls,rot:Math.atan2(px,-py),glow:true,alpha:k});x0=x1;z0=z1;}}   // 번개 화살: 좀비 사이로 튀는 번개
  for(const q of arena.stuckArrows||[]){   // 좀비에 꽂힌 화살: 맞은 쪽에서 몸에 박힌 채 파르르 떨다 사라짐
    if(q.ground){S.add('arrowShaft',{x:q.x,y:.5,z:q.z,h:.9,rot:-Math.PI/2,alpha:Math.min(1,q.life/q.max*3)});continue;}
    const k=q.life/q.max,sx=Math.sin(q.ang),cz=Math.cos(q.ang),px=V[0]*sx+V[8]*cz,py=V[1]*sx+V[9]*cz,w=Math.sin((1-k)*60)*.12*k;
    S.add('arrowShaft',{x:q.x-sx*.45,y:1.15,z:q.z-cz*.45,h:ARROW_LOOK.h*.9,rot:Math.atan2(py,px)+w,top:true,alpha:Math.min(1,k*3)});}
  for(const s of arena.pshots||[]){if(s.kind!=='arrow')continue;
    const sx=Math.sin(s.ang),cz=Math.cos(s.ang),px=V[0]*sx+V[8]*cz,py=V[1]*sx+V[9]*cz,pl=Math.hypot(px,py)||1;
    const rot=Math.atan2(py,px),trot=Math.atan2(px,-py),y=ARROW_LOOK.y;   // 화살 그림(GPT 41번)은 촉이 오른쪽(+x)으로 누워 있음 → rot=화면 방향. 꼬리 그림은 세로(촉 쪽이 아래)
    if(s.critShot&&s.pts?.length>=4){const P=s.pts,n=P.length/2;for(let i=1;i<n;i++){const x0=P[i*2-2],z0=P[i*2-1],x1=P[i*2],z1=P[i*2+1],dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz);if(L<.02)continue;const ux=dx/L,uz=dz/L,qx=V[0]*ux+V[8]*uz,qy=V[1]*ux+V[9]*uz,Ls=L*(Math.hypot(qx,qy)||1),k=i/n;
      S.add('arrowTrailFire',{x:(x0+x1)/2,y,z:(z0+z1)/2,h:Ls*1.15,sx:(.25+.5*k)/(Ls*1.15),rot:Math.atan2(qx,-qy),glow:true,alpha:.35+.6*k});}
      S.add('arrowShaft',{x:s.x,y,z:s.z,h:ARROW_LOOK.h*1.15,rot,top:true});continue;}   // 급소 화살: 휘어 날아가는 붉은 금빛 꼬리 + 조금 큰 화살
    if(s.bow){const L=Math.min(ARROW_LOOK.trail*(s.look?1.3:1),Math.hypot(s.x-(s.x0??s.x),s.z-(s.z0??s.z)));
      if(L>.15){const Ls=L*pl,tw=s.look?ARROW_LOOK.trailW*2.2:ARROW_LOOK.trailW;S.add(s.look==='fire'?'arrowTrailFire':s.look==='zap'?'arrowTrailZap':'arrowTrail',{x:s.x-sx*L/2,y,z:s.z-cz*L/2,h:Ls,sx:tw/Ls,rot:trot,glow:true,alpha:.95});}}
    S.add('arrowShaft',{x:s.x,y,z:s.z,h:s.bow?ARROW_LOOK.h:ARROW_LOOK.allyH,rot,top:true});}
}
