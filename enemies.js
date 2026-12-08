import {bossShotPop,SHOT_LOOK} from './boss-shots.js';
/* 2026-12-04 사용자 요청: 지붕 위 돌팔매 좀비 — 길 양옆 지붕에 앉아 다가오지 않고 계속 던짐. 주인공이 멀리 지나가 버리면(leave초) 길로 뛰어내려 보통 돌팔매가 됨(방을 깰 수 있게)
   chance 길 방에서 돌팔매가 지붕에 나올 확률 · z 길 가운데서 지붕 자리(×zScale) · range 던지는 거리 · lob 돌이 더 느리고 큼 */
export const ROOF_SHOOTER={chance:.45,z:6.5,range:12.5,leaveGap:3,leave:3,ahead:[9,15],cool:1.15};   // 2026-12-05 사용자 「관문 지나자마자 바로 옆 지붕에서 던져서 거기 머물게 됨 → 위쪽에서 등장」: ahead 2~8 → 9~15칸 위
// 적 종류 (로그라이트 1단계): 좀비(근접) · 돌팔매 좀비 · 풍선 좀비 · 돌진 좀비 · 그물 좀비
// 모든 공격은 예고가 먼저 보이고(조준선 · 빨간 원 · 돌진 선), 그걸 보고 피할 수 있어야 함.
// 2026-12-04 사용자 요청 '일반 좀비가 너무 빠름 → 30% 느리게, 종류마다 빠르기 다르게': 일반 2.4→1.7(느릿느릿), 풍선 3.0(뛰어옴), 땅굴 2.6, 보따리 2.3(도망, 주인공 3.2보다 느림),
//   돌팔매 1.5·그물 1.6·약초 1.4(뒤에서 버팀), 돌진 1.3(걸을 땐 굼뜨고 돌진은 그대로 빠름). 변형: 날쌘 ×1.6, 꼬마 ×1.5, 덩치 ×.8
// 숫자만 바꾸면 난이도가 바뀝니다. hp는 그 방 좀비 체력의 배수, speed는 초당 이동 거리(플레이어 약 2.8).
import {hurtGrunt,killGrunt} from './horde.js';
import {fireNet} from './net-trap.js';
import {foeK,newKindStep} from './foe-variants.js';
export const KINDS={
 grunt:{name:'좀비',hp:1.5,speed:1.63,scale:1},   // 2026-12-04 활을 쓰니 다시 20% 빠르게 (1.36 → 1.63)
 //   // 2026-12-04 사용자 요청: 일반 좀비 20% 더 느리게 (1.7 → 1.36, 걸음은 움직인 거리로 돌아 미끄러지지 않음)
 // 돌팔매 좀비: range 안에 들면 멈춰서 aim초 조준선 → 총알 1발. keep보다 가까우면 뒤로 물러남. 동시에 조준하는 수 maxAim
 shooter:{name:'돌팔매 좀비',hp:1.5,speed:1.5,scale:1,range:6.5,keep:3.4,aim:.65,cool:1.6,maxAim:3,shot:{speed:4.2,dmg:11,r:.3}},
 // 풍선 좀비: trigger 거리까지 달려와 fuse초 깜빡인 뒤 radius 안을 폭발. 먼저 베면 그 자리에서 터져 주변 적만 다침
 bomber:{name:'풍선 좀비',hp:.55,speed:3.0,scale:.85,trigger:1.9,fuse:.85,radius:2.3,dmg:15,blastHurt:22},
 // 돌진 좀비: range 안에서 windup초 빨간 선 → dashSpeed로 dashTime초 돌진. 벽에 박으면 stun초 멍함
 // 보따리 좀비: 플레이어에게서 도망다님. escape초 안에 못 잡으면 땅속으로 사라짐. 잡으면 기운 구슬(=즉시 각성)
 carrier:{name:'보따리 좀비',hp:1.3,speed:2.3,scale:.95,escape:9},
 // 그물 좀비: range 안에서 플레이어 발밑에 노란 원(aim초, 처음 track 비율 동안은 따라옴) → 그물. 원 안이면 묶임(net-trap.js). 맞으면 조준 취소
 netter:{name:'그물 좀비',hp:1,speed:1.6,scale:.95,range:7,keep:4,aim:.55,track:.5,cool:2.6},
 // 약초 좀비·땅굴 좀비 (foe-variants.js 행동). 약초 좀비: keep~far 거리에서 맴돌다 every초마다 range 안 다친 적 하나를 heal 비율만큼 고침
 // 땅굴 좀비: 땅속으로 under초 다가와 rise초 빨간 원 → 튀어나오며 반경 r 안 dmg, 그다음 up초 동안 땅 위(이때만 맞음)
 medic:{name:'약초 좀비',hp:1.3,speed:1.4,scale:.95,keep:5,far:8,every:4,range:6.5,heal:.3},
 mole:{name:'땅굴 좀비',hp:1.6,speed:2.6,scale:1.05,under:2.3,rise:.85,up:2.6,r:1.5,dmg:13},
 // ── 챕터 2 대숲길 전용 (2026-12-04 사용자 요청: 챕터마다 특색 있는 공격) ──
 // 불항아리 좀비: range 안에서 aim초 항아리를 치켜들고 → 주인공 발밑에 빨간 원(fly초 날아감) → 쾅(dmg) + 그 자리 불바다(foe-variants.js FIRE). 불은 좀비도 태움
 firepot:{name:'불항아리 좀비',hp:1.3,speed:1.5,scale:1,range:6.5,keep:3.6,aim:.55,fly:.95,r:1.45,dmg:9,cool:3.4},
 // 죽창 좀비: range 안에서 windup초 창을 겨눔(초록 줄) → 일직선으로 쭉 찌름(dashSpeed×dashTime 거리, reach 안이면 dmg). 빗나가면 잠깐 휘청
 spear:{name:'죽창 좀비',hp:1.4,speed:1.6,scale:1.05,range:3.8,windup:.7,dashSpeed:12,dashTime:.22,reach:1.9,dmg:13,stun:0,cool:2.3,thrust:true},
 // ── 챕터 3 도깨비 궁궐 전용 (2026-12-04) ──
 // 도깨비불 좀비: 멀찍이(keep~range) 맴돌다 aim초 방울을 흔들고 → 도깨비불 orbs개를 띄움. 도깨비불은 천천히 쫓아옴(주인공보다 느림), 베거나 대시로 끔
 wisp:{name:'도깨비불 좀비',hp:1.2,speed:1.5,scale:1,range:7,keep:4.2,aim:.7,cool:4.6,orbs:2,orb:{speed:2.1,turn:1.7,life:5.5,dmg:8,r:.5}},
 // 탈 좀비: 다가오다 cool이 차면 vanish초 연기 → hide초 사라짐(못 벰) → 주인공 등 뒤에 나타나 windup초 팔 번쩍(빨간 표시) → 내려침(reach 안 dmg). 빗나가면 휘청
 spitter:{name:'독침 좀비',hp:1.2,speed:1.5,scale:1,range:6.5,keep:3.8,aim:.6,fly:.8,r:1.5,dmg:6,cool:3.8},
 fog:{name:'안개 좀비',hp:1.1,speed:2.0,scale:1,show:3.4,windup:.42,leap:.24,leapSpeed:10,reach:1.6,dmg:11,cool:2.6},
 archer:{name:'궁수 좀비',hp:1.1,speed:1.5,scale:1,range:8,keep:5,aim:.8,fly:1.15,arrows:5,spread:2.4,r:.95,dmg:6,cool:4.4},
 cannon:{name:'화포 좀비',hp:1.8,speed:1.1,scale:1.1,range:10,keep:6.5,aim:1.1,fly:1.6,r:2.6,dmg:20,cool:6.5},
 mask:{name:'탈 좀비',hp:1.3,speed:1.7,scale:1,range:6.5,vanish:.45,hide:.9,windup:.6,reach:1.8,dmg:12,cool:4.2},
 // 바위 굴리는 좀비 (2026-12-04 사용자 요청: 굴려서 피하게 만드는 좀비): range 안에서 aim초 바위를 머리 위로 들고 바닥에 빨간 길 → 그 길로 바위를 굴림.
 //   바위는 주인공을 치면 dmg + 크게 밀림, 길 위 다른 좀비도 깔아뭉갬(crush) → 잘 피하면 좀비 떼를 바위로 쓸 수 있음. 동시에 굴러가는 바위 maxN개
 roller:{name:'바위 굴리는 좀비',hp:1.5,speed:1.45,scale:1.05,range:8.5,keep:4.5,aim:.95,track:.45,cool:3.8,maxN:2,burst:2,aim2:.5,spread:.3,rock:{speed:6.2,r:.78,dmg:11,knock:9,life:3.4,crush:22,lane:12}},   /* 2026-12-06 난이도 곡선: 바위 좀비가 처음 나오는 방마다 피해가 튐 → dmg 14→11 · crush 34→22 */
 // 낫 던지는 좀비 (2026-12-04): 낫을 치켜들었다가(aim) 던짐 → 낫은 out칸까지 날아가 잠깐 멈췄다가 주인공 위치와 상관없이 던진 좀비에게 되돌아옴 (갈 때·올 때 한 번씩 맞을 수 있음). 낫이 돌아오기 전엔 또 못 던짐
 sickler:{name:'낫 던지는 좀비',hp:1.3,speed:1.55,scale:1,range:7.5,keep:4,aim:.6,cool:2.6,sickle:{speed:9,back:8.5,out:8.5,hang:.25,r:.42,dmg:9,knock:3.5,life:6}},
 // 통나무 굴리는 좀비 (2026-12-04): 바위보다 느리지만 아주 넓은 통나무(w=반 길이)를 굴림 → 길 끝으로 돌아서 피해야 함. 좀비도 깔림
 logger:{name:'통나무 굴리는 좀비',hp:1.7,speed:1.3,scale:1.1,range:8,keep:4.5,aim:1.15,track:.5,cool:5.2,maxN:1,rock:{speed:4.3,r:.45,w:1.9,dmg:12,knock:8,life:4.2,crush:30,lane:12}},
 charger:{name:'돌진 좀비',hp:2.4,speed:1.3,scale:1.22,range:7,windup:.8,dashSpeed:11,dashTime:.65,dmg:14,stun:1.4,cool:2.2},
};
// 보스 탄막: 보스방에서 몇 초마다 둥글게 퍼지는 총알
export const BOSS_RING={every:5.2,rageEvery:3.2,count:10,rageCount:12,shot:{speed:2.8,dmg:8,r:.42,life:7,big:true}};

