// 2026-11-30 숨은 비급 2단계: 비급 쪽지 + 마을 비급 도감
// 사용자 결정 (2026-11-30):
// - 쪽지는 보스를 잡을 때만 나온다 (아무 때나 X). 보스가 쓰러진 자리에 반짝이는 쪽지가 떨어지고, 오른쪽 위에도 반짝이는 쪽지 단추가 뜸
// - 쪽지(또는 단추)를 누르면 두루마리가 펼쳐짐 (그동안 게임 멈춤) → 닫기(또는 아무 데나 다시 누름)하면 닫히고 쪽지는 사라짐 (한 번 보면 끝)
// - 잊어버리는 건 어쩔 수 없음 → 도감엔 수수께끼를 남기지 않음. 대신 다음 보스가 아직 못 찾은 다른 비급 쪽지를 줌 (돌아가며)
// - 쪽지엔 자음 하나와 수수께끼 한 줄만. 기술 이름은 직접 써 봐야 알 수 있음
// - 마을 > 대장간 > 비급: 다섯 칸. 써서 찾은 것만 이름·효과·쓰는 법, 나머지는 ?
import { defineSprite } from './sprites.js';
import { JAMO, JAMO_ORDER, jamoFound } from './ink-jamo.js';

export const RIDDLE = {
  'ㄱ': '대숲을 눕히고 문풍지를 울리는, 눈에 안 보이는 것',
  'ㄴ': '하늘이 노하면 떨어지는 것',
  'ㄷ': '밤 고개에 둥둥 떠다니는 푸른 불',
  'ㄹ': '구름 속에 사는, 비늘 달린 것 (옛말로)',
  'ㅁ': '먹으로 지은 네모난 방, 들어가면 못 나온다',
};
// 쓰는 법 (찾은 뒤에만 보임)
export const HOWTO = { 'ㄱ': '→ 그리고 ↓', 'ㄴ': '↓ 그리고 →', 'ㄷ': '← ↓ →', 'ㄹ': '→ ↓ ← ↓ →', 'ㅁ': '한 바퀴 돌아 닫기' };
const KEY = 'joseon-jamo-scroll-last';   // 마지막으로 준 쪽지 (다음 보스는 그다음 것)
// 다음 쪽지: 아직 못 찾은 것 중, 지난번 준 것 다음 차례 (ㄱ→ㄴ→…→ㅁ→ㄱ, 찾은 건 건너뜀)
export function nextScroll() {
  const f = jamoFound(), left = JAMO_ORDER.filter(j => !f.includes(j)); if (!left.length) return null;
  let last = null; try { last = localStorage.getItem(KEY); } catch {}
  const i = JAMO_ORDER.indexOf(last);
  for (let k = 1; k <= JAMO_ORDER.length; k++) { const j = JAMO_ORDER[(i + k + JAMO_ORDER.length) % JAMO_ORDER.length]; if (left.includes(j)) return j; }
  return left[0];
}
const setLast = j => { try { localStorage.setItem(KEY, j); } catch {} };

// 쪽지 그림 (돌돌 만 한지 + 붉은 끈)
defineSprite('inkScroll', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), n = 128;
  g.fillStyle = '#f5ead0'; g.strokeStyle = '#12152A'; g.lineWidth = 5; g.beginPath(); g.roundRect(n * .2, n * .28, n * .6, n * .44, 8); g.fill(); g.stroke();
  for (const x of [.2, .8]) { g.fillStyle = '#c99b5a'; g.beginPath(); g.ellipse(n * x, n / 2, n * .07, n * .25, 0, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = '#d33a2c'; g.fillRect(n * .46, n * .28, n * .08, n * .44);
  return c; });
// 반짝이 (금빛 별)
defineSprite('inkSpark', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), n = 64, m = n / 2;
  const gr = g.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,225,120,.9)'); gr.addColorStop(1, 'rgba(255,200,60,0)');
  g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? m * .22 : m, a = i * Math.PI / 4 - Math.PI / 2; g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); } g.fill();
  return c; });

