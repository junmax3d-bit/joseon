import {TEST} from './test-mode.js';
import {spawnAt} from './horde.js';
// 첫 판 연습 방: 게임을 처음 하는 사람에게 방 1을 '연습'으로 바꿔 한 가지씩 직접 해 보게 한다.
// 주변을 어둡게 하고 지금 누를 곳(조이스틱·대시 버튼·칼바람 스위치·위 막대)만 밝게 비춘다.
// 적은 단계마다 조금씩만 나오고(0 → 1 → 3 → 6대), 연습 중엔 거의 공격하지 않는다.
// 순서: 움직이기 → 저절로 베기(다가가기) → 대시 베기 → 칼바람 스위치 → 방 깨기
// (들어가자마자 적이 몰려와 사용법을 모르겠다는 의견)
// 다 끝내면 이 기기에 기억 → 다음 판부터는 보통 방 1. '안내 다시 보기'로 다시 볼 수 있다.
const KEY='rivet-first-lesson-v1';
// 2026-12-04 사용자 요청: 게임 들어갈 때 나오는 연습(움직여라 …)은 없앰. 다시 켜려면 true
export const LESSON_ON=false;
export const LESSON_TOTAL=6;   // 연습 방에서 벨 좀비 수 (보통 방 1은 8대)
export const LESSON_STEPS=[
  {id:'move',cap:0,target:'#joystick',title:'움직이기',l1:'왼쪽 원을 밀어요',l2:'',
    done:s=>s.moved>=.6},
  // 베기 버튼은 없앰(2026-11-28): 좀비가 칼 닿는 거리에 오면 저절로 베기 (자동 추격은 2026-12-03에 끔 — 직접 다가가야 함)
  {id:'dash',cap:1,world:'me',title:'다가가서 베기',l1:'좀비 곁으로 가면 저절로 베요',l2:'',
    done:s=>s.kills>=1},
  {id:'combo',cap:3,target:'#dodge',title:'대시 베기',l1:'누르면 달려가며 베요',l2:'',
    done:s=>s.kills>=3},
  {id:'saw',cap:LESSON_TOTAL,world:'switch',title:'칼바람 스위치',l1:'빛나는 스위치를 밟아요',l2:'',
    done:s=>s.saw||s.kills>=LESSON_TOTAL||s.t>6,skip:a=>!a.run?.room3d?.switches?.length},
  {id:'clear',cap:LESSON_TOTAL,target:'#bossBar',title:'방 깨기',l1:'좀비를 다 베면 끝!',l2:'',
    done:s=>s.t>1.5,light:true},
];
const load=()=>{try{return localStorage.getItem(KEY);}catch{return null;}};
const store=v=>{try{v==null?localStorage.removeItem(KEY):localStorage.setItem(KEY,v);}catch{}};

// 이 판을 연습 방으로 할까: 연습을 끝낸 적 없고, (처음 하는 사람이거나 '안내 다시 보기'를 눌렀을 때)
export function wantsLesson(state,bestRun){return state!=='done'&&(state==='again'||!(bestRun>0));}

