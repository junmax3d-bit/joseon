// 보스 3D 모양 (기준 그림: 새그림/완성/boss-furnace*·boss-volt*·boss-frost*·boss-reactor*.png)
// 좀비 대장(render.js의 crusher)과 같은 재료 이름 규칙: unit-<보스>-<번호>-<base|over>-body/light/left/right/leg …
// over = 분노 모습 (체력 절반 아래). render.js가 몸통·팔·다리를 움직여 그린다.

export const BOSS_LOOKS=['crusher','furnace','volt','frost','reactor'];

const hex=(r,ox=0,oy=0,rot=Math.PI/6)=>Array.from({length:6},(_,i)=>[ox+r*Math.cos(rot+i*Math.PI/3),oy+r*Math.sin(rot+i*Math.PI/3)]);
const DK=0x2d343e,DK2=0x20262e,MT=0x8b96a1,BLK=0x1c1f24,CY=0x72fbf0;

// render.js의 finish와 같은 일: 재료 저장 + 부서질 때 날아갈 몸통·머리 조각
function finish(r,Shape,key,body,glow,deploy,thrust,L,R,leg){
  r.mesh(key+'-thrust',thrust);r.mesh(key+'-deploy',deploy);r.mesh(key+'-body',body);r.mesh(key+'-light',glow);
  for(const [part,center] of [['torso',1.1],['head',1.9]]){
    const piece=new Shape();
    for(const src of [body,glow,deploy])for(let k=0;k<src.v.length;k+=27){
      const y=(src.v[k+1]+src.v[k+10]+src.v[k+19])/3;if((y>=1.65)!==(part==='head'))continue;
      const tri=src.v.slice(k,k+27);for(let j=1;j<27;j+=9)tri[j]-=center;piece.v.push(...tri);
    }
    r.mesh(key+'-broken-'+part,piece);
  }
  r.mesh(key+'-left',L);r.mesh(key+'-right',R);r.mesh(key+'-leg',leg);
}
const stripes=(S,cx,cy,z,w,h,c1,c2)=>{S.bevel(cx,cy,z,w,h,.05,c1,.015);for(let x=-w/2+.06;x<w/2-.04;x+=.13)S.panel([[cx+x-.03,cy-h/2+.01],[cx+x+.02,cy-h/2+.01],[cx+x+.07,cy+h/2-.01],[cx+x+.02,cy+h/2-.01]],z+.03,.012,c2);return S;};

export function buildBossMeshes(r,Shape){
  for(let i=0;i<4;i++)for(const rage of [false,true]){
    const tag=rage?'over':'base';
    furnace(r,Shape,`unit-furnace-${i}-${tag}`,rage);
    volt(r,Shape,`unit-volt-${i}-${tag}`,rage);
    frost(r,Shape,`unit-frost-${i}-${tag}`,rage);
    reactor(r,Shape,`unit-reactor-${i}-${tag}`,rage);
  }
}

