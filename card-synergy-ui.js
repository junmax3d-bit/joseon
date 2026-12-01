// 카드 상성 보이기 (도전 중 왼쪽 카드 줄 · 일시정지 화면 · 카드 고르기)
// 1) 왼쪽 카드 줄: 같은 계열 카드끼리 묶고, 묶음 옆에 '칼날 2/3'처럼 세트까지 남은 장수. 세트가 켜지면 그 색으로 빛남.
//    짝 보너스가 켜지면 줄 맨 아래에 짝 이름. 합체 재료 두 장이 다 있으면 두 카드가 금빛으로 깜빡임.
// 2) 카드 효과가 터지면(fam-procs.js의 famStats) 그 묶음이 번쩍이고 옆에 '폭약 +34'처럼 방금 낸 피해·회복이 뜸.
//    세트·짝이 켜지는 순간(famBigs)은 크게 번쩍 + '칼날 세트 3!'.
// 3) 일시정지 화면: 내 카드 계열·세트 효과·짝 보너스·합체 조합을 한눈에.
import {CARDS,FAMILIES,FAMILY_STEPS,PAIRS,PAIR_STEP,FUSIONS,famCount,cardLevel,pairReady} from './run-cards.js';
import {cardFam} from './fam-procs.js';

// 숫자만 고치면 됨 ↓
export const SYN={
  gap:450,     // 같은 묶음이 다시 번쩍이기까지 최소 간격 (ms)
  popMs:900,   // '폭약 +34' 글자가 떠 있는 시간 (ms)
  bigMs:1300,  // 세트·짝 켜질 때 글자가 떠 있는 시간 (ms)
  // 이만큼 쌓여야 글자를 띄움 (그 전엔 번쩍이기만, 쌓인 건 다음에 합쳐서 보여 줌)
  show:{dmg:3,heal:3,block:3,cool:.3,bolt:1},
  fuseList:4,  // 일시정지 화면에 보여 줄 합체 조합 수
};

const step=n=>FAMILY_STEPS.find(s=>n<s)||null; // 다음 세트 단계 (3 → 5 → 없음)
const own=f=>[...new Set(f?.perks||[])].filter(k=>CARDS[k]);

// 내 카드 묶음: [{fam, ids, n}] 계열 장수 많은 순, 계열 없는 카드(양날 등)는 맨 뒤
export function cardGroups(f){
  const map=new Map();
  for(const id of own(f)){const fam=cardFam(id)||'etc';if(!map.has(fam))map.set(fam,[]);map.get(fam).push(id);}
  return [...map].map(([fam,ids])=>({fam,ids,n:fam==='etc'?0:famCount(f,fam)}))
    .sort((x,y)=>(x.fam==='etc')-(y.fam==='etc')||y.n-x.n);
}
// 합체 재료 두 장이 다 있는데 아직 합체 안 한 카드들
export function fuseReadyCards(f){
  const s=new Set();
  for(const id of FUSIONS)if(!cardLevel(f,id)&&CARDS[id].from.every(k=>cardLevel(f,k)>0))CARDS[id].from.forEach(k=>s.add(k));
  return s;
}
// 묶음 옆 글자: '칼날 2/3' · '칼날 세트3 4/5' · '칼날 세트5'
export function famTag(fam,n){
  const F=FAMILIES[fam];if(!F)return '';const nx=step(n),on=n>=FAMILY_STEPS[0];
  return `${F.name}${on?` <b>세트 ${nx?FAMILY_STEPS[0]:FAMILY_STEPS[1]}</b>`:''}${nx?` <i>${n}/${nx}</i>`:''}`;
}

