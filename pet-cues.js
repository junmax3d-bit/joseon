// 펫 효과가 터질 때 싸움 화면에 보여 주기: 펫 자리에서 펫 색으로 반짝 + 글자 (예: '초롱이 생명 +6')
// 펫 그리는 자리(render.js)와 같은 계산: 검객 뒤 왼쪽
export function petCue(a,text){const o=a.options||{},f=a.fighters?.[0];if(!o.pet||!text||!f||f.respawn>0)return;
 const ang=f.angle||0,x=f.x-Math.sin(ang)*1.25+Math.cos(ang)*.8,z=f.z-Math.cos(ang)*1.25-Math.sin(ang)*.8;
 a.burst?.(x,z,o.petColor||0x74d9cc,14);a.effects?.push({type:'shockRing',x,z,y:.9,life:.4,max:.4});
 a.event('petCue',`${o.petName||'펫'} ${text}`,{owner:0,pet:o.pet,color:o.petColor,x,y:2.2,z});}
