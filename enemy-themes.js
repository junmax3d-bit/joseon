import {themeIndex} from './campaign-index.js';
// Reuse existing robot meshes; each faction has a distinct silhouette and tradeoff.
export const ENEMY_THEMES=[
 {name:'뱃사공 좀비',frame:'scout',colors:[0xc7804f,0xe0aa63,0xa85f43],hp:0,damage:0,speed:0,craft:0,desc:'균형형 · 기본 난투'},
 {name:'불 갑옷 좀비',frame:'heavy',colors:[0xef6542,0xff9b43,0xc84939],hp:12,damage:2,speed:-.3,craft:0,desc:'두꺼운 갑옷 · 느린 이동'},
 {name:'힘센 주먹 좀비',frame:'striker',colors:[0xe6c34e,0xf39a3b,0xb5ca55],hp:-8,damage:3,speed:-.08,craft:0,desc:'큰 타격 팔 · 높은 공격력'},
 {name:'얼음 날쌘 좀비',frame:'runner',colors:[0x65cee2,0x8fb9ed,0x57aeb7],hp:-10,damage:-2,speed:.5,craft:0,desc:'날개형 추진부 · 빠른 이동'},
 {name:'도깨비 방패 좀비',frame:'sentinel',colors:[0xb182db,0xdb81c9,0x8e8bcc],hp:15,damage:1,speed:-.2,craft:1,desc:'방패형 중갑옷 · 높은 생존력'}
];
export const enemyTheme=stage=>ENEMY_THEMES[themeIndex(stage)];
export const campaignPlayerCount=stage=>stage<5?2:stage<14?3:4;
export const ENEMY_ARCHETYPES={
 scout:{name:'떠도는 좀비',hp:0,damage:0,speed:0,craft:0,role:'striker',devices:['cannon'],counter:'균형형 · 공격 예고 뒤 반격'},
 heavy:{name:'갑옷 좀비',hp:12,damage:2,speed:-.3,craft:0,role:'striker',devices:['cannon','mine'],counter:'느리고 튼튼함 · 거리를 벌려 투척'},
 engineer:{name:'짐꾼 좀비',hp:-10,damage:-2,speed:0,craft:4,role:'engineer',devices:['repair','cannon'],counter:'부적 지속이 김 · 치료 부적부터 깨기'},
 striker:{name:'주먹 좀비',hp:-8,damage:3,speed:-.08,craft:0,role:'striker',devices:['rapid','cannon'],counter:'공격력이 높음 · 강타 예고 때 이탈'},
 runner:{name:'날쌘 좀비',hp:-10,damage:-2,speed:.5,craft:0,role:'thrower',devices:['frost','cannon'],counter:'빠르고 투척을 활용 · 낮은 생명을 집중 공격'},
 sentinel:{name:'방패 좀비',hp:15,damage:1,speed:-.2,craft:1,role:'striker',devices:['shield','cannon'],counter:'방어 부적 활용 · 보호막 부적을 먼저 깨기'}
};
export const ENEMY_IDENTITY_COLORS={scout:0xc7804f,heavy:0xef493e,engineer:0x43bd70,striker:0xf0cb3f,runner:0x52d4e7,sentinel:0xb779e8};
export const ENEMY_SPEED_RATIOS={scout:1,heavy:.75,engineer:.9,striker:.9,runner:1.25,sentinel:.8};
export const ENEMY_TACTICS={scout:'짧은 공격을 피한 뒤 반격',heavy:'강타 준비 중 옆으로 회피 · 느린 갑옷기에 상자 투척',engineer:'초록 치료 부적부터 깨기 · 회복 구역 밖으로 밀기',striker:'팔을 당기는 강타 예고 회피 · 공격 후 멈춘 순간 반격',runner:'빠른 추격 대신 기운 구슬 선점 · 투척 방향에서 옆으로 회피',sentinel:'보호막 부적 깨기 · 보호 구역 밖으로 유인'};
const ROSTERS=[['scout'],['heavy','engineer'],['striker','engineer','heavy'],['runner','engineer','heavy'],['sentinel','striker','engineer']];
export function enemyRoster(stage){const t=enemyTheme(stage),base=ENEMY_ARCHETYPES[t.frame];return (stage>=24?[['scout','runner','engineer'],['heavy','engineer','striker'],['striker','heavy','engineer'],['runner','engineer','heavy'],['sentinel','striker','engineer'],['sentinel','heavy','engineer']][stage-24]:ROSTERS[themeIndex(stage)]).slice(0,campaignPlayerCount(stage)-1).map((frame,i)=>{const a=ENEMY_ARCHETYPES[frame];const equipment=roundEquipment(stage,i),e=ENEMY_EQUIPMENT[equipment];return {...a,frame,speedRatio:ENEMY_SPEED_RATIOS[frame]*(stage<5?[.55,.60,.65,.70,.75][stage]:1),tactic:ENEMY_TACTICS[frame],color:ENEMY_IDENTITY_COLORS[frame],theme:themeIndex(stage),equipment,name:e?a.name+' · '+e.name:a.name,feature:e?.feature,role:a.role,counter:e?.counter||a.counter,armor:e?.armor||0,duration:e?.duration||8,throwBonus:e?.throwBonus||0,hpDelta:a.hp-base.hp,damageDelta:a.damage-base.damage+(e?.damage||0),speedDelta:a.speed-base.speed+(e?.speed||0),craftDelta:a.craft-base.craft+(e?.craft||0)};});}

