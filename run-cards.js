// 로그라이트 강화 카드
// - 카드마다 등급(일반·희귀·전설)과 최대 단계가 있다. 같은 카드를 또 고르면 단계가 오른다.
// - 효과 숫자는 이 파일의 CARDS 표만 고치면 된다. 게임 코드 곳곳에서는 아래 훅 함수만 부른다.
// - 고른 카드는 fighter.perks 배열에 카드 id가 단계 수만큼 쌓인다 (예: ['blade','blade','armor']).
// - 카드마다 계열(fam)이 있다: 칼날·폭약·기운 구슬·공학. 같은 계열 카드 단계를 3·5개 모으면 세트 보너스 (FAMILIES).
// - 합체 카드(rarity 'fusion'): 재료 카드 두 장을 다 가지면 카드 고르기 첫 칸에 꼭 나온다 (FUSIONS).
// - 양날 카드(rarity 'trade'): 큰 이득(give) + 눈에 보이는 손해(cost). 계열 없음, 한 장씩.
// - 짝 보너스(PAIRS): 서로 다른 두 계열을 3장씩 모으면 켜진다 (한 계열만 몰기 vs 둘 섞기).
import {hurtGrunt,loot} from './horde.js';
import {spawnShot,updatePlayerShots,fireLaser,nearestTarget} from './shots.js';
import {famHit,famBig,withFam,cardFam} from './fam-procs.js';
import {NO_GUNS,GUN_CARDS} from './horde-plan.js';
import {shurikenTick,orbitTick,SHURI} from './shuriken.js';
import {cloneUpdate,CLONE} from './clone.js';

export const RARITY={
  common:{name:'일반',weight:62},
  rare:{name:'희귀',weight:30},
  epic:{name:'전설',weight:8},
  fusion:{name:'합체',weight:0},
  trade:{name:'양날',weight:10},
};

// 카드 계열과 세트 보너스. 같은 계열 카드 단계 합이 3·5가 되는 순간 보너스가 켜진다
export const FAMILIES={
  blade:{name:'검술',color:'#ff9a3c',bonus:{3:'대시 과열 −15%',5:'치명타 확률 +20%'}},
  boom:{name:'부적',color:'#ff5a48',bonus:{3:'쓰러진 좀비 자리에 작은 부적 폭발',5:'모든 부적 피해 2배'}},
  core:{name:'기운',color:'#5fe8ff',bonus:{3:'각성 시간 +30%',5:'각성 순간 체력 +30 · 충격파'}},
  tech:{name:'몸놀림',color:'#7fdc6a',bonus:{3:'최대 체력 +20',5:'장승이 1개 더 나타남'}},
  shot:{name:'표창',color:'#ffd23a',bonus:{3:'표창·검기 피해 +30%',5:'표창 크기 1.6배 · 개수 2배'}},
};
export const FAMILY_STEPS=[3,5];

// 짝 보너스: 두 계열 카드 단계를 각각 PAIR_STEP장 모으면 켜진다. 계속 켜진 효과는 아래 훅들이 pairOn으로 확인
export const PAIR_STEP=3;
export const PAIRS={
  gunner:{fams:['blade','shot'],name:'돌격 검객',text:'대시 뒤 2초 표창·검기 피해 +50%'},
  meltdown:{fams:['boom','core'],name:'폭주 부적',text:'각성 중 부적 피해 2배'},
  guard:{fams:['tech','blade'],name:'철벽 검객',text:'받는 피해 −10%'},
  mechanic:{fams:['core','tech'],name:'단련된 기',text:'각성할 때 체력 +25'},
  bomber:{fams:['shot','boom'],name:'부적 투척',text:'부적 범위 1.5배'},
};
// 그물 카드는 그물 좀비가 나오기 직전 방(6번 방을 깬 뒤)부터 나옴
const NET_CARD_ROOM=5;
// 별 3개 카드의 별 하나당 효과 (예전 별 2개 때 최대치와 비슷하게)
const BIGHIT=.23,OVERTIME=.33;
export const vampHeal=lv=>Math.round(lv*10/3);
// 대시 카드 숫자: 대시 방패(대시마다 보호막, 최대치) · 착지 폭발(반경, 피해)
// 대시가 드물어져서(과열 3초~) 대시에 붙는 카드는 한 번 한 번이 세게
const DASH_GUARD=7,DASH_GUARD_MAX=30,DASH_BOOM_R=1.9;export const dashBoomDmg=lv=>16+12*lv;
export const waveDmg=lv=>12+10*lv;
// 식히는 주먹: 3번째 베기 한 번에 줄이는 과열(초) × 단계
const FIST_COOL=.3;
const CRIT_STEP=.15,PLATE_DMG=16,OVERBLAST_DMG=70,SCATTER_N=12;
const GUNNER_TIME=2,GUNNER_MUL=1.5,GUARD_TAKE=.9,MECHANIC_HEAL=25,BOMBER_R=1.5;