// ── 불 도깨비: 어두운 철 + 빨강·주황 판, 가슴 용암 기운 구슬, 등에 굴뚝 2개, 왼팔 쇳물 바가지, 오른팔 큰 집게
function furnace(r,Shape,key,rage){
  const D=rage?0x4a2c28:0x383038,RED=rage?0xff4a24:0xc23a24,OR=rage?0xffa040:0xe8742a,LAVA=rage?0xffe070:0xff8a1e,HOT=0xff5a1a;
  const body=new Shape(),glow=new Shape(),deploy=new Shape(),thrust=new Shape();
  body.bevel(0,.66,0,1.0,.26,.7,DK2).bevel(0,1.12,0,1.46,.92,.86,D).bevel(0,1.48,.02,1.3,.22,.8,RED,.06);
  for(const s of [-1,1])body.bevel(s*.42,1.08,.42,.5,.5,.08,RED,.05).box(s*.42,1.08,.47,.36,.04,.02,MT);
  body.panel(hex(.25,0,1.02),.43,.08,DK2);glow.panel(hex(.18,0,1.02),.48,.04,LAVA).panel(hex(.09,0,1.02),.5,.02,0xfff2b0);
  for(const [x,y,w,h] of [[-.62,1.2,.03,.4],[.62,1.2,.03,.4],[0,.82,.7,.03],[-.2,1.32,.03,.2],[.2,1.32,.03,.2]])glow.box(x,y,.44,w,h,.02,HOT);
  // 굴뚝 2개 + 불씨
  for(const s of [-1,1]){
    body.cylinder(s*.36,1.9,-.38,.17,.9,DK2,8).cylinder(s*.36,2.05,-.38,.2,.1,RED,8).cylinder(s*.36,2.36,-.38,.21,.08,DK,8);
    glow.cylinder(s*.36,2.42,-.38,.13,.05,rage?0xffe070:0xff7a2a,8);
  }
  // 작게 파묻힌 머리 + 주황 눈 줄
  body.bevel(0,1.72,.16,.52,.32,.46,D,.08).bevel(0,1.86,.14,.56,.08,.48,RED,.03).bevel(0,1.7,.39,.42,.1,.04,BLK,.02);
  glow.box(0,1.7,.415,.32,.04,.02,rage?0xfff0a0:0xffa030);
  for(const s of [-1,1])thrust.box(s*.3,1.0,-.52,.16,.32,.08,0xff6a2a);
  if(rage)for(const [x,y] of [[-.3,1.36],[.45,.95],[.1,1.6]])glow.box(x,y,.45,.12,.03,.02,0xffe070);
  // 왼팔: 쇳물 바가지
  const ladle=new Shape().bevel(0,.02,0,.6,.5,.66,RED,.08).cylinder(0,-.26,0,.17,.22,DK2,8).bevel(0,-.48,.04,.48,.34,.52,D,.06);
  ladle.cylinder(0,-.82,.14,.46,.42,RED,12).cylinder(0,-.95,.14,.48,.1,D,12).cylinder(0,-.6,.14,.52,.08,OR,12).cylinder(0,-.555,.14,.42,.06,LAVA,12).cylinder(0,-.52,.14,.2,.02,0xfff0a0,10);
  for(let k=0;k<3;k++)ladle.box(-.1+k*.12,-1.08-k*.06,.38,.08,.12,.08,LAVA);
  // 오른팔: 큰 집게
  const claw=new Shape().bevel(0,.02,0,.6,.5,.66,RED,.08).cylinder(0,-.26,0,.17,.22,DK2,8).bevel(0,-.52,.06,.62,.44,.66,D,.06);
  stripes(claw,0,-.52,.4,.46,.12,OR,BLK);
  for(const s of [-1,1])claw.bevel(s*.2,-.86,.28,.16,.42,.2,MT,.04).bevel(s*.14,-1.04,.44,.14,.14,.26,MT,.03);
  const leg=new Shape().bevel(0,.47,0,.48,.32,.52,D).cylinder(0,.3,0,.18,.14,DK2,8).bevel(0,.18,0,.5,.24,.56,RED).bevel(0,.06,.1,.58,.12,.7,DK2).box(0,.005,.1,.5,.02,.6,HOT);
  finish(r,Shape,key,body,glow,deploy,thrust,ladle,claw,leg);
}

