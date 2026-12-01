// 동료 검객 4종 3D 모양 (기준 그림: 새그림/완성/pets-sheet.png, pets-sheet-side.png · 주인공 검객과 같은 재질: 크림 판 + 어두운 철 + 육각 검객 + 청록 눈)
// 이름: pet-<id> = 몸통, pet-<id>-spin = 빙글빙글 도는 재료 (있으면 render.js가 몸통 위에 돌려 그림)
// 원점 = 몸 가운데, 앞쪽 = +z. 게임에서는 주인공 어깨 뒤에 떠다닌다.

const C={
  cream:0xeee6d0,cream2:0xd2c6ab,dark:0x2d343e,dark2:0x1f252d,steel:0x8b96a1,rivet:0xa3acb5,
  eye:0x7ff8ff,eyeDeep:0x1a5f6e,orange:0xe8742a,yellow:0xf2c230,red:0xff5a48,green:0x6fd06a,
  violet:0x8f8cf0,flame:0xffb43a,
};
const oct=(r,ox=0,oy=0)=>Array.from({length:8},(_,i)=>[ox+r*Math.cos(Math.PI/8+i*Math.PI/4),oy+r*Math.sin(Math.PI/8+i*Math.PI/4)]);

// 공통 얼굴: 어두운 화면 + 빛나는 눈 2개 (z = 얼굴 앞면)
function face(S,y,z,w=.3,eyeGap=.08){
  S.bevel(0,y,z,w,.16,.04,C.dark2,.03);
  for(const x of [-eyeGap,eyeGap])S.box(x,y+.01,z+.025,.06,.07,.01,C.eye);
  return S;
}
// 아래 추진기: 짧은 원통 + 주황 불빛
function thruster(S,x,y,z){S.cylinder(x,y,z,.07,.08,C.dark,8).cylinder(x,y-.06,z,.05,.03,C.flame,8);return S;}

export function buildPetMeshes(r,Shape){
  const mesh=(n,s)=>r.mesh(n,s);

  // 버디 (청록): 동글동글 정찰 드론. 큰 외눈 + 귀 날개 + 머리 위 프로펠러
  {const c=0x74d9cc,s=new Shape();
   s.bevel(0,0,0,.46,.4,.42,C.cream,.14).bevel(0,-.16,0,.4,.1,.38,c,.04);
   s.panel(oct(.13,0,.02),.215,.04,C.dark2).panel(oct(.08,0,.02),.24,.02,C.eye).box(0,.04,.252,.03,.03,.01,0xffffff);
   for(const x of [-1,1])s.bevel(x*.27,.04,-.02,.1,.2,.26,c,.04).box(x*.33,.04,-.02,.02,.12,.18,C.cream2);
   s.cylinder(0,.24,0,.05,.1,C.dark,8);
   thruster(s,0,-.22,0);
   mesh('pet-buddy',s);
   const p=new Shape().cylinder(0,.31,0,.05,.04,C.yellow,8);for(const [x,z] of [[1,0],[-1,0]])p.bevel(x*.17,.31,z,.28,.02,.07,c,.01);
   mesh('pet-buddy-spin',p);}

  // 스크래퍼 (노랑): 쇠붙이 줍는 드론. 넓은 몸통 + 아래로 매달린 자석 팔 2개
  {const c=0xffd264,s=new Shape();
   s.bevel(0,.02,0,.56,.3,.4,c,.1).bevel(0,.2,-.02,.4,.08,.32,C.cream,.04);
   face(s,.04,.2,.32,.09);
   for(const x of [-.2,.2])s.box(x,.18,.205,.04,.03,.01,C.rivet);
   for(const x of [-1,1])s.cylX(x*.3,.06,-.02,.1,.06,C.dark,10).cylX(x*.33,.06,-.02,.04,.04,C.orange,8);
   for(const x of [-1,1]){
     s.cylinder(x*.31,.02,0,.08,.14,C.dark,8);
     s.box(x*.31,-.14,.02,.05,.2,.05,C.steel);
     s.bevel(x*.31,-.27,.02,.18,.06,.1,C.red,.02).box(x*.31-.06,-.32,.02,.05,.08,.1,C.red).box(x*.31+.06,-.32,.02,.05,.08,.1,C.red);
     s.box(x*.31-.06,-.37,.02,.05,.03,.1,C.steel).box(x*.31+.06,-.37,.02,.05,.03,.1,C.steel);
   }
   thruster(s,0,-.15,-.05);
   s.cylinder(0,.25,0,.05,.06,C.dark,8).cylinder(0,.3,0,.07,.05,C.yellow,8);
   mesh('pet-scrapper',s);}

  // 빌더 (초록): 안전모를 쓴 치료 드론. 크림 몸 + 주황 안전모 + 렌치 팔
  {const c=0x95dc87,s=new Shape();
   s.bevel(0,-.04,0,.42,.34,.38,C.cream,.12).bevel(0,-.18,0,.36,.08,.34,c,.03);
   s.bevel(0,.16,-.01,.46,.12,.44,C.orange,.06).bevel(0,.23,-.01,.32,.06,.32,C.orange,.03).box(0,.21,.2,.48,.03,.08,C.orange);
   s.box(0,.25,0,.06,.04,.34,C.yellow);
   face(s,-.03,.19,.28,.08);
   s.bevel(-.28,-.04,0,.1,.16,.18,c,.03);
   s.bevel(.28,-.04,0,.1,.16,.18,c,.03).box(.3,-.04,.16,.04,.04,.22,C.steel);
   s.box(.3,-.04,.3,.1,.04,.04,C.steel).box(.27,-.04,.33,.03,.04,.05,C.steel).box(.33,-.04,.33,.03,.04,.05,C.steel);
   s.box(-.3,-.04,.14,.04,.04,.12,C.steel).box(-.34,-.04,.22,.03,.05,.08,C.steel).box(-.26,-.04,.22,.03,.05,.08,C.steel);
   thruster(s,0,-.24,-.02);
   mesh('pet-builder',s);}

  // 기운 병 (보라청): 세운 전지 몸통 + 청록 충전 눈금 + 위 단자 + 도는 전기 고리
  {const c=0x9caee2,s=new Shape();
   s.cylinder(0,0,0,.2,.46,c,10).cylinder(0,.2,0,.22,.07,C.cream,10).cylinder(0,-.2,0,.22,.07,C.cream,10);
   s.cylinder(0,.28,0,.08,.08,C.steel,8).cylinder(0,.33,0,.05,.03,C.yellow,8);
   s.bevel(0,.08,.19,.26,.13,.05,C.dark2,.03);for(const x of [-.06,.06])s.box(x,.09,.22,.05,.06,.01,C.eye);
   for(let k=0;k<3;k++)s.box(0,-.04-k*.06,.205,.14,.035,.01,k?C.eyeDeep:C.eye);
   for(const x of [-1,1])s.bevel(x*.22,0,0,.07,.24,.12,C.violet,.03).box(x*.25,.15,0,.02,.12,.02,C.dark).box(x*.25,.22,0,.04,.04,.04,C.eye);
   thruster(s,0,-.27,0);
   mesh('pet-battery',s);
   const ring=new Shape().ring(.34,.025,C.eye,24);for(let i=0;i<2;i++){const a=i*Math.PI;ring.bevel(Math.cos(a)*.33,0,Math.sin(a)*.33,.07,.07,.07,C.yellow,.02);}
   mesh('pet-battery-spin',ring);}
}
