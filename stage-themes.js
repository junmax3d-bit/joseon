import {themeIndex} from './campaign-index.js';
export const THEMES=[
 {id:0,name:'장터 마당',floor:0x9a7a52,edge:0x4a3626,accent:0xffc46b,sky:0x3a2a40,event:'위험 부적 없음',period:0,damage:0},
 {id:1,name:'대숲길',floor:0x2e4a3e,edge:0x1c2a26,accent:0x7dffb0,sky:0x1a2a30,event:'중앙 용암 분출',period:18,damage:12},
 {id:2,name:'도깨비 궁궐',floor:0x7a7a88,edge:0x3a3248,accent:0xff6fb0,sky:0x2a2040,event:'중앙 전기 방전',period:16,damage:14},
 {id:3,name:'안개 늪',floor:0x5a4a36,edge:0x22343a,accent:0x5fe8d8,sky:0x163038,event:'냉각 가스 분사',period:14,damage:14},
 {id:4,name:'무너진 산성',floor:0x5a5058,edge:0x2a2430,accent:0xc78cff,sky:0x281e34,event:'플라스마 폭주',period:12,damage:16}
];
export const themeForStage=i=>THEMES[themeIndex(i)];
export const WARNING_SECONDS=3,ACTIVE_SECONDS=3,HAZARD_RADIUS=2.3;
export function hazardState(elapsed,period){if(!period)return {phase:'idle',progress:0,remaining:0};const cycle=elapsed%period,progress=cycle-(period-WARNING_SECONDS-ACTIVE_SECONDS);if(progress<0)return {phase:'idle',progress:0,remaining:Math.ceil(-progress)};return {phase:progress<WARNING_SECONDS?'warning':'active',progress:progress+.001,remaining:Math.max(1,Math.ceil((progress<WARNING_SECONDS?WARNING_SECONDS:WARNING_SECONDS+ACTIVE_SECONDS)-progress))};}
