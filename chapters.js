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
//   2026-12-03 (사용자 요청 '첫판은 5번 방쯤에서 쓰러지고 강화해서 깨게'): 챕터 1 권장 전투력 400 → 500, 챕터 1에도 전투력 우위 적용(power-math.js EDGE.from 0), 방마다 좀비 체력·공격 더 가파르게(horde-plan.js)
//   count: 방마다 나오는 적 총 수 배수 (2026-11-28 사용자 요청: 챕터가 오를수록 몰려오는 적이 많아지게). 동시에 나오는 수도 절반만큼 같이 늘어남 (최대 150, horde-plan.js HORDE_CAP)
//   2026-12-04 챕터 4·5 보스 공격 .85 (권장 전투력 로봇 시험: 판당 쓰러짐 챕터 1~5 = 3.0 / 4.5 / 5.2 / 8.0→6.7 / 7.8→6.0, 첫 쓰러짐은 모두 5번 방쯤)
//   2026-11-29 밸런스 점검: 권장 전투력 350/560/700/850/970 → 400/600/800/1050/1250 (끝까지 키운 전투력 약 1,400. 대장간만으론 4지역쯤에서 막히고 장비 합치기·등급까지 해야 산성)
// 2026-12-06 v344: 도전 중 벽 충돌을 부드럽게(core.js SLAM) 해서 줄어든 피해만큼 장마다 공격 +10~15% (.38/.5/.55/.6/.65 → .42/.57/.63/.69/.75)
export const CHAPTERS=[
 /* 2026-12-06 사용자 「이번 방 좀비가 좀 많다 · 10~20% 줄이기」: 챕터 1 좀비 수 ×.85, 줄어든 만큼 한 마리 엽전 ×1.18 (판 전체 엽전은 그대로) */
//   2026-12-06 난이도 다시 맞춤 (벽·웅덩이 피하는 시험 봇, 한 판 받은 피해 합 = 최대 체력 대비 %): 권장 전투력이면 100~260%로 깨고, 조금 모자라면 중간에 쓰러지게. 전에는 2장부터 750~7,600%라 못 깼음.
//   1장 강화0 493%(6번 방쯤 쓰러짐)·강화4 50% · 2장 강화3 267%·강화7 105% · 3장 강화9 212%·강화13 152% · 4장 강화13 488%·강화16 256% · 5장 강화18 373%·강화20 331%(5장은 장비도 필요)
 {id:0,power:500,name:'장터 마당',region:0,boss:'crusher',hp:1.1,dmg:.42,count:.85,   /* 2026-12-06 칼을 다시 켜니 붙어 싸워 더 맞음 → 공격 1.15→.85 → 첫판 시뮬(피하는 봇, 강화0)이 3번 방(250%)에서 쓰러져 .45: 강화0은 5~6번 방에서 쓰러짐, 강화4는 깸 */alive:0,bossHp:1.3,   /* 2026-12-06 난이도 곡선: 챕터 1 보스가 30초 만에 끝남 .8 → 1.3 */ bossGap:1,summon:0,bolt:1.18,first:100,desc:'몸풀기 · 해 질 녘 장터에 좀비가 몰려와요'},
 {id:1,power:600,name:'대숲길',region:1,boss:'furnace',hp:1.15,dmg:.57,count:1.4,alive:1,   /* 2026-12-06 챕터 1~5 난이도 검수: 챕터마다 곱으로 너무 세짐(챕터 5 ≈ 챕터 1의 20배) → 완만하게 (전 hp 1.65 dmg 1.8 count 1.15) */ bossHp:.95,bossDmg:.8,bossGap:.85,summon:1,bolt:1.25,first:150,desc:'어두운 대숲 사이로 떼가 밀려와요'},
 {id:2,power:800,name:'도깨비 궁궐',region:2,boss:'volt',hp:1.2,dmg:.63,count:.65,alive:1,   /* 전 2.3·2.4·1.3·2 */ bossHp:1.05,bossDmg:.85,bossGap:.78,summon:1,bolt:1.5,first:200,desc:'도깨비불이 떠도는 궁궐 마당'},
 {id:3,power:1150,name:'안개 늪',region:3,boss:'frost',hp:1.25,dmg:.69,count:.7,alive:1,   /* 전 3.0·3.1·1.45·3 */ bossHp:1.25,bossDmg:.85,bossGap:.7,summon:2,bolt:1.75,first:250,desc:'안개 낀 늪가 · 더 많은 떼'},
 {id:4,power:1400,   /* 2026-12-06 강화 효과를 키워(공격 +2·생명 +8) 대장간만으로 1324 → 권장을 올려 장비·검객 성장도 필요하게 (전 1050·1250) */ name:'무너진 산성',region:4,boss:'reactor',hp:1.3,dmg:.75,count:.8,alive:2,   /* 2026-12-06 진행 시뮬: 5장 3번 방(대포·궁수·둥지)에서 매번 체력 180~290%를 잃어 3번 방에서만 계속 쓰러짐 → 수 .9→.8 */   /* 전 3.75·3.8·1.6·4 */ bossHp:2.1,hardBossHp:1.6,/* 2026-12-24 마지막 두목전 28초→42초 (전 1.35), 악몽은 1.6으로 덜 올림 */bossDmg:.85,bossGap:.62,summon:2,bolt:2,first:400,desc:'무너진 산성과 마지막 보스'},
];
const chapterBase=i=>CHAPTERS[Math.max(0,Math.min(CHAPTERS.length-1,i|0))];
// ── 악몽 (2026-12-06 출시 준비): 5장 보스를 깨면(엔딩 뒤) 열리는 두 번째 난이도. 같은 5장을 적이 더 세게, 엽전 2배로
//    1장부터 다시 차례로 열림. 저장: chapter.hard(고름), hb·hc(악몽 장별 최고 방·격파 수)
/* 장마다 배수 (진행 시뮬 2026-12-06: 한 배수로는 악몽 1·2·4장은 첫판에 깨고 3장 8판·5장 17판에도 못 깸 → 앞은 세게, 3·5장은 약하게) */
export const HARD={hp:[2,1.9,1.5,1.7,1.45],dmg:[1.8,1.7,1.35,1.55,1.3],bossHp:1.6,bolt:2,first:2,power:[1450,1550,1650,1750,1850]};
// 2026-12-24 악몽 1~4단: 한 단의 5장까지 깨면 다음 단이 열림. 1단은 예전 악몽 그대로(기록 hb·hc), 2~4단 기록은 hx[단]. 고른 단은 hl
export const HARD_TIERS=4,TIER={hp:[1,1.2,1.45,1.75],dmg:[1,1.1,1.2,1.32],bolt:[1,1.25,1.5,1.75],power:[0,40,80,120],chest:[null,1,2,2]};
const hardCache={};
function hardChapter(i,L=1){const c=chapterBase(i),t=Math.max(1,Math.min(HARD_TIERS,L===true?1:L|0))-1,key=c.id+'-'+t;return hardCache[key]||(hardCache[key]={...c,hard:t+1,name:(t?`악몽 ${t+1}단 · `:'악몽 · ')+c.name,hp:+(c.hp*HARD.hp[c.id]*TIER.hp[t]).toFixed(2),dmg:+(c.dmg*HARD.dmg[c.id]*TIER.dmg[t]).toFixed(2),bossHp:+((c.hardBossHp||c.bossHp||1)*HARD.bossHp).toFixed(2),bolt:+(c.bolt*HARD.bolt*TIER.bolt[t]).toFixed(2),first:Math.round(c.first*HARD.first*TIER.bolt[t]),power:HARD.power[c.id]+TIER.power[t]});}
export const chapterOf=(i,hard=false)=>hard?hardChapter(i,hard):chapterBase(i);
export const hardUnlocked=c=>!!(c?.clears?.[CHAPTERS.length-1]>0);
// 단마다 기록 {b:최고 방, c:격파 수}
export const hardRec=(c,L=1)=>L>1?(c?.hx?.[L]||{b:[],c:[]}):{b:c?.hb||[],c:c?.hc||[]};
export const hardTierOpen=c=>{let L=1;while(L<HARD_TIERS&&(hardRec(c,L).c[CHAPTERS.length-1]||0)>0)L++;return L;};
// 악몽이 꺼져 있으면 0, 켜져 있으면 고른 단(1~4)
export const hardOn=c=>hardUnlocked(c)&&c.hard?Math.max(1,Math.min(hardTierOpen(c),c.hl|0||1)):0;
export const hardOpen=(c,L=hardOn(c)||1)=>{const k=hardRec(c,L).c;let o=0;while(o<CHAPTERS.length-1&&(k[o]||0)>0)o++;return o;};

