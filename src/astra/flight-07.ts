import * as T from 'three'
import {createAircraft,type FlightRig} from '../vehicle'
import {mainWingSections,aceWingMarkings,wingUV,aceEdgeFlow,wingDepthAt,type AceStripeLayout} from '../wing-markings'
import {Skin,type Point,white,pearl,ink,navy,blue,red,gold,gunmetal,steel,ice} from './skin'
import {applyFlightPanels,applyMinimalFlightPanels,minimalRadomeJoint,minimalFoilJoint,applyKeyFlightPanels,keyFoilJoints} from './flight-panels'
import type {TransformationRig} from '../transformation'
import {strip,type Rig} from './armor'

// +Z is forward. The mid-height crease separates the upper shell from the belly.
// Each station sets z, half width, keel, crown, lateral drift and crown width.
type Station=[number,number,number,number,number?,number?]
type Paint=number|((band:number,face:number)=>number)
function section([z,w,b,t,x=0,r=.54]:Station):Point[]{
 const h=t-b
 return [[-.59,0],[.59,0],[.89,.17],[1,.44],[.96,.62],[.77,.83],[r,.976],[0,1],
  [-r,.976],[-.77,.83],[-.96,.62],[-1,.44],[-.89,.17]].map(([u,v])=>[x+w*u,b+h*v,z])
}
function shell(g:Skin,rows:Station[],paint:Paint,front=pearl,rear=gunmetal){
 g.join(rows.map(section),paint,front,rear)
}

const glass=new T.MeshPhysicalMaterial({color:0x0b2544,roughness:.15,metalness:.16,clearcoat:.79,
 clearcoatRoughness:.12,transparent:true,opacity:.79,depthWrite:false})

function cockpit(r:FlightRig,near:boolean,stripes:AceStripeLayout,minimal=false,key=false){
 const {nose,canopy}=r
 strip(nose)
 const interior=canopy.getObjectByName('cockpit-interior') as T.Group
 strip(canopy);strip(interior)
 const g=new Skin(nose)
 const noseRows:Station[]=[[-.54,.493,-.213,.39],[-.27,.538,-.235,.429],[.21,.516,-.249,.405],[.87,.426,-.207,.342],
  [1.37,.351,-.173,.254],[1.646,.313,-.161,.199],[2.14,.257,-.13,.115],[2.72,.152,-.093,.046],[3.04,.041,-.078,-.008]]
 shell(g,noseRows,
  (i,j)=>stripes==='nose'&&(i===5||i===6)&&(j===5||j===8)?0xc9323d:i===7?pearl:j===0?pearl:i<5&&(j===3||j===9)?blue:i<4&&(j===4||j===8)?navy:white)
 // A flush service cap and the same gold datum as the head crest.
 shell(g,[[1.773,.119,.13,.188],[1.862,.162,.105,.171],[2.08,.103,.08,.131]],(i,j)=>j===5||j===8?steel:white,pearl)
 shell(g,[[1.824,.039,.166,.185],[1.93,.029,.138,.167]],gold,gold)
 g.bake()
 if(minimal||key)minimalRadomeJoint(nose,noseRows.map(section),6,key)
 const well=new Skin(interior)
 shell(well,[[-.458,.215,.335,.534],[-.11,.32,.32,.497],[.51,.309,.306,.456],[1.088,.227,.268,.358],[1.56,.107,.218,.27]],ink,ink)
 if(near){
  shell(well,[[-.135,.212,.41,.556],[-.052,.204,.408,.58],[.152,.191,.395,.487],[.41,.142,.38,.477]],navy,ink)
  shell(well,[[.117,.103,.485,.576],[.159,.097,.489,.576]],steel,gunmetal)
  for(const s of [-1,1])shell(well,[[.17,.035,.396,.505,.173*s],[.45,.041,.365,.464,.163*s],[.85,.027,.353,.418,.139*s]],gunmetal)
  shell(well,[[-.062,.126,.437,.64],[.044,.145,.432,.603],[.153,.105,.417,.514]],gunmetal,ink)
  shell(well,[[.837,.16,.32,.414],[.979,.185,.29,.485],[1.24,.122,.27,.346]],ink,gunmetal)
 }
 well.bake()
 const rows:Station[]=[[-.508,.212,.385,.501],[-.255,.314,.381,.637],[.009,.357,.37,.686],
  [.384,.359,.348,.721],[.758,.328,.309,.681],[1.093,.275,.257,.566],[1.475,.18,.221,.378],[1.708,.095,.172,.237]]
 const n=near?20:10
 function arc([z,w,b,t]:Station,pad=0):Point[]{
  return Array.from({length:n+1},(_,i)=>{
   const a=i*Math.PI/n
   return [(w+pad)*Math.cos(a),b+(t+pad-b)*Math.sin(a),z]
  })
 }
 const window=new T.BufferGeometry(),idx:number[]=[]
 window.setAttribute('position',new T.Float32BufferAttribute(rows.flatMap(row=>arc(row).flat()),3))
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
  const a=i*(n+1)+j,b=a+n+1
  idx.push(a,a+1,b+1,a,b+1,b)
 }
 window.setIndex(idx);window.computeVertexNormals()
 const glazing=new T.Mesh(window,glass)
 glazing.name='smoked-canopy-glass'
 canopy.add(glazing)
 const frame=new Skin(canopy)
 for(const i of [0,2,5,7]){
  const ring=arc(rows[i],.009)
  const d=i===0||i===7?.037:.024
  for(let j=0;j<n;j++){
   const a=ring[j],b=ring[j+1],c:Point=[b[0],b[1],b[2]+d],e:Point=[a[0],a[1],a[2]+d]
   frame.tri(a,b,c,gunmetal);frame.tri(a,c,e,gunmetal)
  }
 }
 for(const s of [-1,1])shell(frame,rows.map(([z,w,b])=>[z,.027,b-.035,b+.025,s*w]),navy)
 shell(frame,[[-.51,.221,.34,.486],[-.24,.281,.376,.61],[-.195,.254,.354,.585]],navy,ink)
 shell(frame,[[1.568,.16,.183,.317],[1.711,.114,.162,.254],[1.792,.052,.147,.194]],ink,navy)
 frame.bake()
}

