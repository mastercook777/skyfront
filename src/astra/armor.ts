import * as T from 'three'
import type {createMech} from '../mech'
import {Skin,white,pearl,blue,navy,azure,red,gold,ink,gunmetal,steel,ice} from './skin'
export type Rig=ReturnType<typeof createMech>

// The lab owns this fresh rig. Replace only direct armor meshes, never a pivot or a nested assembly.
export function strip(node:T.Group,keep:(part:T.Mesh)=>boolean=()=>false){
 for(const part of [...node.children])if(part instanceof T.Mesh&&!keep(part))node.remove(part)
}
function helmet(m:Rig,near:boolean){
 // Keep the paired folding aerials. The ivory stripe is a continuous part of the crown.
 strip(m.head,o=>o.name.startsWith('vanguard-antenna'))
 m.head.scale.set(.766,.846,.831)
 const helm=new Skin(m.head,1,near)
 helm.loft([[-.194,.172,.191,-.03],[-.066,.269,.253,-.077],[.165,.324,.292,-.055],[.326,.328,.314,-.037]],ink,navy)
 helm.loft([[.193,.316,.327,-.019],[.261,.363,.381,-.012],[.406,.329,.343,-.032],[.54,.231,.268,-.055],[.602,.102,.149,-.07]],
 (b,j)=>b===0?navy:j===4||b===3&&(j===0||j===8)?white:b===2&&j===1?azure:blue)
 helm.plate([[-.088,.525],[.088,.525],[.037,.312],[0,.257],[-.037,.312]],.597,.077,white,0,-.69,false,blue)
 helm.loft([[-.178,.064,.061,.288],[-.126,.111,.067,.316],[.021,.164,.078,.342],[.103,.124,.051,.363]],(b,j)=>j===0||j===8?white:pearl)
 helm.plate([[-.053,-.185],[.053,-.185],[.062,-.088],[0,-.065],[-.062,-.088]],.467,.072,navy,0,.37,false,gunmetal)
 for(const s of [-1,1]){
  const f=new Skin(m.head,s,near)
  if(near)f.loft([[-.139,.134,.086,-.188,.111],[.025,.156,.106,-.216,.136],[.242,.162,.144,-.208,.156]],(r,j)=>j===4||j===3?pearl:navy,navy)
  f.hub(.351,.141,-.086,.139)
  f.loft([[.121,.052,.111,-.119,.333],[.265,.085,.149,-.147,.341],[.376,.057,.089,-.213,.34]],(b,j)=>b===0&&j===2?red:blue,azure)
  // Twin slanted optical wells sit below the projecting leading edge.
  f.plate([[.006,.202],[.277,.3],[.272,.141],[.093,.071],[.015,.111]],.429,.143,ink,-.35,0,false,navy)
  f.plate([[.048,.158],[.245,.23],[.211,.16],[.107,.119],[.051,.134]],.436,.025,ice,-.35,0,false,blue)
  f.plate([[0,.186],[.324,.282],[.293,.365],[.054,.316],[0,.29]],.469,.139,blue,-.419,-.112,false,navy)
  f.loft([[-.155,.038,.048,.237,.205],[-.035,.068,.119,.208,.251],[.167,.055,.129,.207,.297],[.242,.045,.117,.137,.313]],(b,j)=>b===2?blue:j===2?pearl:white)
  if(near)f.plate([[.163,.045],[.239,.114],[.204,-.064],[.145,-.118]],.414,.106,pearl,-.409,.05,false,gunmetal)
  f.bake()
 }
 helm.bake()
}

