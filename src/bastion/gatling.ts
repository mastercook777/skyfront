// VF-02 ground weapon only. Paired rounds, not a rifle's low-frequency hit.
// Keep the original pair scale for Full Salvo. The approved V1 reduction applies
// only to ordinary fire (units, heroes and HQ), not to the separate salvo math.
export const GATLING_INTERVAL=.08,GATLING_SPINUP=.16,GATLING_COAST=.24
export const GATLING_PAIR_DAMAGE_SCALE=1.6*GATLING_INTERVAL/.24
export const GATLING_NORMAL_DAMAGE_SCALE=.85
export const GATLING_HERO_DAMAGE_SCALE=.75
export const gatlingPairDamage=(damage:number,hero:boolean,scale=1)=>damage*scale*GATLING_PAIR_DAMAGE_SCALE*GATLING_NORMAL_DAMAGE_SCALE*(hero?GATLING_HERO_DAMAGE_SCALE:1);
export class GatlingCycle{
 raise=0;spin=0;recoil=0
 private clock=0
 reset(){this.raise=this.spin=this.recoil=this.clock=0}
 update(dt:number,active:boolean,spinup=GATLING_SPINUP){
  dt=Math.max(0,dt)
  this.recoil=Math.max(0,this.recoil-dt/.065)
  if(!active){this.raise=Math.max(0,this.raise-dt/.20);this.spin=Math.max(0,this.spin-dt/GATLING_COAST);this.clock=0;return 0}
  const before=this.spin
  this.raise=Math.min(1,this.raise+dt/.14)
  this.spin=Math.min(1,this.spin+dt/spinup)
  if(this.spin<1)return 0
  this.clock+=Math.max(0,dt-(1-before)*spinup)
  let pairs=0
  if(before<1){pairs++;this.recoil=1}
  while(this.clock+1e-9>=GATLING_INTERVAL){this.clock-=GATLING_INTERVAL;pairs++;this.recoil=1}
  return pairs
 }
}
