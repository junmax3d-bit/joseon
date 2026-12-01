// 점괘판 (정예 방 보상): 방울 줄을 당기면 칸 3개가 돌고, 화면을 누를 때마다 왼쪽 칸부터 하나씩 멈춘다.
// 운만이 아니라 '눌러 멈추기' 타이밍이 들어감 → 여의주가 가운데 줄에 올 때 누르면 맞힐 수 있다.
// (살짝 일찍 눌러도 한 칸까지는 여의주 쪽으로 미끄러져 멈춰 줌 = slip)
// 리벳 아레나 잭팟 슬롯(slot-machine.js)을 조선판으로 옮김. 이 파일은 규칙만 (무늬 줄, 결과 판정, 보상). 화면·손맛은 fortune-ui.js.
// 돈·엽전을 걸고 당기는 게 아님: 줄은 플레이로만 얻는다 (구글 플레이·토스 '도박 흉내' 분류 피하기).
import {offerCards} from './run-cards.js';
import {loot} from './horde.js';
import {inkFill} from './ink-slash.js';

export const FORT_SYMS=['orb','book','ink','soul','herb'];
export const FORT_NAME={orb:'여의주',book:'비급',ink:'먹',soul:'혼불',herb:'인삼'};
// 한 줄 12칸 (다음에 가운데 오는 칸 = 다음 번호). 여의주 1칸·비급 2칸·먹 2칸·혼불 4칸·인삼 3칸
export const FORT_STRIP=['soul','herb','book','soul','ink','herb','orb','soul','book','herb','soul','ink'];
export const FORT={
  speed:[6.5,7.5,8.5],   // 칸마다 1초에 지나가는 무늬 수 (오른쪽일수록 빠름)
  slip:1,                // 눌렀을 때 여의주까지 최대 몇 칸 미끄러져 주나
  autoStop:5,            // 이만큼(초) 안 누르면 저절로 멈춤
  cleanBonus:2,          // 안 맞고 깬 방이 이만큼 쌓이면 줄 한 번 더
};
export const fortunePulls=r=>1+((r?.cleanRooms||0)>=FORT.cleanBonus?1:0);

// 눌렀을 때 멈출 칸: 지금 가운데에 가장 가까운 칸. 그 다음 칸(slip 안)에 여의주가 있으면 거기까지 미끄러짐
export function stopIndex(pos,strip=FORT_STRIP){
  const n=strip.length,base=((Math.round(pos)%n)+n)%n;
  for(let s=0;s<=FORT.slip;s++){if(strip[(base+s)%n]==='orb')return (base+s)%n;}
  return base;}

// 결과 판정: 3개 같음 > 2개 같음 > 없음
export function fortuneResult(syms){
  const c={};for(const s of syms)c[s]=(c[s]||0)+1;
  const [sym,n]=Object.entries(c).sort((x,y)=>y[1]-x[1]||FORT_SYMS.indexOf(x[0])-FORT_SYMS.indexOf(y[0]))[0];
  if(n===3)return ({
    orb:{tier:3,sym,title:'대길!! 여의주',sub:'전설 카드 4장 중 고르기 · 엽전 +30 · 체력 가득',cards:{n:4,min:'epic'},coins:30,heal:1},
    book:{tier:2,sym,title:'비급 셋!',sub:'전설 카드 고르기',cards:{n:3,min:'epic'}},
    ink:{tier:2,sym,title:'먹 셋!',sub:'먹 기운 +1단 · 엽전 +15',ink:1,coins:15},
    herb:{tier:2,sym,title:'인삼 셋!',sub:'체력 가득 · 엽전 +15',heal:1,coins:15},
    soul:{tier:2,sym,title:'혼불 셋!',sub:'엽전 +45',coins:45},
  })[sym];
  if(n===2)return ({
    orb:{tier:1,sym,title:'여의주 둘',sub:'희귀 카드 고르기',cards:{n:3,min:'rare'}},
    book:{tier:1,sym,title:'비급 둘',sub:'희귀 카드 고르기',cards:{n:3,min:'rare'}},
    ink:{tier:1,sym,title:'먹 둘',sub:'먹 기운 +1단',ink:1},
    herb:{tier:1,sym,title:'인삼 둘',sub:'체력 40% 회복',heal:.4},
    soul:{tier:1,sym,title:'혼불 둘',sub:'엽전 +25',coins:25},
  })[sym];
  return {tier:0,sym:null,title:'아깝다!',sub:'엽전 +12',coins:12};}

const RANKS=[null,'rare','epic'];
// 한 번 당긴 결과를 바로 줌 (엽전·체력·먹물). 카드는 모아 뒀다가 다 당긴 뒤 가장 좋은 것 하나만
export function fortunePull(a,syms){
  const S=a.fortunePending,p=a.fighters[0];if(!S)return null;
  const res=fortuneResult(syms);S.done++;S.log.push(res);
  if(res.coins){const n0=a.loot?.length||0;loot(a,p.x,p.z,res.coins);for(const b of (a.loot||[]).slice(n0)){b.sweep=1;b.wait=.25;}}   // 엽전은 바로 날아와 주워짐
  if(res.heal)p.hp=Math.min(p.maxHp,p.hp+p.maxHp*res.heal);
  if(res.ink)inkFill(a);
  if(res.cards){const b=S.cards;if(!b||RANKS.indexOf(res.cards.min)>RANKS.indexOf(b.min)||(res.cards.min===b.min&&res.cards.n>b.n))S.cards=res.cards;}
  a.event(res.tier>=3?'slotJackpot':res.tier>=2?'slotWin':res.tier>=1?'slotSmall':'slotMiss',res.title,{owner:0,x:p.x,y:3,z:p.z,tier:res.tier});
  return res;}

// 다 당겼으면 닫고 카드 고르기 창. 카드를 못 맞혔어도 보통 카드 고르기는 줌 (정예 방을 깬 보상이 0이 되지 않게)
export function fortuneFinish(a){
  const S=a.fortunePending;if(!S||S.done<S.pulls)return false;
  a.fortunePending=null;const r=a.run,c=S.cards||{n:3,min:r.minRarity||null};
  const out=offerCards(a,a.fighters[0],c.n,r.offerMin=c.min);if(out.length){a.perkPending=out;a.event('perkOffer','',{owner:0,choices:out});}
  return true;}

// 화면이 없을 때(시험·시뮬): 무작위로 당겨서 넘어감
export function fortuneAuto(a,rnd=()=>a.random()){
  const S=a.fortunePending;if(!S)return;
  while(S.done<S.pulls)fortunePull(a,[0,1,2].map(()=>FORT_STRIP[Math.floor(rnd()*FORT_STRIP.length)]));
  fortuneFinish(a);}
