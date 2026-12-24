import {bitmapOf} from './asset-queue.js';
const INLINE=/^(data:|\.\/assets\/x\/)/;   // 코드에 박힌 그림 (스토어 빌드에선 ./assets/x/ 파일로 빠짐: tools/split_art.mjs)
// 그림 캐릭터(빌보드): GPT로 그린 2D 캐릭터 그림을 3D 바닥 위에 세워 그린다.
// - 그림은 늘 카메라를 정면으로 봄(화면과 나란한 판). 발밑이 바닥 위치에 딱 붙음.
// - 움직임은 코드로: 통통 튀기(bob), 기울기(lean), 찌그러짐(squash), 맞으면 하얗게 번쩍(flash), 빙글(spin).
// - 주인공은 둘레에 빛 테두리(rim)를 둘러 어두운 바닥·좀비 떼 속에서도 잘 보이게.
// - 그리는 법: 프레임마다 add()로 모아 두고, 마지막에 flush() 한 번. 먼 것부터 그림(반투명 가장자리가 깨끗하게).
// - 그림이 아직 안 왔으면 add()가 false를 돌려줌 → render.js가 예전 상자 모양을 대신 그림.

// 그림마다: 파일, 발 위치(그림 안 비율), 원래 바라보는 쪽(-1 = 왼쪽)
// gen이 있으면 그림 파일 대신 코드로 그린 그림(효과용, ink-fx.js가 등록)
export const SPRITES = {
  hero:   { file: 'hero.png',   footY: 0.91, faces: -1 },
  zombie: { file: 'zombie.png', footY: 0.91, faces: -1 },
  // 동료(펫): 검객 곁에 둥둥 떠 다님. 그림은 progression.js PET_ART
  'pet-buddy': { file: '../pets/buddy.webp', footY: .5, faces: -1 },
  'pet-scrapper': { file: '../pets/scrapper.webp', footY: .5, faces: -1 },
  'pet-builder': { file: '../pets/builder.webp', footY: .5, faces: -1 },
  'pet-battery': { file: '../pets/battery.webp', footY: .5, faces: -1 },
};

// 효과 그림 등록 (먹물 방울·얼룩 등). gen: () => canvas
export function defineSprite(id, gen) { SPRITES[id] = { gen, footY: .5, faces: -1 }; }

// <ART21_25> tools/import_art_21_25.py 가 채움 — 손으로 고치지 않기
export const ART21_25 = {"s21-rock": "./assets/x/209be2af6b5a.webp", "s21-fire": "./assets/x/a714b01d76a2.webp", "s21-wisp": "./assets/x/416dd233ab0e.webp", "s21-web": "./assets/x/a8f530ab00ee.webp", "s21-ice": "./assets/x/db9960dd9f2a.webp", "s21-pebble": "./assets/x/a2e144fe9714.webp", "g22-lantern": "./assets/x/ae7941e3a0b7.webp", "g22-lanternCrack": "./assets/x/79c73918fe40.webp", "g22-plate": "./assets/x/83899867cf5b.webp", "g22-lava": "./assets/x/9980a775a965.webp", "g22-core": "./assets/x/f57df427e28e.webp", "g22-ring": "./assets/x/f23575d23c24.webp", "g22-iceArmor": "./assets/x/16dbb40ee00b.webp", "v23-fin": "./assets/x/fb79a2a56133.webp", "v23-horns": "./assets/x/2033a83cc830.webp", "v23-crack": "./assets/x/8e0d84288dcb.webp", "v23-crystal": "./assets/x/4d46d0b947e2.webp", "v23-pole": "./assets/x/3014ba06a37f.webp", "v23-bomb": "./assets/x/c535bd116792.webp", "v23-crestO": "./assets/x/2a91b49ffaad.webp", "v23-crestT": "./assets/x/40f3abbbce4d.webp", "v23-crestP": "./assets/x/94ec799ffbf1.webp", "v23-crestY": "./assets/x/5e95b0a281c1.webp", "v23-shieldBroken": "./assets/x/e89fdca96d63.webp", "v23-shieldBits": "./assets/x/22cf7d9eebf9.webp", "m24-mound": "./assets/x/4e45adbd1052.webp", "m24-rise": "./assets/x/704d49285ee8.webp", "m24-crack": "./assets/x/020e614e749f.webp", "m24-clod": "./assets/x/f8b1785e78f4.webp", "m24-burst": "./assets/x/e2442d8082af.webp", "n25-fly": "./assets/x/7fd62ca788b9.webp", "n25-ground": "./assets/x/a76ba5fb154f.webp", "n25-wrap": "./assets/x/02f9157637d9.webp", "n25-bits": "./assets/x/de9145934b56.webp"};
// </ART21_25>
// GPT 그림(21~25번)이 들어와 있으면 코드 그림 id 를 그 그림으로 바꿈. 없으면 그대로(false). extra: footY 등
export function useArt(id, key, extra = {}) {
  const f = ART21_25[key]; if (!f) return false;
  SPRITES[id] = { file: f, footY: SPRITES[id]?.footY ?? .5, faces: -1, lazy: true, ...extra }; return true;
}

