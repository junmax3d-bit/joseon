// Safari may zoom on double-tap without emitting dblclick/gesturestart.
// Cancel the second touchend, preserving click-based menu activation explicitly.
export function installTapGuard(root,now=()=>performance.now()){
 let last=null,moved=false,start=null;
 root.addEventListener('touchstart',e=>{if(e.touches.length!==1){last=null;start=null;return;}const t=e.touches[0];start={x:t.clientX,y:t.clientY};moved=false;},{passive:true,capture:true});
 root.addEventListener('touchmove',e=>{const t=e.touches[0];if(start&&t&&Math.hypot(t.clientX-start.x,t.clientY-start.y)>12)moved=true;},{passive:true,capture:true});
 root.addEventListener('touchcancel',()=>{last=null;start=null;},{passive:true,capture:true});
 root.addEventListener('touchend',e=>{if(e.touches.length||moved||!start){last=null;start=null;return;}const t=e.changedTouches[0];if(!t)return;const time=now(),double=last&&time-last.time<350&&Math.hypot(t.clientX-last.x,t.clientY-last.y)<32;last={time,x:t.clientX,y:t.clientY};start=null;if(double&&e.cancelable){e.preventDefault();const button=e.target.closest?.('button');if(button&&!button.disabled&&!button.onpointerdown&&typeof button.onclick==='function')button.click();}},{passive:false,capture:true});
}
