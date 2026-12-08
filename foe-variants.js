// 적 늘리기 (같은 적만 계속 나와 챕터가 비슷하다는 의견)
// A. 변종: 원래 적 몸에 행동 하나만 바꿔서, 챕터마다 2종씩 새로 나옴 (그 챕터부터 계속 섞여 나옴)
// B. 새 적: 약초 좀비(챕터 2부터, 다친 적을 고침) · 땅굴 좀비(챕터 3부터, 땅속으로 다가와 튀어나옴)
// 방 대기열에는 '기본종류:변종' 글자로 들어감 (예: 'grunt:swift'). 적 몸에는 g.kind(기본) + g.mod(변종).
import {KINDS} from './enemies.js';
import {warn} from './boss.js';
import {spawnAt,hurtGrunt} from './horde.js';

// ch = 처음 나오는 챕터(0부터). hp·spd·sc = 원래 값에 곱함. 나머지는 원래 숫자를 덮어씀
export const VARIANTS={
 swift:{base:'grunt',name:'날쌘 좀비',ch:0,hp:.6,spd:1.6,sc:.86},
 brute:{base:'grunt',name:'덩치 좀비',ch:0,hp:2.3,spd:.8,sc:1.3,dmgMul:1.5,heavy:.45},
 split:{base:'grunt',name:'분열 좀비',ch:1,hp:1.1},
 bigBoom:{base:'bomber',name:'큰 풍선 좀비',ch:1,hp:1.5,spd:.8,sc:1.2,set:{radius:3.3,dmg:19,fuse:1.05}},
 burst:{base:'shooter',name:'돌팔매 좀비',ch:2,hp:1.1,set:{spread:[-.26,0,.26],shot:{speed:4,dmg:8,r:.28},cool:2.8}},
 twin:{base:'charger',name:'날뛰는 좀비',ch:2,hp:1,set:{twin:true}},
 shield:{base:'grunt',name:'방패 좀비',ch:3,hp:1.2,guard:3},
 frost:{base:'bomber',name:'얼음 풍선 좀비',ch:3,hp:1,set:{frost:2.4,dmg:9}},
 sniper:{base:'shooter',name:'돌팔매 좀비',ch:4,hp:1,set:{range:10.5,keep:6,aim:1.15,cool:3.2,shot:{speed:7.5,dmg:12,r:.26}}},
 volatile:{base:'grunt',name:'폭주 좀비',ch:4,hp:.9},
 mini:{base:'grunt',name:'꼬마 좀비',ch:99,hp:.3,spd:1.5,sc:.62},
};
// 새 적 숫자 (KINDS에 더해짐 → enemies.js 처럼 숫자만 바꾸면 됨)
// 약초 좀비: keep~far 거리에서 맴돌다 every초마다 range 안 다친 적 하나를 heal 비율만큼 고침
// 땅굴 좀비: 땅속으로 under초 다가와 rise초 빨간 원 → 튀어나오며 반경 r 안 dmg, 그다음 up초 동안 땅 위(이때만 맞음)
// (숫자는 enemies.js KINDS의 medic·mole)
// 변종을 소개하는 첫 등장 카드 (foe-intro.js)
export const VARIANT_INTRO={
 swift:['작고 빨라요!'],
 brute:['크고 단단해요!'],
 split:['베면 둘로 나뉘어요'],
 bigBoom:['크게 터져요! 멀리 피해요'],
 burst:['세 발을 연달아 쏴요'],
 twin:['두 번 돌진해요!'],
 shield:['앞은 막아요 · 옆을 노려요'],
 frost:['터지면 얼어요 · 피해요'],
 sniper:['멀리서 쏴요 · 옆으로 피해요'],
 volatile:['베면 잠시 뒤 터져요'],
 medic:['적을 고쳐요 · 먼저 베요!'],
 mole:['빨간 원이 생기면 피해요'],
 firepot:['빨간 원에 불바다! 밖으로 피해요'],
 roller:['빨간 길로 바위가 굴러와요 · 옆으로!'],
 sickler:['낫이 되돌아와요 · 돌아오는 길도 조심'],
 logger:['넓은 통나무! 길 끝으로 돌아 피해요'],
 spear:['초록 줄 옆으로 비켜요 · 빗나가면 휘청'],
 wisp:['도깨비불은 칼로 베어 꺼요'],
 mask:['연기 나면 사라져요 · 뒤를 조심!'],
 spitter:['초록 웅덩이를 밟으면 느려져요'],
 fog:['흐릿한 그림자가 다가와요 · 덮치면 옆으로!'],
 archer:['화살 비! 빨간 원 밖으로'],
 cannon:['큰 원이 뜨면 일찍 피해요 · 화포를 먼저 베요'],
};