// ── 거미 요괴: 둥근 발전기 몸통 + 노랑 줄무늬, 앞쪽 청록 육각 기운 구슬과 눈 여러 개, 등에 테슬라 석등 2개 + 번개
// 팔 2개 = 앞다리, 다리 2개 = 뒷다리 (render.js가 걷는 모습으로 흔든다)
function volt(r,Shape,key,rage){
  const D=0x3a4048,YEL=rage?0xffb020:0xf2c230,EYE=rage?0xff3a2a:0xffd84a,CORE=rage?0xff6a3a:0x5ff8ff,COIL=rage?0xff5a2a:0x3fc8d8,ARC=rage?0xffe070:0x9ff6ff;
  const body=new Shape(),glow=new Shape(),deploy=new Shape(),thrust=new Shape();
  body.bevel(0,.72,0,.8,.24,.7,DK2).cylinder(0,1.12,0,.82,.72,D,12).cylinder(0,1.5,0,.7,.12,DK,12).cylinder(0,1.56,0,.36,.06,MT,10);
  for(let k=0;k<10;k++){const a=k*Math.PI/5;body.bevel(Math.sin(a)*.8,1.12,Math.cos(a)*.8,.22,.3,.1,k%2?BLK:YEL,.02);}
  body.bevel(0,1.1,.78,.56,.44,.1,DK2,.05);glow.panel(hex(.17,0,1.08),.84,.05,CORE).panel(hex(.08,0,1.08),.87,.02,0xffffff);
  for(const [x,y] of [[-.3,1.36],[-.12,1.42],[.12,1.42],[.3,1.36]])glow.box(x,y,.74,.1,.06,.03,EYE);
  for(const s of [-1,1])thrust.box(s*.3,1.0,-.82,.14,.24,.08,CY);
  // 테슬라 석등 2개 (머리 쪽)
  for(const s of [-1,1]){
    body.cylinder(s*.34,1.72,-.12,.16,.3,DK2,8);
    for(let k=0;k<4;k++)body.cylinder(s*.34,1.9+k*.12,-.12,.14-k*.015,.06,COIL,10).cylinder(s*.34,1.96+k*.12,-.12,.08,.06,DK,8);
    glow.cylinder(s*.34,2.44,-.12,.11,.14,YEL,10).cylinder(s*.34,2.52,-.12,.08,.06,0xffffff,8);
  }
  for(let k=0;k<5;k++)glow.box(-.24+k*.12,2.5+(k%2?.06:-.04),-.12,.13,.025,.025,ARC);
  if(rage)for(const [x,y,z] of [[-.7,1.3,.3],[.66,1.0,.4],[.2,1.6,-.5]])glow.box(x,y,z,.16,.03,.03,ARC);
  // 앞다리 (팔): 위로 꺾인 마디 + 노랑 줄무늬 + 뾰족한 발
  const front=(side)=>{const o=side;const a=new Shape().cylinder(0,.02,0,.2,.26,DK2,8)
      .bevel(o*.22,.16,.18,.44,.22,.26,YEL,.05).bevel(o*.46,.12,.32,.22,.26,.22,DK2,.04)
      .bevel(o*.52,-.36,.42,.2,.86,.2,D,.05);
    stripes(a,o*.52,-.3,.53,.18,.36,YEL,BLK);
    a.bevel(o*.52,-.82,.46,.16,.2,.16,DK2,.03).bevel(o*.52,-.95,.5,.26,.08,.3,MT,.03).box(o*.52,-.7,.55,.08,.06,.02,CY);
    if(rage&&side>0){a.box(o*.52,-.5,.56,.12,.04,.04,0xffe070).box(o*.58,-.58,.56,.04,.1,.04,0xff8a2a);}return a;};
  const leg=new Shape().bevel(0,.86,-.24,.3,.3,.3,YEL,.05).bevel(0,.5,-.08,.22,.6,.22,D,.04).bevel(0,.14,.04,.18,.26,.18,DK2,.03).bevel(0,.04,.06,.32,.08,.36,MT,.03).box(0,.62,.08,.06,.12,.02,CY);
  finish(r,Shape,key,body,glow,deploy,thrust,front(-1),front(1),leg);
}

// 빙 둘러 놓은 작은 상자로 세운 고리 (x-y 평면): 도깨비 왕 등 뒤 후광 고리. tilt>0이면 비스듬히 누움
const haloRing=(S,cx,cy,z,r,n,size,c,tilt=0,ph=0)=>{for(let k=0;k<n;k++){const a=(k+ph)/n*Math.PI*2;S.box(cx+Math.cos(a)*r,cy+Math.sin(a)*r*(1-tilt),z+Math.sin(a)*r*tilt,size,size,size*.9,c);}return S;};

