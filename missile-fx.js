// 미사일 그림: 몸통 + 불꽃 + 부드러운 꼬리(이어진 빛줄기) + 남는 연기
// 꼬리는 지나간 자리를 점으로 기억했다가 점끼리 이어서 그린다 → 꺾여도 끊주막 않고 자연스럽게 휜다.
// 최적화: 미사일마다 점 최대 TR.max개, 연기 전체 최대 TR.puffs개. 성능 모드면 절반만.
// 화면에만 보이고 게임 결과에는 영향 없음. fx.js가 부른다.

const TR={life:.3,gap:.24,max:10,core:4,puffs:44,puffLife:.55};
const S={trails:new Map(),puffs:[],last:null,now:0};

// 꼬리 시계 = 게임 시간(멈추면 꼬리도 멈추고, 느린 화면에선 느리게 사라짐). 시간이 되돌아가면(새 경기) 다 지움
export function setTrailClock(t){if(t<S.now-.001){S.trails.clear();S.puffs=[];S.last=null;}S.now=t;}

export function buildMissileMeshes(r,Shape){
  const m=(n,s)=>r.mesh(n,s);
  // 몸통(앞 = +z): 흰 몸 · 빨간 머리와 띠 · 회색 날개 4장 · 어두운 분사구
  m('fx-missile-light',new Shape()
    .bevel(0,0,0,.15,.15,.5,0xe9edf0,.05)
    .bevel(0,0,.3,.11,.11,.16,0xff4a3a,.05).box(0,0,.4,.05,.05,.06,0xffd2c8)
    .box(0,0,.06,.16,.16,.05,0xff4a3a)
    .box(0,0,-.2,.38,.03,.14,0x59636e).box(0,0,-.2,.03,.38,.14,0x59636e)
    .box(0,0,-.28,.1,.1,.06,0x2c3238));
  // 불꽃: 원점에서 뒤(−z)로 뻗음. 바깥 주황 + 안쪽 흰 심
  m('fx-flame-light',new Shape().bevel(0,0,-.2,.16,.16,.4,0xffa23a,.06).bevel(0,0,-.12,.08,.08,.24,0xfff6d0,.03));
  // 꼬리 한 칸(길이 1, 그릴 때 늘림): 바깥 주황, 안쪽 밝은 노랑
  m('fx-trail-light',new Shape().box(0,0,0,1,1,1,0xff8a2e));
  m('fx-trail-core-light',new Shape().box(0,0,0,1,1,1,0xfff0b0));
  m('fx-smoke-light',new Shape().bevel(0,0,0,.34,.34,.34,0xb4bcc4,.12));
}

const low=r=>r.frameBudget?.mode==='performance';

// 미사일 위치를 꼬리에 알려 주기 (매 프레임). key = 미사일마다 다른 물건
export function feedTrail(r,key,x,y,z){
  const now=S.now;let t=S.trails.get(key);
  if(!t){t={pts:[],seen:now,n:0};S.trails.set(key,t);for(let i=0;i<3;i++)puff(x,y,z,i,.8);} // 발사 순간 연기 한 줌
  t.seen=now;t.hx=x;t.hy=y;t.hz=z;
  const p=t.pts[t.pts.length-1],gap=low(r)?TR.gap*1.6:TR.gap;
  if(!p||Math.hypot(x-p.x,y-p.y,z-p.z)>gap){t.pts.push({x,y,z,age:0});if(t.pts.length>TR.max)t.pts.shift();if(++t.n%2===0)puff(x,y,z,t.n,1);}
}
function puff(x,y,z,n,big){if(S.puffs.length>=TR.puffs)return;S.puffs.push({x,y,z,age:0,s:(.45+(n*.37)%.3)*big,a:n*2.4});}

// 몸통 + 깜빡이는 불꽃. ang = 바라보는 방향, pitch = 앞이 아래로 숙인 정도
export function drawMissile(r,x,y,z,ang,pitch,scale,lit,seed=0){
  r.draw('fx-missile-light',x,y,z,ang,scale,.9,pitch,1);
  if(!lit)return;
  const back=.3*scale,fx=x-Math.sin(ang)*Math.cos(pitch)*back,fy=y+Math.sin(pitch)*back,fz=z-Math.cos(ang)*Math.cos(pitch)*back;
  const f=1+.28*Math.sin(r.clock*57+seed*3.1)+.12*Math.sin(r.clock*91+seed);
  r.draw('fx-flame-light',fx,fy,fz,ang,[scale*.95,scale*.95,scale*f],1.8,pitch,.92);
}

// 한 프레임에 한 번: 꼬리와 연기 그리기 + 오래된 것 지우기
export function drawTrails(r){
  const now=S.now,dt=S.last==null?0:Math.max(0,Math.min(.1,now-S.last));S.last=now;
  const cheap=low(r);
  for(const [key,t] of S.trails){
    for(const p of t.pts)p.age+=dt;
    while(t.pts.length&&t.pts[0].age>TR.life)t.pts.shift();
    const alive=now-t.seen<.1;
    if(!alive&&!t.pts.length){S.trails.delete(key);continue;}
    const n=t.pts.length;
    for(let i=0;i<n;i++){
      const a=t.pts[i],b=i+1<n?t.pts[i+1]:alive?{x:t.hx,y:t.hy,z:t.hz,age:0}:null;if(!b)break;
      const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,h=Math.hypot(dx,dz),len=Math.hypot(h,dy);if(len<.01)continue;
      const k=Math.min(1,a.age/TR.life),w=.06+.26*(1-k)*(1-k*.3),yaw=Math.atan2(dx,dz),pitch=Math.atan2(-dy,h);
      const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,mz=(a.z+b.z)/2;
      r.draw('fx-trail-light',mx,my,mz,yaw,[w,w*.8,len+.05],1.6,pitch,(1-k)*.7);
      if(!cheap&&i>=n-TR.core)r.draw('fx-trail-core-light',mx,my,mz,yaw,[w*.45,w*.4,len+.05],2,pitch,(1-k)*.95);
    }
  }
  for(const p of S.puffs){p.age+=dt;const k=p.age/TR.puffLife;if(k>=1||(cheap&&p.a%2>1))continue;
    r.draw('fx-smoke-light',p.x,p.y+k*.45,p.z,p.a+k*1.5,p.s*(.6+k*1.5),.35,0,(1-k)*(1-k)*.5);}
  S.puffs=S.puffs.filter(p=>p.age<TR.puffLife);
}

// 시험용: 지금 남아 있는 꼬리·연기 수
export const trailStats=()=>({trails:S.trails.size,puffs:S.puffs.length});
