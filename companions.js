// 이름 있는 동료 (2026-12-03 사용자 요청: "챕터를 깰 때마다 새 인물이 등장 · 데리고 다니며 플레이가 깊어지게")
// - 챕터 보스를 처음 쓰러뜨리면 그 챕터의 동료가 합류(이야기 장면) → 그다음 도전부터 길 위 우리에서 구할 수 있음
// - 포졸은 처음부터 (이름 없는 동료). 아낙·꼬마는 구하면 선물만 줌
// - 저장: profile.story.allies (만난 동료), profile.story.bond (같이 싸운 횟수: 구출한 판 수)
// - 싸움 동작·숫자는 road-events.js ALLY, 여기는 이름·이야기·도감 글
// - 그림: GPT 38번(동료판·합류 장면)이 오기 전엔 합류 장면 = 챕터 그림, 얼굴 = 지금 마을 사람 그림에 색
import { STORY } from './story.js';
import { RELICS, ART39 } from './run-cards.js';
// <JOIN38> tools/import_art_38.py 가 채움 — 손으로 고치지 않기
export const JOIN38 = {"healer": "./assets/x/15fd753df928.webp", "hunter": "./assets/x/6eb8d57baa81.webp", "officer": "./assets/x/81baa59699d9.webp", "shaman": "./assets/x/4180eccaac42.webp", "monk": "./assets/x/57f3ec41757b.webp", "all": "./assets/x/8b981a20ff4c.webp"};
// </JOIN38>
import { ALLY, REV36, ALLY38, allyFace, allyHue, ACARD, LINKS, TRUST, TRUST_TEXT, TRUST_SKILL, ROLE_WORD, trustLv } from './road-events.js';