// apply(f,lv,a): 카드를 고른 직후 한 번 실행 (lv = 방금 오른 단계)
export const CARDS={
  // ── 일반: 기본기
  blade:{fam:'blade',name:'날 선 검',icon:'attack',rarity:'common',max:3,desc:()=>'공격력 +4',apply:f=>{f.damageBonus=(f.damageBonus||0)+4;}},
  armor:{fam:'tech',name:'두꺼운 갑옷',icon:'shield',rarity:'common',max:3,desc:()=>'받는 피해 −10%',apply:(f,lv)=>{f.perkArmor=.9**lv;}},
  repair:{fam:'tech',name:'인삼 한 뿌리',icon:'medal',rarity:'common',max:3,desc:()=>'최대 체력 +15 · 50 회복',apply:f=>{f.maxHp+=15;f.hp=Math.min(f.maxHp,f.hp+50);}},
  swift:{fam:'tech',name:'가벼운 발걸음',icon:'grid',rarity:'common',max:3,desc:()=>'이동 속도 +10%',apply:f=>{f.speedRatio=(f.speedRatio||1)*1.1;}},
  dash:{fam:'blade',name:'긴 돌진',icon:'play',rarity:'common',max:3,desc:()=>'대시 베기 20% 더 멀리',apply:(f,lv)=>{f.lungeBoost=1+.2*lv;}},
  // 대시 카드: 연속 횟수(연속 대시)와 과열 시간(냉각 팬)을 따로 → 둘 다 키우려면 카드를 더 써야 함. 과열은 조금씩만 줄어듦 (dash-heat.js)
  dashCd:{fam:'blade',name:'연속 베기',icon:'play',rarity:'common',max:3,desc:lv=>lv<3?`대시를 ${1+lv}번 이어서 · 이어 쓸수록 세게 · 과열도 길어요`:'이어 쓴 대시 과열 −25%',apply:(f,lv)=>{f.dashExtra=Math.min(2,lv);if(lv>=3)f.chainRate=.75;}},
  dashCool:{fam:'tech',name:'고른 숨',icon:'grid',rarity:'common',max:3,desc:()=>'대시 과열 시간 −12%',apply:(f,lv)=>{f.dashRate=.88**lv;}},
  // 주먹(서서 때리기) 카드 — 대시가 식는 동안 싸울 힘
  fist:{fam:'blade',name:'묵직한 칼등',icon:'attack',rarity:'common',max:3,desc:()=>'베기 피해 +4 (대시 말고 서서 때릴 때)',apply:(f,lv)=>{f.punchBonus=4*lv;}},
  fistCool:{fam:'tech',name:'숨 고르기',icon:'grid',rarity:'common',max:3,desc:lv=>`3번째 베기가 맞으면 대시 과열 −${(FIST_COOL*lv).toFixed(1)}초 (보스에게도)`,apply:(f,lv)=>{f.fistCool=FIST_COOL*lv;}},
  finisher:{fam:'blade',name:'회전 베기',icon:'attack',rarity:'rare',max:3,desc:()=>'3번째 베기가 더 넓고 세게 (+30%)',apply:(f,lv)=>{f.finishPow=lv;}},
  dashGuard:{fam:'tech',name:'기 방패',icon:'shield',rarity:'common',max:3,desc:lv=>`대시할 때마다 보호막 +${DASH_GUARD*lv} (최대 ${DASH_GUARD_MAX})`,apply:()=>{}},
  // 그물 대비 카드 (그물 좀비는 net-trap.js). 그림이 오기 전엔 art로 비슷한 카드 그림을 빌려 씀
  slick:{fam:'tech',name:'빠져나가기',icon:'shield',rarity:'common',max:3,net:true,desc:()=>'그물에 묶이는 시간 −14%',apply:()=>{}},
  breakout:{fam:'blade',name:'탈출 기합',icon:'play',rarity:'rare',max:3,net:true,desc:lv=>lv<2?'그물이 풀릴 때 충격파 + 대시 1번 충전':'탈출 충격파 피해 +50% · 범위 +15%',apply:()=>{}},
  // 엽전 자석 카드 (바닥에 떨어지는 자석 아이템 대신). 그림 오기 전엔 boltLuck 그림을 빌려 씀
  magnet:{fam:'tech',name:'엽전 자석',icon:'grid',rarity:'common',max:3,desc:lv=>lv<3?`엽전·상자 끌어오는 거리 +${70*lv}%`:'방을 깨면 남은 엽전·상자가 전부 날아와요',apply:(f,lv)=>{f.coinReach=1+.7*Math.min(lv,2);f.coinSweep=lv>=3;}},
  anchor:{fam:'tech',name:'버티는 다리',icon:'shield',rarity:'common',max:3,desc:()=>'쌓이는 충격 −17%',apply:(f,lv)=>{f.strainResist=1-.17*lv;}},
  boltLuck:{fam:'tech',name:'엽전 주머니',icon:'bolt',rarity:'common',max:3,desc:lv=>`쓰러뜨린 좀비 엽전 +${lv}개`,apply:()=>{}},
  crit:{fam:'blade',name:'약점 찌르기',icon:'attack',rarity:'common',max:3,desc:lv=>`좀비에게 ${Math.round(CRIT_STEP*100*lv)}% 확률로 2배 피해`,apply:()=>{}},
  // ── 희귀: 우리 게임만의 시스템을 키움
  bigHit:{fam:'blade',name:'꿰뚫는 검',icon:'attack',rarity:'rare',max:3,desc:()=>'좀비에게 피해 +23%',apply:()=>{}},
  clone:{fam:'blade',name:'분신술',icon:'play',rarity:'rare',max:3,desc:lv=>`${CLONE.every}초마다 분신 ${lv}명이 나타나 ${CLONE.life}초 동안 같이 싸워요 (내 베기·대시를 따라 함)`,apply:()=>{}},
  blast:{fam:'boom',name:'연쇄 부적',icon:'bolt',rarity:'common',max:3,desc:lv=>`쓰러진 좀비 자리에서 부적이 터져 ${12*lv} 피해`,apply:()=>{}},
  vamp:{fam:'core',name:'기운 흡수',icon:'medal',rarity:'common',max:3,desc:lv=>`좀비를 4번 벨 때마다 체력 +${vampHeal(lv)}`,apply:()=>{}},
  turret:{fam:'tech',name:'수호 장승',icon:'tool',rarity:'rare',max:3,desc:lv=>`${JANG_SUM.every}초마다 장승 ${lv}개가 솟아나 3초마다 땅을 쿵! 3번 울리고 들어가요`,apply:()=>{}},
  overTime:{fam:'core',name:'각성 연장',icon:'bolt',rarity:'rare',max:3,desc:()=>'각성 시간 +33%',apply:()=>{}},
  coreHunter:{fam:'core',name:'구슬 사냥꾼',icon:'grid',rarity:'rare',max:3,desc:()=>'보따리 좀비·기운 구슬이 더 오래 남음 (+35%)',apply:()=>{}},
  // ── 전설: 판을 바꾸는 한 장
  dashBoom:{fam:'boom',name:'착지 부적',icon:'bolt',rarity:'rare',max:3,desc:lv=>`대시가 끝난 자리에서 펑! 주변 피해 ${dashBoomDmg(lv)}`,apply:()=>{}},
  plateBomb:{fam:'boom',name:'흩어지는 부적',icon:'bolt',rarity:'epic',max:1,desc:()=>'좀비를 쓰러뜨리면 부적이 흩어져 피해',apply:()=>{}},
  overBlast:{fam:'boom',name:'각성 기합',icon:'bolt',rarity:'epic',max:1,desc:()=>'각성 순간 주변 좀비 날려버림',apply:()=>{}},
  // ── 던지기 계열: 주인공이 직접 쏘는 발사체 (shots.js). 그림: assets/cards/<id>.webp (GPT 14)
  bladeWave:{fam:'shot',name:'검기',icon:'attack',rarity:'rare',max:3,desc:lv=>`대시하면 검기 발사 · 피해 ${waveDmg(lv)}`,apply:()=>{}},
  shuriken:{fam:'shot',name:'표창',icon:'attack',rarity:'common',max:3,desc:lv=>`${SHURI.every[lv-1]}초마다 가까운 좀비에게 표창 ${SHURI.count[lv-1]}개 · 피해 ${SHURI.dmg(lv)} · ${SHURI.pierce+1}마리 꿰뚫음`,apply:()=>{}},
  shoulderMissile:{fam:'shot',name:'어깨 미사일',icon:'bolt',rarity:'common',max:3,desc:lv=>`${(2.8-.4*lv).toFixed(1)}초마다 유도 미사일 자동 발사`,apply:()=>{}},
  scatterShot:{fam:'shot',name:'산탄 폭발',icon:'bolt',rarity:'epic',max:1,desc:()=>`대시가 끝나면 사방으로 표창 ${SCATTER_N}발`,apply:()=>{}},
  // ── 합체: 재료 두 장(from)을 다 가지면 나온다. 계열 없음
  sawDash:{from:['dash','blade'],name:'칼바람 돌진',icon:'attack',rarity:'fusion',max:1,desc:()=>'대시 중 칼바람이 주변 좀비를 썰어버림',apply:()=>{}},
  missileTurret:{from:['turret','blast'],name:'미사일 장승',icon:'tool',rarity:'fusion',max:1,desc:()=>'장승이 2.5초마다 부적을 던짐',apply:()=>{}},
  regenArmor:{from:['vamp','armor'],name:'되살아나는 갑옷',icon:'shield',rarity:'fusion',max:1,desc:()=>'좀비를 쓰러뜨릴 때마다 체력 +3',apply:()=>{}},
  crossWave:{from:['bladeWave','dash'],name:'세 갈래 검기',icon:'attack',rarity:'fusion',max:1,desc:()=>'검기가 세 갈래로 퍼져 나감',apply:()=>{}},
  shurikenStorm:{from:['shuriken','dashCd'],name:'표창 회오리',icon:'attack',rarity:'fusion',max:1,desc:()=>`표창 ${SHURI.orbit.n}개가 내 주변을 계속 돌며 닿는 좀비를 벰`,apply:()=>{}},
  missileStorm:{from:['shoulderMissile','blast'],name:'미사일 폭풍',icon:'bolt',rarity:'fusion',max:1,desc:()=>'미사일이 3발씩, 폭발 범위 2배',apply:()=>{}},
  reactorHeart:{from:['overTime','vamp'],name:'불타는 기운',icon:'bolt',rarity:'fusion',max:1,desc:()=>'각성 중 좀비를 쓰러뜨리면 각성 시간 +0.4초',apply:()=>{}},
  // 두 번째 6장 (합체 도감과 함께). 그림이 오기 전엔 재료 두 장을 겹쳐 보여 줌 (game.js FUSION_ART에 없으면)
  executeHit:{from:['crit','bigHit'],name:'마무리 일격',icon:'attack',rarity:'fusion',max:1,desc:()=>'체력 30% 이하 좀비는 무조건 치명타 · 치명타 3배',apply:()=>{}},
  galeDash:{from:['swift','dashCd'],name:'회오리 베기',icon:'play',rarity:'fusion',max:1,desc:()=>'대시가 끝난 자리에 회오리 · 주변 좀비를 날려버림',apply:()=>{}},
  netRipper:{from:['slick','breakout'],name:'그물 베기',icon:'shield',rarity:'fusion',max:1,desc:()=>'그물에 안 걸림 · 그물 좀비에게 피해 2배',apply:()=>{}},
  jackpot:{from:['boltLuck','shoulderMissile'],name:'잭팟 술법',icon:'bolt',rarity:'fusion',max:1,desc:()=>'좀비를 쓰러뜨릴 때 10% 확률로 엽전 비 +6',apply:()=>{}},
  overScatter:{from:['overBlast','bladeWave'],name:'각성 폭죽',icon:'bolt',rarity:'fusion',max:1,desc:()=>'각성 순간 사방으로 표창 24발 발사',apply:()=>{}},
  shockArmor:{from:['anchor','armor'],name:'반격 갑옷',icon:'shield',rarity:'fusion',max:1,desc:()=>'맞으면 주변에 기운 충격파 (1.5초마다)',apply:()=>{}},
  // ── 양날: give는 초록, cost는 빨강 줄로 보여 줌. 전용 그림이 오기 전까지 art 카드 그림을 빌려 씀
  glassCannon:{name:'목숨 건 검',icon:'attack',rarity:'trade',max:1,give:'공격력 +10',cost:'받는 피해 +25%',apply:f=>{f.damageBonus=(f.damageBonus||0)+10;f.tradeTake=(f.tradeTake||1)*1.25;}},
  overheat:{name:'날쌘 발',icon:'grid',rarity:'trade',max:1,give:'이동 속도 +25%',cost:'최대 체력 −15',apply:f=>{f.speedRatio=(f.speedRatio||1)*1.25;f.maxHp=Math.max(40,f.maxHp-15);f.hp=Math.min(f.hp,f.maxHp);}},
  scrapArmor:{name:'쇠 갑옷',icon:'shield',rarity:'trade',max:1,give:'받는 피해 −25%',cost:'대시 과열 시간 +50%',apply:f=>{f.tradeTake=(f.tradeTake||1)*.75;f.dashHot=1.5;}},
  gamble:{name:'노름판',icon:'bolt',rarity:'trade',max:1,give:'엽전 2배',cost:'최대 체력 −20',apply:f=>{f.maxHp=Math.max(40,f.maxHp-20);f.hp=Math.min(f.hp,f.maxHp);}},
};
for(const c of Object.values(CARDS))if(c.rarity==='trade')c.desc=()=>`＋${c.give} · －${c.cost}`;
export const FUSIONS=Object.keys(CARDS).filter(id=>CARDS[id].rarity==='fusion');

