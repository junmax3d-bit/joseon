import {bitmapOf} from './asset-queue.js';
import { ROAD } from './road.js';
// 테마 바닥 그림: 지역마다 다른 바닥 질감(이어 붙인 타일) + 가운데 큰 문양. render.js가 바닥 상자 바로 위에 그린다.
// - 그림: assets/floors/floor-1..5.webp (1024 정사각, 이음새 없는 타일), assets/floors/center-marks.webp (문양 5개 가로 한 줄)
// - 그림이 아직 없거나 못 불러오면 아무것도 안 그림 → 예전 바닥(render.js 셰이더 무늬)이 그대로 보임
// - 가장자리 경고 띠는 예전 바닥 것이 보이게 안쪽만 덮음. 깊이는 쓰지 않음(바닥에 붙은 표시들이 예전처럼 보이게)
// - 그리는 횟수: 프레임마다 2번(타일 1 + 문양 1). 성능 모드여도 그대로 (가벼움)

// sat: 색 진하기(1=그림 그대로, 0=흑백) · con: 명암 차이(1=그대로, 낮을수록 평평) · mid: 명암을 모으는 밝기
// → 바닥이 검객·적보다 튀지 않게 색과 명암을 눌러 둠 (11-24 '바닥이 너무 튀어서 캐릭터가 안 보임')
// 바깥 땅: 넓이(반), 높이, 바닥보다 어둡게(gain)·색 빼기(sat), 무늬 크기 배율
export const OUTER={half:70,y:0,gain:.55,sat:.6,tileK:1.15};
// 돌파길: 길 바닥을 마당 위아래로 이만큼 더 깔아 둠 (성문 너머로 길이 이어져 보이게)
export const ROAD_FLOOR_EXTRA=24;
export const FLOOR={tile:5.2,mark:4.6,y:.171,halfX:10.4,halfZ:8.4,inner:1,fade:.02,gain:.9,sat:.75,con:.8,mid:.3,markAlpha:.55};

const VS=`attribute vec2 pos;uniform mat4 vp;uniform vec3 rect;varying vec2 w;void main(){w=pos*rect.xy;gl_Position=vp*vec4(w.x,rect.z,w.y,1.);}`;
const FS=`precision mediump float;uniform sampler2D tex;uniform float mode;uniform float tile;uniform vec2 hsz;uniform float inner;uniform float fade;uniform float gain;uniform float sat;uniform float con;uniform float mid;uniform vec4 cell;uniform float alpha;uniform vec2 off;varying vec2 w;
vec3 calm(vec3 c){float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);return mix(vec3(mid),c,con)*gain;}
void main(){
 if(mode<.5){vec3 c=calm(texture2D(tex,(w+off)/tile).rgb);float e=max(abs(w.x)/hsz.x,abs(w.y)/hsz.y);float a=1.-smoothstep(inner-fade,inner,e);c*=.86+.14*(1.-smoothstep(.45,1.,e));gl_FragColor=vec4(c,a);}
 else if(mode>1.5){vec2 uv=vec2(.5-w.y/(2.*hsz.y),(w.x+off.x)/(2.*hsz.y*tile));vec3 c=calm(texture2D(tex,uv).rgb);gl_FragColor=vec4(c,1.);}
 else{vec2 uv=w/tile*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)discard;vec4 c=texture2D(tex,vec2(cell.x+uv.x*cell.z,uv.y));gl_FragColor=vec4(calm(c.rgb),c.a*alpha);}
}`;

