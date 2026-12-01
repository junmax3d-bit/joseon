// 2026-12-01 조선 맛 연출: 판소리 고수 추임새 + 보스 베기 낙관
// - 잘했을 때만 화면 왼쪽에 세로 붓글씨 추임새 (얼씨구! 좋다! 그렇지!) + 북 '둥·딱' (소리는 코드로 만듦, 파일 없음)
//   · 연속 베기 10·30·50·100 → 사자성어 (파죽지세·일당백·추풍낙엽·일기당천)
//   · 아슬아슬 피하기(대시로 스침) → 가끔 '옳지!'
//   · 한 대도 안 맞고 방 깨기 → '깨끗하다!'
//   · 비급을 처음 깨침 → '얼씨구!'
// - 보스를 베면 먹물이 튀고 붉은 「斬」 도장이 쾅 찍힘 + '얼씨구 좋다!'
// - 한꺼번에 몰리지 않게: 추임새는 한 번에 하나, 4초 간격 (보스만 예외)
const MILESTONE = [[10, '파죽지세', '대나무 쪼개듯!'], [30, '일당백', '혼자서 백을!'], [50, '추풍낙엽', '가을바람에 낙엽처럼'], [100, '일기당천', '홀로 천을 당한다']];
const GAP = 4000;

export function createChuimsae(app, getAudio) {
  let last = -1e9, mile = 0, roomHurt = false, el = null, seal = null;
  const now = () => performance.now();
  function drum(big) {
    const ctx = getAudio?.(); if (!ctx || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime, out = ctx.createGain(); out.gain.value = .55; out.connect(ctx.destination);
      // 둥 (북 가죽)
      const hit = (at, f0, vol, len) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(48, at + len * .6); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + .02); };
      // 딱 (북 테두리)
      const rim = at => { const n = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .05), ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = n; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.4; g.gain.value = .9; s.connect(f).connect(g).connect(out); s.start(at); };
      if (big) { hit(t, 130, .9, .55); rim(t + .16); hit(t + .3, 150, .8, .5); }
      else { rim(t); hit(t + .1, 150, .75, .42); }
    } catch {}
  }
  function call(word, sub, big, force, right) {
    if (!force && now() - last < GAP) return false;
    last = now(); el?.remove();
    el = document.createElement('div'); el.className = 'chuim' + (big ? ' big' : '') + (right ? ' right' : ''); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<i class="chDrum"></i><b>${word}</b>${sub ? `<small>${sub}</small>` : ''}`;
    app.appendChild(el); const me = el; setTimeout(() => { me.remove(); if (el === me) el = null; }, big ? 2300 : 1800);
    drum(big); return true;
  }
  function bossSeal(name) {
    seal?.remove();
    seal = document.createElement('div'); seal.className = 'bossSeal'; seal.setAttribute('aria-hidden', 'true');
    seal.innerHTML = `<i class="bsInk a"></i><i class="bsInk b"></i><i class="bsInk c"></i><div class="bsStamp">斬</div>${name ? `<div class="bsName">${name}<small>베어 냈다!</small></div>` : ''}`;
    app.appendChild(seal); const me = seal; setTimeout(() => { me.remove(); if (seal === me) seal = null; }, 2100);
  }
  function event(e) {
    switch (e.type) {
      case 'runRoom': roomHurt = false; mile = 0; break;
      case 'damage': if (e.target === 0 && e.amount > 0) roomHurt = true; break;
      case 'gruntChain': {
        if (e.chain < mile) mile = 0;
        const m = MILESTONE.filter(([n]) => e.chain >= n && n > mile).pop();
        if (m) { mile = m[0]; call(m[1], m[2], m[0] >= 50, true, true); /* 사자성어는 오른쪽 */ }
        break;
      }
      case 'perfectDash': if (Math.random() < .35) call(Math.random() < .5 ? '옳지!' : '그렇지!', '', false); break;
      case 'inkJamo': if (e.first) call('얼씨구!', '비급을 깨쳤다', true, true); break;
      case 'runRoomClear': if (!roomHurt) call('깨끗하다!', '한 대도 안 맞았다', false); roomHurt = false; break;
      case 'bossDown': if (e.owner === 0) { bossSeal(String(e.text || '').split(' 격파')[0]); setTimeout(() => call('얼씨구 좋다!', '', true, true), 650); } break;
    }
  }
  function clear() { el?.remove(); seal?.remove(); el = seal = null; mile = 0; roomHurt = false; }
  return { event, clear, call, bossSeal };
}
