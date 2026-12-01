import {TEST} from './test-mode.js';
// 홈(주막·대장간) 안내: 첫 토벌을 마치고 돌아오면 「강화하기」·「장비 끼기」를 한 번씩 손으로 해 보게 한다.
// 싸움 연습(first-lesson.js)과 같은 모양: 주변을 어둡게, 지금 누를 곳만 노란 고리로 밝게 + 위/아래 안내 카드.
// 화면을 막지 않음(누르는 건 그대로 됨). 지금 화면 상태를 보고 다음에 누를 곳을 알아서 고름 → 엉뚱한 데 가도 다시 이어짐.
//  강화하기: 엽전이 강화 하나 값만큼 모이면 → 대장간 → 강화 → 엽전 버튼
//  장비 끼기: 보따리에 장비가 생기면 → 대장간 → 검객 → 보따리 장비 → 「끼우기」
//  맨 처음(토벌 0번)엔 「토벌 떠나기」를 가리킴
//  둘 중 하나를 끝내면 마지막으로 「주막」에서 다시 토벌 떠나기
// 끝낸 것은 이 기기에 기억. 홈의 「?」(안내 다시 보기)로 다시 볼 수 있다.
const KEY='joseon-hub-guide-v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{return {};}};
const store=v=>{try{localStorage.setItem(KEY,JSON.stringify(v));}catch{}};
const upSum=p=>Object.values(p.upgrades||{}).reduce((a,b)=>a+b,0);
const eqSig=p=>JSON.stringify(p.gear?.eq||{});

// view() = {p: 프로필, tab: 'missions'|'workshop'|'challenges', work: 대장간 칸, open: 홈 화면이 떠 있나, cost: k=>강화 값}
export function createHubGuide(root,view){if(TEST.quiet)return {reset(){}};
  let seen=load(),last=null,go=false,shown='',cheer=false;
  const el=document.createElement('div');el.id='hubGuide';el.hidden=true;
  el.innerHTML='<i class="flShade" aria-hidden="true"></i><i class="flRing" aria-hidden="true"></i><section class="flCard" role="status" aria-live="polite"><small class="flTag"></small><b class="flName"></b><p class="flL1"></p><p class="flL2"></p></section>';
  const yay=document.createElement('div');yay.id='hubGood';yay.innerHTML='<b class="flGood" aria-hidden="true">잘했어요!</b>';
  root.append(el,yay);
  function hide(){if(el.hidden)return;el.classList.remove('show');shown='';setTimeout(()=>{if(!shown)el.hidden=true;},220);}
  function good(){const g=yay.querySelector('.flGood');g.classList.remove('pop');void g.offsetWidth;g.classList.add('pop');}
  function done(id){seen[id]=true;store(seen);go=true;cheer=true;}
  // 지금 보여 줄 한 칸: {sel, tag, title, l1, l2}
  function pick(v){const p=v.p;
    // 맨 처음(토벌 0번): 인트로가 끝나고 홈에 오면 「토벌 떠나기」부터 가리킴 (2026-11-29: 인트로 뒤 아무 안내가 없다는 의견)
    if(!(p.runs?.count>0))return v.tab!=='missions'?{sel:'[data-tab="missions"]',tag:'시작!',title:'토벌 떠나기',l1:'「주막」을 눌러요'}:{sel:'#sortie',tag:'시작!',title:'토벌 떠나기',l1:'눌러서 싸우러 가요'};
    const shop=t=>v.tab!=='workshop'?{...t,sel:'[data-tab="workshop"]',l1:'「대장간」을 눌러요'}:null;
    const cheap=Object.keys(p.upgrades||{}).filter(k=>!document.querySelector(`[data-upgrade="${k}"][aria-disabled]`)&&p.coins>=v.cost(k)).sort((a,b)=>v.cost(a)-v.cost(b))[0];
    const canUp=Object.keys(p.upgrades||{}).some(k=>p.coins>=v.cost(k));
    if(!seen.upgrade&&canUp){const t={tag:'강화하기',title:'검객 강화',l1:'엽전으로 검객을 키워요'};
      return shop(t)||(v.work!=='upgrade'?{...t,sel:'[data-work="upgrade"]',l1:'「강화」를 눌러요'}:cheap?{...t,sel:`[data-upgrade="${cheap}"]`,l1:'엽전 버튼을 눌러요'}:null);}
    if(!seen.equip&&p.gear?.bag?.length){const t={tag:'장비 끼기',title:'장비 끼우기',l1:'새 장비를 껴 봐요'};
      if(shop(t))return shop(t);if(v.work!=='robot')return {...t,sel:'[data-work="robot"]',l1:'「검객」을 눌러요'};
      if(document.querySelector('[data-gear-act="equip"]'))return {...t,sel:'[data-gear-act="equip"]',l1:'「끼우기」를 눌러요'};
      const it=document.querySelector('.gearItem');return it?{...t,sel:'.gearItem',l1:'장비를 눌러요'}:null;}
    if(go&&v.tab!=='missions')return {sel:'[data-tab="missions"]',tag:'다시 토벌!',title:'준비 끝',l1:'「주막」에서 다시 떠나요'};
    if(go&&v.tab==='missions')go=false;
    return null;}
  function tick(){const v=view(),p=v.p;
    // 강화 단계·낀 장비가 바뀌면 그 안내는 끝 (장비 칸을 눌러 여는 고르기 창으로 껴도 같음)
    if(v.open){const u=upSum(p),e=eqSig(p);if(last){if(!seen.upgrade&&u>last.u)done('upgrade');if(!seen.equip&&e!==last.e)done('equip');}last={u,e};}else last=null;
    if(!v.open){hide();return;}
    const fx=document.getElementById('upFx');if(document.querySelector('.gearPop')||fx&&getComputedStyle(fx).display!=='none'){el.style.visibility='hidden';return;}el.style.visibility='';
    if(cheer){cheer=false;good();}   // 강화 연출·고르기 창이 닫힌 뒤에 칭찬
    const s=pick(v),t=s&&document.querySelector(s.sel);
    if(!t||!t.getClientRects().length){hide();return;}
    if(shown!==s.sel+s.l1){const nav=document.querySelector('.hubTabs')?.getBoundingClientRect(),tb=t.getBoundingClientRect();if(!t.closest('.hubTabs')&&(tb.top<0||nav&&tb.bottom>nav.top-8))t.scrollIntoView({block:'center'});}   // 누를 곳이 아래 메뉴에 가려 있으면 보이게 굴림
    const R=root.getBoundingClientRect(),b=t.getBoundingClientRect(),x=b.left+b.width/2-R.left,y=b.top+b.height/2-R.top;
    el.style.setProperty('--fx',x+'px');el.style.setProperty('--fy',y+'px');el.style.setProperty('--fr',Math.min(80,Math.max(30,Math.max(b.width,b.height)/2+10))+'px');
    el.classList.toggle('low',y<R.height*.45);
    const key=s.sel+s.l1;if(shown!==key){shown=key;el.querySelector('.flTag').textContent=s.tag;el.querySelector('.flName').textContent=s.title;el.querySelector('.flL1').textContent=s.l1;el.querySelector('.flL2').textContent=s.l2||'';el.hidden=false;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');}}
  setInterval(tick,200);
  return {reset(){seen={};store(seen);last=null;}};
}
