// 방 규칙 (작업 지시서): 지도 칸에 붙은 규칙 하나가 그 방 동안만 켜진다. 이름·설명은 run-map.js의 RULES.
// - 정전: 화면이 어두워지고 내 주변만 보임 (그리기는 room-gate.js ruleHud) · 엽전 2배
// - 기운 구슬 비: 보따리 좀비 +2
// - 무너지는 바닥: 시간이 지나면 바깥 바닥부터 꺼짐. 꺼진 곳에 서 있으면 피해 · 희귀 카드
// - 저중력: 맞으면 더 멀리 날아감 (core.js strainMult, horde.js hurtGrunt가 lowGravOn을 봄) · 엽전 1.5배
import {hurtGrunt,spawnAt,loot,stepWalk} from './horde.js';
import {fire} from './enemies.js';
import {SPRITES,defineSprite} from './sprites.js';
import {ROAD,isRoad,roadQuiet} from './road.js';
import {HORDE_ROOMS} from './horde-plan.js';
import {knownKinds} from './foe-variants.js';

export const CRUMBLE_START=5,CRUMBLE_TIME=22,CRUMBLE_KEEP=.58,CRUMBLE_DMG=6,CRUMBLE_TICK=.5,LOW_GRAV=1.7;

export const lowGravOn=a=>a.run?.rule==='lowGrav'&&a.run.phase==='fight';

// 방을 시작할 때: 적 목록(list)과 보상 배율을 바꾸고 안내를 띄움
export function applyRule(a,list){
  const r=a.run;r.tz=null;r.hz=[];if(r.rule==='crumble')r.rule=null;const k=r.rule;r.crumbleT=0;r.crumbleTick=0;if(!k)return;   // 무너지는 바닥(노란 테두리·검은 바깥)은 2026-11-29 사용자 요청으로 뺌 — 저장된 지도에 남아 있어도 끔
  if(k==='blackout')r.boltMul*=2;
  if(k==='lowGrav')r.boltMul*=1.5;
  if(k==='crumble')r.minRarity='rare';
  if(k==='coreRain')list.splice(2,0,'carrier','carrier');
  a.event('runRule',RULE_TEXT[k],{owner:0,rule:k});
}
const RULE_TEXT={blackout:'그믐밤 — 내 주변만 보여요',coreRain:'보따리 떼 — 보따리 좀비가 몰려와요',crumble:'무너지는 바닥 — 가운데로!',lowGrav:'돌개바람 — 맞으면 멀리 날아가요'};

// 무너지는 바닥: 아직 남은 바닥의 반 크기 (1 = 전부 남음)
const CRUMBLE_ON=false;   // 무너지는 바닥 켜기/끄기 (2026-11-29 끔)
export function crumbleKeep(a){const r=a.run;if(!CRUMBLE_ON||r?.rule!=='crumble')return 1;const t=Math.max(0,(r.crumbleT||0)-CRUMBLE_START)/CRUMBLE_TIME;return 1-(1-CRUMBLE_KEEP)*Math.min(1,t);}
const half=a=>({x:8.4*(a.layout?.xScale||1),z:6.4*(a.layout?.zScale||1)});

export function updateRule(a,dt){
  tensionTick(a,dt);
  const r=a.run;if(!CRUMBLE_ON||r?.rule!=='crumble'||r.phase!=='fight')return;
  r.crumbleT=(r.crumbleT||0)+dt;r.crumbleTick=(r.crumbleTick||0)-dt;if(r.crumbleTick>0)return;r.crumbleTick=CRUMBLE_TICK;
  const k=crumbleKeep(a);if(k>=1)return;const H=half(a),hx=H.x*k,hz=H.z*k,out=u=>Math.abs(u.x)>hx||Math.abs(u.z)>hz;
  const p=a.fighters[0];if(p&&p.respawn<=0&&out(p)){const l=Math.hypot(p.x,p.z)||1;a.damage(p,CRUMBLE_DMG,-1,-p.x/l,-p.z/l,false,false,'normal');p.knockX-=p.x/l*4;p.knockZ-=p.z/l*4;a.event('crumbleHit','바닥이 꺼져요!',{owner:0,x:p.x,y:2,z:p.z});}
  for(const g of a.horde?.grunts||[])if(!g.dead&&g.landed&&out(g))hurtGrunt(a,g,CRUMBLE_DMG*2,-g.x||.01,-g.z,3,false);
}

// 방이 끝나면 규칙을 끔
export function clearRule(a){const r=a.run;if(!r)return;r.rule=null;r.crumbleT=0;r.hz=[];r.tz=null;}

// 그리기: 무너진 바깥 바닥 (검은 구멍 띠 4개 + 주황 테두리)
export function drawRule(rr,a){
  drawTension(rr,a);
  const k=crumbleKeep(a);if(k>=1)return;const H=half(a),hx=H.x*k,hz=H.z*k,X=H.x+1.2,Z=H.z+1.2,y=.17;
  const band=(x,z,w,d)=>{if(w>.05&&d>.05)rr.draw('prop-hole',x,y,z,0,[w,1,d]);};
  band(0,-(hz+Z)/2,X*2,Z-hz);band(0,(hz+Z)/2,X*2,Z-hz);band(-(hx+X)/2,0,X-hx,hz*2);band((hx+X)/2,0,X-hx,hz*2);
  const glow=.4+.3*Math.sin(rr.clock*8);
  rr.draw('prop-hole-edge',0,y+.01,-hz,0,[hx*2,1,1],glow);rr.draw('prop-hole-edge',0,y+.01,hz,0,[hx*2,1,1],glow);
  rr.draw('prop-hole-edge',-hx,y+.01,0,Math.PI/2,[hz*2,1,1],glow);rr.draw('prop-hole-edge',hx,y+.01,0,Math.PI/2,[hz*2,1,1],glow);
}

