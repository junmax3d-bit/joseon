// 장비: 검객 그림 양옆 6칸 (칼·갓·전복·노리개·신발·부적) + 보따리 + 합치기
// - 장비 = 능력치, 의복(outfits.js) = 모습만. 둘은 따로
// - 등급 5단계: 일반 → 고급 → 희귀 → 영웅 → 전설. 같은 칸·같은 종류·같은 등급 3개를 합치면 한 등급 위 1개
// - 얻는 곳: 도전이 끝날 때 (방 3개마다 1개, 10방 다 깨면 +2) — dropGear
// - 그림: GPT 요청 15_장비_아이콘 → `py tools/import_gear_icons.py` → assets/gear/<칸>-<등급>.webp. 없는 건 아래 코드 임시 아이콘
export const GRADES = [
  { name: '일반', color: '#9aa4ad' },
  { name: '고급', color: '#5cc46a' },
  { name: '희귀', color: '#4a9cf0' },
  { name: '영웅', color: '#b06cf0' },
  { name: '전설', color: '#f5b83a' },
];
// stat: 싸움에 더하는 값(run-meta 숫자), vals: 등급별 값, show: 화면 글
export const SLOTS = [
  { id: 'sword', name: '활', side: 0, names: ['대나무 활', '각궁', '흑각궁', '화각궁', '천궁'],   /* 2026-12-05 사용자 「기본 장비에 검이 아니라 활」: 칸 이름은 그대로 sword(저장 호환), 보이는 건 활 */ stat: 'damageBonus', vals: [1, 2, 4, 6, 9], show: v => `공격 +${v}` },
  { id: 'vest', name: '전복', side: 0, names: ['무명 전복', '두석 전복', '흑단 전복', '용문 전복', '금사 전복'], stat: 'hp', vals: [8, 15, 25, 38, 55], show: v => `생명 +${v}` },
  { id: 'shoes', name: '신발', side: 0, names: ['짚신', '미투리', '가죽 목화', '비단 운혜', '바람 목화'], stat: 'speedPct', vals: [1, 2, 3, 4, 6], show: v => `이동 +${v}%` },
  { id: 'hat', name: '갓', side: 1, names: ['패랭이', '흑립', '전립', '주립', '금관 갓'], stat: 'runCrit', vals: [2, 3, 5, 7, 10], show: v => `치명타 +${v}%` },
  { id: 'norigae', name: '노리개', side: 1, names: ['매듭 노리개', '옥 노리개', '산호 노리개', '삼작 노리개', '봉황 노리개'], stat: 'runRoomHeal', vals: [1, 2, 3, 5, 7], show: v => `방 회복 +${v}` },
  { id: 'charm', name: '부적', side: 1, names: ['종이 부적', '붉은 부적', '경면주사 부적', '벽사 부적', '천존 부적'], stat: 'damageReduction', vals: [2, 3, 5, 7, 10], show: v => `받는 피해 −${v}%` },
];
export const slotOf = id => SLOTS.find(s => s.id === id);

