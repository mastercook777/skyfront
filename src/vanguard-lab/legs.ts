import {T,outboard,Skin,type Point,type Rig,strip,ink,gunmetal,steel,white,pearl,navy,gold,snow,cobalt,shadow,scarlet,stroke,fastener,rear} from './surface'

function boot(m:Rig,i:number,s:number,closeup:boolean){
 const foot=m.feet[i]
 strip(foot)
 const g=new Skin(foot,s)
 // Cross sections from heel to toe, soles stay on the Astra contact plane.
 function shoe(rows:number[][],c:number,side:number){
  // Round the bevels in the trolley close-up, retaining a flat sole and crown.
  const loops=rows.map(([z,w,y,h]):Point[]=>closeup?[
   [-.8*w,y,z],[.8*w,y,z],[.975*w,y+h*.145,z],[w,y+h*.26,z],
   [.97*w,y+h*.6,z],[.92*w,y+h*.74,z],[.755*w,y+h*.96,z],[.66*w,y+h,z],
   [-.66*w,y+h,z],[-.755*w,y+h*.96,z],[-.92*w,y+h*.74,z],[-.97*w,y+h*.6,z],
   [-w,y+h*.26,z],[-.975*w,y+h*.145,z]]:[
   [-.8*w,y,z],[.8*w,y,z],[w,y+h*.21,z],[.96*w,y+h*.66,z],[.69*w,y+h,z],[-.69*w,y+h,z],[-.96*w,y+h*.66,z],[-w,y+h*.21,z]])
  if(closeup){g.join(loops,(_,j)=>j<2||j===13?ink:j===7||j===6||j===8?c:side,c,side);return}
  g.join(loops,(_,j)=>j===0||j===1||j===7?ink:j===4?c:side,c,side)
 }
 shoe([[-.388,.229,-.213,.195],[-.28,.294,-.22,.251],[-.073,.29,-.22,.228],[.12,.22,-.18,.165]],cobalt,navy)
 shoe([[-.28,.23,-.17,.206],[.09,.251,-.136,.25],[.42,.24,-.173,.158]],gunmetal,shadow)
 shoe([[.076,.208,-.179,.124],[.244,.312,-.22,.122],[.642,.323,-.22,.141],[.82,.255,-.203,.134]],gunmetal,ink)
 shoe([[.028,.219,-.093,.209],[.286,.317,-.159,.29],[.604,.302,-.151,.249],[.799,.273,-.148,.189],[.833,.218,-.131,.136]],cobalt,0x204ba0)
 // Keep a dark instep visible beneath the moving white ankle guard.
 shoe([[-.132,.177,.015,.177],[.075,.217,.009,.21],[.36,.212,.026,.162],[.592,.172,.039,.092],[.727,.129,.021,.067]],shadow,navy)
 g.loft([[-.037,.175,.154,-.028],[.109,.2,.186,-.049],[.337,.181,.154,-.014],[.405,.151,.119,.003]],shadow,gunmetal)
 g.hub(.209,.16,-.045,.132,closeup?32:16)
 if(closeup){
  // A separate dark welt and a shallow recessed toe panel above the contact plane.
  shoe([[.228,.308,-.15,.04],[.596,.322,-.132,.038],[.773,.286,-.128,.04],[.823,.249,-.12,.026]],navy,ink)
  g.plate([[-.177,-.049],[-.132,-.006],[.132,-.006],[.177,-.049],[.145,-.095],[-.145,-.095]],.846,.034,navy,0,0,true,steel,.01)
  for(const x of [-.063,.063])stroke(g,[x-.04,-.05],[x+.04,-.05],.016,.84,steel)
  // Two overlapping titanium ribs follow the angle of the instep.
  for(const z of [.602,.663]){
   const y=.131-(z-.592)*.32
   shoe([[z,.169,y-.042,.04],[z+.01,.168,y-.046,.055],[z+.033,.16,y-.055,.054]],steel,gunmetal)
  }
 }
 g.loft([[-.042,.177,.111,-.21],[.059,.206,.125,-.218],[.158,.174,.078,-.193]],white,pearl)
 // Swept, hollow-ended gaiter. Sections run forward and down, ending in
 // an open arch over the shoe. The cuff follows the foot, not the shin.
 const cuff:Point[][]=[
  [-.025,.171,.286,.214],[.075,.21,.342,.154],[.212,.219,.35,.107],
  [.382,.196,.286,.088],[.523,.168,.205,.083],[.565,.153,.177,.093]
 ].map(([z,w,h,y]):Point[]=>[
  [-w*.78,y,z],[w*.78,y,z],[w,y+.027,z],[w*.93,h*.56+y*.44,z+.014],
  [w*.72,h-.027,z+.02],[w*.39,h-.006,z+.023],[0,h,z+.024],
  [-w*.39,h-.006,z+.023],[-w*.72,h-.027,z+.02],[-w*.93,h*.56+y*.44,z+.014],[-w,y+.027,z]])
 g.join(cuff,(b,j)=>j===0?shadow:j===1||j===9?pearl:j===4||j===5||j===6||j===7?snow:white,navy,ink)
 g.bake()
 for(const o of foot.children){
  o.scale.set(1.24,1.29,1.16)
  o.position.y+=.22*.29
 }
}