function spine(r:FlightRig,near:boolean,stripes:AceStripeLayout){
 const body=r.fuselage
 strip(body)
 const g=new Skin(body)
 shell(g,[[-2.878,.211,-.108,.092],[-2.551,.435,-.225,.203],[-2.039,.633,-.31,.34],[-1.271,.811,-.349,.464],
  [-.34,.878,-.362,.538],[.339,.727,-.314,.525],[.96,.52,-.265,.427],[1.401,.422,-.196,.313]],
  (i,j)=>j===0?gunmetal:i<2&&j>=5&&j<=8?navy:j===6||j===7?blue:white)
 shell(g,[[-2.616,.111,.153,.241],[-1.99,.342,.229,.406],[-1.385,.47,.32,.526],[-.457,.402,.388,.59],
  [.175,.238,.422,.613],[.72,.196,.393,.534]],(i,j)=>j===4||j===9?navy:i===0?navy:blue,navy)
 // Curved spine with twin squadron bars centered on the two sloping facets.
 for(const s of [-1,1]){
  const line=(x:number,z:number):Point=>[s*x,.535+.069*(z+1.385)-.019*x,z]
  const a=line(.032,-1.055),b=line(.124,-1.055),c=line(.105,-.72),d=line(.013,-.72)
  if(s<0){g.tri(a,b,c,white);g.tri(a,c,d,white)}
  else {g.tri(a,c,b,white);g.tri(a,d,c,white)}
 }
 shell(g,[[-2.61,.098,.149,.245],[-2.526,.137,.166,.267]],red,navy)
 if(near){
  for(const s of [-1,1]){
   shell(g,[[-2.386,.058,.222,.289,.295*s],[-2.186,.098,.23,.361,.368*s],[-1.734,.107,.259,.427,.456*s],[-1.518,.079,.281,.462,.501*s]],(b,j)=>j===6||j===7?gunmetal:navy,ink)
  }
 }
 g.bake()
 for(const s of [-1,1]){
  const p=body.getObjectByName(s<0?'port-shoulder':'starboard-shoulder') as T.Group
  strip(p)
  const root=new Skin(p,s,near)
  shell(root,[[-1.98,.316,-.095,.15,.248],[-1.35,.746,-.161,.26,.547],[-.658,.878,-.168,.31,.696],
   [.325,.592,-.16,.364,.446],[.851,.407,-.097,.336,.228],[1.432,.223,-.045,.187,.051],[1.967,.04,.029,.069,-.071]],
   (i,j)=>j===3||j===4?blue:j===2||j===10?navy:white)
  // The strake descends into the shoulder saddle at its broadest section.
  shell(root,[[-1.702,.244,.089,.336,.59],[-1.145,.521,.16,.492,.626],[-.502,.577,.031,.532,.66],
   [.194,.541,.122,.503,.653],[.624,.433,.107,.291,.623],[1.047,.164,.056,.168,.515]],
   (i,j)=>stripes==='edge-flow'&&i>=1&&i<=4&&j===5?0xc9323d:j===4||j===8?pearl:j>=5&&j<=7?navy:white)
  // Unequal chines wrap the stock shoulder assembly, leaving the hatch exposed.
  shell(root,[[-1.48,.062,.186,.362,.414],[-.96,.091,.19,.464,.299],[-.472,.105,.28,.556,.249],
    [.25,.105,.246,.563,.268],[.754,.081,.19,.389,.312],[1.184,.038,.145,.199,.281]],
    (b,j)=>j===2||j===3?navy:j===9||j===10?blue:white)
  root.bake()
 }
}

