import * as T from 'three'
import {type Rig,strip,trunk,arm} from './armor'
import {Skin,type Point,ink,gunmetal,steel,white,pearl,blue,navy,azure,gold,red,ice} from './skin'
import {mainWingSections,wingUV,wingMarkings,aceEdgeFlow,wingDepthAt} from '../wing-markings'
import {thigh,shin} from './balance'
import {fitHands,fitPod} from './hands'

// Sections normal to the local Z axis, from heel to toe.
function tread(g:Skin,rows:number[][],top:number,side:number,sole:number){
 const loops=rows.map(([z,w,y,h])=>[
  [-.84*w,y,z],[.84*w,y,z],[w,y+h*.22,z],[w,y+h*.69,z],
  [.72*w,y+h,z],[-.72*w,y+h,z],[-w,y+h*.69,z],[-w,y+h*.22,z]
 ] as Point[])
 g.join(loops,(_,j)=>j===0||j===1||j===7?sole:j>=3&&j<=5?top:side,side,side)
}
function landingFoot(f:T.Group,s:number,near:boolean){
 strip(f)
 const g=new Skin(f,s,near)
 // Two independent ground contacts share a raised arch and a captive ankle bearing.
 tread(g,[[-.332,.155,-.188,.186],[-.279,.219,-.22,.229],[-.079,.224,-.22,.223],[.024,.165,-.148,.161]],navy,navy,ink)
 tread(g,[[-.192,.176,-.108,.197],[.053,.198,-.132,.275],[.395,.194,-.162,.159]],gunmetal,steel,ink)
 tread(g,[[.111,.153,-.155,.077],[.25,.231,-.22,.105],[.613,.233,-.22,.093],[.777,.174,-.177,.069]],gunmetal,ink,ink)
 tread(g,[[.119,.172,-.122,.193],[.255,.245,-.152,.242],[.495,.251,-.163,.196],[.716,.208,-.147,.116],[.806,.16,-.121,.066]],blue,navy,blue)
 tread(g,[[.007,.157,.015,.206],[.165,.202,.001,.244],[.392,.166,-.006,.149],[.593,.105,.002,.026]],white,pearl,steel)
 if(near)g.hub(.197,.074,-.052,.126,10)
 g.loft([[.068,.203,.156,-.04],[.167,.222,.191,-.026],[.248,.133,.123,-.02]],gunmetal,steel)
 g.bake()
}
function landingGear(m:Rig,i:number,s:number,near:boolean){
 const hip=m.legs[i],k=m.knees[i]
 strip(hip);strip(k)
 k.position.y=-thigh;m.feet[i].position.y=-shin
 const upper=new Skin(hip,s,near)
 upper.loft([[-1.057,.128,.141,-.026],[-.676,.173,.194,-.054],[-.32,.19,.224,-.043],[.035,.173,.18,0]],gunmetal,ink)
 upper.loft([[-.854,.16,.166,-.03,0,-.036],[-.735,.196,.217,.009,0,-.038],[-.456,.253,.275,.035,.005,.022],[-.217,.236,.236,.019]],(b,j)=>b===0?pearl:j===3||j===4?steel:j===2?navy:white)
 upper.loft([[-.365,.145,.071,.337,-.048,.038],[-.318,.179,.082,.315,-.044,.031],[.063,.143,.094,.259,-.091,.018],[.124,.108,.082,.224,-.094]],(b,j)=>b===0?pearl:j===2?blue:white)
 upper.loft([[-.289,.081,.165,-.05,.26,.046],[-.174,.104,.227,-.045,.229],[.08,.078,.18,-.012,.119]],(b,j)=>b===0?pearl:j===2?blue:white)
 upper.bake()

 const g=new Skin(k,s,near)
 g.loft([[-1.976,.105,.129,0],[-1.554,.151,.175,-.04],[-.428,.194,.188,-.055],[-.167,.165,.179,-.032],[.017,.116,.146,.016]],gunmetal,ink)
 g.hub(.198,.004,-.019,.181,near?12:8)
 // A cupped knee with a split between the hinge and the long anterior ridge.
 g.loft([[-.585,.099,.074,.238],[-.328,.205,.149,.192],[-.093,.216,.186,.148],[.083,.168,.126,.147]],(b,j)=>j===2||j===6?steel:navy,ink)
 g.loft([[-.426,.089,.045,.324],[-.127,.163,.092,.319],[.072,.169,.096,.284],[.19,.111,.063,.184]],(b,j)=>j===0||j===8?white:j===1||j===7?pearl:gunmetal,white)
 // The main calf swells aft, returning to a narrow, open ankle.
 g.loft([[-1.744,.18,.194,-.012],[-1.471,.302,.284,-.068,.038,-.067],[-1.134,.342,.354,-.067,.053,-.043],[-.647,.288,.289,-.041,.029,.055],[-.326,.191,.195,-.033]],
  (b,j)=>j===1||j===2||j===3||j===6?blue:j===4||j===5?navy:b===0?pearl:white)
 g.loft([[-1.699,.121,.078,.162],[-1.527,.173,.116,.157],[-.939,.219,.119,.213],[-.647,.193,.096,.226],[-.482,.133,.083,.203]],(b,j)=>j===2||j===6?steel:j===1||j===7?pearl:white)
 // Aft fairing runs into the original transforming engine port.
 g.loft([[-1.575,.185,.185,-.362,.025],[-1.346,.289,.248,-.389,.036,-.045],[-1.021,.318,.261,-.334,.044,.045],[-.69,.234,.198,-.263,.062,.058],[-.491,.118,.12,-.157,.042]],(b,j)=>b===0?navy:j===3||j===2?blue:white)
 g.loft([[-1.603,.081,.191,-.229,.365,-.084],[-1.276,.115,.297,-.163,.376,-.055],[-.922,.103,.312,-.121,.319,.033],[-.838,.096,.289,-.103,.309,.039],[-.516,.056,.156,-.097,.21,.059]],(b,j)=>b===2?red:b===3||j===0||j===3?white:blue)
 if(near){
  g.plate([[-.059,-1.224],[.059,-1.224],[.047,-1.461],[0,-1.533],[-.047,-1.461]],.495,.055,navy,0,.13,true,steel)
  for(const y of [-1.33,-1.39])g.plate([[-.028,y],[.028,y],[.028,y+.022],[-.028,y+.022]],.483,.028,gold,0,.13,false,ink)
 }
 g.loft([[-1.855,.189,.195,.041,.015,-.048],[-1.773,.239,.234,.038,.015,-.035],[-1.618,.194,.165,-.02,.01,.025]],(b,j)=>b===0?blue:j===3?pearl:white,pearl)
 g.bake()
 landingFoot(m.feet[i],s,near)
}

