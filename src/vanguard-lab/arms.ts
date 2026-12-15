import type {DisplayKit} from './kit'
import {T,outboard,Skin,type Rig,strip,ink,gunmetal,steel,white,pearl,navy,red,snow,cobalt,shadow,scarlet,paint,stroke,fastener,rear} from './surface'

// The panels are mirrored, the 072 stencil is readable from both directions.
function markings(g:Skin,left:boolean,z:number,dx:number,dy:number,back:boolean){
 if(left){
  // Pilot V2 insignia. White on cobalt, with the same tapered spine,
  // three separated flight feathers and negative space as the helmet.
  const fill=(points:number[][])=>paint(g,points.map(([x,y])=>
   [.038+x+.18*y,.074+y-.18*x]),z,snow,dx,dy)
  fill([[0,.091],[.021,.059],[.015,-.082],[0,-.127],[-.015,-.082],[-.021,.059]])
  for(const side of [-1,1]){
   const feather=(path:number[][])=>fill(path.map(([x,y])=>[x*side,y]))
   feather([[.027,.077],[.19,.155],[.152,.097],[.029,.042]])
   feather([[.029,.028],[.14,.078],[.112,.035],[.028,-.007]])
   feather([[.027,-.02],[.087,.009],[.026,-.074]])
  }
 }else{
  const bars=[[0,1,1,1],[1,1,1,.5],[1,.5,1,0],[0,0,1,0],[0,0,0,.5],[0,.5,0,1],[0,.5,1,.5]]
  ;[[0,1,2,3,4,5],[0,1,2],[0,1,6,4,3]].forEach((digit,i)=>{
   const x=-.125+i*.137
   for(const j of digit){
    const [a,b,c,d]=bars[j]
    const u=(n:number)=>back?.095-n:n
    stroke(g,[u(x+.087*a+.019*b),b*.155-.016],[u(x+.087*c+.019*d),d*.155-.016],.033,z,cobalt,dx,dy)
   }
  })
 }
}
function cover(g:Skin,s:number,back=false){
 const c=s===-1?cobalt:snow,dx=-.145,dy=-.055
 g.plate([[-.317,.215],[-.211,.31],[.176,.344],[.408,.209],[.345,-.082],[-.225,-.225]],.431,.264,c,dx,dy,false,s===-1?navy:pearl)
 g.plate([[-.24,-.157],[.387,-.033],[.396,-.108],[-.199,-.233]],.443,.131,scarlet,dx,dy,false,red)
 markings(g,s===-1,.436,dx,dy,back)
 fastener(g,-.208,.21,.437-.208*dx+.21*dy)
 fastener(g,.296,-.011,.437+.296*dx)
}
export function arms(m:Rig,i:number){
 const s=i?1:-1,a=m.arms[i],e=m.elbows[i]
 a.position.set(.959*s,1.163,-.035)
 strip(a);strip(e)
 const g=new Skin(a,s)
 g.loft([[-.78,.145,.163,0,.089],[-.266,.197,.248,-.006,.088],[.112,.253,.242,-.003]],gunmetal,steel)
 g.loft([[-.68,.137,.156,.018,.088],[-.56,.208,.238,.021,.089],[-.26,.238,.279,.001,.07],[-.178,.164,.185,0,.063]],(b,j)=>b===0?pearl:j===3?steel:white)
 g.loft([[-.21,.191,.21,0,.02],[-.106,.378,.281,0,.099],[.115,.38,.294,0,.081],[.231,.373,.25,0,.067],[.342,.221,.206,-.022,.042]],(b,j)=>b===0?shadow:j===2?navy:s===-1?cobalt:white,s===-1?cobalt:white)
 g.loft([[-.171,.193,.328,0,.178],[-.084,.316,.364,0,.139],[.122,.316,.363,0,.107],[.235,.243,.334,0,.091],[.293,.192,.303,0,.085]],(b,j)=>b===0?shadow:s===-1?cobalt:white,s===-1?cobalt:white)
 cover(g,s)
 // A swept outer edge with a dark stepped opening. The tunnel faces
 // diagonally outboard, rather than a decal painted on the shoulder.
 const side=outboard(a,s)
 const intake=[[-.352,-.002],[-.263,.235],[.188,.213],[.296,-.034],[.171,-.181],[-.269,-.184]]
 side.plate(intake,.50,.265,s===-1?cobalt:white,.362,-.205,false,navy)
 side.plate(intake,.628,.17,scarlet,.362,-.205,true,red,.074)
 side.bake()
 g.loft([[.264,.225,.23,-.099,.092],[.305,.231,.24,-.111,.093],[.342,.171,.184,-.103,.085]],shadow,gunmetal)
 g.bake()
 const back=new Skin(rear(a),-s)
 cover(back,s,true)
 back.bake()
 const rack=m.missileRacks[i]
 rack.position.set(s*.079,.365,-.125)
 rack.rotation.set(-.015,0,-s*.284)
 const f=new Skin(e,s)
 const outer=outboard(e,s)
 f.hub(.14,0,0,.144)
 f.loft([[-.822,.129,.138,0],[-.29,.173,.14,0],[-.102,.17,.173,.01],[.068,.157,.147,.01]],ink,steel)
 f.loft([[-.738,.211,.221,.019],[-.649,.218,.242,.022],[-.369,.268,.308,.023],[-.219,.251,.279,-.024],[-.104,.157,.148,-.008]],(b,j)=>b===0?red:b===1&&j<2?cobalt:j===3?pearl:white,pearl)
 f.loft([[-.752,.213,.224,.023],[-.717,.23,.249,.024],[-.63,.222,.239,.024]],b=>b===0?red:scarlet,red)
 f.plate([[-.124,-.264],[-.055,-.117],[.122,-.188],[.196,-.337],[.117,-.459],[-.144,-.403]],.286,.127,white,-.09,.034,false,pearl)
 f.plate([[.029,-.628],[.201,-.587],[.211,-.268],[.113,-.191],[.065,-.314]],.276,.142,cobalt,-.12,.002,false,navy)
 outer.plate([[-.278,-.42],[-.16,-.146],[.061,-.079],[.218,-.206],[.229,-.41],[.106,-.488],[-.079,-.441]],.29,.129,white,0,.028,false,pearl)
 outer.plate([[-.142,-.41],[-.124,-.192],[.014,-.213],[.008,-.423]],.305,.05,navy,0,.028,true,navy,.025)
 stroke(outer,[-.069,-.375],[-.059,-.241],.077,.302,0xffb823,0,.028)
 outer.bake()
 f.bake()
}