export function createFirstLesson(root,{onStep}={}){if(TEST.quiet)return {tick(){},reset(){},active:false};
  let on=false,step=-1,s={},praise=0;
  const dim=document.createElement('div');dim.id='firstLesson';dim.hidden=true;
  dim.innerHTML='<i class="flShade" aria-hidden="true"></i><i class="flRing" aria-hidden="true"></i><section class="flCard" role="status" aria-live="polite"><small class="flTag"></small><b class="flName"></b><p class="flL1"></p><p class="flL2"></p><span class="flDots" aria-hidden="true"></span></section><b class="flGood" aria-hidden="true">잘했어요!</b>';
  root.append(dim);
  const steps=a=>LESSON_STEPS.filter(st=>!st.skip?.(a));
  function spot(a,renderer,st){const R=root.getBoundingClientRect();let x,y,r=64;
    if(st.world==='me'){const me=a.fighters?.[0];if(!me)return false;const p=renderer.project(me.x,1,me.z);if(!p)return false;const c=renderer.canvas.getBoundingClientRect();x=p.x+c.left-R.left;y=p.y+c.top-R.top;r=52;}
    else if(st.world==='switch'){const sw=a.run?.room3d?.switches?.[0];if(!sw)return false;const p=renderer.project(sw.x,.2,sw.z);if(!p)return false;const c=renderer.canvas.getBoundingClientRect();x=p.x+c.left-R.left;y=p.y+c.top-R.top;r=58;}
    else{const el=document.querySelector(st.target);if(!el||el.hidden||!el.getClientRects().length)return false;const b=el.getBoundingClientRect();x=b.left+b.width/2-R.left;y=b.top+b.height/2-R.top;r=Math.max(34,Math.max(b.width,b.height)/2+14);}
    // 내 검객도 같이 밝게 (어디 있는지 보이게)
    const me=a.fighters?.[0];if(me){const p=renderer.project(me.x,1,me.z);if(p){const c=renderer.canvas.getBoundingClientRect();dim.style.setProperty('--px',p.x+c.left-R.left+'px');dim.style.setProperty('--py',p.y+c.top-R.top+'px');}}
    dim.style.setProperty('--fx',x+'px');dim.style.setProperty('--fy',y+'px');dim.style.setProperty('--fr',r+'px');
    dim.classList.toggle('low',y<R.height*.45);return true;}
  function show(a,renderer,i){const list=steps(a);step=i;s.t=0;const st=list[i];if(!st){finish(a);return;}
    const h=a.horde,r=a.run;h.goal=r.start+st.cap;if(st.id==='clear')r.hold=false;
    dim.dataset.step=st.id;dim.classList.toggle('light',!!st.light);
    dim.querySelector('.flTag').textContent=`연습 ${i+1} / ${list.length}`;dim.querySelector('.flName').textContent=st.title;
    dim.querySelector('.flL1').textContent=st.l1;dim.querySelector('.flL2').textContent=st.l2;
    dim.querySelector('.flDots').innerHTML=list.map((_,k)=>`<i class="${k<i?'done':k===i?'now':''}"></i>`).join('');
    spot(a,renderer,st);dim.hidden=false;dim.classList.remove('show');void dim.offsetWidth;dim.classList.add('show');onStep?.(st.id,i);}
  function finish(a){on=false;step=-1;store('done');if(a?.run){a.run.hold=false;a.run.lesson=false;}dim.classList.remove('show');setTimeout(()=>{if(!on)dim.hidden=true;},260);onStep?.('end',-1);}
  function good(){praise=.9;const g=dim.querySelector('.flGood');g.classList.remove('pop');void g.offsetWidth;g.classList.add('pop');}

  return {
    get active(){return on;},
    // 지금 대시 버튼을 막아야 하나 (움직이기 단계에선 조이스틱만)
    get blockAttack(){return on&&step===0;},
    // 매 화면. view = {moving, blocked, bestRun}
    tick(a,renderer,dt,view){
      if(on&&(!a?.run||!a.running&&!view.blocked)){on=false;step=-1;dim.hidden=true;dim.classList.remove('show');return;}   // 판이 끝남(쓰러짐·그만둠): 다음 판에 처음부터
      if(!on){
        if(!a?.run||!a.running||a.run.room!==0||a.run.phase!=='fight'||a.run.lessonSeen)return;
        a.run.lessonSeen=true;if(!LESSON_ON||!wantsLesson(load(),view.bestRun))return;
        // 연습 방 시작: 적 목록을 비우고(보통 좀비만) 단계마다 정해진 수만 나오게
        on=true;s={moved:0,kills:0,saw:false,t:0};const r=a.run,h=a.horde;r.hold=true;r.lesson=true;h.queue=[];r.need=LESSON_TOTAL;h.maxAlive=3;
        show(a,renderer,0);return;}
      if(a.run.phase!=='fight'){finish(a);return;}   // 방이 깨짐 → 연습 끝
      if(view.blocked){dim.style.visibility='hidden';return;}dim.style.visibility='';
      const list=steps(a),st=list[step];if(!st){finish(a);return;}
      s.t+=dt;if(view.moving)s.moved+=dt;s.kills=Math.max(0,a.horde.kills-a.run.start);
      for(const e of a.events)if(e.type==='sawSwitch')s.saw=true;
      // 연습 중 적은 거의 공격하지 않음 (마지막 '방 깨기'부터는 보통처럼)
      if(st.id!=='clear')for(const g of a.horde.grunts)if(!g.dead){g.cool=Math.max(g.cool||0,st.id==='saw'?.6:1.2);g.windup=0;g.aim=0;}
      if(praise>0)praise-=dt;
      if(!spot(a,renderer,st)&&st.world)s.t+=dt;   // 스위치가 화면 밖이면 그냥 넘어가게 빨리 셈
      if(st.done(s)){if(step<list.length-1)good();show(a,renderer,step+1);}
    },
    // '안내 다시 보기': 다음 판에 연습 방을 다시
    reset(){store('again');},
  };
}

// ── 2026-12-24 첫 5분: 글 없이 손짓만. 처음 두 판에서 가만히 있으면 화면 아래에 손가락이 끄는 시늉을 보여 주고,
//    첫 방에서는 좀비가 먼저 다가옴(가만히 있으면 게임이 멈춘 것처럼 보이던 것). 방에서 벨 좀비 수는 그대로
export const IDLE_HELP={runs:2,show:2.5,come:4.5,again:5,n:3,far:6.5};
let idleT=0,comeT=0;
export function idleHelp(a,dt,{on,runs,moving}){
  let el=document.getElementById('moveHand');
  if(!on||runs>=IDLE_HELP.runs||moving||a.ink?.mode){idleT=0;comeT=0;if(el&&!el.hidden)el.hidden=true;return;}
  idleT+=dt;comeT+=dt;
  if(idleT>IDLE_HELP.show){if(!el){el=document.createElement('div');el.id='moveHand';el.setAttribute('aria-hidden','true');el.innerHTML='<i></i><b></b>';(document.getElementById('app')||document.body).append(el);}el.hidden=false;}
  const h=a.horde,p=a.fighters[0];
  if(a.run?.room===0&&a.run.phase==='fight'&&comeT>IDLE_HELP.come&&h?.queue?.length&&!h.grunts.some(g=>!g.dead&&!g.nest&&Math.hypot(g.x-p.x,g.z-p.z)<9)){
    comeT=IDLE_HELP.come-IDLE_HELP.again;const zs=a.layout?.zScale||1;
    for(let i=0;i<IDLE_HELP.n;i++){const q=h.queue.indexOf('grunt');if(q<0)break;h.queue.splice(q,1);spawnAt(a,'grunt',p.x-IDLE_HELP.far,Math.max(-4.4*zs,Math.min(4.4*zs,p.z+(i-1)*1.8)));}
  }
}
