// 게임 화면 속 광고 자리 5곳 (보상형 4 + 전면형 1). 광고 띄우기는 ads.js, 숫자 규칙은 ad-rewards.js
// game.js 는 setupAds(ctx) 한 번 부르고 돌려받은 함수들을 알맞은 때 부른다.
// ctx: {arena, profile(), save(), modal(html), hide(), freeze(on), playEffect(e), revivePlayer(a), giveUpRun(a)}
// 그림: assets/ui/ad-btn.webp(버튼), ad-chest.webp(무료 상자), ad-revive.webp(이어하기) · 지시서 26
// 토스 광고 정책: 광고 버튼엔 '광고'를 밝히고, 끝까지 본 보상형만 보상, 막힌 화면 없음(그만하기·닫기 항상 있음)
import {preloadAd,showRewardedAd,showInterstitialAd,adsSupported,adReady} from './ads.js';
import {AD_RULES,chestReady,chestBolts,claimChest,InterstitialPacer} from './ad-rewards.js';

const adMark='<i class="adMark" aria-label="광고">광고</i>';
const REVIVE_DELAY=150;   // 쓰러지는 느린 장면(run.js DYING_TIME)이 먼저 나오니 짧게

export function setupAds(ctx){
  const pacer=new InterstitialPacer();
  let watchedThisRun=false;
  const watched=()=>{watchedThisRun=true;};

  // 판 시작: 보상형 미리 불러오기 (쓰러짐 연결은 맨 아래, 이어하기로 다시 연 판도 되게)
  function onRunStart(){watchedThisRun=false;preloadAd('rewarded');}

  // 1) 쓰러졌을 때 이어하기 (한 판에 1번)
  function offerRevive(){
    if(!adsSupported())return false;
    ctx.freeze(true);
    setTimeout(()=>{
      ctx.modal(`<div class="adRevive"><div class="arSeal" aria-hidden="true"><b>回</b><b>生</b></div><div class="eyebrow">검객이 쓰러졌다</div><h2>기사회생</h2><small class="arHanja">起死回生 · 죽을 고비에서 다시 일어남</small>${ctx.arena?.run?`<div class="arWhere">방 ${(ctx.arena.run.room||0)+1}까지 왔어요</div>`:""}<p>광고를 끝까지 보면 이 자리에서<br><b>체력 ${Math.round(AD_RULES.reviveHp*100)}%</b>로 다시 일어나요</p><small>한 판에 한 번</small><button id="adRevive" class="adBtn">${adMark}보고 다시 일어나기</button><button class="secondary" id="adGiveUp">그만하기</button><p class="adFail" role="status"></p></div>`);
      const btn=document.getElementById('adRevive'),fail=document.querySelector('.adRevive .adFail');
      btn.onclick=async()=>{btn.disabled=true;const ok=await showRewardedAd();
        if(!ok){btn.disabled=false;fail.textContent='광고를 끝까지 봐야 이어할 수 있어요';return;}
        watched();ctx.hide();ctx.freeze(false);ctx.revivePlayer(ctx.arena);ctx.playEffect({type:'fusionPick',owner:0});};
      document.getElementById('adGiveUp').onclick=()=>{ctx.hide();ctx.freeze(false);ctx.giveUpRun(ctx.arena);};
    },REVIVE_DELAY);
    return true;
  }

  // 2) 결과 화면 엽전 2배 (rewardBox 아래에 버튼)
  function addDoubleButton(reward){
    preloadAd('interstitial');
    const box=document.querySelector('#modal .rewardBox');
    if(!box||!(reward?.coins>0)||!adsSupported())return;
    const b=document.createElement('button');b.className='adBtn adDouble';
    b.innerHTML=`${adMark}보고 엽전 2배 <b>+${reward.coins}</b>`;box.after(b);
    b.onclick=async()=>{b.disabled=true;const ok=await showRewardedAd();if(!ok){b.disabled=false;return;}
      watched();const p=ctx.profile();p.coins+=reward.coins;ctx.save();
      b.classList.add('done');b.innerHTML=`엽전 <b>+${reward.coins}</b> 더 받았어요!`;
      const head=box.querySelector('b');if(head)head.textContent=`+${reward.coins*2} 엽전 · +${reward.xp} XP`;
      ctx.playEffect({type:'pickup',owner:0});};
  }

  // 3) 카드 다시 뽑기를 다 쓰면 광고로 +1 (한 판에 1번). 쓸 수 있으면 true
  function rerollByAd(b,onReroll){
    const run=ctx.arena.run;
    if(!run||run.adReroll||(run.rerolls||0)>0||!adsSupported())return false;
    b.disabled=false;b.classList.add('adBtn');b.innerHTML=`${adMark}<b>다시 뽑기</b><small>보고 +1</small>`;
    b.onclick=async()=>{b.disabled=true;const ok=await showRewardedAd();if(!ok){b.disabled=false;return;}
      if(!ctx.arena.run||ctx.arena.run.adReroll)return;
      ctx.arena.run.adReroll=true;ctx.arena.run.rerolls=(ctx.arena.run.rerolls||0)+1;watched();b.classList.remove('adBtn');onReroll();};
    return true;
  }

  // 4) 주막: 하루 1번 무료 상자
  function chestHtml(){const p=ctx.profile();if(!adsSupported()||!chestReady(p))return '';preloadAd('rewarded');
    return `<button class="adBtn adChest" data-ad-chest>${adMark}<i class="adChestIco" aria-hidden="true"></i><span>오늘의 무료 상자</span><b>엽전 +${chestBolts(p)}</b></button>`;}
  document.addEventListener('click',async e=>{
    const b=e.target.closest?.('[data-ad-chest]');if(!b||b.disabled)return;
    b.disabled=true;const ok=await showRewardedAd();if(!ok){b.disabled=false;return;}
    const got=claimChest(ctx.profile());ctx.save();ctx.playEffect({type:'pickup',owner:0});
    b.classList.add('done');b.innerHTML=`<i class="adChestIco" aria-hidden="true"></i><span>무료 상자</span><b>엽전 +${got} 받았어요!</b>`;
    setTimeout(()=>ctx.onChestClaimed?.(),1200);
  });

  // 5) 전면 광고: 결과 화면을 닫을 때 (3판마다 · 조건은 ad-rewards.js)
  // 2026-12-24: 광고를 기다리다 두 번 누르면 새로 시작한 판이 날아가던 것 → 한 번만 받고 버튼을 잠금. 광고가 아직 안 왔으면 기다리지 않고 바로 넘어감(다음 판에 보여 줌)
  let leaving=false;
  async function afterResult(next){
    if(leaving)return;leaving=true;
    try{
      pacer.noteRun(watchedThisRun);watchedThisRun=false;
      if(adsSupported('interstitial')&&pacer.due(ctx.profile().matches||0)){
        if(adReady('interstitial')){for(const b of document.querySelectorAll('.resultActions button')){b.disabled=true;b.textContent='잠깐만요…';}if(await showInterstitialAd())pacer.shown();}
        else preloadAd('interstitial');
      }
    }catch(e){console.warn('afterResult',e);}finally{leaving=false;}
    next();
  }

  ctx.arena.onDowned=offerRevive;
  return {onRunStart,addDoubleButton,rerollByAd,chestHtml,afterResult};
}
