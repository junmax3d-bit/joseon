import {themeIndex} from './campaign-index.js';
import {laterFetch} from './asset-queue.js';
// Original soundtrack player: sample-accurate loops and click-free scene transitions.
export class Music {
 constructor(){this.mobile=(globalThis.navigator?.maxTouchPoints||0)>0;this.context=null;this.scene='lobby';this.current=null;this.buffers=new Map();this.pending=new Map();this.downloads=new Map();this.fresh=new Set();this.serial=0;this.ducked=false;this.hidden=false;this.volume=.32;this.enabled=true;this.failed=false;try{const p=JSON.parse(localStorage.getItem('rivet-audio-v1'));if(p){this.volume=Number.isFinite(p.volume)?Math.max(0,Math.min(1,p.volume)):.32;this.enabled=p.enabled!==false;}}catch{} }
 save(){try{localStorage.setItem('rivet-audio-v1',JSON.stringify({volume:this.volume,enabled:this.enabled}));}catch{} }
 async unlock(){try{if(!this.context){const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)return;this.context=new Context();this.master=this.context.createGain();this.master.gain.value=this.target();this.master.connect(this.context.destination);}if(this.context.state==='suspended')await this.context.resume();if(!this.current&&this.enabled&&!this.hidden)await this.play(this.scene);}catch{this.failed=true;}}
 accentDuck(seconds=.7){this.accentUntil=Math.max(this.accentUntil||0,Date.now()+seconds*1000);clearTimeout(this.accentTimer);this.mix();this.accentTimer=setTimeout(()=>this.mix(),Math.max(0,this.accentUntil-Date.now())+20);}
 target(){return this.enabled&&!this.hidden?this.volume*(this.ducked?.28:1)*(Date.now()<(this.accentUntil||0)?.65:1):0;}
 mix(){if(!this.context)return;const t=this.context.currentTime;this.master.gain.cancelScheduledValues(t);this.master.gain.setTargetAtTime(this.target(),t,.12);}
 setVolume(v){this.volume=Math.max(0,Math.min(1,Number(v)||0));this.save();this.mix();}
 setEnabled(v){this.enabled=!!v;this.save();this.mix();if(v)this.unlock();}
 duck(v){this.ducked=v;this.mix();}
 visibility(v){this.hidden=v;this.mix();if(!v)this.unlock();}
 sceneFor(stage){return ['theme-harbor','theme-forge','theme-power','theme-cooling','theme-reactor'][themeIndex(Math.max(0,Number(stage)||0))];}
 prefetch(key){if(this.downloads.has(key))return this.downloads.get(key);const task=this.newList().then(list=>{const fresh=list.includes(key);if(fresh)this.fresh.add(key);else this.fresh.delete(key);return laterFetch(`./assets/music/${key}${fresh?'.mp3':'.m4a'}`,2);}).then(r=>{if(!r.ok)throw Error('music');return r.arrayBuffer();});this.downloads.set(key,task);while(this.downloads.size>3)this.downloads.delete(this.downloads.keys().next().value);task.catch(()=>this.downloads.delete(key));return task;}
 // 곡 파일이 있는지 미리 알아 둠 (없는 곡으로 바꾸면 음악이 끊기니까)
 // 새로 만든 곡 목록(assets/music/new.json). 없으면 옛 곡만 씀
 newList(){return this.list??=fetch('./assets/music/new.json').then(r=>r.ok?r.json():[]).then(v=>Array.isArray(v)?v:[]).catch(()=>[]);}
 probe(key){this.ok??=new Set();this.newList().then(list=>{if(list.includes(key))this.ok.add(key);});}
 has(key){return !!this.ok?.has(key);}
 prepare(keys){for(const key of keys){const task=this.context&&!this.mobile?this.load(key):this.prefetch(key);task.catch(()=>{});}}
 fadeCurrent(){if(!this.current)return;const old=this.current,t=this.context.currentTime;this.current=null;old.gain.gain.cancelScheduledValues(t);old.gain.gain.setValueAtTime(old.gain.gain.value,t);old.gain.gain.linearRampToValueAtTime(0,t+.12);old.node.stop(t+.15);old.node.onended=()=>{old.node.disconnect();old.gain.disconnect();};}
 setScene(key){if(key!==this.scene){++this.serial;this.fadeCurrent();}this.scene=key;this.ducked=false;this.mix();if(this.context&&this.enabled)this.play(key);}
 async load(key){if(this.buffers.has(key))return this.buffers.get(key);if(this.pending.has(key))return this.pending.get(key);const task=(async()=>{const [bytes,score]=await Promise.all([this.prefetch(key),this.score??=(fetch('./assets/music/score.json').then(r=>{if(!r.ok)throw Error('score');return r.json();}))]);const fresh=this.fresh.has(key);if(!fresh&&!score[key])throw Error('music');const buffer=await this.context.decodeAudioData(bytes.slice(0));const data=fresh?{buffer,blend:true,...measureTrack(buffer)}:{buffer,end:Math.min(buffer.duration,score[key].loopEnd)};this.buffers.set(key,data);while(this.buffers.size>(this.mobile?1:3))this.buffers.delete(this.buffers.keys().next().value);return data;})();this.pending.set(key,task);try{return await task;}finally{this.pending.delete(key);}}
 async play(key){if(this.current?.key===key)return;const serial=++this.serial;try{const data=this.buffers.get(key)||await this.load(key);if(serial!==this.serial||key!==this.scene)return;const t=this.context.currentTime,old=this.current;if(data.blend)this.current=this.blendLoop(key,data,t);else{const node=this.context.createBufferSource(),gain=this.context.createGain();node.buffer=data.buffer;node.loop=true;node.loopStart=0;node.loopEnd=data.end;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.8,t+.12);node.connect(gain);gain.connect(this.master);node.start(t);this.current={key,node,gain};}if(old){old.gain.gain.cancelScheduledValues(t);old.gain.gain.setValueAtTime(old.gain.gain.value,t);old.gain.gain.linearRampToValueAtTime(0,t+.75);old.node.stop(t+.8);old.node.onended=()=>{old.node.disconnect();old.gain.disconnect();};}this.failed=false;}catch{if(serial===this.serial){this.failed=true;this.score=null;this.downloads.delete(key);}}}
 // 새로 만든 곡(mp3)은 끝과 처음이 딱 맞지 않아서, 끝나기 2초 전에 처음부터 다시 틀며 겹쳐 이어 붙임
 blendLoop(key,data,t){const len=data.end-data.from,X=Math.min(2.5,len/4),c=this.context,track={key,node:null,gain:c.createGain()},level=.8*data.level;track.gain.gain.setValueAtTime(0,t);track.gain.gain.linearRampToValueAtTime(level,t+.12);track.gain.connect(this.master);
  const start=(at,first)=>{if(!first&&this.current!==track)return;const node=c.createBufferSource(),g=c.createGain();node.buffer=data.buffer;g.gain.setValueAtTime(first?1:0,at);if(!first)g.gain.linearRampToValueAtTime(1,at+X);const end=at+len;g.gain.setValueAtTime(1,end-X);g.gain.linearRampToValueAtTime(0,end);node.connect(g);g.connect(track.gain);node.start(at,data.from);node.stop(end+.05);node.onended=()=>{node.disconnect();g.disconnect();};track.node=node;
   clearTimeout(track.timer);track.timer=setTimeout(()=>{if(this.current===track)start(end-X,false);},Math.max(0,(end-X-c.currentTime-.5)*1000));};
  start(t,true);return track;}
}
// 새 곡 재기: 앞뒤 무음 위치와, 옛 곡과 비슷한 크기(RMS 0.11)로 맞출 배율
const MUSIC_RMS=.11;
function measureTrack(buffer){const d=buffer.getChannelData(0),sr=buffer.sampleRate;let a=0,b=d.length-1,sum=0,n=0;while(a<d.length&&Math.abs(d[a])<.01)a++;while(b>a&&Math.abs(d[b])<.01)b--;for(let i=a;i<=b;i+=8){sum+=d[i]*d[i];n++;}const rms=n?Math.sqrt(sum/n):MUSIC_RMS;return {from:a/sr,end:Math.max(a/sr+4,b/sr),level:Math.min(1.5,MUSIC_RMS/rms)};}
