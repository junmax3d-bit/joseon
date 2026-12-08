import {TEST} from './test-mode.js';
// 이야기 화면: 컷 그림 + 아래 대화 창(한 글자씩). 화면을 누르면 다음 줄 → 다음 컷, 건너뛰기 버튼.
// 보스 카드: 챕터 처음 들어갈 때 보스 이름·한마디가 쾅 하고 나타났다가 저절로 닫힘(눌러도 닫힘).
import {STORY,BOSS_LINES,bossFace} from './story.js';

const TYPE_MS=32,BOSS_HOLD=1900;

export function createStory({root,play=()=>{}}){if(TEST.quiet)return {ready(){return Promise.resolve();},play(n,cb){if(cb)setTimeout(cb,0);},boss(c,go){if(go)setTimeout(go,0);},key(){return false},active:false};
  const view=document.createElement('section'),boss=document.createElement('section');
  view.id='storyView';view.hidden=true;view.setAttribute('role','dialog');view.setAttribute('aria-label','이야기');
  view.innerHTML='<div class="stArt"><img alt="" decoding="async"><img alt="" decoding="async"></div><i class="stFlash" aria-hidden="true"></i><i class="stGlow" aria-hidden="true"></i>'
    +'<span class="stPage" aria-hidden="true"></span><button class="stSkip" type="button">건너뛰기</button>'
    +'<div class="stBox" aria-live="polite"><i class="stFace" aria-hidden="true"></i><div class="stText"><b class="stWho"></b><p class="stLine"></p></div><small class="stNext">눌러서 계속</small></div>';
  boss.id='bossIntro';boss.hidden=true;boss.setAttribute('role','dialog');
  boss.innerHTML='<i class="biArt" aria-hidden="true"><i class="biFace"></i><i class="biEyes"></i></i><span class="biTag">BOSS</span><b class="biWho"></b><p class="biLine"></p>';
  root.append(view,boss);
  const q=(el,s)=>el.querySelector(s),imgs=[...view.querySelectorAll('.stArt img')];
  let cuts=[],ci=0,li=0,typing=0,full='',done=null,front=0,bossTimer=0,bossDone=null;

  function fx(kind){
    if(!kind)return;const el=kind==='flash'?q(view,'.stFlash'):kind==='glow'?q(view,'.stGlow'):view;
    const c=kind==='shake'?'shake':'on';el.classList.remove(c);void el.offsetWidth;el.classList.add(c);
  }
  function stopType(){clearInterval(typing);typing=0;}
  function finishTyping(){stopType();q(view,'.stLine').textContent=full;view.classList.add('done');}
  function sayLine(){
    const [who,line,opt]=cuts[ci].lines[li];full=line;
    view.dataset.who=who?'talk':'nar';q(view,'.stWho').textContent=who;q(view,'.stLine').textContent='';view.classList.remove('done');
    const box=q(view,'.stBox');box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop');
    if(opt?.sfx)play(opt.sfx);fx(opt?.fx);
    let i=0;stopType();typing=setInterval(()=>{i++;q(view,'.stLine').textContent=full.slice(0,i);if(i>=full.length)finishTyping();},TYPE_MS);
  }
  function showCut(){
    // 2026-12-05 사용자: 컷이 바뀔 때 검게 됐다가 다음 그림이 뜨던 것 → 옛 그림은 그대로 두고, 새 그림을 다 받은 뒤 그 위에 겹쳐 올림. 다 덮이면 옛 그림을 치움
    const c=cuts[ci],next=imgs[1-front],prev=imgs[front],first=!prev.getAttribute('src');
    next.classList.remove('show','kb');next.style.zIndex=2;prev.style.zIndex=1;next.classList.toggle('sq',!!c.square); // 정사각 그림(동료 합류 장면)은 안 잘리게 통째로
    if(first)next.style.transition='none';
    const live=()=>cuts[ci]===c&&imgs[front]===next;
    const reveal=()=>{if(!live())return;void next.offsetWidth;next.classList.add('show','kb');if(first){void next.offsetWidth;next.style.transition='';}
      setTimeout(()=>{if(live())prev.classList.remove('show','kb');},first?0:600);};
    next.src=c.art;front=1-front;
    if(next.complete&&next.naturalWidth)reveal();else{let go=false;const once=()=>{if(!go){go=true;reveal();}};(next.decode?next.decode():Promise.reject()).then(once,()=>{next.onload=once;next.onerror=once;if(next.complete)once();});setTimeout(once,2500);}
    const after=cuts[ci+1];if(after)new Image().src=after.art; // 다음 컷 미리 받기
    q(view,'.stPage').textContent=cuts.length>1?`${ci+1} / ${cuts.length}`:'';
    if(c.sfx)play(c.sfx);fx(c.fx);li=0;sayLine();
  }
  function close(){
    stopType();view.classList.remove('show');play('lootPick');
    setTimeout(()=>{view.hidden=true;imgs.forEach(i=>{i.classList.remove('show','kb');i.removeAttribute('src');});},320);
    const d=done;done=null;cuts=[];d?.();
  }
  function advance(){
    if(!cuts.length)return;if(typing){finishTyping();return;}
    if(li<cuts[ci].lines.length-1){li++;sayLine();return;}
    if(ci<cuts.length-1){ci++;showCut();return;}
    close();
  }
  view.addEventListener('click',e=>{if(e.target.closest('.stSkip'))return;advance();});
  q(view,'.stSkip').addEventListener('click',close);

  function closeBoss(){
    if(boss.hidden)return;clearTimeout(bossTimer);boss.classList.remove('show');boss.classList.add('out');
    setTimeout(()=>{boss.hidden=true;boss.classList.remove('out');},300);
    const d=bossDone;bossDone=null;d?.();
  }
  boss.addEventListener('click',closeBoss);

  return {
    // 첫 컷 그림을 미리 받아 둠 (2026-12-05: 시작 화면 → 검은 화면 → 그림 대신 바로 그림이 뜨게). 길어도 3초면 그냥 진행
    ready(kind){const c=STORY[kind]?.[0];if(!c)return Promise.resolve();const im=new Image();im.src=c.art;
      return Promise.race([(im.decode?im.decode():Promise.resolve()).catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);},
    // kind: 'intro' | 'ending'. 끝나거나 건너뛰면 onDone
    play(kind,onDone){
      const list=STORY[kind];if(!list){onDone?.();return;}
      for(const c of list)new Image().src=c.art;cuts=list;ci=0;done=onDone;front=0;view.hidden=false;void view.offsetWidth;view.classList.add('show');showCut();
    },
    // 챕터 ch(0부터) 보스 한마디
    boss(ch,onDone){
      const b=BOSS_LINES[ch];if(!b){onDone?.();return;}
      bossDone=onDone;q(boss,'.biArt').style.backgroundImage=`url(assets/ui/chapter-${ch+1}.webp)`;q(boss,'.biFace').style.backgroundImage=`url(${bossFace(b)})`;boss.style.setProperty('--bg',b.glow);
      q(boss,'.biWho').textContent=b.who;q(boss,'.biLine').textContent=b.line;
      boss.hidden=false;void boss.offsetWidth;boss.classList.add('show');play('bossMove');setTimeout(()=>{if(!boss.hidden)play('bossRage');},420);
      clearTimeout(bossTimer);bossTimer=setTimeout(closeBoss,BOSS_HOLD+b.line.length*45);
    },
    get open(){return !view.hidden||!boss.hidden;},
    key(e){
      if(!boss.hidden&&['Enter',' ','j','Escape'].includes(e.key)){closeBoss();return true;}
      if(view.hidden)return false;
      if(e.key==='Escape'){close();return true;}
      if(['Enter',' ','j'].includes(e.key)){advance();return true;}
      return false;
    },
  };
}
