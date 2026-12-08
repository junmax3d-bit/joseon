import { ROAD, isRoad } from './road.js';
import {TEST,FIELD_GIMMICKS} from './test-mode.js';
// 도전 방 설계도: 방에 들어갈 때마다 모양(벽 배치)과 방 안 부적이 바뀐다.
// - 모양 표(ROOM_SHAPES)와 부적 숫자만 고치면 된다. 좌표는 기본 싸움터(가로 ±8, 세로 ±6) 기준, 실제 크기에 맞춰 늘어남.
// - 부적: 폭발 드럼통(때리면 터져 주변 적까지), 쇠붙이 더미(베면 엽전), 부서지는 벽, 칼바람 스위치(밟으면 칼바람이 방을 가로지름), 컨베이어(몸을 밀어냄)
// - 상태는 arena.blocks와 arena.run.room3d 안에 있어 이어하기에도 남는다.
import {hurtGrunt,loot,bolts} from './horde.js';
import {drawRule} from './run-rules.js';
import {runRegion} from './run-map.js';
import {coilBreak} from './boss-gimmicks.js';
import {placeWallSaws,updateWallSaws,drawWallSaws} from './room-saws.js';

// solids: 안 부서지는 벽 [x,z,가로,세로] · props: [종류,x,z] · belts: 컨베이어 [x,z,길이,폭,방향(+1/-1)]
export const ROOM_SHAPES={
  plaza:{name:'넓은 광장',solids:[],props:[['barrel',-3.5,-3],['barrel',3.5,3],['scrap',4,-3.2],['switch',0,0]]},
  cross:{name:'십자 통로',solids:[[-5,-3.8,4.6,2.6],[5,-3.8,4.6,2.6],[-5,3.8,4.6,2.6],[5,3.8,4.6,2.6]],props:[['barrel',0,-4.4],['barrel',0,4.4],['scrap',-6.4,0],['switch',6.2,0]]},
  pillars:{name:'기둥 숲',solids:[[-3.2,-2.6,1.2,1.2],[3.2,-2.6,1.2,1.2],[-3.2,2.6,1.2,1.2],[3.2,2.6,1.2,1.2],[-6,0,1.2,1.2],[4.6,0,1.2,1.2]],props:[['barrel',0,-3.6],['barrel',0,3.6],['barrel',-6,-3.6],['scrap',6,3.6]]},
  lanes:{name:'엇갈린 벽',solids:[[-3.6,-2.1,6.4,.9],[3.6,2.1,6.4,.9]],props:[['barrel',3.6,-3.8],['barrel',-3.6,3.8],['scrap',-6.6,-4.2],['switch',0,0]]},
  conveyor:{name:'물레방앗간',solids:[],belts:[[0,-2.8,13,1.8,1],[0,2.8,13,1.8,-1]],props:[['barrel',6.8,-2.8],['barrel',-6.8,2.8],['scrap',0,0]]},
  breakwall:{name:'부서지는 벽',solids:[],walls:[[-3.2,-3.8,9],[3.2,-3.8,9]],props:[['barrel',-6.2,0],['barrel',6.2,0],['scrap',0,4.4],['switch',0,-4.4]]},
  // ── 챕터 전용 방 (지역마다 3개). 입구(오른쪽 x 6.6, z 0) 주변은 비워 둠
  containers:{name:'쌀가마 곳간',solids:[[-4.5,-3.6,3.4,1.6],[-1,3.6,3.4,1.6],[2.5,-3.6,3.4,1.6],[-6.4,1.2,1.6,3]],props:[['barrel',0,0],['barrel',-3,1],['scrap',4,3.8],['switch',-2.4,-1.2]]},
  crane:{name:'나루터 길',solids:[[-3,1.6,1.4,1.4],[1.8,1.6,1.4,1.4]],belts:[[0,-4.6,14,1.4,1]],props:[['barrel',-5,-2],['scrap',0,4.4],['switch',-6.5,4.2]]},
  dock:{name:'나루 창고',solids:[[-6.6,-4.6,2,1.4]],walls:[[-2,-5,4.5],[2,1,4.5]],props:[['barrel',-5,3],['barrel',4,-3.5],['scrap',-6,-2]]},
  furnace:{name:'대장간 화덕',solids:[[-1.5,0,2.6,2.6]],props:[['barrel',-1.5,-3.2],['barrel',-1.5,3.2],['scrap',-6,4],['switch',3,-4]]},
  slag:{name:'불씨 도랑',solids:[[-6.8,-4.4,1.6,1.6],[-6.8,4.4,1.6,1.6]],belts:[[-1,-1.7,12,1.4,-1],[-1,1.7,12,1.4,1]],props:[['barrel',2,-4.4],['barrel',2,4.4],['scrap',-4,0]]},
  smelter:{name:'쇠부리 터',solids:[[-3.5,-2.6,4.2,1],[-3.5,2.6,4.2,1],[2,-4.5,1,2.2],[2,4.5,1,2.2]],props:[['barrel',-3.5,0],['scrap',0,-4.4],['switch',0,4.4]]},
  coils:{name:'석등 마당',solids:[[2.2,0,1.1,1.1],[.6,-2.8,1.1,1.1],[-2.6,-2.8,1.1,1.1],[-4.2,0,1.1,1.1],[-2.6,2.8,1.1,1.1],[.6,2.8,1.1,1.1]],props:[['barrel',-1,0],['scrap',-6.5,-4.5],['switch',-6.5,4.5]]},
  grid:{name:'솟대 숲',solids:[[-5,-2.4,.9,.9],[-1.5,-2.4,.9,.9],[2,-2.4,.9,.9],[-5,2.4,.9,.9],[-1.5,2.4,.9,.9],[2,2.4,.9,.9]],props:[['barrel',-3.3,0],['barrel',.3,0],['scrap',-6.8,4.6],['switch',4,-4.6]]},
  relay:{name:'행랑채 담',solids:[[-5,-3,2,1],[-5,3,2,1]],walls:[[-1,-6,4.6],[-1,1.4,4.6]],props:[['barrel',-5,0],['scrap',3,-4.4],['switch',3,4.4]]},
  pipes:{name:'얼음 도랑',solids:[[-2,-2.4,10,.8],[-2,2.4,10,.8]],props:[['barrel',-2,-4.5],['barrel',-2,4.5],['scrap',-6.8,0],['switch',-1,0]]},
  icebox:{name:'석빙고',walls:[[-4.5,-4,8],[1,-4,3],[1,1.2,3]],solids:[],props:[['barrel',-2,0],['scrap',-7,-4],['switch',4,4.4]]},
  vents:{name:'굴뚝 골목',solids:[[-3,0,1.2,1.2]],belts:[[0,-3.6,13,1.6,-1],[0,3.6,13,1.6,1]],props:[['barrel',-6,0],['scrap',1,0],['switch',-6.5,-1.8]]},
  core:{name:'도깨비 제단',solids:[[-1.5,0,2,2]],walls:[[-4.2,-2,4],[1.2,-2,4]],props:[['barrel',-1.5,-4.4],['barrel',-1.5,4.4],['scrap',-6.8,4.4],['switch',-6.8,-4.4]]},
  ring:{name:'맴도는 마당',solids:[[-6.6,0,1.2,3]],belts:[[-1,-3,10,1.4,1],[-1,3,10,1.4,-1]],props:[['barrel',-1,0],['scrap',3,0],['switch',-4,0]]},
  maze:{name:'도깨비불 미로',solids:[[-5,-2,1,4.4],[-2,2,1,4.4],[1.2,-2.4,1,3.6]],props:[['barrel',-3.5,-4],['barrel',-.4,4],['scrap',-6.8,4.6],['switch',3.5,4.2]]},
};
// 지역마다 나올 수 있는 모양: 전용 3개 + 공용 2개 (첫 방은 늘 광장, 정예는 기둥 숲, 보스는 광장)
export const REGION_SHAPES=[['containers','crane','dock','plaza','pillars'],['furnace','slag','smelter','breakwall','cross'],['coils','grid','relay','conveyor','lanes'],['pipes','icebox','vents','conveyor','pillars'],['core','ring','maze','breakwall','cross']];
// 지역마다 벽 색 (항만 강철 · 용광로 녹 · 발전소 청색 · 냉각 얼음 · 단전 보라)
export const REGION_WALL=[0x5a6878,0x6b4a3a,0x4a5a72,0x6f8ea6,0x4f4466];

