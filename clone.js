// 분신술 카드: 싸우는 중 일정 시간마다 먹빛 분신이 내 둘레에 나타나 잠깐 함께 싸우고 먹물로 흩어진다.
// 분신은 혼자서도 가까운 좀비를 베고, 내가 베거나 대시하면 같은 순간 같은 기술을 따라 쓴다 (거울처럼).
// 힘은 내 공격의 절반 (카드 강화·검 피해 보너스도 절반씩 따라옴). 그리기는 sprite-actors.js drawClones.
import {hurtGrunt} from './horde.js';
import {punchDmg} from './dash-heat.js';
import {comboOf} from './hero-combo.js';

export const CLONE={
  every:15,    // 몇 초마다 나타나나
  life:6,      // 몇 초 동안 싸우나
  dmg:.5,      // 내 공격의 몇 배
  speed:6.5,   // 걷는 빠르기
  reach:1.7,   // 베는 거리
  rest:.35,    // 혼자 벨 때 다음 베기까지 쉬는 시간
  dash:{time:.22,speed:16,hit:1.4,dmg:20},
};

const nearGrunt=(a,x,z,max=99)=>{let best=null,bd=max;for(const g of a.horde?.grunts||[]){if(g.dead||!g.landed)continue;const d=Math.hypot(g.x-x,g.z-z);if(d<bd){bd=d;best=g;}}return best;};

function startSlash(c){
  c.combo=(c.combo%3)+1;const K=comboOf(c.combo);
  c.attackDuration=K.dur;c.attackHitTime=K.hit;c.attack=K.dur;c.hitDone=false;}

function slashHit(a,c,p){
  const dmg=(punchDmg(p,c.combo)+(p.damageBonus||0))*CLONE.dmg;let n=0;
  const fx=Math.sin(c.angle),fz=Math.cos(c.angle);
  for(const g of a.horde.grunts){if(g.dead||!g.landed)continue;const dx=g.x-c.x,dz=g.z-c.z,d=Math.hypot(dx,dz);
    if(d>CLONE.reach+(g.r||.4)||(d>.5&&(dx*fx+dz*fz)/d<.1))continue;
    if(hurtGrunt(a,g,dmg,dx,dz,2.2))n++;}
  if(n){a.event('cloneHit','',{owner:0,x:c.x,y:1,z:c.z});a.effects.push({type:'shockRing',x:c.x+fx*.9,z:c.z+fz*.9,y:.8,life:.18,max:.18});}}

function startDash(a,c){
  const g=nearGrunt(a,c.x,c.z,8);if(g)c.angle=Math.atan2(g.x-c.x,g.z-c.z);
  c.lungeTimer=CLONE.dash.time;c.dashHit=new Set();c.attack=0;}

function spawn(a,p,n){
  for(let i=0;i<n;i++){const ang=(p.angle||0)+Math.PI+(i-(n-1)/2)*1.3,x=p.x+Math.sin(ang)*1.6,z=p.z+Math.cos(ang)*1.6;
    a.clones.push({x,z,y:0,angle:p.angle||0,life:CLONE.life,maxLife:CLONE.life,attack:0,combo:0,lungeTimer:0,cool:.2+i*.15,walkDistance:0,gaitMoving:false,flash:0,robot:0,slot:i});
    a.burst?.(x,z,0x3b4f8f,10);a.effects.push({type:'shockRing',x,z,y:.2,life:.35,max:.35});}
  a.event('cloneSummon','분신술!',{owner:0,x:p.x,y:3,z:p.z});}

