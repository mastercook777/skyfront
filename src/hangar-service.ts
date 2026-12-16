import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {installProbe,structureMaterial} from './hangar-finish';
import {railX} from './hangar-cradle';
import {createLift,shaft} from './hangar-lift';

// All positions are metres in the same deck frame. The main gallery ends at
// z=-4.6, the flight lane runs through it, and x=0 is the centre of the cradle.
export const dryDock={
 pitch:23,
 lane:-6.92,
 towers:[-2.95,2.95],
 parking:[{x:-6.92,z:-.89,yaw:.41},{x:-6.92,z:-10.45,yaw:.27}],
 crew:[[-3.45,2.34,-3.45,-.22,.67,2,1.7],[3.2,.2,3.2,2.85,.51,2.2,2.1],[-2.95,-2.45,-2.95,-2.14,.18,5.1,2.5]],
 shuttle:[4.36,3.65,4.36,-2.55,.9,3.6,1.9]
} as const;

// Contact follows the tread until the feet fold into flight form.
function addContact(parent:T.Group,feet:readonly T.Object3D[]){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=192;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.setTransform(48,0,0,48,128,82);
 for(const foot of feet){
  const p=new T.Box3().setFromObject(foot).getCenter(new T.Vector3());
  ctx.save();ctx.translate(p.x,p.z);ctx.scale(.92,1.43);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'#050917');g.addColorStop(.45,'#0b101cb0');g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const contact=new T.Mesh(new T.PlaneGeometry(256/48,4),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 contact.name='contact';contact.position.set(0,.003,14/48);contact.rotation.x=-Math.PI/2;
 contact.renderOrder=1;parent.add(contact);
}
function floorTexture(escorts:readonly T.Object3D[]){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1920;
 const g=canvas.getContext('2d');if(!g)return;
 // Project the entire continuous flight deck, including the sunlit approach.
 g.setTransform(48,0,0,48,16*48,24*48);
 const rect=(x:number,z:number,w:number,d:number,color:string)=>{g.fillStyle=color;g.fillRect(x,z,w,d)};
 const glint=(x:number,z:number,w:number,d:number,color:string,angle=0)=>{
  g.save();g.translate(x,z);g.rotate(angle);g.scale(w,d);
  const grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
 };
 const paint='#dbaf64',dark='#202838',chalk='#c7c6b8';
 let seed=417;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=-8;i<8;i++)for(let j=-12;j<8;j++){
  const x=i*2,z=j*2;
  rect(x,z,2,2,['#515e72','#586579','#555f72','#576478'][Math.floor(random()*4)]);
  rect(x,z,2,.024,dark);rect(x,z,.024,2,dark);
  rect(x+.025,z+.025,1.95,.018,'#8995a4');rect(x+.025,z,.014,2,'#78849c');
  for(const a of [.11,1.89])for(const b of [.11,1.89])rect(x+a,z+b,.04,.04,'#364153');
  rect(x+.87,z-.08,.26,.16,'#414c5d');rect(x+.92,z-.043,.16,.086,'#222c38');
  rect(x+.95,z-.016,.1,.032,'#697685');
 }
 for(const x of [-9.48,-3.81,3.78,5.02]){
  rect(x,-24,.08,29,paint);
  for(let z=-23;z<5;z+=1.25)rect(x+.14,z,.042,.6,chalk);
 }
 // A taxi centreline and two transverse stop lines continue into the open door.
 // Wide forward hardstand beyond the crew routes.
 for(const side of [-1,1]){
  rect(5.94*side,4.7,.09,10,paint);
  for(const z of [5.2,12.6]){
   rect(5.94*side,z,-1.34*side,.09,chalk);
   for(let j=0;j<7;j++)rect((3.47+j*.14)*side,z,.086,.17,paint);
  }
  glint(side*4,9,1.7,4,'#171b3255');
 }
 glint(0,8.7,4.5,4.4,'#0d172aaa');
 const lane=dryDock.lane;
 rect(lane-.045,-24,.09,40,paint);
 for(const z of [-9,-2.6,4.4]){
  rect(lane-2.3,z,4.6,.075,chalk);
  for(let i=0;i<14;i++)rect(lane-2.2+i*.32,z-.28,.16,.19,paint);
 }
 for(const s of [-1,1]){
  // Twin tracks disappear below the rear service door and run out past the window.
  const x=s*railX;
  rect(x-.21,-4.6,.42,21,dark);rect(x-.15,-4.6,.3,21,'#738294');
  rect(x-.092,-4.6,.184,21,'#1b2434');rect(x-.05,-4.6,.1,21,'#424b5f');
  for(let i=-11;i<40;i++){
   rect(x-.08,i*.4,.16,.045,dark);rect(x-.16,i*.4,.32,.02,'#b8b8ac');
  }
  rect(s*2.63,-4.6,.064,21,'#dcad5a');
  for(let j=-8;j<32;j++){
   rect(s*2.41,j*.5,.08,.26,paint);
   rect(s*2.98,j*.5,.18,.032,'#384356');
  }
  for(const z of [-1.25,1.45]){
   rect(s*1.03-.38,z,.76,.09,chalk);rect(s*1.41,z,.09,z>0?-.32:.32,chalk);
  }
  glint(2.9*s,-1.84,1.55,3.25,'#0b0f1ce6');
  glint(2.9*s,-.65,.42,2.55,'#fd9c4355');
 }
 // Flush expansion joint and short safety stripes at the opening in the running deck.
 for(const side of [-1,1]){
  const edge=side*shaft.halfWidth;
  rect(edge-.028,shaft.back,.056,shaft.front-shaft.back,dark);
  rect(edge+side*.12,shaft.back,.033,shaft.front-shaft.back,paint);
 }
 for(const z of [shaft.back,shaft.front]){
  rect(-shaft.halfWidth,z-.026,2*shaft.halfWidth,.052,dark);
  for(const side of [-1,1]){
   g.save();g.translate(side*2.32,z===shaft.front?z+.08:z-.21);g.transform(1,0,-.48,1,0,0);
   rect(-.54,0,1.08,.14,dark);
   for(let j=0;j<5;j++)rect(-.54+j*.216,0,.11,.14,paint);
   g.restore();
  }
 }
 // Service trenches beside the lift, recessed drains along the hardstand.
 for(const side of [-1,1]){
  const x=side*3.64;
  rect(x-.08,-4.3,.16,8.86,'#1a2130');
  rect(x-.111,-4.3,.023,8.86,'#a2a7ab');
  for(let j=0;j<60;j++)rect(x-.068,-4.3+.148*j,.136,.056,'#566276');
  for(const z of [5.12,7.51,9.9,12.31]){
   const px=side*5.72;
   rect(px-.21,z-.61,.42,1.22,'#111d2d');
   rect(px-.179,z-.56,.358,1.12,'#8a9293');
   rect(px-.151,z-.53,.302,1.06,'#142132');
   for(const k of [-1,1]){
    rect(px+k*.28-.019,z-.45,.038,.9,paint);
    rect(px-.16,z+k*.699,.32,.06,chalk);
   }
  }
  for(const z of [-2,0,2,6,8,10,12]){
   const px=side*2.28;
   rect(px-.114,z-.14,.228,.28,dark);
   rect(px-.075,z-.07,.15,.14,'#969799');rect(px-.044,z-.055,.088,.11,dark);
  }
  // A pair of alignment chevrons running along each rail.
  for(const z of [3.12,3.58,5.31,11.94,12.36]){
   g.beginPath();g.moveTo(side*1.39,z);g.lineTo(side*1.08,z+.22);g.lineTo(side*.77,z);
   g.strokeStyle='#bfbdaf';g.lineWidth=.065;g.stroke();
  }
 }
 for(let i=0;i<6;i++)glint(6.8,7.8+i,.89,1.48,'#080e1de1');
 for(const z of [8.58,11.68])glint(-6.66,z,.94,1.55,'#060b15e3');
 for(const z of [9.2,12.37])glint(6.39,z,.81,1.5,'#f591497d');
 // Stencil follows the forward bay rather than the moving aircraft.
 g.save();g.translate(-4.75,7.66);g.rotate(-Math.PI/2);g.scale(1/48,1/48);
 g.font='900 41px Arial';g.fillStyle='#d1cbb785';g.fillText('F-01',0,0);
 g.fillRect(0,8,86,3);g.restore();
 // Break up the specular streaks and painted markings at grazing angles.
 for(let i=0;i<9200;i++){
  const x=random()*24-12,z=random()*30-14;
  rect(x,z,random()*.04,random()*.52,random()<.5?'#d6ebff13':'#0e1c2a1b');
 }
 glint(0,-4,8,4,'#121729ef');glint(0,.92,3.3,3.84,'#b2c3de52');
 glint(lane,-16,6,17,'#a7e6ffda');glint(-7,-13,2.15,16,'#e0f7ffae',-.15);
 for(const z of [-10,-5,0]){
  glint(-4.08,z,.86,1.12,'#101b32b5');
  glint(-4.14,z+.6,.87,.19,'#ffb77275');
 }
 glint(-3.1,.64,.47,2.78,'#ffb36b67');glint(3.15,.62,.36,2.91,'#f291426e');
 glint(6.4,0,2.1,8,'#101429f0');
 glint(6.25,-.96,1.23,2.5,'#090c15f5');
 glint(6.25,-.22,1.1,.74,'#030a12c4');
 for(const x of dryDock.towers){
  glint(x,-3.13,.94,1.3,'#060911');glint(x,-2.75,.58,1.62,'#ffb75680');
 }
 for(const z of [-4.1,.53,3.04])glint(6.92,z,1.68,.46,'#ffa45777');
 for(const plane of escorts){
  const {position:p,rotation:r}=plane.parent!;
  glint(p.x,p.z,2.33,3.4,'#081225dc',-r.y);
  for(const wheel of plane.parent!.children){
   if(wheel.name!=='parking-wheel')continue;
   const v=wheel.getWorldPosition(new T.Vector3());glint(v.x,v.z,.28,.38,'#11182b');
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

type XYZ=[number,number,number];
type Piece={matrix:T.Matrix4,color:number};

// Painted maintenance district number and inspection hatches on the starboard bulkhead.
function bulkhead(root:T.Group){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=768;
 const g=canvas.getContext('2d');if(!g)return;
 const fill=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const base=g.createLinearGradient(0,0,0,768);
 base.addColorStop(0,'#111824');base.addColorStop(.49,'#485466');base.addColorStop(.82,'#353d51');base.addColorStop(1,'#121829');
 g.fillStyle=base;g.fillRect(0,0,768,768);
 fill(0,292,768,178,'#813c2c');fill(0,474,768,9,'#d98e49');
 for(let i=0;i<768;i+=192){
  fill(i,0,4,768,'#202631');fill(i+4,0,2,768,'#9a938667');
  for(let j=12;j<768;j+=96)for(const dx of [12,181])fill(i+dx,j,4,5,'#1f2838');
  fill(i+17,558,162,124,'#202839');fill(i+22,562,153,114,'#465268');
  for(let j=0;j<7;j++)fill(i+48,578+j*11,100,7,'#192339');
 }
 g.fillStyle='#eee4cd';g.textAlign='center';g.font='900 190px Arial';g.fillText('01',238,451);
 g.font='bold 27px Arial';g.fillText('H A N G A R',238,274);
 for(let i=0;i<4;i++)fill(520+i*28,320,11,55,'#dfac65');
 const shadow=g.createLinearGradient(0,0,768,0);shadow.addColorStop(0,'#11162ae8');shadow.addColorStop(.4,'#110a1400');shadow.addColorStop(.93,'#151d2c99');
 g.fillStyle=shadow;g.fillRect(0,0,768,768);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const panel=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshBasicMaterial({map,toneMapped:false}));
 panel.position.set(7.83,4,-.46);panel.rotation.y=-Math.PI/2;root.add(panel);
}
function structures(root:T.Group){
 const steel=0x455268,light=0x78869a,black=0x111b2c,navy=0x273349,brass=0xd79038,ivory=0xe2ded0;
 const heat=0xffbc69,ice=0xb1e5ff;
 const solid:Piece[]=[],lit:Piece[]=[],dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,glow=false){
  dummy.position.set(x,y,z);dummy.quaternion.identity();dummy.scale.set(w,h,d);dummy.updateMatrix();
  (glow?lit:solid).push({matrix:dummy.matrix.clone(),color});
 }
 function bar(a:XYZ,b:XYZ,r:number,c:number){
  const v=new T.Vector3(...a),end=new T.Vector3(...b);
  dummy.position.lerpVectors(v,end,.5);dummy.scale.set(r,v.distanceTo(end),r);
  dummy.quaternion.setFromUnitVectors(up,end.sub(v).normalize());dummy.updateMatrix();
  solid.push({matrix:dummy.matrix.clone(),color:c});
 }
 function rail(x:number,y:number,z:number,dx:number,dz:number){
  const n=Math.ceil(Math.hypot(dx,dz)/.75);
  for(let i=0;i<=n;i++)box(x+dx*i/n,y+.34,z+dz*i/n,.04,.68,.04,brass);
  for(const h of [.33,.68])bar([x,y+h,z],[x+dx,y+h,z+dz],.042,brass);
  bar([x,y+.075,z],[x+dx,y+.075,z+dz],.12,navy);
 }
 function hazard(x:number,y:number,z:number,width:number){
  box(x,y,z,width,.34,.06,black);
  for(let t=-width/2+.1;t<width/2-.1;t+=.29)bar([x+t-.085,y-.128,z+.04],[x+t+.085,y+.128,z+.04],.109,brass);
 }
 function lamp(x:number,y:number,z:number,w:number,c=heat){
  box(x,y,z,w+.12,.21,.145,black);box(x,y,z+.084,w,.092,.035,c,true);
 }
 // Port side. A continuous, sunlit flight line runs through two ribbed bulkheads.
 box(-11,4,-8,1,8,25,navy);
 for(const z of [-15,-10,-5,0]){
  for(const x of [-10.4,-3.37]){
   if(x>-4&&z>-5)continue;
   box(x,3.6,z,.55,7.2,.88,navy);box(x,3.3,z+.47,.36,6.6,.08,steel);
   box(x,.62,z+.5,.66,1.24,.22,light);hazard(x,.37,z+.65,.68);
   lamp(x,1.02,z+.65,.37);
   const dx=x<-5?1:-1;
   bar([x,3.7,z],[x+dx*1.8,5.54,z],.46,steel);
  }
  if(z<0){
   box(-6.92,5.88,z,7.4,.72,.76,steel);
   box(-6.92,5.49,z,7.4,.1,.88,black);
   lamp(-6.92,5.5,z+.43,2.9,ice);
  }
 }
 for(let z=-19;z<6;z+=1.35){
  box(-10.39,1.37,z,.22,2.7,1.31,steel);
  box(-10.1,.6,z,.13,.08,.8,ice,true);
 }
 box(-6.95,4,-23,11,9,.3,0xcbefff,true);
 for(let i=0;i<8;i++)box(-6.8,.16+i*.16,-22.7,10,.16,.05,0x849fb6+i*0x060602,true);
 // Recessed lift door and jambs behind the frame. Both work decks tie into this wall.
 box(3.8,4,-5.25,14.25,8,.8,black);
 for(let i=0;i<14;i++)box(-2.47+i*.38,3.12,-4.78,.36,6.24,.11,0x29374f);
 for(const s of [-1,1]){
  box(s*2.62,3.5,-4.57,.32,7,.56,steel);
  box(s*2.31,3.5,-4.5,.048,7,.16,light);
  for(const y of [.42,1.94,3.46,4.98])box(s*2.62,y,-4.25,.055,.85,.12,ice,true);
  box(s*1.3,1.52,-4.64,2.5,.14,.18,black);
  box(s*1.3,4.15,-4.64,2.5,.14,.18,black);
 }
 box(0,3.1,-4.67,.105,6.2,.14,black);
 for(const side of [-1,1]){
  for(const y of [.68,2.92,5.54]){
   box(side*1.08,y,-4.59,1.78,.08,.11,navy);
   box(side*.25,y,-4.51,.32,.24,.1,steel);
   box(side*.26,y,-4.448,.18,.116,.035,black);
  }
  box(side*1.16,.19,-4.56,1.96,.33,.14,black);
  box(side*1.16,.35,-4.47,1.96,.036,.042,light);
 }
 const towerStart=solid.length,fixtureStart=lit.length;
 // Paired structural towers with guideways, cable runs and cantilever work platforms.
 for(const x of dryDock.towers){
  const s=Math.sign(x);
  box(x,3.65,-2.42,.78,7.3,1.06,navy);box(x,3.6,-1.84,.68,7.2,.17,steel);
  box(x,3.35,-1.72,.44,6.7,.08,black);
  for(const d of [-.22,.22])box(x+d,3.5,-1.66,.055,7,.1,light);
  for(let j=0;j<7;j++){
   box(x,1.05+.84*j,-1.675,.32,.77,.08,navy);
   box(x,1.05+.84*j,-1.62,.062,.48,.05,steel);
  }
  box(x,.5,-2.01,1.07,1,1.14,steel);
  box(x,.13,-2,1.24,.26,1.32,black);
  hazard(x,.42,-1.41,1.05);lamp(x,.84,-1.39,.57);
  for(const y of [2.08,4.86]){
   const front=y<3?-.58:-1.16;
   box(x,y,-2.72,1.3,.19,2*(2.72+front),steel);
   box(x,y-.1,front,1.35,.24,.14,navy);
   box(x,y+.045,front,1.36,.05,.16,light);
   bar([x, y-1.02,-1.91],[x,y-.15,front-.12],.19,navy);
   for(const side of [-1,1])rail(x+side*.63,y+.1,front,0,-3.88-front);
   rail(x-.63,y+.1,front,1.26,0);
   lamp(x,y-.09,front+.09,.72,y<3?heat:ice);
  }
  // External flexible cable bundle hangs under its own weight.
  for(let i=0;i<3;i++){
   const points=new T.CatmullRomCurve3([new T.Vector3(x+s*(.18+i*.06),4.7,-1.54),new T.Vector3(x+s*(.54+i*.1),3.2,-1.39),new T.Vector3(x+s*(.37+i*.1),2.42,-1.7)]);
   const pts=points.getPoints(9);
   for(let j=1;j<pts.length;j++)bar(pts[j-1].toArray(),pts[j].toArray(),.052,black);
  }
  box(x,5.87,-.74,1.1,.77,.46,brass);
  box(x,6.11,-.49,.87,.14,.05,navy);
  box(x,5.96,-.48,.28,.07,.07,ivory);
  for(const offset of [-.46,.46])box(x+offset,5.99,-.47,.075,.35,.07,steel);
  hazard(x,5.65,-.48,1.11);
 }
 // Both gantries sit behind the full lift envelope, including the upper hoist.
 const recess=(pieces:Piece[],from:number)=>{
  for(let i=from;i<pieces.length;i++)pieces[i].matrix.elements[14]-=1.28;
 };
 recess(solid,towerStart);recess(lit,fixtureStart);
 // Starboard machine shop. A raised passage connects the stair to the frame.
 box(8.35,3.6,-.45,1,7.2,10,navy);
 for(let i=0;i<5;i++){
  const x=3.9+i*.93;
  box(x,3.23,-4.56,.89,6.45,.43,i===2?navy:steel);
  box(x,3.47,-4.25,.82,1.19,.27,black);
  for(let j=0;j<8;j++)box(x,3.04+.125*j,-4.095,.74,.044,.12,navy);
  lamp(x,1.67,-4.21,.64);
 }
 box(5.65,2.08,-3.72,4.25,.2,1.48,steel);
 rail(3.56,2.18,-2.98,2.11,0);
 for(let i=0;i<13;i++){
  box(6.24,2.09-i*.162,-2.83+.245*i,1.1,.12,.25,light);
  box(6.24,2.15-i*.162,-2.72+.245*i,1.1,.026,.04,brass);
 }
 for(const x of [5.72,6.76]){
  bar([x,2,-2.98],[x,-.05,.07],.16,navy);
  bar([x,2.85,-2.98],[x,.76,.07],.055,brass);
  for(let i=0;i<=4;i++)box(x,2.43-.51*i,-2.97+.76*i,.047,.77,.047,brass);
 }

 // Wall ribs, distribution pipes and industrial footlights on the service side.
 for(const z of [-4.1,.53,3.04]){
  box(7.62,3.5,z,.43,7,.39,black);
  box(7.36,3.14,z,.19,6.28,.28,steel);
  box(7.28,.69,z,.55,1.38,.67,steel);
  box(6.96,.67,z,.11,.25,.46,black);
  box(6.89,.68,z,.042,.1,.33,heat,true);
  bar([7.2,1.24,z],[7.44,1.89,z],.25,light);
 }
 for(let y=1.64;y<2.2;y+=.17){
  box(7.62,y,-.24,.12,.11,7.56,y<1.8?brass:navy);
  for(const z of [-2.4,-.65,1.35,2.55])box(7.6,y,z,.19,.16,.092,steel);
 }
 box(7.59,5.42,-1.73,.31,.17,3.75,black);
 box(7.38,5.4,-1.73,.12,.087,2.5,heat,true);
 for(const x of [5.76,6.71]){
  box(x,.98,-2.94,.13,1.96,.14,black);
  bar([x,.15,-2.96],[x,1.34,-1.92],.11,navy);
 }
 // Lockers below the access platform and high-visibility stair nosings.
 for(const x of [3.95,4.67,5.39]){
  box(x,.58,-3.28,.69,1.16,.59,navy);
  box(x,.61,-2.96,.6,.98,.12,steel);
  box(x,.81,-2.88,.23,.09,.035,black);
  box(x,.3,-2.88,.35,.035,.05,brass);
 }
 for(let i=0;i<13;i++)box(6.24,2.01-i*.162,-2.72+.245*i,1.08,.09,.04,navy);
 // Panel seams in the rolling door and its outboard guide rails.
 for(const s of [-1,1]){
  for(let i=0;i<12;i++){
   box(s*1.24,.37+i*.465,-4.69,2.32,.027,.04,black);
   box(s*1.24,.396+i*.465,-4.685,2.32,.023,.033,steel);
  }
  for(const x of [1.93,2.12]){
   box(x*s,3.3,-4.54,.085,6.6,.18,navy);
   for(const y of [.8,2.38,4.95])box(x*s,y,-4.48,.116,.15,.12,light);
  }
  const x=s*2.95,trimStart=solid.length;
  // Cross members, latching plates, conduits and the upper hoist motor.
  box(x,6.48,-.87,.74,.37,.31,navy);
  for(let i=0;i<2;i++){
   const px=x+(i ? .38 : -.38);
   box(px,.77,-1.424,.11,.38,.05,navy);
   box(px,.8,-1.385,.058,.1,.05,light);
   box(px,4.13,-1.78,.12,1.12,.3,steel);
  }
  for(const y of [1.14,3.12,4.28]){
   box(x,y,-1.59,.6,.075,.1,steel);
   box(x,y+.054,-1.51,.39,.036,.085,brass);
  }
  recess(solid,trimStart);
 }
 // Low ducts and socket panels frame the approach to the forward hangar.
 for(const z of [-14,-9,-4]){
  for(const side of [-1,1]){
   const x=dryDock.lane+side*2.76;
   box(x,.024,z,.11,.048,4.2,steel);
   for(let j=-1;j<2;j++)box(x,.053,z+j*1.4,.078,.03,.52,ice,true);
  }
 }
 // Outer edge of the forward hardstand, visible as the carriage leaves the bay.
 for(let j=0;j<6;j++){
  const z=5.04+j*1.13;
  box(8.35,2.8,z,1,5.6,1.11,j%2?steel:navy);
  box(7.81,.6,z,.27,1.2,1.1,black);
  box(7.64,.72,z,.09,.09,.68,heat,true);
  box(7.72,1.3,z,.16,.08,1.12,brass);
  box(7.75,2.94,z,.21,3.15,.09,black);
 }
 for(const side of [-1,1]){
  for(const z of [5.1,7.5,9.9,12.3]){
   box(side*5.72,.013,z,.21,.052,.96,navy);
   box(side*5.72,.047,z,.11,.026,.71,ice,true);
  }
 }
 // Tower guide shoes, split crossheads, recessed status slots and conduit brackets.
 for(const x of dryDock.towers){
  const side=Math.sign(x);
  for(const dx of [-.31,.31]){
   box(x+dx,3.51,-2.956,.085,1.97,.15,light);
   box(x+dx,3.45,-2.858,.042,1.54,.067,navy);
   for(const y of [2.84,4.22])box(x+dx,y,-2.819,.117,.21,.116,steel);
  }
  box(x,3.63,-2.814,.35,.98,.12,navy);
  box(x,3.63,-2.74,.245,.82,.052,black);
  for(const h of [3.42,3.66,3.9])box(x,h,-2.70,.146,.034,.023,ice,true);
  for(const y of [2.08,4.86]){
   const z=y<3?-1.86:-2.44;
   for(const dx of [-.55,.55]){
    box(x+dx,y-.18,z+.078,.21,.33,.19,steel);
    box(x+dx,y-.18,z+.18,.138,.178,.022,black);
    box(x+dx,y-.15,z+.2,.075,.058,.021,light);
   }
   box(x,y-.31,z+.061,.91,.065,.19,black);
   box(x,y-.33,z+.163,.61,.026,.035,light);
  }
  box(x,5.82,-1.68,.69,.21,.058,navy);
  box(x,5.83,-1.637,.47,.039,.038,heat,true);
  bar([x+side*.6,1.2,-3.7],[x+side*.6,1.94,-2.12],.105,light);
  for(const y of [.16,1.02])box(x,y,-2.61,1.14,.09,.13,navy);
  // Reinforced rolling door perimeter and long recessed locking rails.
  box(x*.73,3.15,-4.38,.145,6.25,.18,light);
  for(const y of [.68,2.92,5.54]){
   box(x*.73,y,-4.23,.34,.57,.23,steel);
   box(x*.73,y,-4.1,.22,.27,.059,black);
   box(x*.73,y,-4.067,.14,.062,.02,heat,true);
  }
 }
 // Starboard access stair. Mount treads on box stringers with tread ends
 // capped below the handrail, and light only the landing and two nosings.
 for(const x of [5.68,6.80]){
  bar([x,2.08,-3.04],[x,.085,.24],.19,steel);
  bar([x,2.02,-2.98],[x,.055,.24],.074,light);
  box(x,.22,.13,.23,.44,.34,navy);
  box(x,.33,.314,.131,.096,.026,heat,true);
  for(let j=0;j<4;j++){
   box(x,2.14-j*.514,-2.98+j*.768,.132,.25,.18,navy);
   box(x,2.25-j*.514,-2.98+j*.768,.14,.047,.18,brass);
  }
 }
 for(let j=0;j<13;j++){
  box(6.24,2.155-j*.162,-2.836+j*.245,.85,.022,.1,steel);
  if(j===3||j===9)lamp(6.24,1.97-j*.162,-2.78+j*.245,.47);
 }
 box(4.65,1.94,-2.95,2.03,.19,.18,navy);
 lamp(4.59,1.88,-2.84,1.28);
 for(const x of [3.95,4.67,5.39]){
  box(x,1.22,-3.28,.68,.09,.69,black);
  box(x,.6,-2.892,.33,.18,.04,light);
  for(let j=0;j<3;j++)box(x,.55+j*.055,-2.86,.27,.023,.035,navy);
 }
 // The right wall continues past the canopy. A folded service boom sits
 // above the power lockers. Its elbow and hose stay outboard of the wing.
 for(let j=6;j<12;j++){
  const z=5.04+j*1.13;
  box(8.35,2.8,z,1,5.6,1.12,navy);
  box(7.81,.6,z,.27,1.2,1.1,black);
  box(7.72,1.3,z,.16,.08,1.12,brass);
 }
 for(const z of [5.85,9.21,12.58]){
  box(7.49,3.15,z,.63,6.3,.5,navy);
  box(7.16,3.25,z,.12,5.29,.28,steel);
  box(7.12,.71,z,.63,1.42,.82,steel);
  box(6.76,.7,z,.09,.76,.55,navy);
  box(6.70,.78,z,.06,.065,.42,heat,true);
  bar([6.93,1.1,z],[7.34,2.25,z],.27,steel);
 }
 for(const z of [7.86,8.70,10.12,10.99,11.86,12.73]){
  box(7.19,.73,z,.92,1.46,.814,steel);
  box(6.69,.76,z,.12,1.2,.687,navy);
  box(6.612,.91,z,.04,.74,.565,light);
  for(let i=0;i<5;i++)box(6.58,.69+i*.098,z,.03,.062,.431,black);
  box(6.59,.43,z,.047,.051,.33,heat,true);
  box(7.1,1.5,z,1.18,.123,.848,black);
 }
 for(let j=0;j<2;j++){
  const z=8.12+j*3.17;
  box(7.24,2.64,z,.78,.86,.98,navy);
  box(6.84,2.6,z,.19,.65,.65,light);
  box(6.55,2.46,z+1.06,.48,.41,2.63,brass);
  box(6.29,2.46,z+1.08,.06,.215,2.19,steel);
  box(6.2,2.46,z+2.36,.46,.55,.54,navy);
  box(5.96,2.46,z+2.36,.07,.31,.31,brass);
  box(6.5,2.16,z+1.1,.24,.057,1.52,heat,true);
  box(6.54,2.68,z+.98,.24,.064,1.82,navy);
  box(6.195,2.48,z+2.64,.32,.31,.045,steel);
  box(6.225,2.52,z+2.678,.19,.057,.026,heat,true);
  for(const offset of [.07,.33,1.9]){
   box(6.53,2.47,z+offset,.565,.47,.082,navy);
   box(6.23,2.49,z+offset,.04,.18,.041,ivory);
  }
  box(6.095,2.12,z+2.38,.22,.17,.22,steel);
  bar([6.08,2.11,z+2.38],[6.08,1.71,z+2.38],.044,black);
  box(6.08,1.68,z+2.38,.14,.17,.17,brass);
  for(let i=0;i<2;i++){
   const x=6.44+i*.09;
   const cable=new T.CatmullRomCurve3([new T.Vector3(x,2.42,z+.11),new T.Vector3(x,1.58+i*.09,z+1.24),new T.Vector3(x,2.4,z+2.29)]);
   const pts=cable.getPoints(11);
   for(let k=1;k<pts.length;k++)bar(pts[k-1].toArray(),pts[k].toArray(),.049,black);
  }
 }
 // Port-side rolling access steps, parked outside the clearance line.
 {
  const z=8.58;
  box(-6.66,.17,z,.97,.23,1.88,navy);
  for(let j=0;j<5;j++){
   box(-6.66,.31+j*.157,z+.66-j*.29,.93,.097,.286,steel);
   box(-6.66,.368+j*.157,z+.78-j*.29,.94,.03,.064,brass);
  }
  for(const x of [-7.08,-6.24]){
   for(const end of [-.68,.68]){
    box(x,.117,z+end,.17,.234,.254,black);
    box(x,1-end*.53,z+end,.04,.81,.04,brass);
   }
   bar([x,1.79,z-.68],[x,1.045,z+.68],.051,brass);
   bar([x,.992,z-.68],[x,.246,z+.68],.088,navy);
  }
  box(-6.66,.94,z-.708,.95,.097,.55,light);
  rail(-7.09,.99,z-.848,.86,0);
 }
 // Wheeled ground-power pack on the port service line.
 box(-6.88,.15,11.68,1.14,.22,1.88,black);
 box(-6.88,.56,11.68,1.04,.68,1.72,steel);
 box(-6.88,.924,11.68,1.12,.124,1.84,0xc8cbcb);
 for(const side of [-1,1]){
  for(const end of [-1,1])box(-6.88+side*.53,.21,11.68+end*.66,.18,.42,.38,navy);
  box(-6.88+side*.37,1.02,11.68,.093,.054,1.44,brass);
 }
 for(let j=0;j<9;j++)box(-6.88,.38+j*.055,12.56,.71,.02,.045,black);
 // Chamfer cast housings and structural sections. Leave guardrails, grilles
 // and the small fixtures straight, with no extra triangles on those pieces.
 const plates:Piece[]=[],sections:Piece[]=[];
 const size=new T.Vector3();
 for(const p of solid){
  size.setFromMatrixScale(p.matrix);
  (Math.min(size.x,size.y,size.z)>.115?sections:plates).push(p);
 }
 const material=structureMaterial();
 for(const pieces of [plates,sections,lit]){
  const geo=pieces===sections?new RoundedBoxGeometry(1,1,1,1,.075):new T.BoxGeometry();
  const mesh=new T.InstancedMesh(geo,pieces===lit?new T.MeshBasicMaterial({toneMapped:false}):material,pieces.length);
  pieces.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color));});
  mesh.receiveShadow=pieces!==lit;
  mesh.name=pieces===lit?'bay-fixtures':pieces===plates?'bay-trim':'bay-structure';root.add(mesh);
 }
}
export function installServiceDeck(scene:T.Scene,vanguard:T.Group,feet:readonly T.Object3D[],escorts:readonly T.Object3D[]){
 const map=floorTexture(escorts);if(!map)return;
 const disposeProbe=installProbe(scene);
 const root=new T.Group();root.name='carrier-maintenance';scene.add(root);
 const lift=createLift(scene,root,map,vanguard);
 addContact(lift.sled,feet);
 scene.background=new T.Color(0x95c5df);scene.fog=new T.Fog(0x6385ad,30.4,61);
 structures(root);bulkhead(root);
 return {lift,dispose(){
  lift.dispose();disposeProbe();root.removeFromParent();scene.fog=null;scene.background=null;
  root.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose();}});
 }};
}
