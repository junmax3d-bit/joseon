// 방을 깬 순간 장면: 화면 가운데에 '방 N 클리어!' 띠가 쾅 내려오고 뒤에서 빛살이 돎 → ROOM_CLEAR_HOLD 뒤 사라지고 강화 카드가 나옴.
// (예전엔 마지막 적을 부수자마자 0.35초 만에 카드가 떠서, 방이 언제 끝났는지 몰라 어색하다는 의견)
// game.js가 runRoomClear 사건 때 show()를 부르고, 카드는 holdUntil이 지난 뒤에 연다.
export const ROOM_CLEAR_HOLD=1500;

export function createRoomClear(root){
  const el=document.createElement('section');el.id='roomClearShow';el.hidden=true;el.setAttribute('role','status');
  el.innerHTML='<i class="rcsRays" aria-hidden="true"></i><b class="rcsTitle"></b><small class="rcsSub">강화 카드를 골라요</small>';
  root.append(el);
  let timer=0,holdUntil=0;
  function hide(){clearTimeout(timer);timer=0;el.classList.remove('show','out');el.hidden=true;}
  return {
    show(text){
      clearTimeout(timer);el.querySelector('.rcsTitle').textContent=text||'방 클리어!';
      el.hidden=false;el.classList.remove('show','out');void el.offsetWidth;el.classList.add('show');
      holdUntil=performance.now()+ROOM_CLEAR_HOLD;
      timer=setTimeout(()=>{el.classList.add('out');timer=setTimeout(hide,260);},ROOM_CLEAR_HOLD-160);
    },
    hide,
    // 카드를 열어도 되는지: 장면이 끝났으면 true
    ready(now=performance.now()){return now>=holdUntil;},
  };
}
