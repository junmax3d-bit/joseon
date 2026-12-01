// 방 규칙 (작업 지시서): 지도 칸에 붙은 규칙 하나가 그 방 동안만 켜진다. 이름·설명은 run-map.js의 RULES.
// - 정전: 화면이 어두워지고 내 주변만 보임 (그리기는 room-gate.js ruleHud) · 엽전 2배
// - 기운 구슬 비: 보따리 좀비 +2
// - 무너지는 바닥: 시간이 지나면 바깥 바닥부터 꺼짐. 꺼진 곳에 서 있으면 피해 · 희귀 카드
// - 저중력: 맞으면 더 멀리 날아감 (core.js strainMult, horde.js hurtGrunt가 lowGravOn을 봄) · 엽전 1.5배
import {hurtGrunt} from './horde.js';

export const CRUMBLE_START=5,CRUMBLE_TIME=22,CRUMBLE_KEEP=.58,CRUMBLE_DMG=6,CRUMBLE_TICK=.5,LOW_GRAV=1.7;

export const lowGravOn=a=>a.run?.rule==='lowGrav'&&a.run.phase==='fight';

// 방을 시작할 때: 적 목록(list)과 보상 배율을 바꾸고 안내를 띄움
export function applyRule(a,list){
  const r=a.run;if(r.rule==='crumble')r.rule=null;const k=r.rule;r.crumbleT=0;r.crumbleTick=0;if(!k)return;   // 무너지는 바닥(노란 테두리·검은 바깥)은 2026-11-29 사용자 요청으로 뺌 — 저장된 지도에 남아 있어도 끔
  if(k==='blackout')r.boltMul*=2;
  if(k==='lowGrav')r.boltMul*=1.5;
  if(k==='crumble')r.minRarity='rare';
  if(k==='coreRain')list.splice(2,0,'carrier','carrier');
  a.event('runRule',RULE_TEXT[k],{owner:0,rule:k});
}
const RULE_TEXT={blackout:'작업 지시: 정전 — 내 주변만 보여요',coreRain:'작업 지시: 기운 구슬 비 — 보따리 좀비가 몰려와요',crumble:'작업 지시: 무너지는 바닥 — 가운데로!',lowGrav:'작업 지시: 저중력 — 맞으면 멀리 날아가요'};

// 무너지는 바닥: 아직 남은 바닥의 반 크기 (1 = 전부 남음)
const CRUMBLE_ON=false;   // 무너지는 바닥 켜기/끄기 (2026-11-29 끔)
export function crumbleKeep(a){const r=a.run;if(!CRUMBLE_ON||r?.rule!=='crumble')return 1;const t=Math.max(0,(r.crumbleT||0)-CRUMBLE_START)/CRUMBLE_TIME;return 1-(1-CRUMBLE_KEEP)*Math.min(1,t);}
const half=a=>({x:8.4*(a.layout?.xScale||1),z:6.4*(a.layout?.zScale||1)});

export function updateRule(a,dt){
  const r=a.run;if(!CRUMBLE_ON||r?.rule!=='crumble'||r.phase!=='fight')return;
  r.crumbleT=(r.crumbleT||0)+dt;r.crumbleTick=(r.crumbleTick||0)-dt;if(r.crumbleTick>0)return;r.crumbleTick=CRUMBLE_TICK;
  const k=crumbleKeep(a);if(k>=1)return;const H=half(a),hx=H.x*k,hz=H.z*k,out=u=>Math.abs(u.x)>hx||Math.abs(u.z)>hz;
  const p=a.fighters[0];if(p&&p.respawn<=0&&out(p)){const l=Math.hypot(p.x,p.z)||1;a.damage(p,CRUMBLE_DMG,-1,-p.x/l,-p.z/l,false,false,'normal');p.knockX-=p.x/l*4;p.knockZ-=p.z/l*4;a.event('crumbleHit','바닥이 꺼져요!',{owner:0,x:p.x,y:2,z:p.z});}
  for(const g of a.horde?.grunts||[])if(!g.dead&&g.landed&&out(g))hurtGrunt(a,g,CRUMBLE_DMG*2,-g.x||.01,-g.z,3,false);
}

// 방이 끝나면 규칙을 끔
export function clearRule(a){const r=a.run;if(!r)return;r.rule=null;r.crumbleT=0;}

// 그리기: 무너진 바깥 바닥 (검은 구멍 띠 4개 + 주황 테두리)
export function drawRule(rr,a){
  const k=crumbleKeep(a);if(k>=1)return;const H=half(a),hx=H.x*k,hz=H.z*k,X=H.x+1.2,Z=H.z+1.2,y=.17;
  const band=(x,z,w,d)=>{if(w>.05&&d>.05)rr.draw('prop-hole',x,y,z,0,[w,1,d]);};
  band(0,-(hz+Z)/2,X*2,Z-hz);band(0,(hz+Z)/2,X*2,Z-hz);band(-(hx+X)/2,0,X-hx,hz*2);band((hx+X)/2,0,X-hx,hz*2);
  const glow=.4+.3*Math.sin(rr.clock*8);
  rr.draw('prop-hole-edge',0,y+.01,-hz,0,[hx*2,1,1],glow);rr.draw('prop-hole-edge',0,y+.01,hz,0,[hx*2,1,1],glow);
  rr.draw('prop-hole-edge',-hx,y+.01,0,Math.PI/2,[hz*2,1,1],glow);rr.draw('prop-hole-edge',hx,y+.01,0,Math.PI/2,[hz*2,1,1],glow);
}
