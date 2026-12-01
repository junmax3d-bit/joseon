// 도전 방 부적 3D 모양: 폭발 드럼통 · 쇠붙이 더미 · 칼바람 스위치 · 컨베이어 띠
// render.js가 buildRoomMeshes(renderer, Shape)를 부른다. 바닥 y=0, 크기 1칸 기준.
const C={red:0xe8432f,red2:0xb52c22,yellow:0xf2c230,black:0x1c1f24,dark:0x2d343e,dark2:0x20262e,steel:0x8b96a1,rivet:0x9aa3ad,cream:0xe9e0c9,orange:0xe8742a,rust:0x9a5422,cyan:0x72fbf0,green:0x4fd06a};

export function buildRoomMeshes(r,Shape){
  const m=(n,s)=>r.mesh(n,s);
  // 폭발 드럼통: 빨간 통 + 노랑·검정 띠 2줄 + 위 뚜껑과 경고 램프
  {const s=new Shape().cylinder(0,.5,0,.4,1,C.red,14);
   for(const y of [.25,.75]){for(let i=0;i<14;i++){const a=i*Math.PI/7;s.box(Math.cos(a)*.41,y,Math.sin(a)*.41,.19,.1,.19,i%2?C.black:C.yellow);}}
   s.cylinder(0,1.02,0,.36,.05,C.red2,14).cylinder(.14,1.08,.05,.07,.08,C.dark,8).cylinder(-.12,1.1,-.08,.08,.1,C.yellow,8);
   for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;s.box(Math.cos(a)*.42,.5,Math.sin(a)*.42,.06,.06,.06,C.rivet);}
   m('prop-barrel',s);}
  // 엽전 상자 (베면 엽전이 쏟아짐): 쇠 상자 + 짙은 모서리 기둥 + 뚜껑 가운데 금색 너트 문양
  // + 뚜껑 틈으로 삐져나온 금색 엽전 + 앞뒤 노란 표찰(엽전 그림) + 옆 손잡이. 크기 1.2칸 (부딪힘 판정 그대로)
  {const gold=0xf0a420,gold2=0xffcf45,brown=0x8a5410,s=new Shape().bevel(0,.36,0,1.08,.72,.98,0x4f5b67,.08);
   for(const x of [-1,1])for(const z of [-1,1])s.box(x*.5,.36,z*.45,.12,.73,.12,C.dark2);
   s.box(0,.735,0,1.12,.05,1.02,C.dark2).bevel(0,.77,0,.86,.05,.78,0x6e7b88,.03);
   s.box(0,.8,0,.86,.015,.08,C.dark2).box(0,.8,0,.08,.015,.78,C.dark2);
   s.cylinder(0,.81,0,.26,.05,gold,6).cylinder(0,.845,0,.14,.03,gold2,6).cylinder(0,.87,0,.06,.02,brown,6);
   for(const [x,z,r] of [[-.34,-.28,.2],[.36,.3,.5],[.3,-.33,1.1],[-.3,.34,.8]])s.cylinder(x,.82,z,.075,.06,r>.6?gold2:gold,6).cylinder(x,.86,z,.035,.02,brown,6);
   for(const z of [-1,1])s.bevel(0,.42,z*.5,.42,.24,.03,C.yellow,.02).box(0,.42,z*.515,.1,.1,.01,C.black).box(0,.42,z*.515,.2,.03,.01,C.black);
   for(const x of [-1,1])s.box(x*.56,.5,0,.04,.08,.36,C.steel).box(x*.56,.5,-.16,.06,.1,.05,C.dark).box(x*.56,.5,.16,.06,.1,.05,C.dark);
   m('prop-scrap',s);}
  // 칼바람 스위치 (톱니바퀴 모양): 받침 = 경고 테두리 + 짙은 판 + 새긴 톱니 홈.
  // 둘레 톱니 12개는 따로(prop-switch-tooth / -dim) → run-rooms.js가 다시 쓸 수 있을 때까지 하나씩 불을 켬(톱니가 맞춰지는 느낌)
  // 가운데 버튼 = 톱니 10개 달린 빨간 톱니바퀴 + 쇠 축 (켜짐 빨강 / 식는 중 회색)
  {const s=new Shape().cylinder(0,.05,0,1.02,.1,C.dark,20);
   for(let i=0;i<20;i++){const a=i*Math.PI/10;s.box(Math.cos(a)*.95,.08,Math.sin(a)*.95,.26,.06,.17,i%2?C.black:0x8a6a1c);}
   s.cylinder(0,.1,0,.8,.05,C.dark2,20).cylinder(0,.115,0,.56,.03,0x161b21,16);
   m('prop-switch',s);
   m('prop-switch-tooth',new Shape().bevel(0,0,0,.22,.1,.18,0xffc93a,.03).box(0,.055,0,.12,.02,.09,0xfff6c8));
   m('prop-switch-tooth-dim',new Shape().bevel(0,0,0,.2,.06,.16,0x3a424c,.03));
   const gear=(col,hi)=>{const g=new Shape().cylinder(0,0,0,.4,.14,col,14);
     for(let i=0;i<10;i++){const a=i*Math.PI/5;g.bevel(Math.cos(a)*.44,0,Math.sin(a)*.44,.14,.12,.14,col,.03);}
     g.cylinder(0,.08,0,.28,.03,hi,14).cylinder(0,.11,0,.13,.06,C.steel,8).cylinder(0,.15,0,.06,.03,C.rivet,6);
     for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.5;g.box(Math.cos(a)*.2,.1,Math.sin(a)*.2,.05,.03,.12,C.dark2);}
     return g;};
   m('prop-switch-on',gear(C.red,0xff8a7a));
   m('prop-switch-off',gear(0x6d7781,0x8b96a1));}
  // 무너진 바닥: 1×1 검은 구멍, 가장자리 주황 띠 (길이 1, x 방향)
  m('prop-hole',new Shape().box(0,0,0,1,.02,1,0x07090c));
  m('prop-hole-edge',new Shape().box(0,0,0,1,.03,.16,0xff7a2a));
  // 컨베이어 띠: 1×1 (render가 길이·폭을 늘림), 가장자리 레일
  {const s=new Shape().box(0,.02,0,1,.04,1,C.dark2).box(0,.045,.47,1,.05,.06,C.yellow).box(0,.045,-.47,1,.05,.06,C.yellow);m('prop-belt',s);}
  // 띠 위 화살표 (앞쪽 +z를 가리킴)
  {const s=new Shape().box(0,0,.28,.16,.03,.16,C.yellow);for(let i=1;i<6;i++)for(const k of [-1,1])s.box(k*i*.08,0,.28-i*.09,.16,.03,.16,C.yellow);m('prop-chevron',s);}
}
