// 새 이펙트 엔진: 빛나는 섬광 · 길게 늘어나는 불꽃 · 튀어 굴러가는 쇳조각 · 불덩이 · 연기 · 충격 고리
// 게임 쪽(core.js 등)은 그대로 arena.effects / arena.particles 에 "무슨 일이 났다"만 넣고,
// 그림은 전부 여기서 새로 만든다. 처음 보는 효과를 만나면 그 자리에서 PRESET 하나를 터뜨린다.
// render.js가 buildVfxMeshes → (효과마다) vfxEffect → (한 프레임 끝에) vfxFrame 순서로 부른다.

const C={white:0xffffff,hot:0xfff1c4,gold:0xffc93a,orange:0xff8a1e,red:0xff3b2a,cyan:0x5ff6ff,blue:0x4b8dff,violet:0xb66bff,green:0x63ff8a,pink:0xff5fb8,ice:0xbfeaff,dirt:0xb8834a,dust:0xead7b0};
const GLOW=Object.keys(C);
// 한 번에 그릴 수 있는 최대 개수 (폰에서도 부드럽게)
const MAX={spark:300,glow:56,debris:42,smoke:26,ring:16};
const LOW={spark:150,glow:24,debris:20,smoke:12,ring:8};
const st={spark:[],glow:[],debris:[],smoke:[],ring:[],seen:new WeakSet(),seenP:new WeakSet(),batch:null,data:null,tmpl:null,debrisBatch:null,debrisData:null,cube:null};
const rand=(a,b)=>a+Math.random()*(b-a);
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255];