export const parseKind=k=>{const [kind,mod]=String(k||'grunt').split(':');return [kind,mod&&VARIANTS[mod]?mod:null];};
export const varHp=mod=>VARIANTS[mod]?.hp||1;
// 이 적이 쓰는 숫자 (변종이면 원래 숫자 + 덮어쓴 숫자). 자주 불려서 한 번 만들어 둠
const CACHE={};
export function foeK(g){const base=KINDS[g?.kind]||KINDS.grunt;if(!g?.mod)return base;const key=g.kind+':'+g.mod;if(CACHE[key])return CACHE[key];
 const V=VARIANTS[g.mod];return CACHE[key]={...base,...(V.set||{}),speed:base.speed*(V.spd||1),scale:(base.scale||1)*(V.sc||1),dmgMul:V.dmgMul||1,heavy:V.heavy||1};}
// 새로 나온 적 몸에 변종 표시
export function variantInit(g,mod){if(!g)return g;g.mod=mod||null;const V=VARIANTS[mod];if(V?.guard)g.guard=V.guard;if(g.kind==='mole'){g.mstate='up';g.mt=.9;}return g;}

// 방 대기열에 변종·새 적 섞기 (run.js 방 시작 때). 0번 방·정예·보스 방은 그대로
export const VARIANT_CHANCE={fresh:.28,old:.15};
export function applyVariants(a,list,room,c){const r=a.run;if(!r||room<1||c?.boss||c?.elite)return list;const ch=r.chapter??0;
 for(let i=0;i<list.length;i++){const k=list[i];if(k.includes(':'))continue;const can=Object.keys(VARIANTS).filter(m=>VARIANTS[m].base===k&&VARIANTS[m].ch<=ch);if(!can.length)continue;
  const m=can[Math.floor(a.random()*can.length)],p=VARIANTS[m].ch===ch?VARIANT_CHANCE.fresh:VARIANT_CHANCE.old;if(ch===0&&room<2)continue;if(a.random()<p)list[i]=k+':'+m;}
 if(ch>=1&&room>=2&&a.random()<(ch>=2?.7:.5))list.splice(Math.floor(a.random()*list.length),0,'medic');
 if(ch>=2&&room>=1&&a.random()<.75)list.splice(Math.floor(a.random()*list.length),0,'mole');
 return list;}

// 맞을 때 (horde.js hurtGrunt 맨 앞): 땅속이면 안 맞음, 방패 좀비는 앞에서 맞으면 방패가 막음
export function variantHurt(a,g,dmg,dx,dz){if(g.under)return -1;
 if(g.guard>0){const l=Math.hypot(dx,dz)||1,fx=Math.sin(g.angle||0),fz=Math.cos(g.angle||0);if(-(dx*fx+dz*fz)/l>.25){g.guard--;a.burst(g.x+fx*.7,g.z+fz*.7,0xdfe8f0,8);a.event('guardBlock','',{owner:0,x:g.x,z:g.z});
  if(g.guard<=0){a.burst(g.x,g.z,0x7fe7ff,16);a.effects.push({type:'impact',x:g.x,z:g.z,y:1,heavy:true,life:.25,max:.25});a.event('guardBreak','방패 깨짐!',{owner:0,x:g.x,y:2.4,z:g.z});}
  return dmg*.25;}}
 return dmg;}