// ══════════════════════════════════════════════════════════════════════
// 긴장감 (2026-12-05 사용자 「챕터 1·2 재미가 똑같고 지루함 · 던지는 것도 한 번 우르르 하고 끝 · 피할 게 없음」)
//  ① 공격 박자(DIRECTOR): 몰아침(peak) → 한숨(relief) → 쌓임(build)을 돌며, 조용하면 근처 특수 좀비에게 바로 공격을 시킴.
//     특수 좀비가 없으면 챕터 바닥 위험을 떨어뜨림 → 1~2초마다 피할 거리
//  ② 방 사건(EVENTS): 방마다 규칙 하나 — 포위 · 지붕 일제 사격 · 바위 길 · 돌진 행렬 · 매복 · 하늘 이변
//  ③ 챕터 바닥 위험(HZ): 장터 기왓장 · 대숲 쓰러지는 대나무 · 궁궐 도깨비불 장판 · 늪 독 웅덩이(느려짐) · 산성 포격
//  ④ 정예 좀비(ELITE): 3·7번 방에 기술 셋(뛰어 내려찍기 · 돌 부채 · 졸개 부르기)을 쓰는 큰 좀비
//  숫자만 바꾸면 세기가 바뀜. 끄기: DIRECTOR.on / EVENTS.on / HZ.on / ELITE.on
// ══════════════════════════════════════════════════════════════════════
export const DIRECTOR={on:true,build:[7,2.8],peak:[5,1.3],relief:[4,0],grow:.05,slow:[1.6,1,1,1,1],   /* slow: 챕터마다 박자 간격 배수 (챕터 1은 조금 느긋하게) */
  near:11.5,
  kinds:['shooter','roller','logger','sickler','netter','charger','spear','firepot','wisp','mask','spitter','fog','archer','cannon','mole']};
export const HZ={on:true,every:{build:8,peak:3.4,relief:0},lead:.35,from:[2,0,0,0,0],   /* 2026-12-06 「2번 방 난이도가 너무 높아」: 챕터 1 기왓장 좀비는 3번 방부터 */soft:[.45,1,.3,.8,1],   /* 2026-12-06 챕터 1~5 검수: 챕터 3 도깨비불 장판·챕터 4 독 웅덩이 피해가 챕터 5보다 아픔 → ×.6 · ×.8 */   /* from: 챕터마다 바닥 위험이 시작되는 방(0부터) · soft: 챕터 1은 피해 ×.55 (첫판 맛보기) */
  ch:[{k:'tile',name:'기왓장',type:'drop',n:2,r:1.05,t:1,dmg:7,spread:2.4,seq:.22},
      {k:'bamboo',name:'대나무',type:'line',len:12,w:.7,t:1.05,dmg:11},
      {k:'fire',name:'도깨비불',type:'pool',r:1.45,t:.8,dmg:8,life:4.5,tick:.6,hit:5},
      {k:'mud',name:'독 웅덩이',type:'pool',r:1.75,t:.55,dmg:3,life:6,tick:.8,slow:true,hit:0},
      {k:'shell',name:'포탄',type:'drop',n:3,r:1.8,t:1.35,dmg:15,spread:3.6,seq:.4}]};
/* 2026-12-06 사용자 「기왓장은 왜 떨어지지?」 → 하늘에서 그냥 떨어지면 이유가 안 보임. 챕터 1 기왓장은 지붕 위 「기왓장 좀비」가 들어 올려 던짐.
   방마다 한 마리(바닥 위험이 시작될 때 지붕에 나타남) · 지붕을 따라 플레이어를 쫓아옴 · 쏴서 잡으면 그 방은 기왓장이 그침 (잡아야 방이 끝남)
   lead: 머리 위로 기왓장을 드는 시간(예고) · ahead: 플레이어보다 이만큼 앞(화면 위)에 섬 · walk: 지붕 위 걷는 빠르기 */
export const TILER={on:true,lead:.55,ahead:2.5,walk:3.2,z:5.9,first:.9,every:3.6,hp:2.5,at:6,from:13,near:3};   /* at: 방 싸움 시작 뒤 이 초가 지나야 나타남 · from: 처음엔 이만큼 앞(활 사거리 밖) 지붕에 나타나 걸어 내려옴 · near: 자리에서 이만큼 안이어야 던짐 (2026-12-06 「시작하자마자 바로 쏨」) */   /* first: 나타나고 첫 던지기까지 · every: 그 뒤 던지는 간격 · hp: 보통 돌팔매 좀비의 몇 배 (몇 번은 던지고 잡히게) */
export const EVENTS={on:true,from:[2,1,1,1,1],   /* 2026-12-06 「2번 방 난이도가 너무 높아」: 챕터 1 방 사건은 3번 방부터 (2번 방은 둥지만 새로) */
  chance:.8,kinds:['siege','roof','rocks','charge','ambush','storm'],
  text:{siege:'포위! 사방에서 좁혀 와요',roof:'지붕 일제 사격! 박자 맞춰 피해요',rocks:'바위 길! 빈 줄로 피해요',charge:'돌진 행렬! 빨간 선을 피해요',ambush:'조용하다… 매복 조심!',storm:'하늘 이변! 바닥 위험이 쏟아져요'},
  calm:3,far:11,   /* calm: 싸움 시작 뒤 이 초 동안은 사건 좀비가 안 나옴 · far: 앞에서 나오는 사건 좀비는 활 사거리(10.5) 밖에서 (2026-12-06 「시작하자마자 바로 쏨」) */
  siege:{at:[4,13],n:5,per:.6,max:12,r:6.6},roof:{n:4,every:2.2},rocks:{n:3,every:1.7},charge:{n:4,every:1.35},ambush:{at:7,n:7,warn:.9,r:[2.6,4.4]},storm:{k:2.2}};
