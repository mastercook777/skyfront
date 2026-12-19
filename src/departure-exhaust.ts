import * as T from 'three';
import {cloudEntry,diveAt,skyCut} from './departure-dive';
import {ease,flyout} from './departure-time';

// A short incandescent core inside the existing translucent engine plume.
// The axial profile is in nozzle coordinates, independent of the chase camera.
function burner(){
 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const sides=16;
 function shell(rings:number[][]){
  rings.forEach(([z,r,hex,a],row)=>{
   const color=new T.Color(hex),first=positions.length/3;
   for(let k=0;k<sides;k++){
    const angle=k*2*Math.PI/sides;
    positions.push(r*Math.cos(angle),r*Math.sin(angle),-z);
    colors.push(color.r,color.g,color.b,a);
    const i=first+k,j=first+(k+1)%sides;
    if(row)indices.push(i-sides,j-sides,i,i,j-sides,j);
   }
  });
 }
 shell([[0,.31,0xff8850,.15],[.11,.28,0xffc986,.38],[.72,.19,0xffd37c,.42],
  [1.12,.12,0xff8d47,.36],[1.55,.105,0xff9157,.24],[2.1,.051,0xffac7e,.16],[3.48,0,0xb076ff,0]]);
 shell([[.02,.3,0xff8a38,.20],[.42,.36,0xff9a61,.08],[1.06,.28,0xff7952,.085],
  [1.76,.26,0xff4c32,.04],[2.67,.22,0xa68cff,.036],[4.6,0,0x7565ff,0]]);
 for(let i=0;i<3;i++){
  const z=.35+i*.90,r=.132-.025*i,p=1-i*.26;
  shell([[z,0,0xffd070,0],[z+.29,r,0xffebd5,.44*p],[z+.87,0,0xffb771,.12*p]]);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
 g.setIndex(indices);
 return g;
}

// No history buffer: replay, chapter seek and uninterrupted flight all
// sample the same wingtip path. Only condense in the open air.
const steps=32;
export function wakeSpan(run:number){
 return Math.min(.47,Math.max(0,run-1.56));
}
function ribbon(){
 const g=new T.BufferGeometry(),ids:number[]=[];
 const pos=new T.BufferAttribute(new Float32Array((steps+1)*15),3).setUsage(T.DynamicDrawUsage);
 const rgba=new T.BufferAttribute(new Float32Array((steps+1)*20),4).setUsage(T.DynamicDrawUsage);
 for(let i=0;i<steps;i++)for(let j=0;j<4;j++){
  const a=i*5+j;ids.push(a,a+5,a+1,a+5,a+6,a+1);
 }
 g.setAttribute('position',pos);g.setAttribute('color',rgba);g.setIndex(ids);
 return g;
}
export function launchExhaust(scene:T.Scene,linked=false,trajectory=diveAt){
 const group=new T.Group();
 group.name='departure-exhaust';group.visible=false;scene.add(group);
 const mat=new T.MeshBasicMaterial({blending:T.AdditiveBlending,transparent:true,vertexColors:true,
  side:T.DoubleSide,depthWrite:false,forceSinglePass:true,toneMapped:false,fog:false});
 const vapor=mat.clone();vapor.blending=T.NormalBlending;
 const core=burner();
 const engines=[-1,1].map(side=>{
  const jet=new T.Mesh(core,mat),wake=new T.Mesh(ribbon(),vapor);
  jet.matrixAutoUpdate=false;jet.renderOrder=7;
  wake.frustumCulled=false;wake.renderOrder=linked?15:6;
  group.add(jet,wake);
  return {side,jet,wake,points:Array.from({length:steps+1},()=>new T.Vector3())};
 });
 const nowPivot=new T.Vector3(),axis=new T.Vector3();
 const local=new T.Matrix4(),rot=new T.Euler(),offset=new T.Vector3(),along=new T.Vector3(),normal=new T.Vector3();
 function reset(){group.visible=false;}
 return {
  reset,
  update(run:number,root:T.Group,plumes:T.Mesh[],vanguard:boolean,eye:T.Vector3){
   group.visible=run>=0;
   if(!group.visible)return;
   const diving=linked&&run>=skyCut;
   const path=diving?trajectory:flyout;
   const drift=diving?Math.max(0,run-cloudEntry):0;
   const open=diving?ease(run,2.42,3.5):0;
   const span=diving?Math.min(run-skyCut,.38+.49*open)-drift:wakeSpan(run);
   const now=path(run);
   mat.opacity=(.36+.14*ease(run,1.42,1.82))*(1-ease(drift,.02,.2));
   vapor.opacity=diving?(.34+.46*open)*(1-ease(drift,.02,.54)):ease(run,1.56,1.76)*(.72-.37*ease(run,2.6,4.17));
   for(const [i,{side,jet,wake,points}] of engines.entries()){
    const pod=plumes[i].parent!;
    pod.updateWorldMatrix(true,false);
    const pulse=1+.051*Math.sin(41*run+i*2)+.034*Math.sin(69*run+side);
    local.makeScale(1,1,pulse*(.98+.52*Math.exp(-run*6)+.18*ease(run,1.42,1.75)));
    local.setPosition(0,0,vanguard?-2.15:-1.474);
    jet.matrix.multiplyMatrices(pod.matrixWorld,local);jet.matrixWorldNeedsUpdate=true;
    wake.visible=span>0;
    if(!wake.visible)continue;
    // Trailing edge at the outer navigation lamp of each deployed wing.
    if(vanguard)offset.set(side*3.30,-.046,-2.10);
    else offset.set(side*5.256,-.034,-.815);
    // The VF-02 root lies 3.32 m below its local flight frame. Recover
    // the world-space pivot once, including the pitch and bank of this sample.
    offset.multiply(root.scale);
    const pivot=nowPivot.copy(root.position);
    if(!vanguard&&linked)pivot.add(axis.set(0,3.32,0).applyQuaternion(root.quaternion));
    for(let k=0;k<=steps;k++){
     const u=k/steps,age=drift+u*span;
     const f=path(run-age),p=points[k];
     rot.set(-f.pitch,f.yaw,f.roll,'YXZ');
     p.copy(offset).applyEuler(rot).add(pivot);
     const phase=f.distance*1.06+side*1.7;
     p.x+=f.lateral-now.lateral+side*age*(.50+.23*Math.sin(phase*.38));
     p.y+=f.altitude-now.altitude+age*(.28*Math.cos(phase*.37)-1.66*age);
     p.z+=f.distance-now.distance;
    }
    const {position,color}=wake.geometry.attributes;
    for(let k=0;k<=steps;k++){
     const u=k/steps,p=points[k];
     along.subVectors(points[Math.min(k+1,steps)],points[Math.max(k-1,0)]);
     normal.subVectors(eye,p).cross(along).normalize();
     const width=(diving ? .046+.17*u+.08*open+.37*drift : .103+.47*u)*(.95+.13*Math.sin(.83*p.z+side));
     const opacity=(1-.72*open*(1-ease(u,0,.13)))*(1-ease(u,.07+.23*open,1))*(.91-.52*u)*(.87+.13*Math.sin(p.z*.44+side));
     for(let j=0;j<5;j++){
      const d=j-2,r=width*d*(Math.abs(d)===1?.34:.5);
      position.setXYZ(k*5+j,p.x+normal.x*r,p.y+normal.y*r,p.z+normal.z*r);
      color.setXYZW(k*5+j,.79,.94,1,opacity*(d===0?1:Math.abs(d)===1?.35:0));
     }
    }
    position.needsUpdate=true;color.needsUpdate=true;
   }
  },
  dispose(){
   group.removeFromParent();core.dispose();mat.dispose();vapor.dispose();
   for(const {wake} of engines)wake.geometry.dispose();
  }
 };
}
