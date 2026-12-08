// Visual gait only. Movement and collision remain in sim.ts/map.ts.
export const LEG_UPPER=1.04,LEG_LOWER=1.06,ANKLE_HEIGHT=.22;
export function legPose(phase:number,stride:number,hipY:number,side:number){
 const p=((phase/(Math.PI*2)+(side<0?0:.5))%1+1)%1;
 const stance=.62;
 const t=p<stance?p/stance:(p-stance)/(1-stance);
 const ease=t*t*(3-2*t);
 const z=.72*stride*(p<stance?1-2*t:-1+2*ease)+(side<0?.075:-.075)*(1-stride);
 const lift=p<stance?0:Math.sin(t*Math.PI)*.28*stride;
 const down=hipY-ANKLE_HEIGHT-lift;
 const d=Math.max(.12,Math.min(LEG_UPPER+LEG_LOWER-.005,Math.hypot(z,down)));
 const a=-Math.atan2(z,down)-Math.acos(Math.max(-1,Math.min(1,(LEG_UPPER*LEG_UPPER+d*d-LEG_LOWER*LEG_LOWER)/(2*LEG_UPPER*d))));
 const knee=Math.acos(Math.max(-1,Math.min(1,(d*d-LEG_UPPER*LEG_UPPER-LEG_LOWER*LEG_LOWER)/(2*LEG_UPPER*LEG_LOWER))));
 return {hip:a,knee,ankle:-a-knee,z,lift};
}
