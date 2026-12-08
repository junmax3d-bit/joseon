// 화면 밖 상대 표시: 카메라를 가깝게 잡은 뒤에도 상대 위치를 놓치지 않도록
// 화면 가장자리에 상대 색 화살표와 거리감을 보여준다.
const MARGIN = 30, TOP_SAFE = 132, BOTTOM_SAFE = 260;

export function edgePoint(pos, w, h, top = TOP_SAFE, bottom = BOTTOM_SAFE) {
  const cx = w / 2, cy = (top + h - bottom) / 2;
  const dx = pos.x - cx, dy = pos.y - cy;
  const minX = MARGIN, maxX = w - MARGIN, minY = top, maxY = h - bottom;
  if (pos.x >= minX && pos.x <= maxX && pos.y >= minY && pos.y <= maxY) return null;
  const sx = dx === 0 ? Infinity : ((dx > 0 ? maxX : minX) - cx) / dx;
  const sy = dy === 0 ? Infinity : ((dy > 0 ? maxY : minY) - cy) / dy;
  const s = Math.min(sx, sy);
  return { x: cx + dx * s, y: cy + dy * s, angle: Math.atan2(dy, dx) };
}

export class OffscreenMarkers {
  constructor(root) { this.root = root; this.pool = []; }
  hideAll() { for (const el of this.pool) el.hidden = true; }
  update(arena, renderer) {
    const me = arena.fighters[0];
    if (!arena.running || arena.finished || !me) { this.hideAll(); return; }
    const w = renderer.cssW ?? renderer.canvas.clientWidth, h = renderer.cssH ?? renderer.canvas.clientHeight;   // 2026-12-06 최적화: 기억한 크기
    const portrait = w < h;
    let used = 0;
    for (const f of arena.fighters) {
      if (f === me || f.respawn > 0 || f.hp <= 0) continue;
      const pos = renderer.project(f.x, 1, f.z);
      if (!pos) continue;
      const edge = edgePoint(pos, w, h, portrait ? TOP_SAFE : 70, portrait ? BOTTOM_SAFE : 40);
      if (!edge) continue;
      const el = this.pool[used] || this.make();
      used++;
      const dist = Math.hypot(f.x - me.x, f.z - me.z);
      const near = Math.max(0, Math.min(1, 1 - (dist - 6) / 14));
      el.hidden = false;
      el.style.setProperty('--mark', '#' + (f.color >>> 0).toString(16).padStart(6, '0'));
      el.style.transform = `translate(${edge.x}px,${edge.y}px) rotate(${edge.angle}rad) scale(${0.75 + near * 0.45})`;
      el.classList.toggle('danger', f.robot > 0 || near > 0.75);
    }
    for (let i = used; i < this.pool.length; i++) this.pool[i].hidden = true;
  }
  make() {
    const el = document.createElement('i');
    el.className = 'offscreenMark';
    el.setAttribute('aria-hidden', 'true');
    this.root.appendChild(el);
    this.pool.push(el);
    return el;
  }
}
