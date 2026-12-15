import {ease,RAID_GROUND_START} from '../sortie-timeline';
import {RAID_HIT} from '../sortie-raid';

export const start=RAID_GROUND_START;
const release=RAID_HIT-.103;
export function framing(t:number){
 return .266*ease((t-start+.32)/.62)*(1-ease((t-release+.26)/.41));
}
export function exposure(t:number){
 const out=1-ease((t-release+.127)/.127);
 return {eye:ease((t-start)/.095)*out,grip:ease((t-start-.212)/.123)*out};
}

export const count=13,rest=4;
// Two gusts with different durations, a recoil, then long quiet holds.
// The advancing front reaches short fringe before the long hanging curl.
const keys=[[0,0],[.24,.12],[.68,1],[.96,.8],[1.44,-.5],[1.8,.12],[2.16,0],
 [3.1,0],[3.67,.53],[3.97,.3],[4.28,.71],[4.88,-.22],[5.23,.08],[5.76,0]];
export function poseIndex(age:number,rose:boolean,i:number){
 const phase=age-(rose?[.12,.41,.28]:[0,.11,.19,.072])[i]-(rose?1.87:1.04);
 if(phase<0)return rest;
 const t=(phase*(rose?.92:1.04))%7.28;
 for(let j=1;j<keys.length;j++){
  const [a,u]=keys[j-1],[b,v]=keys[j];
  if(t<b)return rest+Math.round(8*(u+(v-u)*ease((t-a)/(b-a))));
 }
 return rest;
}
