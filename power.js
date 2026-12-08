// 전투력: 검객의 생명·공격·특성을 숫자 하나로 (궁수의 전설식).
// 대장간(검객·강화 화면)과 챕터 화면이 같이 쓴다. 챕터마다 권장 전투력(chapters.js power)과 비교해 준비됐는지 보여 준다.
// 계산: √(버티는 힘 × 때리는 힘) × 10 + 방 회복·특성 덤
//   버티는 힘 = 생명(+시작 보호막 절반, 주기 보호막) ÷ (1 − 받는 피해 감소)
//   때리는 힘 = 기본 타격(14 + 공격 보너스) × (1 + 치명타 확률 ÷ 2)
import {runOptions} from './run-meta.js';
import {CHAPTERS,chapterOf,hardOn} from './chapters.js';

export {powerOf,powerEdge,EDGE} from './power-math.js';
import {powerOf} from './power-math.js';
// 지금 프로필(장착 검객)의 전투력. frame을 주면 그 검객으로 바꿨을 때
export const playerPower=(p,frame=p.frame)=>powerOf(runOptions(frame===p.frame?p:{...p,frame}));
// 강화 하나를 한 단계 올렸을 때의 전투력 (강화 화면 '→' 미리보기)
export const powerAfter=(p,k)=>powerOf(runOptions({...p,upgrades:{...p.upgrades,[k]:p.upgrades[k]+1}}));
// 챕터 권장 전투력과 비교: ok(넉넉) · close(조금 모자람, 90% 이상) · low(많이 모자람)
export function powerCheck(p,chapter){const need=chapterOf(chapter,hardOn(p.chapter)).power||0,have=playerPower(p);return {need,have,state:have>=need?'ok':have>=need*.9?'close':'low'};}
