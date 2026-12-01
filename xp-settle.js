// 경험치 정산 화면: 판이 끝난 뒤(또는 그만둘 때) 결과 화면 위에 한 장.
// 1) 받은 경험치 줄이 하나씩 뜨고  2) 큰 막대가 판 전 경험치에서 판 뒤 경험치까지 차오른다
// 3) 레벨 칸을 넘기면 번쩍 + 「레벨 업!」 배너 + 햇살 + 불꽃 + 소리, LV 숫자가 오르고 막대가 다시 0부터
// 4) 다 끝나면 「눌러서 계속」. 저절로 닫히지 않음. 도중에 누르면 끝 모습으로 바로 건너뜀
// 그림: assets/ui/levelup-banner.webp, levelup-rays.webp, bar-xp.webp. 모양·움직임은 ui-art.css 의 #xpSettle
import {robotXpInfo} from './progression.js';

const LINE_GAP=260,FILL_MS=1000,LEVEL_PAUSE=900,SPARKS=16;
const infoAt=(id,xp)=>robotXpInfo({robots:{[id]:{xp}}},id);
const pctOf=i=>i.max?100:Math.round(i.into/i.need*100);

// info: {id, img, name, from, to, lines:[{label,xp}], note, account:{from,to}|null}
// onLevel(level): 검객 레벨이 오를 때마다 (소리), onClose: 닫힐 때
export function showXpSettle(info,{onLevel,onClose}={}){
  document.getElementById('xpSettle')?.remove();
  const start=infoAt(info.id,info.from),end=infoAt(info.id,info.to),gain=info.to-info.from;
  const box=document.createElement('div');box.id='xpSettle';box.setAttribute('role','dialog');box.setAttribute('aria-label','경험치 정산');
  const sparks=Array.from({length:SPARKS},(_,i)=>`<i class="luSpark" style="--a:${i/SPARKS*360}deg;--d:${110+(i*37)%90}px;--t:${(i%4)*.05}s"></i>`).join('');
  box.innerHTML=`<div class="xsStage">
    <i class="luRays"></i><i class="luRays luRays2"></i>
    ${info.img?`<img class="xsRobot" src="${info.img}" alt="">`:''}${sparks}
    <div class="xsBanner"><b>레벨 업!</b></div>
    <div class="xsHead"><span>${info.name||''}</span><b class="xsLv">LV ${start.level}</b></div>
    <div class="xsBar"><i style="width:${pctOf(start)}%"></i></div>
    <div class="xsLeft"></div>
    <ul class="xsLines">${info.lines.map((l,i)=>`<li style="--i:${i}"><span>${l.label}</span><b>+${l.xp}</b></li>`).join('')}</ul>
    <div class="xsTotal">검객 경험치 <b>+${gain}</b></div>
    ${info.note?`<p class="xsNote">${info.note}</p>`:''}
    ${info.account?`<p class="xsAcct">내 레벨 LV ${info.account.from} → <b>LV ${info.account.to}</b></p>`:''}
    <small class="xsTap">눌러서 계속</small>
  </div>`;
  (document.getElementById('app')||document.body).appendChild(box);
  const bar=box.querySelector('.xsBar i'),lvEl=box.querySelector('.xsLv'),left=box.querySelector('.xsLeft');
  const showLeft=i=>{left.innerHTML=i.max?'최대 레벨!':`LV ${i.level+1}까지 <b>${i.left}</b> 남음`;};
  showLeft(start);
  let level=start.level,done=false,timers=[];
  const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
  const levelUp=lv=>{level=lv;lvEl.textContent='LV '+lv;box.classList.remove('lv');void box.offsetWidth;box.classList.add('lv','leveled');onLevel?.(lv);};
  const finish=()=>{if(done)return;done=true;timers.forEach(clearTimeout);timers=[];box.querySelectorAll('.xsLines li').forEach(li=>li.classList.add('in'));
    if(end.level>level)levelUp(end.level);bar.style.transition='none';bar.style.width=pctOf(end)+'%';showLeft(end);box.classList.add('total','end');};
  // 막대: 레벨 칸마다 끝까지 차오름 → 레벨 업 → 0부터 다시, 마지막 칸은 판 뒤 경험치까지
  let xpNow=info.from;
  const step=()=>{if(done)return;const cur=infoAt(info.id,xpNow);
    if(cur.max||xpNow>=info.to){done=true;box.classList.add('end');return;}
    const bound=xpNow+cur.left;
    if(info.to>=bound){xpNow=bound;bar.style.width='100%';
      later(()=>{const nx=infoAt(info.id,bound);levelUp(nx.level);showLeft(nx);bar.style.transition='none';bar.style.width='0%';void bar.offsetWidth;bar.style.transition='';later(step,LEVEL_PAUSE);},FILL_MS);}
    else{xpNow=info.to;const e=infoAt(info.id,xpNow);bar.style.width=pctOf(e)+'%';showLeft(e);later(()=>{done=true;box.classList.add('end');},FILL_MS);}};
  const run=step;
  requestAnimationFrame(()=>box.classList.add('on'));
  info.lines.forEach((_,i)=>later(()=>box.querySelectorAll('.xsLines li')[i]?.classList.add('in'),300+i*LINE_GAP));
  later(()=>box.classList.add('total'),300+info.lines.length*LINE_GAP);
  later(run,500+info.lines.length*LINE_GAP);
  const born=performance.now(),CALM=900;   // 뜨자마자 누른 손가락은 무시
  const close=()=>{if(performance.now()-born<CALM)return;if(!done){finish();return;}box.classList.add('out');setTimeout(()=>box.remove(),300);onClose?.();};
  box.addEventListener('pointerdown',close);
  return close;
}
