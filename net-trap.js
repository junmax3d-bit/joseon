// 그물 묶임: 그물 좀비가 노란 원으로 예고한 뒤 그물을 던짐. 원 안에 있으면 잠깐 못 걷고 대시·회피도 못 함(공격은 됨).
// 빨리 푸는 법: 조이스틱을 좌우로 흔들기(한 번에 조금씩) · 그물 좀비 베기(바로 풀림).
// 풀린 뒤 잠깐은 다시 안 묶임. 보호막(펫 좀비·각성)이 있으면 그물을 한 번 막아 줌.
// 카드: 미끄럼 코팅(묶이는 시간 줄임) · 탈출 술법(풀릴 때 충격파 + 대시 1번 충전). 숫자만 바꾸면 난이도가 바뀝니다.
import {dashReset} from './dash-heat.js';
import {hurtGrunt} from './horde.js';
import {cardLevel} from './run-cards.js';
import {useArt} from './sprites.js';

export const NET={
 hold:1.5,      // 묶이는 시간(초)
 immune:1.5,    // 풀린 뒤 다시 안 묶이는 시간(초)
 radius:1.5,    // 노란 원 크기
 wiggle:.17,    // 조이스틱을 한 번 반대로 흔들 때 줄어드는 시간(초)
 shieldCost:8,  // 보호막이 그물을 막을 때 깎이는 보호막
 slick:.14,     // 미끄럼 코팅: 별 하나당 묶이는 시간 −14% (별 3개 −42%)
 breakR:2.4,    // 탈출 술법: 충격파 반경
 breakDmg:18,   // 탈출 술법: 충격파 피해
 fly:.34,       // 그물이 날아가는 시간(초): 등 대포에서 포물선으로 날아가 펼쳐지며 떨어짐
};
const YELLOW=0xffd84a;

// 그물 발사: 대포에서 노란 원 자리로 날아감. 떨어지는 순간 묶기 판정(원 안이면 묶임)
export function fireNet(a,g,x,z){const s=g.scale||.95;
 (a.netShots||(a.netShots=[])).push({x0:g.x-Math.sin(g.angle||0)*.4*s,z0:g.z-Math.cos(g.angle||0)*.4*s,y0:1.25*s,x,z,t:0,src:g});
 g.fired=.25;a.effects.push({type:'shockRing',x:g.x,z:g.z,y:1.2*s,life:.25,max:.25});a.burst(g.x,g.z,YELLOW,6);
 a.event('netThrow','',{x:g.x,z:g.z});}
export function updateNetShots(a,dt){const S=a.netShots;if(!S?.length)return;
 for(const n of S){n.t+=dt;if(!a.horde?.grunts.includes(n.src)){n.done=true;continue;}if(n.t>=NET.fly){n.done=true;tryNet(a,n.src,n.x,n.z);}}
 a.netShots=S.filter(n=>!n.done);}
// 그리기용: 날아가는 그물 위치 (k = 0..1)
export function netShotPos(n){const k=Math.min(1,n.t/NET.fly),x=n.x0+(n.x-n.x0)*k,z=n.z0+(n.z-n.z0)*k,y=n.y0+(.3-n.y0)*k+Math.sin(k*Math.PI)*1.8;return {x,y,z,k};}

export const netHold=a=>NET.hold*(1-NET.slick*cardLevel(a.fighters[0],'slick'));

// 그물이 (x,z)에 떨어짐. 묶었으면 true
export function tryNet(a,g,x,z){const p=a.fighters[0];
 a.effects.push({type:'shockRing',x,z,y:.3,life:.35,max:.35});a.burst(x,z,YELLOW,10);
 if(!p||p.respawn>0||p.hp<=0||p.y>1||Math.hypot(p.x-x,p.z-z)>NET.radius){netDrop(a,x,z);a.event('netMiss','',{x,z});return false;}
 if(p.inv>0||p.lungeTimer>0||p.dashState){a.dashGraze?.(p);netDrop(a,x,z);a.event('netMiss','',{x,z});return false;}
 if(p.netted>0||p.netImmune>0)return false;
 // 그물 찢개(합체): 그물이 닿자마자 찢어짐
 if(cardLevel(p,'netRipper')){a.burst(p.x,p.z,YELLOW,18);a.effects.push({type:'shockRing',x:p.x,z:p.z,y:.4,life:.35,max:.35,big:true});a.event('fuseCue','그물 찢개!',{owner:0,cue:'name',x:p.x,y:3.2,z:p.z});return false;}
 if(p.shield>0){p.shield=Math.max(0,p.shield-NET.shieldCost);a.burst(p.x,p.z,0x74d9cc,14);a.event('netBlock','보호막이 그물을 막았어요!',{owner:0,x:p.x,y:2.4,z:p.z});return false;}
 p.netted=p.netMax=netHold(a);p.netSrc=g;p.netDir=null;p.netWig=0;p.netNag=0;p.knockX*=.2;p.knockZ*=.2;
 a.shake=Math.max(a.shake||0,.18);
 a.event('netted','그물에 걸렸어요! 조이스틱을 흔들어 풀어요',{owner:0,x:p.x,y:2.6,z:p.z});return true;}

// 묶인 동안 이동 입력: 반대로 흔들 때마다 빨리 풀림. 걷기는 막음(부르는 쪽에서 이동 0으로)
export function netWiggle(a,f,mx,mz){const l=Math.hypot(mx,mz);if(l<.55)return;const dx=mx/l,dz=mz/l,d=f.netDir;
 if(d&&dx*d[0]+dz*d[1]<-.2){f.netted-=NET.wiggle;f.netWig=(f.netWig||0)+1;a.burst(f.x,f.z,YELLOW,4);a.event('netWiggle','',{owner:0});}
 f.netDir=[dx,dz];}

