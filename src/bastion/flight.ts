import * as T from 'three'
import {Skin, PairedSkin, type Point, olive, light, dark, shadow, graphite, black, ivory, steel, gunmetal, ink,
 yellow, amber, red, block, hull, duct, circle, ring} from './skin'

export function deck(parent:T.Group){
 const g=new Skin(parent)
 hull(g,[[-2.98,.31,-.147,.084],[-2.37,.733,-.233,.308],[-.852,1.006,-.311,.419],
  [.228,1.176,-.382,.391],[1.124,.884,-.285,.321],[1.57,.426,-.244,.298]],
  (b,j)=>j===0?graphite:j===4||j===5?olive:b===2?dark:shadow)
 hull(g,[[-2.73,.203,.081,.306],[-1.9,.329,.253,.463],[-.806,.284,.359,.472],[.246,.323,.301,.501],[.62,.237,.306,.418]],(b,j)=>j===3||j===6?light:dark)
 const cheek=new PairedSkin(parent)
 cheek.paired=true
 for(const s of [-1,1]){
  // Broad shoulder saddles sit between the upper deck and the paired ducts.
  hull(g,[[-1.45,.118,.348,.376,.493*s],[-.981,.146,.358,.482,.51*s],
   [.055,.155,.331,.491,.566*s],[.872,.09,.231,.347,.592*s]],(b,j)=>b===1&&j===4?gunmetal:j===3?olive:shadow)
  hull(g,[[-2.87,.132,-.121,.39,.934*s],[-2.521,.326,-.18,.518,.951*s],[-1.056,.417,-.198,.493,1.043*s],
   [-.44,.374,-.169,.362,1.011*s]],(b,j)=>j===3||j===6?gunmetal:j===2||j===7?shadow:olive)
  hull(g,[[.016,.195,.295,.414,.959*s],[.526,.211,.292,.457,.959*s],[1.186,.17,.246,.329,.959*s]],
   (b,j)=>j===4||j===5?light:olive)
  for(const [z,y] of [[.272,.439],[.357,.447],[.442,.453]])
   block(g,.962*s,y,z,.134,.007,.042,shadow)
 }
 const rim:Point[]=[[.736,-.225,1.81],[1.167,-.218,1.81],[1.252,-.149,1.802],[1.252,.096,1.798],
  [1.162,.194,1.783],[.782,.213,1.788],[.684,.11,1.79],[.684,-.144,1.794]]
 // Match the last fuselage section exactly to the inlet rim.
 const flank=(z:number,w:number,b:number,t:number):Point[]=>[
  [-.76,0],[.76,0],[1,.21],[1,.71],[.74,1],[-.74,1],[-1,.71],[-1,.21]
 ].map(([x,y])=>[.968+x*w,b+(t-b)*y,z])
 cheek.join([flank(-2.184,.238,-.108,.178),flank(-.079,.476,-.31,.342),flank(1.052,.391,-.306,.329),
  flank(1.448,.328,-.263,.264),flank(1.566,.315,-.25,.243),rim],
   (b,j)=>j===4?olive:j===3||j===5?light:b===3&&j===2?yellow:j===0?shadow:dark,ink,shadow)
 duct(cheek,rim,(x,y,z)=>[.968+x,-.025+y,1.946+z-.137*y],false)
 cheek.bake()
 g.bake()
}
export function cockpit(parent:T.Group,near:boolean){
 const g=new Skin(parent)
 hull(g,[[-.721,.433,-.298,.386],[-.061,.526,-.332,.411],[.768,.451,-.294,.292],
  [1.36,.38,-.261,.224],[1.936,.304,-.223,.147],[2.163,.274,-.205,.106],[2.217,.26,-.209,.097],
  [2.61,.192,-.181,.019],[2.856,.081,-.124,-.039]],(b,j)=>b>5?graphite:b===5?gunmetal:j===0?shadow:j===2||j===7?dark:j===3||j===6?light:olive,gunmetal)
 for(const s of [-1,1]){
  hull(g,[[.13,.059,-.032,.087,s*.456],[.594,.055,-.06,.054,s*.433],[1.651,.027,-.092,-.041,s*.337]],
   (b,j)=>j===2||j===7?ivory:dark)
  block(g,s*.414,.04,1.059,.027,.038,.177,red)
 }
 hull(g,[[-.258,.244,.315,.584],[.22,.312,.244,.474],[1.259,.227,.193,.302],[1.662,.121,.149,.239]],ink,graphite)
 for(const z of [.054,.844])block(g,0,.459-z*.119,z,.168,.108,.128,gunmetal)
 type Arch=[number,number,number,number]
 const arches:Arch[]=[[-.452,.224,.357,.462],[-.121,.313,.34,.673],[.298,.377,.289,.779],[.774,.351,.253,.729],
  [1.115,.314,.218,.642],[1.489,.264,.177,.484],[1.811,.17,.152,.276],[1.927,.122,.143,.183]]
 const n=near?16:10
 function loop([z,w,y,t]:Arch,pad=0,dz=0):Point[]{
  return Array.from({length:n+1},(_,i)=>[Math.cos(i*Math.PI/n)*(w+pad),y+(t+pad-y)*Math.sin(i*Math.PI/n),z+dz])
 }
 const glass=new T.BufferGeometry(),indices:number[]=[]
 glass.setAttribute('position',new T.Float32BufferAttribute(arches.flatMap(a=>loop(a).flat()),3))
 for(let i=1;i<arches.length;i++)for(let j=0;j<n;j++){
  const k=(i-1)*(n+1)+j,l=k+n+1
  indices.push(k,k+1,l+1,k,l+1,l)
 }
 glass.setIndex(indices);glass.computeVertexNormals()
 const window=new T.Mesh(glass,new T.MeshPhysicalMaterial({color:0x714221,clearcoat:.89,roughness:.19,metalness:.34,transparent:true,opacity:.659}))
 window.name='amber-canopy'
 parent.add(window)
 for(const index of [1,3,5]){
  const a=arches[index]
  const A=loop(a,.014,-.025),B=loop(a,.014,.025)
  for(let j=0;j<n;j++){
   g.tri(A[j],A[j+1],B[j+1],graphite)
   g.tri(A[j],B[j+1],B[j],graphite)
  }
 }
 for(const s of [-1,1]){
  const edge=arches.map(([z,w,y,t])=>ring([z,.011,y+.27*(t-y)-.009,y+.27*(t-y)+.009,s*w*.966]))
  g.join(edge,amber,amber)
  const rails=arches.map(([z,w,y]):Point[]=>ring([z,.033,y-.064,y+.034,s*w]))
  g.join(rails,(b,j)=>j===4||j===5?amber:shadow,dark)
 }
 g.bake()
}