// 자동 장승은 최대 개수 제한이 따로 있다 (run.js RUN_TURRETS_MAX와 같은 값)
const TURRET_MAX=3;

export const cardLevel=(f,id)=>(f?.perks||[]).filter(k=>k===id).length;
const playerLv=(a,id)=>cardLevel(a?.fighters?.[0],id);
export const cardMaxed=(f,id)=>cardLevel(f,id)>=(CARDS[id]?.max||1);
export const cardText=(f,id)=>{const c=CARDS[id],lv=cardLevel(f,id)+1;return c?c.desc(lv):'';};
// 계열 카드 단계 합 (세트 보너스용)
export const famCount=(f,fam)=>(f?.perks||[]).filter(k=>CARDS[k]?.fam===fam).length;
const famOn=(a,fam,n)=>famCount(a?.fighters?.[0],fam)>=n;
export const pairReady=(f,id)=>PAIRS[id].fams.every(x=>famCount(f,x)>=PAIR_STEP);
export const activePairs=f=>Object.keys(PAIRS).filter(id=>pairReady(f,id));
const pairOn=(a,id)=>!!a?.fighters?.[0]&&pairReady(a.fighters[0],id);
// 지금 고를 수 있는 합체 카드 (재료를 다 가졌고 아직 안 가진 것)
export const readyFusions=f=>FUSIONS.filter(id=>!(NO_GUNS&&GUN_CARDS.has(id))&&!cardLevel(f,id)&&CARDS[id].from.every(k=>cardLevel(f,k)>0));

