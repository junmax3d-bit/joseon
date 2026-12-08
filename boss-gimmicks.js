// 보스 공략: 보스마다 기믹 하나 + 그걸 푸는 카드 계열 하나.
// - 좀비 대장: 갑옷 조각이 피해를 막음 → 칼날 계열이 갑옷을 빨리 깸
// - 불 도깨비: 용암이 바닥에 남아 발을 태움 → 공학 계열이 열을 막음
// - 거미 요괴: 충전 석등 2개가 보스를 지킴 → 석등을 먼저 부숨 · 던지기 계열이 석등을 빨리 끊음
// - 얼음 귀신: 주기적으로 얼음 갑옷 → 폭발이 얼음을 깸 · 폭약 계열 유리
// - 도깨비 왕: 체력이 줄 때마다 기운 구슬이 열림 → 그때 몰아치기 · 각성면 더 큼 · 기운 구슬 계열 유리
// 상태는 arena.run.gim 에 있어 이어하기에도 남는다. 숫자만 바꾸면 세기가 바뀐다.
import {famCount,FAMILIES,cardLevel} from './run-cards.js';
import {dropRunCore} from './run.js';
import {useArt} from './sprites.js';
// GPT 22번 그림 (2026-11-29): 있으면 옛 리벳 3D 모양(gm-plate·gm-coil·gm-ice·gm-core·gm-lava) 대신 2D 그림
const ART={};
for(const [id,k,ex] of [['gmLantern','lantern',{footY:.99}],['gmLanternCrack','lanternCrack',{footY:.99}],['gmPlate','plate'],['gmLava','lava'],['gmCore','core'],['gmRing','ring'],['gmIce','iceArmor',{footY:.99}]])ART[k]=useArt(id,'g22-'+k,ex)?id:null;
// 석등(거미 요괴): 블록 그리기 대신 석등 그림. 체력 절반 아래면 금 간 석등. render.js 가 부름 → 그렸으면 true
export function drawLantern(r,b){const S=r.sprites;if(!S||!ART.lantern)return false;const hurt=b.hp<(b.maxHp||1)*.5&&ART.lanternCrack,w=(b.wobble||0)*Math.sin(r.clock*65)*.08;
 r.draw('gruntShadow',b.x,0,b.z,0,.8,0,0,.4);return S.add(hurt?ART.lanternCrack:ART.lantern,{x:b.x+w,y:0,z:b.z,h:2.6,flash:b.flash>0?.5:0,sx:.5})!==false;}

export const GIMMICKS={
 crusher:{fam:'blade',name:'갑옷 조각',tip:'좀비 대장의 갑옷 조각이 피해를 막아요 · 갑옷부터 깨세요 (검술 계열이 빨리 깸)'},
 furnace:{fam:'tech',name:'용암 웅덩이',tip:'불 도깨비의 용암이 바닥에 남아요 · 밟지 마세요 (몸놀림 계열이 열을 막음)'},
 volt:{fam:'shot',name:'충전 석등',tip:'석등 2개가 거미 요괴를 지켜요 · 석등부터 베세요 (활·표창 계열이 빨리 끊음)'},
 frost:{fam:'boom',name:'얼음 갑옷',tip:'얼음 귀신이 얼음 갑옷을 둘러요 · 폭발로 깨세요 (부적 계열 유리)'},
 reactor:{fam:'blade',name:'열린 가슴',tip:'도깨비 왕의 가슴이 빛나며 열리면 그때 몰아치세요 · 더 아프게 들어가요 (검술 계열 유리)'},
};
const N={
 armor:.2,armorTake:.35,armorBlade:.35,armorOpen:2.5,              // 갑옷: 보스 체력의 20% · 갑옷 있는 동안 보스는 35%만 받음 · 칼날 카드 1장당 갑옷 +35%
 poolLife:3.5,poolMax:14,poolDmg:6,poolTick:.5,poolTech:.25,        // 용암: 3.5초 남음 · 0.5초마다 6 · 공학 카드 1장당 −25% (최소 25%)
 coilHp:.05,coilMin:60,coilTake:.5,coilShot:2,coilShotFam:.5,coilOpen:2, // 석등: 보스 체력의 5% · 석등 있는 동안 50% · 발사체는 석등에 2배(+던지기 카드당 0.5)
 iceFirst:4,iceEvery:10,iceHp:.06,iceTake:.35,iceBlast:3,iceBoom:.3,iceOpen:1.5, // 얼음: 4초 뒤 처음, 10초마다 · 보스 체력 6% · 폭발 3배 · 폭약 카드당 +30%
 coreAt:[.75,.5,.25],coreTime:5,coreOpen:2.5,coreMul:1.4,coreOver:1.8,coreFam:.15,coreShut:.8, // 기운 구슬: 체력 75·50·25%에서 5초 열림 · 1.4배(각성 1.8배) · 기운 구슬 카드당 +15% · 닫혀 있으면 80%
 bigHitBoss:.08,                                                     // 좀비 전용이던 '갑옷 관통'이 보스에게도 별 하나당 +8% (별 3개 +24%)
};
const me=a=>a.fighters[0];
const fam=(a,f)=>famCount(me(a),f);
export const gimmickOf=type=>GIMMICKS[type]||null;
// 이번 판 보스가 좋아하는 카드 계열 (카드 고를 때 '보스 유리' 표시)
export function favoredFam(a){const r=a?.run;if(!r)return null;return GIMMICKS[r.bossLook]?.fam||null;}
// 챕터 화면 한 줄: "갑옷 조각 → 칼날 계열 유리"
export function bossTip(type){const G=GIMMICKS[type];return G?`${G.name} → ${FAMILIES[G.fam].name} 계열 유리`:'';}

