import {laterFetch} from './asset-queue.js';
import {SFX_EVENT,SFX_WOBBLE,SFX_LOUD,SFX_GAP,SFX_KEYS,SFX_LEVEL,SFX_HIPASS,SFX_EXTRA,SFX_BACKUP} from './sound-map.js';
// Original stereo Foley assets with immediate synthesis fallback.
// 새 효과음(mp3)이 있으면 먼저 쓰고, 없으면 옛 소리(wav·합성음)로 돌아갑니다.
export class CombatAudio {
 constructor(context){this.context=context;this.buffers=new Map();this.fresh=new Map();this.freshReady=this.prepareFresh();this.prepare();this.cooldowns=new Map();this.voices=0;this.output=context.createGain();this.output.gain.value=.8;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-15;limiter.ratio.value=5;this.output.connect(limiter);limiter.connect(context.destination);this.noise=context.createBuffer(1,Math.ceil(context.sampleRate*.5),context.sampleRate);const a=this.noise.getChannelData(0);let seed=7331;for(let i=0;i<a.length;i++){seed=(seed*1664525+1013904223)>>>0;a[i]=seed/2147483648-1;}}
 async prepare(){await this.freshReady; // 옛 wav는 새 mp3를 다 받은 뒤에 (대신 쓰는 소리라 급하지 않음)
  const kinds=['assemble','hit','heavyHit','blockHit','land','coreThreat','coreWarning','coreSteal','robot','robotEnd','robotWarning','ko','deviceBlast','blockBreak','shot','repair','counter','evade','selectDevice'];/* grab·pickup·core·throw·swing·victory·defeat·respawn 은 새 mp3가 있어 옛 wav 안 받음 */await Promise.all(kinds.map(async key=>{try{const r=await laterFetch('./assets/sfx/'+key+'.wav',0);if(!r.ok)return;const bytes=await r.arrayBuffer();this.buffers.set(key,await this.context.decodeAudioData(bytes));}catch{}}));}
 // 새 mp3 (목록 assets/sfx/new.json 에 적힌 것만): 앞쪽 무음은 잘라내고, 소리 크기는 고르게 맞춰 둠
 async prepareFresh(){let list=[];try{const r=await fetch('./assets/sfx/new.json');if(r.ok)list=await r.json();}catch{}if(!Array.isArray(list))return;await Promise.all(SFX_KEYS.filter(k=>list.includes(k)).map(async key=>{try{const r=await laterFetch('./assets/sfx/'+key+'.mp3',1);if(!r.ok)return;const buffer=await this.context.decodeAudioData(await r.arrayBuffer());this.fresh.set(key,shapeSample(buffer));}catch{}}));}
 has(key){return this.fresh.has(key);}
 cue(type,owner=0,heavy=false){if(SFX_EXTRA[type])for(const k of [].concat(SFX_EXTRA[type]))this.cue(k,owner,heavy);let key=SFX_EVENT[type]||type;if(!this.fresh.get(key)&&SFX_BACKUP[key])key=SFX_BACKUP[key];const s=this.fresh.get(key);if(!s)return false;const c=this.context;if(c.state!=='running')return true;const now=c.currentTime,ck='new:'+key+':'+owner;if(now-(this.cooldowns.get(ck)??-10)<(SFX_GAP[key]??.05)||this.voices>=(SFX_LOUD.has(key)?20:14))return true;this.cooldowns.set(ck,now);this.voices++;setTimeout(()=>this.voices--,700);if(this.cooldowns.size>120)this.cooldowns.clear();
  const node=c.createBufferSource(),gain=c.createGain();node.buffer=s.buffer;let rate=1;if(key==='bolt'){this.coinStep=now-(this.coinAt??-9)<.5?Math.min(14,(this.coinStep||0)+1):0;this.coinAt=now;rate=Math.pow(2,this.coinStep/24);}else if(SFX_WOBBLE.has(key))rate=.94+Math.random()*.12;node.playbackRate.value=rate;
  gain.gain.value=s.gain*(SFX_LEVEL[key]??1)*(owner===0?1:SFX_LOUD.has(key)?.85:.45)*(heavy?1.15:1);const hp=SFX_HIPASS[key];let flt=null;if(hp){flt=c.createBiquadFilter();flt.type='highpass';flt.frequency.value=hp;flt.Q.value=.7;node.connect(flt);flt.connect(gain);}else node.connect(gain);gain.connect(this.output);node.start(now,s.start);node.onended=()=>{node.disconnect();flt?.disconnect();gain.disconnect();};return true;}
 sample(kind,heavy,owner){const key=kind==='hit'&&heavy?'heavyHit':kind,buffer=this.buffers.get(key);if(!buffer)return false;const c=this.context,node=c.createBufferSource(),gain=c.createGain();node.buffer=buffer;const important=['robot','robotWarning','coreWarning','coreThreat','victory','defeat','ko'].includes(kind);gain.gain.value=owner===0?1:important?.85:.45;if(kind==='shot'||kind==='swing'||kind==='pickup')gain.gain.value*=.6;node.connect(gain);gain.connect(this.output);node.start();node.onended=()=>{node.disconnect();gain.disconnect();};return true;}
 setEnabled(value){this.output.gain.setTargetAtTime(value?.8:0,this.context.currentTime,.015);}
 coin(){const n=this.context.currentTime;this.coinStep=n-(this.coinAt??-9)<.5?Math.min(14,(this.coinStep||0)+1):0;this.coinAt=n;const f=1180*Math.pow(2,this.coinStep/12*.5);this.tone(f,f*1.01,.06,.055,'triangle');this.tone(f*1.5,f*1.52,.14,.045,'sine',.035);}
 tone(freq,end,duration,level=.12,type='sine',delay=0){const c=this.context,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(this.output);o.start(t);o.stop(t+duration);o.onended=()=>{o.disconnect();g.disconnect();};}
 hiss(freq,duration,level=.1,delay=0){const c=this.context,t=c.currentTime+delay,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.8;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+duration);s.connect(f);f.connect(g);g.connect(this.output);s.start(t);s.stop(t+duration);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 clank(delay=0,heavy=false){this.hiss(heavy?1500:2800,.055,heavy?.18:.11,delay);this.tone(heavy?720:1100,410,.075,.075,'triangle',delay);this.tone(1400,650,.055,.035,'sine',delay);}
 play(kind,heavy=false,owner=0){const c=this.context;if(c.state!=='running')return;const now=c.currentTime,key=kind+':'+owner,interval=kind==='repair'?.7:kind==='shot'?.12:kind==='coreWarning'?.5:kind==='pickup'?.09:kind==='bolt'?.035:.06;const critical=['hazardWarning','hazardActive','robot','ko','coreThreat','coreWarning','robotWarning','victory','roundClear','defeat'].includes(kind);if(now-(this.cooldowns.get(key)??-10)<interval||this.voices>=(critical?20:14))return;this.cooldowns.set(key,now);this.voices++;setTimeout(()=>this.voices--,850);if(this.cooldowns.size>80)this.cooldowns.clear();
 if(kind==='roundClear'){this.tone(85,38,.2,.16);this.hiss(3200,.16,.1);for(const [delay,length,gain] of [[0,.16,.07],[.19,.48,.09]])for(const f of [261.63,329.63,392,523.25]){this.tone(f,f*.995,length,gain,'sawtooth',delay);this.tone(f*2,f*2,length,.025,'triangle',delay);}this.clank(.19,true);return;}if(kind==='dropLand'){this.clank(0,true);this.tone(100,35,.18,.1);return;}if(kind==='throwHit'){this.clank(0,true);this.tone(110,40,.16,.13);this.hiss(4200,.09,.08,.015);return;}if(kind==='hit'&&heavy){this.tone(105,48,.12,.09);this.hiss(3900,.045,.045);}if(this.sample(kind,heavy,owner))return;
 switch(kind){
 case 'hazardWarning':for(let i=0;i<3;i++)this.tone(920,680,.12,.08,'square',i*.28);break;
 case 'hazardActive':this.hiss(1300,.55,.1);this.tone(80,150,.4,.08,'sawtooth');break;
 case 'assemble':for(let i=0;i<4;i++)this.clank(i*.105,i===3);this.tone(95,410,.36,.07,'sawtooth',.2);this.tone(680,930,.16,.1,'triangle',.55);break;
 case 'grab':this.clank();this.tone(160,340,.12,.06,'triangle',.04);break;
 case 'jump':this.hiss(1500,.16,.12);this.tone(150,600,.17,.1,'triangle');break;
 case 'robotEnd':case 'deviceBlast':case 'land':this.clank(0,true);break;
 case 'robotWarning':case 'selectDevice':case 'victory':case 'defeat':case 'repair':this.hiss(4200,.15,.06);this.tone(450,650,.12,.07,'triangle');this.tone(650,880,.13,.06,'triangle',.13);break;
 case 'pickup':this.clank();break;case 'bolt':this.coin();break;
 case 'coreThreat':case 'coreWarning':case 'coreSteal':case 'core':this.tone(620,1000,.12,.1,'triangle');break;
 case 'robot':for(let i=0;i<3;i++)this.clank(i*.12,true);this.tone(70,700,.55,.12,'sawtooth');break;
 case 'respawn':this.tone(220,880,.35,.1,'triangle');break;
 case 'ko':this.clank(0,true);this.tone(200,35,.4,.22);break;
 case 'evade':this.hiss(1000,.12,.06);this.tone(480,900,.12,.07,'triangle');break;
 case 'counter':this.clank();this.tone(760,1100,.16,.08,'triangle',.04);break;
 case 'shot':this.hiss(2200,.09,.09);this.tone(240,65,.12,.1);break;
 case 'throw':this.hiss(1000,.22,.18);this.tone(350,100,.17,.06,'triangle');break;
 case 'swing':this.hiss(heavy?900:1600,heavy?.2:.12,heavy?.18:.12);break;
 case 'blockBreak':this.clank(0,true);this.clank(.055);this.hiss(2500,.26,.13);break;
 case 'blockHit':case 'hit':this.clank(0,heavy);break;
 }
 }
}
// 앞 무음 위치와 크기 맞춤 값을 한 번만 계산
function shapeSample(buffer){let peak=0,start=buffer.length,last=0;for(let ch=0;ch<buffer.numberOfChannels;ch++){const d=buffer.getChannelData(ch);for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v>peak)peak=v;if(v>.02){if(i<start)start=i;if(i>last)last=i;}}}
 // 들리는 부분의 평균 크기(RMS)로 맞추되, 가장 큰 순간이 찢어지지 않게 제한
 let sum=0,n=0;const d=buffer.getChannelData(0);for(let i=Math.min(start,last);i<=last;i++){sum+=d[i]*d[i];n++;}const rms=n?Math.sqrt(sum/n):0;
 const gain=rms>0?Math.min(5,.16/rms,.95/peak):1;return {buffer,start:Math.max(0,start-64)/buffer.sampleRate,gain};}