// 방을 깬 뒤 보여 줄 카드 n장. minRarity를 주면(보물 상자·정예·위험한 길·첫 카드 희귀 특성) 그 등급 이상을 한 장 보장
// 나오는 비율(카드 한 장당 무게, 방 번호는 0부터): 1·2번 방은 일반만, 3번 방부터 희귀·양날, 6번 방부터 전설이 조금씩 늘어남
// → 마지막 쪽 방에서도 카드 화면 절반쯤에만 희귀 이상이 낌 (예전엔 1번 방 65%, 5번 방부터 거의 100%)
// early: 이 방 번호 전까지는 희귀·양날·전설 카드가 안 나옴. 챕터 1은 earlyCh1(5번 방 정예부터) — 첫 챕터 초반부터 희귀가 나오면 이상하다는 의견
export const OFFER={early:2,earlyCh1:4,common:62,rare:[4,2.5],trade:4,epicFrom:5,epic:2.5};
export function offerWeight(rar,room,chapter=1){const early=chapter>0?OFFER.early:OFFER.earlyCh1;
  if(rar==='common')return OFFER.common;if(room<early)return 0;
  if(rar==='rare')return OFFER.rare[0]+OFFER.rare[1]*(room-early);
  if(rar==='trade')return OFFER.trade;
  if(rar==='epic')return room<OFFER.epicFrom?0:OFFER.epic*(room-OFFER.epicFrom+1);
  return 0;}
// 챕터 1에는 희귀·전설이 아예 안 나옴(정예 방·위험한 문·보물 상자·상점·브레이커 첫 카드 모두) — 희귀는 챕터 2부터라는 의견
// 합체 도감에 찾은 합체의 재료 카드는 DEX_MAT_BOOST배 더 자주 나옴 (좋아하는 합체를 다시 노리기 쉽게)
export const DEX_MAT_BOOST=1.8;
export const dexMats=dex=>new Set((dex||[]).flatMap(id=>CARDS[id]?.from||[]));
export const noRareYet=a=>(a.run?.chapter??1)===0;
// 각성을 없앴으니 각성·기운 구슬 카드는 안 나옴 (run.js AWAKEN_ON)
const AWAKEN_CARDS=new Set(['overTime','coreHunter','overBlast','reactorHeart','overScatter']);
export function offerCards(a,f,n=3,minRarity=null){
  const room=a.run?.room||0,low=noRareYet(a);if(low)minRarity=null;
  const pool=Object.keys(CARDS).filter(id=>!AWAKEN_CARDS.has(id)&&!(NO_GUNS&&GUN_CARDS.has(id))&&CARDS[id].rarity!=='fusion'&&!(low&&(CARDS[id].rarity==='rare'||CARDS[id].rarity==='epic'))&&!(CARDS[id].net&&room<NET_CARD_ROOM)&&!cardMaxed(f,id)&&!(id==='turret'&&cardLevel(f,'turret')>=TURRET_MAX));
  const out=[];
  const fusion=readyFusions(f);if(fusion.length)out.push(fusion[Math.floor(a.random()*fusion.length)]);
  const pick=(list,w)=>{let total=0;for(const id of list)total+=w(id);if(total<=0)return null;let r=a.random()*total;for(const id of list){r-=w(id);if(r<=0)return id;}return list[list.length-1];};
  const known=dexMats(a.options?.runDex),boost=id=>known.has(id)?DEX_MAT_BOOST:1;
  const byRoom=id=>offerWeight(CARDS[id].rarity,room,a.run?.chapter??1)*boost(id),byBase=id=>RARITY[CARDS[id].rarity].weight*boost(id);
  if(minRarity&&!out.length){const good=pool.filter(id=>minRarity==='epic'?CARDS[id].rarity==='epic':CARDS[id].rarity!=='common'&&CARDS[id].rarity!=='trade');const g=pick(good,byBase);if(g)out.push(g);}
  // 탕탕특공대처럼: 이미 가진 카드(별 덜 채운 것)가 한 장은 꼭 끼게 → 별을 끝까지 채울 수 있음
  if(n>=3&&out.length<n&&!out.some(id=>cardLevel(f,id))){const own=pool.filter(id=>cardLevel(f,id)&&!out.includes(id));const k=pick(own,byBase);if(k)out.push(k);}
  while(out.length<n){const rest=pool.filter(id=>!out.includes(id));const k=pick(rest,byRoom)??pick(rest,byBase);if(!k)break;out.push(k);}
  return out;
}

// 카드 고르기 실행. core.js applyPerk가 도전 중에 부른다
export function applyCard(a,f,id,placeTurret){
  const c=CARDS[id];if(!c)return false;
  (f.perks||(f.perks=[])).push(id);
  const lv=cardLevel(f,id);
  c.apply(f,lv,a);
  if(id==='turret'){if(a.run)a.run.jangT=Math.min(a.run.jangT??1,1);else placeTurret(a);}/* 도전: 장승은 잠깐 나타나 싸우고 사라짐 (jangSummon) */
  if(c.rarity==='fusion'){
    // 합체 도감: 이번 판에 고른 합체를 모아 두면 판 끝에 저장 (fusion-dex.js). 처음 찾은 합체면 더 크게 축하
    const isNew=!!a.run&&!(a.options?.runDex||[]).includes(id);if(a.run)(a.run.fused||(a.run.fused=[])).push(id);
    a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3,life:.6,max:.6,big:true});a.burst?.(f.x,f.z,0xffd36a,30);
    if(isNew){a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.5,life:.9,max:.9,big:true});a.burst?.(f.x,f.z,0xffffff,24);a.shake=Math.max(a.shake||0,.3);}
    a.event('fusionPick',isNew?`새 합체 발견! ${c.name}`:`합체! ${c.name}`,{owner:f.id,x:f.x,y:3,z:f.z,id,isNew});
  }
  const n=c.fam?famCount(f,c.fam):0;
  if(FAMILY_STEPS.includes(n))familyBonus(a,f,c.fam,n,placeTurret);
  if(n===PAIR_STEP)for(const id of Object.keys(PAIRS))if(PAIRS[id].fams.includes(c.fam)&&pairReady(f,id))pairBonus(a,f,id,c.fam);
  return true;
}