function open(a,e,t,text){e.opening=Math.max(e.opening||0,t);e.aiCool=Math.max(e.aiCool||0,t);a.burst(e.x,e.z,0xffe08a,22);a.shake=Math.max(a.shake,.3);a.hitstop=Math.max(a.hitstop||0,.08);
 a.event('bossOpen',text,{owner:e.id,x:e.x,y:(e.y||0)+3.4,z:e.z});}

// 매 프레임 (boss.js runBossTick이 부름)
export function gimmickTick(a,e,dt){
 const r=a.run,type=e.bossType;if(!GIMMICKS[type])return;
 let G=r.gim;if(!G||G.id!==e.id+':'+r.room){G=r.gim={id:e.id+':'+r.room,type,t:0};setup(a,e,G);a.event('runIntro',GIMMICKS[type].tip,{owner:0});}
 G.t+=dt;
 if(type==='furnace')tickPools(a,G,dt);
 if(type==='volt'){const alive=a.blocks.filter(b=>b.alive&&b.prop==='coil').length;if(G.coils>0&&alive<G.coils){G.coils=alive;
   if(alive===0)open(a,e,N.coilOpen,'석등 전부 깨기! 보호막 해제!');else a.event('bossOpen',`석등 깨기! 남은 석등 ${alive}`,{owner:e.id,x:e.x,y:(e.y||0)+3.4,z:e.z});}}
 if(type==='frost'){if(G.ice<=0&&G.t>=G.nextIce&&e.opening<=0){G.ice=G.iceMax=Math.round(e.maxHp*N.iceHp);a.effects.push({type:'shockRing',x:e.x,z:e.z,y:.3,life:.5,max:.5,big:true});a.event('bossMove','얼음 갑옷!',{owner:e.id,x:e.x,y:(e.y||0)+3.6,z:e.z,move:'ice'});}}
 if(type==='reactor'){G.exposed=Math.max(0,(G.exposed||0)-dt);const k=e.hp/e.maxHp;while(G.next<N.coreAt.length&&k<=N.coreAt[G.next]){G.next++;G.exposed=N.coreTime;open(a,e,N.coreOpen,'가슴이 열렸다! 지금 몰아치세요!');dropRunCore(a,e.x+1.6,e.z);}}
}
function setup(a,e,G){
 if(G.type==='crusher')G.armor=G.armorMax=Math.round(e.maxHp*N.armor);
 if(G.type==='furnace')G.pools=[];
 if(G.type==='volt'){const L=a.layout||{},xs=L.xScale||1,zs=L.zScale||1,hp=Math.max(N.coilMin,Math.round(e.maxHp*N.coilHp));
   for(const [x,z] of [[-5.2*xs,-3.2*zs],[5.2*xs,3.2*zs]])a.blocks.push({x,z,y:.9,w:.9,h:1.8,d:.9,hp,maxHp:hp,wobble:0,flash:0,alive:true,prop:'coil',partCount:0,mesh:'gm-coil',color:0x72fbf0});
   G.coils=2;}
 if(G.type==='frost'){G.ice=0;G.nextIce=N.iceFirst;}
 if(G.type==='reactor'){G.next=0;G.exposed=0;}
}