// 부서질 때 (horde.js killGrunt): 분열 좀비 → 꼬마 둘, 폭주 좀비 → 잠시 뒤 폭발
export function variantDeath(a,g){const h=a.horde;if(!h)return;
 if(g.mod==='split'){for(const s of [-1,1]){const m=spawnAt(a,'grunt:mini',g.x+s*.5,g.z);if(!m)continue;m.y=.2;m.vy=7;m.knockX=s*5;m.knockZ=(a.random()-.5)*3;}h.goal+=2;if(a.run)a.run.need=(a.run.need||0)+2;a.event('gruntSplit','',{owner:0,x:g.x,z:g.z});}
 if(g.mod==='volatile')warn(a,g.x,g.z,1.8,.75,10);}
// 매 화면 (horde.js updateHorde): 얼음 느려짐 시간
// 불바다 (불항아리 좀비): life초 동안 남고 tick초마다 안에 있는 주인공 dmg, 좀비도 foeDmg (좀비를 끌어들이면 같이 탐)
export const FIRE={life:3.2,tick:.5,dmg:5,foeDmg:6,max:8};
function tickFire(a,dt){const p=a.fighters?.[0];
 if(a.pots?.length){for(const o of a.pots){o.t-=dt;if(o.t<=0&&o.arrow){a.burst?.(o.x,o.z,0xc8b08a,5);}else if(o.t<=0&&o.shell){a.burst?.(o.x,o.z,0x4a4440,22);a.burst?.(o.x,o.z,0xffb04a,14);a.shake=Math.max(a.shake||0,.3);}else if(o.t<=0&&o.poison){(a.mire||(a.mire=[])).push({x:o.x,z:o.z,r:o.r,life:MIRE.life,max:MIRE.life});if(a.mire.length>MIRE.max)a.mire.shift();a.burst?.(o.x,o.z,0xa04ad8,16);a.burst?.(o.x,o.z,0xe0a8ff,8);}else if(o.t<=0){(a.fires||(a.fires=[])).push({x:o.x,z:o.z,r:o.r,life:FIRE.life,tick:.15});if(a.fires.length>FIRE.max)a.fires.shift();a.burst?.(o.x,o.z,0xff7a2a,18);a.burst?.(o.x,o.z,0xffd36a,10);}}a.pots=a.pots.filter(o=>o.t>0);}
 if(!a.fires?.length)return;for(const f of a.fires){f.life-=dt;f.tick-=dt;if(f.tick>0)continue;f.tick=FIRE.tick;
  if(p&&p.respawn<=0&&p.y<.5&&Math.hypot(p.x-f.x,p.z-f.z)<f.r)a.damage(p,FIRE.dmg,a.fighters.length>1?1:-1,p.x-f.x||.01,p.z-f.z,false,false,'warning');
  for(const g of a.horde?.grunts||[])if(!g.dead&&g.landed&&!g.under&&Math.hypot(g.x-f.x,g.z-f.z)<f.r)hurtGrunt(a,g,FIRE.foeDmg,g.x-f.x||.01,g.z-f.z,1,false);}
 a.fires=a.fires.filter(f=>f.life>0);}
