// 길 위 사건 (2026-12-03 사용자 요청, 킹덤 러시식 — 길이 장식이 아니라 놀거리)
// 돌파길(road.js)에서 구간마다 사건 1~2개를 길 위에 놓음
//   cage(나무 우리): 닿으면 부서지고 마을 사람 구출 → 아낙: 주먹밥(체력) · 꼬마: 엽전 꾸러미 · 포졸: 계속 데리고 다니며 같이 싸움 (체력이 다하면 쓰러짐, 오른쪽에 체력 표시)
//   hay(짚단): 닿거나 베면 불이 붙고 fuse초 뒤 펑! 둘레 좀비를 태움 (좀비를 끌어들여 터뜨리는 재미)
//   cart(짐수레): 닿기만 하면(2026-12-05, 예전엔 대시) 위로 굴러가며 길 위 좀비를 쓸어버리고 부서짐
//   well(우물): 곁에 잠깐 서 있으면 체력이 차오름 (한 번 쓰면 마름)
// 그림: GPT 36번(마을사람판·길소품판)이 오면 assets/stage/road-events.webp 로 바꿈. 오기 전엔 아래 코드로 그린 임시 그림
import { SPRITES, defineSprite } from './sprites.js';
// <REV36> tools/import_art_35_37.py 가 채움 — 손으로 고치지 않기
export const REV36 = {"cage": "./assets/x/290b9225bd43.webp", "cage-broken": "./assets/x/093c2aac0c0e.webp", "hay": "./assets/x/5fc11ee82d9c.webp", "hay-on": "./assets/x/8d70b31bfc76.webp", "scorch": "./assets/x/32b8536a468e.webp", "cart": "./assets/x/f11c5f3442c7.webp", "cart-bits": "./assets/x/ed78cb87e646.webp", "well": "./assets/x/78b79d9de3df.webp", "well-dry": "./assets/x/3cc1ab51ce7e.webp", "rice": "./assets/x/8e31bc17e4b8.webp", "coins": "./assets/x/0d26247f2fd6.webp", "help": "./assets/x/9794114afaac.webp", "mom": "./assets/x/29383e63f190.webp", "mom-happy": "./assets/x/8c76e8fe473f.webp", "kid": "./assets/x/f873704489ca.webp", "kid-happy": "./assets/x/e8eb018baf79.webp", "guard": "./assets/x/2d2fcc7a7978.webp", "guard-happy": "./assets/x/3a092ac1a107.webp"};
// </REV36>
// <ALLY38> tools/import_art_38.py 가 채움 — 손으로 고치지 않기
export const ALLY38 = {"healer": "./assets/x/0ab9e3033c43.webp", "healer-fight": "./assets/x/7ce2777af910.webp", "face-healer": "./assets/x/f46c16ca542e.webp", "hunter": "./assets/x/7853b927c547.webp", "hunter-fight": "./assets/x/d31856c1e6c1.webp", "face-hunter": "./assets/x/654c574aa208.webp", "officer": "./assets/x/ef54cbd34018.webp", "officer-fight": "./assets/x/687a18adefc1.webp", "face-officer": "./assets/x/6fb1883aae7e.webp", "shaman": "./assets/x/33a88be9644a.webp", "shaman-fight": "./assets/x/4bc123fea622.webp", "face-shaman": "./assets/x/0560c51a25d8.webp", "monk": "./assets/x/0e37d93de91e.webp", "monk-fight": "./assets/x/79a043a9f840.webp", "face-monk": "./assets/x/d7c3578863a7.webp"};
// </ALLY38>
import { hurtGrunt, loot } from './horde.js';
import { spawnShot, targets, hit } from './shots.js';   // 2026-12-04 사용자 「포졸이 보스 대장을 못 때림」: 동료는 좀비뿐 아니라 정예·보스(targets)도 노림
import { ROAD, isRoad } from './road.js';
import { RIGS } from './rigs.js';
import { drawAllyBar } from './hp-bars.js';

export const REV = {
  on: true,
  perRoom: [1, 2],            // 구간마다 몇 개 (첫 구간은 앞 숫자, 그 뒤는 뒤 숫자)
  kinds: { cage: 3, hay: 3, cart: 2, well: 1.2 },   // 나오는 비율
  touch: 1.25,                // 닿았다고 보는 거리
  hay: { fuse: 2, r: 4.3, dmg: 60, knock: 11 },   // 2026-12-04 불 범위 3.3 → 4.3 (사용자 요청: 조금 더 넓게)
  cart: { speed: 13, life: 3, hitR: 1.5, dmg: 55, knock: 13, ram: 1.9 },
  well: { time: 1.1, heal: .4, r: 1.6 },
  rice: { heal: 35 },
  kid: { bolts: 16 },
  guardRooms: [0, 1, 2, 3],   // 2026-12-04 사용자 「초반에 구역마다 포졸 구출 하나씩」(전 0,2,4,6) · 최대 4명은 그대로: 이 방(0부터)마다 포졸 우리 하나씩. 다른 방 우리엔 포졸 안 나옴
  guard: { max: 4, speed: 5.5, reach: 1.5, every: .65, dmg: 20, bite: 9, biteR: 1.05, biteEvery: 1, healRoom: .25 },   // 포졸: 구출하면 계속 따라다님(최대 max명). 좀비에게 물리면 hp가 줄고 0이면 쓰러짐. 새 구간마다 healRoom 만큼 회복
  art: true,                  // GPT 36번 그림 (road-events.js REV36). false 면 임시 캔버스 그림
};

const INK = '#12152A';
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
const line = (g, w = 7) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); };
const fillLine = (g, c, w) => { g.fillStyle = c; g.fill(); line(g, w); };
const ell = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); };
const rect = (g, x, y, w, h) => { g.beginPath(); g.rect(x, y, w, h); };

