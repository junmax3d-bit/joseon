// 강화 연출: "내가 강화했다!" 손맛. 대장간 강화·검객 수련·새 검객 열기에서 부른다.
// 흐름 (약 1.1초, 누르는 걸 막지 않음 → 연타하면 콤보 숫자가 오름)
//   1) 모으기 0.26초: 강화 그림이 가운데로 튀어나와 떨리고, 빛 알갱이가 빨려 들어감 + 올라가는 소리
//   2) 쾅: 화면 번쩍 · 햇살 · 충격 고리 · 불꽃이 사방으로 · 「LV 5 ▶ 6」이 내려와 박힘 · 화면 흔들림 · 진동
//   3) 5단계마다(또는 최대) '단계 돌파!' 금빛으로 더 크게
// 그림: assets/ui/levelup-rays.webp (햇살) + 강화 그림(up-*.webp 등). 모양은 ui-art.css #upFx
import {vibrate} from './hit-juice.js';

let el=null,timer=0,combo=0,lastAt=0;
const T={charge:260,hold:1100,comboGap:1400};

function build(root){
  const d=document.createElement('div');d.id='upFx';d.setAttribute('aria-hidden','true');
  d.innerHTML=`<i class="ufFlash"></i><i class="ufRays"></i><i class="ufRays ufRays2"></i><i class="ufRing"></i><i class="ufRing ufRing2"></i>
<div class="ufCore"><i class="ufArt"></i>${Array.from({length:10},(_,i)=>`<i class="ufIn" style="--a:${i*36}deg;--d:${i%3*30}ms"></i>`).join('')}</div>
${Array.from({length:16},(_,i)=>`<i class="ufSpark" style="--a:${i*22.5+(i%2)*9}deg;--r:${110+(i*37)%70}px;--t:${(i%4)*25}ms"></i>`).join('')}
<div class="ufText"><b class="ufTitle"></b><strong class="ufLv"></strong><small class="ufStat"></small></div><em class="ufCombo"></em>`;
  root.appendChild(d);return d;
}

// opt: {art, title, from, to, stat, big, sfx(type), shake(el)}
export function upgradeFx(root,opt){
  if(!root||typeof document==='undefined')return;
  el=el&&el.isConnected?el:build(root);
  const now=performance.now();combo=now-lastAt<T.comboGap?combo+1:1;lastAt=now;
  const big=!!opt.big;
  el.querySelector('.ufArt').style.backgroundImage=opt.art?`url(${opt.art})`:'';
  el.querySelector('.ufTitle').textContent=big?`${opt.title} · 단계 돌파!`:opt.title||'';
  el.querySelector('.ufLv').textContent=opt.from!=null?`LV ${opt.from} ▶ ${opt.to}`:opt.to||'';
  el.querySelector('.ufStat').textContent=opt.stat||'';
  el.querySelector('.ufCombo').textContent=combo>1?`연속 강화 x${combo}`:'';
  el.className='';void el.offsetWidth;el.classList.add('on','charge');el.classList.toggle('big',big);el.classList.toggle('combo',combo>1);
  opt.sfx?.('charge');vibrate(12);
  clearTimeout(timer);
  // 연타 중엔 모으기를 짧게 (답답하지 않게)
  timer=setTimeout(()=>{
    el.classList.remove('charge');el.classList.add('hit');
    opt.sfx?.(big?'big':'hit');vibrate(big?[30,40,60]:[25,30,18]);
    const s=opt.shake;if(s){s.classList.remove('ufShake');void s.offsetWidth;s.classList.add('ufShake');}
    timer=setTimeout(()=>{el.classList.add('out');timer=setTimeout(()=>{el.className='';},260);},T.hold-(combo>1?250:0));
  },combo>1?120:T.charge);
}