const solid=(a,x,z,r=.2)=>a.blocks.some(b=>b.alive&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
const by=a=>a.fighters.length>1?1:-1;
const turnTo=(from,to,step)=>{let d=((to-from+Math.PI*3)%(Math.PI*2))-Math.PI;return from+Math.max(-step,Math.min(step,d));};

// 총알 발사 / 이동 / 맞음
export function fire(a,x,z,ang,S){const s=a.shots||(a.shots=[]);if(s.length>=90)s.shift();s.push({x:x+Math.sin(ang)*.7,z:z+Math.cos(ang)*.7,vx:Math.sin(ang)*S.speed,vz:Math.cos(ang)*S.speed,life:S.life||4,dmg:S.dmg,r:S.r||.3,big:!!S.big,look:S.look,slow:S.slow||0});}
export function updateShots(a,dt){tickRocks(a,dt);tickSickles(a,dt);const s=a.shots;if(!s||!s.length)return;const p=a.fighters[0],L=a.layout||{},bx=9.6*(L.xScale||1),bz=7.7*(L.zScale||1);for(const b of s){b.life-=dt;b.x+=b.vx*dt;b.z+=b.vz*dt;if(Math.abs(b.x)>bx||Math.abs(b.z)>bz){b.life=0;continue;}if(solid(a,b.x,b.z,.05)){b.life=0;a.burst(b.x,b.z,0xff7a4a,4);if(b.look)bossShotPop(a,b);continue;}if(p.respawn<=0&&p.y<1.2&&Math.hypot(p.x-b.x,p.z-b.z)<b.r+.45){if(p.inv>0){a.dashGraze?.(p);continue;}b.life=0;if(b.look)bossShotPop(a,b);if(b.slow){p.slow=Math.max(p.slow||0,b.slow);const L=SHOT_LOOK[b.look];if(L?.name)a.event('bossMove',L.name,{owner:0,x:p.x,y:2.6,z:p.z});}if(a.damage(p,b.dmg,by(a),b.vx,b.vz,false,false,'warning')){const l=Math.hypot(b.vx,b.vz)||1;p.knockX+=b.vx/l*2.5;p.knockZ+=b.vz/l*2.5;a.effects.push({type:'impact',x:p.x,z:p.z,y:1,heavy:false,life:.2,max:.2});a.event('shotHit','',{owner:0});}continue;}if(allyHit(a,b.x,b.z,b.r,b.dmg,b.vx,b.vz)){b.life=0;if(b.look)bossShotPop(a,b);}}a.shots=s.filter(b=>b.life>0);}

// 풍선 좀비 폭발. fused=true: 스스로 터짐(플레이어도 다침) / false: 먼저 베여서 터짐(주변 적만 다침)
export function bomberBlast(a,g,fused){if(g.exploded)return;g.exploded=true;const K=foeK(g),R=fused?K.radius:K.radius*.85;a.effects.push({type:'shockRing',x:g.x,z:g.z,y:.25,life:.4,max:.4,big:true});a.effects.push({type:'impact',x:g.x,z:g.z,y:.8,heavy:true,life:.3,max:.3});if(K.frost){a.burst(g.x,g.z,0x9fe8ff,26);a.burst(g.x,g.z,0xffffff,12);}else{a.burst(g.x,g.z,0xff5a2a,22);a.burst(g.x,g.z,0xffe08a,14);}a.shake=Math.max(a.shake,.25);a.event('bomberBlast','',{owner:0,x:g.x,z:g.z});const p=a.fighters[0];if(fused&&p.respawn<=0&&p.y<1){const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz);if(d<R&&a.damage(p,K.dmg,by(a),dx||.01,dz,true,false,'warning')){const l=d||1;p.knockX+=dx/l*8;p.knockZ+=dz/l*8;if(K.frost){p.frostT=K.frost;a.event('frosted','얼었어요! 잠깐 느려짐',{owner:0,x:p.x,y:2.4,z:p.z});}}}for(const o of a.horde.grunts)if(o!==g&&!o.dead&&o.landed){const dx=o.x-g.x,dz=o.z-g.z;if(Math.hypot(dx,dz)<R)hurtGrunt(a,o,K.blastHurt,dx||.01,dz,7,true);}if(!g.dead)killGrunt(a,g,0,0,true);}