// ── 얼음 귀신 (챕터 4, 기준 그림: 새그림/완성/boss-frost*.png)
// 넓적하고 낮은 냉각 압축기 몸통 + 짧고 넓은 다리 4개(앞 2개는 몸통에 붙임), 등에 냉각 탱크 3개 줄지어,
// 왼팔 = 거대한 쇄빙 드릴, 오른팔 = 얼음 엉긴 큰 망치, 가슴 육각 기운 구슬, 가장자리 고드름과 서리
function frost(r,Shape,key,rage){
  const D=rage?0x2c3442:0x343c48,ICE=rage?0xa8d8ff:0xc4e6fa,ICE2=rage?0x6fb4ee:0x8cc6ea,FR=0xeef8ff,
    CORE=rage?0x2a6bff:0x7fe8ff,EYE=rage?0x4a8aff:0x9ff4ff,GL=rage?0x4f9bff:0x8fe6ff;
  const body=new Shape(),glow=new Shape(),deploy=new Shape(),thrust=new Shape();
  // 낮고 넓은 몸통
  body.bevel(0,.62,0,1.5,.24,1.06,DK2).bevel(0,1.0,0,1.72,.58,1.2,D,.09).bevel(0,1.33,0,1.56,.1,1.08,ICE2,.04);
  for(const s of [-1,1]){body.bevel(s*.64,1.04,.2,.4,.46,.84,ICE,.06).box(s*.86,1.3,0,.06,.06,1.16,FR);}
  body.box(0,1.3,.61,1.6,.06,.06,FR);
  // 가슴 육각 기운 구슬 (약점)
  body.panel(hex(.27,0,.98),.6,.08,DK2);glow.panel(hex(.2,0,.98),.66,.04,CORE).panel(hex(.1,0,.98),.69,.02,0xffffff);
  for(const [x,y,w,h] of [[-.46,.92,.22,.04],[.46,.92,.22,.04],[0,.7,.6,.035]])glow.box(x,y,.62,w,h,.02,GL);
  // 작게 파묻힌 머리 + 눈 줄
  body.bevel(0,1.5,.3,.62,.26,.42,D,.07).bevel(0,1.47,.5,.5,.1,.05,BLK,.02);
  glow.box(-.13,1.47,.53,.14,.04,.02,EYE).box(.13,1.47,.53,.14,.04,.02,EYE);
  // 고드름 (앞 가장자리)
  for(let k=0;k<7;k++){const x=-.66+k*.22,h=.1+((k*37)%3)*.05;body.box(x,1.24-h/2,.62,.05,h,.05,ICE).box(x,1.2-h,.62,.025,.05,.025,FR);}
  // 앞다리 2개 (짧고 넓게 + 미끄럼 방지 스파이크)
  for(const s of [-1,1]){body.bevel(s*.68,.4,.5,.36,.46,.36,D,.05).bevel(s*.68,.12,.56,.46,.14,.46,ICE2,.03);
    for(let k=-1;k<=1;k++)body.box(s*.68+k*.14,.03,.8,.06,.06,.1,MT);}
  // 등의 냉각 탱크 3개 + 파이프
  for(let k=-1;k<=1;k++){const x=k*.5;
    body.cylinder(x,1.44,-.34,.22,.08,DK2,10).cylinder(x,1.92,-.34,.23,.08,DK,10).cylinder(x,1.97,-.34,.12,.05,MT,8);
    glow.cylinder(x,1.68,-.34,.19,.42,rage?0x5aa8ff:0x8fe0ff,10);
    body.box(x,1.68,-.12,.04,.42,.04,DK2);
    if(rage)glow.box(x+.06,1.7,-.14,.03,.3,.02,0xffffff).box(x-.05,1.6,-.14,.1,.03,.02,0xffffff);}
  body.cylX(0,1.62,-.6,.06,1.3,MT,8);
  for(const s of [-1,1])thrust.box(s*.3,1.0,-.64,.16,.3,.08,0xbff4ff);
  // 분노: 얼음 갑옷이 깨져 떠다니는 조각
  if(rage)for(const [x,y,z] of [[-.95,1.5,.3],[.98,1.2,-.2],[.4,2.2,.1],[-.5,2.3,-.5],[0,.5,.75]])glow.box(x,y,z,.1,.14,.06,ICE);
  // 왼팔: 쇄빙 드릴 (아래로 뾰족하게)
  const drill=new Shape().bevel(0,.02,0,.62,.5,.66,ICE2,.08).box(0,.28,.29,.5,.05,.06,FR).box(.06,.285,0,.14,.04,.2,FR).cylinder(0,-.26,0,.17,.22,DK2,8).bevel(0,-.48,.04,.56,.32,.58,D,.06);
  drill.box(0,-.48,.34,.4,.05,.02,GL);
  for(let k=0;k<7;k++){const rr=.32-k*.042;drill.cylinder(0,-.72-k*.1,.08,Math.max(.03,rr),.1,k%2?ICE2:ICE,10);
    const a=k*1.2;drill.box(Math.cos(a)*rr*.9,-.72-k*.1,.08+Math.sin(a)*rr*.9,.06,.06,.06,FR);}
  drill.box(0,-1.46,.08,.04,.1,.04,FR);
  // 오른팔: 얼음 엉긴 큰 망치
  const ham=new Shape().bevel(0,.02,0,.62,.5,.66,ICE2,.08).box(0,.28,.29,.5,.05,.06,FR).box(.06,.285,0,.14,.04,.2,FR).cylinder(0,-.26,0,.17,.22,DK2,8).cylinder(0,-.56,.06,.1,.5,DK2,8);
  ham.bevel(0,-.98,.1,.82,.46,.6,ICE,.08).bevel(0,-.98,.1,.86,.12,.64,MT,.03).bevel(0,-.98,.42,.18,.18,.04,D,.02);
  ham.box(-.3,-.98,.42,.04,.3,.02,GL).box(.3,-.98,.42,.04,.3,.02,GL);
  for(let k=0;k<4;k++)ham.box(-.3+k*.2,-1.26-(k%2)*.05,.1,.05,.12+(k%2)*.08,.05,FR);
  const leg=new Shape().bevel(0,.47,0,.46,.3,.52,D).cylinder(0,.3,0,.18,.14,DK2,8).bevel(0,.18,0,.54,.24,.6,ICE2).bevel(0,.06,.08,.62,.12,.74,DK2);
  for(let k=-1;k<=1;k++)leg.box(k*.18,.02,.44,.07,.06,.12,MT);
  finish(r,Shape,key,body,glow,deploy,thrust,drill,ham,leg);
}

