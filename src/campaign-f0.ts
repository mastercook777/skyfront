import type {HeroFrame} from './hero';
import type {Role} from './battle-report';
import {walkable,canLand} from './map';

// F0 is a repeatable field fixture, NOT a mission or a saved Campaign chapter.
// These positions use the existing Frontline terrain solely for comparison.
export const F0_REFERENCE_VERSION='0.5.410';
export const F0_REFERENCE_COMMIT='6486cb1c1ddbb1c940ef0a1655ac332f1a73a59f';
export const F0_SEED=72001;
export const F0_START={x:-41,z:0};
export const F0_PICKUP={x:-41,z:0};
export const F0_DROP={x:-5,z:0};
export const F0_FRIENDS=[-1.8,0,1.8].map(z=>({role:'infantry' as const,x:F0_PICKUP.x,z}));
export const F0_ENEMIES=[{role:'tank',x:-28,z:0},{role:'aa',x:-21,z:0},{role:'helicopter',x:-20,z:3}] as const;
export type F0View='reference'|'directed';
export type F0Options={frame:HeroFrame;view:F0View};
export function f0Options(query:URLSearchParams):F0Options{return {frame:query.get('frame')==='bastion'?'bastion':'vanguard',view:query.get('view')==='directed'?'directed':'reference'};}
export function f0Camera(view:F0View,form:number){const t=Math.max(0,Math.min(1,form));return view==='reference'?{half:25-7*t,pitch:50,fov:22}:{half:29-13*t,pitch:43+3*t,fov:22};}
export function f0LegalLayout(){return [F0_START,F0_PICKUP,F0_DROP,...F0_FRIENDS,...F0_ENEMIES].every(p=>walkable(p.x,p.z))&&canLand(F0_START.x,F0_START.z)&&canLand(F0_DROP.x,F0_DROP.z);}
export function f0Random(){let state=F0_SEED;return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);}
export type F0Event='field-entry'|'flight-move'|'land'|'ground-move'|'first-impact'|'hostile-kill'|'takeoff'|'field-pickup'|'field-drop'|'post-captured'|'supply-linked'|'hero-down'|'hero-return';
export const F0_CHECKS:ReadonlyArray<readonly [F0Event,string]>=[['field-entry','Field entry'],['flight-move','Fly at least 2 m'],['land','Complete transformation'],['ground-move','Walk at least 2 m'],['first-impact','Resolved hostile hit'],['hostile-kill','Destroy an actual unit'],['takeoff','Transform back to flight'],['field-pickup','Recover field infantry'],['field-drop','Deploy near motor pool B'],['post-captured','Infantry capture B'],['supply-linked','Supply connection'],['hero-down','Hero down (live or injected)'],['hero-return','Real redeployment']];
export type ResolvedEnemyDamage={target:Role;source?:Role;amount:number;killed:boolean};
export type F0Evidence={event:F0Event;at:number;detail?:string};
export class F0Probe{
 private eventMap=new Map<F0Event,F0Evidence>();
 private flightDistance=0;private groundDistance=0;
 private lastImpact:ResolvedEnemyDamage&{at:number}|null=null;private impacts=0;
 private injected=false;
 reset(){this.eventMap.clear();this.flightDistance=this.groundDistance=this.impacts=0;this.lastImpact=null;this.injected=false;}
 mark(event:F0Event,at:number,detail?:string){if(!this.eventMap.has(event))this.eventMap.set(event,{event,at:Math.round(at*100)/100,detail});}
 has(event:F0Event){return this.eventMap.has(event);}
 get count(){return this.eventMap.size;}
 get complete(){return F0_CHECKS.every(([id])=>this.has(id));}
 move(distance:number,form:number,at:number){if(form<.025){this.flightDistance+=distance;if(this.flightDistance>=2)this.mark('flight-move',at);}else if(form>.985){this.groundDistance+=distance;if(this.groundDistance>=2)this.mark('ground-move',at);}}
 impact(event:ResolvedEnemyDamage,at:number){if(!Number.isFinite(event.amount)||event.amount<=0)return;this.impacts++;this.lastImpact={...event,at:Math.round(at*100)/100};this.mark('first-impact',at,`${event.target} · ${event.amount.toFixed(1)} HP/shield · ${event.source??'unattributed'}`);if(event.killed)this.mark('hostile-kill',at,event.target);}
 injectDown(){this.injected=true;}
 down(at:number){this.mark('hero-down',at,this.injected?'fault injection via Combat.damagePlayer':'live combat');}
 returned(at:number){if(this.has('hero-down'))this.mark('hero-return',at);}
 snapshot(){return {checks:F0_CHECKS.map(([id,label])=>({id,label,done:this.has(id),evidence:this.eventMap.get(id)??null})),complete:this.complete,impactCount:this.impacts,lastImpact:this.lastImpact,flightDistance:+this.flightDistance.toFixed(2),groundDistance:+this.groundDistance.toFixed(2),faultInjected:this.injected};}
}