export const COMPANIONS = [
  { id: 'healer', chapter: 0, name: '연화', title: '의녀', line: '장터 약방의 의녀. 다친 사람을 그냥 지나치지 못한다.',
    role: '곁에서 6초마다 체력을 채워 줘요. 내 체력이 가득하면 다친 동료를 돌봐요.',
    join: [['연화', '살려 주셔서 고마워요… 장터 약방 의녀, 연화라고 해요.'], ['연화', '칼은 못 쓰지만, 다치면 제가 바로 낫게 해 드릴게요.'], ['', '이제 길 위 우리에서 의녀 연화를 구할 수 있어요.']] },
  { id: 'hunter', chapter: 1, name: '범이', title: '사냥꾼', line: '대숲에서 호랑이를 쫓던 젊은 사냥꾼. 활 솜씨는 고을 제일.',
    role: '뒤에서 가장 가까운 좀비에게 화살을 쏴요. 멀리 있는 좀비부터 막아 줘요.',
    join: [['범이', '휴, 대숲 좀비 떼에 화살이 다 떨어질 뻔했수.'], ['범이', '범이요. 뒤는 내가 맡을 테니 형님은 앞만 보슈!'], ['', '이제 길 위 우리에서 사냥꾼 범이를 구할 수 있어요.']] },
  { id: 'officer', chapter: 2, name: '강철', title: '무관', line: '궁궐을 지키던 무관. 무너진 궁에서 홀로 버티고 있었다.',
    role: '앞장서서 큰 칼로 좀비를 크게 베고 멀리 날려요. 튼튼해요.',
    join: [['강철', '궁을 지키지 못한 죄인이오. 허나 칼은 아직 녹슬지 않았소.'], ['강철', '이 강철, 그대의 칼 옆에 서겠소!'], ['', '이제 길 위 우리에서 무관 강철을 구할 수 있어요.']] },
  { id: 'shaman', chapter: 3, name: '달래', title: '무녀', line: '늪가 당집의 무녀. 안개 속 원한을 달래는 방울 소리를 낸다.',
    role: '곁에 좀비가 몰려오면 방울과 부적으로 둘레 좀비를 밀어내요.',
    join: [['달래', '이 안개… 원한이 너무 깊어요. 혼자서는 못 걷어 내요.'], ['달래', '달래예요. 제 방울 소리가 좀비를 물리쳐 줄 거예요.'], ['', '이제 길 위 우리에서 무녀 달래를 구할 수 있어요.']] },
  { id: 'monk', chapter: 4, name: '무진', title: '승병', line: '산성을 지키던 승병. 커다란 쇠지팡이 하나로 성문을 막아섰다.',
    role: '내 앞을 막아서서 좀비에게 대신 물려요. 쇠지팡이를 휘둘러 둘레를 쓸어요. 아주 튼튼해요.',
    join: [['무진', '나무아미타불… 산성은 무너졌어도 소승은 아직 서 있소.'], ['무진', '앞은 이 무진이 막겠소. 시주는 마음껏 베시오.'], ['', '이제 길 위 우리에서 승병 무진을 구할 수 있어요.']] },
];
// 신뢰 단계가 오를 때 한마디 (1·2·3단계)
const TRUST_LINES = {
  healer: ['이제 형님 상처는 제가 제일 잘 알아요.', '위험하면 기다리지 않을게요. 바로 달려갈게요!', '어디든 같이 가요. 처음부터 곁에 있을게요.'],
  hunter: ['형님 등 뒤는 이제 걱정 마슈.', '화살 두 대씩! 아버지한테 배운 솜씨유.', '다음 길도 처음부터 같이 갑시다!'],
  officer: ['그대의 칼끝을 믿게 되었소.', '세 번 베면 한 바퀴! 궁에서 익힌 검법이오.', '이 강철, 처음부터 그대 곁에 서겠소.'],
  shaman: ['당신 곁에선 방울 소리가 맑아져요.', '방울이 두 번 울리면… 원한도 두 번 물러나요.', '처음 길부터 제가 지켜 드릴게요.'],
  monk: ['시주와 함께라면 소승도 든든하오.', '쓰러져도 한 번은 다시 일어나겠소. 나무아미타불.', '앞길은 처음부터 이 무진이 막겠소.'],
};
export const companionOf = id => COMPANIONS.find(c => c.id === id);
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c % 28 ? a : b); };
export const trustDetail = (id, lv) => lv === 1 ? TRUST_TEXT[1] : lv === 2 ? TRUST_SKILL[id] : '공적 탭 「동료」에서 동행으로 정하면 도전을 시작할 때부터 같이 걸어요';
// 신뢰 단계 장면 (story.play('trust-<id>-<lv>'))
export function trustStory(id, lv) {
  const c = companionOf(id); if (!c) return null; const k = `trust-${id}-${lv}`;
  STORY[k] = [{ art: JOIN38[id] || `assets/ui/chapter-${c.chapter + 1}.webp`, square: !!JOIN38[id], sfx: 'rescue', fx: 'glow', lines: [[c.name, TRUST_LINES[id][lv - 1]], ['', `${c.title} ${c.name} 신뢰 ${'★'.repeat(lv)} ${lv}단계! — ${trustDetail(id, lv)}`, { sfx: 'allyJoin', fx: 'flash' }]] }];
  return k;
}

// 합류 장면 → 이야기 화면(story-ui.js)이 그대로 틀어 줌: story.play('join-<id>')
for (const c of COMPANIONS) STORY['join-' + c.id] = [{ art: JOIN38[c.id] || `assets/ui/chapter-${c.chapter + 1}.webp`, square: !!JOIN38[c.id], sfx: 'rescue', fx: 'glow',
  lines: [['', `— ${['장터를', '대숲길을', '도깨비 궁궐을', '안개 늪을', '무너진 산성을'][c.chapter]} 되찾았다 —`], ...c.join.map(([who, t], i) => i === c.join.length - 1 ? [who, t, { sfx: 'allyJoin', fx: 'flash' }] : [who, t])] }];