// 세트 보너스가 켜지는 순간 한 번: 한 번만 주는 보상은 여기서, 계속 켜져 있는 효과는 아래 훅들이 famOn으로 확인
function familyBonus(a,f,fam,n,placeTurret){
  const F=FAMILIES[fam];
  if(fam==='blade'&&n===3)f.famDash=.85;
  if(fam==='tech'&&n===3){f.maxHp+=20;f.hp=Math.min(f.maxHp,f.hp+20);}
  if(fam==='tech'&&n===5){if(a.run)f.jangBonus=1;else placeTurret(a);}
  a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3,life:.55,max:.55,big:true},{type:'shockRing',x:f.x,z:f.z,y:.4,life:.35,max:.35,big:true});
  a.burst?.(f.x,f.z,parseInt(F.color.slice(1),16),26);a.shake=Math.max(a.shake||0,.25);
  famBig(a,fam);
  a.event('familyBonus',`${F.name} 세트 ${n} — ${F.bonus[n]}!`,{owner:f.id,fam,n,x:f.x,y:3,z:f.z});
}

// 짝 보너스가 켜지는 순간 한 번 (한 번만 주는 보상은 여기서)
function pairBonus(a,f,id,fam){
  const P=PAIRS[id],col=parseInt(FAMILIES[fam].color.slice(1),16);
  if(id==='guard')f.tradeTake=(f.tradeTake||1)*GUARD_TAKE;
  a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3,life:.6,max:.6,big:true},{type:'shockRing',x:f.x,z:f.z,y:.45,life:.4,max:.4,big:true});
  a.burst?.(f.x,f.z,col,30);a.shake=Math.max(a.shake||0,.28);
  famBig(a,'pair:'+id);
  a.event('familyBonus',`짝 보너스 「${P.name}」 — ${P.text}!`,{owner:f.id,fam,pair:id,x:f.x,y:3,z:f.z});
}

// ── 게임 코드에서 부르는 훅들

// 좀비에게 들어가는 피해 (갑옷 관통, 약점 포착)
export function cardDamage(a,g,dmg){
  let d=dmg*(1+BIGHIT*playerLv(a,'bigHit'))*(g.kind==='netter'&&playerLv(a,'netRipper')?FUSE2.ripperMul:1);
  const exec=playerLv(a,'executeHit'),low=exec&&g.maxHp>0&&g.hp<=g.maxHp*FUSE2.execHp;
  const crit=CRIT_STEP*playerLv(a,'crit')+(famOn(a,'blade',5)?.2:0)+(a.options?.runCrit||0);g.lastCrit=false;
  if(low||crit&&a.random()<crit){d*=exec?FUSE2.execMul:2;if(exec)fuseProc(a,'executeHit',g);g.lastCrit=true;a.effects.push({type:'shockRing',x:g.x,z:g.z,y:1,life:.22,max:.22},{type:'fxCrit',x:g.x,z:g.z,y:1,life:.45,max:.45});a.event('critHit','',{owner:0,x:g.x,y:2.2,z:g.z});}
  return d;
}

// 좀비 하나를 부쉈을 때 (연쇄 폭발)
// 폭약 5: 모든 폭발 피해 2배
// 폭주 단전(짝): 각성 중이면 한 번 더 2배
export const boomMul=a=>(famOn(a,'boom',5)?2:1)*(a?.fighters?.[0]?.robot>0&&pairOn(a,'meltdown')?2:1);
export function cardOnKill(a,g){
  const P=a.fighters[0];
  if(playerLv(a,'vamp'))a.effects.push({type:'fxDrain',x:g.x,z:g.z,y:1,life:.7,max:.7});
  // 재생 갑옷: 체력 +3, 초록 숫자 + 초록 고리
  if(P&&playerLv(a,'regenArmor')){const before=P.hp;P.hp=Math.min(P.maxHp,P.hp+REGEN_HEAL);if(P.hp>before){famHit(a,cardFam('regenArmor'),P.hp-before,'heal');fuseProc(a,'regenArmor',P);a.effects.push({type:'fxRegen',x:P.x,z:P.z,y:.3,life:.5,max:.5});a.event('fuseCue',`+${Math.round(P.hp-before)}`,{owner:0,cue:'heal',x:P.x,y:2.4,z:P.z});}}
  // 단전 심장: 각성 시간 +0.4초, 청록 빛줄기가 몸으로 빨려 들어감
  if(P&&P.robot>0&&playerLv(a,'reactorHeart')){P.robot=Math.min((P.robotMax||P.robot)*1.6,P.robot+REACTOR_TIME);famHit(a,cardFam('reactorHeart'));fuseProc(a,'reactorHeart',P);a.effects.push({type:'fxFeed',x:g.x,z:g.z,y:1,life:.55,max:.55});a.event('fuseCue',`+${REACTOR_TIME}초`,{owner:0,cue:'time',x:P.x,y:2.8,z:P.z});}
  // 잭팟 술법: 가끔 엽전이 우르르
  if(P&&playerLv(a,'jackpot')&&a.random()<FUSE2.jackChance){loot(a,g.x,g.z,FUSE2.jackBolts);famHit(a,cardFam('jackpot'));a.burst?.(g.x,g.z,0xffd23a,18);fuseProc(a,'jackpot',g);a.event('fuseCue',`잭팟 +${FUSE2.jackBolts}`,{owner:0,cue:'bolt',x:g.x,y:2.6,z:g.z});}
  // 연쇄 폭발 카드, 또는 폭약 3 세트의 작은 폭발
  // 조선 검객: 부적 폭발로 쓰러진 좀비는 다시 터지지 않음 (한 번만 터짐 → 화면 전체가 한꺼번에 쓸리던 연쇄 막기)
  const blast=playerLv(a,'blast'),small=famOn(a,'boom',3);
  if((blast||small)&&!blastBusy){
    const lv=Math.max(blast,1),dmg=(blast?12*blast:8)*boomMul(a),range=blast?2.4+.4*blast:1.8;
    a.effects.push({type:'shockRing',x:g.x,z:g.z,y:.25,life:.3,max:.3,big:true},{type:'fxBlast',x:g.x,z:g.z,y:.5,lv,life:.55,max:.55});
    famHit(a,'boom');blastBusy=true;try{withFam(a,'boom',()=>{for(const o of a.horde.grunts)if(o!==g&&!o.dead&&o.landed&&Math.hypot(o.x-g.x,o.z-g.z)<range)hurtGrunt(a,o,dmg,o.x-g.x,o.z-g.z,5,false);});}finally{blastBusy=false;}
  }
}

