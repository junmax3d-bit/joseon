// 받는 순서 정리: 화면 그림이 먼저, 무거운 소리·음악 파일은 그 뒤에 몇 개씩 나눠 받음.
// (예전엔 메뉴를 열자마자 효과음 80여 개 + 음악 1MB가 그림과 동시에 받아져서, 휴대폰에서 메뉴 그림이 늦게 떴음)
const LIMIT=3;               // 소리 파일을 동시에 받는 개수
const queue=[];let running=0,openAt=0,timer=0;

// 지금부터 ms 동안은 무거운 파일을 받지 않고 기다림 (그 사이 화면 그림이 먼저 받아짐)
export function holdHeavyLoads(ms){openAt=Math.max(openAt,performance.now()+ms);}

// 무거운 파일 받기를 줄에 세움. priority가 클수록 먼저
export function later(task,priority=0){
  return new Promise((resolve,reject)=>{queue.push({task,priority,resolve,reject});queue.sort((a,b)=>b.priority-a.priority);pump();});
}
export const laterFetch=(url,priority=0)=>later(()=>fetch(url),priority);

function pump(){
  const wait=openAt-performance.now();
  if(wait>0){clearTimeout(timer);timer=setTimeout(pump,wait+10);return;}
  while(running<LIMIT&&queue.length){const job=queue.shift();running++;
    Promise.resolve().then(job.task).then(job.resolve,job.reject).finally(()=>{running--;pump();});}
}

// 화면 그림 미리 받기. 토스 앱에는 웹판의 저장 캐시(sw.js)가 없어서, 그냥 두면 화면이 먼저 뜨고 버튼 그림이 몇 초 늦게 붙었음
// → 화면마다 필요한 그림 묶음을 먼저 받아서 그림까지 풀어 둔 뒤(decode) 화면을 보여 줌. 너무 오래 걸리면(maxMs) 그냥 보여 줌
export const TITLE_ART=['btn-yellow','panel-big'];
export const HUB_ART=['base-bg','btn-sortie','btn-sortie-press','btn-yellow','btn-navy','btn-gear','btn-help','btn-share','tab-active','tab-normal','tab-match','tab-workshop','tab-record',
  'ch-1','ch-2','ch-3','ch-4','ch-5','ch-lock','chapter-1','room-normal','room-current','room-core','room-elite','room-boss','room-cleared',
  'badge-best','power-badge','bar-xp','ad-btn','ad-chest','plate-bolt','panel-info','panel-big','btn-locked'];
export const BATTLE_ART=['bar-hp','bar-room','btn-pause','btn-sound-on','btn-sound-off','joy-base','joy-knob','dash','dash-press','dash-cool','dash-over',
  'core-empty','core-full','banner-info','gate-left','gate-right','bar-boss','banner-boss','banner-clear','banner-lose','ad-revive','map-bolt'];
const art=new Map(),keep=[];
export function loadArt(name){
  if(!art.has(name))art.set(name,new Promise(done=>{const im=new Image();im.decoding='async';keep.push(im);   // keep: 풀어 둔 그림이 메모리에서 안 버려지게
    im.onload=()=>Promise.resolve(im.decode?.()).catch(()=>{}).then(()=>done(true));im.onerror=()=>done(false);im.src=`assets/ui/${name}.webp`;}));
  return art.get(name);
}
export function artReady(names,maxMs=5000){return Promise.race([Promise.all(names.map(loadArt)),new Promise(r=>setTimeout(r,maxMs))]);}
// 주막 그림 먼저 → 다 받으면 싸움 그림. (같이 받으면 서로 줄을 서서 주막 그림이 늦어짐)
let warming=null;
export function warmHubArt(){return warming??=artReady(HUB_ART,15000).then(()=>artReady(BATTLE_ART,15000));}

// 2026-12-06 큰 묶음 그림(길바닥 road-art 3072×2752)은 그림 풀기를 다른 스레드에서(createImageBitmap) 한 번만 하고 같이 씀.
// 예전엔 바닥·성문이 따로 받아 판 시작 순간 화면 줄에서 두 번 풀어 0.4초 멈췄음
const bitmaps=new Map();
export function bitmapOf(url){
  const key=typeof location!=='undefined'?new URL(url,location.href).href:url;
  if(!bitmaps.has(key)){const viaImg=()=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=no;img.src=url;});
    const p=typeof createImageBitmap==='function'&&typeof fetch==='function'?fetch(url).then(r=>{if(!r.ok)throw Error(url);return r.blob();}).then(b=>createImageBitmap(b,{premultiplyAlpha:'none'})).catch(viaImg):viaImg();
    p.catch(()=>bitmaps.delete(key));bitmaps.set(key,p);}
  return bitmaps.get(key);}