// ── 임시 그림 (납작·단색·굵은 외곽선)
const TEMP = {
  cage: broken => canvas(256, 256, g => {
    rect(g, 30, 200, 196, 30); fillLine(g, '#7a5232');
    if (!broken) { rect(g, 30, 40, 196, 22); fillLine(g, '#7a5232'); }
    for (let i = 0; i < 6; i++) { const x = 34 + i * 36; if (broken && i % 2) { g.save(); g.translate(x + 9, 200); g.rotate(i < 3 ? -.9 : .9); rect(g, -9, -70, 18, 70); fillLine(g, '#8d6440'); g.restore(); continue; } rect(g, x, broken ? 140 : 40, 18, broken ? 62 : 162); fillLine(g, '#8d6440'); }
  }),
  hay: on => canvas(256, 256, g => {
    ell(g, 128, 170, 100, 70); fillLine(g, '#e3b84a');
    for (const y of [150, 190]) { g.beginPath(); g.moveTo(40, y); g.quadraticCurveTo(128, y + 22, 216, y); line(g, 6); }
    if (on) for (const [x, s] of [[90, 1], [140, 1.3], [180, .9]]) { g.beginPath(); g.moveTo(x - 30 * s, 140); g.quadraticCurveTo(x - 20 * s, 60, x, 20 + 30 / s); g.quadraticCurveTo(x + 20 * s, 60, x + 30 * s, 140); g.closePath(); fillLine(g, '#ff8a2a', 5); g.beginPath(); g.moveTo(x - 14 * s, 140); g.quadraticCurveTo(x, 90, x + 14 * s, 140); g.closePath(); g.fillStyle = '#ffe15a'; g.fill(); }
  }),
  scorch: () => canvas(256, 256, g => { ell(g, 128, 128, 110, 90); g.fillStyle = 'rgba(30,20,20,.75)'; g.fill(); for (const [x, y] of [[90, 100], [160, 150], [130, 80]]) { ell(g, x, y, 8, 8); g.fillStyle = '#ff9a3a'; g.fill(); } }),
  cart: () => canvas(256, 256, g => {
    rect(g, 40, 90, 176, 90); fillLine(g, '#9a6a3e');
    ell(g, 70, 190, 34, 34); fillLine(g, '#5a3a22'); ell(g, 186, 190, 34, 34); fillLine(g, '#5a3a22');
    ell(g, 100, 80, 36, 28); fillLine(g, '#e3b84a'); ell(g, 160, 70, 26, 30); fillLine(g, '#7b5a8a');
  }),
  cartBits: () => canvas(256, 256, g => { ell(g, 80, 180, 30, 30); fillLine(g, '#5a3a22'); g.save(); g.translate(160, 170); g.rotate(.5); rect(g, -50, -12, 100, 24); fillLine(g, '#9a6a3e'); g.restore(); }),
  well: dry => canvas(256, 256, g => {
    rect(g, 50, 30, 14, 130); fillLine(g, '#7a5232'); rect(g, 192, 30, 14, 130); fillLine(g, '#7a5232'); rect(g, 40, 22, 176, 18); fillLine(g, '#5b5f6e');
    ell(g, 128, 175, 96, 56); fillLine(g, '#9aa0ad'); ell(g, 128, 165, 70, 34); fillLine(g, dry ? '#2a2a33' : '#6fd0ff');
  }),
  rice: () => canvas(128, 128, g => { ell(g, 64, 96, 54, 18); fillLine(g, '#8d6440', 5); for (const [x, y] of [[44, 70], [84, 70], [64, 50]]) { g.beginPath(); g.moveTo(x - 20, y + 16); g.lineTo(x, y - 18); g.lineTo(x + 20, y + 16); g.closePath(); fillLine(g, '#fbfbf2', 5); rect(g, x - 9, y + 2, 18, 14); g.fillStyle = '#26332a'; g.fill(); } }),
  help: () => canvas(128, 128, g => { ell(g, 64, 56, 50, 44); fillLine(g, '#ffffff', 6); g.beginPath(); g.moveTo(50, 92); g.lineTo(44, 120); g.lineTo(72, 96); g.closePath(); g.fillStyle = '#fff'; g.fill(); rect(g, 56, 22, 16, 44); g.fillStyle = '#e0312a'; g.fill(); ell(g, 64, 80, 9, 9); g.fill(); }),
  // 마을 사람: 머리 + 몸 (아낙 흰 저고리 · 꼬마 연두 · 포졸 남색에 검은 벙거지)
  person: (who, happy) => canvas(256, 256, g => {
    const body = who === 'mom' ? '#f4efe2' : who === 'kid' ? '#9be07a' : '#2e3f7a', skirt = who === 'mom' ? '#c0392b' : who === 'kid' ? '#6a8a4a' : '#20294f';
    const s = who === 'kid' ? .8 : 1, cx = 128, foot = 240;
    rect(g, cx - 40 * s, foot - 90 * s, 80 * s, 90 * s); fillLine(g, skirt);
    rect(g, cx - 44 * s, foot - 150 * s, 88 * s, 64 * s); fillLine(g, body);
    ell(g, cx, foot - 185 * s, 42 * s, 42 * s); fillLine(g, '#ffd9b0');
    if (who === 'guard') { ell(g, cx, foot - 222 * s, 56 * s, 14 * s); fillLine(g, '#1a1a22'); rect(g, cx + 46, foot - 170, 14, 90); fillLine(g, '#8d6440'); }
    else { ell(g, cx, foot - 215 * s, 40 * s, 20 * s); fillLine(g, '#2a1e18'); }
    g.fillStyle = INK; for (const d of [-14, 14]) { if (happy) { g.beginPath(); g.arc(cx + d * s, foot - 188 * s, 7 * s, Math.PI, 0); line(g, 5); } else { ell(g, cx + d * s, foot - 188 * s, 5 * s, 6 * s); g.fill(); } }
    g.beginPath(); if (happy) g.arc(cx, foot - 172 * s, 12 * s, 0, Math.PI); else g.arc(cx, foot - 164 * s, 9 * s, Math.PI, 0); line(g, 5);
  }),
};
for (const [id, make, footY] of [
  ['rev-cage', () => TEMP.cage(false), .9], ['rev-cage-broken', () => TEMP.cage(true), .9], ['rev-hay', () => TEMP.hay(false), .93], ['rev-hay-on', () => TEMP.hay(true), .93],
  ['rev-scorch', TEMP.scorch, .5], ['rev-cart', TEMP.cart, .88], ['rev-cart-bits', TEMP.cartBits, .85], ['rev-well', () => TEMP.well(false), .9], ['rev-well-dry', () => TEMP.well(true), .9],
  ['rev-rice', TEMP.rice, .85], ['rev-help', TEMP.help, .95],
  ['rev-mom', () => TEMP.person('mom', false), .94], ['rev-mom-happy', () => TEMP.person('mom', true), .94], ['rev-kid', () => TEMP.person('kid', false), .94], ['rev-kid-happy', () => TEMP.person('kid', true), .94],
  ['rev-guard', () => TEMP.person('guard', false), .94], ['rev-guard-happy', () => TEMP.person('guard', true), .94],
]) { defineSprite(id, make); SPRITES[id].footY = footY; }
// GPT 36번 그림이 있으면 임시 그림 대신 (그림은 정사각 256, 바닥에 붙인 것은 발 위치 .97 · 가운데 것은 .5)
if (REV.art) for (const [k, f] of Object.entries(REV36)) SPRITES['rev-' + k] = { file: f, footY: ['scorch', 'help', 'rice', 'coins'].includes(k) ? .5 : .97, faces: -1 };

// 우리 안에 갇힌 사람 (비율). mom·kid 는 구해 주면 선물, 나머지는 동료(ALLY)가 되어 계속 따라다님
export const WHO = { mom: 3, kid: 3, guard: 3, healer: 1.6, hunter: 1.6, officer: 1.4, shaman: 1.4, monk: 1.2 };   // 이름 있는 동료(companions.js)는 합류한 뒤에만 (options.allies)
// 동료 (2026-12-03 사용자 요청 "데리고 다니며 플레이가 재밌게"): role fight=좀비를 쫓아가 침 · heal=곁에서 주인공 체력 채움 · ward=곁에서 부적 고리로 좀비를 밀어냄
//   그림: GPT 38번(동료판)이 오기 전엔 sprite(지금 그림) + tint(색)으로 임시
export const ALLY = {
  // 포졸: 2026-12-03 사용자 「처음부터 너무 강함」 → 처음엔 약하게(좀비 1마리에 3~4대), 동료 카드·인연으로 키움
  guard: { name: '포졸', role: 'fight', hp: 100, dmg: 7, every: 1.1, reach: 1.4, speed: 5, h: 1.8, sprite: 'guard', join: '포졸 아저씨가 같이 다녀요!' },
  officer: { name: '강철', role: 'fight', hp: 320, dmg: 48, every: .8, reach: 2, speed: 6.2, h: 2.05, sprite: 'guard', tint: [1.25, .85, .6], knock: 9, join: '무관 강철이 앞장서요!' },
  healer: { name: '연화', role: 'heal', hp: 120, speed: 6, h: 1.65, sprite: 'mom', tint: [1.15, .95, 1.15], every: 6, heal: .1, join: '의녀 연화가 상처를 돌봐 줘요!' },
  shaman: { name: '달래', role: 'ward', hp: 130, speed: 6, h: 1.7, sprite: 'mom', tint: [.95, .85, 1.3], every: 5, r: 3.4, dmg: 26, knock: 10, join: '무녀 달래가 방울로 지켜 줘요!' },
  hunter: { name: '범이', role: 'shoot', hp: 140, speed: 6, h: 1.75, sprite: 'kid', tint: [.9, 1.15, .85], every: 1.1, range: 9, dmg: 30, join: '사냥꾼 범이가 뒤를 맡아요!' },
  monk: { name: '무진', role: 'tank', hp: 460, speed: 5.5, h: 2.05, sprite: 'guard', tint: [.85, .8, .7], every: 1.6, r: 2.3, dmg: 24, knock: 9, block: 1.5, join: '승병 무진이 앞을 막아요!' },
};
const NAMED = ['healer', 'hunter', 'officer', 'shaman', 'monk'];
const canMeet = (a, k) => !NAMED.includes(k) || !Array.isArray(a.options?.allies) || a.options.allies.includes(k);
const pickWho = a => { const pool = Object.entries(WHO).filter(([k]) => canMeet(a, k)); let tot = 0; for (const [, w] of pool) tot += w; let r = a.random() * tot; for (const [k, w] of pool) { r -= w; if (r <= 0) return k; } return 'mom'; };
const spr = who => ALLY[who]?.sprite || who;
// GPT 38번 동료판이 있으면: 색 바꾼 임시 그림 대신 제 그림 (우리 안 = 겁먹은 모습, 구한 뒤·따라다닐 때 = 싸우는 모습)
for (const who of NAMED) if (ALLY38[who]) { SPRITES['rev-' + who] = { file: ALLY38[who], footY: .97, faces: -1 }; SPRITES['rev-' + who + '-happy'] = { file: ALLY38[who + '-fight'], footY: .97, faces: -1 }; Object.assign(ALLY[who], { sprite: who, tint: null, art: true }); }
export const allyFace = who => ALLY38['face-' + who] || REV36[spr(who)] || null;   // 얼굴 동그라미 (오른쪽 창·공적 탭·동료 카드)
export const allyHue = who => ALLY[who]?.art ? 'none' : ({ officer: 'hue-rotate(-25deg) saturate(1.4)', healer: 'hue-rotate(290deg)', shaman: 'hue-rotate(230deg)', hunter: 'hue-rotate(70deg)', monk: 'grayscale(.6) sepia(.5)' }[who] || 'none');

