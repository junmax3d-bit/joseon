// 싸움터 물건 3D 모양: 장승·만들기 부적·보급 상자·방벽
// 기준 그림: 새그림/완성/device-sheet-a.png, device-sheet-b.png, props-sheet-a.png, props-sheet-b.png, props-sheet-c-front.png
// render.js가 다른 모양을 다 만든 뒤 buildPropMeshes(renderer, Shape)를 불러 같은 이름의 옛 모양을 덮어쓴다.
// 좌표: 바닥이 y=0, 앞쪽이 +z. 장승 머리(…-barrel)는 조준 방향으로 돌아간다.

import {THEMES} from './stage-themes.js';

const C={
  cream:0xe9e0c9,cream2:0xd2c6ab,dark:0x2d343e,dark2:0x20262e,steel:0x8b96a1,rivet:0x9aa3ad,
  orange:0xe8742a,yellow:0xf2c230,red:0xff4a3a,cyan:0x72fbf0,purple:0xb04ad8,purpleGlow:0xff6cff,
  ice:0x8fe6ff,iceDeep:0x2f6fc0,shield:0x7fe9ff,green:0x4fd06a,greenDark:0x2f7d44,flame:0xffb43a,
  wood:0xc9732e,wood2:0x9a5422,teal:0x2f8f94,grey:0x6f757c,black:0x1c1f24,
};

const oct=(r,ox=0,oy=0)=>Array.from({length:8},(_,i)=>[ox+r*Math.cos(Math.PI/8+i*Math.PI/4),oy+r*Math.sin(Math.PI/8+i*Math.PI/4)]);
const circle=(r,n=12,ox=0,oy=0)=>Array.from({length:n},(_,i)=>[ox+r*Math.cos(i*2*Math.PI/n),oy+r*Math.sin(i*2*Math.PI/n)]);

// 바닥에 엽전으로 박는 팔각 받침 (모든 부적 공통). accent = 부적 대표 색
function base(S,accent,r=.55){
  S.cylinder(0,.07,0,r,.14,C.dark,8).cylinder(0,.17,0,r*.86,.08,C.dark2,8);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;S.bevel(Math.cos(a)*r*.78,.17,Math.sin(a)*r*.78,.26,.12,.26,accent,.04);}
  for(let i=0;i<4;i++){const a=i*Math.PI/2;S.box(Math.cos(a)*r*.86,.15,Math.sin(a)*r*.86,.07,.05,.07,C.rivet);}
  return S;
}

// 노랑·검정 경고 줄무늬 띠 (x 방향으로 len, 위치 y,z)
function stripes(S,len,y,z,h=.08,n=6){
  const w=len/n;for(let i=0;i<n;i++)S.box(-len/2+w*(i+.5),y,z,w*.98,h,.03,i%2?C.black:C.yellow);
  return S;
}

