import {REGIONS} from './run-map.js';
// 경기 중 배경음악 고르기: 보스가 나오면 보스 곡, 도전 모드는 지역마다 그 지역 곡.
const THEMES=['theme-harbor','theme-forge','theme-power','theme-cooling','theme-reactor'];
export function battleScene(arena,music,fallback){
 const boss=arena.fighters.find(f=>f.boss&&f.respawn<=0&&f.hp>0);
 if(boss&&music.has('boss'))return 'boss';
 const r=arena.run;if(r&&r.region>=0)return THEMES[REGIONS[r.region]?.theme??0]||fallback;
 return fallback;
}
// 매 화면마다 불러도 됨: 곡이 바뀔 때만 실제로 바꿈
export function musicTick(arena,music,started,fallback){
 if(!started||!arena.running||arena.finished)return;
 const want=battleScene(arena,music,fallback);
 if(want&&want!==music.scene)music.setScene(want);
}