// ── 동료 깊이 (2026-12-03 사용자 「동료를 키우는 재미 · 유저가 한눈에 알아보게」): 신뢰 단계 · 동료 카드 · 인연
//   신뢰: 같이 싸운 판(profile.story.bond) 3·10·25 → 1·2·3단계. 1=체력·힘 +20% · 2=고유 기술 · 3=처음부터 동행(공적 탭에서 1명)
//   동료 카드: 그 동료를 데리고 있을 때만 강화 카드에 나옴 (rarity 'ally', ★2)
//   인연: 두 동료를 같이 데리고 있으면 켜짐. 처음 켜질 때 「인연 발견!」 띠 + 공적 탭에 기록 (profile.story.links)
export const TRUST = { steps: [3, 10, 25], up: .2 };
export const trustLv = n => TRUST.steps.filter(s => (n || 0) >= s).length;
export const ROLE_WORD = { fight: '공격', heal: '치료', ward: '보호', shoot: '활', tank: '방패' };
export const TRUST_TEXT = ['', '체력·힘 +20%', '고유 기술', '처음부터 동행'];
export const TRUST_SKILL = {
  healer: '내 체력이 30% 밑이면 기다리지 않고 바로 치료 (방마다 한 번)', hunter: '화살을 두 발씩 부채꼴로 쏴요',
  officer: '세 번째 칼질마다 한 바퀴 휘둘러 둘레를 모두 베요', shaman: '방울 고리가 두 번 연달아 울려요', monk: '쓰러져도 한 번 다시 일어나요 (도전마다 한 번)' };
export const LINKS = [
  { id: 'wall', a: 'officer', b: 'monk', name: '철벽', desc: '강철·무진이 받는 피해 −40%' },
  { id: 'sanct', a: 'healer', b: 'shaman', name: '치유 결계', desc: '달래 방울이 울릴 때마다 내 체력 +4%' },
  { id: 'cover', a: 'hunter', b: 'officer', name: '엄호', desc: '범이 화살 피해 +25% · 강철이 더 빨리 베요' },
  { id: 'troop', a: 'guard', b: 'officer', name: '관군', desc: '포졸 공격 +25% · 체력 +20%' },
  { id: 'mercy', a: 'healer', b: 'monk', name: '자비', desc: '무진 체력 +30% · 연화가 무진을 두 배로 치료' },
  { id: 'hunt', a: 'hunter', b: 'shaman', name: '신궁', desc: '범이 화살이 좀비를 꿰뚫어요' },
];
export const ACARD = {
  guard: { id: 'allyGuard', name: '포졸의 방망이', desc: lv => `포졸 공격 +${lv * 25}% · 체력 +${lv * 20}%` },
  healer: { id: 'allyHealer', name: '연화의 약초 주머니', desc: lv => `연화 치료 +${lv * 15}% · 더 자주` },
  hunter: { id: 'allyHunter', name: '범이의 불화살', desc: lv => `범이 화살이 펑! (폭발 ${lv > 1 ? '크게' : '작게'})` },
  officer: { id: 'allyOfficer', name: '강철의 칼바람', desc: lv => `강철이 벨 때 칼바람 (피해 ${lv * 25}%)` },
  shaman: { id: 'allyShaman', name: '달래의 방울 결계', desc: lv => `방울 고리 넓이 +${lv * 12}% · 더 자주` },
  monk: { id: 'allyMonk', name: '무진의 금강', desc: lv => `무진 체력 +${lv * 25}% · 더 넓게 막음` },
};
export function allyCards() {
  const out = {};
  for (const [who, c] of Object.entries(ACARD)) out[c.id] = { ally: who, name: c.name, icon: 'heart', rarity: 'ally', max: 2, art: 'vamp', artUrl: allyFace(who), desc: c.desc, apply: () => {} };
  return out;
}
const cardLv = (a, who) => { const id = ACARD[who]?.id; return id ? (a.fighters?.[0]?.perks || []).filter(k => k === id).length : 0; };
export const allyTrust = (a, who) => NAMED.includes(who) ? trustLv(a.options?.bond?.[who]) : 0;
export const linkOn = (a, id) => (a.revLinkOn || []).includes(id);
const knot = a => (a.fighters?.[0]?.perks || []).includes('relicKnot');   // 유물 「동료의 매듭」 (run-cards.js RELICS)
const pow = (a, who) => 1 + TRUST.up * Math.min(1, allyTrust(a, who)) + (allyTrust(a, who) >= 3 ? .1 : 0) + (knot(a) ? .25 : 0) + (a.options?.allyPow || 0);
function allyMaxHp(a, who) {
  const A = ALLY[who] || ALLY.guard, c = cardLv(a, who); let m = pow(a, who) + (knot(a) ? .25 : 0) + (a.options?.allyHp || 0);
  if (who === 'monk') m += .25 * c + (linkOn(a, 'mercy') ? .3 : 0);
  if (who === 'guard') m += .2 * c + (linkOn(a, 'troop') ? .2 : 0);
  return Math.round(A.hp * m);
}
// 동료 잡담: 새 구간이 시작될 때 가끔 한마디 (같이 다니는 맛)
const BANTER = {
  guard: ['포졸: 저쪽이 수상하구먼!', '포졸: 나리, 조심하십쇼!'], healer: ['연화: 다치면 바로 말해요!', '연화: 약초 냄새… 이 길은 괜찮아요.'],
  hunter: ['범이: 형님, 앞에 떼가 보여유!', '범이: 화살 넉넉하니 걱정 마슈!'], officer: ['강철: 앞이 수상하오. 대열을 갖추시오.', '강철: 궁의 원수, 여기서 갚겠소.'],
  shaman: ['달래: 원한이 짙어요… 가까이 오세요.', '달래: 방울이 떨고 있어요.'], monk: ['무진: 앞은 소승이 막겠소.', '무진: 나무아미타불… 또 몰려오는구려.'],
};
function banter(a) { if (QUIET_BANTER) return; const list = (a.revAllies || []).filter(x => BANTER[x.who]); if (!list.length) return; const al = list[Math.floor(a.random() * list.length)], L = BANTER[al.who]; cue(a, al, L[Math.floor(a.random() * L.length)]); }
function addAlly(a, who, x, z) {
  const allies = a.revAllies || (a.revAllies = []), mx = allyMaxHp(a, who);
  allies.push({ who: ALLY[who] ? who : 'guard', x, z, hp: mx, maxHp: mx, cool: .4, angle: 0, swing: 0, id: (a.revAllyN = (a.revAllyN || 0) + 1) });
  a.event('allyJoin', '', { owner: 0, who });
}

const pickKind = a => { let tot = 0; for (const w of Object.values(REV.kinds)) tot += w; let r = a.random() * tot; for (const [k, w] of Object.entries(REV.kinds)) { r -= w; if (r <= 0) return k; } return 'hay'; };