export function nacelle(parent:T.Group,s:number){
 const g=new Skin(parent,s)
 const profile=[[-1.197,.357,-.33,.284],[-.974,.438,-.41,.394],[-.84,.465,-.415,.413],
  [-.45,.465,-.419,.426],[-.227,.468,-.414,.422],[.437,.441,-.393,.417],
  [.681,.411,-.35,.406],[.739,.389,-.307,.378],[.753,.326,-.253,.32],[.474,.283,-.207,.253]] as const
 g.join(profile.map(a=>ring([...a])),(b,j)=>b===8?graphite:b===7?gunmetal:b===6?steel:b===0?graphite:
  b===3?yellow:b===1?dark:j===4||j===5?light:j===0||j===1?shadow:olive,black,ink)
 for(const x of [-.139,.139])block(g,x,.026,.672,.021,.224,.19,gunmetal)
 for(const z of [-.947,-.842,.341]){
  const w=z>0?.444:.458
  const a=ring([z,w,-.411,.427]),b=ring([z+.021,w,-.411,.427])
  for(let i=2;i<8;i++){
   g.tri(a[i],a[i+1],b[i+1],shadow)
   g.tri(a[i],b[i+1],b[i],shadow)
  }
 }
 block(g,.442,-.097,.138,.039,.111,.314,shadow)
 block(g,.477,-.115,.051,.006,.032,.071,red)
 // Exhaust opens aft. Reverse ring winding to face -Z.
 g.join([[-1.078,.336],[-1.291,.383],[-1.402,.38],[-1.474,.341],[-1.474,.282],[-1.332,.26]]
  .map(([z,r])=>circle(0,0,z,r,16).reverse()),(b,j)=>b===1?yellow:b===3?steel:b===4?ink:j%2?graphite:gunmetal,black)
 g.bake()
}