export const ELITE={on:true,rooms:[2,6],roomsCh:[[6]],   /* roomsCh: 챕터별 따로(챕터 1은 7번 방만 — 첫판 3번 방에서 너무 자주 쓰러짐, 피하는 로봇 시험 2026-12-05) */
  at:6,hp:7,every:3.1,leap:{r:1.9,t:1.05,dmg:14},fan:{n:5,spread:.95,aim:.65,shot:{speed:5.2,dmg:9,r:.32}},summon:{n:3,kind:'grunt:swift'},coins:14};
const THREAT=new Set(DIRECTOR.kinds);
const busyFoe=g=>g.aim>0||g.rollAim>0||g.sAim>0||g.charge>0||g.dashT>0||g.net||g.fuse>0||g.windup>0||g.eAim>0;
const hzOf=r=>HZ.ch[Math.min(HZ.ch.length-1,r.chapter||0)];
const roomDmg=r=>(r.foeRoom||1)*(1+.18*(r.chapter||0))*(HZ.soft[r.chapter||0]??1);
const hzOn=r=>HZ.on&&(r.room||0)>=(HZ.from[r.chapter||0]??0);
const zHalf=a=>(ROAD.walk-.7)*(a.layout?.zScale||1);
const clampZ=(a,z)=>Math.max(-zHalf(a),Math.min(zHalf(a),z));
function addFoe(a,kind,x,z){const g=spawnAt(a,kind,x,clampZ(a,z));a.horde.goal=(a.horde.goal||0)+1;a.horde.spawned=(a.horde.spawned||0)+1;return g;}
function say(a,text){const p=a.fighters[0];a.event('roomEvent',text,{owner:0,x:p.x,y:3.2,z:p.z});}

// 방을 시작하고 첫 프레임: 이 방의 사건·정예를 정함
function tensionStart(a,r){
  const room=r.room||0,ch=r.chapter||0,C=HORDE_ROOMS[room]||{},boss=!!C.boss,elite=!!C.elite;
  const T={t:0,ev:null,evT:0,step:0,ph:'build',phT:DIRECTOR.build[0],gap:2,hzT:4,last:null,elite:null,eliteDone:false,boss};
  r.tz=T;
  if(boss)return;
  if(EVENTS.on&&room>=(EVENTS.from[ch]??1)&&!elite&&a.random()<EVENTS.chance){
    const used=r.evUsed||(r.evUsed=[]);const kn=knownKinds(ch,room),fits=k=>k==='rocks'?kn.has('roller'):k==='charge'?kn.has('charger'):true;   /* 2026-12-06 「큰돌이 너무 일찍」: 바위 길·돌진 행렬은 그 좀비가 나온 방부터 */
    const all=EVENTS.kinds.filter(fits);let pool=all.filter(k=>!used.slice(-3).includes(k));if(!pool.length)pool=all;
    T.ev=pool[Math.floor(a.random()*pool.length)];used.push(T.ev);say(a,EVENTS.text[T.ev]);a.event('runRule','',{owner:0,rule:'ev-'+T.ev});
  }
  if(ELITE.on&&!elite&&(ELITE.roomsCh[ch]||ELITE.rooms).includes(room))T.elite='wait';
}
export function tensionTick(a,dt){
  const r=a.run;if(!r||r.phase!=='fight'||r.hold||!a.horde||a.finished)return;const p=a.fighters[0];if(!p)return;
  if(!r.hz)r.hz=[];if(!r.tz)tensionStart(a,r);const T=r.tz;T.t+=dt;
  hazTick(a,r,p,dt);
  if(T.tiler)tilerTick(a,r,T,p,dt);
  if(T.boss){if(BOSS_SIG.on&&p.respawn<=0)bossSigTick(a,r,T,p,dt);return;}
  if(p.respawn>0||p.hp<=0)return;
  // ① 공격 박자
  T.phT-=dt;if(T.phT<=0){T.ph=T.ph==='build'?'peak':T.ph==='peak'?'relief':'build';T.phT=DIRECTOR[T.ph][0];if(T.ph==='peak'&&T.t>3)say(a,'몰려와요!');}
  const gap=DIRECTOR[T.ph][1];
  if(DIRECTOR.on&&gap){T.gap-=dt;if(T.gap<=0){T.gap=gap*(DIRECTOR.slow[r.chapter||0]??1)*(1-Math.min(.35,DIRECTOR.grow*(r.room||0)))*(.8+a.random()*.4);
    const S=a.horde.grunts.filter(g=>!g.dead&&g.landed&&THREAT.has(g.kind)&&!busyFoe(g)&&g.cool>0&&Math.hypot(g.x-p.x,g.z-p.z)<DIRECTOR.near);
    if(S.length){S.sort((u,v)=>(u.kind===T.last)-(v.kind===T.last)||a.random()-.5);const g=S[0];g.cool=0;T.last=g.kind;a.horde.throwNext=0;}
    else if(hzOn(r))dropHazard(a,r,p);}}
  // ③ 챕터 바닥 위험 (박자에 맞춰 따로)
  const ev=HZ.every[T.ph]*(T.ev==='storm'?1/EVENTS.storm.k:1);
  if(hzOn(r)&&ev&&T.t>2.5){T.hzT-=dt;if(T.hzT<=0){T.hzT=ev*(.8+a.random()*.4);dropHazard(a,r,p);}}
  // ② 방 사건
  if(EVENTS.on&&T.ev)eventTick(a,r,T,p,dt);
  // ④ 정예 좀비
  if(ELITE.on&&T.elite)eliteTick(a,r,T,p,dt);
}