export const enemyFrameColor=(frame,id)=>ENEMY_THEMES.find(t=>t.frame===frame)?.colors[id-1]??[0x7cb581,0x55bd9a,0x9cbd5d][id-1];
export const ENEMY_EQUIPMENT={
 scanner:{name:'삿갓',feature:'큰 탐색 안테나 · 기본형',counter:'공격 예고를 피한 뒤 반격',damage:0,speed:0,craft:0,armor:0,duration:8,throwBonus:0},
 tool:{name:'보따리',feature:'대형 보따리과 갈래 공구 팔 · 부적 +2초',counter:'재료 수집을 방해하고 설치 부적부터 깨기',damage:0,speed:-.05,craft:2,armor:0,duration:8,throwBonus:0,role:'engineer'},
 battery:{name:'덩치 좀비',feature:'쌍둥이 청록 탱크 · 각성 +1초',counter:'기운 구슬 2개를 모았을 때 강타나 투척으로 탈취',damage:0,speed:0,craft:0,armor:0,duration:9,throwBonus:0},
 hammer:{name:'몽둥이',feature:'커진 어깨와 대형 타격 팔 · 타격 +0.7',counter:'정면 맞싸움을 피하고 공격 후 빈틈을 노리기',damage:.7,speed:-.05,craft:0,armor:0,duration:8,throwBonus:0,role:'striker'},
 claw:{name:'갈고리',feature:'한쪽 대형 집게와 관문 헤드 · 투척 +3',counter:'상자를 먼저 확보하고 투척 방향에서 옆으로 이탈',damage:0,speed:0,craft:0,armor:0,duration:8,throwBonus:3,role:'thrower'},
 guard:{name:'나무 방패',feature:'넓은 나무 방패과 두꺼운 머리 갑옷 · 피해 8% 감소',counter:'느린 이동을 이용해 부적과 투척으로 압박',damage:0,speed:-.08,craft:0,armor:.08,duration:8,throwBonus:0},
 fins:{name:'짚신',feature:'넓게 펼친 짚신 · 이동 +0.15',counter:'추격보다 기운 구슬 위치를 선점하고 접근 때 강타',damage:0,speed:.15,craft:0,armor:0,duration:8,throwBonus:0}
};
const ROUND_EQUIPMENT=[['scanner','tool','battery','hammer','claw'],['guard','hammer','tool','battery','claw'],['hammer','battery','tool','guard','claw'],['fins','claw','battery','tool','guard']];
export function roundEquipment(stage,slot=0){const theme=themeIndex(stage);return theme<4?ROUND_EQUIPMENT[theme][(stage%5+slot*2)%5]:null;}
