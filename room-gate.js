// 방 사이 연출: 방을 넘어갈 때 나무 대문이 닫혔다 열리고, 지역이 바뀌면 문 위 현판에 지역 이름이 뜬다.
// 문이 닫혀 있는 동안(run.phase==='gap') 다음 방 모양이 깔린다. game.js가 매 프레임 gateTick(arena)를 부른다.
// 그림: assets/ui/gate-left.webp, gate-right.webp, gate-plate.webp (GPT 요청 16_방문_현판 → py tools/import_gate_art.py)
import {REGIONS,runRegion,NODES,RULES} from './run-map.js';
import {THEMES} from './stage-themes.js';

// 문이 닫혀야 하는 상태가 한 프레임만 풀렸다 다시 닫히는 경우(쉼터처럼 바로 지나가는 방)에
// 문이 달달 떨리지 않게, 열기는 OPEN_DELAY 동안 계속 '열어도 됨'일 때만 함. 닫힌 채면 글씨만 바꿈.
const OPEN_DELAY=250;
let shown=false,hideTimer=0,openSince=0,labelKey='',lastRun=null;
function gateLabel(el,r){
  const reg=runRegion(r),lift=reg!==r.region,key=r.room+'|'+r.door+'|'+r.rule+'|'+lift;if(key===labelKey)return;labelKey=key;
  el.dataset.mode=lift?'lift':'door';
  el.querySelector('b').textContent=lift?`${r.chapter!=null?'챕터 '+(r.chapter+1):'지역 '+(reg+1)} · ${THEMES[REGIONS[reg].theme].name}`:`방 ${r.room+1} / ${r.rooms}`;
  el.querySelector('small').textContent=lift?'다음 지역으로 가는 중':[NODES[r.door]&&r.door!=='fight'?NODES[r.door].name:'',r.rule?'이번 방 규칙 · '+RULES[r.rule].name:''].filter(Boolean).join(' · ');
}
// hold: 일시정지 중이면 true (문을 그대로 둠). 주막로 나가면 false라 문이 바로 열림
// 2026-11-28 사용자 요청: 방 사이 문 열림·닫힘 없앰 (맥이 끊김) → 카드 고르면 바로 다음 방. 다시 켜려면 GATE_ON=true
export const GATE_ON=false;
export function gateTick(arena,hold=false,now=performance.now()){
  const el=document.getElementById('roomGate'),r=arena.run;if(!el)return;
  if(!GATE_ON){if(!el.hidden)el.hidden=true;shown=false;return;}
  const want=!!r&&r.phase==='gap'&&arena.running&&!arena.finished;
  if(want){
    openSince=0;gateLabel(el,r);
    if(shown)return;shown=true;clearTimeout(hideTimer);
    // 게임을 막 시작했거나 이어할 때는 닫히는 장면 없이 '이미 닫힌 문'으로 시작 (싸움터가 보였다가 문이 닫히면 문이 달달 떨려 보임)
    const instant=lastRun!==r;lastRun=r;
    el.classList.toggle('noAnim',instant);el.hidden=false;el.classList.remove('open');void el.offsetWidth;el.classList.add('shut');
    if(instant){void el.offsetWidth;requestAnimationFrame(()=>el.classList.remove('noAnim'));}
    return;
  }
  if(!shown)return;
  // 일시정지 중엔 문을 그대로 두고, 진행 중이면 잠깐 기다렸다 엶
  if(r&&!arena.finished){if(!arena.running){if(hold)return;}else{if(!openSince){openSince=now;return;}if(now-openSince<OPEN_DELAY)return;}}
  shown=false;openSince=0;labelKey='';clearTimeout(hideTimer);
  el.classList.remove('shut');el.classList.add('open');
  hideTimer=setTimeout(()=>{if(!shown)el.hidden=true;},650);
}

// 정전 규칙: 화면을 어둡게 하고 내 검객 주변만 동그랗게 보이게 (매 프레임 위치 맞춤)
export function ruleHud(arena,renderer){
  const el=document.getElementById('blackout');if(!el)return;const r=arena.run,p=arena.fighters?.[0];
  const on=!!r&&r.rule==='blackout'&&r.phase==='fight'&&arena.running&&!arena.finished;
  if(el.hidden===on)el.hidden=!on;if(!on||!p)return;
  const pos=renderer.project(p.x,1,p.z);if(pos){el.style.setProperty('--bx',pos.x+'px');el.style.setProperty('--by',pos.y+'px');}
}