let blastBusy=false;
// 벤 수를 센 직후 (흡수 술법: 4대마다 회복)
export function cardOnCount(a){
  const vamp=playerLv(a,'vamp'),P=a.fighters[0];
  if(P&&vamp&&a.horde.kills%4===0){const before=P.hp;P.hp=Math.min(P.maxHp,P.hp+vampHeal(vamp));famHit(a,'core',P.hp-before,'heal');}
}

// 벤 좀비가 떨어뜨리는 엽전 수 (엽전 자석, 엽전 방)
export const cardLoot=(a,n)=>{const L=playerLv(a,'boltLuck');if(L)famHit(a,'tech',L,'bolt');return cardLootN(a,n);};
const cardLootN=(a,n)=>Math.round((n+playerLv(a,'boltLuck')+(a.options?.runBolt||0))*(a.run?.boltMul||1)*(playerLv(a,'gamble')?2:1));

// 갑옷 조각이 떨어질 때 (파편 폭탄)
export function cardOnPlate(a,g,x,z){
  if(!playerLv(a,'plateBomb'))return;
  a.effects.push({type:'shockRing',x,z,y:.3,life:.25,max:.25},{type:'fxPlate',x,z,y:.3,life:.4,max:.4});
  famHit(a,'boom');withFam(a,'boom',()=>{for(const o of a.horde.grunts)if(o!==g&&!o.dead&&o.landed&&Math.hypot(o.x-x,o.z-z)<1.8)hurtGrunt(a,o,PLATE_DMG*boomMul(a),o.x-x,o.z-z,4,false);});
}

// 각성 시간 배율 (각성 연장)
export const cardOverTime=a=>(1+OVERTIME*playerLv(a,'overTime')+(a.options?.runOverTime||0))*(famOn(a,'core',3)?1.3:1); // (폭주 바퀴는 예전엔 각성 시간 −30%였음 → 지금은 체력 −15)

// 각성하는 순간 (각성 충격파)
export function cardOnTransform(a,f){
  if(f.id!==0||!a.horde)return;
  // 치료 기운 구슬(짝): 각성 순간 회복
  if(pairOn(a,'mechanic')){const before=f.hp;f.hp=Math.min(f.maxHp,f.hp+MECHANIC_HEAL);if(f.hp>before)famHit(a,'pair:mechanic',f.hp-before,'heal');if(f.hp>before)a.event('fuseCue',`치료 기운 구슬 +${Math.round(f.hp-before)}`,{owner:0,cue:'heal',x:f.x,y:2.6,z:f.z});}
  // 기운 구슬 5: 각성 순간 회복 + 작은 충격파
  if(famOn(a,'core',5)){const before=f.hp;f.hp=Math.min(f.maxHp,f.hp+30);famHit(a,'core',f.hp-before,'heal');a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3,life:.5,max:.5,big:true});withFam(a,'core',()=>{for(const g of a.horde.grunts)if(!g.dead&&g.landed){const dx=g.x-f.x,dz=g.z-f.z;if(Math.hypot(dx,dz)<3.5)hurtGrunt(a,g,30,dx||.01,dz,9,true);}});}
  // 각성 폭죽: 사방으로 탄 두 겹
  if(playerLv(a,'overScatter')){const n=FUSE2.scatterN;for(let i=0;i<n;i++)spawnShot(a,{kind:'pellet',fam:cardFam('overScatter'),x:f.x,z:f.z,ang:i*Math.PI*2/n+(i%2?.13:0),speed:i%2?9:13,life:.6,r:.4,dmg:FUSE2.scatterDmg*shotMul(a),knock:4});a.burst?.(f.x,f.z,0xffb23a,30);fuseProc(a,'overScatter',f);a.event('pshot','',{owner:0});}
  if(!playerLv(a,'overBlast'))return;
  a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.3,life:.6,max:.6,big:true},{type:'fxOverBlast',x:f.x,z:f.z,y:.3,life:.85,max:.85});
  a.shake=Math.max(a.shake||0,.4);
  famHit(a,'boom');withFam(a,'boom',()=>{for(const g of a.horde.grunts)if(!g.dead&&g.landed){const dx=g.x-f.x,dz=g.z-f.z;if(Math.hypot(dx,dz)<5)hurtGrunt(a,g,OVERBLAST_DMG*boomMul(a),dx||.01,dz,12,true);}});
}

// 기운 구슬 사냥꾼: 단계마다 보따리 좀비 도망 시간 +1.5초, 기운 구슬 수명·끌어오는 범위 +35% 2배
export const cardCarrierEscape=a=>1.5*playerLv(a,'coreHunter');
export const cardCoreMul=a=>1+.35*playerLv(a,'coreHunter');

// ── 합체 효과 숫자 (여기만 고치면 됨)
// 두 번째 6장 숫자
export const FUSE2={execHp:.3,execMul:3,galeR:3,galeDmg:30,galeKnock:9,ripperMul:2,jackChance:.1,jackBolts:6,scatterN:24,scatterDmg:12,shockR:2.8,shockDmg:15,shockKnock:9,shockCool:1.5};
const SAW_RANGE=2.6,SAW_DMG=34,MISSILE_EVERY=2.5,MISSILE_RANGE=7,MISSILE_FLY=.45,MISSILE_DMG=18,MISSILE_R=2.3,REGEN_HEAL=3,REACTOR_TIME=.4;

// 방마다 합체 효과가 처음 터질 때 한 번: 머리 위에 금색 이름 + 금빛 고리 (어떤 카드가 한 일인지 알게)
// 짝 효과가 방마다 처음 켜질 때 머리 위에 짝 이름 한 번
function pairProc(a,id,at){
  const room=a.run?.room??-1;if(a.pairRoom!==room){a.pairRoom=room;a.pairShown=new Set();}
  famHit(a,'pair:'+id);
  if(a.pairShown.has(id))return;a.pairShown.add(id);
  a.event('fuseCue',PAIRS[id].name+'!',{owner:0,cue:'name',x:at.x,y:3.4,z:at.z});
}
function fuseProc(a,id,at){
  const room=a.run?.room??-1;if(a.fuseRoom!==room){a.fuseRoom=room;a.fuseShown=new Set();}
  if(a.fuseShown.has(id))return;a.fuseShown.add(id);
  a.effects.push({type:'shockRing',x:at.x,z:at.z,y:.3,life:.45,max:.45,big:true});
  a.event('fuseCue',CARDS[id].name+'!',{owner:0,cue:'name',x:at.x,y:3.4,z:at.z});
}

