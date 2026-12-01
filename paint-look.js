// 도색: 바르면 주인공 검객의 큰 갑옷 색(밝은 면 + 그늘진 면)이 이 색으로 바뀐다.
// 검객마다 대표색 띠(검객 파랑 등)는 그대로 남아서 어떤 검객인지 알아볼 수 있다.
// render.js drawCharacter가 robotPaint로 넘기고 셰이더가 색을 바꿔 칠한다. 무늬 그림은 paint-tex.js가 불러와 갑옷 면에 입힘 (그림 오기 전엔 색만)
// 숫자만 고치면 됨 ↓  (색은 도색 견본 그림과 맞춤)
export const PAINT_LOOK={
  pulse:{main:0xf69c4c},  // 임팩트 기운 구슬 · 주황
  scrap:{main:0xf5c531},  // 만들기 키트 · 노랑
  flux:{main:0x47e1cc},   // 고속 기운 병 · 청록
  guard:{main:0x8c9ede},  // 중갑옷 패널 · 강철 하늘
  repair:{main:0x84df75}, // 회수 술법 · 연두
  drive:{main:0xb070e0},  // 경량 구동계 · 보라
};
const SHADE=.8; // 그늘진 갑옷 면 = 도색 색 × 0.8
export const PATTERN_SCALE=.9; // 무늬 크기: 클수록 무늬가 잘게 반복 (1 = 검객 1칸에 그림 1장)

// 검객마다 바꿀 원래 갑옷 색 (render.js buildNewDesigns의 CR / CR2와 같아야 함)
//  주인공 검객 6종 모두 크림색 갑옷 + 검객마다 대표색 띠
const CREAM={from:0xe9e0c9,from2:0xd2c6ab};
export const FRAME_ARMOR={scout:CREAM,striker:CREAM,runner:CREAM,sentinel:CREAM,heavy:CREAM,engineer:CREAM};

const shade=(c,k)=>(Math.round((c>>16&255)*k)<<16)|(Math.round((c>>8&255)*k)<<8)|Math.round((c&255)*k);

// 주인공 검객을 그릴 때 쓸 색 바꾸기 값 (기본 도색·모르는 검객이면 null)
export function paintSwap(frame,paint){
  const look=PAINT_LOOK[paint],arm=FRAME_ARMOR[frame];
  if(!look||!arm)return null;
  return {from:arm.from,kitFrom:arm.from,to:look.main,from2:arm.from2??null,to2:shade(look.main,SHADE),pattern:paint};
}
