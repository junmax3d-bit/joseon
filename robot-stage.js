// 대장간 검객 무대: 검객마다 성격에 맞는 조명 색·배경 무늬·움직이는 효과.
// 검객 3D 그림(투명 배경)을 가운데 두고, 뒤(배경)와 앞(입자)을 2D로 그려 계속 움직입니다.
// 검객 몸의 빛 색(key)·테두리 빛 색(rim)은 render.js portrait()에 넘겨 3D 조명에 씁니다.

export const STAGE_LOOKS={
 // 검객 · 기동형: 시원한 청록 바람, 비스듬히 스치는 바람 줄기
 scout:{main:[53,224,255],hi:[200,252,255],key:[.94,1.02,1.1],rim:[.1,.46,.6],motif:'wind'},
 // 불워크 · 중갑옷형: 아래에서 올라오는 용광로 빛, 육각 갑옷 조각, 떠오르는 불티
 heavy:{main:[255,124,36],hi:[255,214,120],key:[1.12,.98,.84],rim:[.62,.27,.05],motif:'forge'},
 // 검객 · 던지기형: 연두 조준경 고리가 돌고, 훑는 조준선
 engineer:{main:[150,255,80],hi:[232,255,170],key:[.98,1.06,.94],rim:[.3,.56,.08],motif:'target'},
 // 브레이커 · 타격형: 붉은 충격파가 퍼지고, 금 간 바닥, 튀는 불꽃
 striker:{main:[255,58,72],hi:[255,184,80],key:[1.12,.94,.9],rim:[.66,.12,.1],motif:'impact'},
 // 벡터 · 고속형: 보라·분홍 속도선이 빠르게 지나감
 runner:{main:[196,107,255],hi:[255,128,232],key:[1.03,.95,1.1],rim:[.44,.16,.6],motif:'speed'},
 // 바스티온 · 방어형: 파란 육각 보호막이 숨 쉬듯 빛남
 sentinel:{main:[77,139,255],hi:[205,228,255],key:[.94,1,1.12],rim:[.16,.3,.68],motif:'shield'},
};
const HOT=[255,170,60];
// 대장간에서 보이는 공격 자세: 때리는 순간에 멈춘 모습. combo 3 = 두 팔 내리치기, 1/2 = 한 팔 지르기
export const STAGE_POSE={scout:{combo:2},heavy:{combo:3},engineer:{combo:2},striker:{combo:3},runner:{combo:1},sentinel:{combo:3}};
export const stageLook=id=>STAGE_LOOKS[id]||STAGE_LOOKS.scout;
// 각성: 같은 성격 색에 뜨거운 주황을 섞고 더 밝게
export function lightFor(id,over){const L=stageLook(id),pose=STAGE_POSE[id]||STAGE_POSE.scout;return over?{pose,key:L.key.map((v,i)=>v*[1.08,1,.92][i]),rim:L.rim.map((v,i)=>Math.min(1,v*.6+[.5,.32,.08][i]))}:{pose,key:L.key,rim:L.rim};}