function shoulderPaint(cap:Skin,s:number){
 const stroke=(x:number,y:number,u:number,v:number,w:number,c:number)=>{
  const k=w/(2*Math.hypot(x-u,y-v)),a=(v-y)*k,b=(x-u)*k
  const point=(x:number,y:number):[number,number,number]=>[x*s,y,.397-.181*x*s-.105*y]
  const p=point(x+a,y+b),q=point(u+a,v+b),r=point(u-a,v-b),t=point(x-a,y-b)
  if(s===1){cap.tri(p,q,r,c);cap.tri(p,r,t,c)}
  else {cap.tri(p,r,q,c);cap.tri(p,t,r,c)}
 }
 if(s<0){
  for(const y of [.021,-.048]){
   stroke(-.349,y+.1,-.15,y,.029,white)
   stroke(-.15,y,.049,y+.1,.029,white)
  }
  stroke(-.15,-.045,-.15,.167,.031,white)
 }else{
  const lines=[[0,1,1,1],[1,1,1,.5],[1,.5,1,0],[0,0,1,0],[0,0,0,.5],[0,.5,0,1],[0,.5,1,.5]]
  ;[[0,1,2,3,4,5],[0,1,2],[0,1,6,4,3]].forEach((digit,i)=>{
   for(const id of digit){
    const [a,b,c,d]=lines[id],x=-.045+i*.128
    stroke(x+.079*a,.014+.109*b,x+.079*c,.014+.109*d,.018,blue)
   }
  })
 }
}

export function trunk(m:Rig,near:boolean){
 strip(m.body,o=>o.position.z<-.45)
 strip(m.pelvis,o=>o.position.z<-.45)
 const t=new Skin(m.body,1,near),h=new Skin(m.pelvis,1,near)
 // Sliding abdominal collar and floating breastbone, with a negative space under the rib cage.
 t.loft([[.04,.31,.28,0],[.23,.246,.24,0],[.68,.394,.3,-.03]],gunmetal,ink)
 t.loft([[.185,.26,.255,.035],[.255,.28,.268,.038],[.339,.28,.265,.034]],b=>b?navy:red,navy)
 t.loft([[.323,.268,.26,.02],[.435,.322,.29,.013],[.67,.45,.294,0]],(b,j)=>j===0||j===8?blue:b===1?white:pearl)
 t.loft([[.51,.33,.28,-.06],[.68,.52,.35,-.04],[1.07,.68,.357,-.04],[1.27,.53,.28,-.074]],navy,ink)
 t.loft([[1.15,.35,.3,-.06],[1.32,.3,.25,-.04],[1.36,.255,.205,-.015]],gunmetal,steel)
 t.loft([[1.33,.143,.156,0],[1.59,.136,.139,0]],ink,gunmetal)
 t.loft([[.54,.07,.06,.32],[.76,.174,.135,.345],[1.12,.18,.162,.402],[1.24,.12,.084,.31]],
  (r,j)=>r===2?white:j===0||j===8?blue:navy)
 t.plate([[-.112,1.15],[.112,1.15],[.082,.837],[0,.77],[-.082,.837]],.492,.129,red,0,.12,false,navy)
 h.loft([[-.2,.32,.24,0],[-.024,.49,.32,-.01],[.16,.35,.29,0]],gunmetal,ink)
 h.loft([[-.295,.066,.09,.33],[-.028,.168,.128,.354],[.15,.14,.11,.29]],r=>r?blue:white,pearl)
 h.plate([[-.081,.112],[.081,.112],[.067,.028],[0,-.01],[-.067,.028]],.5,.078,red,0,-.3)
 for(const s of [-1,1]){
  const rib=new Skin(m.body,s,near),hip=new Skin(m.pelvis,s,near)
  rib.loft([[.56,.13,.19,.038,.23,.05],[.79,.255,.232,-.045,.36,.115],[1.09,.265,.238,-.033,.405,.09],[1.22,.206,.24,-.01,.383,.044]],white)
  // Paired swept ducts with a recessed throat and overhanging clavicle.
  rib.plate([[.095,1.14],[.477,1.22],[.667,1.11],[.573,.851],[.211,.653],[.121,.749]],.672,.174,blue,-.34,-.06,true,navy,.078)
  // Same three recognition louvers in both LODs, ahead of the recessed throat
  // but just behind the armor rim. A shallow upward-facing surface reads at battle pitch.
  for(const y of [.86,.934,1.008]){
   const a=.246,b=.475+(y-.86)*.36
   rib.plate([[a,y],[b,y+.062],[b-.013,y+.108],[a+.002,y+.046]],.663,.039,gold,-.34,-.06,false,gunmetal)
  }
  rib.loft([[1.072,.211,.147,.22,.334,.055],[1.167,.32,.24,.221,.381,.095],[1.261,.264,.187,.118,.403,.067],[1.335,.13,.109,.035,.389,.048]],(r,i)=>r===0?pearl:i===2?blue:white)
  // Connect the harness to the pack and flank the stowed central canopy.
  hip.loft([[-.18,.068,.144,0,.533],[-.061,.151,.168,0,.483],[.05,.101,.16,0,.451]],gunmetal,steel)
  if(near)rib.loft([[.18,.139,.126,-.631,.464],[.53,.203,.178,-.688,.463],[1.06,.213,.19,-.675,.46],[1.29,.127,.137,-.613,.456]],(b,j)=>j===4?steel:j===2?navy:gunmetal,navy)
  if(near)rib.loft([[.525,.09,.061,-.875,.46],[.614,.159,.067,-.896,.46],[1.077,.126,.066,-.866,.46],[1.197,.073,.046,-.813,.46]],(b,j)=>b===0?gunmetal:j===4?blue:navy,steel)
  rib.bake();hip.bake()
 }
 t.bake();h.bake()
}

