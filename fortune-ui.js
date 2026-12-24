// 점괘판 화면 (규칙은 fortune.js). 정예 방을 깨면 뜬다.
// 방울 줄 당기기 → 칸 3개가 돌아감 → 화면을 누를 때마다 왼쪽 칸부터 하나씩 '탁' 멈춤.
// 여의주가 가운데 줄에 올 때 누르면 맞힘 (한 칸 일찍 눌러도 여의주 쪽으로 미끄러져 줌).
// 5초 동안 안 누르면 저절로 멈춤. 다 멈추면 결과 → (줄이 더 있으면) 한 번 더 → 받기.
// 게임은 이 창이 떠 있는 동안 멈춤 (game.js가 perkOpen처럼 다룸). 리벳 아레나 slot-ui.js를 조선판으로 옮김.
import {FORT,FORT_STRIP,FORT_NAME,stopIndex,fortunePull,fortuneFinish} from './fortune.js';

// 무늬 그림: GPT 지시서 19 그림 (2026-11-29 넣음). 파일 개수 한도 때문에 jangseung.js 의 ART19_20 에 글자로 들어 있음
// (tools/import_fortune_jang.py). 무늬 5개 + 점괘틀(frame) + 방울 줄(bell). 없으면 예전 임시 그림.
import {ART19_20} from './jangseung.js';
const FORT_ART_READY=!!ART19_20.orb;
const TEMP_ART={orb:'assets/cards/jackpot.webp',book:'assets/cards/blade.webp',ink:'assets/ui/ink-drop.webp',soul:'assets/ui/rec-bolts.webp',herb:'assets/ui/stat-heal.webp'};
export const FORT_ART=s=>FORT_ART_READY?ART19_20[s]:TEMP_ART[s];
const N=FORT_STRIP.length,STOP_TIME=.22;

