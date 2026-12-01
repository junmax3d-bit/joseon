export const CARRIER_CHASE_RANGE=9;
import {sawState,wallSaws} from './wall-saws.js';
export function aiSkill(layout,stage){const tier=layout.family||0,round=stage>=24?5:stage%5;return {tier,round,interval:Math.max(.28,.8-tier*.1-round*.025),lookahead:.7+tier*.2};}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function dangerAt(a,x,z){const scale=a.layout.zScale||1;if(Math.abs(x)>9||Math.abs(z)>7.3*scale)return true;if(a.hazardStatus?.phase!=='idle'&&a.options.hazardPeriod&&a.hazardPoints().some(h=>Math.hypot(x-h.x,z-h.z)<2.8))return true;return wallSaws(a.layout).some(s=>sawState(a.layout.family,a.elapsed,s.group)!=='idle'&&Math.hypot(x-s.x,z-s.z)<1.5);}
export function navigate(a,f,target){
// Inside a newly activated hazard, allow outward steps through its interior.
// Treating every nearby hazardous cell as impassable strands the robot at the center.
if(dangerAt(a,f.x,f.z)){
 const scale=a.layout.zScale||1,spots=a.hazardStatus?.phase!=='idle'&&a.options.hazardPeriod?a.hazardPoints().map(h=>({...h,r:2.8})):[];
 for(const saw of wallSaws(a.layout))if(sawState(a.layout.family,a.elapsed,saw.group)!=='idle')spots.push({...saw,r:1.5});
 const clearance=(x,z)=>spots.length?Math.min(...spots.map(h=>Math.hypot(x-h.x,z-h.z)-h.r)):0;
 let best=null;
 for(let i=0;i<8;i++){const angle=i*Math.PI/4,x=Math.sin(angle),z=Math.cos(angle),nx=f.x+x,nz=f.z+z;
  if(Math.abs(nx)>9||Math.abs(nz)>7.3*scale||a.blocks.some(b=>b.alive&&Math.abs(nx-b.x)<b.w/2+.55&&Math.abs(nz-b.z)<b.d/2+.55))continue;
  const score=clearance(nx,nz)-distance({x:nx,z:nz},target)*.01;
  if(!best||score>best.score)best={x,z,score};
 }
 if(best){f.aiRoute=null;return {x:best.x,z:best.z};}
}
const skill=aiSkill(a.layout,a.options.stage),step=1,zmax=Math.floor(7.3*(a.layout.zScale||1)),rawBlocked=(x,z)=>Math.abs(x)>9*(a.layout.xScale||1)||Math.abs(z)>zmax||a.blocks.some(b=>b.alive&&Math.abs(x-b.x)<b.w/2+.55&&Math.abs(z-b.z)<b.d/2+.55)||dangerAt(a,x,z),key=(x,z)=>x+','+z,cache=new Map(),blocked=(x,z)=>{const k=key(x,z);if(!cache.has(k))cache.set(k,rawBlocked(x,z));return cache.get(k);};
if(!f.aiRoute||a.elapsed>=(f.aiRouteUntil||0)||distance(f.aiRouteGoal||target,target)>1.5){const start={x:Math.round(f.x),z:Math.round(f.z)},goal={x:Math.round(target.x),z:Math.round(target.z)},queue=[start],parents=new Map([[key(start.x,start.z),null]]);let closest=start,best=distance(start,goal);for(let i=0;i<queue.length;i++){const p=queue[i],d=distance(p,goal);if(d<best){best=d;closest=p;}if(d<.1)break;for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){const x=p.x+dx,z=p.z+dz,k=key(x,z);if(parents.has(k)||blocked(x,z))continue;parents.set(k,p);queue.push({x,z});}}const route=[];for(let p=closest;p&&parents.get(key(p.x,p.z));p=parents.get(key(p.x,p.z)))route.unshift(p);f.aiRoute=route;f.aiRouteGoal={x:target.x,z:target.z};f.aiRouteUntil=a.elapsed+skill.interval;}
while(f.aiRoute.length&&distance(f,f.aiRoute[0])<.4)f.aiRoute.shift();let p=f.aiRoute[0]||target,dx=p.x-f.x,dz=p.z-f.z,l=Math.hypot(dx,dz);if(l<.1)return {x:0,z:0};dx/=l;dz/=l;
if(dangerAt(a,f.x+dx*skill.lookahead,f.z+dz*skill.lookahead)){let best=null;for(let i=0;i<8;i++){const angle=i*Math.PI/4,x=Math.sin(angle),z=Math.cos(angle),nx=f.x+x*skill.lookahead,nz=f.z+z*skill.lookahead;if(blocked(nx,nz))continue;const score=distance({x:nx,z:nz},target);if(!best||score<best.score)best={x,z,score};}return best||{x:0,z:0};}return {x:dx,z:dz};}
export function tacticalTarget(a,f,target,enemy){const skill=aiSkill(a.layout,a.options.stage);if(!['recover','flee','defend'].includes(f.intent)&&a.elapsed<(f.aiThinkAt||0)&&f.aiTacticalTarget&&!(f.aiTacticalTarget.respawn>0)&&f.aiTacticalTarget.life!==0&&f.aiTacticalTarget.alive!==false)return {target:f.aiTacticalTarget,enemy:f.aiCombatTarget||enemy,intent:f.aiIntent};f.aiThinkAt=a.elapsed+skill.interval;
const opponents=a.fighters.filter(e=>e!==f&&e.respawn<=0&&e.spawnGlow<=0),closest=list=>list.sort((u,v)=>distance(u,f)-distance(v,f))[0];
// 기운 구슬 추격전(2테마부터): 기운 구슬 2개를 든 상대는 누구든 멀리서도 쫓는다 (각성 직전 저지).
if(skill.tier>=1&&f.robot<=0&&!['recover','flee','defend'].includes(f.intent)){const carrier=closest(opponents.filter(e=>e.cores>=2&&e.robot<=0));if(carrier&&distance(carrier,f)<CARRIER_CHASE_RANGE){f.aiTacticalTarget=carrier;f.aiCombatTarget=carrier;f.aiIntent=f.intent='steal';return {target:carrier,enemy:carrier,intent:'steal'};}}
if(skill.tier>=2&&f.robot<=0&&!['recover','flee','defend'].includes(f.intent)){const leader=closest(opponents.filter(e=>e.cores>=2));const device=closest(a.turrets.filter(t=>t.life>0&&t.owner!==f.id&&distance(t,f)<5&&['cannon','rapid','repair','shield'].includes(t.type)));if(leader&&distance(leader,f)<6){target=enemy=leader;f.intent='steal';}else if(device){target=enemy=device;f.intent='breakDevice';}}
if(skill.tier>=3&&enemy&&enemy.id!==undefined&&['fight','hunt'].includes(f.intent)&&distance(f,enemy)>2&&distance(f,enemy)<5&&['runner','scout'].includes(f.frame)){const dx=f.x-enemy.x,dz=f.z-enemy.z,l=Math.hypot(dx,dz)||1,side=f.id%2?1:-1;target={x:enemy.x-dz/l*1.7*side,z:enemy.z+dx/l*1.7*side};f.intent='flank';}
if(skill.tier>=3&&enemy?.combo===3&&enemy.attack>0&&distance(f,enemy)<3.2&&f.attack<=0&&f.windup<=0){const angle=enemy.attackAngle??enemy.angle,side=f.id%2?1:-1;target={x:f.x+Math.cos(angle)*2*side,z:f.z-Math.sin(angle)*2*side};f.intent='evadeHeavy';}
if(skill.tier>=4&&enemy?.id!==undefined&&['fight','hunt','flank'].includes(f.intent)&&distance(f,enemy)<5&&(Math.abs(enemy.x)>6||Math.abs(enemy.z)>5)){target={x:enemy.x*.8,z:enemy.z*.8};f.intent='wallPressure';}
if(skill.tier>=4&&a.coreWarning&&f.cores<2&&!['recover','flee','defend'].includes(f.intent)){target=a.coreWarning;f.intent='contest';}
f.aiTacticalTarget=target;f.aiCombatTarget=enemy;f.aiIntent=f.intent;return {target,enemy,intent:f.intent};}
