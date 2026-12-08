import {TEST} from './test-mode.js';
// 처음 보는 것 소개: 보따리 좀비·그물 좀비가 처음 나타날 때, 기운 구슬이 처음 떨어질 때, 기운 구슬을 처음 주웠을 때
// 게임을 잠깐 멈추고 그것(검객·기운 구슬·각성 버튼)에만 불빛(스포트라이트)을 비추며 "이게 뭐고 어떻게 하면 되는지"를 두 줄로 알려 준다.
// 눌러서 넘기거나 SHOW초 뒤 저절로 계속. 종류마다 이 기기에서 SEEN_MAX번까지만.
// (그 검객이 무엇인지, 기운 구슬이 갑자기 나와 무엇인지 모르겠다는 의견)
// 덤으로 보따리 좀비 머리 위에는 늘 기운 구슬 그림이 떠서 "저걸 잡으면 기운 구슬"라는 걸 싸우는 중에도 알 수 있게.
import {VARIANT_INTRO,VARIANTS} from './foe-variants.js';
const KEY='rivet-foe-intro-v1',SEEN_MAX=1,SHOW=2.5;   // 2026-11-29: 글 한 줄 · 짧게
export const FOE_INTRO={
  carrier:{tag:'새 적 등장!',title:'보따리 좀비',lines:['잡으면 엽전이 와르르!'],tone:'core'},
  netter:{tag:'새 적 등장!',title:'그물 좀비',lines:['노란 원 밖으로 피해요!'],tone:'net'},
  coreDrop:{tag:'기운 구슬 등장!',title:'빛나는 기운 구슬',lines:['가까이 가서 주워요!'],tone:'core'},
};
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{return {};}};
const store=v=>{try{localStorage.setItem(KEY,JSON.stringify(v));}catch{}};

// 지금 소개할 적: 땅에 내려와 살아 있고, 아직 덜 본 종류 중 첫 번째
for(const [k,lines] of Object.entries(VARIANT_INTRO))FOE_INTRO[k]={tag:VARIANTS[k]?'변종 등장!':'새 적 등장!',title:VARIANTS[k]?.name||({medic:'약초 좀비',mole:'땅굴 좀비',firepot:'불항아리 좀비',spear:'죽창 좀비',wisp:'도깨비불 좀비',mask:'탈 좀비',spitter:'독침 좀비',fog:'안개 좀비',archer:'궁수 좀비',cannon:'화포 좀비'})[k],lines,tone:k==='medic'?'core':'net'};
export const introKey=g=>g.mod||g.kind;
// 중요한 것만 소개 (2026-11-29 사용자: 좀비 소개가 너무 많음). 비슷한 변종(빠름·큼·나뉨 등)은 안 띄움
export const INTRO_ONLY=new Set(['carrier','netter','shield','medic','volatile','mole','firepot','spear','wisp','mask','spitter','fog','archer','cannon']);
// onScreen(g): 그 좀비가 화면 안(위 막대·아래 버튼에 안 가린 곳)에 보일 때만 소개 (2026-11-29 사용자 요청: 화면에 들어와 있을 때 설명)
export function pickIntro(grunts,seen,onScreen=()=>true){for(const g of grunts||[]){const k=introKey(g);if(!g.dead&&!g.under&&g.landed!==false&&FOE_INTRO[k]&&INTRO_ONLY.has(k)&&(seen[k]||0)<SEEN_MAX&&onScreen(g))return g;}return null;}

// 위쪽 짧은 알림 (2026-12-04 사용자 「등장 문구가 말풍선처럼 화면을 가림 → 빼거나 위에 살짝 한 번」): 화면 위 Lv 막대 아래에 한 줄, 1.8초 뒤 사라짐. 게임은 안 멈춤
export function topToast(root,text){if(!text||!root)return;let el=document.getElementById('topToast');if(!el){el=document.createElement('div');el.id='topToast';el.setAttribute('role','status');root.append(el);}
  el.textContent=text;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),1800);}
