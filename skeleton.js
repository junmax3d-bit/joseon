// 뼈대 애니메이션: 캐릭터를 조각(머리·몸통·팔·다리·칼…)으로 나눠 관절마다 돌려서 움직인다.
// - 조각 그림은 한 장(부위 그림)에 모여 있고, rigs.js가 조각 위치·관절 자리를 알려 줌
// - 자세(pose)는 skel-anims.js가 게임 상태(걷기·베기·대시·맞음)로 계산
// - 모든 캐릭터의 조각을 한 번에 모아 그림(그림 한 장당 그리기 1번) → 좀비 150마리도 가벼움
// 좌표: 그림 평면에서 x 오른쪽, y 위. 회전 +는 반시계. 원래 그림은 왼쪽을 봄.

const FLOATS = 14;   // 꼭짓점 하나: 위치3 · uv2 · 번쩍1 · 투명1 · 빛테두리1 · 색3 · 테두리색3

const VS = `
attribute vec3 pos; attribute vec2 uv; attribute vec3 fx; attribute vec3 tint; attribute vec3 rimCol;
uniform mat4 vp;
varying vec2 vUv; varying vec3 vFx; varying vec3 vTint; varying vec3 vRim;
void main(){ vUv = uv; vFx = fx; vTint = tint; vRim = rimCol; gl_Position = vp * vec4(pos, 1.); }`;

const FS = `
precision mediump float;
uniform sampler2D tex; uniform vec2 rimStep; uniform float rimPass;
varying vec2 vUv; varying vec3 vFx; varying vec3 vTint; varying vec3 vRim;
void main(){
  vec4 c = texture2D(tex, vUv);
  if (rimPass > .5) {
    // 빛 테두리 먼저: 조각을 조금 불린 모양을 테두리 색으로. 다음에 조각을 그 위에 그리면 바깥 둘레만 남음
    if (vFx.z <= 0.) discard;
    float o = c.a;
    for (int i = 0; i < 12; i++) { float t = float(i) * .5236; o = max(o, texture2D(tex, vUv + vec2(cos(t), sin(t)) * rimStep).a); }
    if (o < .05) discard;
    gl_FragColor = vec4(vRim, o * vFx.z * vFx.y);
    return;
  }
  vec3 col = mix(c.rgb * vTint, vec3(1.), vFx.x);
  if (c.a < .02) discard;
  gl_FragColor = vec4(col, c.a * vFx.y);
}`;

export class PartBatch {
  constructor(gl) {
    this.gl = gl;
    this.sheets = {};     // 그림 이름 → {t, w, h}
    this.items = [];
    this.data = new Float32Array(FLOATS * 6 * 2048);
    this.ok = false;
    try {
      this.prog = link(gl, VS, FS, ['pos', 'uv', 'fx', 'tint', 'rimCol']);
      this.u = { vp: gl.getUniformLocation(this.prog, 'vp'), tex: gl.getUniformLocation(this.prog, 'tex'), rimStep: gl.getUniformLocation(this.prog, 'rimStep'), rimPass: gl.getUniformLocation(this.prog, 'rimPass') };
      this.buf = gl.createBuffer();
      this.ok = true;
    } catch (e) { this.err = String(e.message || e); }
  }

