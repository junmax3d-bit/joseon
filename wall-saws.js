const layoutCache=new WeakMap();
// Shared collision and visual state. Corner deployment pads remain clear.
export function wallSaws(layout){if(layoutCache.has(layout))return layoutCache.get(layout);const t=layout.family;if(!t)return [];const z=7.7*(layout.zScale||1),xs=layout.xScale||1,out=[];for(const side of [-1,1])for(const x0 of [-3,0,3])out.push({x:x0*xs,z:side*z,group:side===1?1:0});if(t>=2)for(const side of [-1,1])for(const z of [-3,0,3])out.push({x:side*9.4*xs,z,group:side===1?1:0});layoutCache.set(layout,out);return out;}
export function sawState(theme,time,group=0){if(theme===0||time<5)return 'idle';const cycle=theme===1?10:theme===2?9:theme===3?8:10,active=theme===4?2:theme===1?4:3;const phase=(time-5+(theme>=3?group*cycle/2:0))%cycle;return phase<2?'warning':phase<2+active?'active':'idle';}
export function sawContact(unit,saw){return unit.y<1.5&&Math.hypot(unit.x-saw.x,unit.z-saw.z)<1.05;}
