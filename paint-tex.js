// 도색 무늬 그림(GPT 지시서 32): assets/paints/pattern-<도색>.webp (256 정사각)
// render.js가 주인공 검객의 도색된 갑옷 면에 이 그림을 입힌다 (셰이더에서 3방향 투영, UV 필요 없음).
// - 그림을 아직 못 불러왔으면 null → 색만 바뀐 갑옷으로 그려짐 (깨지지 않음)
// - 이음새가 안 맞는 그림도 있어서 '거울 반복'으로 붙임 → 이음새가 안 보임
import {PAINT_LOOK} from './paint-look.js';

const cache=new WeakMap(); // GL 화면마다 따로 (로비 미리보기·게임 화면)

function load(gl,id){
  const slot={tex:null};
  if(typeof Image==='undefined')return slot;
  const img=new Image();
  img.onload=()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
    gl.activeTexture(gl.TEXTURE0);slot.tex=t;};
  img.src='assets/paints/pattern-'+id+'.webp';
  return slot;
}

// 이 GL 화면에서 도색 무늬 6장을 미리 불러 둠 (작아서 한꺼번에)
export function preloadPatterns(gl){
  if(cache.has(gl))return cache.get(gl);
  const m={};for(const id of Object.keys(PAINT_LOOK))m[id]=load(gl,id);
  cache.set(gl,m);return m;
}

// 다 불러온 무늬 텍스처 (아직이면 null)
export function patternTex(gl,id){return preloadPatterns(gl)[id]?.tex||null;}
