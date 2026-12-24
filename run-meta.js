// 도전(로그라이트) 모드 출전 설정.
// - 도전은 캠페인 경기표와 상관없이 늘 같은 조건으로 시작한다.
//   (예전엔 캠페인 2경기의 '재료 풍년' 규칙·라이벌·적 강화·적 대포가 섞여 들어왔음)
// - 좀비 무리 싸움터를 쓰려고 안쪽 번호(stage 1, mode campaign)는 그대로 두고, 섞이던 값만 여기서 고정한다.
// - 검객 특성·영구 강화·레벨 보상·검객 전용 기능·펫 효과를 run* 숫자로 모은다. run.js / run-cards.js가 읽는다.
import {evoTotals,FRAMES,battleOptions,robotPerks,robotStats} from './progression.js';
import {growthOptions} from './growth.js';
import {gearTotals} from './gear.js';
import {equip} from './retention.js';
import {chapterOf,hardOn} from './chapters.js';
import {applyMastery} from './robot-mastery.js';
import {martialTotals} from './companions.js';

// 정예·보스로 나오는 상대 검객의 기본 조건 (방마다 run.js가 따로 키운다)
export const RUN_FOE={difficulty:1,enemyHpBonus:0,enemyDamageBonus:0,enemySpeedBonus:0,enemyCraftBonus:0,enemyDevices:[],checkpointStage:false,enemyLabel:'정예 사냥꾼',enemyDescription:'방 10개 도전'};
const RUN_STAGE=1; // 좀비 무리 배치가 있는 싸움터 번호 (horde.js HORDE_STAGES)

import {powerOf,powerEdge} from './power-math.js';
export function runOptions(p,paint=p.paint){
 const o=robotPerks(equip(growthOptions(battleOptions(p,RUN_STAGE,'campaign')),'standard',paint));
 const t=evoTotals(p);
 const hard=hardOn(p.chapter),ch=chapterOf(p.chapter?.pick??0,hard);
 const M=martialTotals(p); // 무예 수련 (companions.js MARTIAL)
 const r={...o,...RUN_FOE,run:true,stage:RUN_STAGE,playerCount:2,rule:'도전',richParts:false,runChapter:ch.id,runHard:hard,runFoeDmg:ch.dmg,
  runStartCards:[...(t.cards||[]),...M.card],martialHit:1+M.hit,allyHp:M.allyHp,allyPow:M.allyPow,allyMax:M.allyMax,
  allies:[...(p.story?.allies||[])],bond:{...(p.story?.bond||{})},links:[...(p.story?.links||[])],escort:p.story?.escort||null,saved:p.story?.saved||0, // 합류한 동료 (companions.js) — 길 위 우리에서 구할 수 있음
  runDex:[...(p.fusionDex||[])], // 합체 도감: 이미 찾은 합체 (처음 찾으면 '새 합체 발견!')
  runStartShield:t.startShield||0,
  runBaseDash:(t.dashRate||1)*(1-M.dash),runBaseLunge:(t.lunge||1)*(1+M.lunge),runBaseExtra:(t.dashExtra||0)+M.dashExtra,
  runFirstRare:!!(t.firstRare||o.runFirstRare),
  inkPow:(p.upgrades.ink||0)*.03,inkLen:M.inkLen,inkStart:M.inkStart>0, // 붓 다듬기(대장간) · 서예(수련)
  runRerolls:(o.runRerolls||0)+gearTotals(p).rerolls, // 향낭 (장비 새 종류)
  runRoomHeal:(o.runRoomHeal||0)+p.upgrades.craft*2+(o.petRoomHeal||0)+(t.roomHeal||0)+gearTotals(p).roomHeal+M.roomHeal,
  runRoomShield:(o.runRoomShield||0)+(o.petRoomShield||0)+gearTotals(p).roomShield+M.roomShield, // 철릭·수호 부적
  runBolt:(o.runBolt||0)+(t.bolt||0)+(o.petBolt||0)+gearTotals(p).bolt, // 삿갓
  runReach:gearTotals(p).reach, // 복주머니: 엽전·상자 끌어오는 거리 +% (엽전 자석 카드와 더해짐)
  runOverTime:(o.runOverTime||0)+(o.petOverTime||0),
  runCrit:(robotStats(p).crit||0)+(t.crit||0)+gearTotals(p).crit+M.crit,
  damageReduction:Math.min(.3,(o.damageReduction||0)+(t.damageReduction||0)+gearTotals(p).reduce+M.reduce),
  shieldInterval:t.shieldInterval||0,shieldAmount:t.shieldAmount||0};
 applyMastery(p,r); // 숙련 보너스: 검객들의 LV 5·10·15 보너스가 모든 검객에 (robot-mastery.js)
 // 전투력 우위(power-math.js): 권장 전투력보다 세면 적 공격·체력이 줄고, 모자라면 늘어남 (챕터 2부터)
 const e=powerEdge(powerOf(r),ch.power,ch.id);
 r.runFoeDmg=ch.dmg*e.dmg;r.runBossDmg=ch.bossDmg||1;r.runFoeHp=e.hp;r.runEdge=e.ratio;
 return r;
}

// 대장간 화면에 보여 줄 도전 능력치 요약
export function runSummary(p){const o=runOptions(p);return {hp:o.hp,hit:16+o.damageBonus,roomHeal:5+o.runRoomHeal,options:o};}