  // 부위 그림 올리기: src는 Image 또는 canvas
  sheet(name, src) {
    const gl = this.gl, slot = this.sheets[name] = { t: null, w: 0, h: 0 };
    const up0 = img => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      const pot = n => (n & (n - 1)) === 0, mip = pot(img.width) && pot(img.height);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      Object.assign(slot, { t, w: img.width, h: img.height });
    };
    const up = img => { try { up0(img); } catch (e) { slot.failed = true; console.warn('parts', name, e); } };
    if (typeof src === 'string') {
      if (typeof Image === 'undefined') return slot;
      const img = new Image();
      img.onload = () => { (typeof createImageBitmap==='function'?createImageBitmap(img,{premultiplyAlpha:'none'}).catch(()=>img):Promise.resolve(img)).then(b => up(b)); };   // 2026-12-06 풀기는 따로 (판 시작 멈칫 줄임)
      img.onerror = () => { slot.failed = true; };
      img.src = src;
    } else up(src);
    return slot;
  }

  // 나중에 받을 부위 그림 등록 (처음 그릴 때 받음 — 좀비 종류·보스 그림을 처음에 다 받으면 휴대폰이 버거움)
  lazy(name, make) { (this.makers ??= {})[name] = make; }

  ready(rig) {
    if (!this.ok) return false;
    const id = rig.sheetId;
    if (!this.sheets[id] && this.makers?.[id]) { try { this.sheet(id, this.makers[id]()); } catch (e) { this.sheets[id] = { t: null, failed: true }; console.warn('parts', id, e); } }
    return !!this.sheets[id]?.t;
  }

  // 캐릭터 하나 예약. rig: rigs.js 데이터, pose: skel-anims.js 결과
  // o: {x,y,z, facing(+1 오른쪽), flash, alpha, tint, rim:[r,g,b,세기], top}
  add(rig, pose, o) {
    if (!this.ready(rig)) return false;
    this.items.push({ rig, pose, o });
    return true;
  }

  // 모아 둔 캐릭터를 그림. view = 카메라 lookAt 행렬
  flush(vp, view) {
    const items = this.items;
    this.items = [];
    if (!items.length || !this.ok) return;
    const gl = this.gl;
    const R = [view[0], view[4], view[8]], U = [view[1], view[5], view[9]], B = [view[2], view[6], view[10]];
    for (const it of items) it.depth = it.o.x * B[0] + it.o.z * B[2];
    items.sort((a, b) => (a.o.top ? 1 : 0) - (b.o.top ? 1 : 0) || a.depth - b.depth);

    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(this.u.vp, false, vp);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    const stride = FLOATS * 4, sizes = [3, 2, 3, 3, 3];
    let off = 0;
    sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.u.tex, 0);
    const cull = gl.isEnabled(gl.CULL_FACE);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    // 같은 그림을 쓰는 캐릭터가 이어지는 동안 한 번에 모아 그림 (순서는 지킴)
    let run = [], sheetId = null;
    const draw = () => {
      if (!run.length) return;
      const sh = this.sheets[sheetId];
      let n = 0;
      for (const it of run) n = this.emit(it, R, U, n, sh);
      gl.bindTexture(gl.TEXTURE_2D, sh.t);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, n * FLOATS), gl.DYNAMIC_DRAW);
      if (run.some(it => it.o.rim && it.o.rim[3] > 0)) {
        // 테두리 굵기: 부위 그림 1254 기준 px (화면에서 약 2~3px 되게)
        const w = (run[0].o.rimW || 22) * sh.w / (run[0].rig.sheetSize || sh.w);
        gl.uniform2f(this.u.rimStep, w / sh.w, w / sh.h);
        gl.uniform1f(this.u.rimPass, 1);
        gl.drawArrays(gl.TRIANGLES, 0, n);
      }
      gl.uniform1f(this.u.rimPass, 0);
      gl.drawArrays(gl.TRIANGLES, 0, n);
      run = [];
    };
    for (const it of items) {
      if (it.rig.sheetId !== sheetId) { draw(); sheetId = it.rig.sheetId; }
      run.push(it);
    }
    draw();

    for (let i = 1; i < sizes.length; i++) gl.disableVertexAttribArray(i);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    if (cull) gl.enable(gl.CULL_FACE);
  }

  // 캐릭터 하나의 조각들을 꼭짓점으로 풀어 data에 씀. 돌려줌: 다음 꼭짓점 번호
  emit({ rig, pose, o }, R, U, n, sh) {
    const k = rig.height / rig.ref * (o.scale || 1);  // 만들기 그림 1px → 월드
    const fx = (o.facing || -1) === -1 ? 1 : -1;    // 원래 왼쪽을 봄 → 오른쪽 보면 좌우 뒤집기
    const solved = solve(rig, pose);
    const tint = o.tint || [1, 1, 1], rim = o.rim || [0, 0, 0, 0];
    const flash = Math.min(1, o.flash || 0), alpha = o.alpha ?? 1;
    const uw = rig.sheetSize || sh.w, uh = rig.sheetSize || sh.h;   // 조각 자리는 원본 크기 기준 px
    for (const name of pose.order || rig.order) {   // 팔을 머리 위로 들 때 등은 자세가 그리는 순서를 바꿈
      const p = rig.parts[name], m = solved[name];
      if (!m || m.hide) continue;
      const [rx, ry, rw, rh] = p.rect;
      const sc = p.sc || 1, rc = Math.cos(p.rot || 0), rs = Math.sin(p.rot || 0);
      // 조각 네 귀퉁이(조각 그림 px, 관절 기준) → 크기·쉬는 기울기 → 평면 → 월드
      const cs = [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]].map(([px, py]) => {
        const qx = (px - p.pivot[0]) * sc * (p.mx ? -1 : 1), qy = -(py - p.pivot[1]) * sc;
        const lx = rc * qx - rs * qy, ly = rs * qx + rc * qy;
        const wx = (m.a * lx + m.c * ly + m.tx) * k * fx, wy = (m.b * lx + m.d * ly + m.ty) * k;
        return [o.x + R[0] * wx + U[0] * wy, (o.y || 0) + R[1] * wx + U[1] * wy, o.z + R[2] * wx + U[2] * wy, px / uw, py / uh];
      });
      if (n + 6 > this.data.length / FLOATS) this.grow();
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const c = cs[i], j = n * FLOATS;
        this.data.set(c, j);
        this.data[j + 5] = flash; this.data[j + 6] = alpha * (m.alpha ?? 1); this.data[j + 7] = rim[3];
        this.data[j + 8] = tint[0]; this.data[j + 9] = tint[1]; this.data[j + 10] = tint[2];
        this.data[j + 11] = rim[0]; this.data[j + 12] = rim[1]; this.data[j + 13] = rim[2];
        n++;
      }
    }
    return n;
  }

  grow() { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
}

