// 챕터(궁수의 전설 방식): 도전 한 판 = 챕터 하나 = 한 지역의 방 10개 + 그 지역 보스.
// - 보스를 깨면 다음 챕터가 열린다. 매 판은 고른 챕터의 1번 방부터.
// - 숫자는 이 표만 고치면 된다.
//   region: run-map.js REGIONS 번호 (배경·위험 부적·음악)
//   boss: boss.js BOSS_TYPES 이름 (3D 모양은 look)
//   hp/dmg: 적 체력·적 공격 배수(보스 포함), alive: 한 번에 나오는 적 수 +, bolt: 엽전 배수, first: 첫 클리어 엽전
//   power: 권장 전투력 (power.js) — 챕터 화면에 내 전투력과 같이 보여 줌
//   bossDmg: 보스 공격 배수(없으면 1, 챕터 2·3은 보스만 덜 아프게 — 1→2 챕터 보스 벽 완화)
//   bossHp: 보스 체력 배수(없으면 1, 챕터 1만 낮춤), bossGap: 보스 공격 사이 쉬는 시간 배수(작을수록 쉴 틈 없음), summon: 보스 '호출'로 떨어지는 좀비 수 +
//   목표(궁수의 전설식): 챕터 1은 대부분 첫판에 깸, 챕터 2부터는 몇 번 죽고 강화해야 깨짐
//   2026-11-23: 직접 해 보니 챕터 2·3을 안 죽고 통과 → 챕터 2~5 적 체력·공격 약 +20%, 보스 체력 +20~50%, 발전소·단전 적 1마리 더
//   같은 날 추가: 적 공격력만 조금 더 (챕터 1 +5%, 챕터 2~5 약 +10%)
//   count: 방마다 나오는 적 총 수 배수 (2026-11-28 사용자 요청: 챕터가 오를수록 몰려오는 적이 많아지게). 동시에 나오는 수도 절반만큼 같이 늘어남 (최대 150, horde-plan.js HORDE_CAP)
//   2026-11-29 밸런스 점검: 권장 전투력 350/560/700/850/970 → 400/600/800/1050/1250 (끝까지 키운 전투력 약 1,400. 대장간만으론 4지역쯤에서 막히고 장비 합치기·등급까지 해야 산성)
export const CHAPTERS=[
 {id:0,power:400,name:'장터 마당',region:0,boss:'crusher',hp:1.1,dmg:1.15,count:1,alive:0,bossHp:.8,bossGap:1,summon:0,bolt:1,first:100,desc:'몸풀기 · 해 질 녘 장터에 좀비가 몰려와요'},
 {id:1,power:600,name:'대숲길',region:1,boss:'furnace',hp:1.65,dmg:1.8,count:1.15,alive:1,bossHp:.95,bossDmg:.8,bossGap:.85,summon:1,bolt:1.25,first:150,desc:'어두운 대숲 사이로 떼가 밀려와요'},
 {id:2,power:800,name:'도깨비 궁궐',region:2,boss:'volt',hp:2.3,dmg:2.4,count:1.3,alive:2,bossHp:1.05,bossDmg:.85,bossGap:.78,summon:1,bolt:1.5,first:200,desc:'도깨비불이 떠도는 궁궐 마당'},
 {id:3,power:1050,name:'안개 늪',region:3,boss:'frost',hp:3.0,dmg:3.1,count:1.45,alive:3,bossHp:1.25,bossGap:.7,summon:2,bolt:1.75,first:250,desc:'안개 낀 늪가 · 더 많은 떼'},
 {id:4,power:1250,name:'무너진 산성',region:4,boss:'reactor',hp:3.75,dmg:3.8,count:1.6,alive:4,bossHp:1.35,bossGap:.62,summon:2,bolt:2,first:400,desc:'무너진 산성과 마지막 보스'},
];
export const chapterOf=i=>CHAPTERS[Math.max(0,Math.min(CHAPTERS.length-1,i|0))];

// 저장 데이터: open=열린 마지막 챕터 번호, pick=고른 챕터, best=챕터별 최고 방, clears=챕터별 보스 격파 수
export function cleanChapters(c,bestRun=0){const safe=(v,max)=>Number.isInteger(v)?Math.max(0,Math.min(max,v)):0,n=CHAPTERS.length;
 const best=Array.from({length:n},(_,i)=>safe(c?.best?.[i],10)),clears=Array.from({length:n},(_,i)=>safe(c?.clears?.[i],1000000));
 if(!c&&bestRun)best[0]=Math.min(10,bestRun); // 챕터 전 저장: 예전 최고 방은 챕터 1 기록으로
 const open=Math.max(safe(c?.open,n-1),...clears.map((v,i)=>v>0?Math.min(n-1,i+1):0));
 return {open,pick:Math.min(open,safe(c?.pick,n-1)),best,clears};}

// 도전 한 판이 끝났을 때: 기록 갱신, 보스 격파면 다음 챕터 열기. 첫 클리어 엽전을 돌려줌
export function finishChapter(c,i,cleared,won){const ch=chapterOf(i);c.best[ch.id]=Math.max(c.best[ch.id],cleared);let first=0,opened=null;
 if(won){if(!c.clears[ch.id])first=ch.first;c.clears[ch.id]++;if(ch.id+1<CHAPTERS.length&&c.open<ch.id+1){c.open=ch.id+1;opened=ch.id+1;c.pick=ch.id+1;}}
 return {first,opened};}