// Closed inspection hands share the wrist pivot with the production grips.
export function closedHand(hand:T.Group,s:number){
 const original=hand.children.filter(o=>o instanceof T.Mesh||o.name==='pod-hand')
 const fist=new T.Group()
 hand.add(fist)
 const g=new Skin(fist,s)
 const slate=0x374c78,knuckle=0x263963
 g.loft([[-.252,.115,.131,.018],[-.189,.144,.155,.021],[-.069,.124,.145,.014],[.032,.092,.11,0]],shadow,gunmetal)
 g.loft([[-.247,.058,.14,.02,.089],[-.214,.069,.161,.023,.09],[-.047,.061,.153,.017,.083],[-.012,.039,.117,.011,.075]],(b,j)=>j===2?slate:knuckle,slate)
 for(let j=0;j<4;j++){
  const z=.145-.085*j,y=-.322+Math.abs(1-j)*.015
  g.loft([[y,.065,.036,z,.013],[y+.042,.112,.042,z,.016],[y+.098,.117,.041,z,.021],[-.18,.085,.039,z,.009]],(b,j)=>b===0?shadow:j===2?slate:knuckle,slate,shadow)
  g.loft([[y+.019,.042,.036,z,-.07],[y+.081,.059,.041,z,-.084],[-.15,.038,.035,z,-.067]],knuckle,shadow)
 }
 g.loft([[-.238,.042,.068,.096,-.119],[-.187,.058,.086,.126,-.115],[-.111,.069,.063,.154,-.075],[-.056,.059,.043,.131,-.034]],(b,j)=>b===0?knuckle:j===6?shadow:slate,knuckle)
 g.bake()
 fist.scale.setScalar(1.17)
 return (kit:DisplayKit)=>{
  for(const o of original)o.visible=kit==='rifle'&&s===1
  fist.visible=s===-1||kit==='empty'
 }
}