// 부적 숫자 (여기만 고치면 됨)
export const BARREL_R=2.8,BARREL_DMG=45,BARREL_BOSS_DMG=30,SCRAP_HP=45,SCRAP_BOLTS=6,WALL_HP=30;
export const SWITCH_R=.95,SWITCH_COOL=7,SAW_SPEED=7,SAW_R=1.1,SAW_DMG=40,SAW_BITE=.2,BELT_PUSH=2.8;

// 장애물(벽·기둥·부서지는 벽·컨베이어) 양: 초반 방은 탁 트이게 두고 적을 더 많이, 뒤로 갈수록 장애물이 늘어남
// (챕터 1 초반부터 울타리가 많아 움직이기 방해된다는 의견). 1 = 설계도 그대로, .5 = 절반, 0 = 없음
export function clutterKeep(chapter,room){if(!(chapter>0))return room<3?0:room<5?.5:1;if(chapter===1)return room<2?.5:1;return 1;}
export const OPEN_ROOM_BONUS=2;   // 장애물이 하나도 없는 방(첫 방 빼고)엔 좀비 +2
// n개 중 keep 비율만큼 골고루 남기기 (앞에서부터 띄엄띄엄)
export const thin=(list,keep)=>keep>=1?list:keep<=0?[]:list.filter((_,i)=>Math.floor((i+1)*keep)>Math.floor(i*keep));
const scaleOf=a=>({xs:a.layout?.xScale||1,zs:a.layout?.zScale||1});

