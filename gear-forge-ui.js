// 장비 '모두 합치기' 연출 (2026-11-28 사용자 요청: 합쳐지는 연출 + 무엇이 나왔는지 땅땅땅)
// 합친 결과마다: 아래 등급 장비 3개가 가운데로 모여 → 번쩍 + 쾅 → 새 장비가 등급 색 빛과 함께 튀어나오며 이름이 찍힘.
// 다 끝나면 이번에 만든 장비 목록. 화면을 누르면 연출을 건너뛰고 바로 목록.
import { GRADES, gearIcon, itemName, slotOf } from './gear.js';

const STEP = 1.15, SHOW_MAX = 6;   // 한 결과 연출 시간(초) · 하나씩 보여 주는 최대 개수 (나머지는 목록에만)

export function forgeShow(made, { sfx = () => {}, onDone = () => {} } = {}) {
  document.querySelector('.gearForge')?.remove();
  // 같은 장비는 묶어서 ×n
  const groups = [];
  for (const it of made) { const g = groups.find(x => x.s === it.s && x.g === it.g); if (g) g.n++; else groups.push({ s: it.s, g: it.g, n: 1 }); }
  groups.sort((a, b) => a.g - b.g);
  const shown = groups.slice(-SHOW_MAX);   // 많으면 좋은 것 위주로
  const box = document.createElement('div');
  box.className = 'gearForge'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '장비 합치기');
  box.innerHTML = `<div class="gfStage"><div class="gfTitle">장비 합치기</div><div class="gfAnvil"></div><div class="gfLabel"></div></div>`;
  document.getElementById('app').appendChild(box);
  const stage = box.querySelector('.gfStage'), anvil = box.querySelector('.gfAnvil'), label = box.querySelector('.gfLabel');
  const timers = []; let done = false;
  const later = (t, f) => timers.push(setTimeout(f, t * 1000));

  shown.forEach((r, k) => later(k * STEP + .15, () => {
    const col = GRADES[r.g].color, low = r.g - 1;
    anvil.innerHTML = [0, 1, 2].map(i => `<img class="gfPart p${i}" src="${gearIcon(r.s, low, r.k)}" alt="">`).join('')
      + `<i class="gfFlash"></i><i class="gfRays" style="--c:${col}"></i><img class="gfNew" src="${gearIcon(r.s, r.g, r.k)}" alt="" style="--c:${col}">`;
    label.innerHTML = ''; anvil.className = 'gfAnvil go';
    later(.42, () => { anvil.classList.add('hit'); stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); sfx('gearForge'); });
    later(.55, () => {
      anvil.classList.add('pop');
      label.innerHTML = `<b style="--c:${col}">${GRADES[r.g].name}</b><span>${itemName(r)}${r.n > 1 ? ` <em>×${r.n}</em>` : ''}</span>`;
      label.className = 'gfLabel stamp'; sfx(r.g >= 3 ? 'gearMadeBig' : 'gearMade');
    });
  }));
  later(shown.length * STEP + .3, summary);

  function summary() {
    if (done) return; done = true; timers.forEach(clearTimeout);
    const total = made.length, best = groups[groups.length - 1];
    stage.innerHTML = `<div class="gfTitle">합치기 끝!</div><div class="gfSum"><small>새 장비 ${total}개</small>
      <div class="gfGrid">${groups.slice().reverse().map((r, i) => `<span class="g${r.g}" style="--c:${GRADES[r.g].color};--d:${(i * .06).toFixed(2)}s"><img src="${gearIcon(r.s, r.g, r.k)}" alt=""><em>${GRADES[r.g].name} ${slotOf(r.s).name}</em>${r.n > 1 ? `<b>×${r.n}</b>` : ''}</span>`).join('')}</div>
      <p>가장 좋은 것: <b style="color:${GRADES[best.g].color}">${GRADES[best.g].name} ${itemName(best)}</b></p></div><button class="gfOk">확인</button>`;
    stage.className = 'gfStage end';
    stage.querySelector('.gfOk').onclick = e => { e.stopPropagation(); box.remove(); onDone(); };
  }
  box.addEventListener('click', () => { if (!done) summary(); });
  return box;
}