function nacelle(r:FlightRig,i:number,s:number,near:boolean){
 const pod=r.pods[i]
 strip(pod,o=>o===r.plumes[i])
 const g=new Skin(pod,s,near)
 // Echo the flared calf and its blue flanks, with the original shared nozzle.
 shell(g,[[-1.82,.389,-.357,.358],[-1.656,.472,-.426,.443],[-1.331,.552,-.467,.497],
  [-.81,.589,-.487,.489],[-.278,.561,-.447,.44],[.31,.529,-.437,.401],[.98,.48,-.372,.342],[1.081,.398,-.275,.245,-.046]],
  (b,j)=>b===0?gunmetal:j===3||j===4||j===9||j===10||b<3&&(j===5||j===8)?blue:j===0?navy:j===2||j===11?pearl:white)
 shell(g,[[-1.676,.084,-.195,.153,.421],[-1.385,.121,-.221,.279,.497],[-1.29,.128,-.241,.307,.502],
  [-.843,.141,-.223,.296,.514],[-.056,.102,-.178,.24,.484],[.476,.044,-.102,.167,.464]],
  (b,j)=>b===1?red:b===0||j>=6?white:blue)
 const lip=(z:number,w:number,h:number,y:number,x:number):Point[]=>[
  [x-w*.88,y-h,z],[x+w*.617,y-h,z],[x+w,y-h*.575,z+.039],[x+w,y+h*.727,z+.14],
  [x+w*.76,y+h,z+.156],[x-w*.78,y+h,z+.156],[x-w,y+h*.643,z+.14],[x-w,y-h*.553,z+.03]]
 g.join([lip(.793,.462,.378,-.069,0),lip(1.476,.418,.361,-.102,-.038),lip(1.543,.344,.275,-.114,-.044),
  lip(1.269,.301,.237,-.117,-.042)],(b,j)=>b===2?gunmetal:b===1?pearl:j===2?blue:white,ink)
 // Dorsal engine shroud flows into the calf stripe with the same interrupted band.
 shell(g,[[-1.789,.252,.202,.351],[-1.576,.358,.298,.499],[-1.463,.387,.287,.53],
  [-1.005,.401,.343,.571],[-.639,.349,.286,.554],[-.441,.223,.281,.505]],
  (b,j)=>b===1&&j>=4&&j<=9?red:b===0?navy:j===4||j===5||j===8||j===9?blue:white,pearl)
 if(near){
  shell(g,[[-1.4,.153,.437,.543],[-1.214,.193,.45,.561],[-.797,.159,.454,.568]],navy,ink)
  for(let j=0;j<4;j++){
   const z=-1.34+j*.134,h=.553+j*.007
   shell(g,[[z,.132,h-.02,h],[z+.065,.14,h-.011,h+.014]],(b,k)=>k===6||k===7?steel:gunmetal,ink)
  }
 }
 // Segmented outer fairing. Keep the nozzle itself on the shared engine joint.
 const n=near?24:16
 const collar=(z:number,r:number,cut=0)=>Array.from({length:n},(_,k):Point=>{
  const a=-2*Math.PI*k/n,c=r-(k%2)*cut
  return [c*Math.cos(a),c*Math.sin(a),z+(k%2)*cut*.57]
 })
 const bands=[collar(-1.673,.448),collar(-1.813,.486),collar(-1.864,.491),collar(-1.976,.471,.017),
  collar(-2.153,.454,.022),collar(-2.168,.424)]
 for(let i=1;i<bands.length;i++)for(let j=0;j<n;j++){
  const a=bands[i-1],b=bands[i],k=(j+1)%n
  const paint=i===1?blue:i===2?navy:i===5?steel:j%2?gunmetal:ink
  g.tri(a[j],a[k],b[k],paint);g.tri(a[j],b[k],b[j],paint)
 }
 g.bake()
}

