import {NO_GUNS,GUN_BOSS_MOVES} from './horde-plan.js';
// 도전(로그라이트) 보스 공격 패턴. 가까우면 원래의 내려찍기, 그 사이사이에 아래 패턴을 돌아가며 씀.
// 모든 패턴은 예고(빨간 선·빨간 원·경고 링)가 먼저 보이고, 보고 피할 수 있어야 함.
// 숫자만 바꾸면 난이도가 바뀝니다. dmg는 피해량, 시간은 초.
import {fire,BOSS_RING} from './enemies.js';
import {spawnAt} from './horde.js';
import {chapterOf} from './chapters.js';
import {gimmickTick,lavaPool} from './boss-gimmicks.js';
import {SHOT_LOOK} from './boss-shots.js';
export const BOSS_MOVES={
 ring:{name:'탄막 링',tip:'도깨비불 세례 — 불 사이 빈틈으로 빠져나가요!'},
 fan:{name:'부채꼴 던지기',tip:'부채꼴 던지기 — 빨간 선이 뜨면 옆으로 크게!',aim:.8,volleys:3,gap:.45,count:5,rageCount:7,spread:.9,shot:{speed:5.2,dmg:11,r:.34}},
 dash:{name:'돌진',tip:'보스 돌진 — 피하면 벽에 박고 빈틈!',windup:1,rageWindup:.7,speed:13,time:.75,dmg:22,stun:1.9},
 mortar:{name:'폭격',tip:'폭격 — 빨간 원이 차오르기 전에 밖으로!',count:5,fuse:1.2,r:1.4,dmg:15,spread:3},
 lava:{name:'용암 뿌리기',tip:'용암 뿌리기 — 줄지어 터지는 원을 옆으로 피해요!',count:6,step:1.15,r:1.05,fuse:.85,delay:.13,dmg:14},
 zap:{name:'낙뢰',tip:'낙뢰 — 번개가 따라와요. 멈추지 말고 움직여요!',count:4,rageCount:6,gap:.42,r:1.15,fuse:.8,dmg:13},
 summon:{name:'호출',tip:'좀비 호출 — 풍선 좀비가 떨어져요!',count:3},
};
// 패턴 사이 쉬는 시간(초). 분노(체력 절반 아래)면 더 짧음
// 보스 종류: 판마다 하나가 나온다 (run.js가 고름). moves = 이 보스가 돌아가며 쓰는 공격
// 보스 종류: 판마다 하나가 나온다 (run.js가 고름). moves = 이 보스가 돌아가며 쓰는 공격
// shot = 쏘는 것 모양(boss-shots.js: rock 돌·fire 도깨비불·web 거미줄·ice 고드름·wisp 푸른 도깨비불)
// names/tips = 이 보스일 때 기술 이름·안내 (없으면 BOSS_MOVES 기본). 보스마다 성격이 드러나게:
//  좀비 대장 = 힘으로 밀어붙임(박치기 → 벽에 박으면 빈틈) · 불 도깨비 = 바닥을 불태움(자리 옮기기) · 거미 요괴 = 거미줄로 발 묶기(회피로 빠져나가기)
//  얼음 귀신 = 고드름·우박으로 느리게 만들기 · 도깨비 왕 = 전부 섞어 씀
export const BOSS_TYPES={
 crusher:{name:'좀비 대장',shot:'rock',moves:['dash','fan','mortar','dash','summon'],
  names:{dash:'몸통 박치기',fan:'돌 던지기',mortar:'바위 떨구기',summon:'부하 부르기'},
  tips:{dash:'몸통 박치기 — 벽 앞에서 피하면 벽에 박혀 빈틈!',fan:'돌 던지기 — 빨간 선이 뜨면 옆으로!',mortar:'바위 떨구기 — 빨간 원 밖으로!'}},
 furnace:{name:'불 도깨비',shot:'fire',moves:['lava','ring','fan','lava','summon'],
  names:{lava:'불길 뿌리기',ring:'도깨비불 고리',fan:'도깨비불 던지기',summon:'불씨 좀비'},
  tips:{lava:'불길 뿌리기 — 불이 바닥에 남아요. 타지 않은 곳으로!',ring:'도깨비불 고리 — 불 사이 빈틈으로 빠져나가요!',fan:'도깨비불 던지기 — 빨간 선이 뜨면 옆으로!'}},
 volt:{name:'거미 요괴',shot:'web',moves:['fan','zap','ring','zap','summon'],
  names:{fan:'거미줄 쏘기',ring:'거미줄 퍼뜨리기',zap:'독침 비',summon:'새끼 거미'},
  tips:{fan:'거미줄 쏘기 — 맞으면 느려져요! 옆으로 비켜요',ring:'거미줄 퍼뜨리기 — 빈틈으로! 맞으면 느려져요',zap:'독침 비 — 따라와요. 멈추지 말고 움직여요!'}},
 // 챕터 4·5 보스. scale = 보스 크기 (없으면 1.35)
 frost:{name:'얼음 귀신',shot:'ice',moves:['ring','fan','zap','mortar','summon'],
  names:{ring:'고드름 고리',fan:'고드름 던지기',zap:'얼음 기둥',mortar:'우박',dash:'미끄러지기'},
  tips:{ring:'고드름 고리 — 맞으면 몸이 굳어요. 빈틈으로!',fan:'고드름 던지기 — 빨간 선이 뜨면 옆으로!',zap:'얼음 기둥 — 따라와요. 계속 움직여요!',mortar:'우박 — 빨간 원 밖으로!'}},
 reactor:{name:'도깨비 왕',scale:1.5,shot:'wisp',moves:['lava','zap','ring','fan','mortar','dash','summon'],
  names:{lava:'불길 뿌리기',zap:'번개 방망이',ring:'도깨비불 고리',fan:'도깨비불 던지기',mortar:'방망이 내려찍기',dash:'돌진',summon:'뚝딱! 부하 부르기'},
  tips:{zap:'번개 방망이 — 번개가 따라와요. 멈추지 말고!',mortar:'방망이 내려찍기 — 빨간 원 밖으로!',summon:'뚝딱! — 방망이로 부하를 불러내요'}},
};
const typeOf=e=>BOSS_TYPES[e?.bossType||e?.look]||BOSS_TYPES.crusher;
export const moveName=(e,k)=>typeOf(e).names?.[k]||BOSS_MOVES[k].name;
const moveTip=(e,k)=>typeOf(e).tips?.[k]||BOSS_MOVES[k].tip;
// 보스 쏘는 것: 모양·느려짐을 붙임
const shotOf=(e,S)=>{const look=typeOf(e).shot||'rock';return {...S,look,slow:SHOT_LOOK[look]?.slow||0};};
export const BOSS_GAP=2,BOSS_RAGE_GAP=1.1,BOSS_CHAIN_GAP=.35;
// 챕터 표(chapters.js)의 bossGap·summon. 챕터 없는 판은 1·0
const bossCh=a=>a.run?.chapter!=null?chapterOf(a.run.chapter,a.run.hard):{bossGap:1,summon:0};
const by=a=>a.fighters.length>1?1:-1;
const ang=(e,p)=>Math.atan2(p.x-e.x,p.z-e.z);
const turnTo=(from,to,step)=>{let d=((to-from+Math.PI*3)%(Math.PI*2))-Math.PI;return from+Math.max(-step,Math.min(step,d));};
const inside=(a,x,z)=>{const L=a.layout||{},bx=8.6*(L.xScale||1),bz=6.6*(L.zScale||1);return [Math.max(-bx,Math.min(bx,x)),Math.max(-bz,Math.min(bz,z))];};