// 왼쪽 카드 줄 (game.js runCards가 부름). card(id) = 카드 한 장 그림 html
export function runCardsHtml(f,card){
  const ready=fuseReadyCards(f);
  const groups=cardGroups(f).map(({fam,ids,n})=>{
    const F=FAMILIES[fam],lit=n>=FAMILY_STEPS[1]?5:n>=FAMILY_STEPS[0]?3:0;
    const cards=ids.map(id=>card(id).replace('class="rc"',`class="rc${ready.has(id)?' fuseReady':''}"`)).join('');
    return `<div class="rcGroup" data-fam="${fam}" data-lit="${lit}"${F?` style="--fc:${F.color}"`:''}><i class="rcBar"></i><div class="rcList">${cards}</div>${F?`<em class="rcTag">${famTag(fam,n)}</em>`:''}</div>`;
  }).join('');
  const pairs=Object.keys(PAIRS).filter(id=>pairReady(f,id)).map(id=>`<em class="rcPair" data-pair="${id}">짝 · ${PAIRS[id].name}</em>`).join('');
  return groups+pairs;
}

// ── 번쩍임: game.js가 매 화면 부름
const seen=new WeakMap();
function replay(el,cls){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);}
function pop(box,group,text,big){
  if(!group)return;const el=document.createElement('em');el.className='rcPop'+(big?' big':'');el.textContent=text;
  const r=group.getBoundingClientRect(),b=box.getBoundingClientRect();el.style.top=(r.top-b.top+Math.min(r.height,30)/2)+'px';el.style.left=(r.right-b.left+6)+'px';
  box.appendChild(el);setTimeout(()=>el.remove(),big?SYN.bigMs:SYN.popMs);
}
const famsOf=key=>key.startsWith('pair:')?PAIRS[key.slice(5)]?.fams||[]:[key];
const nameOf=key=>key.startsWith('pair:')?PAIRS[key.slice(5)]?.name:FAMILIES[key]?.name;
const KINDS=['dmg','heal','block','cool','bolt'];
export const popText=(kind,v)=>kind==='cool'?`과열 −${v.toFixed(1)}초`:`${{dmg:'',heal:'회복 ',block:'막음 ',bolt:'엽전 '}[kind]}+${Math.round(v)}`;
export function synergyTick(arena,box,now=performance.now()){
  if(!arena?.run||!box||box.hidden)return;
  let st=seen.get(arena);if(!st){st={stat:{},big:{},last:{}};seen.set(arena,st);}
  const S=arena.run.famStats||{},B=arena.famBigs||{},me=arena.fighters?.[0];
  // 세트·짝이 켜지는 순간
  for(const key in B){if(B[key]===st.big[key])continue;st.big[key]=B[key];st.last[key]=now;
    const fams=famsOf(key),pair=key.startsWith('pair:');
    for(const fam of fams){const g=box.querySelector(`.rcGroup[data-fam="${fam}"]`);if(g)replay(g,'big');}
    const pe=pair?box.querySelector(`.rcPair[data-pair="${key.slice(5)}"]`):null;if(pe)replay(pe,'big');
    const g=pe||box.querySelector(`.rcGroup[data-fam="${fams[0]}"]`),c=pair?0:famCount(me,key),n=[...FAMILY_STEPS].reverse().find(x=>c>=x)||c;
    pop(box,g,pair?`짝 보너스 · ${nameOf(key)}!`:`${nameOf(key)} 세트 ${n}!`,true);}
  // 카드 효과가 낸 피해·회복·막은 피해·줄인 과열·엽전
  for(const key in S){const s=S[key],was=st.stat[key]||(st.stat[key]={procs:0});if(s.procs===was.procs)continue;
    if(now-(st.last[key]||-1e9)<SYN.gap)continue; // 간격 안 됨 → 다음 화면에 모아서 보여 줌
    was.procs=s.procs;st.last[key]=now;
    const kind=KINDS.find(k=>(s[k]||0)-(was[k]||0)>=SYN.show[k]),amt=kind?(s[kind]||0)-(was[kind]||0):0;if(kind)was[kind]=s[kind];
    const fams=famsOf(key);let first=null;
    for(const fam of fams){const g=box.querySelector(`.rcGroup[data-fam="${fam}"]`);if(g){first||=g;if(!g.classList.contains('big'))replay(g,'proc');}}
    if(key.startsWith('pair:')){const pe=box.querySelector(`.rcPair[data-pair="${key.slice(5)}"]`);if(pe){first=pe;replay(pe,'proc');}}
    if(kind)pop(box,first,`${nameOf(key)} ${popText(kind,amt)}`,false);}
}

