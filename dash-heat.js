import {zfxInkLine,zfxInkFlash} from './zfx.js';
// 대시 과열 (간편 조작, 내 검객만)
// 처음엔 모든 검객이 대시 1번. '연속 대시' 카드로만 연속 2~3번까지.
// 검객마다 과열 배수(baseDash)·대시 길이(baseLunge)가 다름 (progression.js ROSTER add.dashRate · add.lunge)
// 몰아 쓸수록 과열이 확 길어짐: 1번 → 3초, 2번 연속 → 6초, 3번 연속 → 9초 뒤에 (예전 1.5·4·8은 너무 짧아 대시만 누르게 됨, 3·7·12는 이어 쓸 이득이 없었음) 다시 쓸 수 있음.
// '연속'은 직전 대시 뒤 CHAIN_WINDOW초 안에 다시 쓴 것. 그 뒤로는 과열이 다 식어야 다시 씀.
// → 아무 때나 쓰는 게 아니라, 적을 모았다가 한 번에 몰아 썰지 / 짧게 끊어 쓸지 고르게 함.
// f.dashHeat = 지금 이어 쓴 대시 수, f.dashLock = 남은 과열(초), f.dashLockMax = 이번 과열 전체(초), f.dashChainT = 직전 대시 뒤 지난 시간
export const DASH_LOCK=[3,6,9],CHAIN_WINDOW=.9,DASH_MAX_CAP=3;
// 한 번에 여러 마리를 베면 과열이 줄어듦: 이번 연속 대시로 벤 좀비가 MULTI_N마리 이상이면 남은 과열 × MULTI_KEEP, MULTI_N2마리 이상이면 × MULTI_KEEP2
// (연속으로 몰아 벨수록 이득 → "모았다가 한 번에 썰기")
export const MULTI_N=4,MULTI_KEEP=.6,MULTI_N2=8,MULTI_KEEP2=.4;
// 대시 베기 피해: 이어 쓸수록 셈 (1·2·3번째). 주먹(서서 때리기): 1·2·3번째 (예전 14·17·24)
export const DASH_HITS=[14,20,28],PUNCH=[6,7,9,11];   /* 2026-12-06 사용자 「칼은 활보다 약해야, 키우려면 아주 많이 키워야」: 14·16·22·24 → 6·7·9·11 (칼 초당 약 41 → 18, 활 약 35) */
export const SWORD={bonusK:.4};   // 공격력 강화(대장간·날 선 검·장비)는 칼엔 40%만 (활은 80%)   // 베기 1·2·3·4타 (4타 = 회오리. 예전 주먹 3타 16·20·28)
export const dashHit=f=>DASH_HITS[Math.min(DASH_HITS.length,Math.max(1,f.dashHeat||1))-1];
// 아슬아슬 회피: 이번 과열의 GRAZE_PART만큼 줄임 (최소 1초)
export const GRAZE_PART=.3;
// 내 검객 베기 피해: 카드 '무거운 주먹'(punchBonus) · '회전 마무리'(finishPow: 4타 회오리 +30%씩)
export const punchDmg=(f,combo)=>(combo>=4?PUNCH[3]*(1+.3*(f.finishPow||0)):PUNCH[Math.max(0,Math.min(3,(combo||1))-1)])+(f.punchBonus||0);
// 과열 시간 배수: 카드(냉각 팬)·검객·칼날 3장 보너스는 줄이고, 양날 카드(쇠붙이 갑옷)는 늘림
export const dashRate=f=>(f.dashRate||1)*(f.famDash||1)*(f.baseDash||1)*(f.dashHot||1)*((f.dashHeat||0)>=2?(f.chainRate||1):1);
export const dashMax=f=>Math.max(1,Math.min(DASH_MAX_CAP,1+(f.baseExtra||0)+(f.dashExtra||0)));
export const lockFor=(f,n)=>DASH_LOCK[Math.min(DASH_LOCK.length,Math.max(1,n))-1]*dashRate(f);
const chainOpen=f=>(f.dashHeat||0)>0&&(f.dashChainT??99)<CHAIN_WINDOW&&f.dashHeat<dashMax(f);
export const canDash=f=>(f.dashLock||0)<=0||chainOpen(f);
// 대시 한 번 씀
export function dashUse(a,f){const n=(f.dashLock||0)>0?(f.dashHeat||0)+1:1;f.dashHeat=n;if(n===1){f.chainHits=0;f.multiDone=null;}f.dashChainT=0;f.dashLock=f.dashLockMax=lockFor(f,n);f.overheat=n>=2&&n>=dashMax(f);
 if(f.overheat)a.event('dashOverheat',`과열! ${Math.round(f.dashLock*10)/10}초`,{owner:0,x:f.x,y:f.y+2.4,z:f.z});}
