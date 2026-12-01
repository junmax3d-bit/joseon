// 적 늘리기 (같은 적만 계속 나와 챕터가 비슷하다는 의견)
// A. 변종: 원래 적 몸에 행동 하나만 바꿔서, 챕터마다 2종씩 새로 나옴 (그 챕터부터 계속 섞여 나옴)
// B. 새 적: 약초 좀비(챕터 2부터, 다친 적을 고침) · 땅굴 좀비(챕터 3부터, 땅속으로 다가와 튀어나옴)
// 방 대기열에는 '기본종류:변종' 글자로 들어감 (예: 'grunt:swift'). 적 몸에는 g.kind(기본) + g.mod(변종).
import {KINDS} from './enemies.js';
import {warn} from './boss.js';
import {spawnAt} from './horde.js';

// ch = 처음 나오는 챕터(0부터). hp·spd·sc = 원래 값에 곱함. 나머지는 원래 숫자를 덮어씀
export const VARIANTS={
 swift:{base:'grunt',name:'날쌘 좀비',ch:0,hp:.6,spd:1.45,sc:.86},
 brute:{base:'grunt',name:'덩치 좀비',ch:0,hp:2.3,spd:.78,sc:1.3,dmgMul:1.5,heavy:.45},
 split:{base:'grunt',name:'분열 좀비',ch:1,hp:1.1},
 bigBoom:{base:'bomber',name:'큰 풍선 좀비',ch:1,hp:1.5,spd:.8,sc:1.2,set:{radius:3.3,dmg:19,fuse:1.05}},
 burst:{base:'shooter',name:'돌팔매 좀비',ch:2,hp:1.1,set:{spread:[-.26,0,.26],shot:{speed:4,dmg:8,r:.28},cool:2.8}},
 twin:{base:'charger',name:'날뛰는 좀비',ch:2,hp:1,set:{twin:true}},
 shield:{base:'grunt',name:'방패 좀비',ch:3,hp:1.2,guard:3},
 frost:{base:'bomber',name:'얼음 풍선 좀비',ch:3,hp:1,set:{frost:2.4,dmg:9}},
 sniper:{base:'shooter',name:'돌팔매 좀비',ch:4,hp:1,set:{range:10.5,keep:6,aim:1.15,cool:3.2,shot:{speed:7.5,dmg:12,r:.26}}},
 volatile:{base:'grunt',name:'폭주 좀비',ch:4,hp:.9},
 mini:{base:'grunt',name:'꼬마 좀비',ch:99,hp:.3,spd:1.3,sc:.62},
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
 burst:['총알 3발을 쏴요'],
 twin:['두 번 돌진해요!'],
 shield:['앞은 막아요 · 옆을 노려요'],
 frost:['터지면 얼어요 · 피해요'],
 sniper:['멀리서 쏴요 · 옆으로 피해요'],
 volatile:['베면 잠시 뒤 터져요'],
 medic:['적을 고쳐요 · 먼저 베요!'],
 mole:['빨간 원이 생기면 피해요'],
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
export function variantTick(a,dt){const p=a.fighters?.[0];if(p&&p.frostT>0){p.frostT-=dt;if(a.random()<dt*8)a.burst?.(p.x,p.z,0xbfefff,2);}}

// 새 적 행동 (enemies.js kindStep에서 부름). 이동 방향 [x,z]
export function newKindStep(a,g,p,dt,turnTo){const K=KINDS[g.kind],dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1,alive=p.respawn<=0&&p.hp>0;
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
