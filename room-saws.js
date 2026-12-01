// 도전 방 벽 톱니 함정: 위·아래 벽에 박힌 톱니가 주기마다 돌며 닿는 플레이어·적 모두 다치게 함.
// 적을 톱니 쪽으로 몰아 넣으면 크게 다침 → 자리 잡기 재미. run-rooms.js가 방 만들 때 놓고, 움직이고, 그린다.
// 어디에 나오나 (11-24 결정):
//   - 챕터 1: 없음 (조작 배우는 단계)
//   - 챕터 2부터: 정예 방(5번 방 = room 4)·후반 방(7~9번 = room 6~8)
//   - 보스 방(10번 = room 9): 챕터 3부터
// 숫자만 고치면 됨 ↓
export const WALL_SAW={
  from:1,bossFrom:2,rooms:[4,6,7,8],boss:9,
  delay:4,           // 방 시작 후 첫 작동까지 (초)
  cycle:8,warn:1.5,active:2.5, // 한 주기: 경고(노랑 깜빡) → 회전(빨강, 닿으면 피해) → 쉼
  r:1.05,edge:7.1,   // 닿는 거리 · 벽에서 박힌 자리(가운데에서 거리)
  meHp:.12,          // 플레이어 피해 = 최대 체력의 12% (챕터 배수 안 받음)
  foeDmg:38,knock:7, // 적 피해·밀어내기
  meCool:.9,foeCool:.6,
};

// 이 방에 벽 톱니가 나올지, 몇 개씩: 위·아래 벽 각각 x 위치 (기본 싸움터 좌표, 실제 크기에 맞춰 늘어남)
export function wallSawPlan(chapter,room){
  const W=WALL_SAW;
  if(room===W.boss)return chapter>=W.bossFrom?[-2,3.5]:[];
  if(chapter<W.from||!W.rooms.includes(room))return [];
  return room===4?[-2,3.5]:[-2.6,1,4.4];
}
export function placeWallSaws(chapter,room,xs,zs){
  const out=[];
  for(const x of wallSawPlan(chapter,room))for(const side of [-1,1])out.push({x:x*xs,z:side*WALL_SAW.edge*zs,side,group:side>0?1:0,hit:{}});
  return out;
}

// 상태: 위 벽(group 0)과 아래 벽(group 1)은 반 주기 어긋나게 → 한쪽은 늘 피할 수 있음
export function wallSawState(t,group){
  const W=WALL_SAW;if(t<W.delay)return 'idle';
  const ph=(t-W.delay+group*W.cycle/2)%W.cycle;
  return ph<W.warn?'warning':ph<W.warn+W.active?'active':'idle';
}

const near=(u,s)=>(u.y||0)<1.5&&Math.hypot(u.x-s.x,u.z-s.z)<WALL_SAW.r;

// 매 프레임: 회전 중인 톱니에 닿으면 피해 (상대마다 짧은 쿨타임)
export function updateWallSaws(a,R,dt,foes,hitFoe){
  if(!R.wallSaws?.length)return;
  R.sawT=(R.sawT||0)+dt;const t=R.sawT,W=WALL_SAW,p=a.fighters[0];
  for(const s of R.wallSaws){
    const st=wallSawState(t,s.group);
    if(st==='warning'&&s.last!=='warning'&&!R.sawTold){R.sawTold=true;a.event('sawSwitch','벽 톱니 주의!',{owner:0,x:s.x,y:1.6,z:s.z});}
    s.last=st;if(st!=='active')continue;
    if(a.random()<dt*14)a.burst(s.x,s.z-s.side*.4,0xffb030,1);
    if(p&&p.respawn<=0&&!(p.inv>0)&&near(p,s)&&t>=(s.hit.me||0)){s.hit.me=t+W.meCool;
      const dmg=(p.maxHp||100)*W.meHp/((a.options.runFoeDmg)||1);
      a.damage(p,dmg,-1,0,-s.side,true,false,'warning');a.shake=Math.max(a.shake||0,.2);}
    for(const f of foes(a)){const id=f.id??f.uid;if(!near(f,s)||t<(s.hit[id]||0))continue;s.hit[id]=t+W.foeCool;
      hitFoe(a,f,W.foeDmg,0,-s.side,W.knock);a.burst(f.x,f.z,0xffb03a,8);a.event('sawHit','',{owner:0});}
  }
}

// 그리기: 받침(벽 쪽을 등지게) + 칼바람. 경고 땐 반쯤 올라와 천천히 돌며 깜빡, 회전 땐 쑥 올라와 빠르게 돎
export function drawWallSaws(r,R){
  if(!R?.wallSaws?.length)return;const t=R.sawT||0;
  for(const s of R.wallSaws){const st=wallSawState(t,s.group),yaw=s.side<0?0:Math.PI;
    r.draw('sawBase',s.x,.45,s.z,yaw,1);
    const y=st==='active'?.75:st==='warning'?.62:.5;
    r.draw(st==='active'?'sawActive':st==='warning'?'sawWarn':'sawIdle',s.x,y,s.z,r.clock*(st==='active'?18:st==='warning'?4:.3),1,st==='active'?.25:st==='warning'?.18+.14*Math.sin(r.clock*12):0);
    if(st!=='idle')r.draw('attackWarning',s.x,.23,s.z,0,.41,st==='active'?.25:.12);}
}
