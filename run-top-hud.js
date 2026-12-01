// 토벌(런) 중 위쪽 HUD (2026-11-28 사용자 요청: 캐주얼 모바일 게임처럼 정돈된 상단)
// 왼쪽: 일시정지 알약(+작은 소리 버튼)  ·  가운데: 'Lv.N' 탭 + 굵은 경험치 막대 + 벤 좀비·방 알약  ·  오른쪽: 엽전 알약(#boltCount)
// 레벨은 검객(캐릭터) 레벨 그대로: 저장된 검객 경험치 + 이번 판에서 번 경험치 (progression.js robotLiveXp).
// 판이 끝나면 awardRobot 이 실제 검객 경험치에 더해 저장 → 다음 판도 이어서 같은 레벨에서 시작.
// 모양은 ui-art.css 의 #runTop / #app.runTop 규칙. game.js 가 매 프레임 runTopTick(arena,started,xp,onLevel) 를 부름.
const SWORD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 17.5 6.5M17.5 6.5 19 3l-3.5 1.5M8 13l3 3M4 18l2 2M19 19 6.5 6.5M6.5 6.5 5 3l3.5 1.5M16 13l-3 3M20 18l-2 2"/></svg>';
let el = null, last = '', seenRun = null, seenLevel = 0;

function make() {
  el = document.createElement('div');
  el.id = 'runTop'; el.setAttribute('aria-label', '검객 레벨과 토벌 진행');
  el.innerHTML = `<div class="rtTab"><b></b></div><div class="rtBar"><i></i></div>`
    + `<div class="rtRow"><div class="rtKill"><span class="rtIcon">${SWORD}</span><b>0</b></div><div class="rtRoom"><b></b></div></div>`;
  document.getElementById('app').appendChild(el);
}

export function runTopTick(arena, started, xp, onLevel = () => {}) {
  // 판이 끝나는 연출(쓰러짐·승리) 동안에도 새 HUD를 유지 — 예전엔 끝나는 순간 옛 HUD(시계·방 n·벤 좀비 막대)가 비쳐 보였음 (2026-11-28)
  const app = document.getElementById('app'), R = arena?.run, on = !!R && started;
  app?.classList.toggle('runTop', on);
  if (!on) { if (el) el.hidden = true; return; }
  if (!el) make();
  el.hidden = false;
  const h = arena.horde || {}, boss = arena.fighters?.some(f => f.boss && f.respawn <= 0);
  const lv = xp?.level || 1, pct = !xp ? 0 : xp.max ? 100 : xp.into / xp.need * 100;
  // 판 도중 레벨이 오르면: 탭 번쩍 + 소리·알림 (새 판의 첫 프레임은 알림 없이 기준만 잡음)
  if (seenRun !== R) { seenRun = R; seenLevel = lv; }
  else if (lv > seenLevel) { seenLevel = lv; onLevel(lv); const t = el.querySelector('.rtTab'); t.classList.remove('up'); void t.offsetWidth; t.classList.add('up'); }
  const room = R.phase === 'rest' ? (R.restName || '쉼터') : boss ? '보스' : `방 ${Math.min(R.room + 1, R.rooms)}/${R.rooms}`;
  const bc = document.getElementById('boltCount'), coins = bc && !bc.hidden ? bc.textContent : '';
  const key = lv + '|' + pct.toFixed(1) + '|' + (h.kills || 0) + '|' + room + '|' + coins;
  if (key === last) return; last = key;
  // 가운데 막대가 오른쪽 엽전 알약과 겹치지 않게: 엽전 알약 너비만큼 비워 둠
  app.style.setProperty('--rtR', (bc && !bc.hidden ? bc.offsetWidth : 0) + 'px');
  el.querySelector('.rtTab b').textContent = xp?.max ? `Lv.${lv} MAX` : `Lv.${lv}`;
  el.querySelector('.rtBar i').style.width = pct + '%';
  el.querySelector('.rtRoom b').textContent = room;
  const k = el.querySelector('.rtKill b'), n = String(h.kills || 0);
  if (k.textContent !== n) { k.textContent = n; k.parentNode.classList.remove('bump'); void k.offsetWidth; k.parentNode.classList.add('bump'); }
}
