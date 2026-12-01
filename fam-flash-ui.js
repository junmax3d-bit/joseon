// 왼쪽 스킬 배지(#famPips) 번쩍임: fam-procs.js가 쌓은 famPings·famBigs가 바뀌면 그 배지를 번쩍이게 한다.
// game.js가 매 프레임 부른다. 같은 배지는 FAM_FX.gap(ms)에 한 번만 → 정신없지 않게.
import {FAM_FX} from './fam-procs.js';

const seen=new WeakMap(); // 판(arena)마다 마지막으로 본 숫자

function replay(el,cls){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);}

export function famFlash(arena,box,now=performance.now()){
  if(!arena||!box||box.hidden)return;
  let st=seen.get(arena);if(!st){st={ping:{},big:{},last:{}};seen.set(arena,st);}
  const P=arena.famPings||{},B=arena.famBigs||{};
  for(const fam in B){if(B[fam]===st.big[fam])continue;st.big[fam]=B[fam];
    const el=box.querySelector(`[data-fam="${fam}"]`);if(el){replay(el,'big');st.last[fam]=now;clearTimeout(el._bigT);el._bigT=setTimeout(()=>el.classList.remove('big'),FAM_FX.bigMs);}}
  for(const fam in P){if(P[fam]===st.ping[fam])continue;
    if(now-(st.last[fam]||-1e9)<FAM_FX.gap)continue; // 아직 간격 안 됨 → 다음 프레임에 다시 봄
    st.ping[fam]=P[fam];st.last[fam]=now;
    const el=box.querySelector(`[data-fam="${fam}"]`);if(el&&!el.classList.contains('big'))replay(el,'proc');}
}