// 구간이 시작될 때 사건을 놓음 (앞길: 출발 자리와 성문 사이)
function place(a) {
  const r = a.run, xs = a.layout?.xScale || 1, zs = a.layout?.zScale || 1, list = a.roadEvents = [];
  const n = REV.perRoom[r.room > 0 ? 1 : 0], lo = -ROAD.gate * xs + 4, hi = ROAD.start * xs - 5, used = new Set();
  for (let i = 0; i < n; i++) {
    let kind = r.room === 0 && i === 0 ? 'cage' : pickKind(a); if (used.has(kind) && kind !== 'hay') kind = 'hay'; used.add(kind);
    const x = lo + (hi - lo) * ((i + .3 + a.random() * .4) / n), side = a.random() < .5 ? -1 : 1, z = kind === 'cart' ? (a.random() - .5) * 2 * zs : side * (1.6 + a.random() * (ROAD.walk - 2.6)) * zs;
    list.push({ kind, x, z, state: 'idle', t: 0, who: pickWho(a), hitSet: null });
  }
  for (const o of list) if (o.kind === 'cage' && o.who === 'guard') o.who = 'mom';
  if (REV.guardRooms.includes(r.room)) { let c = list.find(o => o.kind === 'cage'); if (!c) { c = list.find(o => o.kind !== 'cart') || list[0]; if (c) { c.kind = 'cage'; c.z = (a.random() < .5 ? -1 : 1) * (1.6 + a.random() * (ROAD.walk - 2.6)) * zs; } } if (c) c.who = 'guard'; }
}

const near = (o, p, d) => Math.hypot(o.x - p.x, o.z - p.z) < d;
const grunts = a => (a.horde?.grunts || []).filter(g => !g.dead && g.landed);
const QUIET_BANTER = true;   // 2026-12-04 사용자 「화면 가리는 말풍선 다 빼줘」: 동료 잡담 끔
function cue(a, o, text) { a.event('fuseCue', text, { owner: 0, cue: 'name', x: o.x, y: 3, z: o.z }); }

