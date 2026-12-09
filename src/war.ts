export function warPhase(elapsed:number){return elapsed>=150?{name:'ASSAULT PHASE',cap:48,dispatch:1.0,bays:3}:elapsed>=75?{name:'FRONTLINE ESCALATION',cap:42,dispatch:1.25,bays:3}:{name:'OPENING',cap:36,dispatch:1.5,bays:2};}
export type SalvoProfile={targets:number;perTarget:number;damage:number};
export const VANGUARD_SALVO:SalvoProfile={targets:3,perTarget:2,damage:9};
export function missilePlan(count:number,profile:SalvoProfile={targets:3,perTarget:3,damage:35/3}){const n=Math.max(0,Math.min(profile.targets,Math.floor(count)));return Array.from({length:n*profile.perTarget},(_,i)=>({target:i%n,delay:.16+i*.075,side:i%2===0?-1:1,arc:4.8+Math.floor(i/n)*1.6,damage:profile.damage}));}
