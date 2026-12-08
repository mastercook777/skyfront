import * as T from 'three';
const blue=new T.MeshStandardMaterial({color:0x409ec9,roughness:.6,metalness:.18});
const white=new T.MeshStandardMaterial({color:0xe5e5db,roughness:.68});
const dark=new T.MeshStandardMaterial({color:0x293b45,roughness:.7});
const visor=new T.MeshStandardMaterial({color:0x61dfff,emissive:0x2089b4,emissiveIntensity:1.5});
function b(parent:T.Group,w:number,h:number,d:number,m:T.Material,x:number,y:number,z:number){
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
const orange=new T.MeshStandardMaterial({color:0xd77b45,roughness:.6,metalness:.18});
export function createMech(enemy=false){
 const team=enemy?orange:blue;
 const root=new T.Group(),body=new T.Group();root.add(body);
 b(body,1.25,.7,.9,dark,0,2.15,0);
 b(body,1.75,1.1,1.15,white,0,2.9,0);
 b(body,1.45,.45,.3,team,0,3.05,.66);
 b(body,.76,.45,.15,visor,0,3.13,.86);
 b(body,.73,.6,.73,dark,0,3.75,.04);
 b(body,.84,.23,.82,team,0,4.05,.04);
 b(body,.57,.16,.13,visor,0,3.8,.45);
 const legs:T.Group[]=[],arms:T.Group[]=[],knees:T.Group[]=[];
 for(const s of [-1,1]){
  const leg=new T.Group();leg.position.set(s*.58,2.13,0);root.add(leg);legs.push(leg);
  b(leg,.66,.95,.7,team,0,-.47,0);
  const knee=new T.Group();knee.position.y=-.97;leg.add(knee);knees.push(knee);
  b(knee,.72,.9,.73,white,0,-.44,0);
  b(knee,.87,.26,1.28,dark,0,-.98,.22);
  const arm=new T.Group();arm.position.set(s*1.13,3.14,0);body.add(arm);arms.push(arm);
  b(arm,.82,.65,.96,team,s*.16,.03,0);
  b(arm,.5,.8,.6,dark,s*.17,-.57,0);
  b(arm,.66,.68,.76,white,s*.17,-1.08,.1);
  b(arm,.34,.35,1.45,dark,s*.17,-.99,.78);
  b(arm,.42,.42,.24,team,s*.17,-.99,1.52);
  const wing=b(body,.22,1.5,.78,team,s*.81,2.94,-.72);wing.rotation.z=-s*.28;
 }
 return {root,body,legs,arms,knees};
}
export function poseMech(m:ReturnType<typeof createMech>,phase:number,speed:number,transform:number,aim:number|null){
 const stride=Math.min(1,speed/7),fold=1-transform;
 m.body.position.y=Math.abs(Math.sin(phase))*stride*.1;
 for(let i=0;i<2;i++){
  const swing=Math.sin(phase+i*Math.PI)*stride;
  m.legs[i].rotation.x=swing*.48-fold*.65;
  m.knees[i].rotation.x=Math.max(0,-swing)*.55+fold*.8;
  m.arms[i].rotation.x=aim===null?-swing*.25:0;
  m.arms[i].rotation.z=(i===0?1:-1)*fold*.8;
 }
 m.body.rotation.y=aim??0;
}
