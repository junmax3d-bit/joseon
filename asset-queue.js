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
export const CUT_ART=["a5599740faa0.png","cbbafd0899b2.webp","bfb6dcd9c6c1.webp","76bd5a4a5c44.webp","77576872e6d3.webp","328928cbe175.webp","8a00be54d8db.webp","2e16ca5dde7c.webp","9e9aedeb5aa4.webp","5e575c52fcd6.webp","d8ac9f72e8fa.webp","678bbe697701.webp","e8b569683153.webp","453ca81f2aaf.webp","7c8912a2574b.webp","72e438e68a26.webp","320d010f02f0.webp","02ccfae20b3d.webp","931598b3db55.webp","af9013d4200f.webp","0934c3e6b346.webp","4e9f6fb7c23f.webp","364575c3799c.webp","2d1c677f91cb.webp","63efdca6a658.webp","7992f4dc7e07.webp","d6837b98879a.webp","50511210b31f.webp","074fa2880f45.webp","567250f3f918.webp","56e96b24b538.webp","15f63e381c0f.webp","6ad53ec4d3e9.webp","21c830eaa425.webp","22935ff7e6c0.webp","37732fb7d5d2.webp","ce41d477069d.webp","65673b6d30e2.webp","85c2c6074ab4.webp","265d68b62c39.webp","2ee2b68278da.webp","da57ba952cde.webp","f7b6327a63d5.webp","67e3dad4488d.webp","baee3ce0f5cf.webp","4fa5b902f2ef.webp","5661ee6346c6.webp","209be2af6b5a.webp","a714b01d76a2.webp","416dd233ab0e.webp","a8f530ab00ee.webp","db9960dd9f2a.webp","a2e144fe9714.webp","ae7941e3a0b7.webp","79c73918fe40.webp","83899867cf5b.webp","9980a775a965.webp","f57df427e28e.webp","f23575d23c24.webp","16dbb40ee00b.webp","fb79a2a56133.webp","2033a83cc830.webp","8e0d84288dcb.webp","4d46d0b947e2.webp","3014ba06a37f.webp","c535bd116792.webp","2a91b49ffaad.webp","40f3abbbce4d.webp","94ec799ffbf1.webp","5e95b0a281c1.webp","e89fdca96d63.webp","22cf7d9eebf9.webp","4e45adbd1052.webp","704d49285ee8.webp","020e614e749f.webp","f8b1785e78f4.webp","e2442d8082af.webp","7fd62ca788b9.webp","a76ba5fb154f.webp","02f9157637d9.webp","de9145934b56.webp","2391d17cfccd.webp","a715fd483057.webp","003873a6a420.webp","559a44a8e3a8.webp","0f51e84839d3.webp","cf9f81513770.webp","80df22ae8188.webp","da9cf9a3dba1.webp","d7eab59c0bfd.webp","a018d4cbe8bd.webp","84fd7930f963.webp","356e4285c18a.webp","41e1e52a2aa1.webp","7e5f51b6f485.webp","a1e5dd431ab8.webp","e66d51115335.webp","66e46f56ec26.webp","aaed325362c1.webp","cf3254601615.webp","9557ac471f26.webp","c6768d2c7277.webp","2a01595d0689.webp","9df4bb31afd3.webp","264970517d50.webp","363cd6a6977e.webp","f65c11fc05dd.webp","c63f97ecabe7.webp","08a60666d814.webp","7f1c963834c5.webp","5985b327091b.webp","f654c3f8949b.webp","674d0bdd47d3.webp","6bb8708bc345.webp","e6c2569faf74.webp","44c66072d31e.webp","40a84266ecdc.webp","57876a1c2b9b.webp","f8f57392d2a0.webp","290b9225bd43.webp","093c2aac0c0e.webp","5fc11ee82d9c.webp","8d70b31bfc76.webp","32b8536a468e.webp","f11c5f3442c7.webp","ed78cb87e646.webp","78b79d9de3df.webp","3cc1ab51ce7e.webp","8e31bc17e4b8.webp","0d26247f2fd6.webp","9794114afaac.webp","29383e63f190.webp","8c76e8fe473f.webp","f873704489ca.webp","e8eb018baf79.webp","2d2fcc7a7978.webp","3a092ac1a107.webp","0ab9e3033c43.webp","7ce2777af910.webp","f46c16ca542e.webp","7853b927c547.webp","d31856c1e6c1.webp","654c574aa208.webp","ef54cbd34018.webp","687a18adefc1.webp","6fb1883aae7e.webp","33a88be9644a.webp","4bc123fea622.webp","0560c51a25d8.webp","0e37d93de91e.webp","79a043a9f840.webp","d7c3578863a7.webp","eba04f19b507.webp","6e3ecda7188d.webp","e76be60d3e9c.webp","11a9c65119f3.webp","85b8f7561212.webp","707fc2bab555.webp","554dafb42309.webp","0b61623c376e.webp","492edbb66ae9.webp","6d63d237de0c.webp","d3f182038ffc.webp","33dc1ec01b04.webp","c295c2dc6e80.webp","a54fc47b15b0.webp","a2f4777ddc7e.webp","bb5fdf20b352.webp","39c4533353a3.webp","30208b0ad107.webp","44e723b280b7.webp","2ee41cdfe9da.webp","a992aad6e720.webp","364ad95dcd7d.webp","936158c9cbfa.webp","c82b7fa23895.webp","323d7e163566.webp","5d2d3dbee483.webp","cd41e009ea9d.webp","08c5faa14b49.webp","69091e84f756.webp","a4d4422ed1b3.webp","9d6f13649acd.webp","a5582cd66e69.webp","8820b2fad120.webp","854a12dbe4b0.webp","85ef2eba6b4d.webp","b9327399d0f5.webp","be83d1b807e2.webp","65dac2b55878.webp","87b239cf56a7.webp","f5c32bea7c00.webp","14e166d70197.webp","ed11cacc726e.webp","4da32309e68f.webp","add4da84f38a.webp","2f69483f630f.webp","3d928ccf5a66.webp","92928fcdfba0.webp","10fd26f33c93.webp","44aa8ec5893e.webp","31b335076721.webp","9acac2c89a07.webp","9ae68af97871.webp","0595c217b5f5.webp","e2f2a3539c2f.webp","4611acb0cc08.webp","2beab765fad1.webp","15fd753df928.webp","6eb8d57baa81.webp","81baa59699d9.webp","4180eccaac42.webp","57f3ec41757b.webp","8b981a20ff4c.webp","e069ddd0e0a5.webp","55845d5ba9a7.webp","953d36127dc1.webp","7866250e8a7e.webp","548b1b5f9c06.webp","c40287f74468.webp","85721cb4456b.webp","4eb77484eba6.webp","dadba69359e9.webp","3b1564c68680.webp","b2be14c00901.webp","f7c9c5772d76.webp","fe2539e90a46.webp","7eb464ca93e7.webp","437786b9d816.webp","2e3abf78d4df.webp","f799b8d5adfc.webp","0d415f2bccb0.webp","c2efecc458c5.webp","6c73ffa6a2e1.webp","e48dcb70d794.webp","af0e42ca10c5.webp","838ede1fab3e.webp","dfb97992e429.webp","19ff56a8c0ba.webp","18fb38c28224.webp","51eb72653a2c.webp","7d8a7f0d0ef1.webp","a340766432c4.webp","c5293d0b8e1c.webp","1ad227a91689.webp","1164991e38b4.webp","565a0998b047.webp","9bf2f81c173a.webp","0165b34649b3.webp","bbae39af4af1.webp","31027c198353.webp","7167d2766b67.webp","0893643f30a2.webp","5d5f0669f706.webp","d7a342afa0ac.webp","afd97474ba83.webp","69505db99945.webp","652ad84ec805.webp","8a92bd86777e.webp","aa98947d8976.webp","2b4c50f9e842.webp","a77f1c083c14.webp","05a563e5581c.webp","0d6d3a661881.webp","2c0cf28d16eb.webp","f4698e8224d3.webp","8e918ac8ac0b.webp","5159e9792635.webp","b06f5c368a89.webp","a9c0069f59f8.webp","09b4a7fad5d2.webp","fe55e6f5cfc0.webp","9e6bec88c388.webp","7b9c7cd1cd4e.webp","3b00405d48ce.webp","477f064676a0.webp","9bab15b0c196.webp","832e4c29e27b.webp","1251742cfdd2.webp","2875517fdb7a.webp","b77427647bae.webp","777f4f680e15.webp","3ca09233dde1.webp","59b5dae12676.webp","39cd3543f8fa.webp","3606ec0cf1ad.webp","3db2ca1ec1f0.webp","5b0fbc9c35db.webp","75583e498ab2.webp","e4d7f9bc3445.webp","f26ccc51b06c.webp","3d9bb82677be.webp","65601b78972b.webp","7238fff08442.webp","a73bcc1c21ae.webp","702654f86c67.webp","f6be46be4ddf.webp","36884fe0a55b.webp","e7045054b819.webp","9a0da317197e.webp","6bdde872501d.webp","a4a9474ecc4b.webp","0a7aaa626727.webp","ad9852789071.webp","2533601ea8ff.webp","5d311d96e31d.webp","ed5ae675e81d.webp","3a4b0602ef63.webp","3c68d19a1440.webp","6004fa3c9bb8.webp","c7c96fe1d02c.webp","94749ceb729a.webp","43865fc8252f.webp","062d75fdd9d7.webp"];   // 스토어 빌드에서 tools/split_art.mjs 가 채움: 코드에서 파일로 빼낸 그림
function warmCut(){let i=0;const next=()=>{const f=CUT_ART[i++];if(!f)return;return fetch('./assets/x/'+f).then(r=>r.blob()).catch(()=>{}).then(next);};for(let k=0;k<4;k++)next();}   // 미리 받아 두기만 함 (4장씩)
export function warmHubArt(){return warming??=artReady(HUB_ART,15000).then(()=>{warmCut();return artReady(BATTLE_ART,15000);});}

// 2026-12-06 큰 묶음 그림(길바닥 road-art 3072×2752)은 그림 풀기를 다른 스레드에서(createImageBitmap) 한 번만 하고 같이 씀.
// 예전엔 바닥·성문이 따로 받아 판 시작 순간 화면 줄에서 두 번 풀어 0.4초 멈췄음
const bitmaps=new Map();
export function bitmapOf(url){
  const key=typeof location!=='undefined'?new URL(url,location.href).href:url;
  if(!bitmaps.has(key)){const viaImg=()=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=no;img.src=url;});
    const p=typeof createImageBitmap==='function'&&typeof fetch==='function'?fetch(url).then(r=>{if(!r.ok)throw Error(url);return r.blob();}).then(b=>createImageBitmap(b,{premultiplyAlpha:'none'})).catch(viaImg):viaImg();
    p.catch(()=>bitmaps.delete(key));bitmaps.set(key,p);}
  return bitmaps.get(key);}
