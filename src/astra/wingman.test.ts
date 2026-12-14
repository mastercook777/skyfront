import * as T from 'three';
import {describe,it,expect} from 'vitest';
import {createAircraft,type FlightRig,poseAircraft} from '../vehicle';
import {refitFlightR7} from './flight-r6';
import {createR7Wingman} from './wingman';
const rig=(o:T.Group)=>o.userData.flightRig as FlightRig;
describe('R7 standard-issue escort',()=>{
 it('preserves original geometry and animated pivots while adding separate serials',()=>{
  const original=refitFlightR7(createAircraft()),a=createR7Wingman('02'),b=createR7Wingman('03');
  const hull=(o:T.Group)=>{const result:number[][]=[];o.traverse(n=>{if(n instanceof T.Mesh&&!rig(o).plumes.includes(n)&&!n.name.startsWith('r7-wing-serial'))result.push(Array.from(n.geometry.attributes.position.array));});return result;};
  expect(hull(a)).toEqual(hull(original));expect(hull(b)).toEqual(hull(original));
  for(const [o,id] of [[a,'02'],[b,'03']] as const){
   expect(o.userData.escortSerial).toBe(id);
   for(const w of rig(o).wings){const m=w.getObjectByName('r7-wing-serial-'+id) as T.Mesh;expect(m.geometry.attributes.position.count).toBeGreaterThan(24);}
   poseAircraft(o,0,19,40,true);expect(rig(o).plumes.every(p=>p.name==='astra-afterglow')).toBe(true);
  }
  expect(rig(original).plumes[0].name).not.toBe('astra-afterglow');
  expect(rig(a).missileRacks[0].getObjectByName('r7-cooling-grille')).toBeDefined();
 });
 it('does not mutate the shared legacy material palette',()=>{
  const before=createAircraft();const snapshot=(o:T.Group)=>{const out:number[]=[];o.traverse(n=>{if(n instanceof T.Mesh)for(const m of Array.isArray(n.material)?n.material:[n.material])if(m instanceof T.MeshStandardMaterial)out.push(m.color.getHex());});return out;};
  const expected=snapshot(before);createR7Wingman();expect(snapshot(before)).toEqual(expected);expect(snapshot(createAircraft())).toEqual(expected);
 });
});
