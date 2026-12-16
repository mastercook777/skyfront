import {MathUtils} from 'three'
import {FULL_SALVO_WAVES,FULL_SALVO_WAVE_INTERVAL} from './full-salvo'

const {smoothstep}=MathUtils
const approach=(value:number,target:number,rate:number,dt:number)=>
 target+(value-target)*Math.exp(-rate*dt)

// Presentation only. Sample once per simulation frame, then reuse for both
// the world-space shot sockets and the interpolated draw pose.
export class BastionMotion {
 private load=0
 private mount=0
 private heat=0
 private carry=0
 private time=0
 reset(){this.load=this.mount=this.heat=this.carry=this.time=0}

 advance(dt:number,raise:number,pairs:number,charge:number,elapsed:number|null){
  this.time+=dt
  const active=elapsed!==null
  const ready=smoothstep(charge,0,1)
  // Set the shoulders before release. Snap to the firing line even for a tap.
  const lift=active?1:Math.max(smoothstep(raise,0,1),ready)
  this.carry=Math.max(lift,this.carry-dt/.29)
  this.mount=Math.max(active?1:ready,this.mount-dt/.38)
  this.load=approach(this.load,active?1:ready*.44,active?21:10,dt)
  if(this.load<.0001)this.load=0
  const cooled=this.heat*Math.exp(-dt*1.55)
  this.heat=active?approach(this.heat,1,2.8,dt):Math.max(cooled,Math.min(.58,cooled+pairs*.059))
  const age=active?elapsed-Math.min(FULL_SALVO_WAVES-1,
   Math.floor((elapsed+1e-8)/FULL_SALVO_WAVE_INTERVAL))*FULL_SALVO_WAVE_INTERVAL:Infinity
  const wave=1-smoothstep(age,.012,.13)
  const punch=active?1-smoothstep(elapsed,.025,.24):0
  return {now:this.time*1000,fire:this.carry,salvo:this.mount,brace:this.load,
   heat:this.heat,wave,punch}
 }
}