export function roadEventsUpdate(a, dt) {
  const r = a.run, P = a.fighters?.[0];
  if (!REV.on || !r || !isRoad(a) || !P) return;
  if (!r.revKey) r.revKey = 1 + Math.floor(Math.random() * 1e9);   // 이어하기(match-recovery)로 다시 열어도 같은 도전이면 동료 그대로
  if (a.revKey !== r.revKey) { a.revKey = r.revKey; a.revAllies = []; a.revRoom = null; a.revLinkOn = []; a.revMonkUp = false; const e = a.options?.escort; a.revEscort = e && ALLY[e] && canMeet(a, e) && allyTrust(a, e) >= 3 ? e : null; a.revEscortGuard = (a.options?.saved || 0) >= 60; }   // 새 도전이면 동료도 새로
  if (r.phase === 'fight' && a.revRoom !== r.room) { a.revRoom = r.room; place(a); a.revItems = []; for (const al of a.revAllies || []) { al.hp = Math.min(al.maxHp, al.hp + al.maxHp * REV.guard.healRoom); al.emerg = false; }
    if (a.revEscort) { addAlly(a, a.revEscort, P.x + .9, P.z + 1); cue(a, P, `${ALLY[a.revEscort].name} 동행! 처음부터 함께해요`); a.revEscort = null; }
    if (a.revEscortGuard) { addAlly(a, 'guard', P.x + .9, P.z - 1); a.revEscortGuard = false; }   // 마을 사람 60명 보상
    else if ((a.revAllies || []).length && a.random() < .55) banter(a); }   // 포졸은 다음 구간에도 그대로 따라옴
  const list = a.roadEvents || [], items = a.revItems || (a.revItems = []), allies = a.revAllies || (a.revAllies = []);
  const alive = P.respawn <= 0;
  for (const o of list) {
    o.t += dt;
    if (o.kind === 'cage' && o.state === 'idle' && alive && (o.remote || near(o, P, REV.touch + .3))) { if (o.remote) cue(a, o, '수레가 우리를 부쉈다!');
      o.state = 'open'; o.t = 0; a.burst?.(o.x, o.z, 0x8d6440, 18); a.shake = Math.max(a.shake || 0, .15); a.event('cageBreak', '', { owner: 0, x: o.x, z: o.z });
      a.event('rescue', '', { owner: 0, x: o.x, z: o.z, who: o.who }); (r.revRescued || (r.revRescued = [])).push(o.who);
      if (o.who === 'mom') { items.push({ kind: 'rice', x: o.x + .9, z: o.z, t: 0 }); cue(a, o, '고마워요! 주먹밥 드세요'); }
      else if (o.who === 'kid') { loot(a, o.x, o.z, REV.kid.bolts); cue(a, o, `고마워요! 엽전 +${REV.kid.bolts}`); }
      else if (allies.length < REV.guard.max + (a.options?.allyMax || 0)) { addAlly(a, o.who, o.x, o.z); cue(a, o, (ALLY[o.who] || ALLY.guard).join); }
      else { loot(a, o.x, o.z, REV.kid.bolts); cue(a, o, `고맙소! 엽전 +${REV.kid.bolts}`); }
    }
    if (o.kind === 'hay') {
      if (o.state === 'idle' && alive && (near(o, P, REV.touch) || ((P.attack > 0 || P.lungeTimer > 0) && near(o, P, 2)))) { o.state = 'burn'; o.t = 0; a.event('hayIgnite', '', { owner: 0, x: o.x, z: o.z }); cue(a, o, '불붙었다! 좀비를 끌어들여요'); }
      if (o.state === 'burn' && o.t >= REV.hay.fuse) {
        o.state = 'scorch'; o.t = 0; const H = REV.hay;
        for (let i = 0; i < 3; i++) a.effects.push({ type: 'shockRing', x: o.x, z: o.z, y: .3 + i * .2, life: .4 + i * .15, max: .4 + i * .15, big: true });
        a.burst?.(o.x, o.z, 0xff8a2a, 34); a.burst?.(o.x, o.z, 0xffe15a, 16); a.shake = Math.max(a.shake || 0, .35);
        for (const g of grunts(a)) { const dx = g.x - o.x, dz = g.z - o.z; if (Math.hypot(dx, dz) < H.r) hurtGrunt(a, g, H.dmg, dx || .01, dz, H.knock, true); }
        a.event('hayBoom', '', { owner: 0, x: o.x, z: o.z });
        for (const h2 of list) if (h2 !== o && h2.kind === 'hay' && h2.state === 'idle' && near(o, h2, H.r + 1.5)) { h2.state = 'burn'; h2.t = Math.max(0, H.fuse - .35); cue(a, h2, '불이 옮겨붙었다!'); }
      }
    }
    if (o.kind === 'cart') {
      const C = REV.cart;
      if (o.state === 'idle' && alive) {
        /* 2026-12-05 사용자 「빈 수레는 근처에서 닿기만 해도 굴러가게」 (예전: 대시로 들이받아야 함) */
        if (near(o, P, Math.max(C.ram, REV.touch + .4)) || P.lungeTimer > 0 && near(o, P, C.ram)) { o.state = 'roll'; o.t = 0; o.hitSet = new Set(); a.shake = Math.max(a.shake || 0, .2); a.event('cartRoll', '', { owner: 0, x: o.x, z: o.z }); cue(a, o, '수레 돌진!'); }

      }
      if (o.state === 'roll') { if (!(o.hitSet instanceof Set)) o.hitSet = new Set();
        o.x -= C.speed * dt; o.wob = Math.sin(o.t * 30) * .08;
        for (const c2 of list) if (c2.kind === 'cage' && c2.state === 'idle' && near(o, c2, C.hitR + .5)) c2.remote = true;
        { const hs = a.hitstop || 0; for (const g of grunts(a)) if (!o.hitSet.has(g) && near(o, g, C.hitR)) { o.hitSet.add(g); hurtGrunt(a, g, C.dmg, 0.01, g.z >= o.z ? 1 : -1, C.knock, true); } a.hitstop = hs; }   // 2026-12-04 사용자 「수레 굴리면 프레임이 떨어짐」: 칠 때마다 멈칫이 이어져 끊겨 보였음 → 수레가 칠 땐 멈칫 없음
        if (o.t >= C.life || o.x < -ROAD.gate * (a.layout?.xScale || 1) + .5) { o.state = 'bits'; o.t = 0; a.burst?.(o.x, o.z, 0x9a6a3e, 24); a.event('cageBreak', '', { owner: 0, x: o.x, z: o.z }); }
      }
    }
    if (o.kind === 'well' && o.state === 'idle' && alive) {
      if (near(o, P, REV.well.r)) { o.fill = (o.fill || 0) + dt; if (o.fill >= REV.well.time) { o.state = 'dry'; const before = P.hp; P.hp = Math.min(P.maxHp, P.hp + P.maxHp * REV.well.heal * ((a.options?.saved || 0) >= 10 ? 1.5 : 1)); a.effects.push({ type: 'fxRegen', x: P.x, z: P.z, y: .3, life: .6, max: .6 }); a.burst?.(o.x, o.z, 0x6fd0ff, 18); a.event('wellHeal', '', { owner: 0 }); cue(a, P, Math.round(P.hp - before) > 0 ? `시원하다! 체력 +${Math.round(P.hp - before)}` : "시원하다!"); } }
      else o.fill = Math.max(0, (o.fill || 0) - dt * 2);
    }
  }
  // 주먹밥: 닿으면 먹음
  for (const it of items) { it.t += dt; if (!it.done && alive && it.t > .4 && near(it, P, REV.touch)) { it.done = true; const before = P.hp; P.hp = Math.min(P.maxHp, P.hp + REV.rice.heal * ((a.options?.saved || 0) >= 30 ? 2 : 1)); a.event('riceBall', '', { owner: 0 }); cue(a, P, `주먹밥! 체력 +${Math.round(P.hp - before)}`); a.effects.push({ type: 'fxRegen', x: P.x, z: P.z, y: .3, life: .5, max: .5 }); } }
  a.revItems = items.filter(it => !it.done);
  const FIGHT = { leash: 9, see: 8, stick: 1.5, ahead: 2.5, near: 3 };   // leash: 주인공과 이만큼 떨어지면 따라감 · see: 포졸 자신이 보는 거리 · stick: 노리던 좀비를 계속 노림
  // 동료: fight 는 가까운 좀비에게 걸어가 침, heal·ward 는 주인공 곁을 따라다니며 제 할 일
  const G = REV.guard;
  allies.forEach((al, i) => {
    const A = ALLY[al.who] || ALLY.guard, c = cardLv(a, al.who), T = allyTrust(a, al.who), pw = pow(a, al.who);
    { const mx = allyMaxHp(a, al.who); if (mx !== al.maxHp) { if (mx > al.maxHp) al.hp += mx - al.maxHp; al.maxHp = mx; al.hp = Math.min(al.hp, mx); } }
    al.cool -= dt; al.swing = Math.max(0, al.swing - dt); al.flash = Math.max(0, (al.flash || 0) - dt); al.glow = Math.max(0, (al.glow || 0) - dt);
    // 좀비에게 물림: 곁에 붙은 좀비마다 biteEvery 초에 한 번
    for (const g of grunts(a)) if (Math.hypot(g.x - al.x, g.z - al.z) < G.biteR) { g.allyBite = (g.allyBite ?? .5) - dt; if (g.allyBite <= 0) { g.allyBite = G.biteEvery; al.hp -= G.bite * (linkOn(a, 'wall') && (al.who === 'officer' || al.who === 'monk') ? .6 : 1); al.flash = .15; a.burst?.(al.x, al.z, 0xd94b3a, 4); } }
    let best = null;
    // 2026-12-03 사용자 「포졸이 뒤에서 쫓아옴 → 앞장서 싸워야」: 주인공 앞쪽(돌파길은 −x가 앞) 좀비를 먼저 노림
    if (A.role === 'fight') { let bd = 1e9; for (const g of targets(a)) { if (g.roof) continue;   /* 지붕 위 돌팔매는 못 올라감 → 길 위 좀비만 */ const dp = Math.hypot(g.x - P.x, g.z - P.z), da = Math.hypot(g.x - al.x, g.z - al.z); if (dp > FIGHT.leash && da > FIGHT.see) continue; const sc = da + (al.foe === g ? -FIGHT.stick : 0); if (sc < bd) { bd = sc; best = g; } } al.foe = best; }
    // 곁 자리: 동료마다 주인공 둘레 다른 자리 (겹치지 않게)
    const side = (i % 2 ? 1 : -1) * (1.3 + .5 * Math.floor(i / 2)), home = A.role === 'tank' ? { x: P.x - 1.6, z: P.z } : A.role === 'shoot' ? { x: P.x + 1.8, z: P.z + side * .6 } : { x: P.x - 1.6, z: P.z + side * .8 };   // 싸움꾼(포졸·강철)은 주인공 앞에 섬
    // 2026-12-05 사용자 「포졸이 주인공을 줄줄 따라다님 → 알아서 나가 싸워야」: 싸움꾼은 적이 없을 때 제자리에서 기다리고, 주인공과 FIGHT.leash보다 멀어질 때만 앞쪽으로 따라감
    let tgt = best || home, wantH = .4;
    if (al.catchUp > 0) al.catchUp -= dt;   /* 2026-12-06 「항상 포졸이 갇혀있다가 나옴」: 성문을 막 지난 동료(road.js shiftRoad)는 잠깐 주인공을 바로 따라옴 — 문간에 서서 기다리면 갇힌 듯 보임 */
    if (!best && A.role === 'fight') { const far = Math.hypot(P.x - al.x, P.z - al.z); if (a.run?.phase !== 'march' && !(al.catchUp > 0) && far < FIGHT.leash) { tgt = al; } else { tgt = { x: P.x - FIGHT.ahead, z: P.z + side * 1.2 }; wantH = FIGHT.near; } }
    const d = Math.hypot(tgt.x - al.x, tgt.z - al.z), want = best ? A.reach * .8 : wantH;
    if (d > want) { const sp = A.speed * (best ? (d > 3 ? 1.4 : 1) : Math.min(2.2, .7 + d * .3)), k = Math.min(d - want, sp * dt) / (d || 1); al.x += (tgt.x - al.x) * k; al.z += (tgt.z - al.z) * k; al.walk = (al.walk || 0) + dt * (.6 + Math.min(1.4, sp / 6)); al.mv = Math.min(1, (al.mv || 0) + dt * 6); al.dir = Math.sign(tgt.z - al.z) || al.dir || 1; } else al.mv = Math.max(0, (al.mv || 0) - dt * 5);
    al.facing = (best || P).z > al.z ? -1 : 1;
    if (best && d < A.reach && al.cool <= 0) { al.cool = A.every * (al.who === 'officer' && linkOn(a, 'cover') ? .8 : 1) * (al.who === 'guard' ? [1, .9, .8][c] || .8 : 1); al.swing = .2;
      const dm = A.dmg * pw * (al.who === 'guard' ? 1 + .25 * c + (linkOn(a, 'troop') ? .25 : 0) : 1);
      hit(a, best, dm, best.x - al.x || .01, best.z - al.z, A.knock || 4); a.effects.push({ type: 'shockRing', x: best.x, z: best.z, y: .8, life: .18, max: .18 });
      if (al.who === 'officer') { al.n = (al.n || 0) + 1;
        if (c) spawnShot(a, { kind: 'wave', x: al.x, z: al.z, ang: Math.atan2(best.x - al.x, best.z - al.z), speed: 13, life: .5, r: .9, dmg: A.dmg * .25 * c * pw, knock: 5, pierce: true });
        if (T >= 2 && al.n % 3 === 0) { al.swing = .32; for (let k = 0; k < 2; k++) a.effects.push({ type: 'shockRing', x: al.x, z: al.z, y: .5 + k * .2, life: .35 + k * .1, max: .35 + k * .1, big: true });
          for (const g of targets(a)) { const dx = g.x - al.x, dz = g.z - al.z; if (Math.hypot(dx, dz) < 2.6) hit(a, g, dm, dx || .01, dz, 8); } a.event('allyWard', '', { owner: 0 }); } } }
    if (A.role === 'heal' && alive) { const ev = A.every * (1 - .12 * c); al.cool = Math.min(al.cool, ev);
      if (T >= 2 && !al.emerg && P.hp < P.maxHp * .3) { al.emerg = true; al.cool = 0; cue(a, al, `${A.name}: 버텨요!`); }
      if (al.cool <= 0) { al.cool = ev; al.glow = .5;
      const want2 = P.maxHp * A.heal * (1 + .15 * c) * pw, hurtAl = allies.filter(o => o !== al && o.hp < o.maxHp).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
      if (P.hp < P.maxHp) { const b = P.hp; P.hp = Math.min(P.maxHp, P.hp + want2); a.effects.push({ type: 'fxRegen', x: P.x, z: P.z, y: .3, life: .6, max: .6 }); a.event('allyHeal', '', { owner: 0 }); cue(a, P, `${A.name}${A.name === '연화' ? '가' : '이'} 치료! 체력 +${Math.round(P.hp - b)}`); }
      else if (hurtAl) { hurtAl.hp = Math.min(hurtAl.maxHp, hurtAl.hp + hurtAl.maxHp * (hurtAl.who === 'monk' && linkOn(a, 'mercy') ? .5 : .25)); a.effects.push({ type: 'fxRegen', x: hurtAl.x, z: hurtAl.z, y: .3, life: .5, max: .5 }); }
      al.hp = Math.min(al.maxHp, al.hp + al.maxHp * .05); } }
    if (A.role === 'shoot') { if (al.cool <= 0) { let tg = null, bd = A.range; for (const g of targets(a)) { const dd = Math.hypot(g.x - al.x, g.z - al.z); if (dd < bd) { bd = dd; tg = g; } }
      if (tg) { al.cool = A.every; al.swing = .35; const ang = Math.atan2(tg.x - al.x, tg.z - al.z), dm = A.dmg * pw * (linkOn(a, 'cover') ? 1.25 : 1);
        for (const da of T >= 2 ? [-.12, .12] : [0]) spawnShot(a, { kind: 'arrow', x: al.x, z: al.z, ang: ang + da, speed: 20, life: .8, r: .45, dmg: dm, knock: 3, ...(c ? { blast: c > 1 ? 1.5 : 1.1 } : {}), ...(linkOn(a, 'hunt') ? { pierce: true } : {}) }); a.event('allyShot', '', { owner: 0 }); } } }
    if (A.role === 'tank') { for (const g of grunts(a)) { const dx = g.x - al.x, dz = g.z - al.z, dd = Math.hypot(dx, dz); const blk = A.block + .3 * c; if (dd < blk && dd > .01) { const k = (blk - dd) * 6 * dt / dd; g.x += dx * k; g.z += dz * k; } }   // 무진 앞에서 좀비가 막힘
      if (al.cool <= 0 && targets(a).some(g => near(g, al, A.r))) { al.cool = A.every; al.swing = .25; a.effects.push({ type: 'shockRing', x: al.x, z: al.z, y: .4, life: .35, max: .35, big: true });
        for (const g of targets(a)) { const dx = g.x - al.x, dz = g.z - al.z; if (Math.hypot(dx, dz) < A.r) hit(a, g, A.dmg * pw, dx || .01, dz, A.knock); } a.event('allyWard', '', { owner: 0 }); } }
    if (A.role === 'ward') { const ev = A.every * (1 - .12 * c), WR = A.r * (1 + .12 * c); al.cool = Math.min(al.cool, ev); if (al.echo > 0 && (al.echo -= dt) <= 0) al.cool = 0;
      if (al.cool <= 0 && targets(a).some(g => near(g, P, WR))) { al.cool = ev; al.glow = .5; if (T >= 2 && !al.echoing) { al.echo = .4; al.echoing = true; } else al.echoing = false;
      if (linkOn(a, 'sanct') && P.hp < P.maxHp) { P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .04); a.effects.push({ type: 'fxRegen', x: P.x, z: P.z, y: .3, life: .4, max: .4 }); }
      for (let k = 0; k < 2; k++) a.effects.push({ type: 'shockRing', x: P.x, z: P.z, y: .3 + k * .2, life: .45 + k * .15, max: .45 + k * .15, big: true });
      a.burst?.(P.x, P.z, 0xffe07a, 14);
      for (const g of targets(a)) { const dx = g.x - P.x, dz = g.z - P.z; if (Math.hypot(dx, dz) < WR) hit(a, g, A.dmg * pw, dx || .01, dz, A.knock); }
      a.event('allyWard', '', { owner: 0 }); } }
    if (al.hp <= 0 && al.who === 'monk' && T >= 2 && !a.revMonkUp) { a.revMonkUp = true; al.hp = al.maxHp * .5; al.glow = .8; a.burst?.(al.x, al.z, 0xffd36a, 20); cue(a, al, '무진: 아직 안 쓰러졌소!'); }
    if (al.hp <= 0 && !al.gone) { al.gone = true; (a.revFallen || (a.revFallen = [])).push({ who: al.who, x: al.x, z: al.z, facing: al.facing || -1, t: 0 }); a.burst?.(al.x, al.z, 0x2e3f7a, 16); a.event('allyDown', '', { owner: 0 }); cue(a, al, `${A.name === '포졸' ? '포졸 아저씨가' : A.name + (/[가-힣]/.test(A.name.slice(-1)) && (A.name.slice(-1).charCodeAt(0) - 0xac00) % 28 ? '이' : '가')} 쓰러졌어요…`); }
  });
  a.revAllies = allies.filter(al => !al.gone);
  if (a.revFallen?.length) { for (const f of a.revFallen) f.t += dt; a.revFallen = a.revFallen.filter(f => f.t < 2.4); }
  // 인연: 두 동료가 함께면 켜짐. 처음 켜지면 띠 알림 (처음 보는 인연이면 「인연 발견!」)
  const have = new Set(a.revAllies.map(x => x.who)), on = LINKS.filter(L => have.has(L.a) && have.has(L.b)).map(L => L.id);
  for (const id of on) if (!(a.revLinkOn || []).includes(id)) { const L = LINKS.find(x => x.id === id), runL = r.revLinks || (r.revLinks = []);
    const first = !(a.options?.links || []).includes(id) && !runL.includes(id); if (!runL.includes(id)) runL.push(id);
    a.event('allyLink', `${first ? '인연 발견! ' : '인연 · '}${L.name}`, { owner: 0, link: id, first }); cue(a, P, L.desc); }
  a.revLinkOn = on;
}

