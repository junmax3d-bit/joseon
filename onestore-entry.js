// 조선 검객 vs 좀비 원스토어(웹게임 · AI Game) 시작 코드
// 원스토어 H5 Game SDK v1.2.0 (https://onestore-dev.gitbook.io/dev/tools/web-sdk)
// 순서: createSDK → 이벤트 등록 → initializeAsync → setLoadingProgress → 게임 불러오기 → startGameAsync
// 광고: 지금은 전면 광고만 씀. 보상형은 원스토어가 우리 서버로 보상 확인(SSV)을 보내야 해서 서버가 없는 지금은 끔
//   → 보상형이 꺼지면 쓰러짐 이어하기·엽전 2배·다시 뽑기·무료 상자 광고 단추가 저절로 안 보임
//   전면 광고 ID는 콘솔 [수익화 > 인앱 광고]에서 발급받아 아래 PLACEMENT.interstitial 에 넣고 다시 빌드 (테스트 ID는 원스토어가 안 줌)
import { createSDK } from 'https://h5sdk.onestore.net/lib/v1.2.0/onestore-h5-sdk.min.js';
import { useTossAds, adShowing } from './ads.js';
globalThis.rivetAdShowing = adShowing;

const PLACEMENT = { rewarded: '', interstitial: 'x2WN5-PPHE-BT6F-4GHZ' };   // 발급받으면 interstitial 에 넣기
const B = () => globalThis.BrickBrawl;
const sdk = createSDK();
let inStore = false;

// 앱이 뒤로 가거나(background) 광고·결제 화면이 덮을 때(ad·payment)
sdk.on('pause', e => { if (e?.reason === 'background') B()?.pauseForPlatform?.(); else B()?.muteForPlatform?.(); });
sdk.on('resume', () => B()?.unmuteForPlatform?.());
sdk.on('exit', () => { try { B()?.pauseForPlatform?.(); } catch {} });   // 0.5초 안에 저장
sdk.onBackPressed?.(() => false);   // 뒤로가기는 원스토어 앱의 '종료할까요?' 창에 맡김 (게임은 pause 때 멈춤)

// ads.js 모양(loadFullScreenAd / showFullScreenAd)으로 이어 주기
const kindOf = id => id && id === PLACEMENT.interstitial ? 'interstitial' : 'rewarded';
function loadFullScreenAd({ options, onEvent, onError }) {
  const k = kindOf(options.adGroupId);
  try { k === 'interstitial' ? sdk.ads.loadInterstitial({ placementId: options.adGroupId }) : sdk.ads.loadRewarded({ placementId: options.adGroupId }); } catch {}
  // 원스토어는 불러오기 끝 알림이 없음 → 바로 '준비됨'으로 보고, 보여 줄 때 실패하면 그냥 넘어감
  setTimeout(() => onEvent({ type: 'loaded' }), 0);
  return () => {};
}
function showFullScreenAd({ options, onEvent, onError }) {
  const k = kindOf(options.adGroupId);
  (async () => {
    try {
      if (k === 'interstitial') {
        const r = await sdk.ads.showInterstitialAsync({ placementId: options.adGroupId });
        if (r?.status === 'completed') { onEvent({ type: 'show' }); onEvent({ type: 'dismissed' }); }
        else onEvent({ type: 'failedToShow' });
      } else {
        const requestId = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        const r = await sdk.ads.showRewardedAsync({ placementId: options.adGroupId, requestId });
        if (r?.status === 'rewarded') { onEvent({ type: 'show' }); onEvent({ type: 'userEarnedReward' }); onEvent({ type: 'dismissed' }); }
        else if (r?.status === 'dismissed') { onEvent({ type: 'show' }); onEvent({ type: 'dismissed' }); }
        else onEvent({ type: 'failedToShow' });
      }
    } catch { onError?.(); }
  })();
  return () => {};
}
const supported = () => inStore;
loadFullScreenAd.isSupported = supported; showFullScreenAd.isSupported = supported;

async function start() {
  try {
    const info = await sdk.initializeAsync();
    inStore = !info?.err;
    if (inStore) {
      const ids = {
        rewarded: PLACEMENT.rewarded && sdk.ads.isSupported('rewarded') ? PLACEMENT.rewarded : '',
        interstitial: PLACEMENT.interstitial && sdk.ads.isSupported('interstitial') ? PLACEMENT.interstitial : '',
      };
      useTossAds({ loadFullScreenAd, showFullScreenAd }, ids, { onShow: () => {}, onClose: () => {} });   // 소리는 pause/resume 이벤트가 처리
    }
  } catch { inStore = false; }
  if (!inStore) useTossAds({ loadFullScreenAd, showFullScreenAd }, { rewarded: '', interstitial: '' });   // 원스토어 밖(일반 브라우저): 광고 없음
  try { sdk.setLoadingProgress(30); } catch {}
  await import('./game.js');
  try { sdk.setLoadingProgress(100); } catch {}
  // 첫 화면 그림이 뜰 때까지 기다렸다가 원스토어 로딩 화면 걷기
  const t0 = Date.now();
  while (document.getElementById('bootScreen') && !document.getElementById('bootScreen').hidden && Date.now() - t0 < 15000) await new Promise(r => setTimeout(r, 100));
  try { await sdk.startGameAsync(); } catch {}
}
start();
