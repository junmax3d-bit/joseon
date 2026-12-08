// 새 효과음(ElevenLabs로 만든 mp3) 이름표: 게임 사건 → 소리 파일 이름.
// 파일(assets/sfx/<이름>.mp3)이 아직 없으면 combat-audio.js의 옛 소리로 자동으로 돌아갑니다.
// 소리를 만드는 글 설명은 조선검객/소리만들기/make_sounds.ps1 에 같은 이름으로 들어 있어요.
// 2026-12-04 사용자 「뾱 소리 아예 없애기」: foeSkill(뾱)을 쓰던 사건을 모두 다른 소리로 (좀비 끙·심지·약초 등)
export const SFX_EVENT={
 // 공격·피격
 whiff:'swing',lunge:'dash',grabMiss:'swing',
 // 4타 연속 베기: 타마다 다른 소리 (hero-combo.js)
 slash1:'slash1',slash2:'slash2',slash3:'slash3',slash4:'slash4',whirlSkill:'whirlSkill',awaken:'awaken',whirlHit:'whirlHit',inkFocus:'inkFocus',inkDraw:'inkDraw',inkBurst:'inkBurst',
 hit:'punch',shotHit:'punch',warningHit:'punch',chargeBroken:'punch',dashStop:'punch',
 weakHit:'weakHit',blockHit:'punch',
 chargeStart:'chargeUp',chargeFull:'chargeFull',chargeSmash:'smash',ultimate:'smash',
 grabStart:'grab',grabThrow:'throw',throwHit:'crash',
 pshot:'bladeWave',missileFire:'missile',missileIgnite:'missile',missileHit:'boomSmall',laser:'laser',laserStart:'laser',
 // 대시·회피
 issenDash:'inkDraw',issenCut:'inkBurst',issenReady:'chargeFull',execReady:'stun',execute:'inkBurst',lastKill:'perfect',
 dashStart:'dash',dodge:'dash',perfectDodge:'perfect',perfectDash:'perfect',
 dashOverheat:'overheat',dashMulti:'smash',dashCooled:'cooled',noAmmo:'denied',lungeCool:'denied',
 // 적
 gruntDown:'boneCrunch',zombieDie:'zombieDie',gruntChain:'perfect',gruntSlam:'crash',gruntRingOut:'ringOut',ringOut:'ringOut',
 bomberFuse:'fuse',bomberBlast:'boom',barrelBoom:'boom',bossBlast:'boom',
 chargerPrep:'zombieRise',darkRise:'soulWail',darkWail:'soulWail',dashSkill:'dashSkill',shooterAim:'zombieRise',chargerDash:'chargerRush',rollerAim:'zombieRise',gruntAmbush:'zombieRise',gruntJump:'swing',campWake:'hordeRoar',nestDown:'bossDown',nestIntro:'hordeDrum',nestBurst:'hordeRoar',bowPower:'smash',bowCritShot:'dash',levelUp:'awaken',sicklerAim:'zombieRise',sickleThrow:'throw',sickleHit:'punch',rockRoll:'chargerRush',rockHit:'smash',rockCrush:'crash',rockBreak:'crash',rockSplit:'crash',chargerStun:'stun',shooterFire:'throw',jangStomp:'jangStomp',jangTick:'fortTick',
 guardBlock:'punch',guardBreak:'smash',gruntSplit:'boomSmall',medicHeal:'pickup',moleDig:'grab',moleUp:'crash',frosted:'stun',
 netAim:'zombieRise',netThrow:'throw',netted:'stun',netWiggle:'grab',netFree:'perfect',netBreakout:'smash',netBlock:'pickup',netBlocked:'denied',
 // 보스
 bossSlamWarn:'bossWarn',bossMove:'bossWarn',bossRing:'bossWarn',dashWarning:'bossWarn',
 bossSlam:'bossSlam',bossRage:'bossRoar',bossOpen:'stun',bossDown:'bossDown',
 // 기운 구슬·각성
 runCore:'core',modulePickup:'core',runCoreDrop:'coreDrop',carrierEscape:'coreFade',runCoreFade:'coreFade',
 overload:'overload',goldCore:'overload',robotEnd:'overloadEnd',
 // 줍기
 boltPick:'bolt',lootPick:'pickup',
 // 카드·상점·방
 // 진화 기술 (evolve.js) · 떼가 몰려온다 (horde.js) · 길 위 사건 (road-events.js) — 2026-12-03
 evolvePick:'evolve',evoShuri:'shuriRain',evoWave:'greatWave',evoJang:'bigJang',evoFox:'foxChain',evoBird:'fireBird',
 bowCrit:'weakHit',fireArrow:'boom',thunderArrow:'stun',arrowRain:'hordeRush',alphaSpawn:'hordeRoar',packHowl:'hordeRoar',packPounce:'hordeRush',alphaDown:'bossDown',hordeWave:'hordeDrum',hordeBehind:'hordeDrum',hordeRush:'hordeRush',hordeWaveClear:'fortJackpot',
 rescue:'rescue',allyDown:'coreFade',allyJoin:'fusion',allyShot:'stoneToss',bowDraw:'',bowShot:'arrowWhoosh',/* 2026-12-04 사용자: 당기기·놓기 소리 뺌, 꽂히는 소리만 (빈 글자 = 소리 없음) */bowHit:'arrowHit',swordDraw:'swing',allyHeal:'wellHeal',allyWard:'jangStomp',hayIgnite:'hayIgnite',hayBoom:'hayBoom',cartRoll:'cartRoll',wellHeal:'wellHeal',cageBreak:'crash',roadBarricade:'jangStomp',spitterSpit:'stoneToss',archerVolley:'stoneToss',cannonFire:'boom',firepotThrow:'stoneToss',riceBall:'pickup',
 perkPick:'cardOpen',perkReroll:'reroll',familyBonus:'fusion',fusionPick:'fusion',
 dealPick:'deal',shopBuy:'buy',eventChest:'chest',repairTick:'switch',runRepair:'respawn',
 runRoom:'alarm',
 // 점괘판 (fortune-ui.js) — 전용 소리가 생기기 전엔 비슷한 소리를 빌려 씀
 gearForge:'fortStop',gearMade:'fortWin',gearMadeBig:'fortJackpot',gearSell:'bolt',runSlot:'fortOpen',slotLever:'fortBell',slotTick:'fortTick',slotStop:'fortStop',slotWin:'fortWin',slotSmall:'fortWin',slotJackpot:'fortJackpot',slotMiss:'fortMiss',hordeStart:'alarm',eventAmbush:'alarm',runRule:'ruleOn',
 hordeClear:'roomClear',runRoomClear:'roomClear',runClear:'victory',runDead:'defeat',
 roomShape:'gate',runRegion:'elevator',
 // 부적
 crumbleHit:'crash',scrapBreak:'crash',wallSlam:'crash',blockBreak:'crash',
 sawSwitch:'switch',sawHit:'saw',ventMove:'fuse',shrinkStart:'alarm',fieldWarn:'alarm',
 respawn:'respawn',
 // 조선 검객: 좀비가 땅에서 기어 나옴 · 떼가 몰려옴 · 치명타 · 방 이벤트
 gruntLand:'zombieRise',hordeSurge:'hordeRoar',critHit:'weakHit',runChest:'chest',runShop:'buy',runRest:'respawn',perkOffer:'cardOpen',
 // 조선 검객: 예전 로봇 금속음(쇳소리 땡·철컥)이 나던 사건도 새 소리로
 gruntDamage:'splat',cloneSummon:'switch',magnetPick:'fusion',dropLand:'grab',land:'grab',ko:'enemyDown',robot:'awaken',robotWarning:'coreFade',coreWarning:'coreFade',coreSteal:'coreFade',coreThreat:'bossWarn',counter:'perfect',evade:'dash',selectDevice:'ui',assemble:'switch',repair:'respawn',shot:'enemyShot',deviceBlast:'boom',
};
// 화면 버튼을 누를 때 나는 소리
export const SFX_UI='ui';
// 자주 나는 소리는 높낮이를 조금씩 흔들어 같은 소리 반복이 덜 거슬리게
export const SFX_WOBBLE=new Set(['boneCrunch','zombieDie','splat','zombieRise','swing','punch','dash','enemyDown','bladeWave','enemyShot','crash','pickup','grab','ui']);
// 내 소리가 아니어도 크게 들려야 하는 소리
export const SFX_LOUD=new Set(['inkBurst','inkDraw','awaken','whirlSkill','whirlHit','foeSkill','bossWarn','bossSlam','bossRoar','bossDown','alarm','overload','victory','defeat','roomClear','ringOut']);
// 너무 자주 겹치면 안 되는 소리: 최소 간격(초)
export const SFX_GAP={soulWail:1.2,jangStomp:.1,stoneToss:.12,fortTick:.05,foeSkill:.2,dashSkill:.15,boneCrunch:.06,zombieDie:.18,splat:.08,zombieRise:.12,hordeRoar:1.5,bolt:.035,pickup:.08,enemyShot:.1,bladeWave:.08,punch:.1,crash:.07,ui:.05,fuse:.4,bossWarn:.5,alarm:.8};
// 소리별 크기 (1 = 보통). 아주 자주 나는 소리는 작게, 큰 사건은 크게
export const SFX_LEVEL={soulWail:.5,jangStomp:1.1,inkSeal:1.4,stoneToss:.7,fortTick:.45,fortStop:.85,inkFocus:1.2,inkDraw:1.4,inkBurst:1.6,awaken:1.5,whirlSkill:1.6,whirlHit:1.5,slash4:.8,foeSkill:1.6,dashSkill:1.3,chargerRush:1.25,stun:.9,throw:.9,boneCrunch:.3,zombieDie:.2,splat:.45,zombieRise:.45,hordeRoar:.9,swing:1.0,dash:1.3,bolt:.5,pickup:.6,enemyShot:.8,ui:.45,grab:.7,bladeWave:.6,punch:.25,weakHit:.6,crash:.75,enemyDown:0,cooled:.6,denied:.55,core:.9,coreDrop:.8,saw:.7,fuse:.7,
 bossWarn:1.1,bossSlam:1.2,bossRoar:1.15,bossDown:1.2,overload:1.15,victory:1,roomClear:1,boom:1.05,smash:1.1};
