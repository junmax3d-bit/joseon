// 광고 보상 규칙 (숫자는 여기서만 바꾼다). 광고를 실제로 띄우는 건 ads.js
// 보상형 4곳: 쓰러졌을 때 이어하기 · 결과 엽전 2배 · 카드 다시 뽑기 +1 · 주막 하루 1번 무료 상자
// 전면형: 결과 화면을 닫을 때, 3판마다, 시작하고 5분 안엔 X, 처음 3판 X, 그 판에 보상형을 봤으면 X
export const AD_RULES={
  reviveHp:.5,reviveInv:2.5,reviveKnock:9,reviveRadius:5,   // 이어하기: 체력 50%, 2.5초 무적, 주변 좀비 밀어내기
  chestBase:300,chestPerLevel:30,                            // 무료 상자 엽전 = 300 + 레벨당 30 (2026-12-06: 한 판 1~3천 닢이라 46닢은 광고 볼 값이 없어 올림)
  interEvery:3,interMinSessionMin:5,interMinRuns:3,
};

export const todayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const cleanAdState=a=>({day:typeof a?.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(a.day)?a.day:''});

// 하루 1번 무료 상자
export const chestReady=(p,now=new Date())=>(p.ads?.day||'')!==todayKey(now);
export const chestBolts=p=>AD_RULES.chestBase+AD_RULES.chestPerLevel*Math.max(0,(p.level||1)-1);
export function claimChest(p,now=new Date()){if(!chestReady(p,now))return 0;const b=chestBolts(p);p.coins+=b;p.ads={...cleanAdState(p.ads),day:todayKey(now)};return b;}

// 전면 광고 간격. 판이 끝날 때 noteRun, 결과 화면을 닫을 때 due → 띄웠으면 shown
export class InterstitialPacer{
  constructor(now=Date.now()){this.start=now;this.since=0;this.skip=false;}
  noteRun(watchedRewarded=false){this.since++;this.skip=!!watchedRewarded;}
  due(totalRuns,now=Date.now()){return this.since>=AD_RULES.interEvery&&!this.skip&&totalRuns>=AD_RULES.interMinRuns&&now-this.start>=AD_RULES.interMinSessionMin*60000;}
  shown(){this.since=0;}
}