// Span, front, rear, height and thickness in the folding pivot's frame.
type Span=readonly [number,number,number,number,number]
const foil=[[0,0],[.095,-.68],[.345,-.92],[.782,-.49],[.954,-.22],[1,0],[.952,.22],[.795,.5],[.352,1],[.114,.81]]
function airfoil(g:Skin,rows:Span[],paint:Paint,tip:number){
 const rings=rows.map(([x,f,r,y,h])=>foil.map(([t,k]):Point=>[x,y+k*h,T.MathUtils.lerp(f,r,t)]))
 g.join(rings,paint,tip,pearl)
 return rings
}
function surfaces(r:FlightRig,i:number,s:number,near:boolean,stripes:AceStripeLayout,panels:boolean|'minimal'|'key'){
 const wing=r.wings[i],tail=r.tailplanes[i],fin=r.fins[i].getObjectByName('vertical-stabilizer') as T.Group
 strip(wing);strip(tail);strip(fin)
 const g=new Skin(wing,s,near)
 // Keep the 06.1 wing's span stations. Sweep the outboard wing back and
 // compress its chord progressively beyond the shoulder fairing.
 const rows:Span[]=mainWingSections.map(([x,f,r,y,h])=>{
  const u=x/2.22
  return [x*1.11,f+.345-.454*u*u,r-.261*u,y+.089-.067*u,h*.91]
 })
 rows.push([2.724,-1.254,-2.092,-.023,.028])
 const rings=airfoil(g,rows,(b,j)=>b===3?red:j===4||j===5?navy:j===6||j===3?blue:j===0?pearl:white,red)
 // Interpolate the exact split triangles under the shared dorsal paint.
 const point=(span:number,z:number):Point=>{
  const [u,v]=wingUV(span,z)
  let i=0,j=5
  while(i<2&&u>mainWingSections[i+1][0]/2.22)i++
  while(j<9&&v<foil[j+1][0])j++
  const k=(j+1)%10
  const a=(u*2.22-mainWingSections[i][0])/(mainWingSections[i+1][0]-mainWingSections[i][0])
  const b=(v-foil[j][0])/(foil[k][0]-foil[j][0])
  return [0,1,2].map(d=>rings[i][j][d]*(1-Math.max(a,b))+rings[i+1][k][d]*Math.min(a,b)+
   (a>b?rings[i+1][j][d]:rings[i][k][d])*Math.abs(a-b)+(d===1?.006:0)) as Point
 }
 for(const mark of aceWingMarkings(stripes)){
  if(panels&&mark.color===0x8c9aa4)continue;
  if(mark.width<.04&&!near)continue
  for(let seg=1;seg<mark.points.length;seg++){
   const [x,y]=mark.points[seg-1],[u,v]=mark.points[seg]
   const scale=mark.width*.56/Math.hypot(u-x,v-y),dx=(y-v)*scale,dy=(u-x)*scale
   const steps=near?mark.width>.04?8:3:3
   const p=(i:number,t:number)=>point(x+(u-x)*i/steps+dx*t,y+(v-y)*i/steps+dy*t)
   for(let k=0;k<steps;k++){
    const a=p(k,1),b=p(k,-1),c=p(k+1,-1),d=p(k+1,1)
    g.tri(a,c,b,mark.color);g.tri(a,d,c,mark.color)
   }
  }
 }
 // A2 uses adjacent surface-conforming paint bands, not two floating bars.
 // Sample both sides along the existing wing triangles; the taper terminates
 // before the tip and the original wingtip/navigation light remain unchanged.
 if(stripes==='edge-flow'){
  for(let i=1;i<aceEdgeFlow.length;i++){
   const a=aceEdgeFlow[i-1],b=aceEdgeFlow[i],steps=near?12:6;
   const p=(t:number,edge:'outer'|'split'|'inner')=>{
    const x=T.MathUtils.lerp(a.span,b.span,t),v=T.MathUtils.lerp(a[edge],b[edge],t);
    return point(x,wingDepthAt(x,v));
   };
   for(let j=0;j<steps;j++){
    const t=j/steps,u=(j+1)/steps;
    const paint=(outer:'outer'|'split',inner:'split'|'inner',color:number)=>{
     if(a[outer]===a[inner]&&b[outer]===b[inner])return;
     const l=p(t,outer),r=p(t,inner),m=p(u,outer),n=p(u,inner);
     g.tri(l,m,r,color);g.tri(r,m,n,color);
    };
    paint('outer','split',navy);paint('split','inner',0xc9323d);
   }
  }
 }
 // Navigation light on the red tip.
 const nav=(x:number,z:number):Point=>[x,.024-(x-2.526)*.1,z]
 const a=nav(2.526,-1.628),b=nav(2.68,-1.681),c=nav(2.68,-1.764),d=nav(2.526,-1.731)
 g.tri(a,b,c,ice);g.tri(a,c,d,ice)
 g.bake()
 if(panels==='minimal')minimalFoilJoint(wing,rows,s,'wing')
 if(panels==='key')keyFoilJoints(wing,rows,s,'wing')
 const stabilizer=new Skin(tail,s,near)
 const tailRows:Span[]=[[.042,.628,-.626,-.036,.123],[.518,.28,-.802,-.023,.082],[1.328,-.479,-1.081,.088,.028]]
 airfoil(stabilizer,tailRows,
  (b,j)=>j===5||j===6?blue:j===9?pearl:white,blue)
 stabilizer.bake()
 if(panels==='minimal')minimalFoilJoint(tail,tailRows,s,'tailplane')
 if(panels==='key')keyFoilJoints(tail,tailRows,s,'tailplane')
 const rudder=new Skin(fin)
 const finRows:Span[]=[[-.083,.725,-.663,0,.114],[.342,.419,-.772,.022,.082],[.86,-.116,-.874,.064,.054],
  [1.164,-.433,-.912,.106,.038],[1.256,-.553,-.921,.125,.027]]
 airfoil(rudder,finRows,
  (b,j)=>b===3?red:b===2?blue:j>=4&&j<=6?navy:white,red)
 // Dual bars on both sides of both fins.
 for(const face of [-1,1]){
  for(const z of [-.622,-.763]){
   const pt=(a:number,b:number):Point=>[a,.064+(a-.86)*.138+face*.055,b]
   const a=pt(.937,z),b=pt(1.096,z+.095),c=pt(1.096,z+.16),d=pt(.937,z+.065)
   if(face===1){rudder.tri(a,c,b,white);rudder.tri(a,d,c,white)}
   else {rudder.tri(a,b,c,white);rudder.tri(a,c,d,white)}
  }
 }
 rudder.bake()
 if(panels==='minimal')minimalFoilJoint(fin,finRows,1,'rudder')
 if(panels==='key')keyFoilJoints(fin,finRows,1,'rudder')
}

