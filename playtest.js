// Local-only, bounded playtest records. Never transmit player data.
export class PlaytestLog{
 constructor(storage){this.storage=storage;this.key='rivet-playtest-v1';this.records=[];try{const data=JSON.parse(storage.getItem(this.key));if(Array.isArray(data))this.records=data.slice(-100);}catch{}}
 add(type,data={}){this.records.push({type,at:new Date().toISOString(),...data});this.records=this.records.slice(-100);try{this.storage.setItem(this.key,JSON.stringify(this.records));}catch{}}
 finish(arena,matchId){this.add('matchEnd',{matchId,stage:arena.options.stage,seconds:Math.round(arena.elapsed),ko:arena.fighters[0].score,deaths:arena.metrics.deaths,firstTransformAt:arena.metrics.firstTransformAt,transforms:arena.metrics.transforms,coreSteals:arena.metrics.coreSteals,coresLost:arena.metrics.coresLost,robotKOs:arena.metrics.robotKOs,crafts:arena.metrics.crafts,throws:arena.metrics.throws,deviceKills:arena.metrics.deviceKills});}
 read(){return JSON.parse(JSON.stringify(this.records));}
}