// 뼈대 풀기: 부모 → 자식 순서로 각 조각의 2x3 변환(평면, 만들기 그림 px, 원점 = 발밑 가운데)
// pose[name] = {a: 회전, x, y: 밀기(px), sx, sy: 늘이기}. pose.root = {x, y, a, sx, sy}
export function solve(rig, pose) {
  const out = {};
  const u = rig.ref / 512;                         // 동작의 밀기(px)는 512 기준 → 그림 크기에 맞춤
  const r0 = pose.root || {}, root = { ...r0, x: (r0.x || 0) * u, y: (r0.y || 0) * u };
  for (const name of rig.chain) {
    const p = rig.parts[name], q = pose[name] || {};
    // 쉬는 자세에서 관절 자리 (발밑 가운데 기준, y 위)
    const ax = p.at[0] - rig.ref / 2, ay = rig.footY * rig.ref - p.at[1];
    let base;
    if (p.parent) {
      const P = out[p.parent], pp = rig.parts[p.parent];
      const px = pp.at[0] - rig.ref / 2, py = rig.footY * rig.ref - pp.at[1];
      base = mul(P, translate(ax - px + (q.x || 0) * u, ay - py + (q.y || 0) * u));
    } else {
      base = mul(rootM(root), translate(ax + (q.x || 0) * u, ay + (q.y || 0) * u));
    }
    const m = mul(base, mul(rotate(q.a || 0), scale(q.sx ?? 1, q.sy ?? 1)));
    m.hide = q.hide; m.alpha = q.alpha;
    out[name] = m;
  }
  return out;
}

const translate = (x, y) => ({ a: 1, b: 0, c: 0, d: 1, tx: x, ty: y });
const rotate = t => { const c = Math.cos(t), s = Math.sin(t); return { a: c, b: s, c: -s, d: c, tx: 0, ty: 0 }; };
const scale = (x, y) => ({ a: x, b: 0, c: 0, d: y, tx: 0, ty: 0 });
const mul = (m, n) => ({
  a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b,
  c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d,
  tx: m.a * n.tx + m.c * n.ty + m.tx, ty: m.b * n.tx + m.d * n.ty + m.ty,
});
// 몸 전체: 발밑을 축으로 기울고(a) 늘고(sx, sy) 움직임(x, y)
const rootM = r => mul(translate(r.x || 0, r.y || 0), mul(rotate(r.a || 0), scale(r.sx ?? 1, r.sy ?? 1)));

function link(gl, vs, fs, attrs) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  attrs.forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('skeleton link');
  return p;
}
