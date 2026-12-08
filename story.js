// 이야기 대본: 처음 켤 때 인트로 4컷, 챕터 처음 들어갈 때 보스 한마디, 마지막 보스 첫 격파 때 엔딩.
// 주인공 검객은 말하지 않음(플레이어가 곧 주인공). 약초꾼은 반말로 다정하게.
// fx: 'shake' 화면 흔들림, 'flash' 하얀 번쩍, 'glow' 화면 가장자리 빛. sfx: sound-map.js SFX_EVENT 이름.
const MECH='약초꾼',NAR='';
export const STORY={
  intro:[
    {art:'assets/story/intro-1.webp',sfx:'runRegion',lines:[
      [NAR,'해 질 녘, 조용하던 장터 마을.'],
      [MECH,'정신이 드나? 다행이다, 젊은이.',{sfx:'respawn',fx:'glow'}],
      [MECH,'칼은 아직 손에 쥐어지지? 그럼 됐어.'],
    ]},
    {art:'assets/story/intro-2.webp',sfx:'bossRage',fx:'shake',lines:[
      [NAR,'그날 밤, 도깨비 궁궐에서 검은 안개가 흘러나왔다.'],
      [NAR,'안개를 마신 사람들이 하나둘 좀비가 되어 땅속에서 기어 나왔고…',{sfx:'bossSlam',fx:'shake'}],
      [MECH,'칼을 들 수 있는 건… 이제 너 하나뿐이야.'],
    ]},
    {art:'assets/story/intro-3.webp',sfx:'roomShape',lines:[
      [MECH,'잘 봐. 고을마다 좀비 떼를 부리는 대장이 버티고 있어.'],
      [MECH,'장터, 대숲길, 도깨비 궁궐, 안개 늪… 그리고 맨 끝이 무너진 산성.'],
      [MECH,'하나씩 베고 나아가서, 검은 안개를 걷어 내는 거야.'],
    ]},
    {art:'assets/story/intro-4.webp',sfx:'overload',fx:'flash',lines:[
      [MECH,'걱정 마. 다치면 내가 약초로 낫게 해 줄게. 몇 번이든.'],
      [MECH,'그러니까 가서 — 베고, 강해지고, 끝까지 가!',{sfx:'runClear',fx:'flash'}],
    ]},
  ],
  ending:[
    {art:'assets/story/ending-1.webp',sfx:'runClear',fx:'flash',lines:[
      [NAR,'도깨비 왕이 쓰러지자, 검은 안개가 걷히고 하늘이 다시 맑아졌다.'],
      [MECH,'해냈구나, 젊은이! 사람들이 다 제정신으로 돌아왔어!'],
      [MECH,'…어? 잠깐. 저 산 너머에서 또 안개가 피어오르는데?',{sfx:'bossMove',fx:'glow'}],
      [NAR,'— 다음 이야기에 계속 —'],
    ]},
  ],
};
// 챕터 처음 들어갈 때 보스 한마디(챕터 순서 = chapters.js CHAPTERS)
export const BOSS_LINES=[
  {face:'crusher',glow:'#ff9a2e',who:'좀비 대장',line:'장터는 내 차지다! 납작하게 눌러 주마!'},
  {face:'furnace',glow:'#ff4a2a',who:'불 도깨비',line:'후끈후끈… 내 도깨비불에 데어 봐라!'},
  {face:'volt',glow:'#d8ff3a',who:'거미 요괴',line:'찌릿찌릿… 내 거미줄에 제 발로 걸렸구나.'},
  {face:'frost',glow:'#8fe6ff',who:'얼음 귀신',line:'으스스… 꽁꽁 얼려서 안개 속에 가둬 주마.'},
  {face:'reactor',glow:'#ff3ad8',who:'도깨비 왕',line:'여기까지 왔다고? 이 땅의 기운은 이제 나의 것이다!'},
];
export const bossFace=b=>`assets/story/boss-${b.face}.webp`;
export const STORY_ART=[...STORY.intro,...STORY.ending].map(c=>c.art).concat(BOSS_LINES.map(bossFace));

// 저장: 예전 저장에는 없으므로 비어 있으면 '아직 안 봄'으로 시작(다른 저장 값은 건드리지 않음)
export function cleanStory(s){
  const n=BOSS_LINES.length;
  const bond={};for(const [k,v] of Object.entries(s?.bond||{}))if(typeof k==='string'&&Number.isInteger(v)&&v>0)bond[k]=Math.min(v,1e6);
  return {allies:Array.isArray(s?.allies)?[...new Set(s.allies.filter(x=>typeof x==='string'))].slice(0,20):[],bond,links:Array.isArray(s?.links)?[...new Set(s.links.filter(x=>typeof x==='string'))].slice(0,30):[],escort:typeof s?.escort==='string'?s.escort:null,martial:s?.martial&&typeof s.martial==='object'?{pts:Number.isInteger(s.martial.pts)&&s.martial.pts>=0?Math.min(s.martial.pts,999):1,learned:Array.isArray(s.martial.learned)?[...new Set(s.martial.learned.filter(x=>typeof x==='string'))].slice(0,30):[]}:undefined,saved:Number.isInteger(s?.saved)&&s.saved>0?Math.min(s.saved,1e7):0,relics:Array.isArray(s?.relics)?[...new Set(s.relics.filter(x=>typeof x==='string'))].slice(0,40):[],intro:s?.intro===true,ending:s?.ending===true,bosses:Array.isArray(s?.bosses)?[...new Set(s.bosses.filter(i=>Number.isInteger(i)&&i>=0&&i<n))]:[]};
}
export function needIntro(p){return !p?.story?.intro;}
export function needBoss(p,ch){return !!BOSS_LINES[ch]&&!(p?.story?.bosses||[]).includes(ch);}
export function needEnding(p,run,last=BOSS_LINES.length-1){return !!(run?.won&&run.chapter===last&&!p?.story?.ending);}
export function markStory(p,kind,ch){
  p.story=cleanStory(p.story);
  if(kind==='boss'){if(!p.story.bosses.includes(ch))p.story.bosses.push(ch);}
  else p.story[kind]=true;
}
