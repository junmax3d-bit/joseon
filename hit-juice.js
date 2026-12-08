// 타격감 연출: 화면 번쩍임, 피격 가장자리 붉은빛, KO 슬로모션, 휴대폰 진동.
// 게임 규칙·수치는 건드리지 않고 보이는 것과 시간 흐름만 다룬다.
export const KO_SLOW_SECONDS = 0.55, KO_SLOW_SCALE = 0.28;

// 진동 켜기/끄기: 설정 화면에서 바꾸고 이 기기에 저장 (기본 켜짐)
const VIBE_KEY = 'rivet-vibration-v1';
let vibeOn = true;
try { vibeOn = globalThis.localStorage?.getItem(VIBE_KEY) !== 'off'; } catch {}
export const vibrationEnabled = () => vibeOn;
export function setVibration(on) {
  vibeOn = !!on;
  try { globalThis.localStorage?.setItem(VIBE_KEY, vibeOn ? 'on' : 'off'); } catch {}
  if (vibeOn) vibrate(30); else { try { navigator.vibrate?.(0); } catch {} }
}
export const vibrate = pattern => { if (!vibeOn) return; try { navigator.vibrate?.(pattern); } catch {} };

export class HitJuice {
  constructor(root) {
    this.slow = 0;
    this.log = [];
    const doc = globalThis.document;
    if (!doc) { this.flash = this.hurt = null; return; }
    this.flash = doc.createElement('div');
    this.flash.className = 'hitFlash';
    this.flash.setAttribute('aria-hidden', 'true');
    this.hurt = doc.createElement('div');
    this.hurt.className = 'hurtEdge';
    this.hurt.setAttribute('aria-hidden', 'true');
    root?.append(this.flash, this.hurt);
  }
  // 실제 흐른 시간 dt를 받아 게임 진행 속도 배율을 돌려준다.
  timeScale(dt) {
    if (this.slow <= 0) return 1;
    this.slow = Math.max(0, this.slow - dt);
    const u = 1 - this.slow / KO_SLOW_SECONDS; // 0→1
    return u < 0.6 ? KO_SLOW_SCALE : KO_SLOW_SCALE + (1 - KO_SLOW_SCALE) * ((u - 0.6) / 0.4) ** 2;
  }
  pulse(el, kind) {
    this.log.push(kind);
    if (!el) return;
    el.className = el.className.split(' ')[0];
    void el.offsetWidth;
    el.classList.add(kind);
  }
  event(e) {
    if (e.type === 'damage' && e.amount > 0) {
      if (e.owner === 0) {
        vibrate(e.heavy || e.cue === 'weak' ? 22 : 8);
        if (e.heavy || e.cue === 'weak') this.pulse(this.flash, e.cue === 'weak' ? 'weak' : 'heavy');
      } else if (e.target === 0 && e.cue === 'field') {
        vibrate(6);
        this.pulse(this.hurt, 'field');
      } else if (e.target === 0) {
        vibrate(e.heavy ? 45 : 20);
        this.pulse(this.hurt, e.heavy ? 'big' : 'small');
      }
    } else if (e.type === 'ko' && e.owner === 0 && e.victim !== 0) {
      this.slow = KO_SLOW_SECONDS;
      vibrate([35, 40, 70]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'ko' && e.victim === 0) {
      vibrate(80);
      this.pulse(this.hurt, 'big');
    } else if (e.type === 'comboHit' && e.owner === 0) {
      vibrate(e.combo >= 4 ? [20, 30, 40] : e.combo >= 3 ? 18 : 10);
      if (e.combo >= 4) this.pulse(this.flash, 'heavy');
    } else if (e.type === 'netted') {
      vibrate([30, 30, 30]);
      this.pulse(this.hurt, 'small');
    } else if (e.type === 'netWiggle') {
      vibrate(10);
    } else if (e.type === 'netFree') {
      vibrate([15, 20, 35]);
      this.pulse(this.flash, 'weak');
    } else if (e.type === 'perfectDodge' && e.owner === 0) {
      this.slow = Math.max(this.slow, KO_SLOW_SECONDS * 0.6);
      vibrate([15, 25, 15]);
      this.pulse(this.flash, 'weak');
    } else if (e.type === 'runCore') {
      this.slow = KO_SLOW_SECONDS;
      vibrate([30, 30, 90]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'ultimate' && e.owner === 0) {
      vibrate([40, 30, 80]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'wallSlam' && (e.owner === 0 || e.victim === 0)) {
      if (e.owner === 0) { this.slow = Math.max(this.slow, KO_SLOW_SECONDS * 0.45); vibrate([25, 20, 45]); this.pulse(this.flash, 'heavy'); }
      else { vibrate(50); this.pulse(this.hurt, 'big'); }
    } else if (e.type === 'ringOut' && e.owner === 0 && e.victim !== 0) {
      this.slow = KO_SLOW_SECONDS;
      vibrate([35, 40, 90]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'grabThrow' && e.owner === 0) {
      vibrate(e.punish ? [20, 20, 40] : 28);
      this.pulse(this.flash, e.punish ? 'weak' : 'heavy');
    } else if (e.type === 'grabThrow' && e.victim === 0) {
      vibrate(45);
      this.pulse(this.hurt, 'big');
    } else if (e.type === 'chargeFull' && e.owner === 0) {
      vibrate(12);
    } else if (e.type === 'chargeSmash' && e.owner === 0 && e.hits > 0) {
      if (e.full) this.slow = Math.max(this.slow, KO_SLOW_SECONDS * 0.4);
      vibrate(e.full ? [30, 25, 60] : 30);
      this.pulse(this.flash, e.full ? 'ko' : 'heavy');
    } else if (e.type === 'bossSlam') {
      vibrate(e.hit ? [50, 30, 70] : 25);
      if (e.hit) this.pulse(this.hurt, 'big');
    } else if (e.type === 'bossOpen') {
      vibrate(15);
      this.pulse(this.flash, 'weak');
    } else if (e.type === 'hordeClear') {
      this.slow = KO_SLOW_SECONDS * 1.4;
      vibrate([50, 40, 120]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'gruntChain' && e.chain >= 3) {
      // 2026-12-05: 연속 깨기 때 화면 전체 느려짐 끔 (안 맞은 좀비까지 멈칫해 보임)
      vibrate([20, 15, 35]);
      this.pulse(this.flash, 'heavy');
    } else if (e.type === 'gruntDown') {
      vibrate(18);
    } else if (e.type === 'bossDown' && e.owner === 0) {
      this.slow = KO_SLOW_SECONDS * 1.4;
      vibrate([50, 40, 120]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'bossRage') {
      vibrate([20, 20, 20]);
      this.pulse(this.hurt, 'small');
    } else if (e.type === 'goldenRush') {
      vibrate(30);
      this.pulse(this.flash, 'gold');
    // 2026-12-04 손맛: 아슬아슬 회피(반격) · 일섬 · 처형 · 방 마지막 한 마리
    } else if (e.type === 'perfectDash') {
      this.slow = Math.max(this.slow, KO_SLOW_SECONDS * 0.5);
      vibrate([15, 20, 15]);
      this.pulse(this.flash, 'weak');
    } else if (e.type === 'issenCut') {
      if (e.n > 0) this.slow = Math.max(this.slow, KO_SLOW_SECONDS * (e.n >= 5 ? 0.9 : 0.6));
      vibrate(e.n >= 5 ? [30, 25, 80] : [25, 20, 40]);
      this.pulse(this.flash, e.n >= 5 ? 'ko' : 'heavy');
    } else if (e.type === 'execute') {
      this.slow = Math.max(this.slow, KO_SLOW_SECONDS * 0.8);
      vibrate([35, 30, 70]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'evolvePick' && e.owner === 0) {
      this.slow = KO_SLOW_SECONDS * 1.4;
      vibrate([40, 30, 40, 30, 120]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'lastKill') {
      this.slow = KO_SLOW_SECONDS * 1.6;
      vibrate([40, 40, 110]);
      this.pulse(this.flash, 'ko');
    } else if (e.type === 'robot' && e.owner === 0) {
      vibrate([20, 30, 20]);
      this.pulse(this.flash, 'robot');
    }
  }
}
