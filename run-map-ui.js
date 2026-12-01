// 갈림길 지도 화면: 아래(방 1)에서 위(보스)로 올라가는 지도. 갈 수 있는 칸이 반짝이고, 누르면 아래에 설명 + '이 길로 출발'.
// 그림: assets/ui/map-<종류>.webp (없으면 문 그림 또는 글자로 대신 보임). 지도 자료는 arena.run.map (run-map.js buildRunMap)
import {NODES,RULES,REGIONS,runRegion,chDesc} from './run-map.js';
import {THEMES} from './stage-themes.js';

const GLYPH={fight:'⚔',bolt:'⛁',risk:'!',repair:'+',shop:'$',event:'?',hunt:'◆',elite:'★',boss:'☠'};
const ROW=58;

function box(){let el=document.getElementById('runMap');if(!el){el=document.createElement('section');el.id='runMap';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','갈림길 지도');(document.getElementById('app')||document.body).appendChild(el);}return el;}

// list = 고를 수 있는 다음 칸 번호들, onPick(번호) = 출발 버튼
export function openRunMap(arena,list,onPick){mapArena=arena;
  const r=arena.run,map=r.map,el=box(),W=Math.min(340,innerWidth-48),H=map.length*ROW;
  const xy=(c,i)=>[(i+1)/(map[c].length+1)*W,H-(c+.5)*ROW];
  let lines='';for(let c=0;c<map.length-1;c++)map[c].forEach((n,i)=>{const [x1,y1]=xy(c,i);for(const j of n.next){const [x2,y2]=xy(c+1,j),walked=c+1<r.room&&r.trail?.[c]===i&&r.trail?.[c+1]===j,open=c===r.room-1&&i===(r.pos||0);lines+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${walked?'walked':open?'open':''}"/>`;}});
  let nodes='';map.forEach((col,c)=>col.forEach((n,i)=>{const [x,y]=xy(c,i),state=c<r.room?(r.trail?.[c]===i?'done':'past'):c===r.room&&list.includes(i)?'choice':'future',door=['fight','bolt','risk','repair'].includes(n.k);
    nodes+=`<button class="mapNode k-${n.k} ${state}${n.rule?' ruled':''}" data-c="${c}" data-i="${i}" style="left:${x}px;top:${y}px;background-image:url(assets/ui/map-${n.k}.webp)" ${state==='choice'?'':'tabindex="-1"'}><span>${GLYPH[n.k]||''}</span>${n.rule?`<em>${RULES[n.rule].name}</em>`:''}</button>`;}));
  const regs=r.chapter!=null?`<i class="mapRegion" style="top:0px;height:${H}px"><b>챕터 ${r.chapter+1} · ${THEMES[REGIONS[runRegion(r)].theme].name}</b></i>`:REGIONS.map((g,k)=>{const y0=H-(k*2+2)*ROW;return `<i class="mapRegion" style="top:${y0}px;height:${ROW*2}px"><b>${THEMES[g.theme].name}</b></i>`;}).join('');
  el.innerHTML=`<header><span>방 ${r.room+1} / ${r.rooms} · ${THEMES[REGIONS[runRegion(r)].theme].name}</span><h2>다음 길을 고르세요</h2></header><div class="mapScroll"><div class="mapBoard" style="width:${W}px;height:${H}px">${regs}<svg width="${W}" height="${H}">${lines}</svg>${nodes}</div></div><footer><div class="mapInfo"><b></b><small></small><em></em></div><button class="mapGo">이 길로 출발</button></footer>`;
  let pick=list[0];
  const show=i=>{pick=i;const n=map[r.room][i];el.querySelectorAll('.mapNode.choice').forEach(b=>b.classList.toggle('sel',+b.dataset.i===i));
    el.querySelector('.mapInfo b').textContent=NODES[n.k].name;el.querySelector('.mapInfo small').textContent=chDesc(NODES[n.k].desc,arena);el.querySelector('.mapInfo em').textContent=n.rule?`작업 지시 · ${RULES[n.rule].name}: ${chDesc(RULES[n.rule].desc,arena)}`:'';
    const nx=n.next.map(j=>NODES[map[r.room+1]?.[j]?.k]?.name).filter(Boolean);if(nx.length)el.querySelector('.mapInfo small').textContent+=` → 다음: ${nx.join(' / ')}`;};
  el.querySelectorAll('.mapNode').forEach(b=>b.onclick=()=>{if(b.classList.contains('choice'))show(+b.dataset.i);else peek(el,map,+b.dataset.c,+b.dataset.i);});
  el.querySelector('.mapGo').onclick=()=>onPick(pick);
  show(pick);el.hidden=false;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
  const cur=el.querySelector('.mapNode.choice');const sc=el.querySelector('.mapScroll');if(cur&&sc)sc.scrollTop=Math.max(0,cur.offsetTop-sc.clientHeight*.6);
}
// 고를 수 없는 칸을 누르면 설명만 잠깐
let mapArena=null;   // 지금 지도를 연 판 (챕터별 설명용)
function peek(el,map,c,i){const arena=mapArena;const n=map[c][i];el.querySelector('.mapInfo b').textContent=`방 ${c+1} · ${NODES[n.k].name}`;el.querySelector('.mapInfo small').textContent=chDesc(NODES[n.k].desc,arena);el.querySelector('.mapInfo em').textContent=n.rule?`작업 지시 · ${RULES[n.rule].name}: ${chDesc(RULES[n.rule].desc,arena)}`:'';}

export function closeRunMap(){const el=document.getElementById('runMap');if(!el)return;el.classList.remove('show');el.classList.add('leave');setTimeout(()=>{el.hidden=true;el.classList.remove('leave');},320);}