// One wrapped shell from the knee to the ankle. Author the profile in
// horizontal sections, then sample it along swept paint boundaries so
// the recognition bands do not float over the bevels or break at a seam.
function calf(k:T.Group,s:number,closeup:boolean){
 const g=new Skin(k,s)
 // height, outer breadth, inner breadth, forward edge, aft edge
 const profile=[
  [-1.784,.194,.184,.178,-.2],[-1.629,.301,.25,.232,-.385],
  [-1.479,.349,.281,.27,-.506],[-1.331,.433,.328,.298,-.642],
  [-1.155,.47,.344,.316,-.68],[-.986,.464,.342,.329,-.67],
  [-.82,.444,.337,.34,-.636],[-.648,.392,.301,.33,-.54],
  [-.488,.35,.278,.312,-.433],[-.366,.288,.24,.252,-.341],
  [-.29,.222,.203,.179,-.249]]
 // A flat front ridge, convex outboard skin and a narrowed inner ankle.
 const path=[[0,0],[.44,.015],[.57,.049],[.83,.155],[.955,.314],[1,.511],[.966,.728],[.826,.908],[.588,.99],[.27,1],[-.55,.96],[-.87,.814],[-1,.53],[-.916,.282],[-.69,.109],[-.53,.042]]
 function section(y:number,j:number):Point{
  const [u,v]=path[j]
  const n=profile.findIndex(row=>row[0]>=y)
  const upper=n<0?profile.length-1:Math.max(1,n)
  const a=profile[upper-1],b=profile[upper]
  const mix=(i:number)=>a[i]+(b[i]-a[i])*(y-a[0])/(b[0]-a[0])
  // Lift the leading rim above the ankle, keep the aft nozzle fairing.
  const lift=Math.max(0,(-y-1.26)/.524)*(.408-.238*v)
  return [u*mix(u>0?1:2),y+lift,mix(3)*(1-v)+mix(4)*v]
 }
 // Subdivide just the curved surfaces. Keep the original face index for paint
 // and normal breaks so the scarlet sweep stays integral to the shin.
 const faces=path.flatMap((_,j)=>closeup&&j>=2&&j<14?[j,j]:[j])
 const rings=Array.from({length:13},(_,i)=>path.map(([,v],j)=>{
  const redTop=-.564-.578*v
  const y=[-1.784,-1.697,-1.596,-1.528+.135*(1-v),-1.48+.335*(1-v),redTop-.29,
   redTop-.207,redTop-.124,redTop,redTop*.73-.084,redTop*.46-.146,-.355,-.29][i]
  return section(y,j)
 })).map(loop=>faces.map((j,i):Point=>{
  if(faces[i-1]!==j)return loop[j]
  const mid=(a:number)=>(9*(loop[j][a]+loop[j+1][a])-loop[j-1][a]-loop[j+2][a])/16
  return [mid(0),mid(1),mid(2)]
 }))
 g.join(rings,(band,index)=>{
  const j=faces[index]
  if(j===0||j===15)return snow
  if(j===1||j===14)return white
  if(j<=8){
   if(band===7)return scarlet
   if(band<6&&band>1)return band===2?navy:cobalt
  }
  if(j>=9&&j<=13&&band>1&&band<5)return j===9?navy:cobalt
  return j===9||band<2?pearl:white
 },pearl,navy)
 // Blend the vertex normals across paint boundaries. Preserve the
 // planes on either side of the shin and the two flat end caps.
 const start=k.children.length
 g.bake()
 const mesh=k.children[start] as T.Mesh
 mesh.name='r43-calf-shell'
 const {position,normal}=mesh.geometry.attributes
 const averages=new Map<string,T.Vector3>()
 const key=(i:number)=>[position.getX(i),position.getY(i),position.getZ(i)].join(',')
 const count=(rings.length-1)*faces.length*6
 for(let i=0;i<count;i++){
  const id=key(i)
  const n=averages.get(id)??new T.Vector3()
  averages.set(id,n.add(new T.Vector3().fromBufferAttribute(normal,i)))
 }
 for(let i=0;i<count;i++){
  const j=faces[Math.floor(i/6)%faces.length]
  if(j<2||j>13)continue
  const normalAtVertex=new T.Vector3().fromBufferAttribute(normal,i)
  const n=normalAtVertex.lerp(averages.get(key(i))!.normalize(),.86).normalize()
  normal.setXYZ(i,n.x,n.y,n.z)
 }
}

