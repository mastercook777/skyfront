import {describe,it,expect} from 'vitest';
import {RAID_DROP_START,RAID_GROUND_START} from '../sortie-timeline';
import {raidCargo,entryFlight,RAID_HIT} from '../sortie-raid';
import {deploy,bay,swing} from './deployment';

const frame=(p:number)=>deploy(raidCargo('airlift',p),RAID_DROP_START+p*(RAID_GROUND_START-RAID_DROP_START));
describe('Stage cut',()=>{
 it('releases from the correct bay, retaining forward motion and lane order',()=>{
  for(let i=0;i<3;i++){
   const p=.035+i*.105;
   const latch=entryFlight(RAID_DROP_START+p*(RAID_GROUND_START-RAID_DROP_START));
   const a=frame(p)[i],b=frame(p+.001)[i];
   expect(a.z).toBeCloseTo(latch.z-bay(i),6);
   expect(a.x).toBeCloseTo(latch.x-.55*Math.cos(latch.pitch)-1.05*Math.sin(latch.pitch),6);
   expect(a.y).toBeCloseTo(latch.y-1.05*Math.cos(latch.pitch)+.55*Math.sin(latch.pitch),6);
   expect(b.x).toBeGreaterThan(a.x);
   expect(b.y).toBeLessThan(a.y);
  }
  for(let j=0;j<=120;j++){
   const [a,b,c]=frame(j/120);
   expect(b.z-a.z).toBeGreaterThan(1.07);
   expect(c.z-b.z).toBeGreaterThan(1.07);
  }
 });
 it('stays continuous over touchdown and the cut to ground',()=>{
  for(let i=0;i<3;i++){
   const p=.49+i*.105;
   expect(frame(p-.0001)[i].phase).toBe('falling');
   expect(frame(p+.0001)[i].phase).toBe('grounded');
   for(const k of ['x','y','z','yaw','pitch','roll'] as const){
    expect(frame(p-.0001)[i][k]).toBeCloseTo(frame(p+.0001)[i][k],2);
    expect(frame(1)[i][k]).toBeCloseTo(deploy(raidCargo('ground',0),RAID_GROUND_START)[i][k],6);
   }
  }
 });
 it('crosses the authored contact at the accent without a freeze or reverse',()=>{
  expect(swing(RAID_HIT)).toBeCloseTo(.23/.72,7);
  expect(swing(RAID_HIT+.01)-swing(RAID_HIT-.01)).toBeGreaterThan(.02);
  for(let j=-76;j<49;j++)expect(swing(RAID_HIT+j/100)).toBeLessThanOrEqual(swing(RAID_HIT+(j+1)/100));
 });
});