// Only replace skins on an unshared, newly-created player rig. Keep all moving
// assemblies, cargo space, named pivots and the common tail nozzles intact.
export function flightStudy(near=true,stripes:AceStripeLayout='original',panels:boolean|'minimal'|'key'=false){
 const plane=createAircraft(),r=plane.userData.flightRig as FlightRig
 plane.userData.airframeStyle='astra-07'
 cockpit(r,near,stripes,panels==='minimal',panels==='key');spine(r,near,stripes)
 for(const i of [0,1]){
  const s=i?1:-1
  r.missileRacks[i].add(grille())
  glowTrail(r.plumes[i],near)
  nacelle(r,i,s,near)
  surfaces(r,i,s,near,stripes,panels)
  const arm=r.foldedArms[i]
  strip(arm,o=>o.geometry.type==='CylinderGeometry')
  const folded=new Skin(arm,s,near)
  shell(folded,[[-1.386,.128,-.164,.16],[-1.139,.225,-.258,.112],[-.922,.237,-.27,.106],[-.339,.238,-.259,.105],[.078,.179,-.177,.111]],(b,j)=>b===0?gunmetal:j===0||j===1?blue:white)
  shell(folded,[[-1.141,.103,-.248,-.138],[-.967,.159,-.29,-.154],[-.488,.147,-.315,-.155],[-.294,.129,-.264,-.128]],(b,j)=>b===0?red:j===2||j===10?navy:white)
  folded.bake()
 }
 if(panels==='minimal')applyMinimalFlightPanels(r)
 else if(panels==='key')applyKeyFlightPanels(r)
 else if(panels)applyFlightPanels(r)
 const bounds=new T.Box3()
 plane.updateMatrixWorld(true)
 plane.traverse(o=>{
  if(o instanceof T.Mesh&&!r.plumes.includes(o))bounds.expandByObject(o,true)
 })
 r.inspectionRadius=Math.max(bounds.min.length(),bounds.max.length())
 return plane
}
// Temporary flight-only surfaces share the stock plume's pose and visibility.
// Several fading lobes follow one indexed profile rather than overlapping cones.
const exhaust=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
 side:T.DoubleSide,forceSinglePass:true,toneMapped:false})