// 저장 정리 (story.js cleanStory 가 부름)
export function cleanAllies(s) {
  const ids = COMPANIONS.map(c => c.id);
  const allies = Array.isArray(s?.allies) ? [...new Set(s.allies.filter(id => ids.includes(id)))] : [];
  const bond = {}; for (const id of ids) { const v = s?.bond?.[id]; if (Number.isInteger(v) && v > 0) bond[id] = Math.min(v, 1e6); }
  const links = Array.isArray(s?.links) ? [...new Set(s.links.filter(id => LINKS.some(L => L.id === id)))] : [];
  const escort = allies.includes(s?.escort) && trustLv(bond[s.escort]) >= 3 ? s.escort : null;
  const saved = Number.isInteger(s?.saved) && s.saved > 0 ? Math.min(s.saved, 1e7) : 0;
  const relics = Array.isArray(s?.relics) ? [...new Set(s.relics.filter(id => RELICS[id]))] : [];
  return { allies, bond, links, escort, saved, relics };
}
// 도전이 끝났을 때: 이번에 처음 깬 챕터의 동료 합류 + 같이 싸운 횟수. 새로 합류한 동료 id 를 돌려줌
// 돌려줌: { joined: 새로 합류한 동료 id | null, ups: [{id, lv}] 신뢰가 오른 동료, links: [새로 찾은 인연 id] }
export function companionsAfterRun(p, run, perks = []) {
  p.story = p.story || {}; const s = cleanAllies(p.story); Object.assign(p.story, s);
  const ups = [], links = [], relics = [];
  p.story.saved += (run?.revRescued || []).length;
  for (const id of new Set(perks || [])) if (RELICS[id] && !p.story.relics.includes(id)) { p.story.relics.push(id); relics.push(id); }
  for (const who of new Set(run?.revRescued || [])) if (companionOf(who)) { const before = trustLv(p.story.bond[who]); p.story.bond[who] = (p.story.bond[who] || 0) + 1; const lv = trustLv(p.story.bond[who]); if (lv > before) ups.push({ id: who, lv }); }
  for (const id of run?.revLinks || []) if (!p.story.links.includes(id)) { p.story.links.push(id); links.push(id); }
  let joined = null;
  if (run?.won) { const c = COMPANIONS.find(x => x.chapter === run.chapter); if (c && !p.story.allies.includes(c.id)) { p.story.allies.push(c.id); joined = c.id; } }
  return { joined, ups, links, relics };
}
// 마을 사람을 구할수록 주막이 북적이고 길 위가 든든해짐 (road-events.js 가 options.saved 로 씀)
export const SAVED_STEPS = [{ n: 10, text: '우물 회복 +50%' }, { n: 30, text: '주먹밥 회복 2배' }, { n: 60, text: '도전마다 포졸이 처음부터 동행' }];
// 주막 탭 「주막 손님」 띠: 만난 동료 얼굴 + 구한 사람 수 + 다음 보상까지
export function tavernStrip(p) {
  const st = cleanAllies(p?.story), next = SAVED_STEPS.find(x => st.saved < x.n), prev = [...SAVED_STEPS].reverse().find(x => st.saved >= x.n);
  const faces = [...st.allies.map(id => `<i style="${face(id)};filter:${HUE[id]}"></i>`), ...Array.from({ length: Math.min(6, Math.floor(st.saved / 5)) }, (_, i) => `<i class="v" style="${face(['mom', 'kid', 'guard'][i % 3])}"></i>`)].join('');
  return `<div class="tavernStrip" role="button" tabindex="0" data-tavern><b>주막 손님</b><span class="tsFaces">${faces || '<small>아직 아무도 없어요</small>'}</span>`
    + `<span class="tsText">구한 마을 사람 <b>${st.saved}</b>명${next ? ` · <em>${next.n}명</em>이면 ${next.text}` : ' · 모든 보상 받음!'}</span><i class="tsBar"><s style="width:${next ? Math.round((st.saved - (prev?.n || 0)) / (next.n - (prev?.n || 0)) * 100) : 100}%"></s></i></div>`;
}
// 이야기 장면 이어 틀기: 합류 → 신뢰 단계 → (끝나면 then)
export function afterRunScenes(res) { const out = []; if (res?.joined) out.push('join-' + res.joined); for (const u of res?.ups || []) { const k = trustStory(u.id, u.lv); if (k) out.push(k); } return out; }

