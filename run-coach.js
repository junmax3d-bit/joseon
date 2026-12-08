import {TEST} from './test-mode.js';
// 도전(방 10개) 안내: 첫 판들을 진짜로 플레이하면서, 처음 마주치는 순간마다 말풍선으로 한 번씩 알려 준다.
// (예전 튜토리얼은 옛 4인 난투 규칙 — 기운 구슬 빼앗기·3번째 강타 — 을 가르쳐서 지금 게임과 맞지 않았음)
// 말풍선은 해당 버튼·표시 위에 뜨고 그 버튼이 깜빡인다. 게임은 멈추지 않는다. 다 본 안내는 이 기기에 기억.
// 순서: 이동 → 대시 베기 → 방 깨기 → 카드 고르기 → 문 고르기 → 기운 구슬 → 각성 → 보스
const KEY='rivet-run-coach-v1';
const SHOW_MAX=4;   // 말풍선은 길어도 4초 (2026-11-29 글·시간 짧게). 그동안 안 따라 해도 '본 것'으로 치고 사라짐 (카드·문 고르기 말풍선은 고를 때까지)
// 2026-12-04 사용자 요청: 처음 들어갈 때 뜨는 움직이기·대시 베기·방 깨기 말풍선은 없앰 (카드·동료·유물 안내는 그대로)
const COACH_OFF=new Set(['move','dash','clear']);
export const COACH_STEPS=[
  {id:'move',target:'#joystick',title:'움직이기',text:'왼쪽 원을 밀어요',
    when:a=>a.run?.phase==='fight'&&a.run.lessonSeen&&!a.run.lesson,done:(a,s)=>s.moved>.8},   // 싸움 연습 방이 뜰 판이면 겹치지 않게 기다림
  {id:'dash',target:'#dodge',title:'대시 베기',text:'누르면 달려가며 베요',
    when:a=>a.horde?.grunts?.some(g=>!g.dead&&g.landed),done:(a,s)=>s.dashes>=2},
  {id:'clear',target:'#bossBar',title:'방 깨기',text:'좀비를 다 베면 끝!',
    when:(a,s)=>s.dashes>=2,done:(a,s)=>s.kills>=4&&s.t>3||s.cleared},
  {id:'card',target:'#perkPick .perkCards',title:'강화 카드',text:'하나 골라요 · 같은 카드는 별이 올라요',
    when:(a,s)=>s.perkOpen&&s.mode==='perk',done:(a,s)=>!s.perkOpen,place:'over'},
  // 합체·문·길·칼바람 말풍선은 뺌 (2026-11-29 사용자: 설명은 중요한 것만)
  // 동료 (2026-12-03 사용자 「기능을 유저가 잘 알아보고 쓰게」)
  {id:'ally',target:'#allyHud',title:'동료가 생겼어요',text:'다음 방에도 따라와요 · 오른쪽 체력이 0이 되면 쓰러져요',
    when:a=>a.revAllies?.length>0&&a.run?.phase==='fight',done:(a,s)=>s.t>4},
  {id:'allyCard',target:'#perkPick .perkCards',title:'동료 카드',text:'청록 카드는 데리고 있는 동료를 강하게 해요',
    when:(a,s)=>s.perkOpen&&s.mode==='perk'&&(a.perkPending||[]).some(k=>String(k).startsWith('ally')),done:(a,s)=>!s.perkOpen,place:'over'},
  {id:'relic',target:'#perkPick .perkCards',title:'유물',text:'보라 카드는 유물 · 이번 도전 내내 효과가 남아요',
    when:(a,s)=>s.perkOpen&&s.mode==='perk'&&(a.perkPending||[]).some(k=>String(k).startsWith('relic')),done:(a,s)=>!s.perkOpen,place:'over'},
  {id:'deal',target:'#perkPick .perkCards',title:'도깨비 거래',text:'－를 내주고 ＋를 받아요 · 싫으면 그냥 지나가요',
    when:(a,s)=>s.perkOpen&&s.mode==='deal',done:(a,s)=>!s.perkOpen,place:'over'},
  {id:'boss',target:'#bossBar',title:'보스',text:'붉은 곳은 피하고 반격!',
    when:a=>a.fighters?.some(f=>f.boss&&f.respawn<=0),done:(a,s)=>s.t>6},
].filter(s=>!COACH_OFF.has(s.id));

const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{return {};}};
const store=v=>{try{localStorage.setItem(KEY,JSON.stringify(v));}catch{}};

