// 광고 붙이는 곳 하나로 모음. 토스 앱인토스 인앱 광고(전면형·보상형) 방식을 그대로 따른다:
//   화면에 들어갈 때 미리 불러오기(load) → 누를 때 보여 주기(show) → 닫히면 다음 것을 다시 불러오기
//   보상형은 'userEarnedReward' 이벤트가 왔을 때만 보상 (닫기만 하면 보상 없음)
// 토스 앱으로 낼 때: 시작 코드에서
//   import {loadFullScreenAd,showFullScreenAd} from '@apps-in-toss/web-framework';
//   useTossAds({loadFullScreenAd,showFullScreenAd},{rewarded:'콘솔의 보상형 ID',interstitial:'콘솔의 전면형 ID'});
// 그 전까지는 ads-fake.js 의 가짜 광고 화면이 뜬다. 개발 중엔 토스 테스트 ID만 써야 함(진짜 ID로 시험하면 정책 위반).
import * as fake from './ads-fake.js';

const ids={rewarded:'ait-ad-test-rewarded-id',interstitial:'ait-ad-test-interstitial-id'};
const LOAD_WAIT_MS=8000,STUCK_MS=15000;   // 토스 광고는 불러오기가 느릴 때가 있음 · 15초 넘게 소식 없으면 포기(다시 시도 가능)
let sdk=fake,showing=false,hooks={};
const state={rewarded:'idle',interstitial:'idle'};   // idle | loading | ready

// hooks: {onShow, onClose} 광고가 화면을 덮는 동안 게임 소리·진행을 멈추고 되살림. ID가 빈 종류는 꺼짐
export function useTossAds(fns,groupIds={},h={}){sdk=fns;Object.assign(ids,groupIds);hooks=h;state.rewarded=state.interstitial='idle';}
export const adsSupported=(kind='rewarded')=>{if(!ids[kind])return false;try{return sdk.loadFullScreenAd.isSupported?.()!==false&&sdk.showFullScreenAd.isSupported?.()!==false;}catch{return false;}};
export const adReady=kind=>state[kind]==='ready';
export const adShowing=()=>showing;

// 미리 불러오기. 같은 종류는 한 번에 하나만
export function preloadAd(kind){
  if(!adsSupported(kind)||state[kind]!=='idle')return;
  state[kind]='loading';let cleanup=null,over=false;
  const end=ok=>{if(over)return;over=true;clearTimeout(stuck);state[kind]=ok?'ready':'idle';cleanup?.();cleanup=null;};
  const stuck=setTimeout(()=>end(false),STUCK_MS);
  try{cleanup=sdk.loadFullScreenAd({options:{adGroupId:ids[kind]},onEvent:e=>{if(e.type==='loaded')end(true);},onError:()=>end(false)});}
  catch{end(false);}
}

// 보여 주기. 보상형: 끝까지 봤으면 true. 전면형: 닫히면 true. 못 띄우면 false
export function showAd(kind){
  return new Promise(async resolve=>{
    if(showing||!adsSupported(kind))return resolve(false);
    if(state[kind]!=='ready'){preloadAd(kind);const t0=Date.now();while(state[kind]==='loading'&&Date.now()-t0<LOAD_WAIT_MS)await new Promise(r=>setTimeout(r,100));}
    if(state[kind]!=='ready')return resolve(false);
    state[kind]='idle';showing=true;let earned=false,done=false,cleanup=null;try{hooks.onShow?.();}catch{}
    let seen=false;const stuck=setTimeout(()=>{if(!seen)finish(false);},STUCK_MS);   // 화면에 뜬 광고는 절대 버리지 않음
    const finish=ok=>{if(done)return;done=true;clearTimeout(stuck);showing=false;cleanup?.();try{hooks.onClose?.();}catch{}preloadAd(kind);resolve(kind==='rewarded'?earned:ok);};
    try{cleanup=sdk.showFullScreenAd({options:{adGroupId:ids[kind]},onEvent:e=>{
      if(e.type==='show'||e.type==='impression'||e.type==='userEarnedReward')seen=true;
      if(e.type==='userEarnedReward')earned=true;
      if(e.type==='dismissed')finish(true);
      if(e.type==='failedToShow')finish(false);},onError:()=>finish(false)});}
    catch{finish(false);}
  });
}
export const showRewardedAd=()=>showAd('rewarded');
export const showInterstitialAd=()=>showAd('interstitial');
