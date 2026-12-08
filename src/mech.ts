import * as T from 'three';
const blue=new T.MeshStandardMaterial({color:0x409ec9,roughness:.6,metalness:.18});
const white=new T.MeshStandardMaterial({color:0xe5e5db,roughness:.68});
const dark=new T.MeshStandardMaterial({color:0x293b45,roughness:.7});
const steel=new T.MeshStandardMaterial({color:0x52616d,roughness:.43,metalness:.5});
const accent=new T.MeshStandardMaterial({color:0xe4ad58,roughness:.45,metalness:.3});
const visor=new T.MeshStandardMaterial({color:0x61dfff,emissive:0x2089b4,emissiveIntensity:1.5});
function b(parent:T.Group,w:number,h:number,d:number,m:T.Material,x:number,y:number,z:number){
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
const bladeBlue=new T.MeshBasicMaterial({color:0xc7f8ff}),bladeOrange=new T.MeshBasicMaterial({color:0xffc38b});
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
 const legs:T.Group[]=[],arms:T.Group[]=[],knees:T.Group[]=[],wings:T.Group[]=[];
 b(body,1.48,.22,1.24,steel,0,2.44,0);b(body,.90,.20,.17,accent,0,2.72,.65);b(body,.11,.32,.16,white,0,4.13,.02);
 for(const s of [-1,1]){
  const leg=new T.Group();leg.position.set(s*.58,2.13,0);root.add(leg);legs.push(leg);
  b(leg,.66,.95,.7,team,0,-.47,0);
  const knee=new T.Group();knee.position.y=-.97;leg.add(knee);knees.push(knee);
  b(knee,.72,.9,.73,white,0,-.44,0);b(knee,.52,.61,.22,team,0,-.40,.46);b(knee,.46,.12,.27,steel,0,-.77,.41);b(knee,.39,.41,.25,dark,0,-.48,-.43);
  b(knee,.87,.26,1.28,dark,0,-.98,.22);
  const arm=new T.Group();arm.position.set(s*1.13,3.14,0);body.add(arm);arms.push(arm);
  const shoulder=b(arm,.98,.55,1.05,team,s*.21,.09,0);shoulder.rotation.z=-s*.13;b(arm,.77,.15,.89,white,s*.24,.43,0);b(arm,.22,.34,.54,steel,s*.70,.05,0);
  b(arm,.5,.8,.6,dark,s*.17,-.57,0);
  b(arm,.66,.68,.76,white,s*.17,-1.08,.1);
  b(arm,.34,.35,1.45,dark,s*.17,-.99,.78);b(arm,.22,.24,1.09,steel,s*.17,-.99,1.29);
  b(arm,.42,.42,.24,team,s*.17,-.99,1.52);
  const wing=new T.Group();wing.position.set(s*.82,3.0,-.78);body.add(wing);wings.push(wing);b(wing,.27,1.48,.88,team,s*.19,-.13,-.08);b(wing,.16,1.18,.68,white,s*.36,-.06,-.08);b(body,.64,1.24,.75,dark,s*.62,2.8,-.75);b(body,.48,.30,.24,visor,s*.62,2.30,-1.19);
 }
 const blade=new T.Group();blade.position.set(.17,-1.08,1.24);arms[1].add(blade);b(blade,.30,.28,.46,steel,0,0,0);b(blade,.17,.12,2.32,enemy?bladeOrange:bladeBlue,0,0,1.32);b(blade,.09,.075,2.08,white,0,.06,1.28);blade.visible=false;
 return {root,body,legs,arms,knees,wings,blade};
}
export function poseMech(m:ReturnType<typeof createMech>,phase:number,speed:number,transform:number,aim:number|null,melee=-1){
 const stride=Math.min(1,speed/7),fold=1-transform;
 m.body.position.y=Math.abs(Math.sin(phase))*stride*.12; m.body.rotation.x=fold*.27;
 for(let i=0;i<2;i++){
  const swing=Math.sin(phase+i*Math.PI)*stride;
  m.legs[i].rotation.x=swing*.48-fold*.65;
  m.knees[i].rotation.x=Math.max(0,-swing)*.55+fold*.8;
  m.arms[i].rotation.x=aim===null?-swing*.25:0;
  m.arms[i].rotation.z=(i===0?1:-1)*(fold*.8+.10);m.wings[i].rotation.z=(i===0?1:-1)*(.38+fold*.65);m.wings[i].rotation.x=fold*.7;
 }
 m.body.rotation.y=aim??0; m.blade.visible=melee>=0&&transform>.95;for(const arm of m.arms)arm.rotation.y=0;
 if(m.blade.visible){const t=melee;const swing=t<.32?T.MathUtils.lerp(.15,-1.15,t/.32):t<.53?T.MathUtils.lerp(-1.15,1.15,(t-.32)/.21):T.MathUtils.lerp(1.15,0,(t-.53)/.47);m.arms[1].rotation.y=swing;m.arms[1].rotation.x=-.65+Math.sin(t*Math.PI)*.25;m.arms[1].rotation.z=-.22;m.body.rotation.y=(aim??0)+swing*.18;m.knees[0].rotation.x+=.12;}
}
