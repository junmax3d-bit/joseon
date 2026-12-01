// 싱글 재미: AI 상대의 성격과 말풍선. 게임 규칙은 건드리지 않고 "누가 무슨 말을 할지"만 정한다.
// 성격 번호(f.persona)는 core.js 가 경기 시작 때 정한다.
export const PERSONAS = [
  { name: '허세', start: ['오늘도 1등은 나야!', '구경이나 해!'], koPlayer: ['너무 쉬운데?', '다음!'], koByPlayer: ['운 좋았네!', '방심했을 뿐이야!'], lead: ['봤지? 이게 실력이야', '따라올 수 있겠어?'], playerLead: ['뭐? 1등을 뺏겼다고?'], transform: ['각성 완료! 비켜!'], steal: ['기운 구슬 고마워~'], revenge: ['이번엔 안 봐줘!'] },
  { name: '투덜이', start: ['또 너야? 귀찮게…', '빨리 끝내자.'], koPlayer: ['그러게 비키라니까.', '하암…'], koByPlayer: ['으… 기름 샜잖아!', '이건 반칙이야!'], lead: ['흥, 당연하지.'], playerLead: ['쳇, 잠깐 봐준 거야.'], transform: ['귀찮지만 각성이다.'], steal: ['이건 내 거야.'], revenge: ['진짜 화났다!'] },
  { name: '열혈', start: ['가자가자가자!', '불태워 주마!'], koPlayer: ['한 방 더!', '좋았어!!'], koByPlayer: ['크윽, 다시 간다!', '아직이다!'], lead: ['이 기세 그대로!'], playerLead: ['좋아, 그래야 재밌지!'], transform: ['풀파워다!!'], steal: ['내가 가져간다!'], revenge: ['복수다아아!'] },
  { name: '냉정', start: ['분석 완료. 너는 진다.', '계산대로 간다.'], koPlayer: ['예상대로.', '오차 없음.'], koByPlayer: ['오차 발생… 재계산.', '흥미로운 변수군.'], lead: ['승률 92%.'], playerLead: ['변수가 늘었군.'], transform: ['기운 최대.'], steal: ['효율적이군.'], revenge: ['패턴 수정 완료.'] },
];
export const BOSS_LINES = { start: ['내 구역에 들어왔군!', '베어 주마, 꼬마 검객!'], koPlayer: ['이게 보스의 힘이다!', '한참 멀었다!'], koByPlayer: ['이럴 수가…!', '제법이군…!'], lead: ['무릎 꿇어라!'], playerLead: ['건방진 녀석!'], transform: ['더 강해진다!'], steal: ['내놔라!'], rage: ['이제 진심이다!!', '용서 못 한다!!'] };
export const RIVAL_START = '라이벌! 이번엔 내가 이긴다!';

export class RivalVoice {
  constructor(rand = Math.random) { this.rand = rand; this.reset(); }
  reset() { this.lastAt = -9; this.per = {}; this.leader = null; this.started = false; this.lastElapsed = 0; }
  pick(f, kind) {
    const lines = (f.boss ? BOSS_LINES : PERSONAS[f.persona ?? 0] || PERSONAS[0])[kind];
    return lines?.length ? lines[Math.floor(this.rand() * lines.length) % lines.length] : null;
  }
  // 너무 자주 떠들지 않게: 전체 2.2초, 한 검객당 5초 간격 (중요한 순간은 force)
  say(arena, f, kind, force = false) {
    if (!f || f.id === 0) return null;
    const t = arena.elapsed;
    if (!force && (t - this.lastAt < 2.2 || t - (this.per[f.id] ?? -9) < 5)) return null;
    const text = this.pick(f, kind);
    if (!text) return null;
    this.lastAt = t; this.per[f.id] = t;
    return { id: f.id, text, kind };
  }
  // 매 프레임: 경기 시작 인사, 선두 변화
  update(arena) {
    const out = [];
    if (arena.elapsed < this.lastElapsed - .5) this.reset();
    this.lastElapsed = arena.elapsed;
    if (!arena.running || arena.training || arena.options.mode !== 'campaign') return out;
    if (!this.started && arena.elapsed > .8) {
      this.started = true;
      const who = arena.fighters.find(f => f.boss) || arena.fighters.find(f => f.rival);
      const r = who && this.say(arena, who, 'start', true);
      if (r) { if (who.rival && !who.boss && this.rand() < .5) r.text = RIVAL_START; out.push(r); }
    }
    const top = Math.max(...arena.fighters.map(f => f.score));
    const leaders = arena.fighters.filter(f => f.score === top);
    const leader = top > 0 && leaders.length === 1 ? leaders[0].id : null;
    if (leader !== this.leader) {
      const prev = this.leader; this.leader = leader;
      if (leader != null && leader > 0) { const r = this.say(arena, arena.fighters[leader], 'lead'); if (r) out.push(r); }
      else if (leader === 0 && prev != null) {
        const rv = arena.fighters.find(f => (f.rival || f.boss) && f.respawn <= 0);
        const r = rv && this.say(arena, rv, 'playerLead');
        if (r) out.push(r);
      }
    }
    return out;
  }
  // 경기 사건에 반응
  event(e, arena) {
    if (arena.training || arena.options.mode !== 'campaign') return null;
    if (arena.options.run && e.type !== 'bossRage') return null; // 도전에선 보스 분노 대사만
    const F = arena.fighters;
    if (e.type === 'ko' && e.victim === 0 && e.owner > 0) return this.say(arena, F[e.owner], 'koPlayer', F[e.owner].rival || F[e.owner].boss);
    if (e.type === 'ko' && e.owner === 0 && e.victim > 0) { const f = F[e.victim]; return this.say(arena, f, 'koByPlayer', f.rival || f.boss); }
    if (e.type === 'robot' && e.owner > 0) return this.say(arena, F[e.owner], 'transform');
    if (e.type === 'coreSteal' && e.owner > 0 && e.victim === 0) return this.say(arena, F[e.owner], 'steal');
    if (e.type === 'bossRage') return this.say(arena, F[e.owner], 'rage', true);
    if (e.type === 'rivalRevenge') return this.say(arena, F[e.owner], 'revenge', true);
    return null;
  }
}