// A continuous wing-root section doubles as the shoulder bell. Instead of
// covering its leading edge with a plate, form the brow, skirt and cutaway
// in the same rings. Each row goes from the leading edge under the hinge
// and back over the top deck.
function pauldron(g:Skin){
 const section=(x:number,top:number,lip:number,skirt:number,fore:number,aft:number):Point[]=>[
  [x,lip,fore],[x,skirt+.043,fore-.047],[x,skirt,fore-.131],
  [x,skirt+.031,fore-.503],[x,-.166,.187],[x,-.151,aft+.312],[x,-.063,aft],
  [x,.061,aft],[x,top*.86,-.627],[x,top,.307],[x,top-.018,fore-.18],[x,lip+.053,fore-.028]]
 const shell=[section(.002,.176,.111,-.16,1.115,-1.473),
  section(.096,.26,.157,-.227,1.238,-1.448),
  section(.194,.275,.164,-.276,1.252,-1.418),
  section(.693,.26,.153,-.331,1.168,-1.226),
  section(.749,.256,.151,-.319,1.157,-1.201),
  section(.867,.247,.148,-.044,1.137,-1.16),
  section(1.028,.236,.138,-.038,1.103,-1.117),
  section(1.2,.217,.112,-.058,1.05,-1.076),
  section(1.302,.19,.096,-.074,.98,-1.041),
  section(1.351,.14,.054,-.083,.906,-.999)]
 g.join(shell,(b,j)=>{
  if(j===2||j===3||j===4||j===5)return shadow
  if(j===1||j===6||b===0||b===8)return dark
  if(b===6)return j===11?0xffcf4c:yellow
  if(b===4&&j===0)return dark
  return j===10||j===11?light:olive
 },dark,shadow)
 // One recessed hinge runs inboard behind the angled notch in the shell.
 hull(g,[[-.721,.163,-.271,.074,.899],[.684,.231,-.312,.036,.936],
  [.991,.209,-.297,.003,.943]],graphite,ink,gunmetal)
 const rim=(z:number,w:number,h:number):Point[]=>[
  [-.74,-1],[.74,-1],[1,-.64],[1,.72],[.74,1],[-.74,1],[-1,.72],[-1,-.64]
 ].map(([x,y])=>[.949+w*x+.049*y,-.163+h*y,z-x*.025])
 g.join([rim(.679,.222,.171),rim(1.088,.201,.149),rim(1.122,.172,.133),rim(1.129,.134,.093),
  rim(1.034,.116,.076)],b=>[graphite,gunmetal,steel,shadow][b],black)
 hull(g,[[1.048,.118,-.177,-.154,.945],[1.09,.12,-.17,-.141,.945]],amber,yellow)
 // Registration stripes follow the actual outboard rake of the leading edge.
 for(const x of [.302,.4,.498]){
  const p=(u:number,v:number):Point=>[u,v-.059*u,1.302-.168*u+v*.118]
  const a=p(x,-.121),b=p(x+.068,-.121),c=p(x+.115,-.058),d=p(x+.047,-.058)
  g.tri(a,b,c,ivory);g.tri(a,c,d,ivory)
 }
}

// +X stations in the wing hinge frame. Bands follow the taper, including both edges.
export function wing(parent:T.Group,s:number,outer:boolean){
 const g=new Skin(parent,s)
 if(!outer){pauldron(g);g.bake();return}
 const sections=[[0,.135,.907,-.998],[.166,.134,.89,-.985],[1.37,.096,.678,-.89],
  [1.403,.095,.672,-.887],[1.619,.089,.64,-.872],[2.772,.057,.418,-.788],[2.824,.052,.41,-.766],[3.041,.033,.241,-.639]]
 const rows=sections.map(([x,h,f,b])=>[[.46,1],[-.22,1],[-1,.84],[-1,.19],[-.37,0],[.279,0],[.7,.17],[.72,.21],[1,.56],[.93,.855],[.81,.953]]
  .map(([y,v]):Point=>[x,h*y,b+(f-b)*v]))
 g.join(rows,(b,j)=>{
  if(j===2||j===3)return shadow
  if(j===6||b===0||b===5)return dark
  if(b===3||b<4&&j>=9)return yellow
  if(j===0||j===1||b===2)return dark
  return j===8?olive:j===9?light:dark
 },dark,shadow)
 // A single control surface cut follows the upper wing, plus a reinforced inboard hinge.
 function surface(i:number,t:number):Point{
  const [x,h,f,b]=sections[i]
  return [x,h*(.72+(t-.21)*.8)+.004,b+(f-b)*t]
 }
 for(let j=1;j<5;j++){
  const a=surface(j,.225),b=surface(j,.236),c=surface(j+1,.236),d=surface(j+1,.225)
  g.tri(a,b,c,shadow);g.tri(a,c,d,shadow)
 }
 hull(g,[[-.861,.106,.039,.136,.207],[-.689,.146,.039,.182,.207],
  [-.361,.128,.066,.183,.207],[-.261,.101,.062,.134,.207]],(b,j)=>b===1?gunmetal:dark)
 hull(g,[[-.852,.056,-.095,.101,2.94],[.287,.092,-.123,.112,2.94],[.563,.062,-.069,.063,2.94]],b=>b?yellow:gunmetal,amber)
 // Matching fin silhouettes at both tips, canted outward.
 const fin=new T.Group()
 fin.name='fin'
 fin.position.set(2.865*s,0,0)
 parent.add(fin)
 const tail=new Skin(fin,s)
 tail.loft([[-.044,.089,.56,-.259,0],[.152,.057,.519,-.33,.035],[.906,.042,.226,-.599,.159],
  [1.051,.034,.154,-.647,.181]],(b,j)=>b===2?graphite:j===0||j===1||j===7||j===8?yellow:j===2?olive:dark,steel)
 tail.bake()
 g.bake()
}