export class FloorTex{
  constructor(gl,base='assets/floors/'){
    this.gl=gl;this.base=base;this.tiles=new Map();this.marks=null;this.ok=false;
    try{
      const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
      const p=this.prog=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(p,0,'pos');gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('floor link');
      this.u=Object.fromEntries(['vp','rect','tex','mode','tile','hsz','inner','fade','gain','sat','con','mid','cell','alpha','off'].map(n=>[n,gl.getUniformLocation(p,n)]));
      this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);
      this.ok=true;
    }catch(e){this.ok=false;this.err=String(e.message||e);}
  }
  // 그림 한 장 불러오기 (한 번만). 다 오면 텍스처로 올림
  load(name,repeat){
    const gl=this.gl,slot={tex:null};
    if(typeof Image==='undefined')return slot;
    const img=new Image();img.onload=()=>(typeof createImageBitmap==='function'?createImageBitmap(img,{premultiplyAlpha:'none'}).catch(()=>img):Promise.resolve(img)).then(img=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      const pot=n=>(n&(n-1))===0,mip=pot(img.width)&&pot(img.height);
      if(mip)gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      const wrap=repeat&&mip?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);slot.tex=t;});
    img.onerror=()=>{slot.failed=true;};img.src=this.base+name;return slot;
  }
  // 돌파길 길바닥 (GPT 34번): 가로 = 길 너비 한 장, 세로로만 이어 붙임. ROAD.floors 에 지역 번호가 있을 때만 불러옴
  roadFor(id){if(!ROAD.floors.includes(id+1))return null;const k='road'+id;if(!this.tiles.has(k))this.tiles.set(k,this.loadRoad(id));return this.tiles.get(k).tex;}
  // 묶음 그림(ROAD.atlas)에서 지역 칸만 잘라 올림. 한 번만 받음
  warmRoad(){if(typeof document!=='undefined')this.roadImg??=bitmapOf(this.base+ROAD.atlas.file);}
  loadRoad(id){const gl=this.gl,slot={tex:null},A=ROAD.atlas;if(typeof Image==='undefined'||typeof document==='undefined')return slot;
    this.roadImg??=bitmapOf(this.base+A.file);
    // 2026-12-06 큰 묶음 그림을 2D 캔버스에 그려 올리면 판 시작 때 GPU가 0.3초 멈춤 → 잘라 줄이기를 따로 하는 createImageBitmap으로 (안 되면 옛 방식)
    const cut=img=>{const sx=(id%3)*A.w,sy=Math.floor(id/3)*A.h;if(typeof createImageBitmap==='function')return createImageBitmap(img,sx,sy,A.w,A.h,{resizeWidth:1024,resizeHeight:2048,resizeQuality:'high',premultiplyAlpha:'none'}).catch(()=>null).then(b=>b||cut2(img,sx,sy));return cut2(img,sx,sy);};
    const cut2=(img,sx,sy)=>{const c=document.createElement('canvas');c.width=1024;c.height=2048;c.getContext('2d').drawImage(img,sx,sy,A.w,A.h,0,0,1024,2048);return c;};
    this.roadImg.then(cut).then(c=>{
      const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);slot.tex=t;}).catch(()=>{slot.failed=true;});
    return slot;}
  tileFor(id){if(!this.tiles.has(id))this.tiles.set(id,this.load(`floor-${id+1}.webp`,true));return this.tiles.get(id).tex;}
  // 다른 지역 바닥을 미리 불러 두기 (방 문을 지나며 바뀔 때 늦게 뜨지 않게)
  prepare(ids){if(this.ok)for(const id of ids)this.tileFor(id);}

  // 맵 바깥 땅: 지역 바닥 그림을 어둡게 넓게 깖 (예전 회색 3D 땅 대신). 바닥 상자보다 먼저, 낮게(y=0) 그림
  drawOuter(vp,themeId,road=false){
    if(!this.ok)return false;
    if(road&&ROAD.floors.includes(themeId+1)&&!this.roadFor(themeId))return false;
    const tex=this.tileFor(themeId);if(!tex)return false;
    const gl=this.gl,u=this.u,F=FLOOR,O=OUTER;
    gl.useProgram(this.prog);gl.uniformMatrix4fv(u.vp,false,vp);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
    gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.tex,0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1f(u.mode,0);gl.uniform3f(u.rect,O.half,O.half,O.y);gl.uniform1f(u.tile,F.tile*O.tileK);gl.uniform2f(u.off,this.off||0,0);gl.uniform2f(u.hsz,O.half*4,O.half*4);
    gl.uniform1f(u.inner,2);gl.uniform1f(u.fade,.01);gl.uniform1f(u.gain,O.gain);gl.uniform1f(u.sat,O.sat);gl.uniform1f(u.con,F.con);gl.uniform1f(u.mid,F.mid);gl.drawArrays(gl.TRIANGLES,0,6);
    return true;
  }
  // 바닥 상자를 그린 직후 부름. 그렸으면 true (render.js는 다음 draw에서 메시를 다시 묶어야 함)
  draw(vp,themeId,xs=1,zs=1,road=null){/* 돌파길(road.js): road = 바닥 무늬 밀기 값(구간을 넘을 때마다 바뀜). 길을 앞뒤로 길게 깔고 가운데 문양은 안 그림 */
    const R=road!=null;this.off=R?road:0;
    if(!this.ok)return false;
    const tex=this.tileFor(themeId);if(!tex)return false;
    const gl=this.gl,u=this.u,F=FLOOR;
    gl.useProgram(this.prog);gl.uniformMatrix4fv(u.vp,false,vp);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
    gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.tex,0);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    // 1) 타일 (돌파길에 길바닥 그림이 있으면 그걸로)
    const rt=R?this.roadFor(themeId):null;
    // 길바닥 그림을 아직 받는 중이면 옛 네모 바닥을 먼저 보여 주지 않음 (12-03 '이전 맵 그림이 먼저 보였다가 바뀜')
    if(R&&!rt&&ROAD.floors.includes(themeId+1)&&!this.tiles.get('road'+themeId)?.failed){gl.depthMask(true);gl.disable(gl.BLEND);return false;}
    if(rt){const HX=F.halfX*xs+ROAD_FLOOR_EXTRA,HZ=ROAD.floorHalf*zs;gl.bindTexture(gl.TEXTURE_2D,rt);gl.uniform1f(u.mode,2);gl.uniform1f(u.tile,ROAD.atlas.h/ROAD.atlas.w);gl.uniform2f(u.off,this.off,0);gl.uniform3f(u.rect,HX,HZ,F.y);gl.uniform2f(u.hsz,HX,HZ);gl.uniform1f(u.gain,F.gain);gl.uniform1f(u.sat,F.sat);gl.uniform1f(u.con,F.con);gl.uniform1f(u.mid,F.mid);gl.drawArrays(gl.TRIANGLES,0,6);}
    else{
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1f(u.mode,0);const HX=F.halfX*xs+(R?ROAD_FLOOR_EXTRA:0);gl.uniform2f(u.off,this.off,0);gl.uniform3f(u.rect,HX,F.halfZ*zs,F.y);gl.uniform1f(u.tile,F.tile);gl.uniform2f(u.hsz,HX,F.halfZ*zs);
    gl.uniform1f(u.inner,F.inner);gl.uniform1f(u.fade,F.fade);gl.uniform1f(u.gain,F.gain);gl.uniform1f(u.sat,F.sat);gl.uniform1f(u.con,F.con);gl.uniform1f(u.mid,F.mid);gl.drawArrays(gl.TRIANGLES,0,6);
    }
    // 2) 가운데 문양 (있을 때만)
    this.marks??=this.load('center-marks.webp',false);
    if(this.marks.tex&&!R){gl.bindTexture(gl.TEXTURE_2D,this.marks.tex);gl.uniform1f(u.mode,1);const r=F.mark*Math.min(xs,zs);gl.uniform3f(u.rect,r,r,F.y+.0005);gl.uniform1f(u.tile,r);gl.uniform4f(u.cell,themeId/5,0,1/5,1);gl.uniform1f(u.alpha,F.markAlpha);gl.drawArrays(gl.TRIANGLES,0,6);}
    gl.depthMask(true);gl.disable(gl.BLEND);
    return true;
  }
}
