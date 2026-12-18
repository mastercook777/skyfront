import type {HeroFrame,Upgrade,UpgradeId} from './hero';

// Evaluate only the cards actually offered, using the same visible battlefield
// and existing abilities as the player. No combat or economy modifiers.
export type VanguardUpgradeContext={
 opponent:HeroFrame;health:number;
 enemyArmor:number;enemyGround:number;
 nearbyAllies:number;damagedAllies:number;alliedCapturers:number;
 friendlyPosts:number;enemyPosts:number;
 diveLandings:number;flightShare:number;freshDrops:number;fieldTransfers:number;
 cargoFull:boolean;fieldWaiting:boolean;
};
export function chooseVanguardUpgrade(offers:readonly Upgrade[],chosen:readonly Upgrade[],c:VanguardUpgradeContext):Upgrade|undefined{
 const has=(id:UpgradeId)=>chosen.some(u=>u.id===id);
 const count=(branch:Upgrade['branch'])=>chosen.filter(u=>u.branch===branch).length;
 const underPressure=c.health<=.65;
 const bastion=c.opponent==='bastion';
 const airlift=c.freshDrops+c.fieldTransfers;
 const scores:Record<UpgradeId,number>={
  armor:78+(underPressure?20:0)+(bastion?8:0),
  twin:69,
  pierce:48+Math.min(24,c.enemyArmor*8),
  missiles:67+Math.min(9,c.enemyGround*2)+(has('missileCycle')?9:0),
  missileCycle:65+(has('missiles')?12:0),
  engine:46+(c.flightShare>.6?12:0)+Math.min(14,airlift*3),
  cargo:32+(c.cargoFull&&c.fieldWaiting?32:0)+Math.min(18,airlift*3),
  takeoff:53+(bastion?8:0)+(underPressure?8:0)+Math.min(8,c.diveLandings*4),
  shield:46+Math.min(28,c.freshDrops*7),
  aura:56+Math.min(24,c.nearbyAllies*6),
  shock:49+Math.min(16,c.diveLandings*8)+Math.min(12,c.enemyGround*3),
  repair:64+(underPressure?24:0)+Math.min(18,c.damagedAllies*6),
  reinforce:51+(c.friendlyPosts<c.enemyPosts?12:0)+(c.alliedCapturers<2?12:0),
  // Vanguard never receives these; leave them unpreferred defensively.
  gatlingBoost:0,gatlingSpinup:0,salvoReload:0,salvoMobility:0,
 };
 const score=(u:Upgrade)=>scores[u.id]-count(u.branch)*(u.branch==='logistics'?13:6);
 // Stable tie-breaking preserves the order of the legal offer.
 return offers.reduce<Upgrade|undefined>((best,u)=>!best||score(u)>score(best)?u:best,undefined);
}
