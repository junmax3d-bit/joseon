// 테마 바닥 그림: 지역마다 다른 바닥 질감(이어 붙인 타일) + 가운데 큰 문양. render.js가 바닥 상자 바로 위에 그린다.
// - 그림: assets/floors/floor-1..5.webp (1024 정사각, 이음새 없는 타일), assets/floors/center-marks.webp (문양 5개 가로 한 줄)
// - 그림이 아직 없거나 못 불러오면 아무것도 안 그림 → 예전 바닥(render.js 셰이더 무늬)이 그대로 보임
// - 가장자리 경고 띠는 예전 바닥 것이 보이게 안쪽만 덮음. 깊이는 쓰지 않음(바닥에 붙은 표시들이 예전처럼 보이게)
// - 그리는 횟수: 프레임마다 2번(타일 1 + 문양 1). 성능 모드여도 그대로 (가벼움)

// sat: 색 진하기(1=그림 그대로, 0=흑백) · con: 명암 차이(1=그대로, 낮을수록 평평) · mid: 명암을 모으는 밝기
// → 바닥이 검객·적보다 튀지 않게 색과 명암을 눌러 둠 (11-24 '바닥이 너무 튀어서 캐릭터가 안 보임')
// 바깥 땅: 넓이(반), 높이, 바닥보다 어둡게(gain)·색 빼기(sat), 무늬 크기 배율
export const OUTER={half:70,y:0,gain:.55,sat:.6,tileK:1.15};
export const FLOOR={tile:5.2,mark:4.6,y:.171,halfX:10.4,halfZ:8.4,inner:1,fade:.02,gain:.9,sat:.75,con:.8,mid:.3,markAlpha:.55};

const VS=`attribute vec2 pos;uniform mat4 vp;uniform vec3 rect;varying vec2 w;void main(){w=pos*rect.xy;gl_Position=vp*vec4(w.x,rect.z,w.y,1.);}`;
const FS=`precision mediump float;uniform sampler2D tex;uniform float mode;uniform float tile;uniform vec2 hsz;uniform float inner;uniform float fade;uniform float gain;uniform float sat;uniform float con;uniform float mid;uniform vec4 cell;uniform float alpha;varying vec2 w;
vec3 calm(vec3 c){float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);return mix(vec3(mid),c,con)*gain;}
void main(){
 if(mode<.5){vec3 c=calm(texture2D(tex,w/tile).rgb);float e=max(abs(w.x)/hsz.x,abs(w.y)/hsz.y);float a=1.-smoothstep(inner-fade,inner,e);c*=.86+.14*(1.-smoothstep(.45,1.,e));gl_FragColor=vec4(c,a);}
 else{vec2 uv=w/tile*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)discard;vec4 c=texture2D(tex,vec2(cell.x+uv.x*cell.z,uv.y));gl_FragColor=vec4(calm(c.rgb),c.a*alpha);}
}`;

export class FloorTex{
  constructor(gl,base='assets/floors/'){
    this.gl=gl;this.base=base;this.tiles=new Map();this.marks=null;this.ok=false;
    try{
      const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
      const p=this.prog=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(p,0,'pos');gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('floor link');
      this.u=Object.fromEntries(['vp','rect','tex','mode','tile','hsz','inner','fade','gain','sat','con','mid','cell','alpha'].map(n=>[n,gl.getUniformLocation(p,n)]));
      this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);
      this.ok=true;
    }catch(e){this.ok=false;this.err=String(e.message||e);}
  }
  // 그림 한 장 불러오기 (한 번만). 다 오면 텍스처로 올림
  load(name,repeat){
    const gl=this.gl,slot={tex:null};
    if(typeof Image==='undefined')return slot;
    const img=new Image();img.onload=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      const pot=n=>(n&(n-1))===0,mip=pot(img.width)&&pot(img.height);
      if(mip)gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      const wrap=repeat&&mip?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);slot.tex=t;};
    img.onerror=()=>{slot.failed=true;};img.src=this.base+name;return slot;
  }
  tileFor(id){if(!this.tiles.has(id))this.tiles.set(id,this.load(`floor-${id+1}.webp`,true));return this.tiles.get(id).tex;}
  // 다른 지역 바닥을 미리 불러 두기 (방 문을 지나며 바뀔 때 늦게 뜨지 않게)
  prepare(ids){if(this.ok)for(const id of ids)this.tileFor(id);}

  // 맵 바깥 땅: 지역 바닥 그림을 어둡게 넓게 깖 (예전 회색 3D 땅 대신). 바닥 상자보다 먼저, 낮게(y=0) 그림
  drawOuter(vp,themeId){
    if(!this.ok)return false;
    const tex=this.tileFor(themeId);if(!tex)return false;
    const gl=this.gl,u=this.u,F=FLOOR,O=OUTER;
    gl.useProgram(this.prog);gl.uniformMatrix4fv(u.vp,false,vp);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
    gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.tex,0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1f(u.mode,0);gl.uniform3f(u.rect,O.half,O.half,O.y);gl.uniform1f(u.tile,F.tile*O.tileK);gl.uniform2f(u.hsz,O.half*4,O.half*4);
    gl.uniform1f(u.inner,2);gl.uniform1f(u.fade,.01);gl.uniform1f(u.gain,O.gain);gl.uniform1f(u.sat,O.sat);gl.uniform1f(u.con,F.con);gl.uniform1f(u.mid,F.mid);gl.drawArrays(gl.TRIANGLES,0,6);
    return true;
  }
  // 바닥 상자를 그린 직후 부름. 그렸으면 true (render.js는 다음 draw에서 메시를 다시 묶어야 함)
  draw(vp,themeId,xs=1,zs=1){
    if(!this.ok)return false;
    const tex=this.tileFor(themeId);if(!tex)return false;
    const gl=this.gl,u=this.u,F=FLOOR;
    gl.useProgram(this.prog);gl.uniformMatrix4fv(u.vp,false,vp);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
    gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.tex,0);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    // 1) 타일
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1f(u.mode,0);gl.uniform3f(u.rect,F.halfX*xs,F.halfZ*zs,F.y);gl.uniform1f(u.tile,F.tile);gl.uniform2f(u.hsz,F.halfX*xs,F.halfZ*zs);
    gl.uniform1f(u.inner,F.inner);gl.uniform1f(u.fade,F.fade);gl.uniform1f(u.gain,F.gain);gl.uniform1f(u.sat,F.sat);gl.uniform1f(u.con,F.con);gl.uniform1f(u.mid,F.mid);gl.drawArrays(gl.TRIANGLES,0,6);
    // 2) 가운데 문양 (있을 때만)
    this.marks??=this.load('center-marks.webp',false);
    if(this.marks.tex){gl.bindTexture(gl.TEXTURE_2D,this.marks.tex);gl.uniform1f(u.mode,1);const r=F.mark*Math.min(xs,zs);gl.uniform3f(u.rect,r,r,F.y+.0005);gl.uniform1f(u.tile,r);gl.uniform4f(u.cell,themeId/5,0,1/5,1);gl.uniform1f(u.alpha,F.markAlpha);gl.drawArrays(gl.TRIANGLES,0,6);}
    gl.depthMask(true);gl.disable(gl.BLEND);
    return true;
  }
}
