// Distance-driven walk -> powered run. Visual only: no speed/collision/combat changes.
export const LEG_UPPER=1.12,LEG_LOWER=1.87,ANKLE_HEIGHT=.22;
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(x:number,a:number,b:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function gaitProfile(stride:number){
 const s=clamp(stride),run=smooth(s,.40,.85);
 return {run,reach:.22*smooth(s,0,.18)+.72*s+.31*run,stance:.64-.20*run,lift:.15*s+.25*run};
}
export function strideRatio(speed:number,maxSpeed=8){return clamp(speed/Math.max(.1,maxSpeed));}
// Stance travel equals 2*reach. Progress is proportional to real accepted displacement.
export function advanceGait(phase:number,distance:number,stride:number){
 const p=gaitProfile(stride);if(stride<.025||distance<=0)return phase;
 return (phase+distance*Math.PI*p.stance/Math.max(.11,p.reach))%(Math.PI*2);
}
export function footTarget(phase:number,stride:number,side:number){
 const g=gaitProfile(stride),p=((phase/(Math.PI*2)+(side<0?0:.5))%1+1)%1;
 const support=p<g.stance,t=support?p/g.stance:(p-g.stance)/(1-g.stance),ease=t*t*(3-2*t);
 const z=g.reach*(support?1-2*t:-1+2*ease)+(side<0?.24:-.20)*(1-stride);
 const lift=support?0:Math.sin(t*Math.PI)**2*g.lift;
 return {z,lift,support,t,run:g.run};
}
export function hipHeight(stride:number,phase:number,fold=0){
 const run=gaitProfile(stride).run,reach=LEG_UPPER+LEG_LOWER-.012;
 let y=LEG_UPPER+LEG_LOWER+ANKLE_HEIGHT-.035-.095*stride-.055*run+.025*run*Math.cos(phase*2);
 // Keep both requested ankles reachable rather than silently clamping IK.
 for(const side of [-1,1]){const f=footTarget(phase,stride,side);y=Math.min(y,ANKLE_HEIGHT+f.lift+Math.sqrt(Math.max(.02,reach*reach-f.z*f.z)));}
 return y-.16*fold;
}
export function legPose(phase:number,stride:number,hipY:number,side:number){
 const f=footTarget(phase,stride,side),down=hipY-ANKLE_HEIGHT-f.lift;
 const d=clamp(Math.hypot(f.z,down),.12,LEG_UPPER+LEG_LOWER-.005);
 const hip=-Math.atan2(f.z,down)-Math.acos(clamp((LEG_UPPER*LEG_UPPER+d*d-LEG_LOWER*LEG_LOWER)/(2*LEG_UPPER*d),-1,1));
 const knee=Math.acos(clamp((d*d-LEG_UPPER*LEG_UPPER-LEG_LOWER*LEG_LOWER)/(2*LEG_UPPER*LEG_LOWER),-1,1));
 const roll=f.support?Math.max(0,(f.t-.70)/.30)*(.12+.13*f.run):Math.cos(f.t*Math.PI)*(.08+.08*f.run);
 return {hip,knee,ankle:-hip-knee+roll*stride,z:f.z,lift:f.lift,stance:f.support};
}

// Strike occurs at swing-to-stance boundary. Phase is driven only by accepted displacement.
export function footContacts(before:number,after:number,distance:number,stride:number){if(distance<=.001||stride<.025)return [] as number[];const turn=Math.PI*2,delta=(after-before+turn)%turn;if(delta<1e-6)return [];return [0,1].filter(i=>{const boundary=i===0?turn:Math.PI;const d=(boundary-before+turn)%turn;return d>1e-6&&d<=delta+1e-6;});}