// 저장 데이터: open=열린 마지막 챕터 번호, pick=고른 챕터, best=챕터별 최고 방, clears=챕터별 보스 격파 수
export function cleanChapters(c,bestRun=0){const safe=(v,max)=>Number.isInteger(v)?Math.max(0,Math.min(max,v)):0,n=CHAPTERS.length;
 const best=Array.from({length:n},(_,i)=>safe(c?.best?.[i],10)),clears=Array.from({length:n},(_,i)=>safe(c?.clears?.[i],1000000));
 if(!c&&bestRun)best[0]=Math.min(10,bestRun); // 챕터 전 저장: 예전 최고 방은 챕터 1 기록으로
 const open=Math.max(safe(c?.open,n-1),...clears.map((v,i)=>v>0?Math.min(n-1,i+1):0));
 const hb=Array.from({length:n},(_,i)=>safe(c?.hb?.[i],10)),hc=Array.from({length:n},(_,i)=>safe(c?.hc?.[i],1000000)),hard=c?.hard===true&&clears[n-1]>0;
 const q={open,pick:Math.min(open,safe(c?.pick,n-1)),best,clears,hard,hb,hc};{const hx={};for(let L=2;L<=HARD_TIERS;L++)if(c?.hx?.[L])hx[L]={b:Array.from({length:n},(_,i)=>safe(c.hx[L].b?.[i],10)),c:Array.from({length:n},(_,i)=>safe(c.hx[L].c?.[i],1000000))};q.hx=hx;q.hl=Math.max(1,safe(c?.hl,HARD_TIERS));}if(hard)q.pick=Math.min(q.pick,hardOpen(q));return q;}

