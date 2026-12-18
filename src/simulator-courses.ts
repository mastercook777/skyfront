import {walkable} from './map';
export const courses=[
 {id:'free',number:'00',title:'FREE TRAINING',short:'FREE',icon:'flight',detail:'Open practice · respawn targets at will',brief:'Practice any maneuver or weapon without a time limit.'},
 {id:'flight',number:'01',title:'FLIGHT',short:'FLIGHT',icon:'flight',detail:'Three gates · landing · takeoff',brief:'Fly through three gates, land at the marked pad, then take off again.'},
 {id:'ground',number:'02',title:'GROUND COMBAT',short:'GROUND',icon:'land',detail:'Infantry · tank · heavy armor',brief:'Land and hit a target with the rifle, then close in and destroy a target with the saber.'},
 {id:'weapons',number:'03',title:'WEAPON SYSTEMS',short:'WEAPONS',icon:'missile',detail:'Mixed air and ground targets',brief:'Acquire at least three locks in one salvo, then hit an airborne target with a missile.'},
 {id:'airlift',number:'04',title:'TACTICAL AIRLIFT',short:'AIRLIFT',icon:'cargo',detail:'Field infantry · capture point B',brief:'Collect the infantry waiting on the blue pad, fly to B, then drop and capture the outpost.'}
] as const;
export type CourseId=typeof courses[number]['id'];
export function parseCourse(value:string|null|undefined):CourseId{return courses.find(c=>c.id===value)?.id??'free';}
export const courseInfo=(id:CourseId)=>courses.find(c=>c.id===id)!;
export const simHref=(id:CourseId)=>'./game.html?sim=1'+(id==='free'?'':'&course='+id);
export const simReturn=(id:CourseId)=>'./hangar.html?view=simulator'+(id==='free'?'':'&course='+id);
export const flightGates=[{x:-30,z:0},{x:-20,z:9},{x:-7,z:0}] as const;
export const flightLanding={x:-5,z:0};
export const airliftPad={x:-47,z:0},airliftDrop={x:-5,z:0};
export type CourseTarget={id:'infantry'|'tank'|'heavyTank'|'helicopter'|'aa';x:number;z:number};
export function courseTargets(id:CourseId):CourseTarget[]{
 const targets:CourseTarget[]=id==='ground'?[{id:'infantry',x:-35,z:0},{id:'tank',x:-30,z:-4},{id:'heavyTank',x:-26,z:5}]:id==='weapons'?[{id:'helicopter',x:-31,z:-4},{id:'tank',x:-30,z:0},{id:'aa',x:-29,z:5},{id:'helicopter',x:-23,z:0}]:[];
 return targets.filter(p=>walkable(p.x,p.z));
}