// shadow: 그림자 검진(진화, evolve.js) — 이만큼의 분신이 사라지지 않고 늘 곁에 있음
export function cloneUpdate(a,dt,lv,shadow=0){
  a.clones??=[];
  const r=a.run,p=a.fighters[0];
  // 분신이 사라질 때: 먹물로 흩어짐
  for(const c of a.clones)if(c.life<=0&&!c.gone){c.gone=1;a.burst?.(c.x,c.z,0x24304f,12);a.effects.push({type:'shockRing',x:c.x,z:c.z,y:.3,life:.3,max:.3});}
  a.clones=a.clones.filter(c=>!c.gone);
  if(!p)return;
  if(!lv||!r||p.respawn>0||r.phase!=='fight'){if(r&&r.phase!=='fight')for(const c of a.clones)c.life=Math.min(c.life,.01);if(r)r.cloneT=Math.min(r.cloneT??1.5,1.5);trackPlayer(p);return;}
  r.cloneT=(r.cloneT??1.5)-dt;if(shadow){for(const c of a.clones){c.life=Math.max(c.life,1);c.shadow=true;}if(r.cloneT<=0&&a.clones.length<shadow){r.cloneT=1;spawn(a,p,shadow-a.clones.length);}}else if(r.cloneT<=0&&!a.clones.length){r.cloneT=CLONE.every;spawn(a,p,lv);}
  // 내가 기술을 쓰는 순간을 알아챔 → 분신도 따라 씀
  const swung=(p.attack||0)>(p._cAtk||0)+.01,dashed=((p.lungeTimer||0)>(p._cLunge||0)+.01)||(p.dashState==='charge'&&p._cDash!=='charge');
  trackPlayer(p);
  for(const c of a.clones){
    c.life-=dt;c.cool-=dt;c.flash=0;
    if(c.lungeTimer>0){   // 대시 베기: 앞으로 쭉 미끄러지며 지나가는 좀비를 벰
      c.lungeTimer-=dt;const s=CLONE.dash.speed*dt;c.x+=Math.sin(c.angle)*s;c.z+=Math.cos(c.angle)*s;c.gaitMoving=false;
      for(const g of a.horde?.grunts||[]){if(g.dead||!g.landed||c.dashHit.has(g))continue;if(Math.hypot(g.x-c.x,g.z-c.z)<CLONE.dash.hit){c.dashHit.add(g);hurtGrunt(a,g,(CLONE.dash.dmg+(p.damageBonus||0))*CLONE.dmg,g.x-c.x,g.z-c.z,3.5);}}
      continue;}
    if(c.attack>0){c.attack-=dt;if(!c.hitDone&&c.attackDuration-c.attack>=c.attackHitTime){c.hitDone=true;slashHit(a,c,p);}c.gaitMoving=false;continue;}
    const g=nearGrunt(a,c.x,c.z);
    if(dashed){c.angle=p.angle||c.angle;startDash(a,c);continue;}   /* 좀비가 멀면 내 대시 방향 그대로 */
    if(g){const dx=g.x-c.x,dz=g.z-c.z,d=Math.hypot(dx,dz);c.angle=Math.atan2(dx,dz);
      if(d<CLONE.reach+(g.r||.4)*.5){c.gaitMoving=false;if(swung||c.cool<=0){startSlash(c);c.cool=CLONE.rest+(c.attackDuration||.4);}continue;}
      if(swung&&d<CLONE.reach*2){startSlash(c);c.cool=CLONE.rest+(c.attackDuration||.4);continue;}
      step(a,c,dx/d,dz/d,dt);}
    else{   // 좀비가 없으면 내 뒤를 따라다님
      const ang=(p.angle||0)+Math.PI+(c.slot-1)*1.1,tx=p.x+Math.sin(ang)*1.8,tz=p.z+Math.cos(ang)*1.8,dx=tx-c.x,dz=tz-c.z,d=Math.hypot(dx,dz);
      if(d>.4){c.angle=Math.atan2(dx,dz);step(a,c,dx/d,dz/d,dt);}else c.gaitMoving=false;}
  }
}
function trackPlayer(p){p._cAtk=p.attack||0;p._cLunge=p.lungeTimer||0;p._cDash=p.dashState;}
function step(a,c,ux,uz,dt){
  // 다른 분신과 겹치지 않게 살짝 밀어냄
  for(const o of a.clones){if(o===c)continue;const dx=c.x-o.x,dz=c.z-o.z,d=Math.hypot(dx,dz);if(d<.9&&d>.001){ux+=dx/d*.6;uz+=dz/d*.6;}}
  const l=Math.hypot(ux,uz)||1,s=CLONE.speed*dt;c.x+=ux/l*s;c.z+=uz/l*s;c.walkDistance+=s;c.gaitMoving=true;}