export function glowTrail(flame:T.Mesh,near:boolean){
 const count=near?24:12
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
 const profiles=[
  [[0,.319,0xff9539],[.029,.32,0xffb064],[.091,.278,0xed6927],[.18,.223,0xb4422d],[.36,.202,0x996bee],[.66,.131,0x7d65ef],[1.13,.048,0x8573ee]],
  [[0,.217,0xffc88a],[.062,.202,0xffddb2],[.19,.142,0xffb75e],[.28,.107,0xe77346],[.52,.062,0x865699],[.81,.019,0x8573ee]],
  [[.012,0,0xfff2a7],[.012,.189,0xffc472],[.012,.287,0xff9d43],[.012,.37,0x280713]]
 ]
 for(const profile of profiles){
  const first=vertices.length/3
  profile.forEach(([length,radius,tint],k)=>{
   const rgb=new T.Color(tint)
   for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count
    vertices.push(Math.cos(angle)*radius,length-.725,Math.sin(angle)*radius)
    colors.push(rgb.r,rgb.g,rgb.b,profile.length===4?[1,.96,.84,0][k]:.4*(1-length/1.13)**1.4)
    const a=first+k*count+i,b=first+k*count+(i+1)%count
    if(k)indices.push(a-count,b-count,b,a-count,b,a)
   }
  })
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geometry.setIndex(indices)
 flame.geometry=geometry;flame.material=exhaust
 flame.name='astra-afterglow'
}

const amber=new T.MeshStandardMaterial({color:0xe59750,emissive:0xff6917,emissiveIntensity:.58,roughness:.39})
// One removable fairing shared by the two forms. The stock shoulder and
// equipment transforms remain unchanged. Only its front silhouette changes.
function grille(){
 const cover=new T.Group()
 cover.name='astra-shoulder-grille'
 const skin=new Skin(cover)
 const mouth=(z:number,w:number,h:number,y:number,rake:number):Point[]=>[
  [-w*.76,y-h,z],[w*.76,y-h,z],[w,y-h*.6,z],[w*.93,y+h*.59,z-rake*.78],
  [w*.68,y+h,z-rake],[-w*.68,y+h,z-rake],[-w*.93,y+h*.59,z-rake*.78],[-w,y-h*.6,z]]
 skin.join([mouth(.306,.385,.213,.145,.048),mouth(.77,.331,.192,.111,.11),
  mouth(1.29,.285,.174,.09,.122),mouth(1.33,.263,.158,.09,.122),
  mouth(1.333,.211,.125,.091,.122),mouth(1.19,.192,.115,.092,.045)],
  (b,j)=>b===4?ink:b===3?gunmetal:b===2?steel:j===0?navy:j===4?0x395b87:0x1b3454,ink)
 skin.bake()
 const vanes=new T.Group(),slats=new Skin(vanes)
 cover.add(vanes)
 for(const y of [.013,.09,.167]){
  const z=1.27-(y-.013)*.47
  const w=.163-y*.08
  const ring=(d:number,h:number):Point[]=>[[-w,y-h,z+d],[w,y-h,z+d],[w,y+h,z+d-.012],[-w,y+h,z+d-.012]]
  slats.join([ring(-.047,.023),ring(-.01,.022),ring(0,.011)],(b,j)=>b===0||j!==2?gunmetal:gold,white)
 }
 slats.bake()
 for(const node of vanes.children)if(node instanceof T.Mesh&&node.name==='astra-ceramic'){
  node.material=amber;node.castShadow=false
  node.name='astra-amber-vanes'
  break
 }
 return cover
}

export function matchShoulders(plane:T.Group,mech:Rig){
 const r=plane.userData.flightRig as FlightRig
 for(let i=0;i<2;i++){
  const panel=r.missileRacks[i].getObjectByName('astra-shoulder-grille')!
  mech.missileRacks[i].add(panel.clone())
 }
}

export function packNose(bridge:TransformationRig){
 // Match the original packed length in the accepted 06.1 backpack.
 bridge.stowedNose.scale.z=.46*2.46/3.04
}
