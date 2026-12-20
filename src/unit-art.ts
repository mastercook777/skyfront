import * as T from 'three';
import {militaryMaterial} from './render-style';
import {fireSignatures,recoilAmount,type WeaponId,type FireSignature} from './weapons';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export type UnitKind='infantry'|'tank'|'artillery'|'aa'|'repair'|'helicopter'|'rocket'|'heavyTank';
const mat=(color:number,metalness=.18,roughness=.68)=>militaryMaterial(color,metalness,roughness);
const armor=mat(0xc4cbc5),slate=mat(0x788b8c),dark=mat(0x26343b),rubber=mat(0x202a2e),steel=mat(0x627480,.42),blue=mat(0x205dab),orange=mat(0xb45e32),gold=mat(0xd4a154),green=mat(0x35967b),lamp=new T.MeshBasicMaterial({color:0xa5efc9}),glass=mat(0x173b47,.4,.25);
const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,10);
function group(p:T.Group,name='',x=0,y=0,z=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;}
function mesh(p:T.Group,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
function box(p:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const o=mesh(p,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o;}
function cyl(p:T.Group,r:number,h:number,m:T.Material,x=0,y=0,z=0){const o=mesh(p,cylGeo,m,x,y,z);o.scale.set(r,h,r);return o;}
// Closed eight-sided armor hull, distinct top/bottom chamfers; outward normals.
function hull(p:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0,taper=.82){
 const ring=[[-.36,.5],[.36,.5],[.5,.31],[.5,-.35],[.34,-.5],[-.34,-.5],[-.5,-.35],[-.5,.31]];
 const pos:number[]=[],idx:number[]=[];
 for(const [yy,k] of [[-h/2,.92],[h/2,taper]])for(const [rx,rz] of ring)pos.push(rx*w*k,yy,rz*d*k);
 for(let i=0;i<8;i++){const j=(i+1)%8;idx.push(i,j,i+8,j,j+8,i+8);}
 for(let i=1;i<7;i++){idx.push(0,i+1,i,8,8+i,8+i+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);const flat=g.toNonIndexed();g.dispose();flat.computeVertexNormals();return mesh(p,flat,m,x,y,z);
}
function tube(p:T.Group,r:number,len:number,m:T.Material,x=0,y=0,z=0){const o=cyl(p,r,len,m,x,y,z);o.rotation.x=Math.PI/2;return o;}
function mark(p:T.Group,name:string,x:number,y:number,z:number,m:T.Material){const g=group(p,name,x,y,z);for(let i=0;i<3;i++)box(g,.06,.018,.19,m,(i-1)*.09,0,0);return g;}
// Primary silhouettes designed separately; dimensions are authored in game space.
// A small shared material palette connects the roster without a common hull.
const ivory=mat(0xdce0d9),graphite=mat(0x39464e),panel=mat(0x9daeb0),red=mat(0xa94537);
// Longitudinal loft: each station supplies half-width, lower and upper height.
// Outward-facing triangles, planar facets, no per-frame mesh allocation.
function loft(p:T.Group,sections:readonly (readonly [number,number,number,number])[],m:T.Material){
 const v:number[]=[],ix:number[]=[];
 for(const [z,w,b,t] of sections){const h=t-b;for(const [x,y] of [[-.72,b],[-1,b+h*.27],[-.86,b+h*.76],[-.52,t],[.52,t],[.86,b+h*.76],[1,b+h*.27],[.72,b]])v.push(x*w,y,z);}
 for(let i=0;i<sections.length-1;i++)for(let k=0;k<8;k++){const n=(k+1)%8,a=i*8+k,b=i*8+n,c=a+8,d=b+8;ix.push(a,c,b,b,c,d);}
 for(let k=1;k<7;k++){ix.push(0,k,k+1);const j=(sections.length-1)*8;ix.push(j,j+k+1,j+k);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);const flat=g.toNonIndexed();g.dispose();flat.computeVertexNormals();return mesh(p,flat,m);
}
function infantry(root:T.Group,team:T.Material,rockets=false){
 for(let i=0;i<2;i++){
  const p=group(root,'trooper'+i,(i-.5)*1.06,0,(i-.5)*.42);
  // Athletic armored trooper: hip, thigh, knee and boot read independently.
  hull(p,.36,.19,.25,dark,0,.69,0,.95);
  for(let j=0;j<2;j++){const side=j?1:-1,l=group(p,'leg'+i+j,side*.13,.70,0);
   hull(l,.19,.38,.24,slate,0,-.17,0,.95);hull(l,.17,.21,.075,armor,0,-.17,.12);
   const k=group(l,'knee'+i+j,0,-.37,0);hull(k,.20,.14,.19,team,0,-.015,.04);
   hull(k,.17,.26,.21,ivory,0,-.14,0,.85);box(k,.20,.09,.29,rubber,0,-.275,.05);
  }
  const body=group(p,'aim'+i,0,.77,0);
  hull(body,rockets?.55:.49,.44,.33,graphite,0,.21,0,.96);
  loft(body,[[-.16,.20,.08,.39],[.04,.26,.05,.43],[.21,.17,.12,.37]],ivory);
  hull(body,.49,.12,.30,team,0,.38,.025,.94);box(body,.26,.10,.05,slate,0,.15,.20);
  hull(body,rockets?.37:.29,.37,.21,slate,0,.21,-.23);box(body,.19,.065,.09,gold,0,.41,-.24);
  const head=group(body,'helmet',0,.56,0);loft(head,[[-.14,.12,-.13,.08],[0,.17,-.15,.16],[.15,.14,-.09,.10]],ivory);
  hull(head,.27,.11,.065,glass,0,-.015,.139,.96);box(head,.09,.11,.05,dark,0,-.10,.13);
  for(const side of [-1,1]){
   const arm=group(body,'arm'+i+(side>0?1:0),side*.30,.34,0);
   hull(arm,.22,.22,.27,team,0,-.035,0,.82);hull(arm,.13,.19,.17,graphite,0,-.17,0);
   hull(arm,.15,.18,.18,ivory,0,-.24,.10);box(arm,.12,.10,.15,dark,0,-.32,.15);
  }
  if(rockets){
   const w=group(body,'weapon'+i,.32,.50,.09);
   tube(w,.12,.86,slate,0,0,.09);tube(w,.17,.16,ivory,0,0,.47);tube(w,.16,.14,team,0,0,-.32);tube(w,.105,.045,dark,0,0,.565);
   hull(w,.14,.13,.23,graphite,-.12,.12,.18);box(w,.08,.075,.04,glass,-.12,.14,.30);group(w,'muzzle'+i,0,0,.60);
   for(const x of [-.11,.11]){cyl(body,.077,.46,graphite,x,.23,-.31);cyl(body,.086,.10,team,x,.43,-.31);}
   body.getObjectByName('arm'+i+'1')!.rotation.x=-.65;
  }else{
   const hand=body.getObjectByName('arm'+i+'1') as T.Group;
   const w=group(hand,'weapon'+i,-.10,-.27,.17);
   hull(w,.17,.18,.49,graphite,0,0,.13,.91);box(w,.13,.09,.34,ivory,0,.085,.15);
   box(w,.09,.20,.13,dark,0,-.14,.07);tube(w,.038,.31,steel,0,0,.48);box(w,.09,.08,.07,glass,0,.14,.09);group(w,'muzzle'+i,0,0,.65);
  }
 }
}
function rocket(root:T.Group,team:T.Material){infantry(root,team,true);}
// Tracked bogies: visible side wheels, belt and segmented skirt. Body is
// intentionally not part of this helper, so each vehicle has its own hull.
function bogies(root:T.Group,team:T.Material,width:number,length:number,heavy=false){
 for(const side of [-1,1]){
  const x=side*width*.5,tw=heavy?.64:.48;
  loft(root,[[-length/2,tw*.35,.11,.44],[-length*.37,tw*.5,.03,.66],[length*.36,tw*.5,.03,.66],[length/2,tw*.35,.15,.48]],rubber).position.x=x;
  for(let i=0;i<(heavy?5:4);i++){const z=(i/(heavy?4:3)-.5)*length*.72;const wheel=cyl(root,heavy?.27:.23,.12,steel,x+side*tw*.44,.31,z);wheel.rotation.z=Math.PI/2;const cap=cyl(root,.10,.14,dark,x+side*tw*.5,.31,z);cap.rotation.z=Math.PI/2;}
  const belt=group(root,'track'+side,x,.66,0);for(let k=-4;k<=4;k++)box(belt,tw*.92,.035,.09,graphite,0,0,k*length*.085);
  for(let k=0;k<3;k++)hull(root,tw*1.12,heavy?.42:.28,length*.29,k===0?team:ivory,x,.77,(k-1)*length*.30,.88);
 }
}
function wheels(root:T.Group,halfWidth:number,length:number,axles:number){
 for(const side of [-1,1])for(let i=0;i<axles;i++){const z=(i/(axles-1)-.5)*length*.79;
  const tire=cyl(root,.36,.30,rubber,side*halfWidth,.37,z);tire.rotation.z=Math.PI/2;
  const hub=cyl(root,.20,.32,steel,side*halfWidth,.37,z);hub.rotation.z=Math.PI/2;
 }
}
function vents(root:T.Group,x:number,y:number,z:number,w:number){
 box(root,w,.035,.48,graphite,x,y,z);for(let i=0;i<4;i++)box(root,w*.84,.035,.043,panel,x,y+.025,z-.16+i*.107);
}
function noseLights(root:T.Group,x:number,y:number,z:number){for(const side of [-1,1]){box(root,.18,.10,.06,glass,side*x,y,z);box(root,.10,.055,.025,gold,side*x,y,z+.035);}}
function tankRig(root:T.Group,team:T.Material){
 bogies(root,team,1.78,3.25);
 loft(root,[[-1.64,.73,.32,.91],[-1.19,.90,.29,1.13],[.56,.88,.26,1.08],[1.58,.70,.28,.72]],slate);
 loft(root,[[-1.30,.77,.86,1.11],[.35,.79,.91,1.16],[1.55,.63,.68,.88]],ivory);
 noseLights(root,.52,.70,1.57);vents(root,-.43,1.14,-.91,.51);
 cyl(root,.72,.14,graphite,0,1.18,-.12);
 const turret=group(root,'aim0',0,1.24,-.12);
 loft(turret,[[-.94,.65,.02,.42],[-.45,.82,.02,.60],[.42,.75,.02,.55],[.82,.41,.03,.34]],ivory);
 for(const side of [-1,1])hull(turret,.46,.34,1.13,team,side*.58,.28,-.14,.87);
 box(turret,.28,.15,.29,glass,-.40,.62,.07);mark(turret,'serial',.36,.61,-.28,graphite);
 const barrel=group(turret,'weapon0',0,.31,.64);hull(barrel,.43,.33,.53,steel,0,0,.08);
 tube(barrel,.108,1.51,graphite,0,0,.96);tube(barrel,.16,.44,armor,0,0,.57);tube(barrel,.15,.25,steel,0,0,1.70);group(barrel,'muzzle0',0,0,1.85);
}
function heavyTank(root:T.Group,team:T.Material){
 bogies(root,team,2.30,3.85,true);
 loft(root,[[-1.96,1.03,.32,1.16],[-1.34,1.19,.30,1.39],[.65,1.16,.30,1.35],[1.94,.89,.35,.88]],graphite);
 loft(root,[[-1.59,.97,1.03,1.36],[.52,1.09,1.06,1.42],[1.88,.88,.81,1.02]],ivory);
 for(const side of [-1,1]){hull(root,.50,.36,1.06,team,side*.91,1.21,.98,.83);box(root,.25,.06,.22,gold,side*.94,1.41,.95);}
 noseLights(root,.66,.86,1.93);vents(root,-.55,1.38,-1.24,.67);
 cyl(root,.97,.16,graphite,0,1.43,-.16);const turret=group(root,'aim0',0,1.53,-.16);
 loft(turret,[[-1.02,.89,.02,.53],[-.59,1.04,.03,.77],[.49,.94,.03,.68],[.95,.65,.04,.44]],ivory);
 for(const side of [-1,1])hull(turret,.53,.42,1.43,team,side*.77,.34,-.12,.87);
 box(turret,.34,.13,.32,glass,-.52,.79,-.03);mark(turret,'serial',.42,.78,-.29,graphite);
 for(let i=0;i<2;i++){const side=i?1:-1,w=group(turret,'weapon'+i,side*.43,.37,.77);
  hull(w,.55,.44,.55,steel,0,0,.08);tube(w,.14,1.65,graphite,0,0,1.03);tube(w,.20,.47,armor,0,0,.65);tube(w,.19,.30,steel,0,0,1.83);group(w,'muzzle'+i,0,0,2.01);}
 const pod=group(root,'heavy-aa-pod',.78,1.48,-1.32);hull(pod,.76,.55,.88,slate,0,.24,0,.93);for(const x of [-.17,.17])for(const z of [-.19,.19]){cyl(pod,.107,.05,dark,x,.52,z);cyl(pod,.066,.04,gold,x,.55,z);}group(pod,'heavy-aa-muzzle',0,.63,0);
}
export function heavyAAMuzzle(root:T.Group){return root.getObjectByName('heavy-aa-muzzle')?.getWorldPosition(new T.Vector3())??root.position.clone().add(new T.Vector3(0,2,0));}
function artillery(root:T.Group,team:T.Material){
 // Long chassis, forward armored cab, rear exposed cradle and recoil assembly.
 bogies(root,team,1.86,3.70);
 loft(root,[[-1.88,.74,.27,.86],[-1.28,.85,.26,1.03],[.72,.88,.30,1.10],[1.84,.69,.31,.84]],slate);
 loft(root,[[.24,.81,.86,1.48],[1.05,.70,.89,1.45],[1.78,.57,.85,1.10]],ivory);
 hull(root,1.12,.13,.65,team,0,1.49,.87);hull(root,.90,.25,.055,glass,0,1.19,1.52);
 for(const side of [-1,1]){box(root,.27,.32,.66,graphite,side*.78,.59,-1.66);hull(root,.34,.22,.46,steel,side*.78,.26,-1.95);}
 const turret=group(root,'aim0',0,1.14,-.62);cyl(turret,.64,.17,graphite,0,.10,0);
 for(const side of [-1,1]){hull(turret,.36,.72,1.08,team,side*.53,.48,-.07,.90);cyl(turret,.24,.15,steel,side*.65,.60,.11).rotation.z=Math.PI/2;}
 const cradle=group(turret,'elevation0',0,.65,.12);cradle.rotation.x=-.30;
 const w=group(cradle,'weapon0');hull(w,.56,.50,1.04,ivory,0,0,.13);tube(w,.16,2.13,graphite,0,0,1.43);tube(w,.23,.55,steel,0,0,.76);hull(w,.49,.38,.39,steel,0,0,2.54,.94);tube(w,.14,.05,dark,0,0,2.76);group(w,'muzzle0',0,0,2.80);
}
function aa(root:T.Group,team:T.Material){
 // Wheeled low hull plus open twin elevated autocannon assemblies.
 wheels(root,.88,2.82,3);
 loft(root,[[-1.50,.70,.37,1.12],[-.94,.80,.37,1.20],[.60,.79,.39,1.13],[1.55,.60,.40,.82]],ivory);
 hull(root,1.30,.13,.84,team,0,1.14,.68);hull(root,.85,.18,.055,glass,0,.91,1.35);noseLights(root,.48,.67,1.55);
 const turret=group(root,'aim0',0,1.17,-.22);cyl(turret,.56,.17,graphite,0,.09,0);hull(turret,1.22,.27,.92,slate,0,.22,0);
 const elev=group(turret,'elevation0',0,.40,.06);elev.rotation.x=-.28;
 for(let i=0;i<2;i++){const side=i?1:-1,w=group(elev,'weapon'+i,side*.53,0,0);
  loft(w,[[-.63,.26,-.19,.24],[.16,.33,-.22,.29],[.57,.27,-.16,.18]],team);
  for(const x of [-.115,.115]){tube(w,.074,.95,graphite,x,0,.79);tube(w,.10,.13,steel,x,0,1.27);}
  box(w,.40,.05,.47,ivory,0,.29,-.08);group(w,'muzzle'+i,0,0,1.36);
 }
 const radar=group(turret,'radar',0,1.02,-.64);box(radar,.10,.34,.10,steel,0,-.17,0);hull(radar,.73,.33,.14,graphite,0,.06,0,.95);box(radar,.60,.22,.035,panel,0,.06,.08);
}
function repair(root:T.Group,team:T.Material){
 // Tall forward cab, open rear equipment deck and articulated service emitter.
 wheels(root,.97,3.44,4);
 loft(root,[[-1.83,.83,.38,.86],[-1.19,.91,.38,.91],[.81,.91,.38,.94],[1.78,.67,.40,.82]],graphite);
 loft(root,[[.08,.77,.88,1.69],[.95,.76,.88,1.72],[1.71,.59,.91,1.35]],ivory);
 hull(root,1.36,.15,.92,team,0,1.71,.72);hull(root,1.04,.31,.06,glass,0,1.42,1.52);
 for(const side of [-1,1]){hull(root,.51,.54,1.19,slate,side*.65,1.14,-.86,.94);box(root,.35,.055,.80,green,side*.65,1.43,-.86);box(root,.17,.04,.16,ivory,side*.65,1.46,-.65);}
 noseLights(root,.50,.83,1.75);const turret=group(root,'aim0',0,1.10,-.71);cyl(turret,.36,.29,steel,0,.17,0);
 const elev=group(turret,'elevation0',0,.43,0);elev.rotation.x=-.43;const w=group(elev,'weapon0');
 hull(w,.31,.32,.89,ivory,0,0,.36);tube(w,.08,.69,steel,.14,.12,.42);hull(w,.25,.24,.75,team,0,.08,.97);
 hull(w,.52,.32,.46,graphite,0,.08,1.42);for(const side of [-1,1]){box(w,.12,.13,.34,ivory,side*.19,.06,1.62);box(w,.075,.08,.12,lamp,side*.19,.06,1.80);}box(w,.28,.09,.07,green,0,.06,1.65);group(w,'muzzle0',0,.06,1.81);
}
function helicopter(root:T.Group,team:T.Material,field=false){
 // Narrow stepped tandem cockpit, shoulder nacelles, tapered boom and
 // under-wing missile rails; original airframe rather than a scaled old hull.
 loft(root,[[-1.75,.36,-.28,.30],[-1.03,.61,-.41,.58],[.08,.56,-.43,.46],[1.03,.40,-.34,.28],[1.76,.24,-.14,.03]],ivory);
 loft(root,[[.01,.36,.29,.57],[.45,.38,.27,.73],[.83,.33,.22,.56],[1.30,.27,.07,.30],[1.67,.20,-.01,.10]],glass);
 // Frame separates the two tandem canopy sections without an oversized glass cube.
 hull(root,.66,.075,.12,ivory,0,.56,.66,.98);hull(root,.54,.07,.10,ivory,0,.28,1.37,.98);
 loft(root,[[-3.55,.115,-.06,.15],[-2.84,.17,-.10,.21],[-1.48,.34,-.21,.35]],slate);
 loft(root,[[-3.53,.10,.07,1.08],[-3.21,.12,.09,.88],[-2.82,.10,.13,.26]],team);
 for(const side of [-1,1]){
  const nacelle=group(root,'engine'+side,side*.53,.18,-.69);loft(nacelle,[[-.82,.20,-.15,.21],[-.35,.29,-.22,.36],[.54,.25,-.17,.27]],team);tube(nacelle,.17,.15,graphite,0,.03,-.82);box(nacelle,.24,.07,.33,panel,0,.32,-.14);
  const wing=group(root,'wing'+side,side*.79,-.11,-.25);loft(wing,[[-.57,.63,-.055,.06],[.18,.60,-.07,.08],[.43,.38,-.06,.08]],ivory);hull(wing,.39,.10,.68,team,side*.37,.03,-.08);
  const rack=group(wing,'rack',side*.26,-.20,0);box(rack,.37,.11,.85,graphite);
  for(const x of [-.11,.11]){tube(rack,.075,.85,ivory,x,-.09,.03);tube(rack,.077,.11,gold,x,-.09,.37);}
  group(rack,'muzzle'+(side===-1?0:1),0,-.09,.52);
  if(field){
   const skid=group(root,'gear'+side,side*.45,-.31,0);
   for(const z of [-.61,.64])box(skid,.076,.416,.10,steel,0,-.145,z).rotation.z=side*.28;
   tube(skid,.065,1.916,graphite,side*.057,-.35,0);
   const tip=tube(skid,.061,.315,graphite,side*.057,-.287,1.079);tip.rotation.x-=.44;
  }else{
   const leg=group(root,'gear'+side,side*.41,-.30,.39);box(leg,.10,.40,.11,steel,0,-.14,0);const wheel=cyl(leg,.16,.11,rubber,0,-.32,0);wheel.rotation.z=Math.PI/2;
  }
  box(root,.14,.08,.44,team,side*.34,.02,1.05);box(root,.12,.07,.12,side===1?lamp:red,side*1.35,-.12,-.28);
 }
 if(!field){const tailWheel=cyl(root,.12,.10,rubber,0,-.20,-2.66);tailWheel.rotation.z=Math.PI/2;}
 hull(root,.30,.24,.33,graphite,0,-.20,1.56);
 cyl(root,.13,.45,steel,0,.62,-.43);const rotor=group(root,'rotor',0,.92,-.43);cyl(rotor,.27,.13,graphite);
 for(let i=0;i<4;i++){const blade=group(rotor,'blade'+i);blade.rotation.y=i*Math.PI/2;
  loft(blade,[[.19,.16,-.024,.024],[.58,.19,-.026,.026],[2.22,.145,-.020,.020],[2.62,.085,-.016,.016]],graphite);
  box(blade,.20,.041,.29,ivory,0,.012,2.42);
 }
 const tail=group(root,'tailRotor',.13,.52,-3.34);tail.rotation.z=Math.PI/2;box(tail,.12,.04,1.21,graphite);box(tail,1.21,.04,.12,graphite);cyl(tail,.12,.11,steel);
}
// The opening uses the original masters. Build field fittings once, in the
// local frame of each moving part, before caching either side's template.
const fieldBlue=mat(0x2265bf),fieldOrange=mat(0xd65b27),signalGold=mat(0xffdf88);
const paint=mat(0xffffff);
paint.vertexColors=true;
function fieldFinish(root:T.Group,kind:UnitKind,enemy:boolean){
 const color=enemy?fieldOrange:fieldBlue;
 const accent=enemy?signalGold:ivory;
 // Broad bands read from above. One solid tab vs two separated tabs carries
 // the same distinction on both flanks, even with reduced color contrast.
 function insignia(p:T.Group,x:number,y:number,z:number,width:number,depth:number){
  const count=enemy?2:1;
  for(let i=0;i<count;i++){
   const tab=box(p,width,.022,depth*(enemy?.42:1),accent,x,y,z+(i-(count-1)/2)*depth*.79);
   tab.rotation.y=-.18;
  }
 }
 const part=(name:string)=>root.getObjectByName(name) as T.Group;
 const top=part('aim0');
 if(kind==='infantry'||kind==='rocket'){
  for(let i=0;i<2;i++){
   const body=part('aim'+i),head=body.getObjectByName('helmet') as T.Group;
   hull(head,.431,.066,.415,ivory,0,.067,0,.866);
   hull(head,.404,.091,.385,ivory,0,.14,-.012,.53);
   hull(head,.362,.103,.128,graphite,0,-.012,.124,.97);
   box(head,.238,.051,.03,lamp,0,-.005,.187);
   hull(head,.204,.088,.119,armor,0,-.094,.115,.96);
   for(const x of [-.053,.053])box(head,.024,.022,.094,slate,x,.179,-.04);
   for(const s of [-1,1]){
    cyl(head,.085,.064,slate,s*.157,0,-.015).rotation.z=Math.PI/2;
    const arm=part('arm'+i+(s>0?1:0));
    hull(arm,.29,.20,.37,color,0,.011,0,.81);
    if(s<0||kind==='infantry'){
     insignia(arm,0,.121,0,.17,.125);
     box(arm,.022,.039,.204,accent,s*.126,.014,0);
    }
    hull(body,.125,.17,.12,armor,s*.14,-.003,.154);
   }
   if(kind==='rocket'){
    hull(body,.45,.10,.30,color,0,.505,-.295);
    for(const s of [-1,1])box(body,.097,.028,.19,gold,s*.098,.561,-.295);
   }else{
    hull(body,.39,.36,.225,color,0,.263,-.245);
    box(body,.25,.085,.034,graphite,0,.292,-.35);
   }
  }
  return;
 }
 if(kind==='helicopter'){
  // Enclosed tail fan, stepped canopy spine and wing-tip recognition bars.
  const ring=mesh(root,new T.TorusGeometry(.686,.071,6,24),ivory,.13,.52,-3.34);
  ring.rotation.y=Math.PI/2;
  hull(root,.31,.115,.39,color,0,.558,-1.01);
  for(const side of [-1,1]){
   const wing=part('wing'+side);
   hull(wing,.51,.115,.79,color,side*.29,.068,-.083);
   insignia(wing,side*.29,.136,-.10,.30,.225);
   const frame=box(root,.048,.057,.88,panel,side*.145,.472,1.014);
   frame.rotation.x=.49;
   hull(root,.24,.12,.57,color,side*.352,.036,.86);
  }
  return;
 }
 if(kind==='tank'||kind==='heavyTank'||kind==='artillery'){
  const heavy=kind==='heavyTank',art=kind==='artillery';
  const x=heavy?1.15:art?.93:.89,length=heavy?3.85:art?3.70:3.25;
  const nose=heavy?1.933:art?1.842:1.583,deck=heavy?.841:art?.764:.679;
  hull(root,heavy?1.63:1.24,.216,.263,armor,0,deck-.059,nose-.065,.906);
  box(root,heavy?1.18:.898,.113,.126,graphite,0,deck-.196,nose-.014);
  for(const s of [-1,1]){
   // Deep segmented skirts leave a contrasting lip and the bogies visible.
   for(let i=0;i<(heavy?5:4);i++){
    const z=(i/(heavy?4:3)-.5)*length*.72;
    cyl(root,.131,.035,armor,s*(x+(heavy?.402:.322)),.31,z).rotation.z=Math.PI/2;
    cyl(root,.063,.036,steel,s*(x+(heavy?.422:.342)),.31,z).rotation.z=Math.PI/2;
   }
   const lampX=s*(heavy?.66:.52);
   box(root,.259,.144,.112,graphite,lampX,deck,nose+.04);
   box(root,.176,.068,.033,lamp,lampX,deck,nose+.105);
   for(let i=-1;i<=1;i++){
    const z=i*length*.30;
    hull(root,heavy?.54:.41,heavy?.42:.34,length*.272,color,s*(x+.123),heavy?.804:.764,z,.86);
    box(root,.074,.061,.119,graphite,s*(x+(heavy?.374:.31)),.80,z-.24);
   }
   if(art){
    box(root,.33,.40,.52,graphite,s*.52,1.085,-1.47);
    for(const z of [-1.62,-1.34])box(root,.30,.06,.15,panel,s*.52,1.30,z);
    insignia(top,s*.535,.852,-.15,.236,.284);
   }else{
    const h=heavy?.783:.621,offset=heavy?.679:.534;
    hull(top,heavy?.57:.44,heavy?.43:.35,heavy?1.38:1.07,color,s*offset,h-(heavy?.215:.175),-.105,.77);
    insignia(top,s*offset,h+.012,-.21,heavy?.29:.23,.315);
   }
  }
  if(!art){
   const y=heavy?.77:.604;
   cyl(top,.246,.061,graphite,0,y,-.37);
   cyl(top,.192,.053,panel,0,y+.042,-.37);
   box(top,.193,.064,.048,lamp,heavy?-.52:-.40,heavy?.8:.627,heavy?.14:.228);
  }else{
   vents(root,0,1.028,-1.444,.55);
   box(root,.057,.24,.085,ivory,0,1.212,1.53);
  }
  return;
 }
 const repairTruck=kind==='repair';
 for(const s of [-1,1]){
  const x=s*(repairTruck?.921:.831);
  const n=repairTruck?4:3;
  for(let i=0;i<n;i++){
   const z=(i/(n-1)-.5)*(repairTruck?3.44:2.82)*.79;
   hull(root,.46,.211,repairTruck?.886:1.05,color,x,.811,z,.81);
   cyl(root,.122,.053,panel,s*(repairTruck?1.13:1.04),.37,z).rotation.z=Math.PI/2;
  }
  if(repairTruck){
   hull(root,.287,.37,.982,color,s*.732,1.085,.735);
   box(root,.074,.031,.32,ivory,s*.65,1.474,-.65);
   box(root,.189,.097,.157,gold,s*.39,1.824,.968);
  }
 }
 if(repairTruck){
  // Knuckle and contrasting jaw guards travel with the service arm.
  const arm=part('weapon0');
  cyl(arm,.216,.413,graphite,0,.061,.724).rotation.z=Math.PI/2;
  cyl(arm,.133,.436,gold,0,.061,.724).rotation.z=Math.PI/2;
  box(arm,.37,.088,.21,gold,0,.255,1.44);
  for(const s of [-1,1])box(arm,.108,.136,.227,green,s*.197,.171,1.679);
  box(root,.065,.342,.092,ivory,0,1.424,1.547);
  for(const s of [-1,1]){
   const window=box(root,.086,.306,.59,glass,s*.672,1.398,.799);
   window.rotation.z=s*.286;
   box(root,.237,.087,.065,lamp,s*.508,.851,1.796);
  }
  box(root,.613,.174,.098,graphite,0,.872,1.756);
  for(const y of [.831,.904])box(root,.558,.026,.039,slate,0,y,1.806);
  insignia(root,0,1.797,.49,.62,.265);
 }else{
  const radar=part('radar');
  // The mast meets the rotating base at the back of the chassis.
  hull(top,.36,.28,.486,slate,0,.184,-.547,.7);
  cyl(radar,.092,.532,steel,0,-.508,0);
  cyl(radar,.142,.114,graphite,0,-.653,0);
  hull(radar,1.02,.437,.236,graphite,0,.057,0,.956);
  for(const s of [-1,1]){
   box(radar,.809,.309,.036,armor,0,.057,s*.12);
   box(radar,.11,.339,.247,color,s*.45,.057,0);
  }
  insignia(root,0,1.219,.787,.61,.237);
 }
}

// Batch opaque painted surfaces by pivot using linear vertex color. Keep
// distinct optical, metallic and unlit finishes, and all animation anchors.
function consolidate(g:T.Group,field:boolean){
 for(const c of [...g.children])if(c instanceof T.Group)consolidate(c,field);
 const batches=new Map<T.Material,T.Mesh[]>();
 for(const c of g.children)if(c instanceof T.Mesh&&!Array.isArray(c.material)){
  const m=field&&c.material instanceof T.MeshStandardMaterial&&c.material.roughness===paint.roughness&&c.material.metalness===paint.metalness?paint:c.material;
  const a=batches.get(m)??[];a.push(c);batches.set(m,a);
 }
 for(const [m,meshes] of batches){
  const geos=meshes.map(o=>{
   o.updateMatrix();const src=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   src.applyMatrix4(o.matrix);src.deleteAttribute('uv');
   if(m===paint){
    const c=(o.material as T.MeshStandardMaterial).color;
    const rgb=new Float32Array(src.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    src.setAttribute('color',new T.BufferAttribute(rgb,3));
   }
   return src;
  });
  const merged=mergeGeometries(geos,false);for(const q of geos)q.dispose();
  if(!merged)throw Error('Unit mesh merge failed');
  merged.userData.sharedArmy=true;const o=mesh(g,merged,m);
  for(const old of meshes){g.remove(old);if(old.geometry!==boxGeo&&old.geometry!==cylGeo)old.geometry.dispose();}
 }
}
type Rig={kind:UnitKind;aim:T.Group[];weapon:T.Group[];weaponZ:number[];muzzle:T.Group[];elev:T.Group|null;tracks:T.Group[];legs:T.Group[];knees:T.Group[];arms:T.Group[];troopers:T.Group[];radar:T.Group|null;lastX:number;lastZ:number;phase:number;motion:number;shots:{age:number;fresh:boolean;profile:FireSignature}[];serial:number;initialized:boolean;aimed:boolean};
const rotorBlurGeo=new T.RingGeometry(.35,2.62,40),rotorBlurMat=new T.MeshBasicMaterial({color:0x364852,transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false});rotorBlurGeo.userData.sharedArmy=true;
const templates=new Map<string,T.Group>(),rigs=new WeakMap<T.Group,Rig>();
export function createBattleUnitModel(kind:UnitKind,enemy=false){return createUnitModel(kind,enemy,true);}
export function createUnitModel(kind:UnitKind,enemy=false,field=false){
 const key=kind+String(enemy)+String(field);let template=templates.get(key);
 if(!template){
  template=new T.Group();const team=field?(enemy?fieldOrange:fieldBlue):(enemy?orange:blue);
  if(kind==='helicopter')helicopter(template,team,field);
  else ({infantry,tank:tankRig,artillery,aa,repair,rocket,heavyTank}[kind])(template,team);
  if(field)fieldFinish(template,kind,enemy);
  consolidate(template,field);templates.set(key,template);
 }
 const root=template.clone(true);
 if(kind==='helicopter'){const rotor=root.getObjectByName('rotor')!;const disk=new T.Mesh(rotorBlurGeo,rotorBlurMat);disk.rotation.x=-Math.PI/2;disk.position.y=.018;disk.name='rotor-motion';disk.castShadow=false;disk.receiveShadow=false;rotor.add(disk);}
 const get=(n:string)=>root.getObjectByName(n) as T.Group|undefined;
 const many=(names:string[])=>names.map(get).filter((x):x is T.Group=>!!x);
 rigs.set(root,{kind,aim:many(['aim0','aim1']),weapon:many(['weapon0','weapon1']),weaponZ:many(['weapon0','weapon1']).map(w=>w.position.z),muzzle:many(['muzzle0','muzzle1']),elev:get('elevation0')??null,tracks:many(['track-1','track1']),legs:many(['leg00','leg01','leg10','leg11']),knees:many(['knee00','knee01','knee10','knee11']),arms:many(['arm00','arm01','arm10','arm11']),troopers:many(['trooper0','trooper1']),radar:get('radar')??null,lastX:0,lastZ:0,phase:0,motion:0,shots:[],serial:0,initialized:false,aimed:false});
 return root;
}
// Rescue passengers occupy one seat each. Keep the same articulated model
// from the field transmission through pickup and into the firing line.
export function singleRifleman(root:T.Group,crew=false,radio=false){
 const rig=rigs.get(root);
 if(!rig||rig.kind!=='infantry')return;
 rig.troopers[0].position.set(0,0,0);
 rig.troopers[1].visible=false;
 rig.muzzle.length=1;
 rig.weapon[0].rotation.x=.78;
 // Unit-specific webbing, flight survival kit and the signaller's whip aerial.
 const body=group(rig.aim[0]),head=group(rig.aim[0].getObjectByName('helmet') as T.Group);
 const tape=crew?gold:fieldBlue;
 box(head,.072,.045,.31,tape,0,.163,0);
 box(head,.27,.028,.05,graphite,0,.044,.181);
 for(const s of [-1,1]){
  box(head,.036,.056,.103,tape,s*.206,0,-.016);
  box(body,.07,.32,.042,dark,s*.153,.18,.191);
  box(body,.116,.156,.08,slate,s*.162,.08,.22);
  box(body,.12,.04,.084,tape,s*.162,.126,.223);
  box(body,.125,.22,.106,tape,s*.157,.254,.192).rotation.z=-s*.13;
  box(body,.13,.035,.11,ivory,s*.157,.27,.192);
  box(body,.06,.325,.09,graphite,s*.1,.2,-.33);
 }
 box(body,.2,.073,.04,dark,0,.24,.22);
 box(body,.09,.03,.042,ivory,0,.24,.228);
 if(radio){
  box(body,.025,.52,.025,graphite,-.2,.58,-.25);
  box(body,.035,.075,.035,signalGold,-.2,.83,-.25);
  box(head,.04,.092,.098,graphite,-.218,0,0);
  box(head,.018,.022,.225,slate,-.204,-.04,.094).rotation.x=.26;
 }
 consolidate(head,true);consolidate(body,true);
}
// Template geometries/materials live for the game session; dispose instance-only attachments.
export function disposeUnit(root:T.Group,keep?:T.BufferGeometry){root.traverse(o=>{if(o instanceof T.Mesh&&o.geometry!==keep&&!o.geometry.userData.sharedArmy)o.geometry.dispose();});}
const aimLocal=new T.Vector3();
export function aimUnit(root:T.Group,target:T.Vector3){
 const r=rigs.get(root);if(!r)return;
 root.updateWorldMatrix(true,false);root.worldToLocal(aimLocal.copy(target));
 for(const a of r.aim){const p=a.getWorldPosition(new T.Vector3());root.worldToLocal(p);a.rotation.y=Math.atan2(aimLocal.x-p.x,aimLocal.z-p.z);}
 if(r.elev){const p=r.elev.getWorldPosition(new T.Vector3());root.worldToLocal(p);const elev=Math.atan2(aimLocal.y-p.y,Math.hypot(aimLocal.x-p.x,aimLocal.z-p.z));r.elev.rotation.x=-Math.max(r.kind==='artillery'?.25:0,Math.min(.95,elev));}
 if(r.kind==='rocket')for(const w of r.weapon){const p=w.getWorldPosition(new T.Vector3());w.rotation.x=-Math.max(-.12,Math.min(.85,Math.atan2(target.y-p.y,Math.hypot(target.x-p.x,target.z-p.z))));}
 r.aimed=true;
}
const defaultWeapon:Record<UnitKind,WeaponId>={infantry:'serviceRifle',tank:'battleCannon',artillery:'howitzer',aa:'rapidAACannon',repair:'repairEmitter',helicopter:'battleCannon',rocket:'infantryRocket',heavyTank:'battleCannon'};
export function unitMuzzle(root:T.Group,target:T.Vector3,id?:WeaponId){const r=rigs.get(root);if(!r||!r.muzzle.length)return root.position.clone().add(new T.Vector3(0,1.2,0));
 aimUnit(root,target);const slot=r.serial++%r.muzzle.length;const origin=r.muzzle[slot].getWorldPosition(new T.Vector3());r.shots[slot]={age:0,fresh:true,profile:fireSignatures[id??defaultWeapon[r.kind]]};return origin;
}
export function updateUnitVisual(root:T.Group,dt:number,grounded=true){
 const r=rigs.get(root);if(!r)return;
 if(r.kind==='helicopter'){const rotor=root.getObjectByName('rotor'),tail=root.getObjectByName('tailRotor');if(rotor)rotor.rotation.y+=dt*27;if(tail)tail.rotation.y+=dt*40;return;}
 const d=r.initialized&&grounded?Math.hypot(root.position.x-r.lastX,root.position.z-r.lastZ):0;r.lastX=root.position.x;r.lastZ=root.position.z;r.initialized=true;
 const moving=Math.min(1,d/Math.max(.001,dt)/2.5);r.motion=T.MathUtils.lerp(r.motion,moving,1-Math.exp(-12*dt));r.phase+=d*((r.kind==='infantry'||r.kind==='rocket')?6:4);for(const shot of r.shots){if(!shot)continue;if(shot.fresh)shot.fresh=false;else shot.age+=dt;}
 const kick=(i:number)=>r.shots[i]?recoilAmount(r.shots[i].profile,r.shots[i].age):0;
 if(r.kind==='infantry'||r.kind==='rocket'){for(let i=0;i<2;i++){const ph=r.phase+i*.65;
  for(let j=0;j<2;j++){const k=i*2+j,a=ph+j*Math.PI,swing=Math.sin(a)*r.motion;r.legs[k].rotation.x=.62*swing;r.knees[k].rotation.x=-.50*Math.max(0,-swing);r.arms[k].rotation.x=r.kind==='rocket'?(j===1?-.65:-.38)-.12*swing:(j===1?-.78:-.56)-.18*swing;}
  r.troopers[i].position.y=.035*Math.abs(Math.sin(ph))*r.motion;r.weapon[i].position.z=r.weaponZ[i]-kick(i);if(r.shots[i])r.arms[i*2+1].rotation.x-=r.shots[i].profile.pitch*kick(i)/Math.max(.001,r.shots[i].profile.kick);
 }}else{
  for(const t of r.tracks)t.position.z=((r.phase*.075)% .15)-.075;
  for(const [i,w] of r.weapon.entries())w.position.z=r.weaponZ[i]-kick(i);
  if(r.radar)r.radar.rotation.y+=dt*1.8;
 }
 if(!r.aimed&&moving>.03){for(const a of r.aim)a.rotation.y*=Math.exp(-8*dt);if(r.elev)r.elev.rotation.x=T.MathUtils.lerp(r.elev.rotation.x,r.kind==='artillery'?-.30:r.kind==='aa'?-.28:-.43,1-Math.exp(-8*dt));}
 r.aimed=false;
}
export function unitBarHeight(kind:UnitKind){return kind==='helicopter'?1.35:kind==='heavyTank'?2.67:kind==='rocket'?1.96:kind==='infantry'?1.92:kind==='artillery'?3.12:kind==='aa'?2.65:kind==='repair'?2.70:2.28;}
