// 화면 위 큰 띠 알림 (2026-12-03): 「떼가 몰려온다!」(붉은 깃발 띠 + 큰북) · 「진화! ○○」(금빛 띠)
// game.js 가 hordeWave · evolvePick 사건 때 show() 를 부름. 싸움은 멈추지 않음 (누르면 안 막게 pointer-events 없음)
// 그림: GPT 37번 떼경고판 (WAVE37: 큰북·붉은 깃발 띠·흙먼지·떼 그림자). 없으면 CSS로 그린 임시 띠
export const BANNER={hold:1900};
// <WAVE37> tools/import_art_35_37.py 가 채움 — 손으로 고치지 않기
export const WAVE37 = {"drum": "./assets/x/14e166d70197.webp", "flag": "./assets/x/ed11cacc726e.webp", "dust": "./assets/x/4da32309e68f.webp", "horde": "./assets/x/add4da84f38a.webp"};
// </WAVE37>

const CSS=`
#eventBanner{position:fixed;left:0;right:0;top:16%;z-index:40;display:grid;place-items:center;pointer-events:none}
#eventBanner[hidden]{display:none}
#eventBanner .ebBand{position:relative;display:flex;align-items:center;gap:10px;min-width:min(86vw,420px);justify-content:center;padding:12px 34px;
 background:linear-gradient(#d8402e,#a8231a);border-top:4px solid #f3c34a;border-bottom:4px solid #f3c34a;color:#fff;
 font:900 clamp(22px,7vw,34px)/1 system-ui,sans-serif;letter-spacing:.02em;text-shadow:0 3px 0 #3b0d08,0 0 2px #3b0d08;
 clip-path:polygon(0 0,100% 0,94% 50%,100% 100%,0 100%,6% 50%);filter:drop-shadow(0 6px 0 #0a0f15)}
#eventBanner .ebDrum{font-size:1.15em;filter:drop-shadow(0 2px 0 #3b0d08)}
#eventBanner.relic .ebBand{background:linear-gradient(#d9b8ff,#7a3fd0);color:#fff;border-color:#f2e6ff;text-shadow:0 3px 0 #2a0c55,0 0 2px #2a0c55}
#eventBanner.link .ebBand{background:linear-gradient(#9ff7e4,#1aa38c);color:#fff;border-color:#e0fff7;text-shadow:0 3px 0 #0b3a33,0 0 2px #0b3a33}
#eventBanner.evolve .ebBand{background:linear-gradient(#ffcf4a,#e8841c);color:#fff;border-color:#fff3c0;text-shadow:0 3px 0 #6b2c00,0 0 2px #6b2c00}
#eventBanner.show .ebBand{animation:ebIn .32s cubic-bezier(.2,1.6,.4,1) both}
#eventBanner.show.wave .ebDrum{animation:ebDrum .28s ease-in-out 3}
#eventBanner.out .ebBand{animation:ebOut .25s ease-in both}
@keyframes ebIn{from{transform:scaleX(.1) scaleY(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes ebOut{to{transform:translateY(-30px);opacity:0}}
@keyframes ebDrum{50%{transform:scale(1.35) rotate(-8deg)}}
/* GPT 37번 그림이 있을 때: 붉은 깃발 띠 그림 · 큰북 그림 · 화면 위 흙먼지 + 좀비 떼 그림자 */
#eventBanner.art.wave .ebBand{background:var(--flag) center/100% 100% no-repeat;border:0;clip-path:none;filter:drop-shadow(0 5px 0 #0a0f15);padding:18px 44px 22px;min-width:min(94vw,440px);gap:6px;font-size:clamp(20px,6.4vw,30px)}
#eventBanner .ebText{white-space:nowrap}
#eventBanner .ebDrum img{width:1.7em;height:1.7em;display:block;margin:-.4em 0}
#eventBanner .ebHorde{position:fixed;left:0;right:0;top:0;height:22vh;pointer-events:none;display:none}
#eventBanner.art.wave .ebHorde{display:block}
#eventBanner .ebHorde i{position:absolute;left:-4%;right:-4%;background:center bottom/100% 100% no-repeat}
#eventBanner .ebHorde .d{top:0;height:62%;background-image:var(--dust);opacity:.9}
#eventBanner .ebHorde .h{top:4%;height:70%;background-image:var(--horde)}
#eventBanner.show.art.wave .ebHorde .d{animation:ebDust 1.9s ease-out both}
#eventBanner.show.art.wave .ebHorde .h{animation:ebHordeIn 1.9s ease-out both}
#eventBanner.out .ebHorde{animation:ebOut .25s ease-in both}
@keyframes ebDust{from{transform:translateY(-60%) scaleX(.9);opacity:0}30%{opacity:.95}to{transform:none;opacity:.85}}
@keyframes ebHordeIn{from{transform:translateY(-100%)}to{transform:none}}
`;

export function createEventBanner(root){
  const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
  const el=document.createElement('div');el.id='eventBanner';el.hidden=true;el.setAttribute('role','status');
  el.innerHTML='<div class="ebHorde" aria-hidden="true"><i class="d"></i><i class="h"></i></div><div class="ebBand"><span class="ebDrum" aria-hidden="true"></span><b class="ebText"></b><span class="ebDrum" aria-hidden="true"></span></div>';
  const art=!!WAVE37.flag;
  if(art)for(const [k,v] of Object.entries({flag:WAVE37.flag,dust:WAVE37.dust,horde:WAVE37.horde}))if(v)el.style.setProperty('--'+k,`url(${new URL(v,document.baseURI)})`);
  root.append(el);
  let timer=0;
  const hide=()=>{clearTimeout(timer);timer=0;el.hidden=true;el.className='';};
  return {
    show(kind,text){
      clearTimeout(timer);const wave=kind==='hordeWave';
      el.querySelector('.ebText').textContent=text||'';
      for(const d of el.querySelectorAll('.ebDrum')){if(wave&&art&&WAVE37.drum)d.innerHTML=`<img alt="" src="${WAVE37.drum}">`;else d.textContent=wave?'🥁':'✦';}
      el.hidden=false;el.className='';void el.offsetWidth;el.className='show '+(wave?'wave':kind==='allyLink'?'link':kind==='relicOffer'||kind==='dealOffer'?'relic':'evolve')+(art?' art':'');
      timer=setTimeout(()=>{el.classList.add('out');timer=setTimeout(hide,260);},BANNER.hold);
    },
    hide,
  };
}
