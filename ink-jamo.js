// 2026-11-30 숨은 비급: 붓으로 한글 자음(ㄱ ㄴ ㄷ ㄹ ㅁ)을 쓰면 덤 기술이 터진다
// - 안내판 없음. 아무렇게나 그어도 지금처럼 다 베고, 자음 모양이 맞으면 그 위에 덤이 붙는다.
// - 판정은 화면 위 획(손가락 자국) 그대로: 꺾인 곳으로 나눠 → 조각마다 방향(→ ← ↓ ↑) → 방향 순서로 맞춤
//   ㄱ →↓ / ㄴ ↓→ / ㄷ ←↓→ / ㄹ →↓←↓→ / ㅁ 네 방향으로 빙 돌아 닫힌 네모
// - 기술 이름이 그 자음으로 시작 (자음이 곧 힌트): ㄱ 강풍 · ㄴ 낙뢰 · ㄷ 도깨비불 · ㄹ 룡 · ㅁ 먹감옥
// - 찾은 비급은 이 기기에 저장 (다음 단계: 비급 쪽지·도감)
export const JAMO = {
  'ㄱ': { name: '강풍', fx: '획 끝에서 칼바람이 벽까지' },
  'ㄴ': { name: '낙뢰', fx: '획 위로 벼락이 줄줄이' },
  'ㄷ': { name: '도깨비불', fx: '불덩이가 좀비를 쫓아감' },
  'ㄹ': { name: '룡', fx: '먹물 용이 넓게 휘감음' },
  'ㅁ': { name: '먹감옥', fx: '네모 안 좀비를 가둬 터뜨림' },
};
export const JAMO_ORDER = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ'];
const KEY = 'joseon-jamo-v1';
export function jamoFound() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch { return []; } }
// 처음 찾았으면 true
export function markJamo(j) { const f = jamoFound(); if (f.includes(j)) return false; f.push(j); try { localStorage.setItem(KEY, JSON.stringify(f)); } catch {} return true; }

// 꺾인 곳만 남기기 (Ramer–Douglas–Peucker)
function rdp(P, eps) {
  if (P.length < 3) return P.slice();
  const a = P[0], b = P[P.length - 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
  let best = -1, bi = 0;
  for (let i = 1; i < P.length - 1; i++) {
    const p = P[i], d = l ? Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / l : Math.hypot(p.x - a.x, p.y - a.y);
    if (d > best) { best = d; bi = i; }
  }
  if (best <= eps) return [a, b];
  const L = rdp(P.slice(0, bi + 1), eps), R = rdp(P.slice(bi), eps);
  return L.slice(0, -1).concat(R);
}
const DIR_TOL = 33 * Math.PI / 180;   // 가로·세로에서 이만큼까지 기울어도 그 방향으로 봄 (ㄱ 세로획은 보통 왼쪽 아래로 비스듬)
// 화면 점 [{x,y}] (y 아래로 +) → 'ㄱ'… 또는 null
export function classifyJamo(pts) {
  if (!pts || pts.length < 4) return null;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, total = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i]; minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); if (i) total += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); }
  const W = maxX - minX, H = maxY - minY, diag = Math.hypot(W, H);
  if (total < 90 || diag < 60) return null;                       // 너무 작은 획
  const S = rdp(pts, Math.max(9, diag * .09));
  // 조각 → 방향. 아주 짧은 조각(전체의 9% 미만)은 붓끝 떨림으로 보고 버림
  let segs = [];
  for (let i = 1; i < S.length; i++) {
    const dx = S[i].x - S[i - 1].x, dy = S[i].y - S[i - 1].y, l = Math.hypot(dx, dy);
    if (l < total * .09) continue;
    const ang = Math.atan2(dy, dx); let dir = null;
    for (const [d, c] of [['R', 0], ['D', Math.PI / 2], ['L', Math.PI], ['L', -Math.PI], ['U', -Math.PI / 2]]) if (Math.abs(ang - c) <= DIR_TOL) dir = d;
    if (!dir) return null;                                        // 비스듬한 조각이 있으면 자음 아님 (둥근 획·대각선)
    const my = (S[i].y + S[i - 1].y) / 2;
    if (segs.length && segs[segs.length - 1].d === dir) { const g = segs[segs.length - 1]; g.y = (g.y * g.l + my * l) / (g.l + l); g.l += l; } else segs.push({ d: dir, l, y: my });
  }
  const seq = segs.map(s => s.d).join('');
  const minSeg = Math.min(...segs.map(s => s.l));
  if (minSeg < diag * .18) return null;                           // 한 획이 너무 짧으면(ㄱ인데 꼬리만 살짝) 아님
  const a = pts[0], b = pts[pts.length - 1], gap = Math.hypot(b.x - a.x, b.y - a.y);
  // ㅁ: 네 방향을 한 바퀴 (어느 쪽에서 시작해도, 어느 방향으로 돌아도), 끝이 시작점 가까이
  const CYC = ['RDLU', 'DLUR', 'LURD', 'URDL', 'DRUL', 'RULD', 'ULDR', 'LDRU'];
  if (gap < diag * .3 && W > diag * .35 && H > diag * .35) {
    if (CYC.some(c => seq === c || seq === c + c[0])) return 'ㅁ';
    if (seq.length === 3 && CYC.some(c => c.startsWith(seq))) return 'ㅁ';   // 마지막 변을 손 떼면서 닫은 경우
  }
  if (seq === 'RD') return 'ㄱ';
  if (seq === 'DR') return 'ㄴ';
  if (seq === 'LDR') return 'ㄷ';
  // → 다음 ← : 같은 높이로 되돌아오면 ㄷ(윗줄을 → 로 긋고 되돌아옴), 아래로 내려와 있으면 ㄹ(가운데 세로가 짧아 안 잡힌 것)
  if (seq === 'RLDR') return Math.abs(segs[0].y - segs[1].y) > H * .22 ? 'ㄹ' : 'ㄷ';
  if (seq === 'RDLR' || seq === 'RLR') return 'ㄹ';                 // ㄹ 아래 세로가 짧아 안 잡힌 것
  if (seq === 'RDLDR') return 'ㄹ';
  return null;
}