// ── 도깨비 왕 (챕터 5 마지막 보스, 기준 그림: 새그림/완성/boss-reactor*.png)
// 보라·자홍 플라스마 + 청록 테두리. 가슴 한가운데 유리관 속 플라스마 노심, 등 뒤에 겹친 금속 고리 2개(후광),
// 왼팔 = 거대한 플라스마 대포, 오른팔 = 세 갈래 큰 집게, 머리 위 왕관 같은 냉각 핀, 굵은 두 다리 + 발밑 보라 빛
function reactor(r,Shape,key,rage){
  const D=rage?0x3a2a44:0x2f2a3a,PU=rage?0x8a3ab0:0x6a3a90,PL=rage?0xff6af0:0xd85cff,PL2=rage?0xffd0ff:0xf0a8ff,TE=0x52f0e6;
  const body=new Shape(),glow=new Shape(),deploy=new Shape(),thrust=new Shape();
  body.bevel(0,.68,0,1.0,.26,.72,DK2).bevel(0,1.14,0,1.4,.9,.9,D,.09).bevel(0,1.56,0,1.6,.24,.96,PU,.07);
  for(const s of [-1,1]){body.bevel(s*.56,1.1,.38,.34,.6,.12,PU,.05);glow.box(s*.73,1.1,.45,.03,.5,.02,TE);}
  glow.box(0,1.56,.49,1.3,.03,.02,TE);
  // 가슴 노심: 육각 테 + 유리관 속 소용돌이
  body.panel(hex(.34,0,1.08),.44,.1,DK2);
  glow.panel(hex(.27,0,1.08),.5,.03,PL).panel(hex(.17,0,1.08),.53,.02,PL2).panel(hex(.07,0,1.08),.55,.02,0xffffff);
  for(let k=0;k<6;k++){const a=k*Math.PI/3+.3;glow.box(Math.cos(a)*.2,1.08+Math.sin(a)*.2,.56,.1,.03,.01,0xffffff);}
  // 분노: 가슴 갑옷 일부가 날아가 안쪽 재료가 드러나고 틈마다 플라스마
  if(rage){body.box(.36,1.28,.46,.2,.16,.04,MT).box(-.3,.82,.46,.18,.1,.04,MT);
    for(const [x,y] of [[.36,1.28],[-.3,.82],[.6,.9],[-.55,1.4]])glow.box(x,y,.49,.14,.035,.02,PL2);}
  // 머리 + 왕관 냉각 핀
  body.bevel(0,1.86,.08,.56,.34,.5,D,.08).bevel(0,1.84,.34,.44,.1,.04,BLK,.02);
  glow.box(-.12,1.84,.37,.14,.04,.02,PL2).box(.12,1.84,.37,.14,.04,.02,PL2);
  for(let k=-2;k<=2;k++){const h=.34-Math.abs(k)*.07;body.bevel(k*.11,2.06+h/2,.04,.07,h,.3,k%2?DK:PU,.02);glow.box(k*.11,2.04+h,.2,.04,.04,.02,TE);}
  // 등 뒤 금속 고리 2개 (겹친 후광)
  body.box(0,1.5,-.5,.2,.2,.2,DK2);
  haloRing(body,0,1.75,-.62,1.05,24,.13,DK,.5);haloRing(glow,0,1.75,-.62,1.05,24,.1,PL,.5,.5);
  haloRing(body,0,1.85,-.7,.82,20,.11,DK2,.72);haloRing(glow,0,1.85,-.7,.82,20,.08,rage?PL2:TE,.72,.5);
  if(rage)for(let k=0;k<8;k++){const a=k*Math.PI/4+.2;glow.box(Math.cos(a)*1.22,1.75+Math.sin(a)*.61,-.62+Math.sin(a)*.61,.08,.08,.04,0xffd0ff);}
  for(const s of [-1,1])thrust.box(s*.32,1.0,-.52,.16,.32,.08,PL);
  // 왼팔: 거대한 플라스마 대포 (포구가 아래)
  const cannon=new Shape().bevel(0,.02,0,.66,.54,.7,PU,.08).box(0,.29,.3,.56,.04,.05,TE).box(0,.29,-.3,.56,.04,.05,TE).cylinder(0,-.26,0,.18,.22,DK2,8);
  cannon.cylinder(0,-.72,.08,.34,.7,D,12);for(let k=0;k<4;k++)cannon.cylinder(0,-.5-k*.15,.08,.36,.04,DK2,12);
  cannon.cylinder(0,-1.1,.08,.38,.1,PU,12);
  for(let k=0;k<4;k++)cannon.box(0,-.56-k*.15,.44,.16,.04,.02,PL);cannon.cylinder(0,-1.17,.08,.26,.04,PL2,12);
  // 오른팔: 세 갈래 큰 집게
  const claw=new Shape().bevel(0,.02,0,.66,.54,.7,PU,.08).box(0,.29,.3,.56,.04,.05,TE).box(0,.29,-.3,.56,.04,.05,TE).cylinder(0,-.26,0,.18,.22,DK2,8).bevel(0,-.54,.06,.56,.42,.6,D,.06);
  claw.box(0,-.54,.37,.36,.04,.02,TE);
  for(const [x,z] of [[-.22,.22],[.22,.22],[0,-.14]])claw.bevel(x,-.92,z,.13,.36,.13,MT,.03).bevel(x*1.25,-1.16,z+.06,.11,.2,.11,DK2,.03).box(x*1.3,-1.28,z+.1,.06,.08,.06,MT);
  const leg=new Shape().bevel(0,.5,0,.56,.36,.6,D).cylinder(0,.3,0,.2,.14,DK2,8).bevel(0,.18,0,.62,.26,.66,PU).bevel(0,.06,.08,.7,.12,.8,DK2).box(0,.005,.08,.62,.02,.72,PL);
  leg.box(.31,.18,.1,.02,.18,.5,TE);
  finish(r,Shape,key,body,glow,deploy,thrust,cannon,claw,leg);
}