// 이번 방 모양 고르기: 같은 모양이 연달아 나오지 않게
export function pickRoomShape(a,room,c){
  if(room===0||c?.boss)return 'plaza';
  if(c?.elite)return 'pillars';
  const reg=Math.min(REGION_SHAPES.length-1,runRegion(a.run)),pool=REGION_SHAPES[reg].filter(k=>k!==a.run?.shape);
  return pool[Math.floor(a.random()*pool.length)]||'plaza';
}

// 방 모양 적용: 벽·부적을 새로 깔고 플레이어를 입구에 세움
// 등장 자리 보호: 방에 들어서자마자 스위치를 밟거나 드럼통이 터지지 않게, 등장 자리(오른쪽 가운데) 둘레 SPAWN_SAFE 안의
// 스위치·폭발 드럼통은 가운데 쪽으로 밀어냄
export const SPAWN_X=0,SPAWN_SAFE=2.6;   // 2026-11-28 사용자 요청: 첫 방은 화면 정중앙에서 시작 (예전 6.6 = 아래쪽 끝)
export function awayFromSpawn(x,z,sx){const d=Math.hypot(x-sx,z);if(d>=SPAWN_SAFE)return [x,z];
  const need=Math.sqrt(Math.max(0,SPAWN_SAFE*SPAWN_SAFE-z*z));return [sx-need-.1,z];}
