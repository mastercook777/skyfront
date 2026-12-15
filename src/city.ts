import * as T from 'three';
import {militaryMaterial} from './render-style';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {citySites,cityStyle,type Structure} from './city-layout';
import {setCitySolid} from './map';
export {citySites} from './city-layout';
export type DamageState='intact'|'damaged'|'critical'|'destroyed';
export const stateFor=(hp:number,max:number):DamageState=>hp<=0?'destroyed':hp/max<=.3?'critical':hp/max<=.7?'damaged':'intact';
export function inCity(x:number,z:number,padding=1){return citySites.some(s=>Math.abs(x-s.x)<s.w/2+padding&&Math.abs(z-s.z)<s.d/2+padding);}
const mat=(color:number)=>militaryMaterial(color,.025,.86);
const wall=mat(0xb4baaf),light=mat(0xc8c9bd),dark=mat(0x4d5b5d),roof=mat(0x68797a),window=mat(0x355a63),steel=mat(0x909b96),burn=mat(0x4b4c48),rubble=mat(0x77756c),ground=mat(0x92968a);
const cube=new T.BoxGeometry(1,1,1);
const brick=mat(0x9e8970),sand=mat(0xc8ba9d),cream=mat(0xd8d0b9),blueGlass=mat(0x466976),rust=mat(0x8b5f4b),asphalt=mat(0x646c69),concrete=mat(0xa9ada4),amber=mat(0xbca16b);
function box(g:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number){const o=new T.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function batch(g:T.Group){const by=new Map<T.Material,T.Mesh[]>();for(const o of [...g.children])if(o instanceof T.Mesh&&!Array.isArray(o.material)){const a=by.get(o.material)??[];a.push(o);by.set(o.material,a);}for(const [m,os] of by){const gs=os.map(o=>{o.updateMatrix();const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry;q.applyMatrix4(o.matrix);return q;});const geo=mergeGeometries(gs);gs.forEach(q=>q.dispose());if(!geo)continue;const mesh=new T.Mesh(geo,m);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);os.forEach(o=>g.remove(o));}}
function gable(g:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number,saw=false){
 const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(saw?w/2:0,h);shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});geo.translate(0,0,-d/2);
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);
}
function windows(g:T.Group,s:Structure,facade:T.Material,floors:number,start=0){
 const {w,d}=s;for(let f=start;f<floors;f++){const y=.68+f*.99;for(const sign of [-1,1]){
  for(let j=0;j<Math.max(2,Math.floor(w/.87));j++){const n=Math.max(2,Math.floor(w/.87)),x=(j-(n-1)/2)*.87;box(g,facade,.48,.48,.055,x,y,sign*(d/2-.02));}
  for(let j=0;j<Math.max(2,Math.floor(d/.98));j++){const n=Math.max(2,Math.floor(d/.98)),z=(j-(n-1)/2)*.98;box(g,facade,.055,.46,.49,sign*(w/2-.02),y,z);}
 }}
}
function build(s:Structure,battle:boolean){
 const root=new T.Group();root.position.set(s.x,0,s.z);const style=cityStyle(s);root.name='civilian-'+style;
 const intact=new T.Group(),damage=new T.Group(),critical=new T.Group(),ruin=new T.Group();intact.name='intact';damage.name='damage';critical.name='critical';ruin.name='ruin';root.add(intact,damage,critical,ruin);
 const {w,d,floors}=s,h=floors*.99;
 const shell=style==='terrace'?sand:style==='tower'?cream:style==='market'?brick:style==='office'?steel:style==='sawtooth'?concrete:wall;
 // Footpath is baked into the ground atlas; no duplicate base plane.
 box(intact,dark,w,.20,d,0,.18,0);
 if(style==='terrace'){
  // Low grouped rowhouses: three recessed entrances and independent pitched roofs.
  const bw=w/3;for(let j=0;j<3;j++){const x=(j-1)*bw,hh=h-(j===1?.14:.30);box(intact,j===1?cream:sand,bw-.085,hh,d-.12,x,.28+hh/2,0);gable(intact,rust,bw-.02,.58,d-.06,x,.28+hh,0);
   box(intact,dark,.42,.79,.07,x,.69,d/2-.02);for(let fl=1;fl<floors;fl++)for(const z of [-d/2,d/2])box(intact,window,.50,.46,.055,x,.68+fl*.99,z-.025*Math.sign(z));
   box(intact,cream,bw-.12,.12,.12,x,1.17,d/2-.02);}
 }else if(style==='sawtooth'||style==='depot'){
  const hh=h-.25;box(intact,shell,w-.08,hh,d-.08,0,.28+hh/2,0);
  if(style==='sawtooth'){for(let j=0;j<3;j++){const x=(j-1)*w/3;gable(intact,roof,w/3,.57,d-.04,x,.28+hh,0,true);box(intact,blueGlass,.065,.34,d*.85,x+w/6-.04,.28+hh+.23,0);}}
  else{gable(intact,roof,w,.55,d-.04,0,.28+hh,0);box(intact,steel,w*.74,.075,.23,0,.28+hh+.55,0);}
  for(const x of [-w*.26,w*.26]){box(intact,dark,w*.35,hh*.73,.08,x,.28+hh*.365,d/2);for(let i=0;i<5;i++)box(intact,steel,w*.32,.055,.045,x,.42+i*hh*.13,d/2+.035);}
  for(const x of [-w/2+.02,w/2-.02])box(intact,window,.06,.42,d*.56,x,hh*.72,0);
 }else if(style==='market'){
  const podium=1.02;box(intact,shell,w-.09,h,d-.12,0,.28+h/2,0);box(intact,roof,w-.02,.16,d-.02,0,h+.35,0);windows(intact,s,window,floors,1);
  for(let j=0;j<3;j++){const x=(j-1)*w/3;box(intact,dark,w*.27,.76,.06,x,.73,d/2);box(intact,j===1?amber:cream,w*.28,.18,.12,x,1.28,d/2);box(intact,j===1?rust:roof,w*.29,.11,.34,x,1.39,d/2-.15);}
  box(intact,cream,w-.04,.14,.11,0,podium+.52,-d/2);
 }else{
  // Western towers: staggered balcony spine. Eastern offices: broad glazing and vertical fins.
  box(intact,shell,w-.12,h,d-.12,0,.28+h/2,0);
  if(style==='tower'){for(let fl=0;fl<floors;fl++){const y=.65+fl*.99;for(const sign of [-1,1]){box(intact,cream,w-.02,.10,.17,0,y+.41,sign*(d/2-.10));for(const x of [-w*.29,w*.04,w*.32]){box(intact,window,.52,.48,.06,x,y,sign*(d/2-.02));if(fl>0&&x!==w*.32){box(intact,steel,.76,.11,.30,x,y-.31,sign*(d/2-.15));box(intact,sand,.74,.18,.05,x,y-.18,sign*(d/2-.01));}}}}for(const sign of [-1,1])box(intact,window,.06,h*.75,.62,sign*(w/2-.02),h*.52,0);}
  else{windows(intact,s,blueGlass,floors);for(const sign of [-1,1])for(let j=0;j<4;j++)box(intact,light,.095,h*.92,.085,(j-1.5)*w*.23,.28+h*.47,sign*(d/2-.02));}
  box(intact,dark,.78,.88,.08,0,.67,d/2);box(intact,roof,w-.02,.18,d-.02,0,h+.35,0);
  box(intact,steel,w*.32,.43,d*.36,-w*.19,h+.64,-d*.16);
 }
 if(battle){
  // Roof detail is part of the intact shell, so the entire installation
  // goes away on collapse. Keep heights below the existing flight envelope.
  if(style==='office'||style==='tower'||style==='market'){
   const y=h+.47;
   for(const sign of [-1,1]){
    box(intact,dark,w-.10,.115,.095,0,y,sign*(d/2-.07));
    box(intact,dark,.10,.115,d-.23,sign*(w/2-.074),y,0);
   }
   // Projecting sunshades on the western flats, striped roof canopy
   // on the market, and a clerestory over the eastern stairwell.
   if(style==='tower'){
    for(let i=1;i<floors;i++){
     const x=w*(i%2?.17:-.17);
     box(intact,roof,w*.58,.10,.38,x,i*.99+.13,d/2-.14);
     box(intact,cream,w*.58,.17,.07,x,i*.99+.23,d/2+.015);
    }
    box(intact,roof,.405*w,.143,d*.31,-.195*w,h+.50,d*.239);
    for(let j=0;j<4;j++)box(intact,cream,.16,.12,d*.34,(-.36+j*.11)*w,h+.617,d*.239);
   }else if(style==='market'){
    box(intact,brick,w*.78,.18,d*.22,0,h+.518,d*.265);
    for(let i=-1;i<=1;i++)gable(intact,i===0?cream:rust,w*.254,.25,d*.21,i*w*.252,h+.602,d*.265);
   }else{
    box(intact,blueGlass,w*.455,.25,d*.24,-w*.136,h+.585,d*.235);
    box(intact,light,w*.48,.10,d*.27,-w*.136,h+.752,d*.235);
   }
   const count=style==='market'?4:2;
   for(let i=0;i<count;i++){
    const x=style==='market'?(i-1.5)*w*.207:w*.213;
    const z=style==='market'?-.34:style==='office'?-1.13+i*.99:(i-.5)*1.15;
    box(intact,dark,w*.168,.139,.92,x,y+.033,z);
    for(let k=-1;k<=1;k++)box(intact,steel,w*.141,.055,.11,x,y+.11,z+k*.221);
   }
  }else if(style==='depot'){
   for(const sign of [-1,1])for(const z of [-.231,.231]){
    const skylight=box(intact,window,w*.247,.082,d*.243,sign*w*.269,h+.303,d*z);
    skylight.rotation.z=-sign*Math.atan(1.1/w);
   }
  }else if(style==='terrace'){
   for(const x of [-w/3,0,w/3])box(intact,cream,.20,.48,.26,x-.368,h+.432,-d*.288);
  }else{
   for(let i=-1;i<=1;i++){
    const skylight=box(intact,blueGlass,w*.17,.066,d*.53,i*w/3,h+.344,-.15);
    skylight.rotation.z=Math.atan(1.71/w);
   }
  }
 }
 // Damaged stage retains the roof/solid body, but breaks facade rhythms with
 // blackened openings and exposed masonry rather than a single huge scorch plate.
 for(let i=0;i<3;i++){const xx=(i-1)*w*.24,yy=.65+((i*2+1)%floors)*.99;box(damage,burn,w*.19,.51,.085,xx,yy,d/2+.04);const chip=box(damage,rubble,w*.20,.13,.13,xx,yy-.31,d/2+.04);chip.rotation.z=(i-1)*.16;}
 box(damage,burn,.09,h*.33,d*.25,w/2+.035,h*.42,-d*.16);
 // Critical: replace the entire intact mesh with a partial structural shell.
 // Missing roof quadrant and facade expose floors and columns. Footprint remains solid until destroyed.
 const coreH=Math.max(.72,h*.46);
 box(critical,burn,w*.88,.23,d*.88,0,.18,0);
 box(critical,shell,w*.48,coreH,d*.88,-w*.23,.28+coreH/2,0);
 for(let fl=0;fl<floors;fl++){
  const y=.28+fl*.99;const frac=fl===floors-1?.46:fl===floors-2?.70:.92;
  box(critical,fl===0?burn:concrete,w*frac,.15,d*.84,-w*(1-frac)*.5,y,0);
  if(fl<floors-1){for(const x of [-w*.35,w*.29])for(const z of [-d*.32,d*.28])if(!(fl>0&&x>0&&z>0))box(critical,burn,.17,.99,.17,x,y+.49,z);}
 }
 box(critical,shell,.20,h*.89,d*.85,-w*.44,.28+h*.445,0);box(critical,shell,w*.52,h*.82,.19,-w*.19,.28+h*.41,-d*.43);
 box(critical,roof,w*.41,.19,d*.43,-w*.24,h+.30,-d*.23);
 for(let i=0;i<4;i++){const o=box(critical,i%2?burn:steel,.085,.67,.085,w*.15+i*.16,h*.50,d*.26);o.rotation.z=.25+i*.13;}
 // Destroyed: low fractured slab fields, broken wall ends and embedded beams.
 // No tall walls after destruction; navigation deliberately reopens the old footprint.
 box(ruin,rubble,w*.89,.20,d*.88,0,.14,0);
 for(let i=0;i<13;i++){const x=Math.sin(i*2.4+s.x)*w*.32,z=Math.cos(i*2.4+s.z)*d*.32,hh=.15+(i%4)*.10,part=box(ruin,i%3===0?burn:i%3===1?shell:rubble,.45+(i%3)*.30,hh,.36+(i%4)*.16,x,.26+hh/2,z);part.rotation.y=i*.69;part.rotation.z=(i%3-1)*.23;}
 box(ruin,shell,.23,.79,d*.52,-w*.37,.49,-d*.05);box(ruin,burn,w*.46,.48,.25,w*.05,.33,-d*.32);
 for(let i=0;i<3;i++){const o=box(ruin,steel,w*.31,.07,.09,-w*.05,.44,i*.27-d*.23);o.rotation.y=.4+i*.21;}
 for(const g of [intact,damage,critical,ruin])batch(g);
 damage.visible=critical.visible=ruin.visible=false;
 return {root,intact,damage,critical,ruin,s,hp:100+floors*22,max:100+floors*22};
}
export class CivilianDistrict{
 readonly buildings:ReturnType<typeof build>[];
 destroyed=0;
 constructor(scene:T.Scene,sites=citySites,battle=false){this.buildings=sites.map(s=>build(s,battle));for(const b of this.buildings){scene.add(b.root);setCitySolid(b.s,true);}}
 private paint(b:ReturnType<typeof build>){const state=stateFor(b.hp,b.max);b.intact.visible=state==='intact'||state==='damaged';b.damage.visible=state==='damaged';b.critical.visible=state==='critical';b.ruin.visible=state==='destroyed';setCitySolid(b.s,state!=='destroyed');return state;}
 reset(){this.destroyed=0;for(const b of this.buildings){b.hp=b.max;this.paint(b);}}
 impact(x:number,z:number,damage:number,radius:number,fx?:(p:T.Vector3,large:boolean)=>void){
  for(const b of this.buildings){if(b.hp<=0)continue;const dx=Math.max(0,Math.abs(x-b.s.x)-b.s.w/2),dz=Math.max(0,Math.abs(z-b.s.z)-b.s.d/2),distance=Math.hypot(dx,dz);if(distance>radius)continue;
   const prior=stateFor(b.hp,b.max);b.hp=Math.max(0,b.hp-damage*(radius===0?1:1-.65*distance/radius));const after=this.paint(b);
   if(after!==prior){if(after==='destroyed')this.destroyed++;fx?.(new T.Vector3(b.s.x,after==='destroyed'?1:b.s.floors*.7,b.s.z),after==='destroyed');}
  }
 }
 closest(x:number,z:number){return [...this.buildings].filter(b=>b.hp>0).sort((a,b)=>Math.hypot(a.s.x-x,a.s.z-z)-Math.hypot(b.s.x-x,b.s.z-z))[0];}
}
