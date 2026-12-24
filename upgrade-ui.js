// 대장간 '강화' 화면: 전투력 판 + 강화 3줄(그림 · 단계 · 지금 → 다음 · 엽전 버튼) + 사고 나면 튀어 오르는 연출
// 숫자 규칙은 progression.js(UPGRADES·upgradeCost·buyUpgrade), 전투력은 power.js
import {UPGRADES,upgradeCost,buyUpgrade} from './progression.js';
import {runOptions} from './run-meta.js';
import {CHAPTERS} from './chapters.js';
import {openChests,itemName,BAG_MAX} from './gear.js';
import {CHESTS,chestImg} from './chests.js';
import {playerPower,powerAfter} from './power.js';

// 강화마다 지금 능력치 (runOptions 기준, 검객·펫 포함)
const statNow={power:o=>14+o.damageBonus,armor:o=>o.hp,craft:o=>5+o.runRoomHeal,ink:o=>100+Math.round((o.inkPow||0)*100)};
// 다음으로 넘을 챕터 (아직 안 깬 첫 챕터, 다 깼으면 마지막)
const goalChapter=p=>CHAPTERS.find(c=>!p.chapter?.clears?.[c.id])||CHAPTERS[CHAPTERS.length-1];

export function powerBoard(p,{compact=false}={}){
  const have=playerPower(p),ch=goalChapter(p),state=have>=ch.power?'ok':have>=ch.power*.9?'close':'low';
  return `<section class="powerBoard ${compact?'compact':''}" data-state="${state}"><i class="pbIcon" aria-hidden="true"></i><div><small>전투력</small><b class="pbValue">${have.toLocaleString()}</b></div><p>챕터 ${ch.id+1} 권장 <b>${ch.power.toLocaleString()}</b><span>${state==='ok'?'준비 완료!':state==='close'?'거의 다 됐어요':'강화가 더 필요해요'}</span></p></section>`;
}

export function upgradePanel(p,{ready=[]}={}){
  const o=runOptions(p),have=playerPower(p);
  return `${powerBoard(p)}<div class="upList">${Object.entries(UPGRADES).map(([k,u])=>{
    const lv=p.upgrades[k],max=lv>=u.max,cost=upgradeCost(p,k),now=statNow[k](o),gain=max?0:powerAfter(p,k)-have;
    return `<article class="upRow ${max?'max':''} ${ready.includes(k)?'ready':''}" data-up-row="${k}"><i class="upArt" style="background-image:url(${u.art})" aria-hidden="true"></i>
<div class="upInfo"><b>${u.name}<span>LV ${lv} / ${u.max}</span></b>
<p class="upStat">${u.stat} <em>${now}</em>${max?'':` <i aria-hidden="true">▸</i> <strong>${now+u.per}</strong>`}</p>
<div class="upBar"><i style="width:${lv/u.max*100}%"></i></div>
<small>${max?'최대 강화 완료':`전투력 +${gain}`}</small></div>
<button data-upgrade="${k}" ${max||p.coins<cost?'aria-disabled="true"':''}>${max?'<b>최대</b>':`<i class="upBolt" aria-hidden="true"></i><b>${cost}</b>`}</button></article>`;}).join('')}</div>${chestShop(p)}`;
}

// ── 장비 상자 사기 (2026-12-06 「쓸 곳 만들어」): 강화를 다 찍으면(시뮬 약 16판) 한 판 1만 닢 넘게 벌어도 쓸 곳이 없었음
//    상자 → 장비 → 같은 것 3개 합치면 한 등급 위. 높은 등급일수록 많이 모아야 해서 엽전이 끝없이 쓰임
export const CHEST_PRICE=[1500,4000,12000];
function chestShop(p){if(!(p.chapter?.clears?.[0]>0))return '';/* 1장 보스를 깬 뒤에 열림 (처음엔 강화부터) */const room=BAG_MAX-(p.gear?.bag?.length||0);
  return `<section class="chestShop"><h4>장비 상자 사기</h4><p>장비는 같은 것 3개를 합치면 한 등급 올라가요 · 보따리 남은 칸 ${room}</p><div class="chestBuy">${CHESTS.map((c,t)=>`<button data-buy-chest="${t}" ${p.coins<CHEST_PRICE[t]||room<c.items?'aria-disabled="true"':''}><img src="${chestImg(t)}" alt=""><b>${c.name}</b><small>장비 ${c.items}개</small><span><i class="upBolt" aria-hidden="true"></i>${CHEST_PRICE[t].toLocaleString()}</span></button>`).join('')}</div></section>`;}
export function buyChest(p,t,rnd=Math.random){const C=CHESTS[t],price=CHEST_PRICE[t];if(!C||p.coins<price||BAG_MAX-(p.gear?.bag?.length||0)<C.items)return null;p.coins-=price;return openChests(p,[t],p.chapter?.open||0,rnd)[0];}

// 강화 버튼 연결. refresh() 뒤 새로 그려진 줄에 연출을 붙인다
export function bindUpgrades(p,{save,refresh,feedback,locked,play,fx}){
  document.querySelectorAll('[data-buy-chest]').forEach(b=>b.onclick=()=>{const t=+b.dataset.buyChest,C=CHESTS[t],price=CHEST_PRICE[t];
    if(BAG_MAX-(p.gear?.bag?.length||0)<C.items){locked(b,'보따리가 가득 찼어요 · 검객 칸에서 팔거나 합쳐 주세요');return;}
    if(p.coins<price){locked(b,`엽전이 ${(price-p.coins).toLocaleString()}개 부족해요`);return;}
    const got=buyChest(p,t);if(!got)return;save();refresh();play?.();
    feedback(`${C.name}: ${got.items.map(itemName).join(' · ')} (검객 칸 보따리)`,`[data-buy-chest="${t}"]`);});
  document.querySelectorAll('[data-upgrade]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.upgrade,u=UPGRADES[k];
    if(p.upgrades[k]>=u.max){feedback('이미 최대 단계예요',null,'info');return;}
    const cost=upgradeCost(p,k);if(p.coins<cost){locked(b,`엽전이 ${cost-p.coins}개 부족해요`);return;}
    const before=playerPower(p),stat=statNow[k](runOptions(p));
    if(!buyUpgrade(p,k))return;save();refresh();play?.();
    {const lv=p.upgrades[k];fx?.({art:u.art,title:u.name,from:lv-1,to:lv,stat:`${u.stat} +${u.per}`,big:lv%5===0||lv>=u.max});}
    const after=playerPower(p),row=document.querySelector(`[data-up-row="${k}"]`),board=document.querySelector('.powerBoard');
    row?.classList.add('upPop');board?.classList.add('pbPop');
    if(row){const f=document.createElement('span');f.className='upFloat';f.textContent=`${u.stat} +${u.per}`;row.appendChild(f);setTimeout(()=>f.remove(),900);}
    if(board){const v=board.querySelector('.pbValue'),t0=performance.now();const tick=t=>{const q=Math.min(1,(t-t0)/450);v.textContent=Math.round(before+(after-before)*q).toLocaleString();if(q<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);
      const d=document.createElement('span');d.className='pbFloat';d.textContent=`+${after-before}`;board.appendChild(d);setTimeout(()=>d.remove(),1000);}
    feedback(`${u.name} LV ${p.upgrades[k]} · ${u.stat} ${stat} → ${stat+u.per} · 전투력 +${after-before}`,`[data-upgrade="${k}"]`);
  });
}
