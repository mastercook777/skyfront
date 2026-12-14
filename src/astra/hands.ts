import * as T from 'three'
import {Skin,type Point,ink,gunmetal,steel,white,pearl,blue,navy,azure,gold,red} from './skin'
import {strip} from './armor'

// Chamfered links follow a knuckle path, with small cutbacks at the bends.
// Use a separate plane for the opposed thumb. The inner radius stays open.
function digit(g:Skin,path:Point[],radius:number,thumb=false,compact=false){
 const axis=thumb?new T.Vector3(0,1,0):new T.Vector3(0,0,1)
 const points=path.map(p=>new T.Vector3(...p))
 const profile=compact?[[1,1],[-1,1],[-1,-1],[1,-1]]:[[1,.53],[.54,1],[-.54,1],[-1,.53],[-1,-.53],[-.54,-1],[.54,-1],[1,-.53]]
 const loops=points.map((p,i)=>{
  const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(i-1,0)]).normalize()
  const u=axis.clone().cross(tangent).normalize(),v=tangent.clone().cross(u)
  const scale=radius*(i===points.length-1?.71:i%2?.91:1)
  return profile.map(([a,b])=>p.clone().addScaledVector(u,a*scale).addScaledVector(v,b*scale).toArray() as Point)
 })
 g.join(loops,(b,j)=>b%2?ink:j===3||j===4?steel:gunmetal,gunmetal,ink)
}

function palm(parent:T.Group,s:number,near:boolean,open:boolean){
 const g=new Skin(parent,s,false)
 g.loft([[-.174,.043,.143,-.007,.105],[-.092,.067,.162,0,.089],[.003,.113,.122,0,.02],[.042,.084,.094,0,0]],gunmetal,ink)
 if(near)g.loft([[-.166,.023,.099,0,.147],[-.126,.034,.141,.004,.148],[-.048,.036,.132,.003,.134],[.002,.019,.076,-.003,.094]],(b,j)=>j===2?pearl:steel,gunmetal)
 // Index at +Z. The outer knuckles are staggered, and the tips return toward the palm.
 for(let i=0;i<4;i++){
  const z=.121-i*.079,y=-.137+.007*i
  const index=open&&i===0
  const out=index?.025:open?0:-.026
  const x=open?-.098:-.045
  const path:Point[]=[[.112,-.098,z],[.111,y-.037,z],[.084,y-.078-out,z],[.042,y-.095-out,z],[-.027,y-.097-out,z],[x+.009,y-.061-out*.64,z],[x,y-.016,z],[open?x+.004:.014,y+.013,z]]
  digit(g,near?path:[path[0],path[2],path[4],path[6]],.037-i*.001,false,!near)
 }
 const x=open?-.152:-.093
 digit(g,open?[[.016,-.041,.094],[-.049,-.056,.131],[x+.04,-.086,.157],[x,-.123,.119],[x,-.158,.059],[x+.015,-.177,-.008]]:
  [[.033,-.051,.126],[-.012,-.115,.167],[x+.033,-.159,.157],[x,-.179,.119],[x,-.182,.059],[x+.025,-.204,-.008]],.046,true,!near)
 g.bake()
}
// The blade grip is orthogonal to the pod grip and wider. Curl around its
// own local axis without rolling the entire palm away from the wrist.
function bladePalm(hand:T.Group,near:boolean){
 const g=new Skin(hand,1,false)
 g.loft([[-.249,.055,.041,-.005,.047],[-.181,.106,.052,-.016,.042],[-.066,.122,.061,-.035,.019],[.026,.089,.069,-.04,.016]],gunmetal,ink)
 if(near)g.loft([[-.211,.026,.056,.016,.122],[-.177,.038,.074,.011,.125],[-.044,.04,.084,.008,.123],[-.006,.024,.038,.013,.114]],(b,j)=>j===2?pearl:steel,gunmetal)
 for(let i=0;i<4;i++){
  const y=-.219+i*.077
  const path:Point[]=[[.105,y,-.01],[.139,y,.062],[.15,y,.15],[.122,y,.224],[.058,y,.274],[-.021,y,.284],[-.098,y,.247],[-.144,y,.179],[-.14,y,.104]]
  digit(g,near?path:[path[0],path[2],path[3],path[5],path[7],path[8]],.036-.001*i,true,!near)
 }
 digit(g,[[-.037,-.144,-.017],[-.111,-.194,.016],[-.168,-.21,.073],[-.187,-.196,.153],[-.176,-.13,.219],[-.136,-.061,.244]],.042,false,!near)
 g.bake()
}
export function fitHands(hand:T.Group,s:number,near:boolean){
 strip(hand)
 if(s===-1){palm(hand,s,near,false);return}
 const hold=new T.Group(),saber=new T.Group()
 hold.name='pod-hand';saber.name='blade-hand'
 hand.add(hold,saber)
 palm(hold,s,near,true)
 bladePalm(saber,near)
 saber.visible=false
}

