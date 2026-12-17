export const HQ_HP=800,MATCH_SECONDS=420,RESPAWN_SECONDS=7;
export function respawnSeconds(level:number){return RESPAWN_SECONDS+2*(level-1);}
export function countDownRespawn(remaining:number,dt:number){
 // Avoid an extra frame from floating-point residue at 60 Hz.
 return remaining-dt<1e-9?0:remaining-dt;
}
export function applyArmorUpgrade(hp:number,maxHp:number,respawning=false){const max=maxHp+25;return {maxHp:max,hp:hp<=0||respawning?0:Math.min(max,hp+25)};}
export type Outcome='playing'|'victory'|'defeat'|'draw';
export type HQDamageSource='hero'|'ground'|'helicopter'|'other';
const damageLedger=()=>({hero:0,ground:0,helicopter:0,other:0});
export class Match {
 hqDamage={blue:damageLedger(),orange:damageLedger()};
 blue=HQ_HP;orange=HQ_HP;elapsed=0;respawn=0;respawnDuration=RESPAWN_SECONDS;deaths=0;outcome:Outcome='playing';
 reset(){this.hqDamage={blue:damageLedger(),orange:damageLedger()};this.blue=this.orange=HQ_HP;this.elapsed=this.respawn=this.deaths=0;this.respawnDuration=RESPAWN_SECONDS;this.outcome='playing';}
 damage(team:'blue'|'orange',amount:number,source:HQDamageSource='other'){if(this.outcome!=='playing'||!Number.isFinite(amount))return;const actual=Math.min(this[team],Math.max(0,amount));this[team]-=actual;this.hqDamage[team][source]+=actual;}
 update(dt:number,bluePosts:number,orangePosts:number){if(this.outcome!=='playing')return;this.elapsed=Math.min(MATCH_SECONDS,this.elapsed+dt);
 if(this.blue===0||this.orange===0)this.outcome=this.blue===this.orange?'draw':this.orange===0?'victory':'defeat';
 else if(this.elapsed>=MATCH_SECONDS)this.outcome=this.blue===this.orange?(bluePosts===orangePosts?'draw':bluePosts>orangePosts?'victory':'defeat'):this.blue>this.orange?'victory':'defeat';
 }
 tickRespawn(dt:number,alive:boolean,level=1){
  if(this.outcome!=='playing')return false;
  if(this.respawn<=0){
   if(alive)return false;
   this.respawn=this.respawnDuration=respawnSeconds(level);
   this.deaths++;
   return false;
  }
  this.respawn=countDownRespawn(this.respawn,dt);
  return this.respawn===0;
 }
}