// ── 장비 종류 (2026-11-29 사용자: 장비 종류 늘리기). 칸마다 3종류: k=0 은 위 SLOTS 그대로, k=1·2 는 아래 KINDS
// add: 능력치 이름 → 등급별 값. 능력치: damageBonus 공격 · hp 생명 · speedPct 이동% · runCrit 치명타% · runRoomHeal 방 회복
//       damageReduction 받는 피해% · runBolt 벤 좀비 엽전 · runRoomShield 방마다 보호막 · runRerolls 카드 다시 뽑기 · runReach 엽전 자석%
// 그림: GPT 요청 30_장비_새종류 → assets/gear/<칸><종류>-<등급>.webp (예 sword1-0). 없으면 코드 임시 아이콘(칸 모양 + 종류 글자)
export const GRADE_WORD = ['헌', '튼튼한', '귀한', '명장의', '신령한'];
export const STAT_TEXT = {
  damageBonus: v => `공격 +${v}`, hp: v => `생명 +${v}`, speedPct: v => `이동 +${v}%`, runCrit: v => `치명타 +${v}%`, runRoomHeal: v => `방 회복 +${v}`,
  damageReduction: v => `받는 피해 −${v}%`, runBolt: v => `벤 좀비 엽전 +${v}`, runRoomShield: v => `방마다 보호막 ${v}`, runRerolls: v => `카드 다시 뽑기 +${v}`, runReach: v => `엽전 자석 +${v}%`,
};
export const KINDS = {
  sword: [null, { name: '장궁', mark: '장', add: { runCrit: [2, 3, 5, 7, 10] } }, { name: '단궁', mark: '단', add: { damageBonus: [1, 1, 2, 3, 5], speedPct: [1, 1, 2, 3, 4] } }],
  hat: [null, { name: '전립', mark: '전', add: { damageReduction: [2, 3, 5, 7, 10] } }, { name: '삿갓', mark: '삿', add: { runBolt: [1, 1, 2, 2, 3] } }],
  vest: [null, { name: '두정갑', mark: '두', add: { hp: [4, 8, 13, 20, 28], damageReduction: [1, 2, 3, 4, 6] } }, { name: '철릭', mark: '철', add: { runRoomShield: [5, 8, 12, 18, 26] } }],
  norigae: [null, { name: '복주머니', mark: '복', add: { runReach: [20, 30, 45, 60, 80] } }, { name: '향낭', mark: '향', add: { runRerolls: [1, 1, 2, 2, 3] } }],
  shoes: [null, { name: '미투리', mark: '미', add: { speedPct: [1, 1, 2, 2, 3], runRoomHeal: [1, 1, 2, 3, 4] } }, { name: '가죽신', mark: '가', add: { hp: [5, 10, 16, 24, 35] } }],
  charm: [null, { name: '주사 부적', mark: '주', add: { damageBonus: [1, 2, 3, 5, 7] } }, { name: '수호 부적', mark: '수', add: { runRoomShield: [4, 7, 10, 15, 22] } }],
};
export const KIND_N = 3;
const kindOf = it => (it.k | 0) > 0 ? KINDS[it.s]?.[it.k] : null;
// 장비 한 개의 능력치 {능력치: 값}
export function itemStats(it) { const K = kindOf(it); if (K) return Object.fromEntries(Object.entries(K.add).map(([k, v]) => [k, v[it.g]])); const s = slotOf(it.s); return { [s.stat]: s.vals[it.g] }; }
export const kindName = (slot, k) => (k | 0) > 0 ? KINDS[slot][k].name : slotOf(slot).name;
const sameKind = (a, b) => a.s === b.s && (a.k | 0) === (b.k | 0);
export const BAG_MAX = 60;
// 2026-12-24: 보따리가 가득 차도 영웅·전설은 버리지 않고 넘겨서 보관 (예전엔 전설도 15닢에 사라졌음)
export const KEEP_G = 3, BAG_HARD = 400;
const bagTakes = (G, it) => G.bag.length < BAG_MAX || (it.g >= KEEP_G && G.bag.length < BAG_HARD);
export const MERGE_N = 3;
const MAX_G = GRADES.length - 1;

const okItem = it => it && slotOf(it.s) && Number.isInteger(it.g) && it.g >= 0 && it.g <= MAX_G && ((it.k | 0) === 0 || !!KINDS[it.s]?.[it.k]);
const pack = it => (it.k | 0) > 0 ? { s: it.s, g: it.g, k: it.k | 0 } : { s: it.s, g: it.g };
// 저장값 정리. 장비 칸이 처음 생긴 저장(gear 없음)은 일반 장비 6개를 끼워 줌
export function cleanGear(g) {
  if (!g || typeof g !== 'object') return { eq: Object.fromEntries(SLOTS.map(s => [s.id, { s: s.id, g: 0 }])), bag: [], fresh: true };
  const eq = {};
  for (const s of SLOTS) { const it = g.eq?.[s.id]; eq[s.id] = okItem(it) && it.s === s.id ? pack(it) : null; }
  const bag = (Array.isArray(g.bag) ? g.bag : []).filter(okItem).map(pack).slice(0, BAG_HARD);
  return { eq, bag };
}
export const itemName = it => { const K = kindOf(it); return K ? `${GRADE_WORD[it.g]} ${K.name}` : slotOf(it.s).names[it.g]; };
export const itemStat = it => Object.entries(itemStats(it)).map(([k, v]) => STAT_TEXT[k](v)).join(' · ');

// 끼운 장비 능력치 합 → run-meta / battleOptions 숫자
export function gearTotals(p) {
  const t = { damageBonus: 0, hp: 0, speedPct: 0, runCrit: 0, runRoomHeal: 0, damageReduction: 0, runBolt: 0, runRoomShield: 0, runRerolls: 0, runReach: 0 };
  for (const s of SLOTS) { const it = p.gear?.eq?.[s.id]; if (it) for (const [k, v] of Object.entries(itemStats(it))) t[k] += v; }
  return { damage: t.damageBonus, hp: t.hp, speed: t.speedPct / 100 * 5.1, crit: t.runCrit / 100, roomHeal: t.runRoomHeal, reduce: t.damageReduction / 100, bolt: t.runBolt, roomShield: t.runRoomShield, rerolls: t.runRerolls, reach: t.runReach / 100 };
}