// Cosmetic flight-pod skin in the unchanged held-item frame.
// Retain both original endpoints, the luminous disk and the optional second assembly.
export function fitPod(pod:T.Group,near:boolean){
 strip(pod,o=>o.geometry.type==='CircleGeometry'||o.geometry.type==='RingGeometry')
 const g=new Skin(pod,1,near)
 // A narrow exposed bridge between the fingers and the swept dorsal spine.
 const ring=(z:number,w:number,y:number,h:number):Point[]=>[
  [-w*.72,y-h,z],[w*.72,y-h,z],[w,y-h*.62,z],[w,y+h*.62,z],[w*.72,y+h,z],[-w*.72,y+h,z],[-w,y+h*.62,z],[-w,y-h*.62,z]]
 g.join([ring(-.188,.071,-.135,.066),ring(-.158,.056,-.132,.053),ring(.165,.054,-.134,.055),ring(.205,.076,-.119,.069),ring(.272,.078,-.127,.065)],(b,j)=>b===1?gunmetal:steel,ink,ink)
 g.loft([[-1.833,.102,.099,.28],[-1.744,.126,.115,.28],[-1.35,.113,.12,.28],[-.593,.136,.14,.286],[-.32,.104,.128,.324],[.367,.113,.128,.373],[.53,.082,.099,.407]],
 (b,j)=>b===0?ink:b===1?steel:j===1||j===7?gunmetal:navy,gunmetal,ink)
 // The long fairing recedes behind the wrist and rises to a shallow fin.
 g.loft([[-1.567,.121,.123,.285],[-1.465,.164,.148,.28],[-1.188,.173,.188,.281],[-.706,.192,.212,.276],[-.461,.169,.181,.298]],(b,j)=>b===0?navy:j===4?gunmetal:j===3||j===5?blue:white,pearl)
 g.loft([[-.793,.172,.165,.269],[-.675,.218,.224,.262],[-.394,.227,.229,.274],[-.294,.209,.181,.33],[.151,.166,.146,.395],[.364,.129,.119,.412],[.436,.089,.092,.423]],
 (b,j)=>j===0||j===8?white:j===4||j===5||j===3?navy:b===0?red:blue,steel)
 g.loft([[-.27,.061,.045,.489],[-.074,.086,.06,.522],[.253,.059,.054,.519],[.409,.041,.023,.479]],(b,j)=>b===0&&j===0?gold:gunmetal,steel)
 for(const s of [-1,1]){
  if(near)g.loft([[-.953,.021,.071,.281,s*.161],[-.66,.055,.147,.265,s*.186],[-.491,.063,.166,.263,s*.202],[-.361,.041,.121,.291,s*.186]],(b,j)=>b===0?pearl:b===1?navy:j===2||j===6?azure:blue,navy)
  if(near)g.loft([[-1.612,.027,.052,.281,s*.096],[-1.47,.043,.105,.28,s*.119],[-1.135,.021,.102,.287,s*.164]],(b,j)=>b===0?navy:blue,steel)
 }
 g.bake()
}