// 새 방의 벽·소품에 몸이 끼면 가장 가까운 빈 곳으로 살짝 옮김
function freeSpot(a,p,r=.55){
  const hit=(x,z)=>a.blocks.some(b=>b.alive!==false&&Math.abs(x-b.x)<(b.w||1)/2+r&&Math.abs(z-b.z)<(b.d||1)/2+r);
  const {xs,zs}=scaleOf(a),lim=8.3*xs,limZ=6.3*zs;
  const cx=Math.max(-lim,Math.min(lim,p.x)),cz=Math.max(-limZ,Math.min(limZ,p.z));
  if(!hit(cx,cz)){p.x=cx;p.z=cz;return;}
  for(let d=.5;d<12;d+=.5)for(let k=0;k<16;k++){const t=k/16*Math.PI*2,x=cx+Math.sin(t)*d,z=cz+Math.cos(t)*d;if(Math.abs(x)<lim&&Math.abs(z)<limZ&&!hit(x,z)){p.x=x;p.z=z;return;}}
}
export function applyRoomShape(a,key){
  const S=ROOM_SHAPES[key]||ROOM_SHAPES.plaza,{xs,zs}=scaleOf(a),P=([x,z])=>[x*xs,z*zs];
  a.blocks=[];a.collapseQueue=[];const keep=clutterKeep(a.run.chapter||0,a.run.room||0);
  if(!(TEST.calm||!FIELD_GIMMICKS))for(const [x,z,w,d] of thin(S.solids,keep))a.blocks.push({x:x*xs,z:z*zs,y:.8,w:w*xs,h:1.6,d:d*zs,hp:1e9,maxHp:1e9,solid:true,partCount:0,wobble:0,flash:0,color:REGION_WALL[runRegion(a.run)]??0x5a6878,alive:true});
  if(!(TEST.calm||!FIELD_GIMMICKS))for(const [x,z,len] of thin(S.walls||[],keep)){const n=Math.round(len*zs/.95);for(let i=0;i<n;i++)a.blocks.push(prop('wall',x*xs,z*zs+i*.95));}
  const room3d={shape:key,switches:[],belts:[],saws:[],wallSaws:(TEST.calm||!FIELD_GIMMICKS)?placeWallSaws(0,-1,xs,zs):placeWallSaws(a.run.chapter||0,a.run.room||0,xs,zs),sawT:0};
  const sx=(isRoad(a)?ROAD.start:SPAWN_X)*xs;   // 돌파길: 구간 아래쪽에서 출발
  if(!(TEST.calm||!FIELD_GIMMICKS))for(const [k,x,z] of S.props){let [px,pz]=P([x,z]);if(k==='switch'||k==='barrel')[px,pz]=awayFromSpawn(px,pz,sx);if(k==='switch')room3d.switches.push({x:px,z:pz,cool:1.5});else a.blocks.push(prop(k,px,pz));}
  if(!(TEST.calm||!FIELD_GIMMICKS))for(const [x,z,len,w,dir] of keep<1?[]:S.belts||[])room3d.belts.push({x:x*xs,z:z*zs,len:len*xs,w:w*zs,dir});
  a.run.room3d=room3d;a.run.shape=key;
  const p=a.fighters[0];if(p){/* 2026-11-28: 판이 끝난 자리에서 다음 방 시작 (첫 방만 출발점) */const keep=(a.run.room||0)>0&&Number.isFinite(p.x);if(!keep){p.x=sx;p.z=0;p.angle=-Math.PI/2;}freeSpot(a,p);p.knockX=p.knockZ=0;}
  a.event('roomShape',S.name,{owner:0,shape:key});
}
function prop(kind,x,z){
  const base={x,z,y:.6,w:.9,h:1.2,d:.9,wobble:0,flash:0,alive:true,prop:kind,partCount:0,color:0xffd264};
  if(kind==='barrel')return {...base,hp:1,maxHp:1,mesh:'prop-barrel'};
  if(kind==='scrap')return {...base,w:1.2,d:1.2,hp:SCRAP_HP,maxHp:SCRAP_HP,mesh:'prop-scrap'};
  return {...base,w:.88,d:.9,hp:WALL_HP,maxHp:WALL_HP,mesh:'block0'};
}

// 맞힐 수 있는 적: 착지한 좀비 + 싸우는 중인 정예·보스
function foes(a){const out=[];for(const g of a.horde?.grunts||[])if(!g.dead&&g.landed)out.push(g);const e=a.fighters[1];if(a.run?.eliteArmed&&e&&e.respawn<=0)out.push(e);return out;}
function hitFoe(a,t,dmg,dx,dz,knock,src='melee'){if(t.grunt)return hurtGrunt(a,t,dmg,dx||.01,dz,knock,true);const l=Math.hypot(dx,dz)||1;return a.damage(t,dmg,0,dx/l,dz/l,true,false,'normal',src);}