function gauntlet(hand:T.Group,s:number){
 strip(hand)
 const g=new Skin(hand,s,false)
 g.loft([[-.284,.122,.105,-.031],[-.176,.178,.139,-.017],[-.043,.158,.125,-.014],[.026,.11,.102,0]],ink,gunmetal)
 g.loft([[-.192,.035,.089,0,.166],[-.081,.047,.126,.012,.164],[.002,.028,.084,0,.138]],(b,j)=>j===2?pearl:gunmetal,steel)
 // Staggered knuckles roll back into the palm. Keep the bore of the grip on the wrist axis.
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.083,y=-.319+.009*j*j
  g.loft([[y,.031,.046,.041,x],[y+.052,.039,.082,.099,x],[-.164,.038,.063,.114,x],[-.112,.029,.048,.077,x]],(b,j)=>b===1&&j!==4?gunmetal:ink,steel)
 }
 g.loft([[-.235,.043,.054,.106,-.113],[-.144,.067,.076,.122,-.164],[-.048,.046,.067,.048,-.143]],gunmetal,steel)
 g.bake()
}

export function arm(m:Rig,i:number,s:number,near:boolean){
 const a=m.arms[i],e=m.elbows[i]
 strip(a);strip(e,o=>o.position.x===-.26)
 const cap=new Skin(a,s,near),sleeve=new Skin(e,s,near)
 cap.loft([[-.8,.13,.14,0,.09],[-.3,.162,.182,0,.09],[.12,.241,.22,0,.014]],gunmetal,steel)
 cap.loft([[-.706,.146,.162,0,.085],[-.577,.181,.204,0,.09],[-.29,.197,.208,0,.085],[-.241,.15,.18,0,.077]],(b,j)=>b===0||j===3?pearl:white)
 // Shoulder spar widens outboard, then sweeps back toward the folded wing.
 cap.loft([[-.266,.196,.224,.014,.037,-.043],[-.157,.352,.311,.008,.112,-.076],[.023,.433,.375,-.047,.159,-.04],[.256,.45,.344,-.098,.18,.069],[.39,.313,.242,-.129,.137,.037]],
 (b,j)=>b===0?gunmetal:b===1?j===2?red:pearl:b===3?white:j>1&&j<6?blue:white)
 cap.plate([[-.215,.172],[-.123,.218],[.353,.213],[.48,.17],[.463,-.082],[.32,-.18],[-.157,-.128]],.393,.204,s<0?blue:white,-.181,-.105,false,pearl)
 cap.plate([[-.198,.235],[-.071,.325],[.341,.332],[.465,.199],[.294,.201],[-.127,.208]],.395,.169,white,-.181,-.105,false,pearl)
 cap.plate([[.366,.259],[.562,.392],[.685,-.194],[.563,-.146],[.417,.023]],.394,.43,blue,-.206,.023,false,navy)
 shoulderPaint(cap,s)
 cap.loft([[.228,.197,.241,-.085,.145],[.366,.212,.257,-.089,.145],[.448,.163,.192,-.09,.141]],(b,j)=>b===1?gunmetal:j===2?blue:white,ink)
 if(near){
  // Outer shoulder lip turns into a folded channel, leaving a visible shadow break.
  cap.plate([[.446,.249],[.536,.308],[.619,-.088],[.554,-.067]],.414,.055,navy,-.206,.023,true,azure)
  cap.plate([[.535,.065],[.564,.083],[.588,-.038],[.556,-.024]],.401,.03,red,-.206,.023,false,navy)
 }
 cap.bake()
 sleeve.hub(.167,0,0,.161,10)
 sleeve.loft([[-.85,.126,.127,0],[-.163,.143,.156,0],[0,.129,.133,0]],ink,steel)
 sleeve.loft([[-.72,.167,.166,.031],[-.64,.189,.202,.04],[-.333,.233,.251,.014],[-.168,.16,.2,-.051,-.015,.06]],(b,j)=>b===0?red:j===2?pearl:white,pearl)
 sleeve.loft([[-.627,.041,.094,.016,.162],[-.45,.08,.195,-.02,.192],[-.22,.101,.258,-.053,.185],[.024,.036,.08,-.175,.149]],(b,j)=>j===2&&b===1?navy:blue,azure)
 if(near){
  sleeve.plate([[-.088,-.562],[-.154,-.32],[-.087,-.212],[.086,-.213],[.144,-.316],[.072,-.551]],.301,.128,white,-.1,.065,false,steel)
  sleeve.plate([[-.071,-.491],[.062,-.491],[.051,-.527],[-.066,-.527]],.313,.029,navy,-.1,.065,false,pearl)
 }
 sleeve.bake()
}