// 공격 순서 주머니: 보스 공격을 섞어 두고 하나씩 꺼냄. 비면 다시 채움 (다음 공격을 미리 알 수 있게 늘 하나 이상 남김)
function fillBag(a,e,B){if(B.bag.length)return;B.bag=[...(BOSS_TYPES[e.bossType||e.look]||BOSS_TYPES.crusher).moves].filter(m=>!(NO_GUNS&&GUN_BOSS_MOVES.has(m)));for(let i=B.bag.length-1;i>0;i--){const j=Math.floor(a.random()*(i+1));[B.bag[i],B.bag[j]]=[B.bag[j],B.bag[i]];}}
// 보스 다음 기술 미리 보기 (game.js가 보스 머리 위에 띄움). 쉬는 시간이 PREVIEW초 남았을 때부터 보임
export const BOSS_PREVIEW=1.8;
export function bossNextMove(a){const r=a.run,e=a.fighters[1];if(!r||!r.eliteArmed||!e?.boss||e.respawn>0||e.hp<=0)return null;const B=r.boss;if(!B||B.cur||B.gap>BOSS_PREVIEW)return null;fillBag(a,e,B);/* 한 번 보여 준 기술은 그대로 씀 (보여 준 뒤 좀비가 늘어 '호출'이 다른 기술로 바뀌던 것 고침, 2026-11-28) */let k=B.planned&&B.bag.includes(B.planned)?B.planned:B.bag[B.bag.length-1];if(!B.planned){if(k==='summon'&&a.horde.grunts.filter(g=>!g.dead).length>=4)k=B.bag[B.bag.length-2]||k;B.planned=k;}return {k,name:moveName(e,k),left:Math.max(0,B.gap)/BOSS_PREVIEW,x:e.x,y:e.y||0,z:e.z};}