export function buildPropMeshes(r,Shape){
  const mesh=(name,s)=>r.mesh(name,s);

  // ── 자동 대포: 받침 + 탄약 상자 (몸통), 둥근 머리 + 굵은 포신 + 청록 포구 (조준 따라 회전)
  {const b=base(new Shape(),C.orange);b.cylinder(0,.36,0,.3,.34,C.cream,10).cylinder(0,.52,0,.22,.08,C.dark,10);
   b.bevel(-.42,.36,-.12,.26,.26,.22,C.orange,.04).box(-.42,.51,-.12,.14,.04,.05,C.dark).box(-.55,.36,-.12,.01,.12,.14,C.cyan);
   mesh('turret-base',b);
   const h=new Shape().bevel(0,.82,0,.62,.52,.62,C.cream,.18).bevel(0,1.03,-.04,.4,.12,.5,C.orange,.05).box(0,1.1,.02,.16,.04,.12,C.yellow);
   for(const s of [-1,1])h.cylX(s*.31,.82,0,.17,.06,C.orange,12).cylX(s*.33,.82,0,.09,.06,C.dark,10);
   h.panel(oct(.15,0,.8),.5,.42,C.dark).panel(oct(.19,0,.8),.73,.12,C.dark2).panel(oct(.11,0,.8),.8,.02,C.cyan);
   mesh('turret-barrel',h);}

  // ── 속사 장승: 노랑 몸통 + 탄띠 (받침), 총열은 좌우 두 묶음이 번갈아 쏨
  {const b=base(new Shape(),C.yellow);b.cylinder(0,.34,0,.28,.3,C.cream,10);
   b.bevel(0,.82,0,.6,.5,.58,C.cream,.17).bevel(0,1.02,-.04,.42,.12,.48,C.yellow,.05).box(0,1.09,-.18,.18,.03,.1,C.dark);
   for(const s of [-1,1])b.cylX(s*.3,.82,0,.15,.06,C.yellow,12).cylX(s*.32,.82,0,.08,.06,C.dark,10);
   b.bevel(-.4,.42,-.1,.22,.36,.26,C.dark,.04);for(let k=0;k<4;k++)b.box(-.4,.32+k*.08,.04,.16,.04,.04,C.flame);
   mesh('rapid-base',b);
   const g=new Shape();for(const [x,y] of [[-.06,.86],[.06,.86],[0,.76]])g.panel(oct(.055,x,y),.55,.5,C.dark).panel(oct(.06,x,y),.8,.03,C.flame);
   g.panel(oct(.14,0,.82),.4,.08,C.yellow);
   mesh('rapid-barrel',g);}

  // ── 만들기 부적 6종 (device-<id>)
  // 충격 지뢰: 납작한 원판 + 빨간 버튼 + 경고 줄무늬 테두리
  {const s=new Shape().cylinder(0,.06,0,.5,.12,C.dark,16);
   for(let i=0;i<16;i++){const a=i*Math.PI/8;s.bevel(Math.cos(a)*.46,.08,Math.sin(a)*.46,.17,.09,.12,i%2?C.black:C.yellow,.02);}
   s.cylinder(0,.16,0,.4,.08,C.cream,16).cylinder(0,.22,0,.14,.08,C.red,12).cylinder(0,.27,0,.09,.03,0xff8a7a,10);
   for(let i=0;i<6;i++){const a=i*Math.PI/3;s.box(Math.cos(a)*.3,.21,Math.sin(a)*.3,.05,.03,.05,C.rivet);}
   mesh('device-mine',s);}
  // 충격파 부적: 보라 받침 + 크림 기둥(보라 빛 홈) + 위에 빛나는 고리
  {const s=base(new Shape(),C.purple);s.panel(oct(.2,0,.62),0,.4,C.cream).bevel(0,.62,0,.44,.5,.44,C.cream,.08);
   for(const [x,z] of [[0,.225],[0,-.225],[.225,0],[-.225,0]])s.box(x,.62,z,x?.02:.08,.34,z?.02:.08,C.purpleGlow);
   s.cylinder(0,.95,0,.08,.3,C.dark,8).bevel(0,1.12,0,.2,.12,.2,C.cream,.04);
   for(let i=0;i<12;i++){const a=i*Math.PI/6;s.bevel(Math.cos(a)*.42,1.12,Math.sin(a)*.42,.2,.12,.2,C.purpleGlow,.05);}
   for(let i=0;i<3;i++){const a=i*2*Math.PI/3;s.bevel(Math.cos(a)*.42,1.12,Math.sin(a)*.42,.18,.2,.18,C.cream,.05);}
   mesh('device-pulse',s);}
  // 냉각 부적: 얼음 탱크 + 크림·파랑 띠 + 위로 뿜는 노즐 + 서리
  {const s=base(new Shape(),C.iceDeep);s.cylinder(0,.62,0,.3,.6,C.ice,12);
   for(const y of [.32,.92])s.cylinder(0,y,0,.36,.12,C.cream,8);
   for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;s.bevel(Math.cos(a)*.34,.92,Math.sin(a)*.34,.14,.14,.14,C.iceDeep,.03);}
   s.cylinder(0,1.06,0,.12,.16,C.dark,8).cylinder(0,1.17,0,.09,.06,C.cream,8);
   for(let i=0;i<5;i++){const a=i*1.3;s.bevel(Math.cos(a)*.3,1.0,Math.sin(a)*.3,.12,.06,.12,0xf2fbff,.03);}
   mesh('device-frost',s);}
  // 보호막 부적: 세운 둥근 청록 방패판 + 크림 테 + 가운데 육각 기운 구슬 + 주황 안테나 2개
  {const s=base(new Shape(),C.teal);s.bevel(0,.32,0,.3,.24,.3,C.cream,.06);
   s.panel(circle(.5,16,0,.82),0,.06,C.shield);
   for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*.5,y=.82+Math.sin(a)*.5;s.bevel(x,y,0,.17,.17,.12,i%2?C.teal:C.cream,.04);}
   s.panel(oct(.12,0,.82),.05,.06,C.cream).panel(oct(.07,0,.82),.09,.03,C.cyan);
   for(const x of [-.24,.24])s.box(x,1.32,-.06,.04,.3,.04,C.dark).bevel(x,1.5,-.06,.07,.1,.07,C.flame,.02);
   mesh('device-shield',s);}
  // 치료 부적: 크림 치료대 + 초록 십자 화면 + 집게 팔
  {const s=base(new Shape(),C.greenDark);s.bevel(0,.44,0,.78,.42,.52,C.cream,.08).bevel(0,.67,0,.7,.05,.46,C.teal,.02);
   for(const y of [.4,.52])s.box(.12,y,.265,.26,.08,.02,C.dark).box(.12,y,.28,.1,.02,.01,C.flame);
   s.box(-.22,.48,.265,.04,.18,.02,C.steel).box(-.16,.48,.265,.04,.18,.02,C.steel);
   s.box(-.2,.86,-.12,.06,.34,.06,C.dark).bevel(-.2,1.06,-.08,.34,.26,.08,C.cream,.05).box(-.2,1.06,-.03,.14,.05,.02,C.green).box(-.2,1.06,-.03,.05,.14,.02,C.green);
   s.cylinder(.26,.74,-.1,.07,.1,C.dark,8).box(.26,.92,-.1,.06,.3,.06,C.cream).box(.26,1.07,0,.06,.06,.24,C.cream).bevel(.2,1.0,.12,.04,.12,.04,C.flame,.01).bevel(.32,1.0,.12,.04,.12,.04,C.flame,.01);
   mesh('device-repair',s);}
  // 가속 부적: 노랑 화살표 받침 + 위로 향한 노즐 2개 (주황 불꽃)
  {const s=base(new Shape(),C.yellow,.6);s.bevel(0,.32,0,.86,.22,.62,C.yellow,.08);
   s.panel([[-.26,.2],[0,.42],[.26,.2],[.26,.28],[0,.5],[-.26,.28]],0,.01,C.dark);
   for(const y of [.36,.47])s.box(0,y,.315,.36,.05,.02,0xffe58a);
   for(const x of [-.28,.28]){s.cylinder(x,.6,-.1,.14,.36,C.cream,10).cylinder(x,.8,-.1,.1,.06,C.dark,10).cylinder(x,.9,-.1,.08,.16,C.flame,8);}
   mesh('device-boost',s);}

  // ── 보급 상자 4종 (supply-crates.js의 mesh 이름)
  const corners=(S,w,h,d,c)=>{for(const x of [-1,1])for(const y of [0,1])for(const z of [-1,1])S.bevel(x*w/2,y?h-.06:.06,z*d/2,.16,.16,.16,c,.04);for(const x of [-1,1])for(const z of [-1,1])S.box(x*(w/2-.02),h/2,z*(d/2+.005),.04,.04,.03,C.rivet);};
  // 나무 상자 (집어서 던짐)
  {const s=new Shape().bevel(0,.45,0,.88,.88,.88,C.wood,.05);
   for(let k=0;k<4;k++)s.box(0,.14+k*.21,.445,.84,.02,.01,C.wood2).box(0,.14+k*.21,-.445,.84,.02,.01,C.wood2).box(.445,.14+k*.21,0,.01,.02,.84,C.wood2).box(-.445,.14+k*.21,0,.01,.02,.84,C.wood2);
   s.box(0,.45,.45,.06,.8,.02,C.wood2);corners(s,.88,.9,.88,C.steel);
   mesh('crate',s);}
  // 일반 보급: 청록 철 상자 + 앞 육각 표시 + 위 손잡이
  {const s=new Shape().bevel(0,.46,0,.9,.9,.9,C.teal,.08);corners(s,.9,.92,.9,C.grey);
   s.panel(oct(.17,0,.46),.455,.03,C.cream2).panel(oct(.11,0,.46),.47,.02,C.teal);
   s.box(0,.95,0,.36,.05,.12,C.steel);for(const x of [-.38,.38])s.box(x,.46,.455,.04,.5,.02,C.cream2);
   mesh('crate-basic',s);}
  // 강화 보급: 회색 두꺼운 철 상자 + 주황 띠 2줄 + 버클
  {const s=new Shape().bevel(0,.5,0,1.0,.98,.9,C.grey,.08);corners(s,1.0,1.0,.9,0x4c535b);
   for(const x of [-.22,.22]){s.box(x,.5,0,.14,1.0,.92,C.orange);s.bevel(x,.52,.47,.16,.14,.04,C.steel,.02).box(x,.52,.495,.07,.05,.01,C.dark);}
   s.box(0,.62,.455,.36,.03,.01,C.dark).box(0,.4,.455,.36,.03,.01,C.dark);
   mesh('crate-reinforced',s);}
  // 중형 보급: 큰 노랑 철 상자 + 손잡이 + 잠금쇠 + 경고 줄무늬
  {const s=new Shape().bevel(0,.6,0,1.25,1.18,.95,C.yellow,.1);corners(s,1.25,1.2,.95,C.grey);
   s.box(0,1.21,0,.62,.05,.12,C.steel).box(-.3,1.14,0,.06,.14,.1,C.steel).box(.3,1.14,0,.06,.14,.1,C.steel);
   s.bevel(0,.82,.49,.24,.18,.06,C.steel,.03).box(0,.82,.52,.1,.06,.02,C.dark);
   stripes(s,.9,.3,.485,.16,8);s.box(0,.6,.485,1.05,.02,.01,0xb88a18);
   mesh('crate-heavy',s);}

  // ── 방벽: 길이 1.6짜리 한 칸. render.js가 벽 길이만큼 이어 붙인다 (회색 판 + 양끝 기둥 + 위 경고 줄무늬 + 받침 발)
  {const s=new Shape();
   s.bevel(0,.6,0,1.3,.9,.32,0xb9bec4,.05);for(const x of [-.43,0,.43])s.box(x,.6,.165,.01,.86,.01,0x8a9097);
   for(const x of [-.55,-.2,.2,.55])for(const y of [.32,.88])s.box(x,y,.17,.05,.05,.02,C.rivet);
   for(const z of [.165,-.165])stripes(s,1.3,1.13,z,.14,7);
   s.bevel(0,1.13,0,1.32,.16,.3,C.dark,.03);
   for(const x of [-.72,.72]){s.bevel(x,.62,0,.22,1.24,.36,0x5d646c,.05).bevel(x,.1,0,.3,.2,.9,0x5d646c,.05).box(x,.24,.42,.08,.05,.05,C.rivet).box(x,.24,-.42,.08,.05,.05,C.rivet).box(x,.75,.185,.08,.36,.02,C.yellow);}
   for(const x of [-.72,.72])s.panel([[x-.11,.2],[x+.11,.2],[x+.04,.9],[x-.04,.9]],.27,.06,0x5d646c).panel([[x-.11,.2],[x+.11,.2],[x+.04,.9],[x-.04,.9]],-.27,.06,0x5d646c);
   mesh('barricade',s);}

  buildHazardMeshes(mesh,Shape);
}