function leg(m:Rig,i:number,s:number,near:boolean){
 const l=m.legs[i],k=m.knees[i],f=m.feet[i]
 strip(l);strip(k,o=>o.position.z===-.31);strip(f)
 const thigh=new Skin(l,s,near),shin=new Skin(k,s,near),foot=new Skin(f,s,near)
 thigh.loft([[-1.16,.134,.135,0],[-.64,.193,.219,-.052],[-.116,.25,.21,0],[.027,.171,.17,0]],gunmetal,ink)
 thigh.loft([[-.941,.159,.176,.015,0,-.046],[-.822,.21,.245,.028,0,-.064],[-.458,.261,.288,.026,.001,-.018],[-.216,.222,.236,.001]],(b,j)=>b===0?pearl:j===3?steel:j===2?blue:white)
 // The skirt follows femur flexion, with the hinge tucked under the waist belt.
 thigh.loft([[-.341,.144,.068,.322,-.033,.046],[-.29,.171,.091,.308,-.041,.037],[.039,.139,.097,.274,-.086,.02],[.104,.111,.094,.218,-.094]],(b,j)=>b===0?pearl:j===2?blue:white)
 thigh.loft([[-.315,.092,.191,-.049,.235],[-.154,.114,.223,-.038,.201],[.077,.085,.176,-.016,.132]],(b,j)=>j===2?blue:white)
 if(near){
  thigh.loft([[-.842,.101,.067,-.162],[-.653,.139,.08,-.211],[-.314,.139,.086,-.216]],(b,j)=>j===4?steel:gunmetal,ink)
  thigh.plate([[-.11,-.737],[-.143,-.467],[-.096,-.418],[.142,-.48],[.129,-.752],[.064,-.803]],.413,.114,white,-.022,.132,false,pearl)
 }
 thigh.bake()
 shin.hub(.212,.008,0,.196)
 shin.loft([[-1.895,.129,.158,0],[-1.49,.192,.203,-.051],[-.57,.247,.253,-.058],[-.15,.14,.19,-.033],[.026,.137,.161,0]],gunmetal,ink)
 shin.loft([[-.428,.065,.073,.317],[-.12,.201,.134,.271],[.068,.185,.124,.288],[.223,.135,.061,.196]],(b,j)=>b===0?navy:j===2||j===6?pearl:white)
 shin.loft([[-1.607,.194,.234,-.005,.018,.033],[-1.303,.228,.294,-.041,.025,.06],[-.797,.341,.381,-.084,.04,.042],[-.527,.31,.351,-.062,.026,.012],[-.324,.194,.223,-.027,.008,-.042]],
 (b,j)=>j===2||j===3?blue:j===4?gunmetal:b===0?pearl:white)
 shin.loft([[-1.709,.059,.043,.229],[-1.545,.145,.098,.231],[-.916,.202,.151,.265],[-.61,.216,.129,.243],[-.446,.158,.116,.208]],(b,j)=>b===0?blue:j===2||j===6?steel:j===1||j===7?pearl:white)
 shin.loft([[-1.458,.042,.116,-.024,.236],[-.925,.102,.253,-.023,.32],[-.734,.091,.259,-.014,.321],[-.658,.089,.25,-.014,.311],[-.512,.059,.204,-.038,.299]],(b,j)=>b===2?red:b===3||j===0?white:blue)
 shin.plate([[-.147,.06],[-.084,.153],[.084,.153],[.147,.06],[.091,-.157],[0,-.249],[-.091,-.157]],.446,.126,white,0,.139,false,pearl)
 if(near)shin.plate([[-.085,-1.101],[.085,-1.101],[.059,-1.452],[0,-1.52],[-.059,-1.452]],.592,.071,navy,0,.148,true,steel)
 if(near)for(const y of [-1.23,-1.302,-1.374])shin.plate([[-.034,y],[.034,y],[.031,y+.027],[-.031,y+.027]],.571,.036,gold,0,.148,false,gunmetal)
 shin.loft([[-1.767,.219,.222,.019,.013,.036],[-1.714,.24,.253,.025,.013,.029],[-1.451,.196,.196,0,.012,.04]],b=>b?white:blue,pearl)
 shin.loft([[-.633,.149,.133,.08],[-.443,.164,.213,.058],[-.213,.139,.174,.018]],(b,j)=>b===0?navy:steel,gunmetal)
 // One long shin ridge below the kneecap. The opening is set into its lower third.
 shin.bake()
 if(near)foot.hub(.211,.091,-.028,.144,10)
 foot.loft([[-.22,.245,.516,.182],[-.158,.277,.574,.184],[-.094,.263,.554,.175]],b=>b?gunmetal:ink,steel,ink)
 foot.loft([[-.112,.269,.554,.182],[-.018,.279,.551,.177],[.067,.25,.485,.137],[.155,.176,.282,.045]],(b,j)=>b===0?navy:j===2&&b===1?red:blue,azure)
 foot.loft([[.048,.207,.25,.236],[.141,.231,.217,.19],[.297,.169,.13,.126]],b=>b?white:pearl)
 foot.loft([[.137,.213,.123,.233],[.216,.254,.118,.209],[.313,.199,.087,.151]],b=>b?white:pearl)
 foot.bake()
}

export function refit(m:Rig,near=true){
 trunk(m,near)
 helmet(m,near)
 for(const i of [0,1]){
  const s=i===0?-1:1
  arm(m,i,s,near)
  leg(m,i,s,near)
  if(near)gauntlet(m.hands[i],s)
 }
 return m
}