// Blade-like wing section. The chord contracts towards the red terminal and
// its centre runs aft in Z, leaving the shoulder and arm swing in front.
function sweptWing(m:Rig,i:number,s:number,near:boolean,a2=false){
 const pivot=m.wings[i]
 // Move the folding joint behind the pack lip, away from the shoulder arc.
 pivot.position.z=-.978
 strip(pivot,o=>o.name==='flight-wing-hinge')
 const g=new Skin(pivot,s,near)
 // Follow the same span stations and chord taper as the flight mesh. Only
 // the exposed root and the outboard twist change in the stowed frame.
 const stations=mainWingSections.map(([span,front,rear,,thickness])=>{
  const t=span/2.22
  const sweep=(-.245-(front+rear)*.5)*.389
  return [.115-t*1.685,.193+sweep,(front-rear)*.196,-.053-t*.336,thickness*.46]
 }).reverse()
 stations.unshift([-1.707,.662,.149,-.417,.017])
 stations.push([.315,.117,.099,-.049,.047])
 const profile=[[-1,0],[-.56,.85],[.54,1],[.86,.47],[1,0],[.86,-.47],[.54,-1],[-.56,-.85]]
 const loops=stations.map(([y,x,c,z,d])=>profile.map(([u,v]):Point=>[x+u*c,y,z+v*d-u*c*T.MathUtils.smoothstep(-y,.24,.78)*.52]))
 g.join(loops,(b,j)=>b===0?red:j===3||j===4?navy:j===2||j===5?blue:j===7?pearl:white,blue,red)
 if(near||a2){
  // Map the same recognition stripes to the dorsal face. Interpolate over
  // the actual diagonal used by Skin.join so paint follows the twist.
  function sample(span:number,z:number):Point{
   const [t,chord]=wingUV(span,z),y=.115-1.685*t,u=2*chord-1
   let i=1,j=4
   while(i<loops.length-2&&y>stations[i+1][0])i++
   while(j<7&&u<profile[j+1][0])j++
   const k=(j+1)%8
   const a=(y-stations[i][0])/(stations[i+1][0]-stations[i][0])
   const b=(u-profile[j][0])/(profile[k][0]-profile[j][0])
   return [0,1,2].map(d=>loops[i][j][d]*(1-Math.max(a,b))+loops[i+1][k][d]*Math.min(a,b)+
    (a>b?loops[i+1][j][d]:loops[i][k][d])*Math.abs(a-b)-(d===2?.004:0)) as Point
  }
  for(const {points,width,color} of wingMarkings()){
   if(a2&&color===0xc9323d)continue;
   if(width<.04)continue
   const [[x,y],[u,v]]=points
   const scale=width*.5/Math.hypot(u-x,v-y),dx=(y-v)*scale,dy=(u-x)*scale
   const point=(i:number,s:number)=>sample(x+(u-x)*i/5+dx*s,y+(v-y)*i/5+dy*s)
   for(let i=0;i<5;i++){
    const a=point(i,1),b=point(i,-1),c=point(i+1,-1),d=point(i+1,1)
    g.tri(a,b,c,color);g.tri(a,c,d,color)
   }
  }
  if(a2)for(let i=1;i<aceEdgeFlow.length;i++){
   const a=aceEdgeFlow[i-1],b=aceEdgeFlow[i],steps=near?10:5
   const p=(t:number,edge:'outer'|'split'|'inner')=>{
    const x=T.MathUtils.lerp(a.span,b.span,t),v=T.MathUtils.lerp(a[edge],b[edge],t)
    return sample(x,wingDepthAt(x,v))
   }
   for(let j=0;j<steps;j++){
    const t=j/steps,u=(j+1)/steps
    const band=(outer:'outer'|'split',inner:'split'|'inner',color:number)=>{
     if(a[outer]===a[inner]&&b[outer]===b[inner])return
     const l=p(t,outer),r=p(t,inner),m=p(u,outer),n=p(u,inner)
     g.tri(l,r,m,color);g.tri(r,n,m,color)
    }
    band('outer','split',navy);band('split','inner',0xc9323d)
   }
  }
 }
 g.loft([[-.158,.064,.099,.017,.022],[.039,.112,.147,.044,-.036],[.145,.104,.138,.053,-.039]],gunmetal,steel)
 g.hub(.12,.087,.004,.099,10)
 g.bake()
}