// 보스가 받는 피해 바꾸기 (core.js damage가 부름: 주인공이 보스를 때릴 때). src = 'melee' | 'shot' | 'blast'
export function bossDamageMod(a,e,dealt,src){
 const r=a.run,G=r?.gim;let d=dealt*(1+N.bigHitBoss*cardLevel(me(a),'bigHit'));
 if(!G||!GIMMICKS[e.bossType])return d;
 if(G.type==='crusher'&&G.armor>0){const hit=d*(1+N.armorBlade*fam(a,'blade'));G.armor=Math.max(0,G.armor-hit);G.flash=.15;d*=N.armorTake;
   a.burst(e.x,e.z,0xb8c2cc,6);if(G.armor<=0){shatter(a,e,0x8d99a6,0xe8742a);open(a,e,N.armorOpen,'갑옷 깨기! 지금 공격!');}}
 else if(G.type==='volt'&&G.coils>0){d*=N.coilTake;G.flash=.15;}
 else if(G.type==='frost'&&G.ice>0){const hit=d*(src==='blast'?N.iceBlast:1)*(1+N.iceBoom*fam(a,'boom'));G.ice=Math.max(0,G.ice-hit);G.flash=.15;d*=N.iceTake;
   a.burst(e.x,e.z,0xcfeeff,6);if(G.ice<=0){G.nextIce=G.t+N.iceEvery;shatter(a,e,0xcfeeff,0x7ff8ff);open(a,e,N.iceOpen,'얼음 깨짐! 지금 공격!');}}
 else if(G.type==='reactor')d*=G.exposed>0?(me(a).robot>0?N.coreOver:N.coreMul)*(1+N.coreFam*fam(a,'core')):N.coreShut;
 return d;
}
function shatter(a,e,c1,c2){a.burst(e.x,e.z,c1,26);a.burst(e.x,e.z,c2,14);a.effects.push({type:'shockRing',x:e.x,z:e.z,y:.4,life:.45,max:.45,big:true});a.event('barrelBoom','',{owner:0,x:e.x,y:1.6,z:e.z});}

// 발사체·폭발이 석등을 맞힐 때 배수 (shots.js가 부름)
export function blockShotMul(a,b){return b.prop==='coil'?N.coilShot+N.coilShotFam*fam(a,'shot'):1;}
// 석등이 부서질 때 (run-rooms propBreak가 부름)
export function coilBreak(a,b){a.burst(b.x,b.z,0x72fbf0,24);a.burst(b.x,b.z,0xffffff,10);a.effects.push({type:'shockRing',x:b.x,z:b.z,y:.4,life:.4,max:.4,big:true});a.shake=Math.max(a.shake,.25);a.event('barrelBoom','',{owner:0,x:b.x,y:1.6,z:b.z});return true;}

// 용암 웅덩이 (boss.js updateWarns: 불 도깨비의 용암 원이 터진 자리)
export function lavaPool(a,x,z,rad){const G=a.run?.gim;if(!G||G.type!=='furnace')return;G.pools.push({x,z,r:rad*.95,life:N.poolLife,tick:0});if(G.pools.length>N.poolMax)G.pools.shift();}
function tickPools(a,G,dt){const p=me(a),cut=Math.max(.25,1-N.poolTech*fam(a,'tech'));
 for(const o of G.pools){o.life-=dt;o.tick-=dt;if(o.tick<=0&&p.respawn<=0&&p.y<.5&&Math.hypot(p.x-o.x,p.z-o.z)<o.r){o.tick=N.poolTick;a.damage(p,N.poolDmg*cut,-1,p.x-o.x||.01,p.z-o.z,false,false,'warning');a.event('fuseCue',cut<1?'불길을 버텼다!':'앗 뜨거!',{owner:0,cue:cut<1?'time':'name',x:p.x,y:2.6,z:p.z});}}
 G.pools=G.pools.filter(o=>o.life>0);}

// 보스 막대 옆 짧은 상태 글 (game.js)
export function gimmickLabel(a,e){const G=a.run?.gim;if(!G||!e?.boss)return '';
 if(G.type==='crusher')return G.armor>0?`갑옷 ${Math.ceil(G.armor/G.armorMax*4)}/4`:'갑옷 깨기';
 if(G.type==='volt')return G.coils>0?`석등 ${G.coils}`:'보호막 해제';
 if(G.type==='frost')return G.ice>0?'얼음 갑옷':'';
 if(G.type==='reactor')return G.exposed>0?`가슴 열림 ${Math.ceil(G.exposed)}`:'';
 if(G.type==='furnace')return '용암 주의';return '';}

