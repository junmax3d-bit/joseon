// 로그라이트 지도: 지역 5곳을 차례로 지나고, 방을 깰 때마다 다음 방(문)을 고른다.
// - 지역·문 종류·적 구성 규칙은 이 파일의 표만 고치면 된다.
// - 상태는 arena.run 안에 저장되어 이어하기(match-recovery)에도 그대로 남는다.
import {THEMES} from './stage-themes.js';
import {chapterOf} from './chapters.js';

// 방 10개 = 지역마다 2개. 지역이 바뀌면 바닥·색·위험 부적이 바뀐다
export const REGIONS=[
  {theme:0,intro:'장터 마당 — 몸풀기'},
  {theme:1,intro:'대숲길 — 어두운 대숲 사이로 떼가 밀려와요'},
  {theme:2,intro:'도깨비 궁궐 — 도깨비불이 떠도는 궁궐 마당'},
  {theme:3,intro:'안개 늪 — 안개 낀 늪가'},
  {theme:4,intro:'무너진 산성 — 도깨비 왕이 기다리는 마지막 성'},
];
export const ROOMS_PER_REGION=2;
export const regionOf=room=>Math.min(REGIONS.length-1,Math.floor(room/ROOMS_PER_REGION));
// 도전 판의 지역: 챕터가 있으면 판 전체가 그 챕터 지역, 없으면(예전 방식) 방 번호로
export const runRegion=r=>r?.chapter!=null?chapterOf(r.chapter).region:regionOf(r?.room||0);

// 위험 부적은 도전에서 조금 느슨하게 (캠페인 수치 × 이 배율)
const HAZARD_PERIOD_MUL=1.25,HAZARD_DAMAGE_MUL=.8;

// 현재 방의 지역을 arena 설정에 반영. 매 프레임 불러도 안전 (이어하기 후에도 맞춰짐)
export function applyRegion(a){
  const t=THEMES[REGIONS[runRegion(a.run)].theme];
  if(a.options.theme===t.id&&a.run.regionSet)return;
  a.options.theme=t.id;
  a.options.hazardPeriod=t.period?Math.round(t.period*HAZARD_PERIOD_MUL):0;
  a.options.hazardDamage=Math.round((t.damage||0)*HAZARD_DAMAGE_MUL);
  a.run.regionSet=true;
}

// 문 종류
export const DOORS={
  fight:{name:'전투 구역',desc:'보통 방 · 깨면 강화 카드',icon:'attack'},
  bolt:{name:'엽전 창고',desc:'엽전 2배 · 깨면 강화 카드',icon:'bolt'},
  risk:{name:'위험 구역',desc:'적 많고 단단함 · 희귀 카드 · 엽전 2배',icon:'shield'},
  repair:{name:'쉼터',desc:'싸움 없이 체력 +30% · 엽전 15',icon:'medal'},
};
const DOOR_WEIGHT={fight:40,bolt:22,risk:22,repair:16};
export const REPAIR_HEAL=30,REPAIR_BOLTS=15; // REPAIR_HEAL = 최대 체력의 %
export const repairHeal=maxHp=>Math.round(maxHp*REPAIR_HEAL/100);

// 다음 방이 일반 방이면 문 2개를 고르게 한다 (정예·보스 방 앞에서는 선택 없음)
export function offerDoors(a,nextRoom,isSpecial){
  if(isSpecial)return null;
  const last=a.run.door,pool=Object.keys(DOORS).filter(k=>!(k==='repair'&&last==='repair')),out=[];
  while(out.length<2&&pool.length){
    const total=pool.reduce((n,k)=>n+DOOR_WEIGHT[k],0);let r=a.random()*total,pick=pool[pool.length-1];
    for(const k of pool){r-=DOOR_WEIGHT[k];if(r<=0){pick=k;break;}}
    out.push(pick);pool.splice(pool.indexOf(pick),1);
  }
  if(out.every(k=>k==='repair'))out[1]='fight';
  return out;
}

// 방 구성: 첫 방은 표 그대로. 이후에는 지금까지 나온 적 종류 안에서 일부를 섞어 매번 조금씩 다르게
export function rollSpawn(a,roomIndex,template,door){
  const spawn={...template};
  if(roomIndex>0){
    const kinds=Object.keys(spawn).filter(k=>k!=='grunt'&&k!=='carrier');
    const known=[...new Set([...(a.run.seen||[]),...kinds])].filter(k=>k!=='grunt'&&k!=='carrier');
    for(const k of kinds){
      if(a.random()<.45&&known.length>1){
        const to=known[Math.floor(a.random()*known.length)];
        if(to!==k){const n=Math.ceil(spawn[k]/2);spawn[k]-=n;spawn[to]=(spawn[to]||0)+n;if(!spawn[k])delete spawn[k];}
      }
    }
  }
  if(door==='risk')for(const k of Object.keys(spawn))if(k!=='carrier')spawn[k]=Math.ceil(spawn[k]*1.3);
  return spawn;
}

// 문을 고른 뒤 그 방에 걸리는 배율
// 챕터 1에는 희귀 카드가 안 나오므로 설명에서 '희귀 카드'를 뺌
export const chDesc=(d,a)=>(a?.run?.chapter??1)===0?String(d).replace(/ · 희귀 카드/g,''):d;
export function doorMods(door){
  return {boltMul:door==='bolt'||door==='risk'?2:1,hpMul:door==='risk'?1.3:1,minRarity:door==='risk'?'rare':null};
}