// ── 함정과 울타리 (props-sheet-b, props-sheet-c)
function buildHazardMeshes(mesh,Shape){
  // 벽 톱 받침: render.js가 y=.45에 그림 → 바닥은 로컬 y≈-.25. 칼바람은 로컬 y=.3에서 돈다
  {const s=new Shape().cylinder(0,-.2,0,.72,.1,C.dark,8);
   for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;s.bevel(Math.cos(a)*.66,-.15,Math.sin(a)*.66,.22,.06,.22,i%2?C.black:C.yellow,.02);}
   s.cylinder(0,.05,0,.16,.42,C.steel,8);
   s.bevel(0,-.08,-.62,1.9,.16,.2,C.dark,.04);for(const x of [-.98,.98])s.bevel(x,.0,-.62,.26,.4,.3,C.cream2,.05).box(x,.0,-.465,.14,.26,.01,C.yellow).box(x,.0,-.46,.05,.26,.01,C.black);
   s.bevel(0,.5,-.34,.9,.14,.36,C.orange,.06).bevel(0,.38,-.5,.9,.3,.1,C.orange,.04);for(const x of [-.32,.32])s.box(x,.58,-.34,.06,.03,.06,C.rivet);
   s.bevel(0,.62,-.42,.24,.1,.16,C.dark,.03).box(0,.69,-.42,.16,.05,.1,C.flame);
   mesh('sawBase',s);}
  for(const [name,c] of [['sawIdle',0x8a96a2],['sawWarn',C.yellow],['sawActive',C.red]]){
   const g=new Shape().cylinder(0,0,0,.56,.07,0xc9d0d6,16);
   for(let i=0;i<14;i++){const a=i*Math.PI*2/14;g.box(Math.cos(a)*.6,0,Math.sin(a)*.6,.13,.06,.13,0xb6bec6).box(Math.cos(a+.12)*.66,0,Math.sin(a+.12)*.66,.07,.05,.07,0xdfe4e8);}
   g.cylinder(0,.02,0,.42,.05,0x9aa3ac,16).cylinder(0,.05,0,.2,.1,c,10).cylinder(0,.1,0,.1,.04,C.dark,8);
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3;g.box(Math.cos(a)*.31,.04,Math.sin(a)*.31,.1,.04,.1,c);}
   mesh(name,g);}

  // 빛줄기 기둥: 회색 육각 기둥 + 크림 뚜껑 + 양쪽 빨간 렌즈 + 경고 줄무늬 받침 (천천히 돈다)
  {const s=new Shape().cylinder(0,.1,0,.62,.2,C.dark,8);
   for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;s.bevel(Math.cos(a)*.52,.3,Math.sin(a)*.52,.3,.2,.3,i%2?C.black:C.yellow,.03);}
   s.cylinder(0,.32,0,.5,.22,C.cream2,8).cylinder(0,.8,0,.4,.8,0x3a3f47,6).cylinder(0,1.26,0,.47,.16,C.cream,6).cylinder(0,1.37,0,.36,.06,C.cream2,6);
   for(const z of [-1,1])s.bevel(0,.95,z*.38,.28,.28,.12,C.dark,.04).box(0,.95,z*.45,.17,.17,.03,C.red).box(0,.95,z*.465,.08,.08,.01,0xffb0a0);
   for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;s.box(Math.cos(a)*.38,1.26,Math.sin(a)*.38,.06,.05,.06,C.rivet);}
   mesh('laserCore',s);}

  // 얼음판: 반지름 1짜리 육각 얼음 (render.js가 [r,1,r]로 늘림)
  {const s=new Shape().cylinder(0,.205,0,1,.04,0x9fdcf6,6).cylinder(0,.226,0,.9,.01,0xd9f6ff,6);
   for(const [x,z,w,d] of [[-.2,.1,.9,.03],[.25,-.2,.03,.7],[.4,.35,.5,.03],[-.45,-.3,.03,.5],[-.05,-.5,.6,.03]])s.box(x,.232,z,w,.006,d,0x8fcbe8);
   mesh('iceDisc',s);}

  // 바닥 분출구: 둥근 철 테 + 격자 + 크림 고정쇠 4개 (지역 색 테는 얇게만)
  for(const t of THEMES){
   const s=new Shape().cylinder(0,.03,0,2.25,.07,0x2b3038,24).cylinder(0,.05,0,1.82,.05,0x10161c,24);
   for(let k=-3;k<=3;k++){const o=k*.45,half=Math.sqrt(Math.max(0,1.8*1.8-o*o));s.box(o,.08,0,.1,.04,half*2,0x58606a).box(0,.085,o,half*2,.04,.1,0x58606a);}
   for(let i=0;i<4;i++){const a=i*Math.PI/2;s.bevel(Math.cos(a)*2.0,.1,Math.sin(a)*2.0,.6,.14,.6,C.cream2,.08).box(Math.cos(a)*2.0,.18,Math.sin(a)*2.0,.12,.04,.12,C.rivet);}
   s.ring(2.3,.08,t.accent,40);
   mesh('theme-vent-'+t.id,s);}

  // 울타리 한 칸 (길이 2, x 방향): 왼쪽 끝 기둥 + 가로대 2개 + 줄무늬 판. 오른쪽 끝은 다음 칸/모서리 기둥이 맡는다
  {const s=new Shape(),post=(x)=>{s.bevel(x,.12,0,.42,.24,.46,C.dark,.06).bevel(x,.55,0,.3,.7,.32,0x3a3f47,.04).box(x,.42,0,.32,.1,.34,C.yellow).bevel(x,.95,0,.38,.2,.4,C.cream2,.08).box(x,1.06,0,.08,.03,.08,C.rivet);};
   post(-.83);
   for(const y of [.32,.78])s.bevel(.17,y,0,1.7,.08,.1,0x4a5058,.03);
   s.box(.17,.55,.06,1.5,.18,.04,C.cream2);for(let i=0;i<7;i++)s.box(-.42+i*.2,.55,.085,.1,.16,.01,i%2?C.yellow:C.black);
   mesh('fence',s);}
  // 모서리 기둥: 굵은 팔각 기둥 + 노랑 갑옷 + 꼭대기 호박색 철망 등
  {const s=new Shape().cylinder(0,.1,0,.42,.2,C.dark,8).cylinder(0,.6,0,.32,.8,0x3a3f47,8);
   for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;s.bevel(Math.cos(a)*.3,.42,Math.sin(a)*.3,.2,.26,.2,C.yellow,.04);}
   s.cylinder(0,1.06,0,.4,.16,C.cream2,8).cylinder(0,1.2,0,.18,.12,C.dark,8).cylinder(0,1.32,0,.13,.16,C.flame,8);
   for(let i=0;i<4;i++){const a=i*Math.PI/2;s.box(Math.cos(a)*.14,1.32,Math.sin(a)*.14,.03,.18,.03,C.dark);}
   mesh('fenceCorner',s);}
  // 조선 검객: 위 쇠 울타리 대신 나무 울타리 + 돌 기둥으로 덮어씀 (같은 이름이라 그리는 쪽은 그대로)
  {const WD=0x7a5236,WL=0x9a6c46,WK=0x4a3220,ST=0x8a8478,SL=0xa8a294,s=new Shape();
   s.bevel(-.83,.5,0,.26,1.0,.26,WK,.05).bevel(-.83,1.04,0,.34,.1,.34,WL,.04);
   for(const y of [.34,.74])s.bevel(.17,y,0,1.74,.14,.12,WD,.04);
   for(let i=0;i<4;i++)s.bevel(-.5+i*.42,.55,.07,.12,.82,.06,WL,.03);
   mesh('fence',s);}
  {const s=new Shape().bevel(0,.12,0,.62,.24,.62,0x6e695e,.06).bevel(0,.62,0,.48,.8,.48,0x8a8478,.06).bevel(0,1.1,0,.6,.16,.6,0xa8a294,.06).bevel(0,1.26,0,.36,.16,.36,0x8a8478,.05);
   mesh('fenceCorner',s);}
}