// 매 화면
export function dashTick(a,f,dt){counterTick(f,dt);f.dashChainT=(f.dashChainT??99)+dt;if(!(f.dashLock>0))return;f.dashLock-=dt;
 if(f.dashLock<=0){const was=f.overheat;f.dashLock=0;f.dashHeat=0;f.overheat=false;if(was)a.event('dashCooled','',{owner:0});a.event('lungeReady','',{owner:0});}}
// 과열을 sec초 줄임 (아슬아슬 회피·식히는 주먹·여러 마리 베기). 다 식으면 바로 다시 씀
export function dashRefund(f,sec){if(!(f.dashLock>0))return;f.dashLock=Math.max(.001,f.dashLock-sec);}
export function dashReset(a,f){const was=f.overheat,locked=f.dashLock>0;f.dashLock=0;f.dashHeat=0;f.overheat=false;if(was)a.event('dashCooled','',{owner:0});if(locked)a.event('lungeReady','',{owner:0});}
export const grazeRefund=f=>Math.max(1,GRAZE_PART*(f.dashLockMax||0));
// 대시가 끝났을 때: 이번 대시로 벤 좀비 수에 따라 보상
export function dashEnd(a,f){const gr=a.horde?.grunts||[],n=(f.lungeHits||[]).filter(h=>typeof h==='object'&&gr.includes(h)&&!h.under).length;f.lastDashHits=n;f.chainHits=(f.chainHits||0)+n;const all=f.chainHits;
 if(all>=MULTI_N&&f.dashLock>0&&!f.multiDone?.[f.dashHeat]){(f.multiDone??={})[f.dashHeat]=1;f.dashLock=Math.max(.001,f.dashLock*(all>=MULTI_N2?MULTI_KEEP2:MULTI_KEEP));a.hitstop=Math.max(a.hitstop||0,.07);a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.4,life:.35,max:.35});a.event('dashMulti',`${all}마리 베기! 과열 ${all>=MULTI_N2?'크게 ':''}감소`,{owner:0,x:f.x,y:f.y+2.6,z:f.z});}}
// 공격 버튼 표시: cap칸, whole칸 켜짐, 다음 칸 채움 정도
export function dashHud(f){const cap=dashMax(f);if(!(f.dashLock>0))return {cap,whole:cap,fill:0,over:false};
 if(chainOpen(f))return {cap,whole:cap-f.dashHeat,fill:0,over:false};
 return {cap,whole:0,fill:1-f.dashLock/(f.dashLockMax||1),over:!!f.overheat};}