// ── 바닥 위험 ──
function dropHazard(a,r,p){
  const H=hzOf(r),k=roomDmg(r),vx=p.vx||0,vz=p.vz||0,tx=p.x+vx*HZ.lead,tz=p.z+vz*HZ.lead;
  if(H.k==='tile'&&TILER.on&&!r.tz?.boss&&isRoad(a)){tilerGet(a,r,p);return;}   /* 기왓장은 기왓장 좀비가 제 박자(TILER.every)로 던짐 — 여기선 없으면 세우기만 */
  if(H.type==='drop'){for(let i=0;i<H.n;i++){const an=a.random()*6.28,d=i?H.spread*(.5+a.random()*.5):a.random()*.6;
      r.hz.push({type:'circle',art:H.k,x:tx+Math.sin(an)*d,z:clampZ(a,tz+Math.cos(an)*d),r:H.r,t:H.t+i*(H.seq||0),max:H.t+i*(H.seq||0),dmg:H.dmg*k,fall:true});}}
  else if(H.type==='line'){const ang=(a.random()-.5)*.7,off=(a.random()-.5)*1.2;r.hz.push({type:'line',art:H.k,x:tx+off,z:0,ang,len:H.len*(a.layout?.zScale||1),w:H.w,t:H.t,max:H.t,dmg:H.dmg*k});}
  else{r.hz.push({type:'circle',art:H.k,x:tx+(a.random()-.5)*1.4,z:clampZ(a,tz+(a.random()-.5)*1.4),r:H.r,t:H.t,max:H.t,dmg:0,pool:{life:H.life,tick:H.tick,dmg:H.dmg*k,slow:!!H.slow,hit:H.hit||0}});}
  if(r.hz.length>40)r.hz.splice(0,r.hz.length-40);
}
// 기왓장 좀비: 없으면 지붕에 세우고(방마다 한 번), 잡혔으면 null
function tilerGet(a,r,p){const T=r.tz;if(!T)return null;const g=T.tiler;if(g==='dead')return null;if(g&&!g.dead)return g;if(g){T.tiler='dead';return null;}
  if(T.t<TILER.at)return null;
  const zs=a.layout?.zScale||1,sd=a.random()<.5?-1:1,n=addFoe(a,'shooter',p.x-TILER.from,0);n.z=sd*TILER.z*zs;n.roof=true;n.tiler=true;n.camp=0;n.nestThrow=0;n.cool=99;n.landed=true;n.y=0;n.rise=1;n.tAim=0;n.tNext=TILER.first;n.hp=n.maxHp=Math.round(n.maxHp*TILER.hp);T.tiler=n;
  if(!r.tilerSeen){r.tilerSeen=true;say(a,'지붕 위에 기왓장 좀비! 쏘면 그쳐요');}else say(a,'지붕에 기왓장 좀비!');a.event('gruntJump','',{x:n.x,z:n.z});return null;}
function tilerTick(a,r,T,p,dt){const g=T.tiler;if(!g||g==='dead')return;if(g.dead){T.tiler='dead';return;}
  const want=p.x-TILER.ahead,dx=want-g.x,x0=g.x,z0=g.z;g.x+=Math.sign(dx)*Math.min(Math.abs(dx),TILER.walk*dt);stepWalk(g,x0,z0,0,dt,true);   /* 다리도 걸음에 맞춰 (미끄러지지 않게) */
  if(!(g.tAim>0)&&p.respawn<=0&&Math.abs(want-g.x)<TILER.near){g.tNext-=dt;if(g.tNext<=0){g.tNext=TILER.every*(.85+a.random()*.3)*(T.ph==='relief'?1.6:1);g.tAim=TILER.lead;a.event('shooterAim','',{x:g.x,z:g.z});}}
  if(g.tAim>0){g.tAim-=dt;if(g.tAim<=0&&p.respawn<=0){const H=hzOf(r),k=roomDmg(r),vx=p.vx||0,vz=p.vz||0,tx=p.x+vx*HZ.lead,tz=p.z+vz*HZ.lead;
    for(let i=0;i<H.n;i++){const an=a.random()*6.28,d=i?H.spread*(.5+a.random()*.5):a.random()*.6,t0=H.t+i*(H.seq||0);
      r.hz.push({type:'circle',art:'tile',x:tx+Math.sin(an)*d,z:clampZ(a,tz+Math.cos(an)*d),r:H.r,t:t0,max:t0,dmg:H.dmg*k,fall:true,from:{x:g.x,y:2.6,z:g.z}});}
    a.event('shooterFire','',{x:g.x,z:g.z});}}}