export function buildVfxMeshes(r,Shape){
  for(const k of GLOW){
    const q=new Shape();q.quad([-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[0,1,0],C[k]);r.mesh('halo-vfx-'+k,q);
    r.mesh('vfx-ring-'+k+'-light',new Shape().ring(1,.16,C[k],36));
  }
  // 불꽃 한 개 모양(길이 방향 = z). 색은 그릴 때 하나씩 칠함
  st.tmpl=new Float32Array(new Shape().box(0,0,0,1,1,1,0xffffff).v);
  st.cube=new Float32Array(new Shape().bevel(0,0,0,1,1,1,0x8a96a3,.18).v);
}

// ── 만들기 ───────────────────────────────────────────────
function cap(list,n){if(list.length>=n)list.shift();}
function spark(x,y,z,vx,vy,vz,color,life=.5,size=.07,o={}){cap(st.spark,MAX.spark);st.spark.push({x,y,z,vx,vy,vz,c:hex(color),life,max:life,size:size*1.45,g:o.g??14,drag:o.drag??2.2,stretch:(o.stretch??.045)*1.35,float:o.float||0});}
function glow(x,y,z,color,size,life,o={}){cap(st.glow,MAX.glow);st.glow.push({x,y,z,k:color,size,grow:o.grow??1.6,life,max:life,a:o.a??.95,vy:o.vy||0,flicker:o.flicker||0});}
function debris(x,y,z,vx,vy,vz,color,size){cap(st.debris,MAX.debris);st.debris.push({x,y,z,vx,vy,vz,c:hex(color),size,life:rand(1.1,1.7),max:1.7,rx:rand(0,6),ry:rand(0,6),sx:rand(-14,14),sy:rand(-14,14),bounce:0});}
function smoke(x,y,z,size,life,o={}){cap(st.smoke,MAX.smoke);st.smoke.push({x,y,z,vx:o.vx||0,vy:o.vy??1.2,vz:o.vz||0,size,life,max:life,a:o.a??.5,spin:rand(0,6)});}
function ring(x,y,z,color,size,life,o={}){cap(st.ring,MAX.ring);st.ring.push({x,y,z,k:color,size,life,max:life,thick:o.thick??1,a:o.a??.95});}

// 둥글게 퍼지는 불꽃 다발 (dir이 있으면 그 방향으로 부채꼴)
function fan(x,y,z,n,colors,speed,o={}){const dir=o.dir,spread=o.spread??Math.PI;for(let i=0;i<n;i++){const a=dir===undefined?rand(0,Math.PI*2):dir+rand(-spread,spread),up=rand(o.upMin??.15,o.upMax??.9),sp=rand(speed*.55,speed);spark(x,y,z,Math.sin(a)*sp,up*sp,Math.cos(a)*sp,colors[i%colors.length],rand(o.lifeMin??.25,o.lifeMax??.55),rand(o.sizeMin??.05,o.sizeMax??.1),o);}}

// ── 효과 모음 (PRESET) ───────────────────────────────────
const P={
  // 주먹이 맞음: 하얀 섬광 + 맞은 쪽으로 튀는 불꽃 + 작은 고리. 세게 맞으면 쇳조각까지
  hit(e){const h=e.heavy||e.combo===3,y=e.y??1,dir=e.angle;glow(e.x,y,e.z,'white',h?1.3:.8,.1,{grow:2.2});glow(e.x,y,e.z,h?'orange':'gold',h?1.8:1.1,h?.26:.18);
    fan(e.x,y,e.z,h?18:10,['hot','gold','orange','white'].map(k=>C[k]),h?15:10,{dir,spread:h?1.3:.9,lifeMin:.18,lifeMax:h?.5:.35});
    ring(e.x,y,e.z,h?'orange':'white',h?1.7:1,.22,{thick:h?1.4:1});if(h){for(let i=0;i<4;i++)debris(e.x,y,e.z,rand(-5,5),rand(4,8),rand(-5,5),0x8d99a6,rand(.12,.2));/* 흰 원판 연기는 뺌 */}},
  // 휘두른 궤적: 칼날처럼 휘는 빛 줄기
  slash(e){const range=e.robot?3.1:e.combo===3?2.45:1.85,big=e.combo===3||e.robot,col=big?'gold':'cyan';for(let i=0;i<9;i++){const a=e.angle-1.1+i*.27,x=e.x+Math.sin(a)*range,z=e.z+Math.cos(a)*range,y=(e.y??0)+1;glow(x,y,z,col,big?.55:.4,.12+i*.012,{grow:.6,a:.8});spark(x,y,z,Math.cos(a)*6,rand(.5,2),-Math.sin(a)*6,C[big?'hot':'white'],.18,.05,{g:2,stretch:.06});}},
  // 좀비가 부서짐: 섬광 → 불덩이 → 불꽃 → 쇳조각 → 연기
  pop(e){explode(e.x,(e.y??.6)+.3,e.z,1)},
  // 큰 폭발(드럼통·폭탄·카드 폭발)
  blast(e){explode(e.x,(e.y??.5)+.3,e.z,1.7*(e.r?Math.min(1.6,e.r/2.6):1))},
  // 각성 충격파: 청록 번개 고리가 두 겹으로 퍼지고 사방으로 전기 불꽃
  overBlast(e){const y=(e.y??.4)+.3;glow(e.x,y+.6,e.z,'white',2.4,.12,{grow:2.4});glow(e.x,y+.6,e.z,'cyan',3.6,.45,{grow:1.5});glow(e.x,y,e.z,'blue',4.5,.5,{grow:1.2,a:.6});
    ring(e.x,.3,e.z,'cyan',6,.55,{thick:2});ring(e.x,.32,e.z,'white',4,.4,{thick:1.4});ring(e.x,.34,e.z,'violet',4.8,.7);
    for(let i=0;i<28;i++){const a=i/28*Math.PI*2+rand(-.1,.1),sp=rand(10,18);spark(e.x,y,e.z,Math.sin(a)*sp,rand(0,3),Math.cos(a)*sp,i%3?C.cyan:C.white,rand(.25,.5),.06,{g:2,drag:3.5,stretch:.06});}
    fan(e.x,y,e.z,16,[C.cyan,C.white,C.blue],7,{upMin:1,upMax:2.2,lifeMax:.8,g:2,float:1});},
  // 충격 고리
  // 장승 땅 울림 (2026-11-29): 흙빛 고리 두 겹 + 둘레로 흙먼지 뭉게 + 흙 부스러기
  jangWarn(e){ring(e.x,.08,e.z,'dust',e.r||2.4,.42,{thick:.7,a:.45});},
  jangStomp(e){const r=e.r||2.4;ring(e.x,.1,e.z,'dirt',r,.5,{thick:2.4,a:.85});ring(e.x,.12,e.z,'dust',r*.55,.32,{thick:1.6});},   // 흙먼지·흙덩이는 29번 그림(jangseung.js drawStompFx)
  shockRing(e){const b=e.big?1.5:1;ring(e.x,(e.y??.3)+.05,e.z,'cyan',2.4*b,.45,{thick:1.6});ring(e.x,(e.y??.3)+.08,e.z,'white',1.6*b,.3);glow(e.x,(e.y??.3)+.4,e.z,'cyan',1.4*b,.22);fan(e.x,(e.y??.3)+.3,e.z,e.big?14:8,[C.cyan,C.white],9*b,{upMin:.05,upMax:.35,lifeMax:.4});},
  smoke(e){for(const q of e.puffs||[{a:0,d:.3,s:.6}])smoke(e.x+Math.sin(q.a)*q.d,(e.y??.4)+.2,e.z+Math.cos(q.a)*q.d,q.s*1.3,rand(.7,1.1),{vx:Math.sin(q.a)*.8,vz:Math.cos(q.a)*.8});},
  // 엽전 줍기: 금빛 반짝 / 엽전 터짐: 금빛 분수
  boltSpark(e){glow(e.x,e.y,e.z,'gold',.55,.16,{grow:1.2});fan(e.x,e.y,e.z,5,[C.gold,C.hot],5,{lifeMax:.3,sizeMax:.06,g:6});},
  boltBurst(e){glow(e.x,e.y,e.z,'gold',1.4,.25);glow(e.x,e.y,e.z,'white',.8,.1);fan(e.x,e.y,e.z,16,[C.gold,C.hot,C.white],10,{upMin:.4,upMax:1.2,lifeMax:.7});ring(e.x,e.y-1.1,e.z,'gold',1.8,.35);},
  lootFlash(e){glow(e.x,e.y,e.z,'violet',1.2,.3);ring(e.x,e.y-1,e.z,'violet',1.5,.4);fan(e.x,e.y,e.z,10,[C.violet,C.white],7,{upMin:.5,upMax:1.3,lifeMax:.6});},
  // 기운 구슬 먹음: 하늘로 솟는 청록 빛기둥
  coreCollect(e){for(let i=0;i<6;i++)glow(e.x,e.y+i*.55,e.z,'cyan',1.1-i*.12,.35+i*.04,{vy:3,grow:.8});glow(e.x,e.y,e.z,'white',1.6,.14);ring(e.x,.25,e.z,'cyan',2.6,.5,{thick:1.6});fan(e.x,e.y,e.z,22,[C.cyan,C.white,C.blue],8,{upMin:.8,upMax:2,lifeMax:.8,g:3,float:1});},
  // 전기 충격: 파랗게 지지직
  shock(e){glow(e.x,e.y,e.z,'blue',1.2,.35,{flicker:1});for(let i=0;i<14;i++){const a=rand(0,6.3);spark(e.x,e.y+rand(-.4,.4),e.z,Math.sin(a)*rand(5,11),rand(-2,4),Math.cos(a)*rand(5,11),i%2?C.white:C.cyan,rand(.08,.2),.04,{g:0,drag:6,stretch:.07});}},
  // 보스 내려찍기: 바닥에서 크게 터짐
  bossImpact(e){const r=e.r||3;ring(e.x,.3,e.z,'orange',r*1.1,.5,{thick:2});ring(e.x,.32,e.z,'white',r*.7,.3);explode(e.x,.6,e.z,2.2);for(let i=0;i<16;i++){const a=i/16*Math.PI*2;smoke(e.x+Math.sin(a)*r*.7,.4,e.z+Math.cos(a)*r*.7,.9,rand(.7,1.1),{vx:Math.sin(a)*2.5,vz:Math.cos(a)*2.5,vy:.6,a:.4});}},
  // 다시 살아남: 청록 빛가루가 솟고 고리 두 겹
  respawn(e){const mine=e.id===0;ring(e.x,.25,e.z,mine?'cyan':'red',2.2,.6,{thick:1.4});ring(e.x,.27,e.z,'white',1.4,.4);glow(e.x,(e.y??0)+1,e.z,mine?'cyan':'red',2,.35);fan(e.x,(e.y??0)+.4,e.z,24,[mine?C.cyan:C.red,C.white],5,{upMin:1.2,upMax:2.4,lifeMin:.5,lifeMax:1,g:-1,drag:1.2,float:1});},
  iceHit(e){glow(e.x,e.y,e.z,'ice',1.1,.25);fan(e.x,e.y,e.z,12,[C.ice,C.white,C.cyan],8,{lifeMax:.45});ring(e.x,e.y,e.z,'ice',1.2,.3);},
};

// 폭발 한 번 (크기 k)
function explode(x,y,z,k){
  glow(x,y,z,'white',1.4*k,.07,{grow:2.5});
  glow(x,y,z,'hot',1.8*k,.16,{grow:1.8});
  glow(x,y+.2*k,z,'orange',2.8*k,.6,{grow:1.4,vy:1.2,a:1.4});
  glow(x,y+.1*k,z,'orange',1.9*k,.36,{grow:1.6,vy:.6});
  glow(x,.3,z,'red',3*k,.45,{grow:1.3,a:.7});
  for(let i=0;i<3;i++){const a=rand(0,6.3),d=rand(.4,.8)*k;glow(x+Math.sin(a)*d,y+rand(0,.6)*k,z+Math.cos(a)*d,i?'orange':'red',rand(1,1.5)*k,rand(.3,.45),{vy:1.5});}
  fan(x,y,z,Math.round(14+10*k),[C.hot,C.gold,C.orange,C.white],9+5*k,{upMin:.2,upMax:1.2,lifeMin:.3,lifeMax:.75});
  for(let i=0;i<Math.round(3+3*k);i++){const a=rand(0,6.3),sp=rand(3,6)*Math.sqrt(k);debris(x,y,z,Math.sin(a)*sp,rand(5,9),Math.cos(a)*sp,i%3?0x7d8894:0x4d5560,rand(.12,.24)*Math.min(1.6,k));}
  for(let i=0;i<Math.round(3+2*k);i++){const a=rand(0,6.3);smoke(x+Math.sin(a)*.4*k,y+.3,z+Math.cos(a)*.4*k,rand(.9,1.3)*k,rand(.9,1.4),{vx:Math.sin(a)*1.2,vz:Math.cos(a)*1.2,vy:rand(1,1.8),a:.75});}
  ring(x,.28,z,'orange',2.2*k,.38,{thick:1.6});
}

// 게임 효과 이름 → 새 PRESET. 여기 있는 것은 옛 그림을 그리지 않는다
const MAP={impact:'hit',slash:'slash',gruntPop:'pop',shockRing:'shockRing',jangStomp:'jangStomp',jangWarn:'jangWarn',smoke:'smoke',boltSpark:'boltSpark',boltBurst:'boltBurst',lootFlash:'lootFlash',coreCollect:'coreCollect',shock:'shock',bossImpact:'bossImpact',respawn:'respawn',iceHit:'iceHit',fxBlast:'blast',fxOverBlast:'overBlast'};
export const VFX_TYPES=new Set(Object.keys(MAP));

// render.js가 효과마다 부름. 처음 보면 터뜨리고, 옛 그림은 건너뛰라고 true
export function vfxEffect(e){
  const key=e.type==='impact'||!e.type?'impact':e.type,name=MAP[key];if(!name)return false;
  if(!st.seen.has(e)){st.seen.add(e);try{P[name](e);}catch{}}
  return true;
}

// ── 매 프레임 움직이고 그리기 ────────────────────────────
export function vfxFrame(r,arena,dt){
  const low=r.frameBudget?.mode==='performance',lim=low?LOW:MAX;
  // 옛 작은 상자 파티클 → 새 불꽃으로 바꿔 터뜨림
  if(0)for(const p of arena.particles||[])if(!st.seenP.has(p)){st.seenP.add(p);spark(p.x,p.y,p.z,p.vx*1.4,p.vy*1.2,p.vz*1.4,p.color??0xffb54a,Math.min(.7,(p.life||.6)*.8),.07);}
  // 순간 멈춤(타격감) 동안은 이펙트도 거의 멈춤
  const t=Math.min(.05,dt)*(arena.hitstop>0?.12:1);
  step(t);
  // 카메라를 향하도록 섬광 판을 세움
  const q=r.vp;let vx=0,vy=1,vz=0;if(q){vx=-q[2];vy=-q[6];vz=-q[10];const l=Math.hypot(vx,vy,vz)||1;vx/=l;vy/=l;vz/=l;}
  const yaw=Math.atan2(vx,vz),pitch=Math.acos(Math.max(-1,Math.min(1,vy)));
  drawDebris(r,lim.debris);
  // 연기: 부드러운 둥근 그림자 판을 카메라 쪽으로 세워 뭉게뭉게
  for(const s of st.smoke.slice(-lim.smoke)){const u=1-s.life/s.max;r.draw('shadow',s.x,s.y,s.z,yaw,s.size*(.7+u*1.3),0,pitch,Math.max(0,Math.min(.99,(1-u)*(.6+.4*(1-u))*s.a)));}
  drawSparks(r,lim.spark);
  for(const g of st.ring.slice(-lim.ring)){const u=1-g.life/g.max,e=1-(1-u)*(1-u)*(1-u);r.draw('vfx-ring-'+g.k+'-light',g.x,g.y,g.z,0,[g.size*(.25+e*.9),1,g.size*(.25+e*.9)],.6,0,Math.max(0,(1-u)*g.a));}
  for(const g of st.glow.slice(-lim.glow)){const u=1-g.life/g.max,fl=g.flicker?(.55+.45*Math.sin(r.clock*90+g.x*7)):1,s=g.size*(1+u*(g.grow-1));r.draw('halo-vfx-'+g.k,g.x,g.y,g.z,yaw,s,0,pitch,Math.min(.99,Math.max(0,(1-u)*(1-u*.4)*g.a*fl)));}
}

function step(t){
  for(const p of st.spark){p.life-=t;const d=Math.exp(-p.drag*t);p.vx*=d;p.vz*=d;p.vy=p.vy*d-p.g*t;p.x+=p.vx*t;p.y+=p.vy*t;p.z+=p.vz*t;if(p.y<.12&&!p.float){p.y=.12;p.vy=Math.abs(p.vy)*.3;p.vx*=.6;p.vz*=.6;}}
  for(const g of st.glow){g.life-=t;g.y+=g.vy*t;}
  for(const s of st.smoke){s.life-=t;s.x+=s.vx*t;s.y+=s.vy*t;s.z+=s.vz*t;s.vx*=.96;s.vz*=.96;}
  for(const g of st.ring)g.life-=t;
  for(const b of st.debris){b.life-=t;b.vy-=22*t;b.x+=b.vx*t;b.y+=b.vy*t;b.z+=b.vz*t;b.rx+=b.sx*t;b.ry+=b.sy*t;if(b.y<.15+b.size/2){b.y=.15+b.size/2;if(b.vy<-1.5){b.vy=-b.vy*.38;b.bounce++;}else b.vy=0;b.vx*=.72;b.vz*=.72;b.sx*=.7;b.sy*=.7;}}
  for(const k of ['spark','glow','smoke','ring','debris'])if(st[k].some(o=>o.life<=0))st[k]=st[k].filter(o=>o.life>0);
}

// 불꽃: 날아가는 방향으로 길게 늘린 빛 상자 수백 개를 한 번에 그림
function drawSparks(r,limit){
  const list=st.spark.slice(-limit),n=list.length;if(!n||!st.tmpl)return;const g=r.gl,T=st.tmpl,S=T.length;
  if(!st.batch){st.batch={b:g.createBuffer(),n:0};st.data=new Float32Array(MAX.spark*S);g.bindBuffer(g.ARRAY_BUFFER,st.batch.b);g.bufferData(g.ARRAY_BUFFER,st.data.byteLength,g.DYNAMIC_DRAW);r.meshes['vfxSparks-light']=st.batch;}
  const D=st.data;
  for(let i=0;i<n;i++){const p=list[i],u=p.life/p.max,sp=Math.hypot(p.vx,p.vy,p.vz)||1,fx=p.vx/sp,fy=p.vy/sp,fz=p.vz/sp;
    // 길이 방향 f, 옆 방향 s, 위 방향 w
    let sx=fz,sy=0,sz=-fx;const sl=Math.hypot(sx,sz)||1;sx/=sl;sz/=sl;const wx=fy*sz-fz*sy,wy=fz*sx-fx*sz,wz=fx*sy-fy*sx;
    const th=p.size*(.35+.65*u),len=th+sp*p.stretch*(.4+.6*u),fade=.35+.65*u,c=p.c,o=i*S;
    for(let j=0;j<S;j+=9){const a=T[j]*th,b=T[j+1]*th,d=T[j+2]*len,k=o+j;
      D[k]=p.x+sx*a+wx*b+fx*d;D[k+1]=p.y+sy*a+wy*b+fy*d;D[k+2]=p.z+sz*a+wz*b+fz*d;
      D[k+3]=T[j+3]*sx+T[j+4]*wx+T[j+5]*fx;D[k+4]=T[j+3]*sy+T[j+4]*wy+T[j+5]*fy;D[k+5]=T[j+3]*sz+T[j+4]*wz+T[j+5]*fz;
      D[k+6]=c[0]*fade+(1-fade)*.25;D[k+7]=c[1]*fade+(1-fade)*.12;D[k+8]=c[2]*fade+(1-fade)*.05;}}
  g.bindBuffer(g.ARRAY_BUFFER,st.batch.b);g.bufferSubData(g.ARRAY_BUFFER,0,D.subarray(0,n*S));st.batch.n=n*S/9;r.boundMesh=null;r.draw('vfxSparks-light',0,0,0,0,1,1.2);
}

// 쇳조각: 빙글빙글 돌며 떨어지고 바닥에서 통통 튐 (한 번에 그림, 빛은 받음)
function drawDebris(r,limit){
  const list=st.debris.slice(-limit),n=list.length;if(!n||!st.cube)return;const g=r.gl,T=st.cube,S=T.length;
  if(!st.debrisBatch){st.debrisBatch={b:g.createBuffer(),n:0};st.debrisData=new Float32Array(MAX.debris*S);g.bindBuffer(g.ARRAY_BUFFER,st.debrisBatch.b);g.bufferData(g.ARRAY_BUFFER,st.debrisData.byteLength,g.DYNAMIC_DRAW);r.meshes.vfxDebris=st.debrisBatch;}
  const D=st.debrisData;
  for(let i=0;i<n;i++){const b=list[i],s=b.size*Math.min(1,b.life*2.5),ca=Math.cos(b.rx),sa=Math.sin(b.rx),cb=Math.cos(b.ry),sb=Math.sin(b.ry),o=i*S,hot=Math.max(0,1-(b.max-b.life)*2.2);
    for(let j=0;j<S;j+=9){const k=o+j;let x=T[j],y=T[j+1],z=T[j+2];let y1=y*ca-z*sa,z1=y*sa+z*ca,x2=x*cb+z1*sb,z2=-x*sb+z1*cb;D[k]=b.x+x2*s;D[k+1]=b.y+y1*s;D[k+2]=b.z+z2*s;
      x=T[j+3];y=T[j+4];z=T[j+5];y1=y*ca-z*sa;z1=y*sa+z*ca;D[k+3]=x*cb+z1*sb;D[k+4]=y1;D[k+5]=-x*sb+z1*cb;
      // 막 튀어나온 조각은 벌겋게 달아 있다가 식음
      D[k+6]=b.c[0]+(1-b.c[0])*hot;D[k+7]=b.c[1]+(.5-b.c[1])*hot*.8;D[k+8]=b.c[2]*(1-hot);}}
  g.bindBuffer(g.ARRAY_BUFFER,st.debrisBatch.b);g.bufferSubData(g.ARRAY_BUFFER,0,D.subarray(0,n*S));st.debrisBatch.n=n*S/9;r.boundMesh=null;r.draw('vfxDebris');
}

// 시험·디버그용
export function vfxCounts(){return {spark:st.spark.length,glow:st.glow.length,debris:st.debris.length,smoke:st.smoke.length,ring:st.ring.length};}
export function vfxClear(){for(const k of ['spark','glow','debris','smoke','ring'])st[k]=[];}