export function createInkScrolls(app) {
  let held = null;          // 아직 안 본 쪽지 자음 (한 판에 하나)
  let roll = null, openAt = 0, badge = null, arena = null, rend = null, room = null;
  const api = { active: false };
  function showBadge() {
    if (!badge) {
      badge = document.createElement('button'); badge.type = 'button'; badge.className = 'scrollBadge'; badge.setAttribute('aria-label', '비급 쪽지 보기');
      badge.innerHTML = '<i></i><span>쪽지</span>';
      badge.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (roll) close(); else open(); });
      app.appendChild(badge);
    }
    badge.hidden = false;
  }
  function hideBadge() { if (badge) badge.hidden = true; }
  function open() {
    if (!held || roll) return;
    const j = held; api.active = true; openAt = performance.now();
    roll = document.createElement('div'); roll.className = 'scrollRoll';
    roll.innerHTML = '<div class="srPaper"><i class="srRod top"></i><div class="srBody"><small>비급 쪽지</small><b>' + j + '</b><p>「' + RIDDLE[j] + '」</p><em>붓으로 이 글자를 써 보세요</em><span class="srOnce">한 번 보면 사라져요</span></div><i class="srRod bot"></i></div><button type="button" class="srClose">닫기</button>';
    roll.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (performance.now() - openAt < 600) return; close(); });
    app.appendChild(roll);
  }
  // 닫으면 쪽지는 끝 (바닥 쪽지·단추 모두 사라짐)
  function close() {
    if (!roll) return; const r = roll; roll = null; r.classList.add('closing'); setTimeout(() => r.remove(), 320);
    api.active = false; held = null; hideBadge(); if (arena) arena.inkScrolls = [];
  }
  function drop(a, x, z) {
    if (held) return false;                              // 안 본 쪽지가 있으면 새로 안 줌
    const j = nextScroll(), h = a.fighters?.[0]; if (!j || !h) return false;
    held = j; setLast(j);
    a.inkScrolls = [{ j, x: x ?? h.x + 2, z: z ?? h.z, t: 0 }];
    showBadge(); a.event?.('scrollDrop', j, { owner: 0, x: x ?? h.x, z: z ?? h.z });
    return true;
  }
  function event(e, a) { if (e.type === 'bossDown' && a?.run) drop(a, e.x, e.z); }
  function tick(a, dt, renderer) {
    arena = a; rend = renderer || rend;
    for (const s of a?.inkScrolls || []) s.t += dt;
    if (a?.inkScrolls?.length && room && a.horde !== room) a.inkScrolls = [];   // 방이 바뀌면 바닥 쪽지는 치우고 단추만 남김
    room = a?.horde || null;
  }
  // 싸움터 쪽지를 손가락으로 누르면 펼침 (true면 처리함)
  function tap(px, py) {
    const s = arena?.inkScrolls?.[0]; if (!s || !rend || roll) return false;
    const p = rend.project(s.x, 1.3, s.z); if (!p || (p.x - px) ** 2 + (p.y - py) ** 2 > 70 * 70) return false;
    open(); return true;
  }
  function clear(a) { if (a) a.inkScrolls = []; roll?.remove(); roll = null; api.active = false; held = null; hideBadge(); }
  return Object.assign(api, { event, tick, tap, clear, drop, open, close });
}
export function drawInkScrolls(r, a) {
  const L = a?.inkScrolls, S = r.sprites; if (!L?.length || !S?.ready('inkScroll')) return;
  for (const s of L) {
    const y = 1.2 + Math.sin(s.t * 4) * .2;
    S.add('inkFlash', { x: s.x, y, z: s.z, h: 2.6 + Math.sin(s.t * 6) * .4, glow: true, alpha: .5 });
    S.add('inkScroll', { x: s.x, y, z: s.z, h: 1.6, top: true });
    for (let i = 0; i < 3; i++) { const k = (s.t * .9 + i / 3) % 1, a = i * 2.1 + s.t; S.add('inkSpark', { x: s.x + Math.cos(a) * .9, y: y + .2 + k * 1.2, z: s.z + Math.sin(a) * .9, h: .55 * (1 - k), glow: true, alpha: 1 - k, top: true }); }
  }
}

// 마을 > 대장간 > 비급 (써서 찾은 것만 보임)
export function jamoBookHtml() {
  const f = jamoFound(), n = f.length;
  const cell = j => f.includes(j)
    ? `<div class="jbCell found"><b>${j}</b><strong>${JAMO[j].name}</strong><p>${JAMO[j].fx}</p><small>쓰는 법: ${HOWTO[j]}</small></div>`
    : `<div class="jbCell locked"><b>?</b><strong>?</strong><p>아직 못 찾은 비급</p><small>보스를 잡으면 비급 쪽지가 나와요</small></div>`;
  return `<div class="jamoBook"><div class="jbHead"><b>숨은 비급</b><span>${n} / ${JAMO_ORDER.length}</span></div><p class="jbHow">일필휘지로 어떤 글자를 쓰면 숨은 기술이 터져요.</p><div class="jbGrid">${JAMO_ORDER.map(cell).join('')}</div></div>`;
}
