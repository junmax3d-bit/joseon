export const DEVICE_LEVELS={cannon:1,mine:3,repair:3,rapid:6,shield:6,frost:9,pulse:9,boost:12};
export const deviceSlots=p=>p.level>=6?3:p.level>=3?2:1;
export const deviceUnlocked=(p,id)=>Object.hasOwn(DEVICE_LEVELS,id)&&p.level>=DEVICE_LEVELS[id];
export function deviceLoadout(p,frame=p.frame){const raw=p.deviceLoadouts?.[frame],defaults=['cannon','mine','repair'];const ids=[...new Set((Array.isArray(raw)?raw:defaults).filter(id=>deviceUnlocked(p,id)))].slice(0,deviceSlots(p));return ids.length?ids:['cannon'];}
export function cleanDeviceLoadouts(p,frames){return Object.fromEntries(frames.map(id=>[id,deviceLoadout(p,id)]));}
export function toggleDevice(p,id){if(!deviceUnlocked(p,id))return {ok:false,message:`LV ${DEVICE_LEVELS[id]}에 개방됩니다`};const list=deviceLoadout(p),index=list.indexOf(id);if(index>=0){if(list.length===1)return {ok:false,message:'부적을 최소 1종 장착하세요'};list.splice(index,1);}else{if(list.length>=deviceSlots(p))return {ok:false,message:'장착한 부적을 먼저 해제하세요'};list.push(id);}p.deviceLoadouts??={};p.deviceLoadouts[p.frame]=list;return {ok:true};}
export function deviceUnlocks(before,after){return Object.keys(DEVICE_LEVELS).filter(id=>DEVICE_LEVELS[id]>before&&DEVICE_LEVELS[id]<=after);}