// 공적 탭 「동료」 칸: 동료 카드(신뢰 별·다음 단계·열리는 보상·동료 카드·동행) + 인연 목록
const face = id => { const s = allyFace(id); return s ? `background-image:url(${s})${ALLY38['face-' + id] ? ';background-size:cover;background-position:center' : ''}` : ''; };
const HUE = new Proxy({}, { get: (_, id) => allyHue(id) });
const PLACE = ['장터 마당', '대숲길', '도깨비 궁궐', '안개 늪', '무너진 산성'];
const nameOf = id => id === 'guard' ? '포졸' : companionOf(id)?.name || '?';
export function companionPanel(p) {
  const st = cleanAllies(p?.story), met = st.allies, bond = st.bond;
  const cards = COMPANIONS.map(c => {
    const ok = met.includes(c.id);
    if (!ok) return `<div class="compCard locked" aria-disabled="true"><i class="compFace" style="${face(c.id)};filter:brightness(0) opacity(.55)"></i><b>???</b><small>「${PLACE[c.chapter]}」 보스를 쓰러뜨리면 만나요</small></div>`;
    const n = bond[c.id] || 0, T = trustLv(n), next = TRUST.steps[T], prev = TRUST.steps[T - 1] || 0, pct = next ? Math.round((n - prev) / (next - prev) * 100) : 100;
    const steps = [1, 2, 3].map(lv => `<li class="${T >= lv ? 'on' : ''}"><b>${'★'.repeat(lv)}</b> ${TRUST.steps[lv - 1]}판 · ${trustDetail(c.id, lv)}</li>`).join('');
    const esc = T >= 3 ? `<span class="compEsc${st.escort === c.id ? ' on' : ''}" role="button" tabindex="0" data-escort="${c.id}">${st.escort === c.id ? '동행 중 ✓' : '동행으로 정하기'}</span>` : '';
    return `<div class="compCard" data-comp="${c.id}" role="button" tabindex="0"><i class="compFace" style="${face(c.id)};filter:${HUE[c.id]}"></i>`
      + `<b>${c.title} ${c.name} <span class="compRoleTag">${ROLE_WORD[ALLY[c.id].role]}</span></b><small>${c.line}</small><em class="compRole">${c.role}</em>`
      + `<div class="compTrust"><span>신뢰 <b>${'★'.repeat(T)}${'☆'.repeat(3 - T)}</b></span><i><s style="width:${pct}%"></s></i><small>${next ? `같이 싸운 판 ${n} · 다음 단계까지 ${next - n}판` : `같이 싸운 판 ${n} · 신뢰 최고!`}</small></div>`
      + `<ul class="compSteps">${steps}</ul><div class="compCardTip"><b>동료 카드</b> ${ACARD[c.id].name} — 데리고 다니면 강화 카드에 나와요</div>${esc}</div>`;
  }).join('');
  const links = LINKS.map(L => {
    const found = st.links.includes(L.id), known = [L.a, L.b].filter(x => x === 'guard' || met.includes(x));
    return found ? `<div class="compLink on"><b>${L.name}</b><span>${nameOf(L.a)} + ${nameOf(L.b)}</span><small>${L.desc}</small></div>`
      : `<div class="compLink"><b>???</b><span>${known.length ? known.map(nameOf).join(' + ') + (known.length < 2 ? ' + ?' : '') : '? + ?'}</span><small>${known.length === 2 ? '둘을 함께 데리고 다녀 보세요!' : '두 동료를 함께 데리고 다니면 찾을 수 있어요'}</small></div>`;
  }).join('');
  return `<div class="compPanel">${met.length >= COMPANIONS.length && JOIN38.all ? `<img class="compAll" alt="다섯 동료가 함께 걷는 그림" src="${JOIN38.all}">` : ''}<h4>동료 <small>${met.length} / ${COMPANIONS.length}</small></h4>`
    + `<ol class="compHow"><li><b>만나기</b>챕터 보스를 처음 쓰러뜨리면 합류</li><li><b>구하기</b>길 위 나무 우리를 부수면 같이 싸워요</li><li><b>신뢰</b>같이 싸울수록 강해지고 기술이 열려요</li></ol>`
    + `<div class="compGrid">${cards}</div><h4>인연 <small>${st.links.length} / ${LINKS.length}</small></h4><p class="compHint">두 동료를 함께 데리고 다니면 숨은 힘이 켜져요.</p><div class="compLinks">${links}</div>`
    + `<h4>마을 사람 <small>${st.saved}명 구함</small></h4><ul class="compSaved">${SAVED_STEPS.map(x => `<li class="${st.saved >= x.n ? 'on' : ''}"><b>${x.n}명</b>${x.text}</li>`).join('')}</ul>`
    + `<h4>유물 도감 <small>${st.relics.length} / ${Object.keys(RELICS).length}</small></h4><p class="compHint">도전 중 3번째·7번째 방을 깨면 유물 셋 중 하나를 골라요.</p><div class="compRelics">${Object.entries(RELICS).map(([id, R]) => st.relics.includes(id) ? `<div class="on"><i style="background-image:url(${ART39[id] || `assets/cards/${R.art}.webp`})"></i><b>${R.name}</b><small>${R.desc}</small></div>` : `<div><i></i><b>???</b><small>아직 못 찾았어요</small></div>`).join('')}</div></div>`;
}
// ── 무예 수련 (2026-12-03 깊이 4단계): 갈래 4개 × 3단계. 수련 점수로 배움 → 판마다 다르게 싸움
//   점수: 처음 1점 + 도전에서 방 5개 이상 깨면 +1, 보스까지 깨면 +1. 「다시 배우기」는 공짜 (마음껏 바꿔 보기)
//   효과는 run-meta.js runOptions 가 martialTotals 로 모아 run* 숫자에 더함 (동료 갈래는 road-events.js 가 읽음)
export const MARTIAL = [
  { id: 'blade', name: '검술', tag: '베기형', desc: '베기가 세져요', nodes: [{ cost: 1, text: '치명타 확률 +5%', o: { crit: .05 } }, { cost: 2, text: '도전 시작 때 「날 선 검」 ★1', o: { card: 'blade' } }, { cost: 3, text: '좀비에게 주는 피해 +12%', o: { hit: .12 } }] },
  { id: 'gale', name: '궁술', tag: '활형', desc: '활·표창 카드를 들고 시작해요', nodes: [{ cost: 1, text: '「빠른 시위」 1단계를 들고 시작', o: { card: 'bowDraw' } }, { cost: 2, text: '「무거운 화살」 1단계를 들고 시작', o: { card: 'bowHeavy' } }, { cost: 3, text: '「표창」 1단계를 들고 시작', o: { card: 'shuriken' } }] },   // 2026-12-06 대시를 빼서 「질풍(대시형)」 → 「궁술(활형)」. 저장 키(gale)는 그대로
  { id: 'guard', name: '수호', tag: '버티기형', desc: '오래 버텨요', nodes: [{ cost: 1, text: '방을 깰 때 체력 +5', o: { roomHeal: 5 } }, { cost: 2, text: '받는 피해 −8%', o: { reduce: .08 } }, { cost: 3, text: '방마다 보호막 15', o: { roomShield: 15 } }] },
  { id: 'bond', name: '인연', tag: '동료형', desc: '동료가 든든해져요', nodes: [{ cost: 1, text: '동료 체력 +25%', o: { allyHp: .25 } }, { cost: 2, text: '동료 힘 +20%', o: { allyPow: .2 } }, { cost: 3, text: '데리고 다닐 동료 +1 (4명)', o: { allyMax: 1 } }] },
  { id: 'ink', name: '서예', tag: '붓형', desc: '일필휘지가 세져요', nodes: [{ cost: 1, text: '먹물 +15% (획이 길어짐)', o: { inkLen: .15 } }, { cost: 2, text: '「진한 먹」 1단계를 들고 시작', o: { card: 'inkDeep' } }, { cost: 3, text: '먹 한 단을 채우고 시작', o: { inkStart: 1 } }] },   // 2026-12-24 붓 키우기
];
const MKEY = (b, i) => b + i;
export function cleanMartial(m) { const ok = new Set(MARTIAL.flatMap(b => b.nodes.map((_, i) => MKEY(b.id, i)))); return { pts: Number.isInteger(m?.pts) && m.pts >= 0 ? Math.min(m.pts, 999) : 1, learned: Array.isArray(m?.learned) ? [...new Set(m.learned.filter(k => ok.has(k)))] : [] }; }
const martialOf = p => cleanMartial(p?.story?.martial);
export const martialSpent = m => MARTIAL.reduce((n, b) => n + b.nodes.reduce((k, x, i) => k + (m.learned.includes(MKEY(b.id, i)) ? x.cost : 0), 0), 0);
export const martialFree = p => { const m = martialOf(p); return m.pts - martialSpent(m); };
const nextNode = (m, b) => b.nodes.findIndex((_, i) => !m.learned.includes(MKEY(b.id, i)));
export const martialCanLearn = p => { const m = martialOf(p), free = m.pts - martialSpent(m); return MARTIAL.some(b => { const i = nextNode(m, b); return i >= 0 && b.nodes[i].cost <= free; }); };
export function martialLearn(p, branch) { p.story = p.story || {}; const m = martialOf(p), b = MARTIAL.find(x => x.id === branch); if (!b) return false; const i = nextNode(m, b); if (i < 0 || b.nodes[i].cost > m.pts - martialSpent(m)) return false; m.learned.push(MKEY(b.id, i)); p.story.martial = m; return b.nodes[i].text; }
export function martialReset(p) { p.story = p.story || {}; const m = martialOf(p); m.learned = []; p.story.martial = m; }
export function martialTotals(p) { const m = martialOf(p), t = { crit: 0, card: [], hit: 0, dash: 0, lunge: 0, dashExtra: 0, roomHeal: 0, reduce: 0, roomShield: 0, allyHp: 0, allyPow: 0, allyMax: 0, inkLen: 0, inkStart: 0 };
  for (const b of MARTIAL) b.nodes.forEach((x, i) => { if (!m.learned.includes(MKEY(b.id, i))) return; for (const [k, v] of Object.entries(x.o)) if (k === 'card') t.card.push(v); else t[k] += v; }); return t; }
