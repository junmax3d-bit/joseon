// 가짜 광고 (토스 앱 밖에서 시험할 때). 토스 앱인토스 광고 함수와 똑같은 모양으로 흉내 낸다:
//   loadFullScreenAd({options:{adGroupId},onEvent,onError}) → 'loaded'
//   showFullScreenAd(같은 모양) → 'requested' → 'show' → 'impression' → (보상형: 'userEarnedReward') → 'dismissed'
// 보상형은 끝까지(REWARD_SEC) 봐야 보상, 중간에 닫으면 보상 없음. 전면형은 SKIP_SEC 뒤에 닫기 버튼.
// 모양은 ui-art.css 의 #fakeAd
const REWARD_SEC=5,SKIP_SEC=3,LOAD_MS=400;
const later=(fn,ms)=>setTimeout(fn,ms);

export function loadFullScreenAd({onEvent}={}){let live=true;later(()=>live&&onEvent?.({type:'loaded'}),LOAD_MS);return ()=>{live=false;};}
loadFullScreenAd.isSupported=()=>true;

export function showFullScreenAd({options,onEvent,onError}={}){
  const rewarded=/reward/i.test(options?.adGroupId||'');
  const app=document.getElementById('app')||document.body;
  if(!app){onError?.(new Error('no screen'));return ()=>{};}
  document.getElementById('fakeAd')?.remove();
  const box=document.createElement('div');box.id='fakeAd';box.setAttribute('role','dialog');box.setAttribute('aria-label','광고');
  const total=rewarded?REWARD_SEC:SKIP_SEC;
  box.innerHTML=`<span class="faLabel">광고</span><button class="faClose" aria-label="광고 닫기" hidden>✕</button>
    <div class="faBody"><b>테스트 광고</b><p>${rewarded?'끝까지 보면 보상을 받아요':'잠시 후 닫을 수 있어요'}</p><div class="faBar"><i style="animation-duration:${total}s"></i></div><small class="faTime">${total}</small></div>`;
  app.appendChild(box);
  const send=type=>onEvent?.({type,...(type==='userEarnedReward'?{data:{unitType:'reward',unitAmount:1}}:{})});
  send('requested');send('show');later(()=>send('impression'),300);
  const closeBtn=box.querySelector('.faClose'),timeEl=box.querySelector('.faTime');
  let left=total,done=false;
  const tick=setInterval(()=>{left--;timeEl.textContent=left>0?left:(rewarded?'보상 받음!':'');
    if(!rewarded&&left<=0)closeBtn.hidden=false;
    if(rewarded&&left<=0){clearInterval(tick);send('userEarnedReward');closeBtn.hidden=false;box.classList.add('earned');}
    if(left<=0)clearInterval(tick);},1000);
  // 보상형은 처음부터 닫을 수 있음(대신 보상 없음)
  if(rewarded)later(()=>{if(!done)closeBtn.hidden=false;},1000);
  closeBtn.onclick=e=>{e.stopPropagation();if(done)return;done=true;clearInterval(tick);box.remove();send('dismissed');};
  return ()=>{};
}
showFullScreenAd.isSupported=()=>true;
