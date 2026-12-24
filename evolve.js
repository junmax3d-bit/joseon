// 진화 기술 (2026-12-03 사용자 요청 "쌓이는 쾌감" — 뱀파이어 서바이버식)
// - 공격 카드를 별 끝까지(★3) 키우고 짝 카드(with)를 가지고 있으면, 카드 고르기 첫 칸에 「진화」 카드가 꼭 나온다
// - 진화하면 그 기술이 화면을 뒤덮는 큰 기술로 바뀐다. 원래 기술도 그대로 계속 씀 (진화는 더해지는 것)
// - 카드 표(run-cards.js CARDS)에는 rarity 'evolve' 로 들어가고, 효과는 이 파일의 훅에서 처리
// - 그림: GPT 35번(진화_카드그림·진화_효과판·진화_카드틀). 오기 전엔 원래 카드 그림(art)·지금 발사체 그림을 크게 써서 보여 줌
import {hurtGrunt} from './horde.js';
import {spawnShot,targets} from './shots.js';
import {ROAD,isRoad} from './road.js';
import {SPRITES} from './sprites.js';
// <EVO35> tools/import_art_35_37.py 가 채움 — 손으로 고치지 않기
export const EVO35 = {"card-evoShuri": "./assets/x/e069ddd0e0a5.webp", "card-evoWave": "./assets/x/55845d5ba9a7.webp", "card-evoBird": "./assets/x/953d36127dc1.webp", "card-evoJang": "./assets/x/7866250e8a7e.webp", "card-evoClone": "./assets/x/548b1b5f9c06.webp", "card-evoFox": "./assets/x/c40287f74468.webp", "wave": "./assets/x/85721cb4456b.webp", "shuri": "./assets/x/4eb77484eba6.webp", "rain": "./assets/x/dadba69359e9.webp", "bird": "./assets/x/3b1564c68680.webp", "fox": "./assets/x/b2be14c00901.webp", "bolt": "./assets/x/f7c9c5772d76.webp"};
// </EVO35>

// GPT 35번 효과 그림 → 스프라이트 (없으면 예전 그림으로 그림)
for(const k of ['wave','shuri','rain','bird','fox','bolt'])if(EVO35[k])SPRITES['evo-'+k]={file:EVO35[k],footY:.5,faces:-1};

// 숫자는 여기만 고치면 됨
export const EVO={
  shuri:{every:2.2,n:6,speed:16,life:.9,r:.55,dmg:22,pierce:2,range:9},   /* 2026-12-04 사용자 「표창이 너무 셈」: 12개·34 → 6개·22 */           // 천 개의 표창: 앞길에서 금빛 표창 비가 화면 아래로 쓸고 내려옴
  wave:{r:3.2,speed:19,life:1.15,dmg:70,knock:9},                          // 일섬 대검기: 대시할 때 거대한 초승달 검기
  bird:{n:4,rMul:1.8,blast:2.6,dmg:30,every:1.7},                           // 불새 부적: 미사일이 4마리 불새로, 크게 터짐
  jang:{every:7,r:7.5,dmg:55,knock:12},                                     // 천하대장군: 7초마다 화면 거의 전체를 쿵
  clone:{n:3},                                                              // 그림자 검진: 분신 3명이 늘 곁에 (사라지지 않음)
  fox:{jumps:4,range:4.2,dmg:26,gap:.07},                                   // 도깨비불 사슬: 쓰러진 좀비에서 옆 좀비로 4번 튐
};