export function createFortuneUi(root,{effect=()=>{},onOpen=()=>{},onClose=()=>{}}={}){
 let el=null,a=null,S=null,reels=[],phase='idle',idle=0,raf=0,last=0;
 const fx=type=>effect({type,owner:0});
 function build(){
  el=document.createElement('section');el.id='fortuneBox';el.setAttribute('role','dialog');el.setAttribute('aria-label','점괘판');el.hidden=true;
  el.classList.toggle('art',FORT_ART_READY);if(FORT_ART_READY){el.style.setProperty('--fFrame',`url(${new URL(ART19_20.frame,document.baseURI)})`);el.style.setProperty('--fBellArt',`url(${new URL(ART19_20.bell,document.baseURI)})`);}
  const strip=[...FORT_STRIP,...FORT_STRIP,...FORT_STRIP].map(s=>`<i class="fSym s-${s}"><img src="${FORT_ART(s)}" alt="${FORT_NAME[s]}" draggable="false"></i>`).join('');
  el.innerHTML=`<div class="fPanel"><div class="fHead"><b>점괘판</b><small class="fPulls"></small></div>
   <div class="fBody"><div class="fFrame"><div class="fReels">${[0,1,2].map(i=>`<div class="fReel" data-reel="${i}"><div class="fStrip">${strip}</div></div>`).join('')}<i class="fLine" aria-hidden="true"></i></div></div>
   <div class="fBell" aria-hidden="true"><i class="fRope"></i><i class="fBall"></i></div></div>
   <div class="fResult" aria-live="polite"><b></b><small></small></div>
   <button class="fGo"></button><small class="fHelp">여의주가 가운데 줄에 올 때 눌러요!</small></div>`;
  el.addEventListener('pointerdown',e=>{if(!el.classList.contains('show'))return;e.preventDefault();e.stopPropagation();press(e.target.closest('.fGo,.fBell'));});
  root.appendChild(el);}
 function setBtn(txt,cls){const b=el.querySelector('.fGo');b.textContent=txt;b.className='fGo'+(cls?' '+cls:'');}
 function pullsText(){const left=S.pulls-S.done;el.querySelector('.fPulls').textContent=`방울 줄 ${left}번`+(S.pulls>1?' · 안 맞고 깬 보너스 +1':'');}
 function draw(){const c=el.querySelector('.fSym')?.offsetHeight||64;
  reels.forEach((r,i)=>{const p=N+((r.pos%N)+N)%N;el.querySelectorAll('.fStrip')[i].style.transform=`translateY(${-(p-1)*c}px)`;});}
 function show(arena){a=arena;S=arena.fortunePending;if(!el)build();
  reels=[0,1,2].map(i=>({pos:Math.floor(Math.random()*N),spd:FORT.speed[i],state:'idle',idx:0,from:0,to:0,t:0}));
  phase='ready';el.classList.remove('win','jackpot','miss');el.querySelector('.fResult').className='fResult';
  for(const s of el.querySelectorAll('.fSym'))s.classList.remove('hit');
  pullsText();setBtn('방울 줄 당기기!','pull');el.hidden=false;requestAnimationFrame(()=>{el.classList.add('show');draw();});
  fx('runSlot');onOpen();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);}
 function hide(){if(!el||el.hidden)return;el.classList.remove('show');cancelAnimationFrame(raf);phase='idle';setTimeout(()=>{if(!el.classList.contains('show'))el.hidden=true;},220);onClose();}
 function press(onBtn){
  if(phase==='ready'){start();return;}
  if(phase==='spin'){stopNext();return;}
  if(phase==='result'&&onBtn){if(S.done<S.pulls)show(a);else{fortuneFinish(a);fx('perkPick');hide();}}}
 function start(){phase='spin';idle=0;for(const r of reels)r.state='spin';setBtn('멈춰!','stop');fx('slotLever');
  const b=el.querySelector('.fBell');b.classList.remove('pulled');void b.offsetWidth;b.classList.add('pulled');el.querySelector('.fResult').className='fResult';}
 function stopNext(){const r=reels.find(x=>x.state==='spin');if(!r)return;idle=0;
  r.idx=stopIndex(r.pos);let d=((r.idx-r.pos)%N+N)%N;if(d>N-.6)d-=N;   // 이미 반 칸 지나쳤으면 살짝 되돌아감
  r.state='stop';r.from=r.pos;r.to=r.pos+d;r.t=0;fx('slotStop');
  const reelEl=el.querySelectorAll('.fReel')[reels.indexOf(r)];reelEl.classList.remove('thunk');void reelEl.offsetWidth;reelEl.classList.add('thunk');
  if(!reels.some(x=>x.state==='spin'))setBtn('…','wait');}
 function loop(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;
  if(phase==='spin'){idle+=dt;if(idle>=FORT.autoStop)stopNext();}
  for(const r of reels){
   if(r.state==='spin'){const before=Math.floor(r.pos);r.pos+=r.spd*dt;if(r===reels.find(x=>x.state==='spin')&&Math.floor(r.pos)!==before&&Math.floor(r.pos)%2===0)fx('slotTick');}
   else if(r.state==='stop'){r.t=Math.min(1,r.t+dt/STOP_TIME);const k=r.t,e=1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2);r.pos=r.from+(r.to-r.from)*e;if(r.t>=1){r.pos=r.to;r.state='done';}}}
  draw();
  if(phase==='spin'&&reels.every(r=>r.state==='done'))result();
  if(phase!=='idle')raf=requestAnimationFrame(loop);}
 function result(){phase='result';const syms=reels.map(r=>FORT_STRIP[r.idx]);const res=fortunePull(a,syms);
  reels.forEach((r,i)=>{if(res.sym&&syms[i]===res.sym)el.querySelectorAll('.fReel')[i].querySelectorAll('.fSym')[N+r.idx].classList.add('hit');});
  const box=el.querySelector('.fResult');box.querySelector('b').textContent=res.title;box.querySelector('small').textContent=res.sub;
  box.className='fResult show t'+res.tier;el.classList.toggle('jackpot',res.tier>=3);el.classList.toggle('win',res.tier>=1);el.classList.toggle('miss',res.tier===0);
  pullsText();setBtn(S.done<S.pulls?'한 번 더!':'받기','take');}
 function key(e){if(!el||!el.classList.contains('show'))return false;const k=e.key.toLowerCase();
  if(k===' '||k==='j'||k==='enter'){press(true);}return true;}   // 창이 떠 있으면 다른 키는 막음
 // 판이 끝나거나 처음 화면으로 나가면 창도 닫음
 function sync(arena){if(el&&el.classList.contains('show')&&(arena!==a||(arena.fortunePending!==S&&phase!=='result')||arena.finished))hide();}
 return {show,hide,key,sync,get active(){return !!el&&el.classList.contains('show');}};
}