// 그리기 (render.js 가 둘레 그림 다음에 부름)
export function drawRoadEvents(r, a) {
  const S = r.sprites; if (!S || !isRoad(a) || !a.roadEvents) return;
  const clock = r.clock || 0, add = (id, o) => { if (S.ready(id)) S.add(id, o); };
  for (const o of a.roadEvents) {
    if (o.kind === 'cage') {
      if (o.state === 'idle') { add('rev-cage', { x: o.x - .02, y: 0, z: o.z, h: 2.6 }); { const ph = o.x * 1.7 + o.z, br = Math.sin(clock * 3.2 + ph), sh = Math.sin(clock * 38 + ph) * .025 * (Math.sin(clock * 1.3 + ph) > .3 ? 1 : 0); add('rev-' + spr(o.who), { x: o.x, y: .2, z: o.z + sh, h: o.who === 'kid' ? 1.6 : 1.9, sy: 1 + br * .025, sx: 1 - br * .02, lean: Math.sin(clock * 1.1 + ph) * .06, facing: Math.sin(clock * .7 + ph) > .6 ? 1 : -1, tint: ALLY[o.who]?.tint }); }   /* 떨고 숨쉬고 가끔 두리번 */ add('rev-cage', { x: o.x + .02, y: 0, z: o.z, h: 2.6, alpha: .38 }); /* 우리 안에 갇힌 모습: 우리 → 사람 → 그 위에 창살을 반투명하게 한 번 더 */ add('rev-help', { x: o.x, y: 3.05 + Math.sin(clock * 5) * .12, z: o.z - .7, h: .8 }); }
      else { add('rev-cage-broken', { x: o.x, y: 0, z: o.z, h: 2.4, alpha: Math.max(0, 1 - o.t / 6) }); if (o.t < 2.2 && (o.who === 'mom' || o.who === 'kid')) add('rev-' + spr(o.who) + '-happy', { tint: ALLY[o.who]?.tint, x: o.x + .3, y: Math.abs(Math.sin(o.t * 9)) * .45, sy: 1 + Math.sin(o.t * 18) * .07, sx: 1 - Math.sin(o.t * 18) * .05, rot: Math.sin(o.t * 9) * .08, z: o.z - .8, h: o.who === 'kid' ? 1.5 : 1.8, facing: -1, alpha: Math.min(1, (2.2 - o.t) * 2) }); }   /* 기뻐서 폴짝폴짝 — 2026-12-05 사용자: 포졸 등 따라다니는 동료는 바로 동료로 나오므로 우리 옆 잔상은 안 그림 (아낙·꼬마만) */
    }
    if (o.kind === 'hay') {
      if (o.state === 'idle') add('rev-hay', { x: o.x, y: 0, z: o.z, h: 1.8 });
      else if (o.state === 'burn') { const k = o.t / REV.hay.fuse; add('rev-hay-on', { x: o.x + Math.sin(clock * 40) * .04 * k, y: 0, z: o.z, h: 1.8 * (1 + .15 * k) }); }
      else if (o.t < 8) add('rev-scorch', { x: o.x, y: .19, z: o.z, h: 3 * REV.hay.r / 3.3, flat: true, alpha: Math.max(0, 1 - o.t / 8) });
    }
    if (o.kind === 'cart') {
      if (o.state === 'bits') { if (o.t < 4) add('rev-cart-bits', { x: o.x, y: 0, z: o.z, h: 1.6, alpha: Math.max(0, 1 - o.t / 4) }); }
      else add('rev-cart', { x: o.x, y: o.state === 'roll' ? Math.abs(o.wob || 0) : 0, z: o.z, h: 2.2, rot: o.wob || 0 });
    }
    if (o.kind === 'well') { add(o.state === 'dry' ? 'rev-well-dry' : 'rev-well', { x: o.x, y: 0, z: o.z, h: 2.3 }); if (o.state === 'idle' && o.fill > 0) add('rev-help', { x: o.x, y: 2.6, z: o.z, h: .5 + o.fill / REV.well.time * .5 }); }
  }
  for (const it of a.revItems || []) add('rev-rice', { x: it.x, y: .3 + Math.sin(clock * 4) * .1, z: it.z, h: .9 });
  for (const fl of a.revFallen || []) { const rig = allyRig(r, fl.who); if (rig) r.parts.add(rig, allyFallPose(fl.t), { x: fl.x, y: 0, z: fl.z, facing: fl.facing, scale: allyBody(fl.who), alpha: Math.max(0, Math.min(1, (2.4 - fl.t) / .6)), flash: fl.t < .12 ? .6 : 0 }); }
  for (const al of a.revAllies || []) { const A = ALLY[al.who] || ALLY.guard, s = spr(al.who), happy = al.swing > 0 || al.glow > 0;
    drawAllyBar(r, al, 3.3 * allyBody(al.who) / HERO_BODY, r._dt || 0);   // 머리 위 체력 (오른쪽 창 #allyHud 는 숨김)
    { const rig = allyRig(r, al.who); if (rig) { r.parts.add(rig, allyRigPose(al, A, clock), { x: al.x, y: 0, z: al.z, facing: al.facing || -1, scale: allyBody(al.who), flash: al.flash > 0 ? .6 : al.glow > 0 ? .25 : 0, rim: al.glow > 0 ? [.55, 1, .7, .8] : null }); continue; } }
    const mv = al.mv || 0, wk = (al.walk || 0) * 11, step = Math.abs(Math.sin(wk)), br = Math.sin(clock * 3 + al.id * 1.3) * (1 - mv);
    const sw = al.swing > 0 ? Math.sin((1 - al.swing / (A.role === 'tank' ? .25 : .2)) * Math.PI) : 0, cast = al.glow > 0 ? Math.sin(al.glow / .5 * Math.PI) : 0, f = al.facing || -1;
    add(happy || A.art ? `rev-${s}-happy` : `rev-${s}`, { x: al.x - sw * .25, y: step * .16 * mv + cast * .25, z: al.z + f * -sw * .3, h: A.h,
      sy: 1 + br * .03 - step * .06 * mv + cast * .08 + sw * .05, sx: 1 - br * .02 + step * .05 * mv - cast * .04, lean: mv * .14 * -(al.dir || 1) * f + sw * .18 * f,
      rot: A.role === 'tank' && sw ? sw * .5 * f : -sw * .35 * f, facing: f, flash: al.flash > 0 ? .6 : al.glow > 0 ? .25 : 0, tint: A.tint }); }   /* 걷기·숨쉬기·휘두르기·기술 쓰기 (GPT 그림 1장으로 코드 모션) */
}