export const EVOLVES={
  evoShuri:{base:'shuriken',with:'crit',name:'천 개의 표창',desc:()=>`${EVO.shuri.every}초마다 좀비 ${EVO.shuri.n}마리에게 금빛 표창`},
  evoWave:{base:'bladeWave',with:'blade',name:'일섬 대검기',desc:()=>`4번째 베기(회오리)마다 거대한 검기 · 피해 ${EVO.wave.dmg}`},
  evoBird:{base:'shoulderMissile',with:'swift',name:'불새 부적',desc:()=>`부적이 불새 ${EVO.bird.n}마리로 쫓아가 펑!`},
  evoJang:{base:'turret',with:'anchor',name:'천하대장군',desc:()=>`${EVO.jang.every}초마다 거대 장승이 화면을 쓸어요`},
  evoClone:{base:'clone',with:'finisher',name:'그림자 검진',desc:()=>`그림자 검객 ${EVO.clone.n}명이 늘 함께 싸워요`},
  evoFox:{base:'blast',with:'vamp',name:'도깨비불 사슬',desc:()=>`도깨비불이 옆 좀비로 ${EVO.fox.jumps}번 튀어요`},
};

// run-cards.js CARDS 에 넣을 카드 모양 (그림이 오기 전엔 art = 원래 카드 그림)
export function evolveCards(){
  const out={};
  for(const [id,e] of Object.entries(EVOLVES))out[id]={evo:true,from:[e.base,e.with],base:e.base,with:e.with,name:e.name,icon:'bolt',rarity:'evolve',max:1,art:e.base,artUrl:EVO35['card-'+id]||null,desc:e.desc,apply:()=>{}};
  return out;
}

const lv=(f,id)=>(f?.perks||[]).filter(k=>k===id).length;
export const evoOn=(a,id)=>lv(a?.fighters?.[0],id)>0;

// 지금 고를 수 있는 진화 카드: 원래 기술이 별 끝까지 + 짝 카드 있음 + 아직 진화 안 함
export function readyEvolves(f,maxOf){
  return Object.keys(EVOLVES).filter(id=>{const e=EVOLVES[id];return !lv(f,id)&&lv(f,e.base)>=maxOf(e.base)&&lv(f,e.with)>0;});
}

// 진화 카드를 고른 순간: 크게 축하 (화면 흔들림 + 고리 + 「진화!」 띠)
export function onEvolve(a,f,id){
  const e=EVOLVES[id];if(!e)return;
  for(let i=0;i<3;i++)a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3+i*.2,life:.5+i*.25,max:.5+i*.25,big:true});
  a.burst?.(f.x,f.z,0xffb23a,40);a.burst?.(f.x,f.z,0xffffff,24);a.shake=Math.max(a.shake||0,.45);
  a.event('evolvePick',`진화! ${e.name}`,{owner:f.id,x:f.x,y:3.2,z:f.z,id});
}

// 별마다 눈에 띄게 커지기: 발사체 크기 배율 (★1 1배 → ★3 1.5배)
export const starSize=n=>1+.25*Math.max(0,(n||1)-1);

// ── 매 프레임 (run-cards.js cardUpdate 가 부름)
export function evolveUpdate(a,dt,P,mul){
  if(!a.horde||!P||P.respawn>0)return;
  const fight=!a.run||a.run.phase==='fight';
  // 천 개의 표창: 화면 위(앞길)에서 표창이 한 줄로 쏟아져 화면 아래로 쓸고 내려옴
  if(evoOn(a,'evoShuri')&&fight){a.evoShuriT=(a.evoShuriT??1)-dt;if(a.evoShuriT<=0){a.evoShuriT=EVO.shuri.every;
    /* 2026-12-04 사용자 「위에서 쏟아지는 건 뭔지 모르겠고 화면만 가림」: 하늘에서 내리는 비 → 주인공이 가까운 좀비 n마리에게 금빛 표창을 하나씩 던짐 (다 맞으니 효과가 보임) */
    const S=EVO.shuri,near=targets(a).filter(t=>!t.dead&&!t.under&&Math.hypot(t.x-P.x,t.z-P.z)<S.range).sort((u,v)=>Math.hypot(u.x-P.x,u.z-P.z)-Math.hypot(v.x-P.x,v.z-P.z)).slice(0,S.n);
    if(!near.length)a.evoShuriT=.4;
    for(const t of near){const ang=Math.atan2(t.x-P.x,t.z-P.z);spawnShot(a,{kind:'shuriken',evo:true,fam:'shot',x:P.x,z:P.z,ang,speed:S.speed,life:S.life,r:S.r,dmg:S.dmg*mul,pierceN:S.pierce,knock:4});}
    if(near.length)a.event('evoShuri','',{owner:0});}}
  // 천하대장군: 장승이 솟아 화면을 쿵 (임시: 지금 장승 그림 + 큰 고리 여러 겹)
  if(evoOn(a,'evoJang')&&fight){a.evoJangT=(a.evoJangT??3)-dt;if(a.evoJangT<=0){a.evoJangT=EVO.jang.every;bigJang(a,P);}}
}