// 매 프레임 (run.js updateRun이 부름): 계속 움직이는 합체 카드
// ── 발사체 숫자 (여기만 고치면 됨)
const WAVE_SPEED=15,WAVE_LIFE=.55,WAVE_SPREAD=.38,MISSILE_SPEED=9,MISSILE_HOME=5,MISSILE_BLAST=1.3,MISSILE_HIT=12,PELLET_DMG=16,LASER_DMG=34;
// 돌격 사수(짝): 대시 중과 대시가 끝난 뒤 GUNNER_TIME초 동안 발사체 피해 ×GUNNER_MUL (a.gunnerT)
const shotMul=a=>(famOn(a,'shot',3)?1.3:1)*(a.gunnerT>0?GUNNER_MUL:1),shotSize=a=>famOn(a,'shot',5)?1.6:1;

// 대시를 시작할 때 / 끝날 때 / 시간마다 나가는 발사체
function shotUpdate(a,P,dt){
  const dashing=P.lungeTimer>0,start=dashing&&!a.dashWas,end=!dashing&&a.dashWas;a.dashWas=dashing;
  if(pairOn(a,'gunner')){const was=a.gunnerT>0;a.gunnerT=dashing?GUNNER_TIME:Math.max(0,(a.gunnerT||0)-dt);if(!was&&a.gunnerT>0)pairProc(a,'gunner',P);}else a.gunnerT=0;
  const ang=P.attackAngle??P.angle??0,mul=shotMul(a),size=shotSize(a);
  if(start&&P.robot>0)fireLaser(a,P,LASER_DMG*(P.overPow||1)*mul); // 각성 중엔 카드 없이도 빛줄기
  const wave=playerLv(a,'bladeWave');
  if(start&&wave){const n=playerLv(a,'crossWave')?3:1;for(let i=0;i<n;i++)spawnShot(a,{kind:'wave',x:P.x,z:P.z,ang:ang+(i-(n-1)/2)*WAVE_SPREAD,speed:WAVE_SPEED,life:WAVE_LIFE,r:.8*size,dmg:waveDmg(wave)*mul,pierce:true,knock:5});fuseProc(a,'crossWave',P);a.event('pshot','',{owner:0});}
  const guard=playerLv(a,'dashGuard');
  if(start&&guard&&(P.shield||0)<DASH_GUARD_MAX){const was=P.shield||0;P.shield=Math.min(DASH_GUARD_MAX,was+DASH_GUARD*guard);famHit(a,'tech',P.shield-was,'block');a.event('lootPick','',{owner:0,x:P.x,y:2,z:P.z});}
  const boom=playerLv(a,'dashBoom');
  if(end&&boom){a.effects.push({type:'shockRing',x:P.x,z:P.z,y:.3,life:.35,max:.35});a.burst?.(P.x,P.z,0xff7a3a,14);a.shake=Math.max(a.shake||0,.08);a.event('missileHit','',{owner:0,x:P.x,z:P.z});
    withFam(a,cardFam('dashBoom'),()=>{for(const g of a.horde.grunts)if(!g.dead&&g.landed){const dx=g.x-P.x,dz=g.z-P.z;if(Math.hypot(dx,dz)<DASH_BOOM_R)hurtGrunt(a,g,dashBoomDmg(boom)*boomMul(a),dx||.01,dz,4,true);}});}
  if(end&&playerLv(a,'galeDash'))galeBurst(a,P);
  if(end&&playerLv(a,'scatterShot')){for(let i=0;i<SCATTER_N;i++)spawnShot(a,{kind:'pellet',x:P.x,z:P.z,ang:i*Math.PI*2/SCATTER_N,speed:12,life:.45,r:.35*size,dmg:PELLET_DMG*mul,knock:3});a.event('pshot','',{owner:0});}
  const ms=playerLv(a,'shoulderMissile');
  if(ms){a.missileT=(a.missileT??1)-dt;if(a.missileT<=0){const tgt=nearestTarget(a,P.x,P.z,9);if(!tgt)a.missileT=.3;else{
    a.missileT=2.8-.4*ms;const storm=playerLv(a,'missileStorm'),n=(storm?3:1)*(famOn(a,'shot',5)?2:1);
    for(let i=0;i<n;i++){const side=(i%2?1:-1)*(1+Math.floor(i/2))*.5;spawnShot(a,{kind:'missile',seed:i*1.7+a.missileT,lead:i===0,x:P.x,z:P.z,ang:(P.angle||0)+Math.PI+side,speed:MISSILE_SPEED,life:2.4,r:.4*size,home:MISSILE_HOME,blast:MISSILE_BLAST*(storm?2:1)*size*(pairOn(a,'bomber')?BOMBER_R:1),dmg:MISSILE_HIT*mul*boomMul(a)});}
    if(storm)fuseProc(a,'missileStorm',P);a.event('pshot','',{owner:0});}}}
  shurikenTick(a,P,dt,playerLv(a,'shuriken'),end&&playerLv(a,'shurikenStorm'),mul,size,famOn(a,'shot',5));
  orbitTick(a,P,dt,playerLv(a,'shurikenStorm'),playerLv(a,'shuriken'),mul,size,famOn(a,'shot',5));
  updatePlayerShots(a,dt);
}

// 회오리 대시: 대시가 끝난 자리에서 회오리 충격파
function galeBurst(a,P){
  a.effects.push({type:'shockRing',x:P.x,z:P.z,y:.3,life:.45,max:.45,big:true},{type:'fxSaw',x:P.x,z:P.z,y:.5,r:FUSE2.galeR,life:.4,max:.4});
  a.burst?.(P.x,P.z,0x6fe8ff,22);fuseProc(a,'galeDash',P);a.event('sawHit','',{owner:0});
  withFam(a,cardFam('galeDash'),()=>{for(const g of a.horde.grunts)if(!g.dead&&g.landed){const dx=g.x-P.x,dz=g.z-P.z;if(Math.hypot(dx,dz)<FUSE2.galeR)hurtGrunt(a,g,FUSE2.galeDmg*shotMul(a),dx||.01,dz,FUSE2.galeKnock,true);}});
}
// 내가 맞았을 때 (core.js damage가 부름). 반격 갑옷: 주변 좀비에게 전기 충격파
export function cardOnHurt(a,f){
  if(f.id!==0||!a.horde||!playerLv(a,'shockArmor')||(a.shockArmorT||0)>0)return;
  a.shockArmorT=FUSE2.shockCool;
  a.effects.push({type:'shockRing',x:f.x,z:f.z,y:.4,life:.4,max:.4,big:true},{type:'shockRing',x:f.x,z:f.z,y:.6,life:.25,max:.25});
  a.burst?.(f.x,f.z,0x6fb8ff,20);a.shake=Math.max(a.shake||0,.15);fuseProc(a,'shockArmor',f);a.event('counter','',{owner:0});
  famHit(a,cardFam('shockArmor'));withFam(a,cardFam('shockArmor'),()=>{for(const g of a.horde.grunts)if(!g.dead&&g.landed){const dx=g.x-f.x,dz=g.z-f.z;if(Math.hypot(dx,dz)<FUSE2.shockR)hurtGrunt(a,g,FUSE2.shockDmg,dx||.01,dz,FUSE2.shockKnock,true);}});
}