// 도전 한 판이 끝났을 때: 기록 갱신, 보스 격파면 다음 챕터 열기. 첫 클리어 엽전을 돌려줌
export function finishChapter(c,i,cleared,won,hard=false){if(hard){const L=hard===true?1:hard,ch=chapterOf(i,L),n=CHAPTERS.length;if(L>1){c.hx=c.hx||{};c.hx[L]=c.hx[L]||{b:Array(n).fill(0),c:Array(n).fill(0)};}else{c.hb=c.hb||Array(n).fill(0);c.hc=c.hc||Array(n).fill(0);}const R=hardRec(c,L);R.b[ch.id]=Math.max(R.b[ch.id]||0,cleared);let first=0,opened=null,chest=null,tierUp=null;if(won){if(!R.c[ch.id]){first=ch.first;chest=TIER.chest[L-1];}R.c[ch.id]=(R.c[ch.id]||0)+1;if(R.c[ch.id]===1){if(ch.id+1<n){opened=ch.id+1;c.pick=ch.id+1;}else if(L<HARD_TIERS){tierUp=L+1;c.hl=L+1;c.pick=0;}}}return {first,opened,hard:L,chest,tierUp};}
 const ch=chapterOf(i);c.best[ch.id]=Math.max(c.best[ch.id],cleared);let first=0,opened=null;
 if(won){if(!c.clears[ch.id])first=ch.first;c.clears[ch.id]++;if(ch.id+1<CHAPTERS.length&&c.open<ch.id+1){c.open=ch.id+1;opened=ch.id+1;c.pick=ch.id+1;}}
 return {first,opened};}