// 바닥 경고 원(폭격·호출 착지점). 시간이 다 되면 터짐
export function warn(a,x,z,r,t,dmg,kind='blast'){(a.warns||(a.warns=[])).push({x,z,r,t,max:t,dmg,kind});}
export function updateWarns(a,dt){const w=a.warns;if(!w||!w.length)return;const p=a.fighters[0];for(const o of w){o.t-=dt;if(o.t>0)continue;if(o.kind==='blast'){a.effects.push({type:'shockRing',x:o.x,z:o.z,y:.25,life:.35,max:.35,big:true});a.effects.push({type:'impact',x:o.x,z:o.z,y:.6,heavy:true,life:.25,max:.25});a.burst(o.x,o.z,0xff6a2a,14);a.burst(o.x,o.z,0xffe08a,8);a.shake=Math.max(a.shake,.14);a.event('bossBlast','',{owner:0,x:o.x,z:o.z});if(o.pool)lavaPool(a,o.x,o.z,o.r);const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);if(p.respawn<=0&&p.y<1&&d<o.r+.35&&a.damage(p,o.dmg,by(a),dx||.01,dz,true,false,'warning')){p.knockX+=dx/(d||1)*5;p.knockZ+=dz/(d||1)*5;}}}a.warns=w.filter(o=>o.t>0);}

// 매 프레임 보스 두뇌. true면 이번 프레임은 패턴 중(보스 기본 행동 멈춤)
export function runBossTick(a,e,dt){const r=a.run;if(!r||!r.eliteArmed||e.respawn>0||!e.boss)return false;gimmickTick(a,e,dt);const B=r.boss||(r.boss={gap:1.4,bag:[],cur:null,seen:[]});if(e.bossSlam>0)return false;const p=a.fighters[0],rage=e.hp<e.maxHp*.5;
 if(B.cur){if(step(a,e,B.cur,p,dt,rage)){B.cur=null;const g=bossCh(a).bossGap??1;
  // 분노: 공격이 끝나면 한 번은 거의 쉬지 않고 바로 다음 공격 (연속 공격), 그다음엔 짧게 쉼
  if(rage&&!B.chained){B.chained=true;B.gap=BOSS_CHAIN_GAP;}else{B.chained=false;B.gap=(rage?BOSS_RAGE_GAP:BOSS_GAP)*g;}}return true;}
 B.gap-=dt;if(B.gap>0||e.opening>0||e.dashState||p.respawn>0||e.y>.5)return false;
 e.hitstun=0;e.knockX*=.3;e.knockZ*=.3;
 fillBag(a,e,B);
 let k;if(B.planned&&B.bag.includes(B.planned)){k=B.planned;B.bag.splice(B.bag.lastIndexOf(k),1);}else{k=B.bag.pop();if(k==='summon'&&a.horde.grunts.filter(g=>!g.dead).length>=4){fillBag(a,e,B);k=B.bag.pop();}}B.planned=null;fillBag(a,e,B);
 B.cur={k,t:0,ang:ang(e,p),n:0,fired:0};e.windup=0;e.attack=0;e.angle=B.cur.ang;
 if(!B.seen.includes(k)){B.seen.push(k);a.event('runIntro',moveTip(e,k),{owner:0});}
 a.event('bossMove',moveName(e,k)+'!',{owner:e.id,x:e.x,y:e.y+3.6,z:e.z,move:k});
 if(k==='ring'){a.effects.push({type:'shockRing',x:e.x,z:e.z,y:.3,life:.6,max:.6,big:true});a.event('bossRing','',{owner:e.id});}
 if(k==='mortar')mortar(a,p,rage);
 if(k==='summon')summon(a,e,p);
 if(k==='lava')lava(a,e,p,rage);
 return true;}