function bigJang(a,P){
  const J=EVO.jang,x=P.x-1.2,z=P.z;
  (a.turrets||(a.turrets=[])).push({anchor:false,x,z,life:1.6,maxLife:1.6,hp:999,cool:99,age:0,owner:0,type:'cannon',module:null,runTurret:true,summon:true,giant:true});
  for(let i=0;i<4;i++)a.effects.push({type:'shockRing',x,z,y:.2+i*.15,life:.4+i*.2,max:.4+i*.2,big:true});
  a.burst?.(x,z,0xc98f5c,40);a.shake=Math.max(a.shake||0,.6);a.hitstop=Math.max(a.hitstop||0,.06);
  for(const g of a.horde.grunts)if(!g.dead&&g.landed){const dx=g.x-x,dz=g.z-z;if(Math.hypot(dx,dz)<J.r)hurtGrunt(a,g,J.dmg,dx||.01,dz,J.knock,true);}
  a.event('evoJang','천하대장군!',{owner:0,x,y:3.4,z});
}

// 대시를 시작할 때 (run-cards.js shotUpdate)
export function evolveDash(a,P,ang,mul){
  if(!evoOn(a,'evoWave'))return;
  const W=EVO.wave;
  spawnShot(a,{kind:'wave',fam:'shot',x:P.x,z:P.z,ang,speed:W.speed,life:W.life,r:W.r,dmg:W.dmg*mul,pierce:true,knock:W.knock,evo:true});
  a.shake=Math.max(a.shake||0,.15);a.event('evoWave','',{owner:0});
}

// 어깨 미사일이 나갈 때: 불새로 바꿈 (개수·크기·폭발). 돌려준 값으로 run-cards.js 가 미사일을 만듦
export function birdMods(a){
  if(!evoOn(a,'evoBird'))return null;
  return {n:EVO.bird.n,rMul:EVO.bird.rMul,blast:EVO.bird.blast,dmg:EVO.bird.dmg,every:EVO.bird.every};
}

// 좀비가 쓰러졌을 때 (run-cards.js cardOnKill): 도깨비불 사슬
let foxBusy=false;
export function evolveOnKill(a,g){
  if(foxBusy||!evoOn(a,'evoFox'))return;
  const F=EVO.fox;let from=g;const hitSet=new Set([g]);
  foxBusy=true;
  try{for(let k=0;k<F.jumps;k++){let best=null,bd=F.range;
      for(const o of a.horde.grunts)if(!o.dead&&o.landed&&!hitSet.has(o)){const d=Math.hypot(o.x-from.x,o.z-from.z);if(d<bd){bd=d;best=o;}}
      if(!best)break;hitSet.add(best);
      a.effects.push({type:'fxMissile',x:from.x,z:from.z,y:1,tx:best.x,tz:best.z,life:.22,max:.22,fox:true},{type:'shockRing',x:best.x,z:best.z,y:.8,life:.25,max:.25});
      a.burst?.(best.x,best.z,0x5fb8ff,8);
      hurtGrunt(a,best,F.dmg,best.x-from.x||.01,best.z-from.z,3,false);
      from=best;}
    if(hitSet.size>1)a.event('evoFox','',{owner:0,x:g.x,z:g.z});
  }finally{foxBusy=false;}
}

// 그림자 검진: clone.js 가 물어봄 (몇 명을 늘 곁에 둘지, 0이면 진화 안 함)
export const shadowClones=a=>evoOn(a,'evoClone')?EVO.clone.n:0;