// 도깨비불 (도깨비불 좀비): 천천히 꺾으며 쫓아옴 · 닿으면 dmg · 베기·대시에 닿으면 꺼짐 · life초 뒤 사그라듦
export const WISP_MAX=6;
// 독 웅덩이 (독침 좀비): life초 남음 · 주인공이 안에 서 있으면 slow배로 느려짐 (쌓이지 않음)
export const MIRE={life:5,max:6,slow:.55};
function tickMire(a,dt){const p=a.fighters?.[0];if(p&&p.mireT>0)p.mireT-=dt;if(!a.mire?.length)return;for(const m of a.mire){m.life-=dt;if(p&&p.respawn<=0&&p.y<.5&&Math.hypot(p.x-m.x,p.z-m.z)<m.r*.9){if(!(p.mireT>0))a.event('mired','',{owner:0,x:p.x,z:p.z});p.mireT=.25;if(a.random()<dt*6)a.burst?.(p.x,p.z,0xb060e0,2);}}a.mire=a.mire.filter(m=>m.life>0);}
const smoke=(a,x,z)=>{a.burst?.(x,z,0xcfc8d8,16);a.burst?.(x,z,0x8a8296,10);a.effects?.push({type:'shockRing',x,z,y:.4,life:.3,max:.3});};
function tickWisps(a,dt){if(!a.wisps?.length)return;const p=a.fighters?.[0];if(!p)return;const hitting=p.attack>0||p.lungeTimer>0||p.dashState==='charge';
 for(const o of a.wisps){o.life-=dt;o.age+=dt;const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)||1;
  if(p.respawn<=0){let df=((Math.atan2(dx,dz)-o.ang+Math.PI*3)%(Math.PI*2))-Math.PI;o.ang+=Math.max(-o.turn*dt,Math.min(o.turn*dt,df));}
  const sp=o.sp*Math.min(1,.35+o.age*1.3);o.x+=Math.sin(o.ang)*sp*dt;o.z+=Math.cos(o.ang)*sp*dt;
  if(hitting&&d<2.3&&o.age>.25){o.life=0;o.popped=true;a.burst?.(o.x,o.z,0x7fd8ff,14);a.burst?.(o.x,o.z,0xffffff,6);a.event('wispPop','',{owner:0,x:o.x,z:o.z});continue;}
  if(p.respawn<=0&&p.y<1.2&&d<o.r+.35){o.life=0;a.burst?.(o.x,o.z,0x6fb8ff,12);a.damage(p,o.dmg,a.fighters.length>1?1:-1,dx||.01,dz,false,false,'warning');}}
 a.wisps=a.wisps.filter(o=>o.life>0);}
export function variantTick(a,dt){tickFire(a,dt);tickWisps(a,dt);tickMire(a,dt);const p=a.fighters?.[0];if(p&&p.frostT>0){p.frostT-=dt;if(a.random()<dt*8)a.burst?.(p.x,p.z,0xbfefff,2);}}