function step(a,e,c,p,dt,rage){c.t+=dt;const M=BOSS_MOVES[c.k];e.knockX*=.5;e.knockZ*=.5;
 if(c.k==='ring'){const n=rage?BOSS_RING.rageCount:BOSS_RING.count;if(c.fired===0&&c.t>=.6){c.fired=1;ring(a,e,n,a.random()*6.3);}if(rage&&c.fired===1&&c.t>=1){c.fired=2;ring(a,e,n,Math.PI/n);}return c.t>=(rage?1.3:.9);}
 if(c.k==='fan'){if(c.t<M.aim*.6)c.ang=turnTo(c.ang,ang(e,p),dt*4);e.angle=c.ang;c.aiming=c.t<M.aim;const n=rage?M.rageCount:M.count;while(c.fired<M.volleys&&c.t>=M.aim+c.fired*M.gap){for(let i=0;i<n;i++)fire(a,e.x,e.z,c.ang+(i/(n-1)-.5)*M.spread*(rage?1.3:1),shotOf(e,M.shot));c.fired++;a.event('shooterFire','',{x:e.x,z:e.z});c.ang=turnTo(c.ang,ang(e,p),.35);}return c.fired>=M.volleys&&c.t>=M.aim+M.volleys*M.gap;}
 if(c.k==='dash'){const W=c.n>0?M.rageWindup:M.windup;if(!c.dashing){if(c.t<W*.6)c.ang=turnTo(c.ang,ang(e,p),dt*3);e.angle=c.ang;c.aiming=true;if(c.t>=W){c.dashing=true;c.aiming=false;c.dt=0;c.hit=false;c.lx=e.x;c.lz=e.z;a.event('chargerDash','',{x:e.x,z:e.z});}return false;}
  c.dt+=dt;e.lastHitAt=-9;e.knockX=Math.sin(c.ang)*M.speed;e.knockZ=Math.cos(c.ang)*M.speed;const moved=Math.hypot(e.x-c.lx,e.z-c.lz);c.lx=e.x;c.lz=e.z;
  if(!c.hit&&p.respawn<=0&&p.y<1&&Math.hypot(p.x-e.x,p.z-e.z)<1.9){c.hit=true;if(a.damage(p,M.dmg,e.id,Math.sin(c.ang),Math.cos(c.ang),true,true,'warning')){p.knockX+=Math.sin(c.ang)*9;p.knockZ+=Math.cos(c.ang)*9;}}
  if(c.dt>.08&&moved<M.speed*dt*.35){e.knockX=e.knockZ=0;e.opening=Math.max(e.opening||0,M.stun);e.aiCool=Math.max(e.aiCool||0,M.stun);e.hitstun=Math.max(e.hitstun||0,.3);a.effects.push({type:'impact',x:e.x,z:e.z,y:1.5,heavy:true,life:.35,max:.35});a.burst(e.x,e.z,0xffe08a,18);a.shake=Math.max(a.shake,.3);a.event('bossOpen','보스 빈틈! 지금 공격!',{owner:e.id,x:e.x,y:e.y+3.4,z:e.z});return true;}
  if(c.dt>=M.time){e.knockX*=.15;e.knockZ*=.15;if(rage&&c.n===0){c.n=1;c.t=0;c.dashing=false;c.ang=ang(e,p);return false;}return true;}return false;}
 if(c.k==='mortar'){if(rage&&!c.second&&c.t>=.65){c.second=true;mortar(a,p,true);}return c.t>=(rage?.9:.5);}
 if(c.k==='summon')return c.t>=.7;
 if(c.k==='lava'){if(rage&&!c.second&&c.t>=.7){c.second=true;lava(a,e,p,true,.55);}return c.t>=(rage?1.4:1);}
 if(c.k==='zap'){const n=rage?M.rageCount:M.count;while(c.fired<n&&c.t>=.3+c.fired*M.gap){const [x,z]=inside(a,p.x+(p.knockX||0)*.08,p.z+(p.knockZ||0)*.08);warn(a,x,z,M.r,M.fuse,M.dmg);c.fired++;a.event('shooterFire','',{x:e.x,z:e.z});}return c.fired>=n&&c.t>=.3+n*M.gap;}
 return true;}
function ring(a,e,n,off){const S=shotOf(e,BOSS_RING.shot);for(let i=0;i<n;i++)fire(a,e.x,e.z,off+i/n*Math.PI*2,S);}
function mortar(a,p,rage){const M=BOSS_MOVES.mortar;for(let i=0;i<M.count;i++){const t=a.random()*Math.PI*2,d=i===0?0:1.4+a.random()*M.spread,[x,z]=inside(a,p.x+Math.sin(t)*d+(i===0?(p.knockX||0)*.1:0),p.z+Math.cos(t)*d);warn(a,x,z,M.r,M.fuse+i*.08,M.dmg);}}
function summon(a,e,p){const M=BOSS_MOVES.summon,sc=M.count+(bossCh(a).summon||0)+(e.hp<e.maxHp*.5?1:0);for(let i=0;i<sc;i++){const t=ang(e,p)+(i-(sc-1)/2)*(sc>3?.75:1.1),[x,z]=inside(a,e.x+Math.sin(t)*2.6,e.z+Math.cos(t)*2.6);const g=spawnAt(a,i===1?'grunt':'bomber',x,z);g.y=7;warn(a,x,z,.8,.75,0,'drop');}}

// 용암 뿌리기: 보스에서 주인공 쪽으로 원이 줄지어 차례로 터짐 (분노면 양옆으로 한 줄씩 더)
function lava(a,e,p,rage,turn=0){const M=BOSS_MOVES.lava,base=ang(e,p)+turn,lines=rage?[0,-.45,.45]:[0];
 for(const off of lines)for(let i=0;i<M.count;i++){const t=base+off,d=1.4+i*M.step,[x,z]=inside(a,e.x+Math.sin(t)*d,e.z+Math.cos(t)*d);warn(a,x,z,M.r,M.fuse+i*M.delay,M.dmg);a.warns[a.warns.length-1].pool=true;}}