export const SFX_KEYS=[...new Set([...Object.values(SFX_EVENT),SFX_UI])];

// 조선 검객: 낮은 '몽둥이' 바람 소리를 깎아 날카롭게 (이 Hz 아래를 줄임)
export const SFX_HIPASS={dash:1200,slash1:1000,slash2:1000,slash3:900,slash4:700};

// 조선 검객: 한 사건에 소리 하나 더 겹치기 (대시 = 바람 소리 + 칼 휘두르는 소리)
// 특수 좀비가 기술을 쓸 때 '기술 발동' 경고음을 함께 (돌진 준비·돌 겨냥·그물 겨냥은 위 이름표에서 바로 foeSkill)
export const SFX_EXTRA={chestDrop:'smash',chestPick:'core',inkBurst:'smash',whirlHit:'smash',slash4:'whirlSkill',lunge:['swing','dashSkill'],gruntDown:'zombieDie',bomberFuse:'fuse',moleDig:'zombieRise',medicHeal:'wellHeal',guardBlock:'punch'};

// 새 소리 파일이 아직 없을 때 대신 틀 소리 (점괘판 소리는 소리만들기 배치파일을 돌리면 생김)
export const SFX_BACKUP={jangStomp:'bossSlam',inkSeal:'smash',stoneToss:'throw',fortOpen:'cardOpen',fortBell:'reroll',fortTick:'switch',fortStop:'grab',fortWin:'fusion',fortJackpot:'perfect',fortMiss:'denied'};
