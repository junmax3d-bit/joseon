// 친구에게 공유하기 (주막 위쪽 버튼 3개 중 첫째). 
// 토스 안: toss/toss-entry.js 가 globalThis.rivetShare 를 넣어 줌 → 토스 공유 링크를 만들어 메시지 보내기 창을 연다
// 토스 밖(브라우저 미리 보기): 기기 공유 창, 그것도 안 되면 false (안내 문구는 game.js)
export const SHARE_TEXT='「조선 검객 vs 좀비」 같이 해요! 좀비 떼를 베고 보스를 쓰러뜨려 봐요.';
export async function shareGame(){
  try{
    if(globalThis.rivetShare)return !!(await globalThis.rivetShare(SHARE_TEXT));
    if(navigator.share){await navigator.share({title:'조선 검객 vs 좀비',text:SHARE_TEXT});return true;}
  }catch{}
  return false;
}