// 보따리 i번을 끼움 (원래 끼던 건 보따리로)
export function equipGear(p, i) {
  const G = p.gear, it = G.bag[i]; if (!it) return false;
  G.bag.splice(i, 1);
  const old = G.eq[it.s]; if (old) G.bag.push(old);
  G.eq[it.s] = it; sortBag(G); return true;
}
export function unequipGear(p, slot) {
  const G = p.gear, it = G.eq[slot]; if (!it || G.bag.length >= BAG_MAX) return false;
  G.eq[slot] = null; G.bag.push(it); sortBag(G); return true;
}
export function sortBag(G) { G.bag.sort((a, b) => b.g - a.g || SLOTS.findIndex(s => s.id === a.s) - SLOTS.findIndex(s => s.id === b.s) || (a.k | 0) - (b.k | 0)); }

// 합칠 수 있는 묶음 수
export function mergeable(p) {
  let n = 0; const c = {};
  for (const it of p.gear.bag) if (it.g < MAX_G) { const key = it.s + (it.k | 0) + it.g; c[key] = (c[key] || 0) + 1; }   // 같은 칸·같은 종류·같은 등급
  for (const v of Object.values(c)) n += Math.floor(v / MERGE_N);
  return n;
}
// 합치기 엽전 (2026-11-29 사용자: 엽전 쓸 곳이 많아야 함 → 합칠 때도 엽전). MERGE_COST[g] = g 등급 1개를 만드는 값
export const MERGE_COST = [0, 40, 150, 500, 1500];
// 모두 합치기: 낮은 등급부터 3개씩 → 한 등급 위. 엽전이 모자라면 거기서 멈춤 (pay=false: 엽전 안 씀·셈만)
// 돌려줌: 만든 것 목록 (made.cost = 쓴 엽전, made.short = 엽전이 모자라 못 만든 다음 1개 값)
export function mergeAll(p, pay = true) {
  const G = p.gear, made = []; made.cost = 0; made.short = 0;
  for (let g = 0; g < MAX_G; g++) for (const s of SLOTS) for (let kd = 0; kd < KIND_N; kd++) {
    const same = it => it.s === s.id && (it.k | 0) === kd && it.g === g;
    let have = G.bag.filter(same).length;
    while (have >= MERGE_N) {
      const c = MERGE_COST[g + 1] || 0;
      if (pay && (p.coins || 0) < c) { made.short = made.short || c; break; }
      if (pay) p.coins -= c; made.cost += c;
      for (let k = 0; k < MERGE_N; k++) G.bag.splice(G.bag.findIndex(same), 1);
      const up = pack({ s: s.id, g: g + 1, k: kd }); G.bag.push(up); made.push({ ...up }); have -= MERGE_N;
    }
  }
  sortBag(G); return made;
}
// 지금 보따리를 다 합치면 드는 엽전 (보따리는 그대로)
export function mergeCostAll(p) { const copy = { gear: { bag: p.gear.bag.map(it => ({ ...it })) }, coins: 1e12 }; return mergeAll(copy, false).cost; }

// 첫 토벌 선물 (2026-12-05 사용자 「의복을 입을 수 있게」): 지금 입은 무명 전복(일반)보다 한 등급 좋은 고급 전복(두석 전복) → 보따리에. 대장간 안내(hub-guide.js 「장비 끼기」)가 이걸로 시작됨
export const FIRST_GIFT = { s: 'vest', g: 1, k: 0 };
export function firstGearGift(p) {
  const G = p.gear; if (!G || G.bag.length >= BAG_MAX) return null;
  const it = pack(FIRST_GIFT); G.bag.push(it); sortBag(G); return { ...it };
}
// 도전이 끝날 때 장비 떨구기. 챕터가 높을수록 좋은 등급이 잘 나옴. 보따리가 차면 엽전 15로 바꿈
export function dropGear(p, cleared, won, chapter = 0, rnd = Math.random) {
  const n = Math.floor(cleared / 3) + (won ? 2 : 0), got = [];
  for (let i = 0; i < n; i++) {
    const r = rnd(), up = chapter * .03;
    const g = r < .01 + up / 3 ? 3 : r < .06 + up ? 2 : r < .3 + up * 2 ? 1 : 0;
    const it = pack({ s: SLOTS[Math.floor(rnd() * SLOTS.length)].id, g, k: Math.floor(rnd() * KIND_N) });
    if (bagTakes(p.gear, it)) p.gear.bag.push(it); else { p.coins += 15; it.sold = true; }
    got.push(it);
  }
  sortBag(p.gear); return got;
}