// 매 프레임: 시간 줄이기, 그물 좀비가 부서지면 바로 풀기
export function netTick(a,f,dt){f.netImmune=Math.max(0,(f.netImmune||0)-dt);f.netNag=Math.max(0,(f.netNag||0)-dt);if(!(f.netted>0))return;
 if(f.respawn>0||f.hp<=0){f.netted=0;f.netSrc=null;return;}
 f.netted-=dt;if(f.netSrc?.dead){netFree(a,f,'kill');return;}if(f.netted<=0)netFree(a,f,'tear');}

// 묶여서 대시·회피를 못 할 때 알림(너무 자주 안 뜨게)
export function netBlocked(a,f){if(!(f.netted>0))return false;if(!(f.netNag>0)){f.netNag=1;a.event('netBlocked','그물! 흔들어서 풀어요',{owner:0,x:f.x,y:2.6,z:f.z});}return true;}

export function netFree(a,f,why){(a.netBits||(a.netBits=[])).push({x:f.x,z:f.z,t:0});f.netted=0;f.netSrc=null;f.netDir=null;f.netImmune=NET.immune;
 a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.6,life:.35,max:.35});a.burst(f.x,f.z,YELLOW,18);
 a.event('netFree',why==='kill'?'그물 좀비를 베어서 풀려났어요!':f.netWig>0?'그물을 찢었어요!':'그물이 풀렸어요',{owner:0,x:f.x,y:2.6,z:f.z});
 const bo=cardLevel(f,'breakout');if(!bo)return;const boMul=1+.5*(bo-1),boR=1+.15*(bo-1);
 a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3,life:.5,max:.5,big:true});a.shake=Math.max(a.shake||0,.22);
 for(const g of a.horde?.grunts||[]){if(g.dead||!g.landed)continue;const dx=g.x-f.x,dz=g.z-f.z;if(Math.hypot(dx,dz)<NET.breakR*boR)hurtGrunt(a,g,NET.breakDmg*boMul,dx||.01,dz,8,true);}
 dashReset(a,f);
 a.event('netBreakout','탈출 충격파! 대시 충전',{owner:0,x:f.x,y:3,z:f.z});}

// ── 그물 그림 (GPT 25번, 2026-11-29): 날아가는 그물 · 바닥에 깔린 그물(빗나감) · 씌워진 그물 · 찢어진 조각 ──
// 그림이 없으면 false → render.js 가 예전 3D 고리 모양으로 그림
const NA={fly:useArt('netFly','n25-fly'),ground:useArt('netGround','n25-ground'),wrap:useArt('netWrap','n25-wrap',{footY:.98}),bits:useArt('netBits','n25-bits')};
const NET_STAY=1.4;   // 빗나간 그물이 바닥에 남는 시간(초)
function netDrop(a,x,z){if(a.netDrops?.length>6)a.netDrops.shift();(a.netDrops||(a.netDrops=[])).push({x,z,t:0,rot:Math.random()*6});}
export function drawNetShots2D(r,a){const S=r.sprites;if(!S||!NA.fly)return false;
 for(const n of a.netShots||[]){const {x,y,z,k}=netShotPos(n),open=.25+.95*Math.min(1,k*1.4)*NET.radius/1.5*1.3,spin=k*5+n.x0;
  r.draw('gruntShadow',x,0,z,0,open*.9,0,0,.3);
  for(let j=3;j>=1;j--){const p=netShotPos({...n,t:Math.max(0,n.t-j*.035)});S.add('netFly',{x:p.x,y:p.y,z:p.z,h:open*2*(1-j*.18),flat:true,rot:spin,alpha:.4-j*.1});}
  S.add('netFly',{x,y,z,h:open*2.1,flat:true,rot:spin});}
 return true;}
export function drawNetGround(r,a){const S=r.sprites,L=a.netDrops;if(!S||!NA.ground||!L?.length)return;const dt=r._dt||1/60;
 for(const d of L){d.t+=dt;const k=d.t/NET_STAY;S.add('netGround',{x:d.x,y:.2,z:d.z,h:NET.radius*2.1*(1+.08*Math.min(1,Math.max(0,d.t)*6)),flat:true,rot:d.rot,alpha:k<.7?.95:.95*(1-(k-.7)/.3)});}
 a.netDrops=L.filter(d=>d.t<NET_STAY);}
export function drawNetWrap(r,p){const S=r.sprites;if(!S||!NA.wrap)return false;const k=Math.min(1,p.netted/(p.netMax||1)),w=Math.sin(r.clock*26)*.06*(1-k);
 return S.add('netWrap',{x:p.x,y:p.y||0,z:p.z+.08,h:2.5*(1+w*.5),sx:.95+w,rot:w,alpha:.45+.55*k})!==false;}
export function drawNetBits(r,a){const S=r.sprites,L=a.netBits;if(!S||!NA.bits||!L?.length)return;const dt=r._dt||1/60;
 for(const b of L){b.t+=dt;const k=b.t/.5;S.add('netBits',{x:b.x,y:.8+k*1.2,z:b.z,h:1.2+k*2.2,rot:k*2,alpha:1-k});}
 a.netBits=L.filter(b=>b.t<.5);}