// ── 동료 뼈대 동작 (GPT 40 부위 그림, 2026-12-03): 통짜 그림 대신 조각을 이어 붙여 걷기·기술·맞기·쓰러지기
// 각도(도): 원래 그림은 왼쪽을 봄. 늘어진 팔다리는 −면 앞(왼쪽)으로, +면 뒤로. 몸 전체 ra는 +면 뒤로 젖힘
const DEG = Math.PI / 180, cl01 = x => Math.max(0, Math.min(1, x)), sm = x => { x = cl01(x); return x * x * (3 - 2 * x); };
const lerpP = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = n === 'rsx' || n === 'rsy' ? 1 : 0; o[n] = (a[n] ?? d) + ((b[n] ?? d) - (a[n] ?? d)) * k; } return o; };
function keyed(keys, t) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) { const [t1, b] = keys[i], [t0, a] = keys[i - 1]; if (t <= t1) return lerpP(a, b, sm((t - t0) / Math.max(1e-4, t1 - t0))); } return keys[keys.length - 1][1]; }
// 자기 기술 열쇠 자세 [준비, 친다/쓴다]
const ACT = {
  fight: [{ armF_up: -150, armF_lo: -25, weapon: -25, torso: -8, head: 5, armB_up: 20, ry: 6, rsy: 1.04, legF: -8, legB: 8 }, { armF_up: -45, armF_lo: -8, weapon: 25, torso: 14, head: -6, armB_up: 30, ra: -6, rx: -10, rsy: .94, rsx: 1.05, legF: -24, legB: 20 }],
  tank: [{ armF_up: 55, armF_lo: 10, weapon: 40, torso: -10, armB_up: -30, ra: 4, rsy: .96, legF: -16, legB: 16 }, { armF_up: -105, armF_lo: -10, weapon: -55, torso: 14, armB_up: 40, ra: -6, rx: -10, rsx: 1.06, rsy: .95, legF: -26, legB: 24 }],
  shoot: [{ armF_up: -95, armF_lo: -4, weapon: 99, armB_up: -85, armB_lo: -40, torso: -6, head: 4, legF: -12, legB: 12 }, { armF_up: -98, armF_lo: -2, weapon: 100, armB_up: -70, armB_lo: 75, torso: -8, head: 6, rx: 6, legF: -14, legB: 14 }],
  heal: [{ armF_up: -60, armF_lo: -30, weapon: 20, torso: 4, head: -4, armB_up: -30, armB_lo: -40 }, { armF_up: -85, armF_lo: -10, weapon: 30, torso: 8, head: -8, armB_up: -50, armB_lo: -30, ry: 6 }],
  ward: [{ armF_up: -110, armF_lo: -20, weapon: -10, armB_up: -70, armB_lo: -20, torso: -6, ry: 10 }, { armF_up: -130, armF_lo: 10, weapon: 20, armB_up: -90, armB_lo: -5, torso: -10, head: 6, ry: 14, rsy: 1.05 }],
};
const SWAY = ['tassel', 'feather', 'tail', 'back', 'kasa', 'fur', 'quiver', 'beads', 'pouch', 'sheath', 'apron'];
export function allyRigPose(al, A, clock) {
  const ph = (al.id || 0) * 1.3, b = Math.sin(clock * 2.4 + ph), mv = al.mv || 0, w = (al.walk || 0) * 11, s = Math.sin(w), c = Math.cos(w);
  // 서 있기(숨쉬기) ↔ 걷기(팔다리 앞뒤로)
  let p = { torso: b * 1.2, head: Math.sin(clock * 2.4 + ph - .5) * 2, rsy: 1 + b * .012, armF_up: 3 + b * 2, armF_lo: -6, armB_up: -3 - b * 2, armB_lo: -6, weapon: b * 1.5 };
  if (mv > .05) p = lerpP(p, { legF: -30 * s, legB: 30 * s, armF_up: 22 * s, armF_lo: -14 - 6 * Math.max(0, s), armB_up: -24 * s, armB_lo: -14 - 6 * Math.max(0, -s), ry: Math.abs(c) * 10 - 2, ra: -4, torso: -3, head: 2 + Math.abs(c) * 2, skirt: 5 * s, apron: 6 * s, weapon: 6 * Math.sin(w - 1) }, Math.min(1, mv));
  for (const n of SWAY) p[n] = (p[n] || 0) + Math.sin(clock * 3 + ph + n.length) * (n === 'tassel' || n === 'feather' || n === 'tail' ? 7 : 3) + (mv > .05 ? Math.sin(w - 1.2) * 8 * mv : 0);
  // 자기 기술: fight·tank·shoot 는 swing, heal·ward 는 glow 동안
  const role = A.role, K = ACT[role];
  if (K) { const dur = role === 'heal' || role === 'ward' ? .5 : role === 'tank' ? .25 : role === 'shoot' ? .35 : (al.swingMax || .2), left = role === 'heal' || role === 'ward' ? al.glow : al.swing;
    if (role === 'shoot' && (al.aim || 0) > 0) p = lerpP(p, K[0], Math.min(1, al.aim * 4));   // 활: 쏘기 전 잠깐 시위를 당긴 채
    if (left > 0) { const t = 1 - left / Math.max(dur, left); p = keyed([[0, p], [.35, { ...p, ...K[0] }], [.62, { ...p, ...K[1] }], [1, p]], t);
      if (role === 'ward') { p.armF_lo = (p.armF_lo || 0) + Math.sin(clock * 46) * 18 * (1 - t); p.weapon = (p.weapon || 0) + Math.sin(clock * 46 + 1) * 22 * (1 - t); } } }
  // 맞음: 뒤로 움찔
  if (al.flash > 0) { const k = Math.min(1, al.flash * 4); p = lerpP(p, { ...p, torso: -14, head: 12, ra: 8, rx: 8, armF_up: (p.armF_up || 0) - 25, armB_up: (p.armB_up || 0) + 20, rsx: .94, rsy: 1.05 }, k); }
  return poseOut(p);
}
function poseOut(p) { const P = { root: { x: p.rx || 0, y: p.ry || 0, a: (p.ra || 0) * DEG, sx: p.rsx ?? 1, sy: p.rsy ?? 1 } }; for (const [n, v] of Object.entries(p)) if (!/^r[xyas]/.test(n)) P[n] = { a: v * DEG }; return P; }
// 쓰러지기: 뒤로 털썩 → 잠깐 누웠다가 스르르
export function allyFallPose(t) { const k = sm(t / .45); return poseOut({ ra: -82 * k, ry: 10 * Math.sin(Math.min(1, t / .45) * Math.PI) - 6 * k, torso: 10 * k, head: -14 * k, armF_up: -70 * k, armB_up: -50 * k, armF_lo: -10 * k, legF: -30 * k, legB: -10 * k, weapon: 30 * k }); }
// 뼈대 동료 키: 주인공 몸 높이(발끝~머리끝 약 2.16)에 맞춤 — 2026-12-03 사용자 「포졸이 너무 작아, 주인공이랑 비슷하게」
const HERO_BODY = 2.16, ALLY_BODY = { guard: 1, officer: 1.05, monk: 1.07, healer: .95, hunter: .97, shaman: .96 };
const allyBody = who => HERO_BODY * (ALLY_BODY[who] || 1);
const allyRig = (r, who) => { const rig = RIGS['ally_' + who], B = r.parts; return rig && B?.ready(rig) ? rig : null; };