function hurtFoes(a,x,z,rad,dmg){for(const g of a.horde.grunts){if(g.dead||!g.landed||g.roof)continue;const dx=g.x-x,dz=g.z-z,d=Math.hypot(dx,dz);if(d<rad+.3)hurtGrunt(a,g,dmg,dx/(d||1)||.01,dz/(d||1),2.5,false);}}
function hitPlayer(a,p,dmg,dx,dz,knock=5){const d=Math.hypot(dx,dz)||1;if(p.respawn<=0&&p.y<1&&a.damage(p,dmg,a.fighters.length>1?1:-1,dx||.01,dz,true,false,'warning')){p.knockX+=dx/d*knock;p.knockZ+=dz/d*knock;}}
function hazTick(a,r,p,dt){
  for(const o of r.hz){
    if(o.type==='pool'){o.life-=dt;o.tick-=dt;if(o.tick<=0){o.tick=o.tickMax;const d=Math.hypot(p.x-o.x,p.z-o.z);if(d<o.r&&p.respawn<=0&&p.y<.6){if(o.dmg)hitPlayer(a,p,o.dmg,p.x-o.x,p.z-o.z,0);}if(o.hit)hurtFoes(a,o.x,o.z,o.r,o.hit);}
      if(o.slow&&Math.hypot(p.x-o.x,p.z-o.z)<o.r&&p.y<.6)p.slow=Math.max(p.slow||0,.2);continue;}
    if(o.follow!=null&&o.t>.6){const k=Math.min(1,dt*3);o.x+=(p.x-o.x)*k;o.z+=(p.z-o.z)*k;}
    o.t-=dt;if(o.t>0)continue;o.done=true;
    if(o.type==='line'){const sx=Math.sin(o.ang),cz=Math.cos(o.ang),dx=p.x-o.x,dz=p.z-o.z,along=dx*sx+dz*cz,perp=dx*cz-dz*sx;
      if(Math.abs(along)<o.len/2&&Math.abs(perp)<o.w+.35)hitPlayer(a,p,o.dmg,perp*cz||.01,-perp*sx,6);
      for(const g of a.horde.grunts){if(g.dead||!g.landed||g.roof)continue;const gx=g.x-o.x,gz=g.z-o.z;if(Math.abs(gx*sx+gz*cz)<o.len/2&&Math.abs(gx*cz-gz*sx)<o.w+.3)hurtGrunt(a,g,o.dmg*2.2,(gx*cz-gz*sx)*cz||.01,-(gx*cz-gz*sx)*sx,3,true);}
      for(let i=-3;i<=3;i++)a.burst(o.x+sx*i*o.len/7,o.z+cz*i*o.len/7,0x9fc46a,4);a.shake=Math.max(a.shake||0,.16);a.event('bossBlast','',{owner:0,x:o.x,z:o.z});
      r.hz.push({type:'lying',art:o.art,x:o.x,z:o.z,ang:o.ang,len:o.len,life:.9,max:.9});continue;}
    if(o.spawn){addFoe(a,o.spawn,o.x,o.z).ambush=true;a.burst(o.x,o.z,0x8a6a4a,10);continue;}
    a.effects.push({type:'shockRing',x:o.x,z:o.z,y:.25,life:.35,max:.35,big:o.r>1.5});a.burst(o.x,o.z,o.art==='fire'?0x6ad8ff:o.art==='mud'?0x8fbf4a:0xffa24a,12);
    if(o.dmg){const dx=p.x-o.x,dz=p.z-o.z;if(Math.hypot(dx,dz)<o.r+.35)hitPlayer(a,p,o.dmg,dx,dz);hurtFoes(a,o.x,o.z,o.r,o.dmg*2);a.shake=Math.max(a.shake||0,o.r>1.5?.2:.1);a.event('bossBlast','',{owner:0,x:o.x,z:o.z});}
    if(o.onEnd)o.onEnd();
    if(o.pool)r.hz.push({type:'pool',art:o.art,x:o.x,z:o.z,r:o.r,life:o.pool.life,max:o.pool.life,tick:0,tickMax:o.pool.tick,dmg:o.pool.dmg,slow:o.pool.slow,hit:o.pool.hit});
  }
  for(const o of r.hz)if(o.type==='lying')o.life-=dt;
  r.hz=r.hz.filter(o=>!o.done&&!(o.type==='pool'&&o.life<=0)&&!(o.type==='lying'&&o.life<=0));
}

