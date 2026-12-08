// Visual stride in metres; movement and collision remain in sim.ts/map.ts.
export const LEG_UPPER=1.16,LEG_LOWER=1.22,ANKLE_HEIGHT=.22;
export const STEP_RATE=2.2,STANCE_FRACTION=.64;
export function hipHeight(stride:number,phase:number,fold=0){
 return 2.565-.145*stride+.018*Math.cos(phase*2)*stride-.16*fold;
}
export function legPose(phase:number,stride:number,hipY:number,side:number){
 const p=((phase/(Math.PI*2)+(side<0?0:.5))%1+1)%1;
 const stance=STANCE_FRACTION,t=p<stance?p/stance:(p-stance)/(1-stance),ease=t*t*(3-2*t);
 const z=.88*stride*(p<stance?1-2*t:-1+2*ease)+(side<0?.13:-.13)*(1-stride);
 const lift=p<stance?0:Math.sin(t*Math.PI)**2*.22*stride;
 const down=hipY-ANKLE_HEIGHT-lift;
 const d=Math.max(.12,Math.min(LEG_UPPER+LEG_LOWER-.005,Math.hypot(z,down)));
 const hip=-Math.atan2(z,down)-Math.acos(Math.max(-1,Math.min(1,(LEG_UPPER*LEG_UPPER+d*d-LEG_LOWER*LEG_LOWER)/(2*LEG_UPPER*d))));
 const knee=Math.acos(Math.max(-1,Math.min(1,(d*d-LEG_UPPER*LEG_UPPER-LEG_LOWER*LEG_LOWER)/(2*LEG_UPPER*LEG_LOWER))));
 // Small toe roll near the end of support; swing foot stays mostly level.
 const roll=p<stance?Math.max(0,(t-.75)/.25)*.14:Math.cos(t*Math.PI)*.09;
 return {hip,knee,ankle:-hip-knee+roll*stride,z,lift,stance:p<stance};
}