// 새 적 행동 (enemies.js kindStep에서 부름). 이동 방향 [x,z]
export function newKindStep(a,g,p,dt,turnTo){const K=KINDS[g.kind],dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1,alive=p.respawn<=0&&p.hp>0;
 if(g.kind==='wisp'){   /* 도깨비불 좀비: 방울 흔들기(aim) → 도깨비불 띄우기. 멀찍이 맴돎 */
  if(g.aim>0){g.aim-=dt;if(alive)g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);if(g.aim<=0){g.aim=0;const O=K.orb;for(let i=0;i<K.orbs;i++){const s=i?1:-1,an=Math.atan2(dx,dz)+s*.9;(a.wisps||(a.wisps=[])).push({x:g.x+Math.sin(an)*.8,z:g.z+Math.cos(an)*.8,ang:an,life:O.life,sp:O.speed,turn:O.turn,dmg:O.dmg,r:O.r,age:0});}if(a.wisps.length>WISP_MAX)a.wisps.splice(0,a.wisps.length-WISP_MAX);g.cool=K.cool+a.random()*1.2;a.event('wispCast','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.range+1&&(a.wisps||[]).length<WISP_MAX-1){g.aim=K.aim;a.event('wispAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.85,-dz/d*.85];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.4*side,-dx/d*.4*side];}
 if(g.kind==='mask'){   /* 탈 좀비: 걷기 → 연기(smoke) → 사라짐(hid, 못 벰) → 등 뒤에 나타나 내려치기(wind) */
  const st=g.ms||'walk';g.mt=(g.mt||0)-dt;if(g.mcool>0)g.mcool-=dt;
  if(st==='smoke'){if(g.mt<=0){g.ms='hid';g.mt=K.hide;g.under=true;g.hide=true;}return [0,0];}
  if(st==='hid'){if(g.mt<=0||!alive){const L=a.layout||{},bx=8*(L.xScale||1),bz=5*(L.zScale||1),back=(p.angle||0)+Math.PI;g.x=Math.max(-bx,Math.min(bx,p.x+Math.sin(back)*1.5));g.z=Math.max(-bz,Math.min(bz,p.z+Math.cos(back)*1.5));g.under=false;g.hide=false;g.knockX=g.knockZ=0;smoke(a,g.x,g.z);g.angle=Math.atan2(p.x-g.x,p.z-g.z);g.ms='wind';g.windup=K.windup;a.event('maskAppear','뒤다!',{owner:0,x:g.x,y:2.4,z:g.z});}return [0,0];}
  if(st==='wind'){if(!(g.windup>0)){g.ms='walk';g.cool=K.cool*.6;return [0,0];}g.windup-=dt;g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*3);
   if(g.windup<=0){g.windup=0;g.swing=.25;g.ms='walk';g.cool=K.cool+a.random()*1.5;const fr=(dx*Math.sin(g.angle)+dz*Math.cos(g.angle))/d;
    if(alive&&p.y<1&&d<K.reach&&fr>.1){if(a.damage(p,K.dmg,a.fighters.length>1?1:-1,dx||.01,dz,true,false,'warning')){p.knockX+=dx/d*4;p.knockZ+=dz/d*4;}}else{g.stagger=Math.max(g.stagger||0,.7);a.event('foeWhiff','휘청!',{owner:0,x:g.x,y:2.2,z:g.z});}}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.range&&d>2){g.ms='smoke';g.mt=K.vanish;smoke(a,g.x,g.z);a.event('maskVanish','',{x:g.x,z:g.z});return [0,0];}
  if(d<1.5){if(!(g.mcool>0)){g.ms='wind';g.windup=K.windup;g.mcool=2.2;}return [0,0];}
  return [dx/d,dz/d];}
 if(g.kind==='spitter'){   /* 독침 좀비: 고개 젖히기(aim) → 빨간 원 + 날아가는 독침 → 초록 독 웅덩이 (밟으면 느려짐) */
  if(g.aim>0){g.aim-=dt;if(alive)g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);if(g.aim<=0){g.aim=0;const lead=.45,tx=p.x+(p.vx||0)*lead,tz=p.z+(p.vz||0)*lead;warn(a,tx,tz,K.r,K.fly,K.dmg);(a.pots||(a.pots=[])).push({x:tx,z:tz,r:K.r,t:K.fly,max:K.fly,fx:g.x,fz:g.z,poison:true});g.cool=K.cool+a.random()*1.2;a.event('spitterSpit','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.range+1&&(a.pots||[]).length<3){g.aim=K.aim;a.event('spitterAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.85,-dz/d*.85];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.35*side,-dx/d*.35*side];}
 if(g.kind==='fog'){   /* 안개 좀비: 흐릿하게 다가옴(멀수록 옅음) → 가까이서 모습 드러내며 웅크림(wind) → 덮치기(leap) · 빗나가면 휘청 */
  const st=g.ms||'walk';g.mt=(g.mt||0)-dt;const near=Math.max(0,Math.min(1,(K.show+2.6-d)/2.6));
  g.fogA=Math.min(1,(g.fogA??.2)+dt*3,st==='walk'&&!(g.flash>0)&&!(g.stagger>0)?.16+.84*near*near:1);if(st==='walk'&&g.fogA>.16+.84*near*near)g.fogA=Math.max(.16+.84*near*near,g.fogA-dt*1.5);
  if(st==='wind'){if(!(g.windup>0)){g.ms='walk';g.cool=K.cool*.5;return [0,0];}g.windup-=dt;g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*4);if(g.windup<=0){g.windup=0;g.ms='leap';g.mt=K.leap;g.leapAng=g.angle;a.event('fogLeap','',{x:g.x,z:g.z});}return [0,0];}
  if(st==='leap'){const L=a.layout||{},bx=8.5*(L.xScale||1),bz=5.5*(L.zScale||1);g.x=Math.max(-bx,Math.min(bx,g.x+Math.sin(g.leapAng)*K.leapSpeed*dt));g.z=Math.max(-bz,Math.min(bz,g.z+Math.cos(g.leapAng)*K.leapSpeed*dt));g.y=Math.sin(Math.max(0,g.mt)/K.leap*Math.PI)*.5;
   if(alive&&p.y<1&&d<K.reach*.75){g.mt=0;g.hitDone=true;if(a.damage(p,K.dmg,a.fighters.length>1?1:-1,dx||.01,dz,true,false,'warning')){p.knockX+=Math.sin(g.leapAng)*5;p.knockZ+=Math.cos(g.leapAng)*5;}}
   if(g.mt<=0){g.y=0;g.ms='walk';g.cool=K.cool+a.random()*1.2;if(!g.hitDone){g.stagger=Math.max(g.stagger||0,.8);a.event('foeWhiff','휘청!',{owner:0,x:g.x,y:2.2,z:g.z});}g.hitDone=false;}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.show&&d>1){g.ms='wind';g.windup=K.windup;g.fogA=1;a.burst?.(g.x,g.z,0xd8e4ee,10);a.event('fogAppear','!',{owner:0,x:g.x,y:2.4,z:g.z});return [0,0];}
  if(d<1.1)return [0,0];return [dx/d,dz/d];}
 if(g.kind==='archer'){   /* 궁수 좀비: 활 당기기(aim) → 주인공 둘레에 화살 비 (작은 빨간 원 여러 개, 조금씩 늦게 떨어짐) */
  if(g.aim>0){g.aim-=dt;if(alive)g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);if(g.aim<=0){g.aim=0;const L=a.layout||{},bx=9*(L.xScale||1),bz=6*(L.zScale||1);
    for(let i=0;i<K.arrows;i++){const an=a.random()*Math.PI*2,rr=i?K.spread*(.35+.65*a.random()):0,x=Math.max(-bx,Math.min(bx,p.x+Math.sin(an)*rr)),z=Math.max(-bz,Math.min(bz,p.z+Math.cos(an)*rr)),t=K.fly+i*.12;warn(a,x,z,K.r,t,K.dmg);(a.pots||(a.pots=[])).push({x,z,r:K.r,t,max:t,fx:g.x,fz:g.z,arrow:true});}
    g.cool=K.cool+a.random()*1.2;a.event('archerVolley','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.range+1&&(a.pots||[]).length<8){g.aim=K.aim;a.event('archerAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.9,-dz/d*.9];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.35*side,-dx/d*.35*side];}
 if(g.kind==='cannon'){   /* 화포 좀비: 화포 겨누기(aim, 길게) → 큰 빨간 원 + 날아가는 포탄 → 쾅 (좀비도 휘말림) */
  if(g.aim>0){g.aim-=dt;if(alive)g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*3);if(g.aim<=0){g.aim=0;warn(a,p.x,p.z,K.r,K.fly,K.dmg);(a.pots||(a.pots=[])).push({x:p.x,z:p.z,r:K.r,t:K.fly,max:K.fly,fx:g.x,fz:g.z,shell:true});g.knockX=(g.knockX||0)-dx/d*3;g.knockZ=(g.knockZ||0)-dz/d*3;g.cool=K.cool+a.random()*1.5;a.burst?.(g.x+dx/d*.8,g.z+dz/d*.8,0x9a948c,12);a.shake=Math.max(a.shake||0,.12);a.event('cannonFire','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*4);
  if(g.cool<=0&&d<K.range+1&&!(a.pots||[]).some(o=>o.shell)){g.aim=K.aim;a.event('cannonAim','쾅 온다!',{owner:0,x:g.x,y:2.6,z:g.z});return [0,0];}
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.8,-dz/d*.8];return [0,0];}
 if(g.kind==='firepot'){   /* 불항아리 좀비: 항아리 치켜들기(aim) → 주인공 발밑 빨간 원 + 날아가는 항아리(fly) → 쾅 + 불바다 */
  if(g.aim>0){g.aim-=dt;if(alive)g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);if(g.aim<=0){g.aim=0;warn(a,p.x,p.z,K.r,K.fly,K.dmg);(a.pots||(a.pots=[])).push({x:p.x,z:p.z,r:K.r,t:K.fly,max:K.fly,fx:g.x,fz:g.z});g.cool=K.cool+a.random()*1.2;a.event('firepotThrow','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.range+1&&(a.pots||[]).length<2){g.aim=K.aim;a.event('firepotAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.85,-dz/d*.85];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.35*side,-dx/d*.35*side];}
 if(g.kind==='medic'){g.healT=(g.healT??K.every*.6)-dt;
  if(g.healT<=0){g.healT=K.every;let best=null,bl=1;for(const o of a.horde.grunts)if(o!==g&&!o.dead&&o.landed&&!o.under&&o.kind!=='medic'&&Math.hypot(o.x-g.x,o.z-g.z)<K.range){const l=o.hp/o.maxHp;if(l<bl){bl=l;best=o;}}
   if(best&&bl<.95){best.hp=Math.min(best.maxHp,best.hp+Math.ceil(best.maxHp*K.heal));if((best.plates??3)<3)best.plates=(best.plates??0)+1;for(let i=0;i<=4;i++){const t=i/4;a.burst(g.x+(best.x-g.x)*t,g.z+(best.z-g.z)*t,0x5dff8a,i===4?12:3);}a.event('medicHeal','',{owner:0,x:best.x,z:best.z});g.beam={x:best.x,z:best.z,t:.35};}}
  if(g.beam){g.beam.t-=dt;if(g.beam.t<=0)g.beam=null;}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(d<K.keep)return [-dx/d,-dz/d];if(d>K.far)return [dx/d*.7,dz/d*.7];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.45*side,-dx/d*.45*side];}
 if(g.kind==='mole'){g.mt-=dt;
  if(g.mstate==='up'){if(alive)g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*5);if(g.mt<=0){g.mstate='under';g.under=true;g.mt=K.under+a.random()*.8;a.burst(g.x,g.z,0x8a6a4a,14);a.event('moleDig','',{owner:0,x:g.x,z:g.z});}return [0,0];}
  if(g.mstate==='under'){if(g.mt<=0||alive&&d<1.1){g.mstate='rise';g.mt=K.rise;warn(a,g.x,g.z,K.r,K.rise,K.dmg);return [0,0];}if(a.random()<dt*10)a.burst(g.x,g.z,0x8a6a4a,1);return alive?[dx/d,dz/d]:[0,0];}
  if(g.mstate==='rise'){if(g.mt<=0){g.mstate='up';g.under=false;g.mt=K.up;g.stagger=.25;a.burst(g.x,g.z,0x8a6a4a,20);a.shake=Math.max(a.shake||0,.12);a.event('moleUp','',{owner:0,x:g.x,z:g.z});}return [0,0];}}
 return null;}