// ── 방 사건 ──
function ahead(a,p,d){return p.x-d;}   // 길 앞쪽(화면 위) = -x
function eventTick(a,r,T,p,dt){
  if(roadQuiet(a,p)){T.t0=T.t;return;}   /* 2번 방부터: 조금 올라오기 전엔 방 사건도 안 일어남 (road.js ROAD.quiet) */
  const E=EVENTS,zs=a.layout?.zScale||1,t=T.t-(T.t0||0),h=a.horde;
  if(T.ev==='siege'){const S=E.siege;if(T.step<S.at.length&&t>=S.at[T.step]){const n=Math.min(S.max,Math.round(S.n+S.per*(r.room||0)));for(let i=0;i<n;i++){const an=i/n*6.283+a.random()*.3;addFoe(a,'grunt',p.x+Math.sin(an)*S.r,p.z+Math.cos(an)*S.r);}T.step++;if(T.step>1)say(a,'또 포위!');}}
  else if(T.ev==='roof'){const S=E.roof;if(!T.roofers&&t>=E.calm){T.roofers=[];for(let i=0;i<S.n;i++){const sd=i%2?1:-1,g=addFoe(a,'shooter',ahead(a,p,E.far+Math.floor(i/2)*3.5),0);g.z=sd*6.5*zs;g.roof=true;g.camp=0;g.nestThrow=0;g.cool=99;g.landed=true;g.y=0;g.rise=1;T.roofers.push(g);}T.evT=2;}
    if(T.roofers){T.evT-=dt;if(T.evT<=0){T.evT=S.every;const live=T.roofers.filter(g=>!g.dead&&g.roof);if(live.length){const beat=T.step++%3,side=beat===0?-1:beat===1?1:0;for(const g of live)if(!side||Math.sign(g.z)===side){g.cool=0;g.roofFar=0;}h.aiming=0;}}}}
  else if(T.ev==='rocks'){const S=E.rocks;if(!T.rollers&&t>=E.calm){T.rollers=[];for(let i=0;i<S.n;i++)T.rollers.push(addFoe(a,'roller',ahead(a,p,E.far),(i-(S.n-1)/2)*3.2*zs));T.evT=2.5;}
    if(T.rollers){T.evT-=dt;if(T.evT<=0){T.evT=S.every;const live=T.rollers.filter(g=>!g.dead&&g.landed&&!busyFoe(g));if(live.length){const g=live[T.step++%live.length];g.cool=0;h.throwNext=0;}}}}
  else if(T.ev==='charge'){const S=E.charge;if(!T.chargers&&t>=E.calm){T.chargers=[];for(let i=0;i<S.n;i++)T.chargers.push(addFoe(a,'charger',ahead(a,p,E.far+(i%2)*1.5),(i-(S.n-1)/2)*2.4*zs));T.evT=2.6;}
    if(T.chargers){T.evT-=dt;if(T.evT<=0){T.evT=S.every;const live=T.chargers.filter(g=>!g.dead&&g.landed&&!busyFoe(g));if(live.length){live[T.step++%live.length].cool=0;}}}}
  else if(T.ev==='ambush'){const S=E.ambush;if(!T.step&&t>=S.at){T.step=1;for(let i=0;i<S.n;i++){const an=a.random()*6.283,d=S.r[0]+a.random()*(S.r[1]-S.r[0]);r.hz.push({type:'circle',art:'dig',x:p.x+Math.sin(an)*d,z:clampZ(a,p.z+Math.cos(an)*d),r:.7,t:S.warn+i*.08,max:S.warn+i*.08,dmg:0,spawn:'grunt'});}say(a,'매복이다!');}}
}

// ── 보스 필살 패턴 (2026-12-05 「보스마다 기억에 남는 기술 하나」): 바닥 위험 장치로 큰 무늬를 깔고 빈틈 하나를 남김 ──
//  장터 좀비 대장 「지붕 무너뜨리기」(기왓장 두 줄, 줄마다 빈칸) · 대숲 불 도깨비 「불바다 고리」(도깨비불 장판 고리, 빈틈 하나)
//  궁궐 거미 요괴 「거미줄 감옥」(느려지는 웅덩이 고리) · 늪 얼음 귀신 「고드름 비」(작은 원 여러 개가 차례로) · 산성 도깨비 왕 「방망이 연타」(따라오는 큰 원 다섯)
export const BOSS_SIG={on:true,first:7,every:10,rage:.7,
  name:['지붕 무너뜨리기','불바다 고리','거미줄 감옥','고드름 비','방망이 연타']};
function bossSigTick(a,r,T,p,dt){
  const e=a.fighters[1];if(!e||!e.boss||e.respawn>0||e.hp<=0)return;
  T.sig=(T.sig??BOSS_SIG.first)-dt;if(T.sig>0)return;T.sig=BOSS_SIG.every*(e.hp<e.maxHp*.5?BOSS_SIG.rage:1);
  const ch=Math.min(4,r.chapter||0),k=roomDmg(r),zh=zHalf(a),push=o=>r.hz.push(o);say(a,BOSS_SIG.name[ch]+'!');a.event('runRule','',{owner:0,rule:'bossSig'});
  if(ch===0){/* 대장이 땅을 쿵 → 양쪽 지붕이 흔들려 기왓장이 쏟아짐 (지붕 쪽에서 날아옴) */const zs=a.layout?.zScale||1;a.effects.push({type:'shockRing',x:e.x,z:e.z,y:.3,life:.6,max:.6,big:true});a.shake=Math.max(a.shake||0,.35);a.event('bossBlast','',{owner:0,x:e.x,z:e.z});
    for(const [row,dx,t0] of [[0,-1.3,1.1],[1,1.3,1.7]]){const gap=-zh+1.2+a.random()*(zh*2-2.4);for(let z=-zh;z<=zh+.01;z+=1.7){if(Math.abs(z-gap)<1.3)continue;push({type:'circle',art:'tile',x:p.x+dx,z,r:.95,t:t0,max:t0,dmg:10*k,fall:true,from:!isRoad(a)?null:{x:p.x+dx+(a.random()-.5)*2,y:3,z:(z<0?-1:1)*TILER.z*zs}});}}}
  else if(ch===1||ch===2){const n=ch===1?7:8,R=ch===1?3:2.7,gap=Math.floor(a.random()*n);for(let i=0;i<n;i++){if(i===gap)continue;const an=i/n*6.283;
    push({type:'circle',art:ch===1?'fire':'mud',x:p.x+Math.sin(an)*R,z:clampZ(a,p.z+Math.cos(an)*R),r:1.25,t:1.1,max:1.1,dmg:0,pool:{life:ch===1?5:6,tick:.6,dmg:(ch===1?9:3)*k,slow:ch===2,hit:0}});}}
  else if(ch===3){for(let i=0;i<12;i++){const an=a.random()*6.283,d=Math.sqrt(a.random())*5.5,t0=.9+i*.12;push({type:'circle',art:'ice',x:p.x+Math.sin(an)*d,z:clampZ(a,p.z+Math.cos(an)*d),r:.85,t:t0,max:t0,dmg:9*k,fall:true});}}
  else{for(let i=0;i<5;i++){const t0=1+i*.5;const o={type:'circle',art:'elite',x:p.x,z:p.z,r:1.7,t:t0,max:t0,dmg:13*k,follow:i};push(o);}}
}

