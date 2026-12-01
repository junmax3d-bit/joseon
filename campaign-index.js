export const CAMPAIGN_COUNT=30;
export const themeIndex=stage=>stage>=24?[0,1,2,3,4,4][Math.min(5,stage-24)]:Math.min(4,Math.max(0,Math.floor(stage/5)));