// ── 일시정지 화면: 내 카드 상성
export function synergySheetHtml(f){
  if(!f||!own(f).length)return '';
  const fams=Object.keys(FAMILIES).map(fam=>({fam,n:famCount(f,fam)})).filter(r=>r.n>0).sort((x,y)=>y.n-x.n);
  const famRows=fams.map(({fam,n})=>{const F=FAMILIES[fam];
    return `<div class="synRow" style="--fc:${F.color}"><b class="synName">${F.name} ${n}장</b>${FAMILY_STEPS.map(s=>`<span class="synStep${n>=s?' on':''}">${s}장: ${F.bonus[s]}${n>=s?' · 켜짐':` · ${s-n}장 더`}</span>`).join('')}</div>`;}).join('');
  const pairRows=Object.entries(PAIRS).filter(([,P])=>P.fams.some(x=>famCount(f,x)>0)).map(([id,P])=>{const on=pairReady(f,id);
    const need=P.fams.map(x=>`${FAMILIES[x].name} ${Math.min(famCount(f,x),PAIR_STEP)}/${PAIR_STEP}`).join(' + ');
    return `<div class="synRow pair${on?' on':''}"><b class="synName">짝 · ${P.name}</b><span class="synStep${on?' on':''}">${P.text}${on?' · 켜짐':` · ${need}`}</span></div>`;}).join('');
  const fuses=FUSIONS.filter(id=>!cardLevel(f,id)&&CARDS[id].from.some(k=>cardLevel(f,k)>0))
    .map(id=>({id,have:CARDS[id].from.filter(k=>cardLevel(f,k)>0).length})).sort((x,y)=>y.have-x.have).slice(0,SYN.fuseList);
  const fuseRows=fuses.map(({id,have})=>{const C=CARDS[id];
    return `<div class="synRow fuse${have>=2?' on':''}"><b class="synName">합체 · ${C.name}</b><span class="synStep${have>=2?' on':''}">${C.from.map(k=>`<i class="${cardLevel(f,k)?'got':''}">${CARDS[k].name}</i>`).join(' + ')}${have>=2?' · 다음 카드에 나와요':` · ${2-have}장 더`}</span></div>`;}).join('');
  if(!famRows&&!pairRows&&!fuseRows)return '';
  return `<div class="synSheet"><b class="synHead">내 카드 상성</b><small class="synHelp">같은 계열 3·5장이면 세트 효과, 두 계열을 3장씩 모으면 짝 보너스, 재료 두 장이면 합체 카드</small>${famRows}${pairRows}${fuseRows}</div>`;
}

// ── 카드 고르기: 이 카드를 고르면 켜지는 세트·짝 (합체 안내가 없을 때만 한 줄)
export function setHint(f,id){
  const c=CARDS[id];if(!f||!c?.fam)return '';const F=FAMILIES[c.fam],n=famCount(f,c.fam)+1;
  if(FAMILY_STEPS.includes(n))return `<em class="setHint" style="--fc:${F.color}">${F.name} 세트 ${n} → ${F.bonus[n]}</em>`;
  if(n===PAIR_STEP)for(const [pid,P] of Object.entries(PAIRS))if(P.fams.includes(c.fam)&&P.fams.every(x=>x===c.fam||famCount(f,x)>=PAIR_STEP))return `<em class="setHint pair">짝 「${P.name}」 → ${P.text}</em>`;
  if(n<FAMILY_STEPS[0])return `<em class="setHint soft" style="--fc:${F.color}">${F.name} ${n}/${FAMILY_STEPS[0]}</em>`;
  return '';
}