function flightHelmet(m:Rig,near:boolean){
 strip(m.head)
 m.head.scale.set(.772,.844,.83)
 const h=new Skin(m.head,1,near)
 // Restore the wide forehead, low crown and framed jaw of the 05.
 h.loft([[-.196,.169,.202,-.038],[-.067,.266,.271,-.062],[.164,.318,.299,-.058],[.323,.331,.312,-.038]],ink,navy)
 h.loft([[.186,.324,.354,-.028],[.275,.366,.392,-.016],[.412,.338,.362,-.033],[.538,.249,.302,-.069],[.603,.117,.159,-.111]],
  (b,j)=>b===0?navy:j===4||b===3&&(j===0||j===8)?white:j===3||j===5?navy:blue,white)
 h.plate([[-.095,.528],[.095,.528],[.066,.343],[0,.263],[-.066,.343]],.609,.082,white,0,-.68,false,blue)
 h.plate([[-.048,.492],[.048,.492],[.034,.452],[0,.427],[-.034,.452]],.62,.022,gold,0,-.68,false,navy)
 // Separate planes for the nose bridge and the two undercuts around the chin.
 const rows=[
  [-.17,.081,.369,.032],[-.106,.117,.408,.056],[.026,.148,.434,.081],[.099,.125,.421,.066]
 ]
 const cross=[[0,0],[.38,.24],[1,1],[.86,2.22],[-.86,2.22],[-1,1],[-.38,.24]]
 h.join(rows.map(([y,w,z,d],i)=>cross.map(([x,r]):Point=>[x*w,y+(i===3?-.039:i===2?.005:0)*Math.abs(x),z-d*r])),
  (b,j)=>j===0||j===6?white:j===1||j===5?(b===2?white:pearl):steel,pearl,gunmetal)
 h.loft([[-.192,.054,.031,.377],[-.158,.069,.043,.39],[-.084,.052,.034,.405]],navy,blue)
 h.bake()
 for(const s of [-1,1]){
  const f=new Skin(m.head,s,near)
  f.loft([[-.144,.129,.087,-.186,.111],[.033,.162,.122,-.215,.136],[.243,.166,.158,-.207,.156]],(r,j)=>j===4||j===3?pearl:navy,navy)
  f.hub(.35,.139,-.096,.142)
  f.loft([[.038,.059,.089,-.087,.317],[.159,.089,.149,-.127,.341],[.302,.081,.159,-.167,.352],[.382,.053,.094,-.206,.344]],(b,j)=>b===0&&j===2?red:b===1?blue:navy,azure)
  f.loft([[.29,.052,.091,-.177,.339],[.489,.046,.078,-.271,.421],[.905,.014,.024,-.497,.606],[.997,.005,.01,-.553,.651]],(b,j)=>j===2?pearl:white,white)
  // Non-rendered registration at the actual loft cap for the Hub optical ID.
  const tip=new T.Object3D();tip.name='astra-antenna-tip-'+s;tip.position.set(s*.651,.997,-.553);m.head.add(tip)
  f.plate([[.008,.194],[.302,.289],[.277,.129],[.091,.062],[.016,.106]],.431,.149,ink,-.363,0,false,navy)
  f.plate([[.041,.15],[.269,.247],[.233,.167],[.109,.108],[.046,.123]],.449,.026,ice,-.355,0,false,blue)
  f.plate([[0,.181],[.343,.302],[.302,.379],[.064,.315],[0,.277]],.485,.151,blue,-.394,-.117,false,navy)
  f.loft([[-.161,.042,.063,.211,.202],[-.041,.069,.121,.206,.248],[.173,.059,.124,.202,.295],[.265,.047,.124,.132,.307]],(b,j)=>b===2?blue:j===2?pearl:white)
  f.plate([[.133,.021],[.254,.11],[.21,-.063],[.147,-.124]],.401,.104,pearl,-.354,.052,false,gunmetal)
  f.bake()
 }
}

export function refine(m:Rig,near=true,a2=false){
 trunk(m,near)
 flightHelmet(m,near)
 for(const i of [0,1]){
  const s=i?1:-1
  arm(m,i,s,near)
  landingGear(m,i,s,near)
  sweptWing(m,i,s,near,a2)
  fitHands(m.hands[i],s,near)
 }
 fitPod(m.gun,near)
 return m
}
