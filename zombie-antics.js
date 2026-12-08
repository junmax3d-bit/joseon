// 2026-11-30 좀비 장난: 싸우는 중에 좀비들이 코믹하게 군다 (플레이에는 영향 거의 없음)
// ① 말풍선 대사 (맞을 때·쓰러질 때·땅에서 나올 때·가끔 혼잣말)
// ② 겁먹고 도망 (붓 기운이 찼을 때·연속 깨기가 길 때 → 근처 좀비가 "히익!" 하며 잠깐 도망)
// ③ 엉뚱한 행동 (꽈당 넘어지기·엽전 보고 한눈팔기·빙글빙글·검객 따라 하기)
// ④ 손가락으로 톡 (싸움터 좀비를 누르면 "아얏!" 하고 밀려남, 피해는 없음, 세 번 찌르면 삐져서 도망)
// 전체이용가: 피·잔인한 말 없음
const lastPick = new Map();
const R = a => { if (a.length < 2) return a[0]; let v; do v = a[Math.floor(Math.random() * a.length)]; while (v === lastPick.get(a)); lastPick.set(a, v); return v; };
const LINES = {
  idle: ['뇌…', '배고파…', '검객이다!', '오늘 반찬 뭐지?', '어흥?', '나 무서운 좀비야', '줄 서!', '밀지 마!', '저 사람 칼 있어…', '퇴근하고 싶다'],
  hit: ['아야!', '으악!', '아파!', '살살 해!', '내 갓!', '엄마!'],
  down: ['으앙…', '다음엔 안 져!', '내 엽전…', '잘 가요…', '꼴까닥', '기억해 둘 테다!'],
  land: ['짠!', '나왔다!', '여기가 어디지?', '흙 맛…', '늦잠 잤다!'],
  flee: ['히익!', '도망쳐!', '엄마야!', '난 안 할래!', '살려 줘!'],
  ink: ['저 붓 뭐야?!', '그림 그리지 마!', '먹물 싫어!'],
  trip: ['꽈당!', '아이코!', '발 걸렸다!'],
  coin: ['엽전이다!', '반짝반짝!', '내 거야!'],
  spin: ['빙글빙글~', '어지러워…', '춤이다!'],
  mimic: ['나도 해 볼래', '따라 하기~', '나도 검객!'],
  poke: ['아얏!', '왜 찔러!', '간지러워!', '콕 찌르지 마!', '헤헤', '누구야?!'],
  angry: ['그만해!!', '흥! 삐졌어!', '엄마한테 이를 거야!'],
};
// 2026-11-30 너무 많이 나온다는 의견 → 플레이어 행동이 있을 때만, 한 번에 조금씩
export const QUIET_ZOMBIE_TALK = true;   // 2026-12-05 사용자 「좀비들 말풍선 다 빼」: say()가 아무것도 안 띄움 (엉뚱한 행동·찌르기 반응 동작은 그대로)
const MAX_BUBBLES = 2, BUBBLE_T = 1.6, GAP = 4;   // 한 화면 최대 2개, 저절로 나오는 말은 4초에 한 번까지