// ── 정예 좀비 ──
function eliteTick(a,r,T,p,dt){
  const E=ELITE;
  if(T.elite==='wait'){if(T.t<E.at)return;const g=addFoe(a,'grunt:brute',ahead(a,p,8.5),p.z*.5);g.hp=g.maxHp=Math.round(g.maxHp*E.hp);g.eliteZ=true;g.eT=2;T.elite=g;say(a,'정예 좀비 등장!');a.event('eliteIn','',{owner:0,x:g.x,z:g.z});return;}
  const g=T.elite;if(!g||g==='done')return;
  if(g.dead){T.elite='done';loot(a,g.x,g.z,E.coins,4,2);say(a,'정예 좀비 처치!');return;}
  if(!g.landed||g.stagger>.4)return;
  if(g.eAim>0){g.eAim-=dt;g.angle=Math.atan2(p.x-g.x,p.z-g.z);if(g.eAim<=0){const F=E.fan,base=Math.atan2(p.x-g.x,p.z-g.z),S={...F.shot,dmg:F.shot.dmg*roomDmg(r)};for(let i=0;i<F.n;i++){fire(a,g.x,g.z,base+(i/(F.n-1)-.5)*F.spread,S);a.shots[a.shots.length-1].stone=true;}a.event('shooterFire','',{x:g.x,z:g.z});}return;}
  g.eT-=dt;if(g.eT>0)return;g.eT=E.every*(.85+a.random()*.3);
  const d=Math.hypot(p.x-g.x,p.z-g.z),pick=d>6?(a.random()<.6?'leap':'fan'):['leap','fan','summon'][Math.floor(a.random()*3)];
  if(pick==='leap'){const L=E.leap,tx=p.x,tz=p.z;r.hz.push({type:'circle',art:'elite',x:tx,z:tz,r:L.r,t:L.t,max:L.t,dmg:L.dmg*roomDmg(r),onEnd:()=>{if(!g.dead){g.x=tx;g.z=tz;g.knockX=g.knockZ=0;}}});a.event('chargerPrep','',{x:g.x,z:g.z});}
  else if(pick==='fan'){g.eAim=E.fan.aim;g.eAng=Math.atan2(p.x-g.x,p.z-g.z);a.event('shooterAim','',{x:g.x,z:g.z});}
  else{for(let i=0;i<E.summon.n;i++){const an=a.random()*6.283;addFoe(a,E.summon.kind,g.x+Math.sin(an)*1.6,g.z+Math.cos(an)*1.6);}a.event('gruntJump','',{x:g.x,z:g.z});}
}