// 부적이 부서질 때 (core.js breakBlock이 부름). true면 기본 처리(재료 떨어뜨리기)를 건너뜀
export function propBreak(a,b,owner){
  if(b.prop==='barrel'){
    a.effects.push({type:'shockRing',x:b.x,z:b.z,y:.3,life:.45,max:.45,big:true},{type:'fxBlast',x:b.x,z:b.z,y:.6,lv:2,life:.55,max:.55});
    a.burst(b.x,b.z,0xff8a2a,28);a.burst(b.x,b.z,0xffe070,16);a.shake=Math.max(a.shake,.4);a.hitstop=Math.max(a.hitstop||0,.07);
    bolts(a,b.x,1,b.z,0,0,4);
    for(const t of foes(a)){const dx=t.x-b.x,dz=t.z-b.z;if(Math.hypot(dx,dz)<BARREL_R+(t.grunt?0:.6))hitFoe(a,t,t.grunt?BARREL_DMG:BARREL_BOSS_DMG,dx,dz,10,'blast');}
    for(const o of a.blocks)if(o!==b&&o.alive&&o.prop==='barrel'&&Math.hypot(o.x-b.x,o.z-b.z)<BARREL_R)a.collapseQueue.push({delay:.14,block:o,owner,chain:{remaining:0,seen:new Set()}});
    a.event('barrelBoom','',{owner:0,x:b.x,y:1.6,z:b.z});return true;
  }
  if(b.prop==='scrap'){bolts(a,b.x,1,b.z,0,0,8);loot(a,b.x,b.z,SCRAP_BOLTS);a.burst(b.x,b.z,0xf2c230,18);a.event('scrapBreak',`엽전 +${SCRAP_BOLTS}`,{owner:0,x:b.x,y:2,z:b.z});return true;}
  if(b.prop==='coil')return coilBreak(a,b);
  if(b.prop==='wall'){bolts(a,b.x,1,b.z,0,0,3);a.shake=Math.max(a.shake,.12);a.event('blockBreak','',{owner});return true;}
  return false;
}

// 매 프레임: 스위치·칼바람·컨베이어
export function updateRoom(a,dt){
  const R=a.run?.room3d;if(!R)return;const p=a.fighters[0],{xs}=scaleOf(a),fight=a.run.phase==='fight';
  for(const s of R.switches){s.cool=Math.max(0,s.cool-dt);s.press=Math.max(0,(s.press||0)-dt);
    if(fight&&s.cool<=0&&p&&p.respawn<=0&&Math.hypot(p.x-s.x,p.z-s.z)<SWITCH_R){s.cool=SWITCH_COOL;s.press=.4;
      const bx=8.6*xs;for(const side of [-1,1]){const x=side<0?-bx:bx,z=s.z+side*1.6;R.saws.push({x,z,vx:-side*SAW_SPEED,hit:[],bite:0,trail:0,age:0});a.effects.push({type:'shockRing',x,z,y:.5,life:.3,max:.3});a.burst(x,z,0xffc040,10);}
      a.shake=Math.max(a.shake,.15);a.event('sawSwitch','칼바람 작동!',{owner:0,x:s.x,y:1.6,z:s.z});}}
  for(const w of R.saws){w.age=(w.age||0)+dt;w.x+=w.vx*dt;w.spin=(w.spin||0)+dt*20;w.bite=Math.max(0,(w.bite||0)-dt);
    // 바닥을 긁으며 튀는 불티 (계속)
    w.trail=(w.trail||0)-dt;if(w.trail<=0){w.trail=.07;a.burst(w.x-Math.sign(w.vx)*.5,w.z,0xffb030,2);}
    for(const t of foes(a)){const id=t.id??t.uid;if(w.hit.includes(id))continue;if(Math.hypot(t.x-w.x,t.z-w.z)<SAW_R+(t.grunt?.3:.7)){w.hit.push(id);sawBite(a,w,t);hitFoe(a,t,SAW_DMG,w.vx,t.z-w.z,6);a.event('sawHit','',{owner:0});}}}
  R.saws=R.saws.filter(w=>Math.abs(w.x)<9.6*xs);
  if(fight)updateWallSaws(a,R,dt,foes,hitFoe);
  for(const b of R.belts){const inside=u=>Math.abs(u.x-b.x)<b.len/2&&Math.abs(u.z-b.z)<b.w/2;
    if(p&&p.respawn<=0&&!(p.lungeTimer>0)&&inside(p))p.x+=b.dir*BELT_PUSH*dt;
    for(const g of a.horde?.grunts||[])if(!g.dead&&g.landed&&inside(g))g.x+=b.dir*BELT_PUSH*1.2*dt;}
}