// ── 일섬(一閃) · 반격 (2026-12-04 사용자 요청 「진짜 재밌게」: 검객다운 한 방) ──
// 1) 좀비를 ISSEN.kills마리 베면 대시 버튼이 금빛 → 다음 대시가 「일섬」
// 2) 아슬아슬 회피(대시 무적 중 공격이 닿음)를 하면 ISSEN.counterT초 동안 「반격!」 → 다음 대시가 일섬(피해 ×counterMul)
// 일섬: 평소보다 boost배 멀리 · 과열 없이 · 무적. 지나간 뒤 wait초 멈췄다가 지나온 먹선 위 좀비가 한꺼번에 베임 (일반 좀비는 한 방)
export const ISSEN={kills:14,counterT:1.8,counterMul:1.5,boost:1.75,inv:.42,wait:.22,width:1.55,dmg:40,bigPart:.4,bigMin:40,foeDmg:36};
export const issenReady=f=>(f?.counterT||0)>0||(f?.issenCharge||0)>=ISSEN.kills;
export const issenFill=f=>(f?.counterT||0)>0?1:Math.min(1,(f?.issenCharge||0)/ISSEN.kills);
// 좀비를 벨 때마다 (horde.js killGrunt). 일섬으로 벤 것은 안 셈
export function issenGain(a){const f=a.fighters?.[0];if(!f||!a.simple||a.issenCutting)return;const was=issenReady(f);f.issenCharge=Math.min(ISSEN.kills,(f.issenCharge||0)+1);if(!was&&issenReady(f)&&!a.run)a.event('issenReady','일섬 준비!',{owner:0,x:f.x,y:(f.y||0)+2.6,z:f.z});}
// 대시를 시작할 때 (core.js lunge): 일섬이면 true
export function issenStart(a,f){if(f.id!==0||!a.simple||a.training||!issenReady(f))return false;const counter=(f.counterT||0)>0;if(counter)f.counterT=0;else f.issenCharge=0;f.issen=counter?'counter':'charge';f.issenFrom={x:f.x,z:f.z};f.inv=Math.max(f.inv||0,ISSEN.inv);a.hitstop=Math.max(a.hitstop||0,.05);a.event('issenDash',counter?'반격 일섬!':'일섬!',{owner:0,x:f.x,y:(f.y||0)+2.6,z:f.z,counter});return true;}
export const issenBoost=f=>f?.issen?ISSEN.boost:1;
// 대시가 끝났을 때: 먹선을 남기고 잠깐 뒤 베기
export function issenEnd(a,f){if(!f.issen)return;const s=f.issenFrom||{x:f.x,z:f.z};(a.issenCuts||(a.issenCuts=[])).push({x0:s.x,z0:s.z,x1:f.x,z1:f.z,t:ISSEN.wait,counter:f.issen==='counter'});zfxInkLine(a,s.x,s.z,f.x,f.z,ISSEN.wait);f.issen=null;f.issenFrom=null;}
// 매 화면 (core.js). hurt = horde.js hurtGrunt (서로 부르는 파일이라 넘겨받음)
export function issenTick(a,dt,hurt){const L=a.issenCuts;if(!L?.length)return;for(let i=L.length-1;i>=0;i--){const c=L[i];c.t-=dt;if(c.t>0)continue;L.splice(i,1);issenCut(a,c,hurt);}}
function segDist(x,z,c){const dx=c.x1-c.x0,dz=c.z1-c.z0,l2=dx*dx+dz*dz||1e-6,t=Math.max(0,Math.min(1,((x-c.x0)*dx+(z-c.z0)*dz)/l2));return Math.hypot(x-(c.x0+dx*t),z-(c.z0+dz*t));}
function issenCut(a,c,hurt){const p=a.fighters[0],l=Math.hypot(c.x1-c.x0,c.z1-c.z0)||1,ux=(c.x1-c.x0)/l,uz=(c.z1-c.z0)/l,mul=c.counter?ISSEN.counterMul:1;let n=0;a.issenCutting=true;
 try{for(const g of [...(a.horde?.grunts||[])]){if(g.dead||!g.landed||g.under||g.hide||segDist(g.x,g.z,c)>ISSEN.width*(g.size||1))continue;const big=!!g.mod||g.kind==='charger'||g.kind==='cannon';const dmg=big?Math.max(ISSEN.bigMin,g.maxHp*ISSEN.bigPart)*mul:Math.max(ISSEN.dmg*mul,g.hp+1);const side=((g.x-c.x0)*uz-(g.z-c.z0)*ux)>=0?1:-1;g.lastCrit=true;if(hurt(a,g,dmg,ux*.6-uz*side*.8,uz*.6+ux*side*.8,9,true))n++;}
 for(const e of a.fighters){if(e===p||e.respawn>0||e.dropIn>0||segDist(e.x,e.z,c)>ISSEN.width+.4)continue;if(a.damage(e,ISSEN.foeDmg*mul,0,ux,uz,true,false,'weak'))n++;}}finally{a.issenCutting=false;}
 a.hitstop=Math.max(a.hitstop||0,n?.13:.05);a.shake=Math.max(a.shake||0,n?.32:.12);zfxInkFlash(a,c);
 a.event('issenCut',n?`일섬! ${n}베기`:'일섬!',{owner:0,x:p.x,y:(p.y||0)+3,z:p.z,n,counter:c.counter});}
// 매 화면: 반격 시간 줄이기 (dashTick에서)
export function counterTick(f,dt){if(f.counterT>0)f.counterT=Math.max(0,f.counterT-dt);}