// 도전이 끝나면 수련 점수 (돌려줌: 얻은 점수)
export function martialAfterRun(p, run) { if (!run) return 0; const n = ((run.cleared || 0) >= 5 ? 1 : 0) + (run.won ? 1 : 0); if (!n) return 0; p.story = p.story || {}; const m = martialOf(p); m.pts += n; p.story.martial = m; return n; }
export function martialPanel(p) {
  const m = martialOf(p), free = m.pts - martialSpent(m);
  return `<div class="martialPanel"><div class="mpHead"><b>무예 수련</b><span>수련 점수 <em>${free}</em> / ${m.pts}</span><span class="mpReset" role="button" tabindex="0" data-mreset>다시 배우기</span></div>`
    + `<p class="mpHow">갈래마다 위에서부터 차례로 배워요. 점수는 도전에서 <b>방 5개 이상</b> 깨면 +1, <b>보스</b>까지 깨면 +1. 다시 배우기는 공짜라 마음껏 바꿔 봐요.</p>`
    + `<div class="mpGrid">${MARTIAL.map(b => { const i = nextNode(m, b), can = i >= 0 && b.nodes[i].cost <= free;
      return `<div class="mpBranch mp-${b.id}"><h5>${ART39['m-' + b.id] ? `<img class="mpMedal" src="${ART39['m-' + b.id]}" alt="">` : ''}${b.name} <small>${b.tag}</small></h5><p>${b.desc}</p><ol>${b.nodes.map((x, k) => `<li class="${m.learned.includes(MKEY(b.id, k)) ? 'on' : k === i ? 'next' : ''}"><i>${x.cost}점</i>${x.text}</li>`).join('')}</ol>`
        + (i < 0 ? `<span class="mpBtn done">다 배움 ✓</span>` : `<span class="mpBtn${can ? '' : ' off'}" role="button" tabindex="0" data-mlearn="${b.id}">${can ? `배우기 (${b.nodes[i].cost}점)` : `점수 ${b.nodes[i].cost}점 필요`}</span>`) + `</div>`; }).join('')}</div></div>`;
}
export const COMP_CSS = `
#app .compPanel{margin:14px 0 4px}
#app .compPanel h4{margin:0 0 4px;font-size:17px;color:#fff}.compPanel h4 small{color:#f3c34a;font-size:13px;margin-left:6px}
#app .compHint{margin:0 0 8px;font-size:12px;color:#c9d2e8;line-height:1.4}
#app .compGrid{display:grid;grid-template-columns:1fr;gap:8px}
#app .compCard{display:grid;grid-template-columns:56px 1fr;column-gap:10px;text-align:left;background:#1b2140;border:2px solid #0a0f15;border-radius:14px;padding:8px 10px;color:#fff;box-shadow:0 3px 0 #0a0f15;cursor:pointer}
#app .compCard.locked{background:#151a2e;color:#8b93ad;cursor:default}
#app .compCard .compFace{grid-row:1/4;align-self:start;width:56px;height:56px;border-radius:50%;background:#2e3f7a center 18%/170% no-repeat;border:2px solid #f3c34a}
#app .compCard.locked .compFace{border-color:#3b4466}
#app .compCard b{font-size:15px}.compCard small{font-size:12px;color:#c9d2e8;line-height:1.35}
#app .compCard .compRole{font-style:normal;font-size:12px;color:#ffe08a;line-height:1.35;margin-top:2px}
#app .compCard>*:not(.compFace){grid-column:2}
#app .compCard .compRoleTag{font-size:10px;background:#2e3f7a;color:#ffe08a;border-radius:999px;padding:1px 6px;margin-left:4px;vertical-align:2px}
#app .compTrust{margin-top:5px;display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:center;font-size:12px}
#app .compTrust b{color:#ffd34a;letter-spacing:1px}
#app .compTrust i{height:7px;background:#0a0f15;border-radius:9px;overflow:hidden}
#app .compTrust i s{display:block;height:100%;background:linear-gradient(90deg,#ffb13a,#ffe27a)}
#app .compTrust small{grid-column:1/3;font-size:11px;color:#9fb0d8}
#app .compSteps{list-style:none;margin:5px 0 0;padding:0;font-size:11px;line-height:1.4;color:#6f7896}
#app .compSteps li.on{color:#e8eeff}#app .compSteps li b{color:#6f7896}#app .compSteps li.on b{color:#ffd34a}
#app .compCardTip{margin-top:5px;font-size:11px;color:#bfefff;background:#14344a;border-radius:8px;padding:4px 6px}
#app .compCardTip b{background:#1aa38c;color:#fff;border-radius:6px;padding:0 5px;margin-right:3px;font-size:10px}
#app .compEsc{margin-top:6px;justify-self:start;font:800 12px/1 system-ui,sans-serif;background:#f3c34a;color:#2a1a00;border:2px solid #0a0f15;border-radius:10px;padding:6px 10px;box-shadow:0 2px 0 #0a0f15;cursor:pointer}
#app .compEsc.on{background:#6fdc5a;color:#0a2a06}
#app .compHow{list-style:none;margin:0 0 8px;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;counter-reset:h}
#app .compHow li{background:#14203f;border:2px solid #0a0f15;border-radius:10px;padding:5px 6px;font-size:11px;color:#c9d2e8;line-height:1.3;counter-increment:h}
#app .compHow li b{display:block;color:#ffe08a;font-size:12px;margin-bottom:2px}#app .compHow li b::before{content:counter(h) '. '}
#app .compPanel h4+.compHint{margin-top:0}
#app .compLinks{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#app .compLink{background:#151a2e;border:2px solid #0a0f15;border-radius:10px;padding:6px 8px;color:#8b93ad;font-size:11px;line-height:1.3}
#app .compLink b{display:block;font-size:13px}#app .compLink span{display:block;color:#c9d2e8}
#app .compLink.on{background:#123a35;color:#bff3e6}#app .compLink.on b{color:#7ff0d8}
#app .compSaved{list-style:none;margin:0 0 4px;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#app .compSaved li{background:#151a2e;border:2px solid #0a0f15;border-radius:10px;padding:5px 6px;font-size:11px;color:#8b93ad;line-height:1.3}
#app .compSaved li b{display:block;font-size:13px}#app .compSaved li.on{background:#3a2e10;color:#ffe9b0}#app .compSaved li.on b{color:#ffd34a}
#app .compRelics{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
#app .compRelics>div{display:grid;grid-template-columns:34px 1fr;column-gap:6px;background:#151a2e;border:2px solid #0a0f15;border-radius:10px;padding:5px 6px;color:#8b93ad;font-size:11px;line-height:1.25}
#app .compRelics>div i{grid-row:1/3;width:34px;height:34px;border-radius:50%;background:#0a0f15 center/cover;box-shadow:0 0 0 2px #3b4466}
#app .compRelics>div.on{background:#2a1a45;color:#e2c8ff}#app .compRelics>div.on i{box-shadow:0 0 0 2px #c58cff}#app .compRelics>div.on b{color:#fff}
#app .tavernStrip{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;margin:8px 0;background:#1b2140;border:2px solid #0a0f15;border-radius:14px;padding:7px 10px;box-shadow:0 3px 0 #0a0f15;cursor:pointer;color:#fff}
#app .tavernStrip>b{font-size:13px;color:#ffe08a}
#app .tsFaces{display:flex;gap:2px;overflow:hidden}#app .tsFaces i{width:26px;height:26px;border-radius:50%;background:#2e3f7a center 18%/170% no-repeat;border:2px solid #f3c34a;flex:none}#app .tsFaces i.v{border-color:#6f7896;width:22px;height:22px;margin-top:2px}
#app .tsFaces small{font-size:11px;color:#8b93ad}
#app .tsText{grid-column:1/3;font-size:12px;color:#c9d2e8}#app .tsText b{color:#fff}#app .tsText em{font-style:normal;color:#ffd34a}
#app .tsBar{grid-column:1/3;height:6px;background:#0a0f15;border-radius:9px;overflow:hidden}#app .tsBar s{display:block;height:100%;background:linear-gradient(90deg,#ffb13a,#ffe27a)}
#app .martialPanel{margin:8px 0}
#app .mpHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#app .mpHead>b{font-size:17px;color:#fff}
#app .mpHead span{font-size:13px;color:#c9d2e8}#app .mpHead em{font-style:normal;font-size:17px;color:#ffd34a;font-weight:900}
#app .mpReset{margin-left:auto;font:800 11px/1 system-ui,sans-serif;background:#2e3f7a;color:#fff;border:2px solid #0a0f15;border-radius:9px;padding:5px 8px;cursor:pointer}
#app .mpHow{font-size:12px;color:#c9d2e8;line-height:1.4;margin:4px 0 8px}#app .mpHow b{color:#ffe08a}
#app .mpGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#app .mpBranch{background:#1b2140;border:2px solid #0a0f15;border-radius:14px;padding:8px;box-shadow:0 3px 0 #0a0f15;display:flex;flex-direction:column;gap:4px;color:#fff}
#app .mpBranch h5{margin:0;font-size:15px;display:flex;align-items:center;gap:5px;flex-wrap:wrap}#app .mpMedal{width:34px;height:34px;flex:none;filter:drop-shadow(0 2px 0 #0a0f15)}#app .mpBranch h5 small{font-size:10px;color:#9fb0d8;margin-left:3px}
#app .mpBranch>p{margin:0;font-size:11px;color:#c9d2e8}
#app .mpBranch ol{list-style:none;margin:2px 0;padding:0;display:flex;flex-direction:column;gap:3px}
#app .mpBranch li{font-size:11px;line-height:1.3;color:#6f7896;background:#121730;border-radius:7px;padding:3px 5px}
#app .mpBranch li i{font-style:normal;font-size:9px;background:#2a3050;color:#9fb0d8;border-radius:5px;padding:0 4px;margin-right:4px}
#app .mpBranch li.on{color:#fff;background:#2b3d1e}#app .mpBranch li.on i{background:#6fdc5a;color:#0a2a06}
#app .mpBranch li.next{color:#ffe9b0;outline:2px dashed #f3c34a66}
#app .mpBtn{margin-top:auto;text-align:center;font:800 12px/1 system-ui,sans-serif;background:#f3c34a;color:#2a1a00;border:2px solid #0a0f15;border-radius:10px;padding:7px 6px;box-shadow:0 2px 0 #0a0f15;cursor:pointer}
#app .mpBtn.off{background:#2a3050;color:#8b93ad;cursor:default}#app .mpBtn.done{background:#6fdc5a;color:#0a2a06;cursor:default}
#app .mp-blade h5{color:#ff9a7a}#app .mp-gale h5{color:#7fd8ff}#app .mp-guard h5{color:#ffd34a}#app .mp-bond h5{color:#7ff0d8}
#app .compAll{display:block;width:100%;border-radius:14px;border:2px solid #0a0f15;margin:4px 0 8px;aspect-ratio:1/1;object-fit:cover;max-height:240px}`;