// ── 그림 (임시: 코드로 그린 납작한 그림 · GPT 49번이 오면 HZ49 그림으로 바뀜) ──
// <GO51> tools/import_art_51.py 가 채움 — 손으로 고치지 않기
export const GO51 = {"up": "./assets/x/3c68d19a1440.webp", "down": "./assets/x/6004fa3c9bb8.webp", "nest": "./assets/x/c7c96fe1d02c.webp", "flag": "./assets/x/94749ceb729a.webp", "horde": "./assets/x/43865fc8252f.webp", "pin": "./assets/x/062d75fdd9d7.webp"};
// </GO51>
// <HZ49> tools/import_art_49.py 가 채움 — 손으로 고치지 않기
export const HZ49 = {};
// </HZ49>
const canvasOf=(w,h,f)=>{if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;};
const TEMP={
 tile:(x,w,h)=>{x.fillStyle='#3d4a5c';x.strokeStyle='#1b2230';x.lineWidth=8;x.beginPath();x.moveTo(w*.18,h*.3);x.quadraticCurveTo(w*.5,h*.12,w*.82,h*.3);x.lineTo(w*.78,h*.75);x.quadraticCurveTo(w*.5,h*.6,w*.22,h*.75);x.closePath();x.fill();x.stroke();},
 bamboo:(x,w,h)=>{x.fillStyle='#7fae4a';x.strokeStyle='#2c4a1c';x.lineWidth=6;x.fillRect(w*.05,h*.38,w*.9,h*.24);x.strokeRect(w*.05,h*.38,w*.9,h*.24);for(let i=1;i<6;i++){x.beginPath();x.moveTo(w*(.05+.15*i),h*.38);x.lineTo(w*(.05+.15*i),h*.62);x.stroke();}},
 fire:(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);g.addColorStop(0,'rgba(190,240,255,.95)');g.addColorStop(.45,'rgba(80,170,255,.75)');g.addColorStop(1,'rgba(40,60,200,0)');x.fillStyle=g;x.fillRect(0,0,w,h);},
 mud:(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);g.addColorStop(0,'rgba(150,190,60,.95)');g.addColorStop(.6,'rgba(90,120,40,.85)');g.addColorStop(.95,'rgba(60,70,30,.6)');g.addColorStop(1,'rgba(60,70,30,0)');x.fillStyle=g;x.fillRect(0,0,w,h);},
 shell:(x,w,h)=>{x.fillStyle='#2a2a30';x.strokeStyle='#0e0e12';x.lineWidth=7;x.beginPath();x.arc(w/2,h/2,w*.32,0,6.3);x.fill();x.stroke();x.fillStyle='#ff9a3a';x.fillRect(w*.47,h*.08,w*.06,h*.14);},
 ice:(x,w,h)=>{x.fillStyle='#bfefff';x.strokeStyle='#1b3a5c';x.lineWidth=7;x.beginPath();x.moveTo(w*.5,h*.92);x.lineTo(w*.32,h*.2);x.quadraticCurveTo(w*.5,h*.05,w*.68,h*.2);x.closePath();x.fill();x.stroke();x.fillStyle='#ffffff';x.fillRect(w*.42,h*.22,w*.06,h*.4);},
 elite:(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,60,40,0)');g.addColorStop(.7,'rgba(255,60,40,.55)');g.addColorStop(.9,'rgba(255,200,80,.8)');g.addColorStop(1,'rgba(255,200,80,0)');x.fillStyle=g;x.fillRect(0,0,w,h);},
};
if(GO51.down)SPRITES['go-down']={file:GO51.down,footY:.5,faces:-1,lazy:true};   // 둥지 위에서 콕콕 찍는 빨간 화살표 (GPT 51)
for(const k of Object.keys(TEMP)){const id='hz-'+k;if(HZ49[k])SPRITES[id]={file:HZ49[k],footY:.5,faces:-1,lazy:true};else defineSprite(id,()=>canvasOf(128,128,TEMP[k]));}
const FLAT=new Set(['fire','mud','elite']);
export function drawTension(rr,a){
  const r=a.run;if(!r?.hz)return;const S=rr.sprites,t=rr.clock;
  for(const o of r.hz){
    if(o.type==='circle'){const k=1-o.t/o.max;rr.draw('fuse-light',o.x,.25,o.z,0,o.r,.6,0,.5+.35*Math.sin(t*22));rr.draw('fuse-light',o.x,.24,o.z,0,o.r*Math.max(.05,k),.4,0,.6);
      if(o.from&&S){const f=o.from;S.add('hz-'+o.art,{x:f.x+(o.x-f.x)*k,y:f.y*(1-k)+2.6*Math.sin(Math.PI*k),z:f.z+(o.z-f.z)*k,h:.9,rot:t*7});}   /* 지붕에서 포물선으로 날아옴 */
      else if(o.fall&&o.t<.45&&S)S.add('hz-'+o.art,{x:o.x,y:o.t*14,z:o.z,h:o.art==='shell'?1.1:.9,rot:o.art==='ice'?0:t*6});
      else if(o.art==='elite'&&S)S.add('hz-elite',{x:o.x,y:.22,z:o.z,h:o.r*2.2,flat:true,rot:t,alpha:.5+.4*k});continue;}
    if(o.type==='line'){const k=1-o.t/o.max,sx=Math.sin(o.ang),cz=Math.cos(o.ang),n=Math.max(4,Math.round(o.len/.55)),px=cz*o.w,pz=-sx*o.w;
      for(let i=0;i<=n;i++){const d=(i/n-.5)*o.len;for(const s2 of [-1,1])rr.draw('charge-light',o.x+sx*d+px*s2,.25,o.z+cz*d+pz*s2,o.ang,1,.5,0,.3+.35*k+.2*Math.sin(t*18));}continue;}
    if(o.type==='lying'&&S){const k=Math.min(1,o.life/.3);S.add('hz-bamboo',{x:o.x,y:.3,z:o.z,h:o.len,flat:true,rot:-o.ang+Math.PI/2,alpha:k});continue;}
    if(o.type==='pool'&&S){const k=Math.min(1,o.life/.6,(o.max-o.life)/.25+.2);S.add('hz-'+o.art,{x:o.x,y:.21,z:o.z,h:o.r*2.2*(1+.04*Math.sin(t*5+o.x)),flat:true,rot:o.x+o.z,alpha:.9*k});}
  }
  if(S&&GO51.down)for(const g of a.horde?.grunts||[])if(g.nest&&!g.dead)S.add('go-down',{x:g.x,y:3.1+.45*Math.abs(Math.sin(t*4.5)),z:g.z,h:1.05});   /* 2026-12-06 둥지 위 「여기!」 화살표 (통통 튐) */
  for(const g of a.horde?.grunts||[]){if(g.tiler&&!g.dead&&S){const up=g.tAim>0?1-g.tAim/TILER.lead:0;S.add('hz-tile',{x:g.x,y:3.4+.6*up,z:g.z,h:.85,rot:g.tAim>0?Math.sin(t*20)*.2:0});}   /* 기왓장 좀비는 머리 위에 기왓장을 들고 있음 · 던지기 전엔 번쩍 들어 올림 */
    if(!g.eliteZ||g.dead)continue;S?.add('hz-elite',{x:g.x,y:.2,z:g.z,h:2.6,flat:true,rot:t*1.5,alpha:.75});
    if(g.eAim>0){const n=ELITE.fan.n;for(let j=0;j<n;j++){const an=g.eAng+(j/(n-1)-.5)*ELITE.fan.spread,sx=Math.sin(an),cz=Math.cos(an);for(let i=2;i<12;i++)rr.draw('aim-light',g.x+sx*i*.55,.27,g.z+cz*i*.55,an,1,.6,0,.5*(1-i/14));}}}
}