export function createRunCoach({root}){if(TEST.quiet)return {tick(){},restart(){},markSeen(){},active:false};
  let seen=load(),cur=null,curEl=null,s={};
  const box=document.createElement('div');box.id='runCoach';box.hidden=true;box.setAttribute('role','status');box.setAttribute('aria-live','polite');
  box.innerHTML='<b class="rcTitle"></b><p class="rcText"></p><button class="rcOff">안내 끄기</button><i class="rcArrow" aria-hidden="true"></i>';
  root.append(box);
  box.querySelector('.rcOff').onclick=e=>{e.stopPropagation();for(const st of COACH_STEPS)seen[st.id]=1;seen.off=1;store(seen);hide();};
  const reset=()=>{s={moved:0,dashes:0,kills:0,t:0};};reset();
  function hide(){box.hidden=true;box.classList.remove('show');curEl?.classList.remove('coachTarget');cur=curEl=null;}
  let placedAt=0;
  function place(){
    const el=document.querySelector(cur.target);if(!el||!el.getClientRects().length){box.style.visibility='hidden';return;}
    box.style.visibility='';const r=el.getBoundingClientRect(),R=root.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
    let x=r.left+r.width/2-R.left-w/2,y,below=false;x=Math.max(10,Math.min(R.width-w-10,x));
    if(cur.place==='over')y=Math.max(10,r.top-R.top-h-12);
    else if(r.top-R.top>h+24)y=r.top-R.top-h-14;else{y=r.bottom-R.top+14;below=true;}
    box.style.left=x+'px';box.style.top=y+'px';box.classList.toggle('below',below);
    box.style.setProperty('--ax',Math.max(14,Math.min(w-14,r.left+r.width/2-R.left-x))+'px');
    if(curEl!==el){curEl?.classList.remove('coachTarget');curEl=el;el.classList.add('coachTarget');}
  }
  function show(st){cur=st;s.t=0;box.querySelector('.rcTitle').textContent=st.title;box.querySelector('.rcText').textContent=st.text;box.hidden=false;place();void box.offsetWidth;box.classList.add('show');}

  return {
    // 매 화면마다. view = {perkOpen, mode(perk·door·shop·deal), blocked, moving(조이스틱·방향키를 미는 중)}
    tick(a,dt,view){
      if(seen.off||!a?.run||!a.running&&!view.perkOpen){if(cur)hide();if(!a?.run)reset();return;}
      s.perkOpen=view.perkOpen;s.mode=view.mode;if(!view.blocked)s.t+=dt;   // 멈춘 동안은 시간 안 셈
      const mp=document.getElementById('runMap');s.map=!!mp&&!mp.hidden&&view.perkOpen;
      if(view.moving&&!view.perkOpen)s.moved+=dt; // 직접 민 시간(초) — 떨어지며 밀린 움직임은 안 셈
      for(const e of a.events){if(e.owner!==0&&e.owner!==undefined)continue;
        if(e.type==='dashStart'||e.type==='lunge')s.dashes++;
        if(e.type==='runRoomClear')s.cleared=true;if(e.type==='runCoreDrop')s.coreSeen=true;
        if(e.type==='runCore'){s.cores=e.n||1;if(e.n>=3)s.coreFull=true;}if(e.type==='overload')s.overloaded=true;if(e.type==='sawSwitch')s.sawUsed=true;}
      s.kills=Math.max(0,(a.horde?.kills||0)-(a.run.start||0)); // 이번 방에서 벤 좀비 (위 막대와 같은 숫자)
      // 방을 넘어가는 문이 닫혀 있는 동안엔 말풍선을 치움 (다 못 본 안내는 다음 방에서 다시)
      const gate=document.getElementById('roomGate');if(gate&&!gate.hidden&&!view.perkOpen){if(cur)hide();return;}
      if(cur){if(cur.done(a,s)||!s.perkOpen&&s.t>SHOW_MAX){seen[cur.id]=1;store(seen);hide();}else if(view.blocked&&cur.place!=='over')box.style.visibility='hidden';else{const now=performance.now();if(now-placedAt>250||box.style.visibility==='hidden'){placedAt=now;place();}}return;}/* 2026-12-06 최적화: 말풍선 위치를 매 프레임 재면 화면 배치를 다시 계산함 → 0.25초마다 */
      if(view.blocked&&!view.perkOpen)return;
      const next=COACH_STEPS.find(st=>!seen[st.id]&&st.when(a,s));if(next)show(next);
    },
    // '?' 버튼·일시정지의 '규칙 다시 배우기': 안내를 처음부터 다시
    restart(){seen={};store(seen);hide();reset();},
    // 첫 판 연습 방이 이미 가르친 것은 말풍선으로 또 안 띄움
    markSeen(ids){for(const id of ids)seen[id]=1;store(seen);if(cur&&ids.includes(cur.id))hide();},
    get active(){return !!cur;},
  };
}