// 울타리 그리기: 길이 len짜리 선을 길이 2 칸으로 나눔 (x,z = 선 가운데, yaw = 0이면 x 방향)
export const FENCE_LEN=2;
export function fenceSegments(x,z,yaw,len){
  const n=Math.max(1,Math.round(len/FENCE_LEN)),seg=len/n,c=Math.cos(yaw),s=Math.sin(yaw),out=[];
  for(let i=0;i<n;i++){const o=-len/2+seg*(i+.5);out.push({x:x+o*c,z:z-o*s,yaw,scale:[seg/FENCE_LEN,1,1]});}
  return out;
}

// 방벽 그리기: 벽 하나(b.w × b.d)를 1.6 길이 칸으로 이어 붙임
export const BARRICADE_LEN=1.6;
export function barricadeSegments(b){
  const along=b.w>=b.d,L=along?b.w:b.d,thick=along?b.d:b.w,n=Math.max(1,Math.round(L/BARRICADE_LEN)),seg=L/n,out=[];
  for(let i=0;i<n;i++){const o=-L/2+seg*(i+.5);out.push({x:b.x+(along?o:0),z:b.z+(along?0:o),yaw:along?0:Math.PI/2,scale:[seg/BARRICADE_LEN,1,Math.max(.7,thick)]});}
  return out;
}
