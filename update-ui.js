// 새 버전 알림 창(구글 플레이 안드로이드 앱 전용: android-entry.js 가 부름. 웹·토스에서는 쓰지 않음)
// 약초꾼이 아래에서 쑥 올라와 "새 재료 도착!"을 알려 줌. 노랑 '업데이트' / 남색 '나중에' 버튼(GPT 그림)
const LINES=['새 재료가 막 도착했어! 업데이트하고 더 강해지자.','대장간에 새 버전이 들어왔어. 잠깐 받고 갈까?'];

// 홈(대장간) 화면에서 다른 창이 안 떠 있을 때만 띄움 — 경기 중·이야기 컷·보스 카드 중엔 기다림
export function updateReady(doc=document){
  const app=doc.getElementById('app'),modal=doc.getElementById('modal');
  if(!app||!modal||app.classList.contains('inCombat')||!modal.classList.contains('hub'))return false;
  return !['storyView','bossIntro','updatePrompt','appExit'].some(id=>doc.getElementById(id)&&!doc.getElementById(id).hidden);
}

export function showUpdatePrompt({root=document.getElementById('app'),play=()=>{},onUpdate,onLater}={}){
  if(!root||document.getElementById('updatePrompt'))return null;
  const el=document.createElement('section');
  el.id='updatePrompt';el.setAttribute('role','dialog');el.setAttribute('aria-label','새 버전 알림');
  el.innerHTML=`<div class="upBox"><i class="upFace" aria-hidden="true"></i><i class="upSpark" aria-hidden="true"></i>
    <div class="upText"><b class="upWho">약초꾼</b><h2>새 버전이 나왔어요!</h2><p>${LINES[Math.random()*LINES.length|0]}</p></div></div>
    <button class="upGo">업데이트</button><button class="upLater">나중에</button>`;
  root.append(el);play('respawn');
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('show')));
  let done=false;
  const close=(fn,sfx)=>{if(done)return;done=true;play(sfx);el.classList.add('leave');el.classList.remove('show');setTimeout(()=>el.remove(),260);fn?.();};
  el.querySelector('.upGo').onclick=()=>close(onUpdate,'runClear');
  el.querySelector('.upLater').onclick=()=>close(onLater,'roomShape');
  return {close:()=>close(onLater,'roomShape')};
}