// ── 방마다 새 좀비는 하나씩만 (2026-12-03 사용자: 한 방에 종류가 너무 많이 나와 알아볼 수 없음 · 소개가 두세 개씩 겹침)
// KIND_STEPS[챕터][방] = 그 방에서 처음 나오는 종류 하나. 그 앞 방·앞 챕터에서 나온 종류만 계속 섞임.
// 한 방에 보통 좀비 말고는 「새 종류 1 + 이미 본 종류 KNOWN_PER_ROOM」까지만. 나머지는 보통 좀비로 바뀜
export const KIND_STEPS=[
 {0:'shooter',2:'bomber',3:'roller',5:'sickler',   /* 2026-12-06 「큰돌이 너무 일찍 나옴」: 바위 좀비 3번 → 4번 방, 풍선이 3번 방으로 */ 6:'carrier',7:'charger',8:'netter'},   // 2026-12-04 사용자 「레벨에 맞게, 한꺼번에 말고」: 1장은 돌팔매 → (익히는 방) → 바위 → 풍선 → 낫 → 보따리 → 돌진 → 그물. 불항아리·통나무는 2장
 {1:'firepot',2:'spear',3:'logger',5:'medic',6:'grunt:split',7:'bomber:bigBoom'},   // 2026-12-04 통나무 굴리는 좀비는 2장 3번째 방   // 2026-12-04 챕터 2 대숲길: 불항아리·죽창 좀비가 대표 (방패는 챕터 3으로)
 {1:'wisp',2:'mask',3:'mole',5:'charger:twin',7:'grunt:shield'},   // 2026-12-04 챕터 3 도깨비 궁궐: 도깨비불·탈 좀비가 대표
 {1:'spitter',2:'fog',3:'bomber:frost',5:'mole',7:'charger:twin'},   // 2026-12-04 챕터 4 안개 늪: 독침·안개 좀비가 대표
 {1:'archer',2:'cannon',3:'shooter:sniper',5:'grunt:volatile'},   // 2026-12-04 챕터 5 산성: 궁수·화포 좀비가 대표
];
export const KNOWN_PER_ROOM=2;   // 2026-12-04 3 → 다시 2 (사용자: 한꺼번에 다 나오지 말고)
// 챕터 대표 좀비: 그 챕터에서 처음 나온 뒤로는 그 챕터 방마다 꼭 섞여 나옴 (KNOWN_PER_ROOM과 따로, 빠져 있으면 SIG_N마리 넣음)
export const SIGNATURE=[[],['firepot','spear'],['wisp','mask'],['spitter','fog'],['archer','cannon']],SIG_N=3;
export function knownKinds(ch,room){const out=new Set();for(let c=0;c<=ch;c++){const S=KIND_STEPS[c]||{};for(const [r,k] of Object.entries(S))if(c<ch||Number(r)<=room)out.add(k);}return out;}
export function limitKinds(a,list,ch,room,keep){const known=knownKinds(ch,room),fresh=(KIND_STEPS[ch]||{})[room];
 const kinds=[...new Set(list.filter(k=>k!=='grunt'&&known.has(k)&&k!==fresh))];
 for(let i=kinds.length-1;i>0;i--){const j=Math.floor(a.random()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]];}
 /* 챕터 대표 좀비가 「이미 본 종류」 칸을 먼저 차지 (빠져 있으면 SIG_N마리 넣음) → 한 방 종류 수는 그대로 */
 const sig=(SIGNATURE[ch]||[]).filter(k=>known.has(k)&&k!==fresh);for(const k of sig)if(!list.includes(k))for(let i=0;i<SIG_N;i++){const j=list.indexOf('grunt',Math.floor(list.length*(.2+.25*i)));if(j>=0)list[j]=k;else list.push(k);}
 const pick=[...sig,...kinds.filter(k=>!sig.includes(k))].slice(0,KNOWN_PER_ROOM);
 const ok=new Set(pick);if(fresh)ok.add(fresh);if(keep)ok.add(keep);
 // 새 종류는 방 구성에 없어도 몇 마리 넣어 줌 (처음 보는 방에서 꼭 보이게)
 if(fresh)for(let i=list.filter(k=>k===fresh).length,need=String(fresh).startsWith('shooter')?1:3;i<need;i++)list.splice(Math.floor(list.length*(.25+.2*i)),0,fresh);   /* 2026-12-04: 1마리만 있어도 3마리까지 채움 */
 for(let i=0;i<list.length;i++)if(list[i]!=='grunt'&&!ok.has(list[i]))list[i]='grunt';
 return list;}