const VS = `
attribute vec2 corner;
uniform mat4 vp;
uniform vec3 foot;      // 발 위치(월드)
uniform vec3 right;     // 카메라 오른쪽(월드)
uniform vec3 up;        // 카메라 위쪽(월드)
uniform vec2 size;      // 그림 폭·높이(월드)
uniform float footY;    // 그림 안 발 높이(0=위, 1=아래)
uniform float lean;     // 위쪽이 옆으로 기우는 정도
uniform float rot;      // 빙글 돌기(라디안)
uniform float flip;     // 1 또는 -1 (좌우 뒤집기)
varying vec2 uv;
void main(){
  uv = vec2(flip > 0. ? corner.x : 1. - corner.x, 1. - corner.y);
  vec2 p = vec2((corner.x - .5) * size.x, (corner.y - (1. - footY)) * size.y);
  p.x += lean * max(p.y, 0.);
  float c = cos(rot), s = sin(rot);
  vec2 mid = vec2(0., size.y * (footY - .5));
  if (rot != 0.) { p -= mid; p = vec2(c * p.x - s * p.y, s * p.x + c * p.y); p += mid; }
  vec3 w = foot + right * p.x + up * p.y;
  gl_Position = vp * vec4(w, 1.);
}`;

const FS = `
precision mediump float;
uniform sampler2D tex;
uniform float flash;    // 0..1 하얗게
uniform vec3 tint;      // 곱하는 색(1,1,1 = 그대로)
uniform vec4 rim;       // 빛 테두리 색 + 세기
uniform float rimW;     // 테두리 두께(그림 비율)
uniform float alpha;
varying vec2 uv;
void main(){
  vec4 c = texture2D(tex, uv);
  vec3 col = c.rgb * tint;
  col = mix(col, vec3(1.), flash);
  float a = c.a;
  if (rim.a > 0.) {
    float o = 0.;
    for (int i = 0; i < 8; i++) {
      float t = float(i) * .785398;
      o = max(o, texture2D(tex, uv + vec2(cos(t), sin(t)) * rimW).a);
    }
    float edge = clamp(o - a, 0., 1.) * rim.a;
    col = mix(rim.rgb, col, a / max(a + edge, .001));
    a = max(a, edge);
  }
  if (a < .02) discard;
  gl_FragColor = vec4(col, a * alpha);
}`;

const UNIFORMS = ['vp', 'foot', 'right', 'up', 'size', 'footY', 'lean', 'rot', 'flip',
  'tex', 'flash', 'tint', 'rim', 'rimW', 'alpha'];

