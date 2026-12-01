// 방 안 3D 부적을 화면 위 투명 표지로 따라다니게 함.
// 안내 말풍선(run-coach.js)은 화면 요소만 가리킬 수 있어서, 칼바람 스위치 위에 이 표지를 두고 그걸 가리킨다.
// 표지 자체는 보이지 않고, 안내가 켜지면 노란 테두리가 깜빡여 스위치를 짚어 준다.
export function createRoomCues(root){
  const saw=document.createElement('i');saw.id='sawAnchor';saw.setAttribute('aria-hidden','true');saw.hidden=true;root.append(saw);
  return {
    update(arena,renderer){
      const R=arena?.run?.room3d,s=R?.switches?.find(w=>w.cool<=0)||R?.switches?.[0];
      const pos=s&&arena.running&&!arena.finished?renderer.project(s.x,.3,s.z):null;
      if(!pos){saw.hidden=true;return;}
      saw.hidden=false;saw.style.left=pos.x+'px';saw.style.top=pos.y+'px';
    },
  };
}