// ── 그리기 (그림: GPT 35번 진화_효과판). 빌보드는 화면에서 날아가는 쪽으로 돌려 그림
// 월드 방향(dx,dz) → 화면 각도 (카메라 오른쪽·위 벡터로)
function scrAng(r,dx,dz){const v=r.view;if(!v)return 0;return Math.atan2(dx*v[1]+dz*v[9],dx*v[0]+dz*v[8]);}
// 머리가 오른쪽인 그림을 날아가는 쪽으로: 왼쪽으로 가면 뒤집고 반 바퀴 덜 돌림
function headTo(r,dx,dz){const a=scrAng(r,dx,dz),left=Math.cos(a)<0;return {facing:left?-1:1,rot:left?a-Math.PI:a};}
// fx.js 는 스프라이트 목록을 비운 뒤에 그려서, 스프라이트 그림은 render.js(표창 그리는 곳)에서 drawEvoAll 로
export const evoSkip=(r,s)=>!!r.sprites&&((s.kind==='wave'&&s.evo&&r.sprites.ready('evo-wave'))||(s.kind==='missile'&&s.bird&&r.sprites.ready('evo-bird')));
export function drawEvoAll(r,a){
  for(const s of a.pshots||[])if(s.evo||s.bird)drawEvoShot(r,s,Math.min(1,s.age/s.life));
  for(const e of a.effects||[])if(e.type==='fxMissile'&&e.fox)drawEvoFox(r,e,Math.max(0,Math.min(1,1-e.life/(e.max||1))));
}
function drawEvoShot(r,s,k){
  const S=r.sprites;if(!S)return false;
  if(s.kind==='wave'&&s.evo&&S.ready('evo-wave')){const hd=headTo(r,s.vx,s.vz),h=s.r*1.15*(1+k*.25);
    S.add('evo-wave',{x:s.x,y:1,z:s.z,h,sx:2,...hd,alpha:1-k*k,top:true});return true;}
  if(s.kind==='missile'&&s.bird&&S.ready('evo-bird')){const hd=headTo(r,s.vx,s.vz),fl=Math.sin((s.age||0)*18)*.06;
    S.add('evo-bird',{x:s.x,y:(s.y??1.2)+.2,z:s.z,h:s.r*3.2*(1+fl),...hd,alpha:Math.min(1,(s.life-s.age)/.15),top:true});return true;}
  return false;
}
// shuriken.js: 천 개의 표창 (떨어지는 금빛 표창 + 빛 꼬리). 꼬리가 온 쪽을 향하게
export function drawEvoRain(r,s){
  const S=r.sprites;if(!s.evo||!S)return false;
  const S2=r.sprites;if(!S2.ready('evo-shuri'))return false;r.draw('gruntShadow',s.x,0,s.z,0,.35,0,0,.35);
  S2.add('evo-shuri',{x:s.x,y:1.1,z:s.z,h:.95,rot:r.clock*20,top:true});return true;   /* 2026-12-04: 큰 빛 꼬리(evo-rain) 대신 빙글 도는 금빛 표창만 — 화면을 덜 가림 */
}
// fx.js fxMissile(fox): 도깨비불이 다음 좀비로 날아가고, 지나온 자리에 파란 번개 줄
function drawEvoFox(r,e,t){
  const S=r.sprites;if(!S?.ready('evo-fox'))return false;
  const x=e.x+(e.tx-e.x)*t,z=e.z+(e.tz-e.z)*t,dx=x-e.x,dz=z-e.z,L=Math.hypot(dx,dz);
  if(L>.2&&S.ready('evo-bolt'))S.add('evo-bolt',{x:(e.x+x)/2,y:1,z:(e.z+z)/2,h:.55,sx:L/.55,rot:Math.atan2(-dz,dx),flat:true,glow:true,alpha:1-t*.3});
  S.add('evo-fox',{x,y:1.1,z,h:1.3,alpha:1,top:true});return true;
}
