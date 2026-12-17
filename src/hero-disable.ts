import * as T from 'three';

export type LossRig={
 root:T.Group;pelvis:T.Group;body:T.Group;head:T.Group;
 legs:T.Group[];knees:T.Group[];feet:T.Group[];arms:T.Group[];elbows:T.Group[];
};
const smooth=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b);
const clamp=(t:number)=>T.MathUtils.clamp(t,-1,1);

// Copy joint spaces, not the animator or the live scene. The shoulder shells
// and engine pods of VF-02 are tracked in root space by the conversion rig.
export function disabledPose(r:LossRig,root:T.Group){
 const links=new Map<T.Object3D,T.Group>();
 const joint=(source:T.Group,parent:T.Group)=>{
  const ref=parent===root?r.root:Array.from(links).find(([,v])=>v===parent)![0];
  const m=ref.matrixWorld.clone().invert().multiply(source.matrixWorld);
  const group=new T.Group();group.name=source.name;
  m.decompose(group.position,group.quaternion,group.scale);
  parent.add(group);links.set(source,group);return group;
 };
 const pelvis=joint(r.pelvis,root),body=joint(r.body,pelvis),head=joint(r.head,body);
 const legs=r.legs.map((leg,i)=>{
  const hip=joint(leg,pelvis),knee=joint(r.knees[i],hip),foot=joint(r.feet[i],knee);
  knee.name='loss-knee-'+i;foot.name='loss-foot-'+i;
  const arm=joint(r.arms[i],body),elbow=joint(r.elbows[i],arm);
  const upper=knee.position.length(),lower=foot.position.length();
  return {hip,knee,foot,arm,elbow,upper,lower};
 });
 const bind=new Map([...links.values()].map(o=>[o,o.quaternion.clone()]));
 const base=pelvis.position.clone();
 const relative=new Map<T.Group,T.Matrix4>();
 for(const [src,dest] of links)relative.set(dest,src.matrixWorld.clone().invert());
 const turn=(o:T.Group,x:number,y:number,z:number,k:number)=>{
  o.quaternion.copy(bind.get(o)!).slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)),k);
 };
 return {
  // Sparks originate on the visible joints, following the detached pose.
  shoulders:legs.map(leg=>leg.arm),knee:legs[0].knee,
  mount(src:T.Object3D,mesh:T.Mesh){
   let group=body;
   for(let n:T.Object3D|null=src;n&&n!==r.root;n=n.parent){
    const parent=links.get(n);
    if(parent){group=parent;break;}
    if(n.name.startsWith('nacelle')){group=legs[n.name.endsWith('-1')?0:1].knee;break;}
   }
   mesh.matrix.multiplyMatrices(relative.get(group)!,src.matrixWorld);
   group.add(mesh);
  },
  pose(t:number){
   const drop=smooth(t,.08,.51),brace=smooth(t,0,.32);
   const settle=smooth(t,.36,.65),contact=Math.sin(Math.PI*smooth(t,.48,.62));
   const jolt=Math.sin(Math.PI*smooth(t,0,.18));
   const twitch=Math.sin(Math.PI*smooth(t,.66,.735))*.047;
   const h=legs[0].upper+.39;
   pelvis.position.set(T.MathUtils.lerp(base.x,-.11,drop),T.MathUtils.lerp(base.y,h,drop)-contact*.065,T.MathUtils.lerp(base.z,-.19,drop));
   turn(pelvis,0,0,0,brace);
   turn(body,.11*drop+.24*settle-.235*jolt+.065*contact,-.08*drop-.093*jolt,.09*drop+twitch+.086*jolt,smooth(t,0,.065));
   turn(head,.39,-.16,.08,smooth(t,.31,.71));
   legs.forEach(({hip,knee,foot,upper:a,lower:b,arm,elbow},i)=>{
    const side=i?1:-1;
    // Left knee settles under the hip. The other ankle steps forward
    // during load transfer, then stays planted while the pelvis descends.
    const z=(i?1.36*brace:-.12*drop-b*smooth(t,.10,.54))-pelvis.position.z;
    const y=pelvis.position.y+hip.position.y-(i?.23+.17*Math.sin(Math.PI*brace):.23+.19*drop);
    const d=T.MathUtils.clamp(Math.hypot(y,z),Math.abs(a-b)+.002,a+b-.002);
    const pitch=-Math.atan2(z,y)-Math.acos(clamp((a*a+d*d-b*b)/(2*a*d)));
    const bend=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b)));
    turn(hip,pitch,0,.092*side,brace);turn(knee,bend,0,0,brace);
    turn(foot,-pitch-bend+(i?0:.84*drop),0,-.092*side,brace);
    turn(arm,-.18-settle*.09,0,side*.2,smooth(t,.12,.60));
    turn(elbow,-.29,0,-side*.1,smooth(t,.32,.68));
   });
  }
 };
}
