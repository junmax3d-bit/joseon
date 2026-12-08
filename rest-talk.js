// 보상 방(쉼터·주막 장터·수상한 방): 카드 → 대화 → 받기
// 방에 들어가면 화면 가운데에 그 방 주인 카드가 뒤집히며 나타나고(눌러서 이야기하기),
// 카드를 누르면 아래에 대화 창이 열려 한 글자씩 말하고, 노란 버튼을 누르면 run.js talkRest()로
// 보상(치료·상점 창·거래 창·희귀 카드)이 열린다. 대화 중에는 게임이 멈춘다(onOpen/onClose).
import {talkRest,REPAIR_SHOW} from './run.js';
import {ART39} from './run-cards.js';
import {REPAIR_HEAL,REPAIR_BOLTS} from './run-map.js';

const TALK={
  repair:{who:'약초꾼',tag:'쉼터',art:'assets/ui/mechanic.webp',frame:'door',
    line:'어이쿠, 많이 다쳤네! 잠깐 앉아 봐. 약초 발라 줄게.',gain:`체력 +${REPAIR_HEAL}% · 엽전 +${REPAIR_BOLTS}`,btn:'치료 받기'},
  shop:{who:'보부상',tag:'주막 장터',art:'assets/ui/merchant.webp',frame:'deal',
    line:'쉿… 좋은 물건이 들어왔어. 엽전만 있으면 다 네 거야.',gain:'이번 판에 주운 엽전으로 사요',btn:'물건 보기'},
  deal:{who:'도깨비',tag:'수상한 방',art:ART39.dokkaebi||'assets/ui/merchant.webp',frame:'deal',
    line:'흐흐… 네 걸 조금만 내놓으면, 훨씬 센 걸 줄게.',gain:'무언가를 내주고 더 센 걸 받아요',btn:'거래 보기'},
  chest:{who:'낡은 보물 상자',tag:'보물 방',art:'assets/cards/chest.webp',frame:'epic',
    line:'덜컥… 덜컥… 낡은 궤짝 틈으로 금빛이 새어 나온다.',gain:'희귀 카드 하나를 골라요',btn:'상자 열기'},
};
const TYPE_MS=28;

export function createRestTalk({root,onOpen,onClose,play=()=>{}}){
  const card=document.createElement('button'),talk=document.createElement('section');
  card.id='restCard';card.hidden=true;
  card.innerHTML='<i class="rcArt" aria-hidden="true"></i><b class="rcTag"></b><span class="rcWho"></span><small>눌러서 이야기하기</small>';
  talk.id='restTalk';talk.hidden=true;talk.setAttribute('role','dialog');
  talk.innerHTML='<div class="rtBox"><i class="rtFace" aria-hidden="true"></i><div class="rtText"><b class="rtWho"></b><p class="rtLine"></p><small class="rtGain"></small></div></div><button class="rtGo"></button>';
  const fix=document.createElement('section');fix.id='repairShow';fix.hidden=true;fix.setAttribute('role','status');
  fix.innerHTML='<i class="rsFace" aria-hidden="true"></i><b class="rsTitle">치료 중…</b><div class="rsBar"><i></i></div><small class="rsGain"></small>';
  root.append(card,talk,fix);
  const q=(el,s)=>el.querySelector(s);
  let state='',arena=null,typing=0,full='';

  function hideAll(){clearInterval(typing);typing=0;card.hidden=talk.hidden=true;card.classList.remove('show');talk.classList.remove('show','done');if(state==='talk')onClose();state='';}
  function showCard(kind){
    const t=TALK[kind]||TALK.chest;state='card';card.dataset.frame=t.frame;
    q(card,'.rcArt').style.backgroundImage=`url(${t.art})`;q(card,'.rcTag').textContent=t.tag;q(card,'.rcWho').textContent=t.who;
    card.setAttribute('aria-label',`${t.who} — 눌러서 이야기하기`);card.hidden=false;void card.offsetWidth;card.classList.add('show');
  }
  function finishTyping(){clearInterval(typing);typing=0;q(talk,'.rtLine').textContent=full;talk.classList.add('done');}
  function openTalk(){
    const t=TALK[arena?.run?.restKind]||TALK.chest;state='talk';onOpen();play('selectDevice');
    card.classList.remove('show');card.classList.add('picked');setTimeout(()=>{card.hidden=true;card.classList.remove('picked');},260);
    talk.dataset.frame=t.frame;q(talk,'.rtFace').style.backgroundImage=`url(${t.art})`;q(talk,'.rtWho').textContent=t.who;
    q(talk,'.rtGain').textContent=t.gain;q(talk,'.rtGo').textContent=t.btn;full=t.line;q(talk,'.rtLine').textContent='';
    talk.classList.remove('done');talk.hidden=false;void talk.offsetWidth;talk.classList.add('show');
    let i=0;clearInterval(typing);typing=setInterval(()=>{i++;q(talk,'.rtLine').textContent=full.slice(0,i);if(i>=full.length)finishTyping();},TYPE_MS);
  }
  function accept(){
    if(state!=='talk')return;if(typing){finishTyping();return;}
    const a=arena;hideAll();if(a)talkRest(a);
  }
  card.addEventListener('click',()=>{if(state==='card')openTalk();});
  q(talk,'.rtBox').addEventListener('click',()=>{if(typing)finishTyping();});
  q(talk,'.rtGo').addEventListener('click',accept);

  // 치료 장면 패널: 쉼터에서 '치료 받기'를 누른 뒤 ~ 다음 방으로 넘어가기 전까지
  function repairPanel(a){const R=a?.run,on=!!(R&&R.phase==='rest'&&!R.restWait&&R.restKind==='repair'&&a.running);
    if(!on){if(!fix.hidden){fix.hidden=true;fix.classList.remove('show','done');}return;}
    if(fix.hidden){fix.hidden=false;q(fix,'.rsGain').textContent=TALK.repair.gain;void fix.offsetWidth;fix.classList.add('show');}
    const k=Math.max(0,Math.min(1,1-(R.repairT||0)/REPAIR_SHOW)),done=!(R.repairT>0);q(fix,'.rsBar i').style.width=(k*100).toFixed(1)+'%';
    if(done&&!fix.classList.contains('done')){fix.classList.add('done');q(fix,'.rsTitle').textContent='치료 완료!';}else if(!done&&fix.classList.contains('done')){fix.classList.remove('done');q(fix,'.rsTitle').textContent='치료 중…';}}
  return {
    // 매 화면마다: 보상 방에서 보상을 기다리는 동안만 카드를 보여 줌. blocked = 다른 창·일시정지·튜토리얼 등
    tick(a,blocked){
      repairPanel(a);
      arena=a;const R=a?.run,want=!!(R&&R.phase==='rest'&&R.restWait&&a.running&&!a.finished);
      if(!want){if(state)hideAll();return;}
      if(state==='talk')return;
      if(blocked){if(state==='card'){card.hidden=true;card.classList.remove('show');state='';}return;}
      if(!state)showCard(R.restKind);
    },
    get open(){return state==='talk';},
    key(e){if(state==='talk'&&(e.key==='Enter'||e.key===' '||e.key==='j')){accept();return true;}if(state==='card'&&(e.key==='Enter'||e.key===' ')){openTalk();return true;}return false;},
  };
}