// ── 그림 ──
export function buildGimmickMeshes(r,Shape){
 r.mesh('gm-plate',new Shape().box(0,0,0,.95,.95,.2,0x6a4628).box(0,.24,.11,.8,.18,.04,0x9a6c46).box(0,-.24,.11,.8,.18,.04,0x9a6c46).box(0,0,.13,.14,.8,.04,0x4a3220)); // 나무 방패 (예전 쇠판)
 // 충전 석등: 받침 + 기둥 + 청록 고리 4개 + 꼭대기 구슬
 {const c=new Shape().cylinder(0,.15,0,.6,.3,0x6e695e,8).cylinder(0,.9,0,.3,1.3,0x8a8478,8).cylinder(0,1.62,0,.55,.4,0xa8a294,8).cylinder(0,1.65,0,.32,.3,0xffd36a,8).cylinder(0,2.0,0,.62,.14,0x6e695e,8);r.mesh('gm-coil',c);}
 r.mesh('gm-spark-light',new Shape().box(0,0,0,.14,.14,.5,0x9ffcff));
 r.mesh('gm-ice-light',new Shape().cylinder(0,1.3,0,1.05,2.6,0xbfefff,6).cylinder(0,2.7,0,.6,.3,0xe8f8ff,6));
 r.mesh('gm-core-light',new Shape().ring(1,.12,0xffb03a,24).cylinder(0,0,0,.55,.04,0xffe070,16));
 r.mesh('gm-lava-light',new Shape().cylinder(0,0,0,1,.02,0xd8501a,16).cylinder(0,.012,0,.62,.02,0xff9a2a,12).cylinder(0,.024,0,.28,.02,0xffe070,8));
}
export function drawGimmicks(r,a){
 const G=a.run?.gim,e=a.fighters?.[1];if(!G||!e?.boss||e.respawn>0)return;const sc=e.bossScale||1.35,t=r.clock,fl=(G.flash=Math.max(0,(G.flash||0)-1/60))>0?.6:0;
 if(G.type==='crusher'&&G.armor>0){const n=Math.ceil(G.armor/G.armorMax*4);for(let i=0;i<n;i++){const an=(e.angle||0)+i*Math.PI/2+Math.PI/4,R=1.05*sc;const px=e.x+Math.sin(an)*R,py=(e.y||0)+1.5*sc,pz=e.z+Math.cos(an)*R;if(!(ART.plate&&r.sprites?.add(ART.plate,{x:px,y:py,z:pz,h:.72*sc,rot:Math.sin(t*3+i)*.25,flash:fl})))r.draw('gm-plate',px,py,pz,an,sc*.9,fl);}}
 if(G.type==='volt')for(const b of a.blocks)if(b.alive&&b.prop==='coil'){const dx=e.x-b.x,dz=e.z-b.z,L=Math.hypot(dx,dz),an=Math.atan2(dx,dz),n=Math.max(2,Math.floor(L/.7));
   for(let i=1;i<n;i++){const k=i/n,j=Math.sin(t*40+i*2.3)*.18;r.draw('gm-spark-light',b.x+dx*k+Math.cos(an)*j,1.7-k*.2+Math.sin(t*33+i)*.15,b.z+dz*k-Math.sin(an)*j,an,1,1.2,0,.55+.35*Math.sin(t*25+i));}}
 if(G.type==='frost'&&G.ice>0){const k=.4+.6*G.ice/G.iceMax;/* 얼음이 깎일수록 땅 기준으로 낮아짐 */if(!(ART.iceArmor&&r.sprites?.add(ART.iceArmor,{x:e.x,y:e.y||0,z:e.z+.05,h:3.3*sc*k,sx:.5/k,flash:fl,alpha:.92})))r.draw('gm-ice-light',e.x,e.y||0,e.z,t*.2,[sc,sc*k,sc],.6+fl,0,.38);}
 if(G.type==='reactor'&&G.exposed>0){const p=1+.12*Math.sin(t*12),S=r.sprites;if(ART.core&&ART.ring&&S){S.add(ART.ring,{x:e.x,y:.21,z:e.z,h:3.2*sc*p,flat:true,rot:t*1.2,alpha:.9});S.add(ART.core,{x:e.x,y:(e.y||0)+1.55*sc,z:e.z+.1,h:1.5*sc*p,rot:-t*.8,glow:true});S.add(ART.core,{x:e.x,y:(e.y||0)+1.55*sc,z:e.z+.1,h:1.1*sc*p,rot:-t*.8,top:true});}else{r.draw('gm-core-light',e.x,.3,e.z,t*2,sc*1.3*p,1.4,0,.85);r.draw('gm-core-light',e.x,(e.y||0)+2.2*sc,e.z,-t*3,sc*.6*p,1.6,0,.9);}}
 if(G.type==='furnace')for(const o of G.pools){const k=Math.min(1,o.life/.6),b=.8+.3*Math.sin(t*6+o.x);if(!(ART.lava&&r.sprites?.add(ART.lava,{x:o.x,y:.2,z:o.z,h:o.r*2.1*k*(1+.04*Math.sin(t*5+o.z)),flat:true,rot:o.x+o.z,alpha:.92*k})))r.draw('gm-lava-light',o.x,.2,o.z,o.x+o.z,[o.r*k,1,o.r*k],b,0,.75*k);}
}