const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${Math.max(0,Math.min(1,a)).toFixed(3)})`;
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const TAU=Math.PI*2;

function hexPath(ctx,x,y,r,rot=0){ctx.moveTo(x+r*Math.cos(rot),y+r*Math.sin(rot));for(let i=1;i<=6;i++){const a=rot+i*TAU/6;ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));}}

// ── 성격별 무늬: back(검객 뒤) · front(검객 앞) ──
const MOTIFS={
 wind:{
  back(ctx,W,H,L,t,k){const cx=W/2,cy=H*.5;ctx.lineCap='round';
   for(let i=0;i<3;i++){const r=120+i*42,a0=t*(.5+i*.18)+i*2.1;ctx.strokeStyle=rgba(L.main,.16*k);ctx.lineWidth=10-i*2;ctx.beginPath();ctx.arc(cx,cy,r,a0,a0+1.4);ctx.stroke();}
   for(let i=0;i<16;i++){const sp=180+rnd(i)*220,len=40+rnd(i+9)*80,x=((rnd(i+3)*(W+300)+t*sp)%(W+300))-150,y=30+rnd(i+5)*H*.78;ctx.strokeStyle=rgba(L.hi,.12+.12*rnd(i+7));ctx.lineWidth=1.5+rnd(i+2)*2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y+len*.22);ctx.stroke();}},
  front(ctx,W,H,L,t,k){ctx.lineCap='round';for(let i=0;i<4;i++){const sp=420+rnd(i+40)*260,len=70+rnd(i+41)*60,x=((rnd(i+42)*(W+400)+t*sp)%(W+400))-200,y=H*.25+rnd(i+43)*H*.6;ctx.strokeStyle=rgba(L.hi,.32*k);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y+len*.22);ctx.stroke();}}},
 forge:{
  back(ctx,W,H,L,t,k){ctx.strokeStyle=rgba(L.main,.09*k);ctx.lineWidth=2;ctx.beginPath();const r=30;for(let row=0;row<9;row++)for(let col=0;col<10;col++){const x=col*r*1.5,y=row*r*1.732+(col%2)*r*.866;hexPath(ctx,x,y-20,r*.92);}ctx.stroke();
   const g=ctx.createLinearGradient(0,H,0,H*.35);g.addColorStop(0,rgba(L.main,.55*k*(.9+.1*Math.sin(t*3.1))));g.addColorStop(1,rgba(L.main,0));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);},
  front(ctx,W,H,L,t,k){for(let i=0;i<26;i++){const sp=40+rnd(i)*70,life=(rnd(i+1)*H+t*sp)%H,y=H-life,x=rnd(i+2)*W+Math.sin(t*1.7+i)*14,s=1.4+rnd(i+3)*2.4,a=(1-life/H)*.9*k;ctx.fillStyle=rgba(i%3?L.main:L.hi,a);ctx.beginPath();ctx.arc(x,y,s,0,TAU);ctx.fill();}}},
 target:{
  back(ctx,W,H,L,t,k){const cx=W/2,cy=H*.5;ctx.strokeStyle=rgba(L.main,.07);ctx.lineWidth=1;ctx.beginPath();for(let x=0;x<=W;x+=32){ctx.moveTo(x,0);ctx.lineTo(x,H);}for(let y=0;y<=H;y+=32){ctx.moveTo(0,y);ctx.lineTo(W,y);}ctx.stroke();
   ctx.lineWidth=3;ctx.setLineDash([22,14]);ctx.lineDashOffset=-t*40;ctx.strokeStyle=rgba(L.main,.28*k);ctx.beginPath();ctx.arc(cx,cy,150,0,TAU);ctx.stroke();
   ctx.setLineDash([6,10]);ctx.lineDashOffset=t*60;ctx.strokeStyle=rgba(L.hi,.22*k);ctx.beginPath();ctx.arc(cx,cy,186,0,TAU);ctx.stroke();ctx.setLineDash([]);
   ctx.strokeStyle=rgba(L.hi,.35*k);ctx.lineWidth=3;for(let i=0;i<4;i++){const a=i*TAU/4+t*.35;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*160,cy+Math.sin(a)*160);ctx.lineTo(cx+Math.cos(a)*204,cy+Math.sin(a)*204);ctx.stroke();}},
  front(ctx,W,H,L,t,k){const y=(t*90)%(H+60)-30,g=ctx.createLinearGradient(0,y-26,0,y+4);g.addColorStop(0,rgba(L.main,0));g.addColorStop(1,rgba(L.hi,.22*k));ctx.fillStyle=g;ctx.fillRect(0,y-26,W,30);}},
 impact:{
  back(ctx,W,H,L,t,k){const cx=W/2,cy=H*.5;ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.08);for(let i=0;i<12;i++){const a=i*TAU/12;ctx.fillStyle=rgba(i%2?L.main:L.hi,(.07+.05*Math.sin(t*2.4+i))*k);ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,W,a,a+TAU/30);ctx.closePath();ctx.fill();}ctx.restore();
   for(let n=0;n<2;n++){const p=((t+n*.8)%1.6)/1.6;ctx.strokeStyle=rgba(L.main,(1-p)*.5*k);ctx.lineWidth=8*(1-p)+1;ctx.beginPath();ctx.ellipse(cx,H*.875,40+p*230,(40+p*230)*.2,0,0,TAU);ctx.stroke();}
   ctx.strokeStyle=rgba(L.hi,.28*k);ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<7;i++){let x=cx,y=H*.875;ctx.moveTo(x,y);const a=Math.PI+(i+.5)/7*Math.PI;for(let s=0;s<4;s++){x+=Math.cos(a+(rnd(i*9+s)-.5)*.9)*34;y+=Math.sin(a)*-.18*34*(rnd(i+s)>.5?1:-1)+ (s%2?3:-3);ctx.lineTo(x,y);}}ctx.stroke();},
  front(ctx,W,H,L,t,k){const cx=W/2,cy=H*.6;ctx.lineCap='round';for(let i=0;i<14;i++){const life=((t*1.3+rnd(i))%1),a=rnd(i+20)*TAU,d=60+life*200,len=10+12*(1-life);ctx.strokeStyle=rgba(i%2?L.hi:L.main,(1-life)*.85*k);ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.7);ctx.lineTo(cx+Math.cos(a)*(d+len),cy+Math.sin(a)*(d+len)*.7);ctx.stroke();}}},
 speed:{
  back(ctx,W,H,L,t,k){ctx.lineCap='round';for(let i=0;i<22;i++){const sp=500+rnd(i)*600,len=60+rnd(i+1)*160,x=((rnd(i+2)*(W+500)+t*sp)%(W+500))-250,y=12+rnd(i+3)*(H-24);ctx.strokeStyle=rgba(i%3?L.main:L.hi,.1+.14*rnd(i+4));ctx.lineWidth=1+rnd(i+5)*3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y);ctx.stroke();}
   ctx.lineWidth=6;ctx.lineJoin='round';for(let i=0;i<3;i++){const x=((t*220+i*70)%(W+140))-70;ctx.strokeStyle=rgba(L.hi,.1*k);ctx.beginPath();ctx.moveTo(x,H*.34);ctx.lineTo(x+26,H*.42);ctx.lineTo(x,H*.5);ctx.stroke();}},
  front(ctx,W,H,L,t,k){ctx.lineCap='round';for(let i=0;i<5;i++){const sp=900+rnd(i+60)*500,len=90+rnd(i+61)*90,x=((rnd(i+62)*(W+600)+t*sp)%(W+600))-300,y=H*.2+rnd(i+63)*H*.7;ctx.strokeStyle=rgba(L.hi,.36*k);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y);ctx.stroke();}}},
 shield:{
  back(ctx,W,H,L,t,k){const cx=W/2,cy=H*.52,R=178,pulse=.5+.5*Math.sin(t*1.8);ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.clip();
   const g=ctx.createRadialGradient(cx,cy,R*.2,cx,cy,R);g.addColorStop(0,rgba(L.main,0));g.addColorStop(1,rgba(L.main,(.2+.12*pulse)*k));ctx.fillStyle=g;ctx.fillRect(cx-R,cy-R,R*2,R*2);
   ctx.strokeStyle=rgba(L.hi,(.1+.08*pulse)*k);ctx.lineWidth=2;ctx.beginPath();const r=24;for(let row=-8;row<=8;row++)for(let col=-8;col<=8;col++)hexPath(ctx,cx+col*r*1.5,cy+row*r*1.732+(col&1)*r*.866,r*.9);ctx.stroke();
   const sy=cy-R+((t*70)%(R*2.6));const s=ctx.createLinearGradient(0,sy-30,0,sy+30);s.addColorStop(0,rgba(L.hi,0));s.addColorStop(.5,rgba(L.hi,.22*k));s.addColorStop(1,rgba(L.hi,0));ctx.fillStyle=s;ctx.fillRect(cx-R,sy-30,R*2,60);ctx.restore();
   ctx.strokeStyle=rgba(L.hi,(.45+.25*pulse)*k);ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.stroke();},
  front(ctx,W,H,L,t,k){for(let i=0;i<12;i++){const life=(t*.25+rnd(i))%1,x=W/2+(rnd(i+5)-.5)*300,y=H*.85-life*H*.6;ctx.fillStyle=rgba(L.hi,Math.sin(life*Math.PI)*.6*k);ctx.beginPath();hexPath(ctx,x,y,3+rnd(i+6)*3);ctx.fill();}}},
};

// 각성: 검객 둘레에 지지직 튀는 전기
function arcs(ctx,W,H,color,t){const seed=Math.floor(t*12);ctx.strokeStyle=rgba(color,.75);ctx.lineWidth=2;ctx.lineJoin='round';for(let n=0;n<3;n++){if(rnd(seed*7+n)<.35)continue;let a=rnd(seed*3+n)*TAU,x=W/2+Math.cos(a)*110,y=H*.5+Math.sin(a)*130;ctx.beginPath();ctx.moveTo(x,y);for(let s=0;s<5;s++){x+=(rnd(seed+n*11+s)-.5)*36;y+=(rnd(seed+n*13+s+5)-.5)*36;ctx.lineTo(x,y);}ctx.stroke();}}

export function paintStage(ctx,W,H,frame,over,t,sprite){const base=stageLook(frame),k=over?1.35:1;const L=over?{...base,main:mix(base.main,HOT,.45),hi:mix(base.hi,[255,236,180],.35)}:base;const cx=W/2,fy=H*.875;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 // 바닥색: 성격 색이 아주 조금 섞인 어두운 방
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,rgba(mix(L.main,[6,10,16],.9),1));g.addColorStop(.6,rgba(mix(L.main,[10,16,24],.8),1));g.addColorStop(1,'#05080c');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // 검객 뒤 빛
 g=ctx.createRadialGradient(cx,H*.46,10,cx,H*.46,W*.56);g.addColorStop(0,rgba(L.main,(.36+.05*Math.sin(t*2))*k));g.addColorStop(1,rgba(L.main,0));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.globalCompositeOperation='lighter';MOTIFS[L.motif].back(ctx,W,H,L,t,k);
 // 위에서 내리꽂는 조명 기둥
 ctx.beginPath();ctx.moveTo(cx-46,0);ctx.lineTo(cx+46,0);ctx.lineTo(cx+165,fy);ctx.lineTo(cx-165,fy);ctx.closePath();g=ctx.createLinearGradient(0,0,0,fy);g.addColorStop(0,rgba(L.hi,.2*k));g.addColorStop(1,rgba(L.hi,.02));ctx.fillStyle=g;ctx.fill();
 // 발밑 빛 웅덩이
 ctx.save();ctx.translate(cx,fy);ctx.scale(1,.22);g=ctx.createRadialGradient(0,0,0,0,0,180);g.addColorStop(0,rgba(L.hi,.5*k));g.addColorStop(.45,rgba(L.main,.32*k));g.addColorStop(1,rgba(L.main,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,180,0,TAU);ctx.fill();ctx.restore();
 ctx.restore();
 // 검객 (살짝 떠서 숨 쉬듯)
 if(sprite)ctx.drawImage(sprite,0,Math.sin(t*1.6)*2.2,W,H);
 ctx.save();ctx.globalCompositeOperation='lighter';MOTIFS[L.motif].front(ctx,W,H,L,t,k);if(over)arcs(ctx,W,H,L.hi,t);ctx.restore();
 // 가장자리 어둡게
 ctx.save();g=ctx.createRadialGradient(cx,H*.5,H*.32,cx,H*.5,W*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}

// ── 계속 움직이게: 화면에 있는 검객 미리보기마다 30fps로 다시 그림, 화면에서 빠지면 멈춤 ──
const views=new Map();let raf=0,last=0;
const still=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{return false;}};
export function showRobotStage(canvas,rendered,frame,over){let v=views.get(canvas);if(!v){v={buf:document.createElement('canvas')};views.set(canvas,v);}v.buf.width=rendered.width;v.buf.height=rendered.height;const b=v.buf.getContext('2d');b.clearRect(0,0,v.buf.width,v.buf.height);b.drawImage(rendered,0,0);v.frame=frame;v.over=over;draw(canvas,v,performance.now()/1000);if(!raf&&!still())raf=requestAnimationFrame(loop);}
function draw(canvas,v,t){const ctx=canvas.getContext('2d');paintStage(ctx,canvas.width,canvas.height,v.frame,v.over,t,v.buf);}
function loop(now){raf=0;const due=now-last>=32;if(due)last=now;for(const [c,v] of views){if(!c.isConnected){views.delete(c);continue;}if(due)draw(c,v,now/1000);}if(views.size)raf=requestAnimationFrame(loop);}