// 수호 장승 소환: every초마다 (카드 단계 + 세트 보너스)개가 검객 둘레에 솟아나 life초 동안 가까운 좀비에게 돌을 던지고 사라짐
// 밸런스: 예전 '계속 서 있는 장승'(17 피해 · 1.08초) 1개 ≈ 초당 15.7. 지금은 0.6초마다 던지고 7/12 시간만 있음 ≈ 초당 16.5 → 거의 같음
//         대신 늘 검객 곁에 나타나서 싸움 한가운데를 도와줌. 싸움 중(fight)일 때만 나옴
export const JANG_SUM={every:12,life:10,quick:.55,ring:1.6};   // life: 3초 박자로 쿵 3번(9초) 할 시간 (core.js JANG_STOMP.count)
function jangSummon(a,dt){
  for(const t of a.turrets||[])if(t.summon&&!t.poof&&t.life<=.12){t.poof=1;a.burst?.(t.x,t.z,0xc98f5c,8);a.effects.push({type:'shockRing',x:t.x,z:t.z,y:.2,life:.3,max:.3});}   // 사라질 때 흙먼지
  const r=a.run,p=a.fighters[0];if(!r||!p||p.respawn>0)return;
  const n=playerLv(a,'turret')+(p.jangBonus||0);if(!n)return;
  if(r.phase!=='fight'){r.jangT=Math.min(r.jangT??1,1.5);return;}
  r.jangT=(r.jangT??1)-dt;if(r.jangT>0)return;r.jangT=JANG_SUM.every;
  const L=a.layout||{},ex=9.2*(L.xScale||1),ez=7.2*(L.zScale||1);
  for(let i=0;i<n;i++){const ang=(p.angle||0)+Math.PI*.5+i*Math.PI*2/n,x=Math.max(-ex,Math.min(ex,p.x+Math.sin(ang)*JANG_SUM.ring)),z=Math.max(-ez,Math.min(ez,p.z+Math.cos(ang)*JANG_SUM.ring));
    a.turrets.push({anchor:false,x,z,life:JANG_SUM.life,maxLife:JANG_SUM.life,hp:60,cool:.25+i*.12,age:0,owner:0,type:'cannon',module:null,runTurret:true,quick:JANG_SUM.quick,summon:true});
    a.effects.push({type:'shockRing',x,z,y:.2,life:.4,max:.4});a.burst?.(x,z,0xc98f5c,10);}
  a.event('assemble',n>1?`수호 장승 ${n}개 등장!`:'수호 장승 등장!',{owner:0,x:p.x,y:3,z:p.z});
}
export function cardUpdate(a,dt){jangSummon(a,dt);cloneUpdate(a,dt,playerLv(a,'clone'));
  const P=a.fighters[0];if(!P||!a.horde)return;
  if(a.shockArmorT>0)a.shockArmorT-=dt;
  shotUpdate(a,P,dt);
  // 칼바람 돌진: 대시 베기 중 몸 둘레에 칼바람 고리가 돌며 닿는 좀비를 한 번씩 썰기
  if(playerLv(a,'sawDash')){
    if(P.lungeTimer>0){
      if(!a.sawOn){a.sawOn=true;a.sawNo=(a.sawNo||0)+1;a.sawHit=false;a.effects.push({type:'fxSaw',x:P.x,z:P.z,y:.6,r:SAW_RANGE,life:.45,max:.45});}
      for(const g of a.horde.grunts)if(!g.dead&&g.landed&&g.sawNo!==a.sawNo&&Math.hypot(g.x-P.x,g.z-P.z)<SAW_RANGE){
        g.sawNo=a.sawNo;withFam(a,cardFam('sawDash'),()=>hurtGrunt(a,g,SAW_DMG,g.x-P.x||.01,g.z-P.z,6,false));
        a.effects.push({type:'fxCrit',x:g.x,z:g.z,y:1,life:.3,max:.3});
        if(!a.sawHit){a.sawHit=true;fuseProc(a,'sawDash',P);a.event('sawHit','',{owner:0});}
      }
    }else a.sawOn=false;
  }
  // 미사일 장승: 장승마다 2.5초에 한 번 미사일을 쏘고, 날아가 떨어진 자리에서 폭발
  if(playerLv(a,'missileTurret'))for(const t of a.turrets||[]){
    if(!t.runTurret||t.life<=0)continue;
    t.missile=(t.missile??1)-dt;if(t.missile>0)continue;
    let best=null,bd=MISSILE_RANGE;
    for(const g of a.horde.grunts)if(!g.dead&&g.landed){const d=Math.hypot(g.x-t.x,g.z-t.z);if(d<bd){bd=d;best=g;}}
    if(!best){t.missile=.4;continue;}
    t.missile=MISSILE_EVERY;
    (a.missiles||(a.missiles=[])).push({x0:t.x,z0:t.z,x:best.x,z:best.z,t:0});
    a.effects.push({type:'fxMissile',x:t.x,z:t.z,y:1,tx:best.x,tz:best.z,life:MISSILE_FLY,max:MISSILE_FLY});
    a.event('missileFire','',{owner:0});
  }
  if(a.missiles?.length){
    for(const m of a.missiles){m.t+=dt;if(m.t<MISSILE_FLY)continue;m.done=true;const {x,z}=m;
      a.effects.push({type:'shockRing',x,z,y:.25,life:.35,max:.35,big:true},{type:'fxBlast',x,z,y:.5,lv:2,life:.55,max:.55});
      a.shake=Math.max(a.shake||0,.12);fuseProc(a,'missileTurret',{x,z});a.event('missileHit','',{owner:0});
      withFam(a,cardFam('missileTurret'),()=>{for(const g of a.horde.grunts)if(!g.dead&&g.landed&&Math.hypot(g.x-x,g.z-z)<MISSILE_R)hurtGrunt(a,g,MISSILE_DMG*boomMul(a),g.x-x||.01,g.z-z,6,false);});}
    a.missiles=a.missiles.filter(m=>!m.done);
  }
}