export function createZombieAntics(app, opts = {}) {
  const layer = document.createElement('div'); layer.className = 'zAntics'; app.appendChild(layer);
  let bubbles = [], quietUntil = 0, stillT = 0, stillCool = 6, dashCool = 0, px0 = null, pz0 = null, inkFull = false, inkMode = null, lastChain = 0, arena = null, rend = null, hidden = false;
  const ants = new Map();   // 좀비 → 지금 하는 엉뚱한 행동
  const on = () => opts.enabled ? opts.enabled() : true;

  function grunts(a) { return (a?.horde?.grunts || []).filter(g => !g.dead && g.landed && !g.under); }
  function hero(a) { return a?.fighters?.[0]; }
  function near(a, x, z, r) { let best = null, bd = r * r; for (const g of grunts(a)) { const d = (g.x - x) ** 2 + (g.z - z) ** 2; if (d < bd) { bd = d; best = g; } } return best; }

  // 말풍선: 좀비를 따라다님 (좀비 없으면 그 자리에)
  function say(g, text, kind = '', force = false, pos = null) {
    if (QUIET_ZOMBIE_TALK || !text || !on()) return;   // 2026-12-05 사용자 「좀비 말풍선 다 빼」
    const now = performance.now() / 1000;
    if (!force && now < quietUntil) return;
    quietUntil = now + GAP;
    if (g) { if (!force && g._sayAt && performance.now() - g._sayAt < 2500) return; g._sayAt = performance.now(); for (const b of bubbles.filter(b => b.g === g)) b.t = 0; }
    if (bubbles.length >= MAX_BUBBLES) { if (!force) return; const o = bubbles.shift(); o.el.remove(); }
    const el = document.createElement('div'); el.className = 'zSay' + (kind ? ' ' + kind : ''); el.textContent = text;
    layer.appendChild(el);
    bubbles.push({ g, el, t: BUBBLE_T, x: pos?.x ?? g?.x, z: pos?.z ?? g?.z });
  }

  function flee(a, g, t = 1.3) {
    const h = hero(a); if (!h) return;
    let dx = g.x - h.x, dz = g.z - h.z; const l = Math.hypot(dx, dz) || 1;
    g.detour = t; g.dvx = dx / l * 1.35; g.dvz = dz / l * 1.35; g.windup = 0; g.cool = Math.max(g.cool || 0, t + .4);
    ants.delete(g);
  }
  function scare(a, n, r, lines) {
    const h = hero(a); if (!h) return;
    const list = grunts(a).filter(g => (g.x - h.x) ** 2 + (g.z - h.z) ** 2 < r * r && (!g.kind || g.kind === 'grunt')).sort(() => Math.random() - .5).slice(0, n);
    list.forEach((g, i) => { flee(a, g); if (i < 1) say(g, R(lines), 'scared', true); });
  }

  // 엉뚱한 행동 하나 시작
  function antic(a) {
    const h = hero(a); if (!h) return;
    const pool = grunts(a).filter(g => (!g.kind || g.kind === 'grunt') && !ants.has(g) && !(g.detour > 0) && (g.x - h.x) ** 2 + (g.z - h.z) ** 2 < 100);
    if (!pool.length) return;
    const g = R(pool), roll = Math.random();
    const coin = (a.loot || []).find(c => !c.done && c.age > c.wait && (c.x - g.x) ** 2 + (c.z - g.z) ** 2 < 36);
    if (coin && roll < .45) {      // 엽전 보고 한눈팔기
      const dx = coin.x - g.x, dz = coin.z - g.z, l = Math.hypot(dx, dz) || 1;
      g.detour = 1.4; g.dvx = dx / l * .8; g.dvz = dz / l * .8; g.windup = 0; g.cool = Math.max(g.cool || 0, 1.6);
      say(g, R(LINES.coin), 'silly', true); return;
    }
    if (roll < .5) { g.detour = 1.6; g.dvx = 0; g.dvz = 0; g.windup = 0; g.cool = Math.max(g.cool || 0, 1.8); ants.set(g, { type: 'spin', t: 1.6 }); say(g, R(LINES.spin), 'silly', true); }
    else { g.detour = 1.8; g.dvx = 0; g.dvz = 0; g.windup = 0; g.cool = Math.max(g.cool || 0, 2); ants.set(g, { type: 'mimic', t: 1.8 }); say(g, R(LINES.mimic), 'silly', true); }
  }

  // 손가락으로 톡
  function poke(px, py) {
    const a = arena, r = rend; if (!a || !r || !on() || hidden) return false;
    let best = null, bd = 70 * 70;
    for (const g of grunts(a)) { const p = r.project(g.x, 1.2, g.z); if (!p) continue; const d = (p.x - px) ** 2 + (p.y - py) ** 2; if (d < bd) { bd = d; best = g; } }
    tapMark(px, py, !!best);
    if (!best) return false;
    const h = hero(a), dx = best.x - (h?.x ?? 0), dz = best.z - (h?.z ?? 0), l = Math.hypot(dx, dz) || 1;
    best.knockX = (best.knockX || 0) + dx / l * 4; best.knockZ = (best.knockZ || 0) + dz / l * 4;
    best.stagger = Math.max(best.stagger || 0, .45); best.flash = .14; best.windup = 0;
    best._pokes = (best._pokes || 0) + 1;
    if (best._pokes >= 3) { best._pokes = 0; say(best, R(LINES.angry), 'angry', true); setTimeout(() => { if (!best.dead) flee(a, best, 1.6); }, 450); }
    else say(best, R(LINES.poke), 'poked', true);
    opts.onPoke?.(best);
    return true;
  }
  function tapMark(x, y, hit) {
    const el = document.createElement('div'); el.className = 'zTap' + (hit ? ' hit' : ''); el.textContent = hit ? '톡!' : '';
    el.style.left = x + 'px'; el.style.top = y + 'px'; layer.appendChild(el); setTimeout(() => el.remove(), 500);
  }

  // 2026-12-06 사용자 「구출하면 말풍선으로 뭔가 있어야」: 우리에서 구한 사람이 머리 위 말풍선으로 한마디 (좀비 말풍선 끔과 따로, 늘 나옴)
  const RESCUE_LINES = { guard: ['살았다! 나리, 같이 싸우겠소!', '고맙소! 이 몽둥이로 갚으리다!'], mom: ['고마워요! 주먹밥 드세요', '살았네… 이거라도 드세요!'], kid: ['고마워요! 엽전 가져가요', '무서웠어요… 이거 드릴게요!'],
    healer: ['고마워요! 다치면 제가 고칠게요', '살았어요! 약초는 맡겨요'], hunter: ['빚졌소! 활은 내가 맡지', '고맙소! 같이 사냥합시다'], officer: ['구해 줘서 고맙소! 내가 막겠소', '고맙소! 방패는 내게 맡기시오'],
    shaman: ['고마워요! 액운은 내가 쫓을게요', '살았다! 굿 한판 해 드리지'], monk: ['나무아미타불… 고맙소', '은혜는 주먹으로 갚겠소'] };
  function rescueSay(e, a) {
    const L = RESCUE_LINES[e.who] || ['살았다! 고마워요!'], al = (a.revAllies || []).filter(x => x.who === e.who && !x.gone).pop();
    if (bubbles.length >= MAX_BUBBLES) { const o = bubbles.shift(); o.el.remove(); }
    const el = document.createElement('div'); el.className = 'zSay rescue'; el.textContent = R(L); layer.appendChild(el);
    bubbles.push({ g: al || null, el, t: 2.6, x: al?.x ?? e.x, z: al?.z ?? e.z });
  }
  function event(e, a) {
    if (e.type === 'rescue' && a?.run) { rescueSay(e, a); return; }
    if (!a?.horde || !on()) return;
    // 세게 벤 때(강타·치명타)만 가끔 "아야!", 쓰러질 때도 가끔 (둘 다 4초 간격 지킴)
    if (e.type === 'gruntDamage' && (e.heavy || e.crit) && Math.random() < .25) { const g = near(a, e.x, e.z, 1.5); if (g) say(g, R(LINES.hit), 'hurt'); }
    else if (e.type === 'gruntDown' && Math.random() < .06) say(null, R(LINES.down), 'down', false, { x: e.x, z: e.z });
    // 20연속 깨기마다 → 근처 좀비 셋이 겁먹고 도망
    else if (e.type === 'gruntChain' && e.chain >= 20 && e.chain - lastChain >= 20) { lastChain = e.chain; scare(a, 3, 6, LINES.flee); }
    // 검객이 대시로 휙 지나가면 → 가까운 좀비 하나가 바람에 꽈당 (8초에 한 번, 40%)
    else if ((e.type === 'dashStart' || e.type === 'lunge') && e.owner === 0 && dashCool <= 0 && Math.random() < .4) {
      const h = hero(a), g = h && near(a, h.x, h.z, 4);
      if (g && (!g.kind || g.kind === 'grunt')) { dashCool = 8; g.stagger = Math.max(g.stagger || 0, 1.0); g.windup = 0; ants.set(g, { type: 'trip', t: 1 }); say(g, R(LINES.trip), 'silly', true); }
    }
  }

  function tick(a, renderer, dt, blocked) {
    arena = a; rend = renderer;
    const live = !!(a?.horde && a.running && !blocked && on());
    if (live !== !hidden) { hidden = !live; layer.style.display = live ? '' : 'none'; }
    if (!a?.horde) { if (bubbles.length) clear(); return; }
    if (!live) return;
    const h = hero(a);
    // 붓 기운이 가득 찼을 때 · 붓을 그을 때 → 겁먹기
    const ink = a.ink;
    const full = !!ink && ink.gauge >= 1;
    if (full && !inkFull) scare(a, 2, 6, LINES.flee);
    inkFull = full;
    if (ink && ink.mode === 'draw' && inkMode !== 'draw') { const g = h && near(a, h.x, h.z, 8); if (g) say(g, R(LINES.ink), 'scared'); }
    inkMode = ink?.mode || null;
    if ((a.horde.chain || 0) < lastChain) lastChain = 0;
    // 검객이 가만히 서 있으면(2.5초) 좀비도 딴짓 하나 (혼잣말 또는 엉뚱한 행동), 9~14초에 한 번
    dashCool -= dt; stillCool -= dt;
    if (h) {
      const moved = px0 == null ? 0 : Math.hypot(h.x - px0, h.z - pz0);
      px0 = h.x; pz0 = h.z;
      stillT = moved < dt * .8 ? stillT + dt : 0;
      if (stillT > 2.5 && stillCool <= 0) {
        stillCool = 9 + Math.random() * 5; stillT = 0;
        if (Math.random() < .6) antic(a);
        else { const pool = grunts(a).filter(g => (g.x - h.x) ** 2 + (g.z - h.z) ** 2 < 81); if (pool.length) say(R(pool), R(LINES.idle), '', true); }
      }
    }
    for (const [g, s] of ants) {
      s.t -= dt;
      if (g.dead || s.t <= 0) { ants.delete(g); continue; }
      if (s.type === 'spin') g.angle = (g.angle || 0) + dt * 14;
      else if (s.type === 'mimic' && h) g.angle = h.angle ?? g.angle;
    }
    // 말풍선 위치
    bubbles = bubbles.filter(b => {
      b.t -= dt;
      if (b.g && !b.g.dead) { b.x = b.g.x; b.z = b.g.z; }
      const p = renderer.project(b.x, 2.6, b.z);
      if (b.t <= 0 || !p) { b.el.remove(); return false; }
      b.el.style.left = p.x + 'px'; b.el.style.top = p.y + 'px';
      if (b.t < .25) b.el.style.opacity = String(b.t / .25);
      return true;
    });
  }
  function clear() { for (const b of bubbles) b.el.remove(); bubbles = []; ants.clear(); inkFull = false; lastChain = 0; quietUntil = 0; stillT = 0; stillCool = 6; dashCool = 0; px0 = pz0 = null; }
  return { tick, event, poke, clear, say };
}
