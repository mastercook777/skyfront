import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export type Structure={x:number;z:number;w:number;d:number;floors:number;kind:'apartments'|'warehouse'|'residential'};
export type DamageState='intact'|'damaged'|'critical'|'destroyed';
export const citySites:Structure[]=[];
for(const side of [-1,1])for(const edge of [-1,1]){
 citySites.push({x:side*24,z:edge*35.7,w:4.5,d:3.8,floors:3,kind:'residential'},
 {x:side*31,z:edge*36.4,w:5,d:4.3,floors:5,kind:'apartments'},
 {x:side*39,z:edge*35.8,w:6.1,d:4.2,floors:2,kind:'warehouse'});
 citySites.push({x:side*28,z:edge*15.2,w:4.8,d:4.2,floors:4,kind:'apartments'},{x:side*36,z:edge*16.1,w:6,d:4.4,floors:2,kind:'warehouse'});
}
export const stateFor=(hp:number,max:number):DamageState=>hp<=0?'destroyed':hp/max<=.3?'critical':hp/max<=.7?'damaged':'intact';
export function inCity(x:number,z:number,padding=1){return citySites.some(s=>Math.abs(x-s.x)<s.w/2+padding&&Math.abs(z-s.z)<s.d/2+padding);}
const mat=(color:number)=>new T.MeshStandardMaterial({color,roughness:.83});
const wall=mat(0xc1c6b9),light=mat(0xd8d9ce),dark=mat(0x4d5b5d),roof=mat(0x758685),window=mat(0x355a63),steel=mat(0x909b96),burn=mat(0x4b4c48),rubble=mat(0x77756c),ground=mat(0x92968a);
const cube=new T.BoxGeometry(1,1,1);
function box(g:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number){const o=new T.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function batch(g:T.Group){const by=new Map<T.Material,T.Mesh[]>();for(const o of [...g.children])if(o instanceof T.Mesh&&!Array.isArray(o.material)){const a=by.get(o.material)??[];a.push(o);by.set(o.material,a);}for(const [m,os] of by){const gs=os.map(o=>{o.updateMatrix();const q=o.geometry.toNonIndexed();q.applyMatrix4(o.matrix);return q;});const geo=mergeGeometries(gs);gs.forEach(q=>q.dispose());if(!geo)continue;const mesh=new T.Mesh(geo,m);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);os.forEach(o=>g.remove(o));}}
function build(s:Structure){
 const root=new T.Group();root.position.set(s.x,0,s.z);root.name='civilian-'+s.kind;const intact=new T.Group(),damage=new T.Group(),critical=new T.Group(),ruin=new T.Group();root.add(intact,damage,critical,ruin);
 const {w,d,floors,kind}=s,h=floors*.99;
 box(root,ground,w+.75,.08,d+.75,0,.04,0);
 box(intact,dark,w,.20,d,0,.18,0);
 box(intact,wall,w-.12,h,d-.12,0,.28+h/2,0);
 box(intact,roof,w+.08,.18,d+.08,0,h+.32,0);
 if(kind==='warehouse'){
  box(intact,dark,w*.57,h*.67,.06,0,.28+h*.335,d/2);
  for(let i=0;i<6;i++)box(intact,steel,w*.54,.045,.05,0,.40+i*.19,d/2+.04);
  for(const x of [-w*.33,w*.33])box(intact,window,.42,.42,.07,x,h*.68,d/2);
  for(let i=0;i<3;i++)box(intact,light,w*.83,.055,.24,0,h+.44,(i-1)*d*.25);
 }else{
  for(let f=0;f<floors;f++){
   const y=.65+f*.99;
   for(const z of [-d/2,d/2]){
    box(intact,light,w+.03,.075,.12,0,y+.42,z);
    for(let j=0;j<Math.floor(w/.8);j++){const x=(j-(Math.floor(w/.8)-1)/2)*.8;box(intact,window,.48,.49,.065,x,y,z);if(f>0&&kind==='apartments'&&j%2===0){box(intact,steel,.62,.085,.34,x,y-.31,z+Math.sign(z)*.15);box(intact,light,.60,.18,.04,x,y-.18,z+Math.sign(z)*.31);}}
   }
   for(const x of [-w/2,w/2])for(let j=0;j<3;j++)box(intact,window,.06,.44,.48,x,y,(j-1)*.95);
  }
  box(intact,dark,.72,.87,.10,0,.63,d/2+.07);
  box(intact,steel,w*.28,.48,d*.30,-w*.23,h+.64,-d*.18);
  box(intact,roof,.55,.38,.58,w*.24,h+.59,d*.20);
 }
 // Scorch panels and structural loss remain on the battlefield after hits.
 box(damage,burn,w*.48,h*.29,.09,w*.18,h*.60,d/2+.085);
 box(damage,burn,.09,h*.38,d*.40,w/2+.075,h*.41,-d*.14);
 box(critical,burn,w*.71,h*.24,.10,-w*.08,h*.20,-d/2-.08);
 box(critical,burn,w*.57,.10,d*.57,w*.12,h+.45,-d*.11);
 box(ruin,rubble,w*.95,.48,d*.93,0,.25,0);
 box(ruin,burn,w*.83,.22,d*.80,0,.60,0);
 for(let i=0;i<7;i++){const x=Math.sin(i*2.4)*w*.31,z=Math.cos(i*2.4)*d*.32,part=box(ruin,i%2?wall:rubble,i%2?.55:1.1,.32+(i%3)*.28,.66,x,.73,z);part.rotation.y=i*.69;part.rotation.z=(i%3-1)*.25;}
 box(ruin,wall,.32,1.2,d*.65,-w*.36,.85,0);box(ruin,wall,w*.55,.9,.30,0,.72,-d*.36);
 for(const g of [intact,damage,critical,ruin])batch(g);
 damage.visible=critical.visible=ruin.visible=false;
 return {root,intact,damage,critical,ruin,s,hp:100+floors*22,max:100+floors*22};
}
export class CivilianDistrict{
 readonly buildings:ReturnType<typeof build>[];
 destroyed=0;
 constructor(scene:T.Scene,sites=citySites){this.buildings=sites.map(build);for(const b of this.buildings)scene.add(b.root);}
 private paint(b:ReturnType<typeof build>){const state=stateFor(b.hp,b.max);b.intact.visible=state!=='destroyed';b.damage.visible=state==='damaged'||state==='critical';b.critical.visible=state==='critical';b.ruin.visible=state==='destroyed';return state;}
 reset(){this.destroyed=0;for(const b of this.buildings){b.hp=b.max;this.paint(b);}}
 impact(x:number,z:number,damage:number,radius:number,fx?:(p:T.Vector3,large:boolean)=>void){
  for(const b of this.buildings){if(b.hp<=0)continue;const dx=Math.max(0,Math.abs(x-b.s.x)-b.s.w/2),dz=Math.max(0,Math.abs(z-b.s.z)-b.s.d/2),distance=Math.hypot(dx,dz);if(distance>radius)continue;
   const prior=stateFor(b.hp,b.max);b.hp=Math.max(0,b.hp-damage*(radius===0?1:1-.65*distance/radius));const after=this.paint(b);
   if(after!==prior){if(after==='destroyed')this.destroyed++;fx?.(new T.Vector3(b.s.x,after==='destroyed'?1:b.s.floors*.7,b.s.z),after==='destroyed');}
  }
 }
 closest(x:number,z:number){return [...this.buildings].filter(b=>b.hp>0).sort((a,b)=>Math.hypot(a.s.x-x,a.s.z-z)-Math.hypot(b.s.x-x,b.s.z-z))[0];}
}