// ── 갈림길 지도: 방 10칸을 2~3갈래로 펼친다. 방 종류가 미리 보여서 길을 계획할 수 있다.
// 지도 칸 종류 = 문 4종 + 상점 · ? 이벤트 · 기운 구슬 사냥 + 정예 · 보스
export const NODES={...DOORS,
  shop:{name:'주막 장터',desc:'엽전으로 카드 · 치료 · 다시 뽑기를 사요',icon:'bolt'},
  event:{name:'보물 방',desc:'싸움 없이 보물 상자 · 카드 고르기',icon:'medal'},
  hunt:{name:'보따리 사냥방',desc:'보따리 좀비 3마리 · 놓치지 말고 베요',icon:'attack'},
  elite:{name:'정예 방',desc:'정예 검객 · 희귀 카드',icon:'shield'},
  boss:{name:'최종 보스',desc:'단전의 주인',icon:'shield'},
};
// 아무 칸에나 나오는 것은 싸움·보물 방 둘뿐 (엽전 창고·위험 구역·기운 구슬 사냥은 지도에서 뺌 — 일반 사람에게 칸 종류가 너무 많다는 의견)
const NODE_WEIGHT={fight:3};   // 보물 방(보라색 보물 상자) 뺌: 중간에 카드 고르기 없음
// 방 규칙 (작업 지시서): 일부 전투 칸에 하나 붙고 지도에 미리 보인다. 효과는 run-rules.js
export const RULES={
  blackout:{name:'그믐밤',desc:'내 주변만 보여요 · 엽전 2배'},
  coreRain:{name:'보따리 떼',desc:'보따리 좀비 +2 · 놓치지 말고 베요'},
  crumble:{name:'무너지는 바닥',desc:'바깥 바닥부터 꺼져요 · 희귀 카드'},
  lowGrav:{name:'돌개바람',desc:'맞으면 두 배로 날아가요 · 엽전 1.5배'},
};
const RULE_CHANCE=.3,RULE_ROOMS=['fight','bolt','risk','hunt'];
function weighted(a,pool,W){const total=pool.reduce((n,k)=>n+W[k],0);let r=a.random()*total;for(const k of pool){r-=W[k];if(r<=0)return k;}return pool[pool.length-1];}

// 지도 만들기. rooms = RUN_ROOMS (정예·보스 칸은 한 칸짜리, 지역 끝에서 길이 모임)
// 한 챕터에 주막 장터 1번(정예 방 바로 다음 칸 — 정예에서 모든 칸으로 갈 수 있어 꼭 고를 수 있음), 쉼터 1번(보스 바로 앞 칸)
export function shopCol(rooms){const e=rooms.findIndex(r=>r.elite);const c=e>0?e+1:Math.floor(rooms.length/2);return rooms[c]&&!rooms[c].boss&&!rooms[c].elite&&!rooms[c+1]?.boss?c:-1;}
export function buildRunMap(a,rooms){
  const cols=[],sc=shopCol(rooms);
  for(let c=0;c<rooms.length;c++){
    const room=rooms[c];
    if(c===0){cols.push([{k:'fight',next:[]}]);continue;}
    if(room.boss||room.elite){cols.push([{k:room.boss?'boss':'elite',next:[]}]);continue;}
    const ch1=(a.run?.chapter??1)===0,n=ch1?2:2+(a.random()<.55?1:0),col=[];   // 챕터 1은 갈림길 2개
    for(let i=0;i<n;i++){
      const pool=Object.keys(NODE_WEIGHT);
      const node={k:weighted(a,pool,NODE_WEIGHT),next:[]};
      if(!ch1&&c>=2&&RULE_ROOMS.includes(node.k)&&a.random()<RULE_CHANCE){const rk=Object.keys(RULES).filter(k=>k!=='crumble');node.rule=rk[Math.floor(a.random()*rk.length)];}
      col.push(node);
    }
    // 중간 장터 없음: 상점은 판 시작 때 한 번만 열림 (run.js setupRun)
    if(rooms[c+1]?.boss)col[Math.floor(a.random()*col.length)]={k:'repair',next:[]}; // 보스 앞엔 쉴 곳 하나
    cols.push(col);
  }
  const pos=(i,n)=>n<2?.5:i/(n-1);
  for(let c=0;c<cols.length-1;c++){const A=cols[c],B=cols[c+1];
    for(let i=0;i<A.length;i++){const t=pos(i,A.length),order=B.map((_,j)=>j).sort((x,y)=>Math.abs(pos(x,B.length)-t)-Math.abs(pos(y,B.length)-t));
      A[i].next=[order[0]];if(order[1]!==undefined&&Math.abs(pos(order[1],B.length)-t)<=.55&&(A.length===1||a.random()<.6))A[i].next.push(order[1]);}
    for(let j=0;j<B.length;j++)if(!A.some(x=>x.next.includes(j))){const t=pos(j,B.length);let best=0;for(let i=1;i<A.length;i++)if(Math.abs(pos(i,A.length)-t)<Math.abs(pos(best,A.length)-t))best=i;A[best].next.push(j);}
    for(const x of A)x.next.sort((p,q)=>p-q);
  }
  return cols;
}
// 지금 칸에서 갈 수 있는 다음 칸 번호들 (r.room = 다음 방 번호)
export function mapChoices(r){const col=r.map?.[r.room-1];return col?.[r.pos||0]?.next||[];}
// 지도 칸으로 이동: 방 종류·규칙을 정함
export function setNode(r,i){const node=r.map?.[r.room]?.[i];if(!node)return false;r.pos=i;(r.trail||(r.trail=[0]))[r.room]=i;r.door=node.k==='elite'||node.k==='boss'?'fight':node.k;r.rule=node.rule||null;return true;}