export const QUIET_INTRO=true;   // true: 게임을 멈추는 불빛 소개 카드 대신 위쪽 짧은 알림
export const FOE_TOAST=false;   // 2026-12-05 사용자: 「새 적 · …」 위쪽 상자도 없앰
export function createFoeIntro(root){if(TEST.quiet)return {tick(){},event(){},reset(){},active:false};
  // 2026-12-06 최적화: 화면 요소 위치(getBoundingClientRect)를 매 프레임 2~3번 물어 브라우저가 화면 배치를 다시 계산 → 한 프레임 계산의 약 60%.
  //   위치는 화면 크기가 바뀔 때만 달라지므로 0.5초마다 + 크기가 바뀔 때만 새로 잼
  let rc={t:-1e9};const rects=renderer=>{const now=performance.now();if(now-rc.t>500||rc.cv!==renderer.canvas){rc={t:now,R:root.getBoundingClientRect(),C:renderer.canvas.getBoundingClientRect(),cv:renderer.canvas};}return rc;};
  addEventListener('resize',()=>{rc.t=-1e9;});addEventListener('orientationchange',()=>{rc.t=-1e9;});
  let seen=load(),cur=null,t=0,queued=null;
  const dim=document.createElement('div');dim.id='foeIntro';dim.hidden=true;
  dim.innerHTML='<i class="fiRing" aria-hidden="true"></i><section class="fiCard" role="dialog" aria-live="polite"><small class="fiTag"></small><b class="fiName"></b><p class="fiL1"></p><p class="fiL2"></p><span class="fiGo">눌러서 계속</span></section>';
  root.append(dim);
  const tags=[];   // 보따리 좀비 머리 위 기운 구슬 그림
  function tagEl(i){if(!tags[i]){const e=document.createElement('i');e.className='foeCoreTag';e.setAttribute('aria-hidden','true');e.hidden=true;root.append(e);tags[i]=e;}return tags[i];}
  function close(){if(!cur)return;seen[cur.kind]=(seen[cur.kind]||0)+1;store(seen);cur=null;dim.classList.remove('show');setTimeout(()=>{if(!cur)dim.hidden=true;},220);}
  dim.addEventListener('pointerdown',e=>{if(cur&&t>.45){e.preventDefault();e.stopPropagation();close();}});
  // 불빛 자리: 화면 요소(버튼)면 그 가운데, 아니면 게임 속 위치
  function spot(renderer){const R=rects(renderer).R;let x,y;
    if(cur.el){const el=document.querySelector(cur.el);if(!el||el.hidden||!el.getClientRects().length)return false;const r=el.getBoundingClientRect();x=r.left+r.width/2-R.left;y=r.top+r.height/2-R.top;}
    else{const w=cur.g||cur.pos,p=renderer.project(w.x,cur.g?1:.4,w.z);if(!p)return false;const c=rects(renderer).C;x=p.x+c.left-R.left;y=p.y+c.top-R.top;}
    dim.style.setProperty('--fx',x+'px');dim.style.setProperty('--fy',y+'px');dim.classList.toggle('low',y<R.height*.45);return true;}   // 위쪽이면 카드를 아래로
  function open(kind,src,renderer){const d=FOE_INTRO[kind];if(QUIET_INTRO){seen[kind]=(seen[kind]||0)+1;store(seen);if(FOE_TOAST)topToast(root,`${d.tag} ${d.title} · ${d.lines[0]}`);return;}cur={kind,...src,el:d.el};t=0;dim.dataset.tone=d.tone;
    dim.querySelector('.fiTag').textContent=d.tag;dim.querySelector('.fiName').textContent=d.title;dim.querySelector('.fiL1').textContent=d.lines[0];dim.querySelector('.fiL2').textContent='';
    spot(renderer);dim.hidden=false;dim.classList.remove('show');void dim.offsetWidth;dim.classList.add('show');}
  return {
    get active(){return !!cur;},
    // 게임 사건: 기운 구슬이 처음 떨어짐 · 처음 주움 → 다음 화면에 소개
    event(e){if(e.owner!==0&&e.owner!==undefined)return;const kind=e.type==='runCoreDrop'?'coreDrop':null;
      if(kind&&(seen[kind]||0)<SEEN_MAX&&!queued)queued={kind,pos:{x:e.x||0,z:e.z||0}};},
    // 매 화면. 소개 중이면 true (게임을 멈춰야 함)
    tick(a,renderer,dt,blocked){
      if(cur){t+=dt;if(cur.g?.dead||!a.running||t>SHOW)close();else if(!spot(renderer)&&t>.3)close();}
      else if(!blocked&&a?.run&&a.running){
        if(queued){const q=queued;queued=null;open(q.kind,{pos:q.pos},renderer);}
        else if(a.run.phase==='fight'){const {R,C:c}=rects(renderer);const on=g=>{const p=renderer.project(g.x,1,g.z);if(!p)return false;const x=p.x+c.left-R.left,y=p.y+c.top-R.top;return x>R.width*.12&&x<R.width*.88&&y>R.height*.18&&y<R.height*.68;};const g=pickIntro(a.horde?.grunts,seen,on);if(g)open(introKey(g),{g},renderer);}}
      else if(!a?.running)queued=null;
      // 보따리 좀비 머리 위 기운 구슬 그림 (싸우는 중 늘)
      let n=0;if(a?.running&&a.horde){const {R,C:c}=rects(renderer);
        for(const g of a.horde.grunts){if(g.dead||g.kind!=='carrier'||n>=4)continue;const p=renderer.project(g.x,2.9,g.z);if(!p)continue;const e=tagEl(n++);e.hidden=false;e.style.transform=`translate(${p.x+c.left-R.left}px,${p.y+c.top-R.top}px) translate(-50%,-100%)`;}}
      for(let i=n;i<tags.length;i++)tags[i].hidden=true;
      return !!cur;
    },
    reset(){seen={};store(seen);},
  };
}