// ── 오른쪽 동료 칸 (game.js 가 매 프레임 update). 포졸마다 얼굴 + 체력 줄
const HUD_CSS = `
#allyHud{position:fixed;right:8px;top:calc(env(safe-area-inset-top,0px) + 112px);z-index:30;display:flex;flex-direction:column;gap:6px;pointer-events:none}
#allyHud[hidden]{display:none}
#allyHud .al{display:flex;align-items:center;gap:5px;background:#12152Acc;border:2px solid #12152A;border-radius:12px;padding:3px 7px 3px 3px;box-shadow:0 3px 0 #0a0f15}
#allyHud .al i{width:34px;height:34px;border-radius:50%;background:#2e3f7a center 18%/170% no-repeat;border:2px solid #f3c34a;flex:none}
#allyHud .al b{display:block;width:52px;height:8px;border-radius:4px;background:#3a1d1d;overflow:hidden;border:1px solid #0a0f15}
#allyHud .al b s{display:block;height:100%;background:#6fdc5a;transition:width .15s}
#allyHud .al.low b s{background:#e8541c}
#allyHud .al.hit i{border-color:#ff5a4a}
#allyHud .al em{font:800 10px/1 system-ui,sans-serif;color:#fff;font-style:normal;display:block;margin-bottom:2px;text-shadow:0 1px 0 #000}
#allyHud .al em small{font-size:8.5px;color:#ffe08a;margin-left:4px;font-weight:700}
#allyHud .lk{align-self:flex-end;font:800 10px/1 system-ui,sans-serif;color:#0b2a26;background:linear-gradient(90deg,#7ff0d8,#c8fff2);border:2px solid #0a0f15;border-radius:999px;padding:3px 8px 3px 3px;box-shadow:0 2px 0 #0a0f15;animation:lkIn .5s ease-out both}
#allyHud .lk b{background:#0b5a4e;color:#fff;border-radius:999px;padding:2px 5px;margin-right:4px;font-size:9px}
@keyframes lkIn{from{transform:scale(1.6);opacity:0}60%{transform:scale(.92);opacity:1}to{transform:none}}`;
export function createAllyHud(root) {
  if (typeof document === 'undefined') return { update() {} };
  const st = document.createElement('style'); st.textContent = HUD_CSS; document.head.append(st);
  const el = document.createElement('div'); el.id = 'allyHud'; el.hidden = true; el.setAttribute('aria-label', '동료'); root.append(el);
  const face = who => { const s = allyFace(who); return s ? `url(${s})` : 'none'; }, hue = allyHue;
  let key = '';
  return {
    update(a) {
      const list = a?.running && isRoad(a) ? (a.revAllies || []) : [];
      if (!list.length) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; key = ''; } return; }
      el.hidden = false;
      const links = a.revLinkOn || [], k = list.map(al => al.id + al.who).join(',') + '|' + links.join(',');
      if (k !== key) { key = k; el.innerHTML = list.map(al => { const A = ALLY[al.who] || ALLY.guard, T = allyTrust(a, al.who);
        return `<div class="al"><i style="background-image:${face(al.who)};filter:${hue(al.who)}${ALLY38['face-' + al.who] ? ';background-size:cover;background-position:center' : ''}"></i><span><em>${A.name}<small>${ROLE_WORD[A.role] || ''}${T ? ' ' + '★'.repeat(T) : ''}</small></em><b><s></s></b></span></div>`; }).join('')
        + links.map(id => { const L = LINKS.find(x => x.id === id); return `<div class="lk" title="${L.desc}"><b>인연</b>${L.name}</div>`; }).join(''); }
      list.forEach((al, i) => { const row = el.querySelectorAll('.al')[i]; if (!row) return; const p = Math.max(0, al.hp / al.maxHp); row.querySelector('s').style.width = (p * 100).toFixed(1) + '%'; row.classList.toggle('low', p < .3); row.classList.toggle('hit', al.flash > 0); });
    },
  };
}