export function legs(m:Rig,i:number,closeup=false){
 const s=i?1:-1,leg=m.legs[i],k=m.knees[i]
 strip(leg);strip(k)
 const t=new Skin(leg,s)
 t.loft([[-1.086,.149,.149,-.014],[-.707,.152,.193,-.021],[-.36,.184,.192,-.017],[.065,.17,.197,0]],gunmetal,ink)
 t.loft([[-.875,.167,.219,.009],[-.81,.193,.266,.043],[-.451,.226,.332,.041],[-.218,.221,.31,.002],[-.112,.196,.259,0]],(b,j)=>b===0?pearl:j===2||j===6?pearl:white)
 // The three overlapping tassets turn with the hip during conversion.
 const hip=outboard(leg,s)
 hip.plate([[-.341,-.268],[-.269,.021],[.104,.11],[.298,.048],[.383,-.201],[.197,-.299],[-.067,-.352]],.332,.123,navy,0,-.29,false,shadow)
 hip.plate([[-.364,-.217],[-.246,.046],[.096,.133],[.321,.053],[.382,-.182],[.148,-.25],[-.112,-.276]],.355,.12,white,0,-.29,false,cobalt)
 hip.bake()
 t.loft([[-.326,.143,.252,-.029,.26],[-.239,.166,.335,-.01,.235],[.035,.113,.198,-.017,.162]],(_,j)=>j===2?cobalt:white,pearl)
 for(const p of [[[-.206,.044],[.076,.117],[.041,-.231],[-.177,-.41]],[[.076,.117],[.272,-.19],[.23,-.353],[.041,-.231]]])
 {
  t.plate(p.map(([x,y])=>[x,y-.042]),.41,.168,shadow,-.188,-.12,false,ink)
  t.plate(p,.434,.148,white,-.188,-.12,false,pearl)
 }
 t.plate([[.071,.118],[.178,.075],[.351,-.14],[.331,-.242],[.253,-.209]],.44,.22,cobalt,-.188,-.12,false,navy)
 fastener(t,-.139,-.251,.505)
 const rearHip=new Skin(rear(leg),-s)
 rearHip.plate([[-.211,.046],[.122,.109],[.325,-.191],[.213,-.326],[.048,-.269],[-.181,-.368]],.359,.139,white,-.083,-.12,false,shadow)
 rearHip.bake();t.bake()
 const g=new Skin(k,s)
 g.loft([[-1.936,.176,.156,.009],[-1.436,.201,.207,-.062],[-.223,.215,.197,-.039],[.024,.164,.164,0]],gunmetal,ink)
 g.hub(.248,.005,-.014,.192,closeup?32:16)
 g.loft([[-.21,.161,.13,-.13],[-.087,.191,.159,-.139],[.104,.183,.143,-.112]],pearl,gunmetal)
 g.loft([[-.494,.155,.152,.211],[-.212,.266,.217,.123],[.042,.258,.223,.102],[.135,.173,.166,.064]],(b,j)=>j===2||j===6||b===0?cobalt:navy)
 g.loft([[-.353,.113,.086,.376],[-.119,.197,.156,.343],[.061,.187,.128,.242],[.206,.13,.076,.183]],(b,j)=>j===0||j===8?snow:j===2||j===6?steel:white,snow)
 calf(k,s,closeup)
 g.hub(.316,-1.388,-.36,.119,closeup?28:16)
 g.loft([[-1.366,.134,.085,.217],[-1.296,.176,.123,.212],[-.926,.214,.135,.245],[-.625,.206,.121,.25],[-.387,.158,.088,.221]],(_,j)=>j===2||j===6?pearl:snow)
 g.plate([[-.05,-1.014],[.05,-1.014],[.045,-1.236],[-.046,-1.236]],.53,.073,navy,0,.116,true,steel,.029)
 stroke(g,[0,-1.202],[0,-1.063],.042,.517,gold,0,.116)
 if(closeup){
  // Follow the oblique front planes of the knee and the shin.
  g.plate([[-.109,-.16],[.109,-.16],[.079,-.274],[0,-.302],[-.079,-.274]],.53,.066,pearl,0,.16,false,steel)
  stroke(g,[-.073,-.194],[.073,-.194],.02,.535,navy,0,.16)
  for(const side of [-1,1]){
   g.plate([[.057,-.78],[.124,-.827],[.124,-.966],[.094,-.933]].map(([x,y])=>[x*side,y]),.389,.053,pearl,-.14*side,0,false,steel)
   fastener(g,side*.104,-.873,.376,.013)
  }
 }
 g.loft([[-1.641,.162,.147,.005],[-1.519,.202,.177,.066],[-1.41,.207,.21,.056],[-1.324,.194,.216,.045]],(b,j)=>b===0?shadow:j===2?ink:navy,shadow)
 g.bake()
 boot(m,i,s,closeup)
}