// ── 임시 아이콘 (납작·단색·외곽선). 등급 색 바탕 원 위에 물건 모양
const INK = '#12152A';
const SHAPE = {
  sword: `<path d="M22 8 Q50 32 22 56" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M22 8 Q50 32 22 56" fill="none" stroke="#b5773a" stroke-width="5" stroke-linecap="round"/><path d="M22 8 L22 56" stroke="#f4ead2" stroke-width="2"/><path d="M14 32 L54 32" stroke="${INK}" stroke-width="3"/><path d="M54 32 L46 27 L46 37 Z" fill="#e8eef2"/><path d="M14 32 L9 27 M14 32 L9 37" stroke="#c0302a" stroke-width="3"/>`,   // 활 (2026-12-05: 칼 → 활)
  vest: `<path d="M22 14 L28 14 L32 22 L36 14 L42 14 L48 22 L46 50 L18 50 L16 22 Z" fill="#3a5a8a"/><path d="M32 22 L32 50" stroke="${INK}" stroke-width="3"/>`,
  shoes: `<path d="M12 40 Q14 30 26 32 L34 34 Q50 34 52 44 L52 48 L12 48 Z" fill="#8a5a3a"/><path d="M12 44 L52 44" stroke="${INK}" stroke-width="3"/>`,
  hat: `<ellipse cx="32" cy="40" rx="24" ry="7" fill="#2a2e40"/><path d="M22 40 L24 20 Q32 14 40 20 L42 40 Z" fill="#2a2e40"/><path d="M24 34 L40 34" stroke="#c94a3a" stroke-width="3"/>`,
  norigae: `<circle cx="32" cy="18" r="7" fill="#e05a7a"/><path d="M32 25 L32 32" stroke="${INK}" stroke-width="3"/><path d="M24 32 L40 32 L36 52 L28 52 Z" fill="#e05a7a"/><path d="M28 38 L36 38 M28 44 L36 44" stroke="${INK}" stroke-width="2"/>`,
  charm: `<rect x="20" y="10" width="24" height="44" rx="2" fill="#f4dc7a"/><path d="M26 18 L38 18 M32 18 L32 46 M26 30 Q32 24 38 30 M26 40 L38 40" stroke="#c0302a" stroke-width="3" fill="none"/>`,
};
import { GEAR_ART } from './gear-art.js';
import { GEAR_ART_KINDS } from './gear-art-kinds.js';   // 새 종류 아이콘 (tools/import_gear_kinds.py · 30번 요청)
// <BOW_ART> tools/import_gear_bow.py 가 채움 — 손으로 고치지 않기
export const BOW_ART = {"sword-0": "./assets/x/3db2ca1ec1f0.webp", "sword-1": "./assets/x/5b0fbc9c35db.webp", "sword-2": "./assets/x/75583e498ab2.webp", "sword-3": "./assets/x/e4d7f9bc3445.webp", "sword-4": "./assets/x/f26ccc51b06c.webp", "sword1-0": "./assets/x/3d9bb82677be.webp", "sword1-1": "./assets/x/65601b78972b.webp", "sword1-2": "./assets/x/7238fff08442.webp", "sword1-3": "./assets/x/a73bcc1c21ae.webp", "sword1-4": "./assets/x/702654f86c67.webp", "sword2-0": "./assets/x/f6be46be4ddf.webp", "sword2-1": "./assets/x/36884fe0a55b.webp", "sword2-2": "./assets/x/e7045054b819.webp", "sword2-3": "./assets/x/9a0da317197e.webp", "sword2-4": "./assets/x/6bdde872501d.webp"};
// </BOW_ART>
const iconCache = {};
export function gearIcon(slot, g, kind = 0) {
  kind = kind | 0; const art = (kind ? slot + kind : slot) + '-' + g;
  if (slot === 'sword') { if (g >= 0 && BOW_ART[art]) return BOW_ART[art]; }   // 활 칸: 옛 칼 그림은 안 씀 → GPT 48 활 그림(BOW_ART) 또는 아래 코드 아이콘
  else {
  if (g >= 0 && GEAR_ART_KINDS[art]) return GEAR_ART_KINDS[art];
  if (g >= 0 && GEAR_ART.includes(art)) return `assets/gear/${art}.webp`;
  }   // GPT 그림 (tools/import_gear_icons.py · 새 종류는 30번 요청)
  const k = slot + kind + g; if (iconCache[k]) return iconCache[k];
  const mark = kind ? `<circle cx="49" cy="49" r="12" fill="#fff7e0" stroke="${INK}" stroke-width="3"/><text x="49" y="54" font-size="14" font-weight="900" text-anchor="middle" fill="${INK}" font-family="sans-serif">${KINDS[slot][kind].mark}</text>` : '';   // 그림 오기 전: 종류 글자 배지
  const c = g < 0 ? '#2a3442' : GRADES[g].color;
  // 외곽선이 따로 없는 모양에만 검은 외곽선을 붙임 (같은 속성이 두 번이면 그림이 깨짐)
  const shape = SHAPE[slot].replace(/<(path|ellipse|circle|rect)([^>]*)\/>/g, (m, tag, attrs) => attrs.includes('stroke=') ? m : `<${tag}${attrs} stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="12" fill="${c}" stroke="${INK}" stroke-width="4"/>${g < 0 ? `<g opacity=".35">${shape}</g>` : shape}${mark}</svg>`;
  return iconCache[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// 주운 보물 상자 열기 (chests.js 등급: 0 나무·1 청동·2 황금). 상자마다 [{tier, items:[...]}]. 보따리가 차면 엽전 15로
import { CHESTS } from './chests.js';
export function openChests(p, tiers, chapter = 0, rnd = Math.random) {
  const out = [];
  for (const tier of [...tiers].sort((a, b) => a - b)) {
    const C = CHESTS[tier], items = [];
    for (let i = 0; i < C.items; i++) {
      let r = rnd() * (1 - Math.min(.3, chapter * .04)), g = C.odds[0][0];   // 챕터가 높을수록 위 등급 쪽으로
      for (const [gg, w] of [...C.odds].reverse()) { if (r < w) { g = gg; break; } r -= w; }
      const it = pack({ s: SLOTS[Math.floor(rnd() * SLOTS.length)].id, g, k: Math.floor(rnd() * KIND_N) });   // 종류도 무작위
      if (bagTakes(p.gear, it)) p.gear.bag.push(it); else { p.coins += 15; it.sold = true; }
      items.push(it);
    }
    out.push({ tier, items });
  }
  sortBag(p.gear); return out;
}

// ── 팔기 (2026-11-28 사용자 요청): 안 쓰는 장비를 엽전으로. 한 등급 위 = 3개 합친 것이라 값도 약 3배
export const SELL_PRICE = [4, 12, 36, 100, 300];
export const sellPrice = it => SELL_PRICE[it.g] || 0;
export function sellGear(p, i) {
  const it = p.gear.bag[i]; if (!it) return 0;
  p.gear.bag.splice(i, 1); const c = sellPrice(it); p.coins = (p.coins || 0) + c; return c;
}
// '남는 장비': 끼운 것보다 낮은 등급이면서 3개가 안 돼서 합칠 수도 없는 것 (합치기 재료는 남겨 둠)
export function spareGear(p) {
  const G = p.gear, out = [], c = {};
  for (const it of G.bag) { const k = it.s + (it.k | 0) + it.g; (c[k] || (c[k] = [])).push(it); }
  for (const list of Object.values(c)) {
    const it = list[0], eq = G.eq[it.s];
    if (!eq || !sameKind(it, eq) || it.g >= eq.g) continue;   // 다른 종류는 '남는 장비'로 안 셈 (바꿔 낄 수도 있으니)
    out.push(...list.slice(0, list.length % MERGE_N));
  }
  return out;
}
// 희귀 이하 모두 팔기: 끼운 것보다 등급이 높은 장비는 남겨 둠
export function lowGear(p) { const G = p.gear; return G.bag.filter(it => it.g < KEEP_G && G.eq[it.s] && it.g <= G.eq[it.s].g); }
export function sellLow(p) {
  const list = lowGear(p), c = list.reduce((t, it) => t + sellPrice(it), 0), gone = new Set(list);
  p.gear.bag = p.gear.bag.filter(it => !gone.has(it)); p.coins = (p.coins || 0) + c; return { n: list.length, coins: c };
}
export function sellSpare(p) {
  const list = spareGear(p); let c = 0;
  for (const it of list) { const i = p.gear.bag.indexOf(it); if (i >= 0) { p.gear.bag.splice(i, 1); c += sellPrice(it); } }
  p.coins = (p.coins || 0) + c; return { n: list.length, coins: c };
}
