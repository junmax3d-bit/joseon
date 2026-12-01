// 합체 도감 화면 (대장간 → 도감) + 결과 화면의 '새 합체 발견!' 칸. 데이터는 fusion-dex.js
// - 찾은 합체: 카드 그림 · 이름 · 재료 두 장 · 효과
// - 못 찾은 합체: 잠긴 카드 + 재료 하나만 힌트 ("약점 포착 + ?")
// 그림: assets/ui/dex-locked·dex-tab·dex-banner·dex-bar.webp (GPT 지시서 30)
import {CARDS} from './run-cards.js';
import {DEX_IDS,DEX_REWARD,DEX_MILES,nextMile} from './fusion-dex.js';

const names=id=>CARDS[id].from.map(x=>CARDS[x].name);
// 언제부터 만들 수 있나: 재료에 희귀·전설이 있으면 챕터 2부터 (챕터 1엔 희귀 카드가 안 나옴)
export const dexChapter=id=>CARDS[id].from.some(k=>CARDS[k].rarity==='rare'||CARDS[k].rarity==='epic')?2:1;
const HOW='재료 카드 2장을 모두 고르면 합체 카드가 나와요. 고르면 도감에 열리고, 다음 판부터 그 재료가 더 자주 나와요.';
// 도감 위 설명 칸. id 없으면 얻는 법, 있으면 그 카드의 재료·챕터
export function dexInfoHtml(p,id){
  if(!id||!CARDS[id])return `<div class="dexInfo" id="dexInfo"><b>합체 카드 얻는 법</b><p>${HOW}</p><small>카드를 누르면 재료가 보여요</small></div>`;
  const c=CARDS[id],own=(p.fusionDex||[]).includes(id),[m1,m2]=names(id),ch=dexChapter(id);
  return `<div class="dexInfo picked" id="dexInfo"><b>${own?c.name:'아직 못 찾은 합체'}</b><p class="dexMats"><em>${m1}</em> + <em>${m2}</em></p><small>${own?c.desc(1)+' · 재료 카드가 더 자주 나와요':`챕터 ${ch}부터 만들 수 있어요${ch>1?' (희귀 재료)':''} · 찾으면 엽전 ${DEX_REWARD.first}`}</small></div>`;
}
// 도전 결과 칸: 도감 n/12 막대 + 한 줄 (새로 찾음 / 가장 가까웠던 합체 / 얻는 법)
export function dexProgressHtml(p,perks,dex){
  const found=p.fusionDex||[],n=found.length,max=DEX_IDS.length,have=k=>(perks||[]).includes(k),isNew=!!dex?.found?.length,mile=!isNew&&!!dex?.miles?.length;
  let line;
  if(isNew)line=`새 합체 발견! ${dex.found.map(id=>CARDS[id].name).join(' · ')} · +${dex.coins} 엽전${dex.miles?.length?` · 도감 ${dex.miles[dex.miles.length-1]}장 보상!`:''}`;
  else if(mile)line=`도감 ${dex.miles.join('·')}장 단계 보상! · +${dex.coins} 엽전`;
  else{let best=null,bn=0;for(const id of DEX_IDS){if(found.includes(id))continue;const k=CARDS[id].from.filter(have).length;if(k>bn){bn=k;best=id;}}
    line=!best?(n>=max?'합체 도감을 다 모았어요!':'재료 카드 2장을 짝 맞춰 모으면 합체 카드가 나와요')
      :bn>=2?`재료 2/2 모았어요 · 다음엔 「${CARDS[best].name}」 카드를 골라 보세요`
      :`가까웠던 합체: ${CARDS[CARDS[best].from.find(have)].name} + ? (재료 1/2)`;}
  return `<div class="dexLine${isNew||mile?' new':''}"><div class="dexMeter" role="progressbar" aria-label="합체 도감" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}"><i style="--p:${(n/max).toFixed(3)}"></i><b>도감 ${n} / ${max}</b></div><small>${line}</small></div>`;
}

// artHtml(id) = game.js의 카드 그림 (전용 그림이 없으면 재료 두 장을 겹쳐 보여 줌)
export function dexPanel(p,artHtml){
  const found=p.fusionDex||[],n=found.length,max=DEX_IDS.length;
  const cards=DEX_IDS.map((id,i)=>{const c=CARDS[id],own=found.includes(id),[m1,m2]=names(id);
    return own
      ?`<button class="dexCard" data-dex="${id}" style="--i:${i}">${artHtml(id)}<span class="cardText"><b>${c.name}</b><small>${c.desc(1)}</small></span><em class="dexRecipe">${m1} + ${m2}</em></button>`
      :`<button class="dexCard locked" data-dex="${id}" style="--i:${i}" aria-label="잠긴 합체 · 힌트 ${m1}"><span class="cardText"><b>???</b><small>${m1} + ?</small></span></button>`;}).join('');
  return `<div class="sectionIntro"><div><h3>합체 도감</h3><p>도전에서 재료 카드 두 장을 모으면 합체 카드가 나와요 · 처음 찾으면 엽전 ${DEX_REWARD.first}</p></div></div>
<div class="dexMeter${p.dexDone?' done':''}" role="progressbar" aria-label="찾은 합체" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}" title="다 모으면 엽전 ${DEX_REWARD.all}"><i style="--p:${(n/max).toFixed(3)}"></i><b>${n} / ${max}</b></div>
<div class="dexMiles">${DEX_MILES.map(m=>`<span class="${(p.dexMiles||[]).includes(m.n)?'got':n>=m.n?'ready':''}"><b>${m.n}장</b><small>엽전 ${m.coins}</small></span>`).join('')}</div>
<small class="dexAll">${nextMile(p)?`다음 보상: ${nextMile(p).n}장 모으면 엽전 ${nextMile(p).coins}`:'모든 단계 보상을 받았어요!'}</small>
${dexInfoHtml(p)}
<div class="dexGrid">${cards}</div>`;
}

// 결과 화면 칸 (award가 돌려준 reward.dex)
export function dexResultHtml(dex){
  if(!dex)return '';
  const list=dex.found.map(id=>CARDS[id].name).join(' · ');
  return `<div class="unlockReveal dexReveal"><b>${dex.all?'합체 도감 완성!':dex.miles?.length?`도감 ${dex.miles[dex.miles.length-1]}장 달성!`:'새 합체 발견!'}</b><p>${list}${list?' · ':''}+${dex.coins} 엽전</p><small>합체 도감 ${dex.total} / ${DEX_IDS.length} · 대장간 → 도감에서 볼 수 있어요</small></div>`;
}
