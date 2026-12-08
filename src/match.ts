export const HQ_HP=800,MATCH_SECONDS=420,RESPAWN_SECONDS=7;
export type Outcome='playing'|'victory'|'defeat'|'draw';
export class Match {
 blue=HQ_HP;orange=HQ_HP;elapsed=0;respawn=0;deaths=0;outcome:Outcome='playing';
 reset(){this.blue=this.orange=HQ_HP;this.elapsed=this.respawn=this.deaths=0;this.outcome='playing';}
 damage(team:'blue'|'orange',amount:number){if(this.outcome!=='playing')return;this[team]=Math.max(0,this[team]-Math.max(0,amount));}
 update(dt:number,bluePosts:number,orangePosts:number){if(this.outcome!=='playing')return;this.elapsed=Math.min(MATCH_SECONDS,this.elapsed+dt);
 if(this.blue===0||this.orange===0)this.outcome=this.blue===this.orange?'draw':this.orange===0?'victory':'defeat';
 else if(this.elapsed>=MATCH_SECONDS)this.outcome=this.blue===this.orange?(bluePosts===orangePosts?'draw':bluePosts>orangePosts?'victory':'defeat'):this.blue>this.orange?'victory':'defeat';
 }
 tickRespawn(dt:number,alive:boolean){if(alive||this.outcome!=='playing')return false;if(this.respawn<=0){this.respawn=RESPAWN_SECONDS;this.deaths++;return false;}this.respawn=Math.max(0,this.respawn-dt);return this.respawn===0;}
}