// 칼바람이 적을 벨 때: 칼바람이 커지며 번쩍, 쇠 불꽃이 튀고, 충격 고리, 화면 흔들림과 잠깐 멈춤, 처음 한 번은 「칼바람 베기!」 글자
function sawBite(a,w,t){w.bite=SAW_BITE;
  a.burst(t.x,t.z,0xffb03a,12);a.burst(t.x,t.z,0xfff0c0,6);
  a.effects.push({type:'shockRing',x:t.x,z:t.z,y:.4,life:.3,max:.3});
  a.shake=Math.max(a.shake,.2);a.hitstop=Math.max(a.hitstop||0,.06);
  if(!w.told){w.told=true;a.event('fuseCue','칼바람 베기!',{owner:0,cue:'saw',x:t.x,y:3,z:t.z});}
}

// 그리기 (render.js가 부름): 스위치 받침, 칼바람, 컨베이어 띠
export function drawRoom(r,a){
  drawRule(r,a);const R=a.run?.room3d;if(!R)return;
  for(const b of R.belts){r.draw('prop-belt',b.x,.1,b.z,0,[b.len,1,b.w]);const n=Math.floor(b.len/1.6),off=((r.clock*BELT_PUSH*b.dir)%1.6+1.6)%1.6;
    for(let i=0;i<n;i++){const x=b.x-b.len/2+((i*1.6+off)%b.len);r.draw('prop-chevron',x,.16,b.z,b.dir>0?Math.PI/2:-Math.PI/2,[1,1,b.w/1.8]);}}
  for(const s of R.switches)drawSwitch(r,s);
  drawWallSaws(r,R);
  for(const w of R.saws){const b=(w.bite||0)/SAW_BITE,sc=1+.35*b,back=Math.sign(w.vx)||1;
    r.draw('fx-saw-light',w.x-back*.6,.6,w.z,w.spin-.6,[.95,1,.95],.6,0,.35); // 잔상: 빠르게 미끄러지는 느낌
    const grow=sawGrow(w.age||0);r.draw('fx-saw-light',w.x,.6,w.z,w.spin,[sc*grow,1,sc*grow],1.4+2.6*b+(1-grow)*2);}
}

// 칼바람 스위치 그리기: 둘레 톱니 12개가 식는 동안 하나씩 켜지며 맞춰지고, 다 맞춰지면 톱니바퀴가 돌며 빛남.
// 밟으면 버튼이 눌리며 빠르게 돌고(press), 막 다 맞춰진 순간엔 크게 한 번 번쩍
export const SWITCH_TEETH=12;
export function switchTeeth(s){return s.cool<=0?SWITCH_TEETH:Math.floor((1-s.cool/SWITCH_COOL)*SWITCH_TEETH);}
function drawSwitch(r,s){
  const ready=s.cool<=0,lit=switchTeeth(s),glow=ready?.25+.2*Math.sin(r.clock*6):0;
  if(ready&&!s.wasReady)s.flash=.35;s.wasReady=ready;s.flash=Math.max(0,(s.flash||0)-1/60);
  const turn=ready?r.clock*.8:0;
  r.draw('prop-switch',s.x,.1,s.z,0,1,glow*.5);
  for(let i=0;i<SWITCH_TEETH;i++){const a=turn+i*Math.PI*2/SWITCH_TEETH,on=i<lit;
    r.draw(on?'prop-switch-tooth':'prop-switch-tooth-dim',s.x+Math.cos(a)*.68,.2,s.z+Math.sin(a)*.68,-a,1,on?(ready?glow:.1)+s.flash*2:0);}
  const spin=s.press>0?r.clock*16:ready?-r.clock*1.6:0,pop=1+s.flash*.5;
  r.draw(ready?'prop-switch-on':'prop-switch-off',s.x,s.press>0?.16:.22,s.z,spin,pop,ready?glow+s.flash*2:0);
}
// 칼바람이 벽에서 나올 때 크기: 0 → 살짝 크게 → 1 (0.25초)
export function sawGrow(age){const t=Math.min(1,age/.25);return t<1?Math.min(1.15,t*1.15+Math.sin(t*Math.PI)*.15):1;}