export class SpriteBatch {
  constructor(gl, base = 'assets/chars/') {
    this.gl = gl;
    this.base = base;
    this.tex = {};
    this.list = [];
    this.ok = false;
    try {
      this.prog = link(gl, VS, FS);
      this.u = Object.fromEntries(UNIFORMS.map(n => [n, gl.getUniformLocation(this.prog, n)]));
      this.buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
      for (const id of Object.keys(SPRITES)) if (!SPRITES[id].lazy) this.load(id);   // lazy: 쓸 때 처음 받음 (지역 둘레 그림 등 — 휴대폰 그림 메모리 아끼기)
      this.ok = true;
    } catch (e) {
      this.err = String(e.message || e);
    }
  }

  load(id) {
    const gl = this.gl, slot = this.tex[id] = { t: null }, def = SPRITES[id];
    const upload = img => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      const pot = n => (n & (n - 1)) === 0, mip = pot(img.width) && pot(img.height);   // 2의 거듭제곱이 아니면 밉맵 없이 (안 그러면 검은 네모)
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      slot.t = t;
    };
    // 그림 하나가 실패해도(휴대폰 메모리 부족 등) 나머지 그림은 계속 그려지게 함
    // crop: [x, y, w, h] — 여러 그림을 한 파일에 묶어 둔 경우 그 칸만 잘라 씀 (예: 돌파길 성문)
    const cut = img => { if (!def.crop || typeof document === 'undefined') return img; const [x, y, w, h] = def.crop, c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h); return c; };
    const safe = img => { try { upload(cut(img)); } catch (e) { slot.failed = true; console.warn('sprite', id, e); } };
    if (def.gen) { if (typeof document !== 'undefined') try { safe(def.gen()); } catch (e) { slot.failed = true; console.warn('sprite', id, e); } return; }
    if (typeof Image === 'undefined') return;
    if (def.crop && !INLINE.test(def.file) && typeof createImageBitmap === 'function') { const [x, y, w, h] = def.crop; bitmapOf(this.base + def.file).then(b => createImageBitmap(b, x, y, w, h, { premultiplyAlpha: 'none' })).then(b => { try { upload(b); } catch (e) { slot.failed = true; console.warn('sprite', id, e); } }, () => { slot.failed = true; }); return; }
    const img = new Image();
    // 2026-12-06 그림을 그 자리에서 풀면 판 시작 때 0.2초 멈춤 → 풀기는 따로(decode), 잘라 쓰는 그림은 createImageBitmap으로 자름
    img.onload = () => { const done = def.crop ? (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => img) : (typeof createImageBitmap==='function'?createImageBitmap(img,{premultiplyAlpha:'none'}).catch(()=>img):Promise.resolve(img)); done.then(img => { if (def.crop && typeof createImageBitmap === 'function') { const [x, y, w, h] = def.crop; createImageBitmap(img, x, y, w, h, { premultiplyAlpha: 'none' }).then(b => { try { upload(b); } catch (e) { slot.failed = true; console.warn('sprite', id, e); } }, () => safe(img)); } else safe(img); }); };
    img.onerror = () => { slot.failed = true; };
    img.src = INLINE.test(def.file) ? def.file : this.base + def.file;
  }

  ready(id) {
    if (!this.ok) return false;
    if (!this.tex[id] && SPRITES[id]) this.load(id);   // 나중에 등록된 효과 그림
    return !!this.tex[id]?.t;
  }

  // 한 캐릭터 그리기 예약. o: {x,y,z,h(키), facing(+1 오른쪽/-1 왼쪽), lean, sx, sy, rot, flash, tint, rim, alpha,
  //   flat(바닥에 눕힘), glow(빛처럼 더해 그림), top(맨 위)}
  add(id, o) {
    if (!this.ready(id)) return false;
    this.list.push({ id, ...o });
    return true;
  }

  // 모아 둔 것을 한꺼번에 그림. view: lookAt 행렬(카메라 방향을 꺼내 씀)
  // pick이 있으면 고른 것만 그리고 나머지는 남겨 둠 (바닥 얼룩을 캐릭터보다 먼저 그리려고)
  flush(vp, view, pick) {
    const items = pick ? this.list.filter(pick) : this.list;
    this.list = pick ? this.list.filter(s => !pick(s)) : [];
    if (!items.length || !this.ok) return;
    const gl = this.gl, u = this.u;
    const right = [view[0], view[4], view[8]], up = [view[1], view[5], view[9]], back = [view[2], view[6], view[10]];
    // 먼 것부터 (카메라 뒤쪽 방향으로 더 멀리 있는 것 먼저)
    for (const s of items) s.depth = s.x * back[0] + s.z * back[2];
    // 순서: 바닥에 눕힌 것 → 서 있는 것(먼 것부터) → 빛 → 맨 위(주인공: 좀비 떼에 묻히지 않게)
    const layer = s => s.top ? 3 + (s.topOrder || 0) : s.glow ? 2 : s.flat ? 0 : 1;   // topOrder: 머리 위 체력바 (바탕 → 줄 → 숫자)
    items.sort((a, b) => layer(a) - layer(b) || a.depth - b.depth);

    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(u.vp, false, vp);
    gl.uniform3fv(u.right, right);
    gl.uniform3fv(u.up, up);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.tex, 0);
    const cull = gl.isEnabled(gl.CULL_FACE);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    let bound = null, flatNow = false, glowNow = false, overNow = false;
    const depthOn = gl.isEnabled(gl.DEPTH_TEST);
    for (const s of items) {
      const def = SPRITES[s.id];
      // over: 앞 캐릭터에 가리지 않고 맨 위에 (머리 위 체력바)
      if (!!s.over !== overNow) { overNow = !!s.over; if (depthOn) overNow ? gl.disable(gl.DEPTH_TEST) : gl.enable(gl.DEPTH_TEST); }
      if (!!s.flat !== flatNow) {
        flatNow = !!s.flat;
        gl.uniform3fv(u.right, flatNow ? [1, 0, 0] : right);
        gl.uniform3fv(u.up, flatNow ? [0, 0, -1] : up);
      }
      if (!!s.glow !== glowNow) {
        glowNow = !!s.glow;
        gl.blendFunc(gl.SRC_ALPHA, glowNow ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      }
      if (bound !== s.id) { gl.bindTexture(gl.TEXTURE_2D, this.tex[s.id].t); bound = s.id; }
      const h = s.h * (s.sy ?? 1), w = s.h * (s.sx ?? 1);
      gl.uniform3f(u.foot, s.x, s.y || 0, s.z);
      gl.uniform2f(u.size, w, h);
      gl.uniform1f(u.footY, def.footY);
      gl.uniform1f(u.lean, s.lean || 0);
      gl.uniform1f(u.rot, s.rot || 0);
      gl.uniform1f(u.flip, (s.facing || -1) === def.faces ? 1 : -1);
      gl.uniform1f(u.flash, Math.min(1, s.flash || 0));
      const t = s.tint || [1, 1, 1];
      gl.uniform3f(u.tint, t[0], t[1], t[2]);
      const r = s.rim || [0, 0, 0, 0];
      gl.uniform4f(u.rim, r[0], r[1], r[2], r[3]);
      gl.uniform1f(u.rimW, s.rimW ?? .006);
      gl.uniform1f(u.alpha, s.alpha ?? 1);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    if (depthOn) gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    if (cull) gl.enable(gl.CULL_FACE);
  }
}

// 좌우 바라보는 쪽: 화면 오른쪽으로 갈 때 +1. 작게 흔들릴 땐 예전 방향 유지(깜빡임 방지)
export function facingOf(prev, angle, view) {
  const dx = Math.sin(angle) * view[0] + Math.cos(angle) * view[8];
  if (dx > .18) return 1;
  if (dx < -.18) return -1;
  return prev || -1;
}

function link(gl, vs, fs) {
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
  gl.bindAttribLocation(p, 0, 'corner');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('sprite link');
  return p;
}