// 종류별 행동. 이동 방향 [x,z]를 돌려줌 (null이면 기본 근접 좀비 행동)
// 2026-12-05 사용자 「굴러가는 바위에 좀비가 맞아 다 사라짐 → 좀비는 안 맞게」. 되살리려면 true
export const ROCK_CRUSH=false;
export const ROLL_FIRST={range:18,aim:.45};
export function kindStep(a,g,p,dt){const K=foeK(g);if(!KINDS[g.kind]||g.kind==='grunt')return null;if(g.kind==='medic'||g.kind==='mole'||g.kind==='firepot'||g.kind==='wisp'||g.kind==='mask'||g.kind==='spitter'||g.kind==='fog'||g.kind==='archer'||g.kind==='cannon')return newKindStep(a,g,p,dt,turnTo);const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1,alive=p.respawn<=0&&p.hp>0;
 if(g.kind==='sickler'){
  if(g.sAim>0){g.sAim-=dt;if(alive)g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);if(g.sAim<=0){g.sAim=0;throwSickle(a,g,K,p);g.cool=K.cool+a.random()*1.2;}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&!g.sickle&&d<K.range&&d>2.2&&throwTurn(a)){g.sAim=K.aim;a.event('sicklerAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range-1)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.6,-dz/d*.6];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.45*side,-dx/d*.45*side];}
 if(g.kind==='roller'||g.kind==='logger'){
  if(g.rollAim>0){g.rollAim-=dt;if(g.rollAim>K.aim*(1-K.track)&&alive)g.aimAng=turnTo(g.aimAng,Math.atan2(dx,dz),dt*4);g.angle=g.aimAng;if(g.rollAim<=0){g.rollAim=0;rollRock(a,g,K);g.rollLeft=(g.rollLeft??(K.burst||1))-1;if(g.rollLeft>0&&alive){g.rollAim=K.aim2;g.aimAng=Math.atan2(dx,dz)+(a.random()<.5?-1:1)*K.spread;a.event('rollerAim','',{x:g.x,z:g.z});}else{g.rollLeft=undefined;g.cool=K.cool+a.random()*1.4;}}return [0,0];}   /* 2026-12-05 사용자 「돌 굴리는 횟수가 적어, 2개씩」: burst 2 — 첫 바위 뒤 aim2초 만에 살짝 옆(spread)으로 한 개 더 → 옆으로 피하면 두 번째에 걸림 */
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  /* 2026-12-05 사용자 「바위 좀비는 나오자마자 바위를 들어 바로 굴려야」: 첫 바위는 먼 거리(firstRange)·차례 제한 없이 짧게 겨눠 바로 굴림 */const first=!g.rolled&&g.kind==='roller';
  if((first||g.cool<=0)&&d<(first?ROLL_FIRST.range:K.range)&&d>2.6&&(first||(a.rocks||[]).filter(q=>q.owner?.kind===g.kind).length+a.horde.grunts.filter(o=>o.kind===g.kind&&o.rollAim>0).length<K.maxN&&throwTurn(a))){g.rolled=true;g.rollAim=first?ROLL_FIRST.aim:K.aim;g.aimAng=Math.atan2(dx,dz);a.event('rollerAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range-1)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.6,-dz/d*.6];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.4*side,-dx/d*.4*side];}
 if(g.kind==='shooter'){
  if(g.tiler){if(alive)g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);return [0,0];}   /* 2026-12-06 기왓장 좀비(run-rules.js TILER): 돌은 안 던지고 기왓장만 — 던지기는 run-rules가 맡음 */
  if(g.aim>0){g.aim-=dt;if(g.aim>K.aim*.35&&alive)g.aimAng=turnTo(g.aimAng,Math.atan2(dx,dz),dt*5);g.angle=g.aimAng;if(g.aim<=0){g.aim=0;for(const o of K.spread||[0]){fire(a,g.x,g.z,g.aimAng+o,K.shot);a.shots[a.shots.length-1].stone=true;}g.cool=K.cool+a.random()*.8;a.event('shooterFire','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);const RS=ROOF_SHOOTER;
  if(g.cool<=0&&d<(g.roof?RS.range:K.range+1.2)&&(a.horde.aiming||0)<K.maxAim+(g.roof?1:0)){a.horde.aiming=(a.horde.aiming||0)+1;g.aim=K.aim;g.aimAng=Math.atan2(dx,dz);if(g.roof)g.cool=0;a.event('shooterAim','',{x:g.x,z:g.z});return [0,0];}
  if(g.roof){if(g.cool>0&&g.cool>K.cool*RS.cool)g.cool=K.cool*RS.cool;g.roofFar=d>RS.range-RS.leaveGap?(g.roofFar||0)+dt:0;/* 2026-12-05 멀어지면(9.5칸+) 3초 뒤 뛰어내림 — 지나쳐 온 지붕 좀비가 남아 방이 안 끝나던 것 */if(g.roofFar>RS.leave)roofJump(a,g);return [0,0];}   /* 지붕 위: 그 자리에 앉아서 던지기만 */
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.85,-dz/d*.85];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.35*side,-dx/d*.35*side];}
 if(g.kind==='bomber'){if(g.fuse>0||!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*9);if(d<K.trigger){g.fuse=K.fuse;a.event('bomberFuse','',{x:g.x,z:g.z});return [0,0];}return [dx/d,dz/d];}
 if(g.kind==='carrier'){g.age=(g.age||0)+dt;if(g.age>=K.escape+(a.carrierBonus||0)){carrierEscape(a,g);return [0,0];}const L=a.layout||{},bx=8.4*(L.xScale||1),bz=6.4*(L.zScale||1);let vx=-dx/d,vz=-dz/d;if(g.x>bx-1.8)vx-=1.4;if(g.x<-bx+1.8)vx+=1.4;if(g.z>bz-1.8)vz-=1.4;if(g.z<-bz+1.8)vz+=1.4;const side=g.side||(g.side=a.random()<.5?-1:1);vx+=dz/d*.45*side;vz+=-dx/d*.45*side;const l=Math.hypot(vx,vz)||1;g.angle=turnTo(g.angle,Math.atan2(vx,vz),dt*8);return d>7?[vx/l*.4,vz/l*.4]:[vx/l,vz/l];}
 if(g.kind==='netter'){const n=g.net;if(g.fired>0)g.fired-=dt;
  if(n){n.t-=dt;if(n.t>K.aim*(1-K.track)&&alive){const k=Math.min(1,dt*7);n.x+=(p.x-n.x)*k;n.z+=(p.z-n.z)*k;}g.angle=turnTo(g.angle,Math.atan2(n.x-g.x,n.z-g.z),dt*8);if(n.t<=0){g.net=null;g.cool=K.cool+a.random()*1.2;fireNet(a,g,n.x,n.z);}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*6);
  if(g.cool<=0&&d<K.range&&!(a.horde.netAiming>0)&&!(p.netted>0)&&!(p.netImmune>0)){a.horde.netAiming=1;g.net={x:p.x,z:p.z,t:K.aim};a.event('netAim','',{x:g.x,z:g.z});return [0,0];}
  if(d>K.range)return [dx/d,dz/d];if(d<K.keep)return [-dx/d*.8,-dz/d*.8];const side=g.side||(g.side=a.random()<.5?-1:1);return [dz/d*.4*side,-dx/d*.4*side];}
 if(g.kind==='charger'||g.kind==='spear'){
  if(g.dashT>0){g.dashT-=dt;g.knockX=Math.sin(g.dashAng)*K.dashSpeed;g.knockZ=Math.cos(g.dashAng)*K.dashSpeed;if(!g.hitDone&&alive&&d<(K.reach||1.3)&&p.y<1){g.hitDone=true;if(a.damage(p,K.dmg,by(a),dx||.01,dz,true,false,'warning')){p.knockX+=Math.sin(g.dashAng)*7;p.knockZ+=Math.cos(g.dashAng)*7;}}if(g.dashT<=0){g.knockX*=.2;g.knockZ*=.2;g.cool=K.cool;if(K.thrust&&!g.hitDone){g.stagger=Math.max(g.stagger||0,.7);a.event('foeWhiff','휘청!',{owner:0,x:g.x,y:2.2,z:g.z});}if(K.twin&&!g.twinDone&&alive){g.twinDone=true;g.charge=.42;g.dashAng=Math.atan2(dx,dz);g.cool=0;}else g.twinDone=false;}return [0,0];}
  if(g.charge>0){g.charge-=dt;if(g.charge>K.windup*.45&&alive)g.dashAng=turnTo(g.dashAng,Math.atan2(dx,dz),dt*3.5);g.angle=g.dashAng;if(g.charge<=0){g.charge=0;g.dashT=K.dashTime;g.hitDone=false;a.event('chargerDash','',{x:g.x,z:g.z});}return [0,0];}
  if(!alive)return [0,0];g.angle=turnTo(g.angle,Math.atan2(dx,dz),dt*5);if(g.cool<=0&&d<K.range){g.charge=K.windup;g.dashAng=Math.atan2(dx,dz);a.event('chargerPrep','',{x:g.x,z:g.z});return [0,0];}return d>1.6?[dx/d,dz/d]:[0,0];}
 return null;}

// 보따리 좀비가 도망침: 땅속으로 사라짐(기운 구슬 없음). 방은 계속 진행되도록 처치 수에 넣음
export function carrierEscape(a,g){g.dead=true;g.hp=0;a.horde.kills++;a.effects.push({type:'smoke',x:g.x,z:g.z,y:.5,life:.8,max:.8,puffs:[0,1,2,3].map(i=>({a:i*1.57,d:.4,s:.9}))});a.burst(g.x,g.z,0x9fe8ff,12);a.event('carrierEscape','보따리 좀비가 도망쳤어요…',{owner:0,x:g.x,y:2,z:g.z});}
// 돌진 중 벽에 박음 → 멍해짐 (공격 기회)
export function chargerWall(a,g){if(!(g.dashT>0))return false;g.dashT=0;g.knockX=g.knockZ=0;g.stagger=KINDS.charger.stun;g.cool=KINDS.charger.cool;a.effects.push({type:'impact',x:g.x,z:g.z,y:1,heavy:true,life:.3,max:.3});a.shake=Math.max(a.shake,.15);a.event('chargerStun','',{owner:0,x:g.x,y:2.4,z:g.z});return true;}

// 지붕에서 길로 뛰어내림 (주인공이 멀리 지나갔을 때)
export function roofJump(a,g){const zs=a.layout?.zScale||1,sd=g.z<0?-1:1;g.roofFar=0;g.jump={t:0,wait:.2,z0:g.z,z1:sd*4.6*zs};g.y=0;g.landed=false;g.riseK=1;g.roof=false;}   /* 훌쩍 뛰어내림: horde.js dropTick */

// ── 바위 굴리기 (roller) ── 바위: 곧게 굴러가며 주인공·좀비를 침. 벽·끝에 닿으면 부서짐
// 2026-12-05 사용자 「아주 큰 바위도 굴리고, 화살·칼에 맞으면 쪼개져서 또 굴러오게. 작은 건 안 쪼개짐」
// 바위 크기 3단: 2 큰 바위 → 맞으면 중간 2개 → 맞으면 작은 돌 2개(더는 안 쪼개지고 화살도 그냥 지나감). 통나무는 안 쪼개짐
export const ROCK_TIER={bigChance:.3,bigChapter:1,/* 2026-12-05 사용자 「큰 바위는 2챕터부터」 */spread:.42,minAge:.22,
  tiers:[{r:.42,speed:7.4,dmg:8,knock:5,crush:16,life:2.2},null,{r:1.3,speed:4.6,dmg:22,knock:12,crush:48,life:4.4}]};
function rockOf(tier,R){return tier===1?R:{...R,...ROCK_TIER.tiers[tier]};}
function makeRock(a,x,z,ang,R,tier,owner){const sx=Math.sin(ang),cz=Math.cos(ang),Q=rockOf(tier,R);return {x,z,vx:sx*Q.speed,vz:cz*Q.speed,r:Q.r,w:R.w||0,ax:cz,az:-sx,dmg:Q.dmg,knock:Q.knock,crush:Q.crush,life:Q.life,roll:0,owner,hit:new Set(),hitP:false,tier,age:0,R};}
function splitRock(a,q){const T=ROCK_TIER,base=Math.atan2(q.vx,q.vz),nt=q.tier-1,Q=a.rocks;q.done=true;
  for(const s of [-1,1]){const an=base+s*T.spread,c=makeRock(a,q.x+Math.cos(base)*s*q.r*.55,q.z-Math.sin(base)*s*q.r*.55,an,q.R,nt,q.owner);c.hitP=q.hitP;Q.push(c);}
  a.burst?.(q.x,q.z,0x8d8794,18);a.burst?.(q.x,q.z,0xc9a46a,10);(a.rockBits||(a.rockBits=[])).push({x:q.x,z:q.z,t:0});a.shake=Math.max(a.shake||0,.18);a.event('rockSplit','',{owner:0,x:q.x,z:q.z});}
// 주인공 화살·칼이 바위에 닿으면 쪼갬 (작은 돌·통나무 빼고)
function cutRocks(a,Q){const p=a.fighters[0],T=ROCK_TIER;for(const q of Q){if(q.done||q.w||!(q.tier>0)||q.age<T.minAge)continue;
  for(const s of a.pshots||[]){if(s.done||s.hit?.has(q)||s.kind==='missile')continue;if(Math.hypot(s.x-q.x,s.z-q.z)<q.r+(s.r||.3)){s.hit?.add(q);if(!s.pierce&&!(s.pierceN>0))s.done=true;splitRock(a,q);break;}}
  if(!q.done&&p&&p.respawn<=0&&p.attack>0&&Math.hypot(p.x-q.x,p.z-q.z)<q.r+1.7)splitRock(a,q);}}
function rollRock(a,g,K){const R=K.rock,big=!R.w&&(a.run?.chapter??9)>=ROCK_TIER.bigChapter&&a.random()<ROCK_TIER.bigChance,tier=R.w?1:big?2:1,sx=Math.sin(g.aimAng),cz=Math.cos(g.aimAng);if(big)g.rollLeft=1;(a.rocks||(a.rocks=[])).push(makeRock(a,g.x+sx*(.9+(big?.5:0)),g.z+cz*(.9+(big?.5:0)),g.aimAng,R,tier,g));a.shake=Math.max(a.shake||0,.08);a.burst?.(g.x+sx*.9,g.z+cz*.9,0xc9a46a,10);a.event('rockRoll','',{x:g.x,z:g.z});}
// 2026-12-05 사용자 「좀비가 던지는 돌 같은 걸 포졸은 안 맞음」: 동료(포졸 등 road-events.js revAllies)도 맞음. 맞은 동료를 돌려줌
export const ALLY_HIT={k:1,push:.45,pad:.45};
function allyHit(a,x,z,r,dmg,ux,uz,skip){for(const al of a.revAllies||[]){if(al.gone||al.hp<=0||skip?.has(al))continue;if(Math.hypot(al.x-x,al.z-z)<r+ALLY_HIT.pad){al.hp-=dmg*ALLY_HIT.k;al.flash=.18;const l=Math.hypot(ux,uz)||1;al.x+=ux/l*ALLY_HIT.push;al.z+=uz/l*ALLY_HIT.push;a.burst?.(al.x,al.z,0xd94b3a,6);a.effects.push({type:'impact',x:al.x,z:al.z,y:1,heavy:false,life:.2,max:.2});a.event('allyHurt','',{owner:0,x:al.x,z:al.z});return al;}}return null;}
function tickRocks(a,dt){if(a.rockBits?.length){for(const b of a.rockBits)b.t+=dt;a.rockBits=a.rockBits.filter(b=>b.t<.55);}   // 바위 조각 (GPT 43 그림, fx.js에서 그림)
 const Q=a.rocks;if(!Q?.length)return;const p=a.fighters[0],L=a.layout||{},bx=9.6*(L.xScale||1),bz=7.6*(L.zScale||1);
 cutRocks(a,Q);
 for(const q of Q){if(q.done)continue;q.age=(q.age||0)+dt;q.life-=dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.roll+=Math.hypot(q.vx,q.vz)*dt/q.r;
  if(q.life<=0||Math.abs(q.x)>bx||Math.abs(q.z)>bz||solid(a,q.x,q.z,q.r*.6)){q.done=true;a.burst?.(q.x,q.z,0x8d8794,14);a.burst?.(q.x,q.z,0xc9a46a,8);a.effects.push({type:'impact',x:q.x,z:q.z,y:.5,heavy:true,life:.22,max:.22});if(!q.w)(a.rockBits||(a.rockBits=[])).push({x:q.x,z:q.z,t:0});a.event('rockBreak','',{x:q.x,z:q.z});continue;}
  if(p&&!q.hitP&&p.respawn<=0&&p.y<1.2&&rockDist(q,p.x,p.z)<q.r+.45){if(p.inv>0){a.dashGraze?.(p);}else{q.hitP=true;const l=Math.hypot(q.vx,q.vz)||1;if(a.damage(p,q.dmg,by(a),q.vx,q.vz,true,false,'warning')){p.knockX+=q.vx/l*q.knock;p.knockZ+=q.vz/l*q.knock;a.shake=Math.max(a.shake||0,.25);a.effects.push({type:'impact',x:p.x,z:p.z,y:1,heavy:true,life:.25,max:.25});a.event('rockHit','',{owner:0});}}}
  {const al=allyHit(a,q.x,q.z,q.r,q.dmg,q.vx,q.vz,q.hit);if(al)q.hit.add(al);}
  if(ROCK_CRUSH)for(const o of a.horde?.grunts||[]){if(o.dead||!o.landed||o.under||o===q.owner||q.hit.has(o))continue;if(rockDist(q,o.x,o.z)<q.r+.5){q.hit.add(o);hurtGrunt(a,o,q.crush,q.vx||.01,q.vz,8,true);a.event('rockCrush','',{owner:0,x:o.x,z:o.z});}}}
 a.rocks=Q.filter(q=>!q.done);}
// 바위는 점, 통나무는 선분(가운데 ± w, 축 ax/az) → 가장 가까운 거리
function rockDist(q,x,z){if(!q.w)return Math.hypot(x-q.x,z-q.z);const t=Math.max(-q.w,Math.min(q.w,(x-q.x)*q.ax+(z-q.z)*q.az));return Math.hypot(x-q.x-q.ax*t,z-q.z-q.az*t);}
// ── 낫 던지기 (sickler) ── out: 곧게 날아감 → hang: 제자리에서 빙글 → back: 던진 좀비에게 되돌아옴 (주인공은 갈 때·올 때 각각 한 번 맞을 수 있음)
function throwSickle(a,g,K,p){const S=K.sickle,dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,s={x:g.x+ux*.6,z:g.z+uz*.6,ux,uz,phase:'out',go:0,dist:Math.min(S.out,Math.max(4,d+2)),t:0,life:S.life,S,owner:g,hx:g.x,hz:g.z,hit:{}};(a.sickles||(a.sickles=[])).push(s);g.sickle=s;a.event('sickleThrow','',{x:g.x,z:g.z});}
function tickSickles(a,dt){const Q=a.sickles;if(!Q?.length)return;const p=a.fighters[0],L=a.layout||{},bx=9.4*(L.xScale||1),bz=7.4*(L.zScale||1);
 for(const s of Q){const S=s.S,o=s.owner;s.life-=dt;if(o&&!o.dead){s.hx=o.x;s.hz=o.z;}
  if(s.phase==='out'){const st=S.speed*dt;s.x+=s.ux*st;s.z+=s.uz*st;s.go+=st;if(s.go>=s.dist||Math.abs(s.x)>bx||Math.abs(s.z)>bz){s.phase='hang';s.t=S.hang;}}
  else if(s.phase==='hang'){s.t-=dt;if(s.t<=0)s.phase='back';}
  else{const dx=s.hx-s.x,dz=s.hz-s.z,d=Math.hypot(dx,dz)||1,st=Math.min(d,S.back*dt);s.x+=dx/d*st;s.z+=dz/d*st;s.ux=dx/d;s.uz=dz/d;if(d<.6){s.done=true;if(o)o.sickle=null;continue;}}
  if(s.life<=0){s.done=true;if(o)o.sickle=null;continue;}
  const leg=s.phase==='back'?'back':'out';
  if(p&&!s.hit[leg]&&p.respawn<=0&&p.y<1.2&&Math.hypot(p.x-s.x,p.z-s.z)<S.r+.45){if(p.inv>0){a.dashGraze?.(p);}else{s.hit[leg]=true;if(a.damage(p,S.dmg,by(a),s.ux,s.uz,false,false,'warning')){p.knockX+=s.ux*S.knock;p.knockZ+=s.uz*S.knock;a.effects.push({type:'impact',x:p.x,z:p.z,y:1,heavy:false,life:.2,max:.2});a.event('sickleHit','',{owner:0});}}}
  {const hs=s.hitA||(s.hitA={out:new Set(),back:new Set()}),al=allyHit(a,s.x,s.z,S.r,S.dmg,s.ux,s.uz,hs[leg]);if(al)hs[leg].add(al);}}
 a.sickles=Q.filter(s=>!s.done);}
// 던지기·굴리기 차례 (2026-12-04 사용자 「한꺼번에 다 나오지 말고」): 낫·바위·통나무는 동시에 날아오는 수를 방 번호에 따라 제한
//   첫 방들은 1개씩, 뒤로 갈수록 2~3개 (장이 오를수록 +1) · 한 번 던진 뒤 gap초는 다음 좀비가 못 던짐 → 하나씩 피할 수 있음
export const THROW_TURN={byRoom:[2,2,2,3,3,3,3,4,4,4],gap:.6}/* 2026-12-05 사용자 「한 번 우르르 던지고 끝」: 동시에 던지는 수 1→2(앞 방)·3·4, 간격 .9→.6 (예전 [1,1,1,1,2,2,2,2,3,3],.9) */;
function throwTurn(a){const h=a.horde,now=a.elapsed||0;if(h.throwNext&&now<h.throwNext)return false;const busy=h.grunts.filter(o=>!o.dead&&(o.rollAim>0||o.sAim>0)).length+(a.rocks?.length||0)+(a.sickles?.length||0);const n=THROW_TURN.byRoom[Math.min(a.run?.room||0,THROW_TURN.byRoom.length-1)]+Math.min(2,a.run?.chapter||0);if(busy>=n)return false;h.throwNext=now+THROW_TURN.gap;return true;}
