import {T,Skin,type Rig,strip,ink,gunmetal,steel,white,pearl,navy,red,gold,snow,cobalt,shadow,seam,scarlet,sides,stroke,fastener,rear} from './surface'

export function fuselage(m:Rig){
 strip(m.body)
 strip(m.pelvis)
 const t=new Skin(m.body),h=new Skin(m.pelvis)
 t.loft([[.02,.325,.284,0],[.29,.322,.26,-.012],[.65,.46,.35,-.03],[1.13,.64,.38,-.024],[1.33,.42,.254,-.03]],shadow,gunmetal)
 // Two overlapping abdominal shields, narrower at the belt. Recessed
 // dark returns divide the blue-grey faces from the ivory ribs.
 const slate=0x405585,edge=0x2a406f
 t.loft([[.068,.309,.268,.021],[.194,.371,.309,.015],[.346,.336,.291,.006],[.533,.388,.285,.013]],edge,shadow)
 t.plate([[-.212,.319],[-.152,.365],[.152,.365],[.212,.319],[.17,.127],[0,.093],[-.17,.127]],.395,.101,slate,0,-.104,false,shadow)
 t.plate([[-.247,.608],[.247,.608],[.184,.342],[.132,.308],[-.132,.308],[-.184,.342]],.309,.143,shadow,0,.243,false,ink)
 t.plate([[-.228,.599],[.228,.599],[.166,.362],[.135,.336],[-.135,.336],[-.166,.362]],.33,.065,slate,0,.244,false,edge)
 t.loft([[.101,.349,.289,.046],[.145,.426,.309,.049],[.197,.399,.306,.032]],edge,steel)
 t.loft([[.172,.405,.293,.041],[.191,.416,.301,.039],[.21,.383,.29,.038]],pearl,navy)
 t.loft([[.5,.36,.326,.027],[.76,.61,.391,.008],[1.04,.747,.398,-.012],[1.25,.624,.327,-.01],[1.363,.395,.289,-.045]],(b,j)=>b===0?navy:j===4?gunmetal:cobalt,navy)
 t.loft([[1.219,.4,.27,-.03],[1.318,.391,.251,-.036],[1.386,.27,.225,-.03]],navy,steel)
 for(let i=0;i<4;i++)t.loft([[1.338+.056*i,.172,.171,.018],[1.383+.056*i,.178,.175,.018],[1.394+.056*i,.163,.169,.018]],j=>j?steel:ink,gunmetal)
 t.plate([[-.147,1.12],[0,1.264],[.147,1.12],[.118,.629],[.098,.555],[-.098,.555],[-.118,.629]],.49,.205,navy,0,.103,false,shadow)
 t.loft([[.603,.039,.035,.567],[.731,.054,.064,.551],[1.092,.119,.093,.579],[1.212,.093,.072,.481]],(b,j)=>j===0||j===8?scarlet:red,red,red)
 h.loft([[-.212,.29,.204,.011],[-.09,.484,.312,0],[.048,.456,.305,0],[.18,.355,.284,0]],ink,gunmetal)
 h.loft([[-.36,.079,.089,.33],[-.252,.106,.111,.37],[.038,.168,.125,.358],[.157,.137,.09,.309]],(b,j)=>b===2?navy:j===2||j===6?pearl:white,steel)
 h.plate([[-.119,.142],[.119,.142],[.085,-.063],[-.085,-.063]],.489,.057,shadow,0,-.21)
 h.plate([[-.091,.112],[.091,.112],[.064,-.026],[-.064,-.026]],.509,.036,scarlet,0,-.21,false,red)
 t.loft([[1.25,.289,.199,-.129],[1.428,.312,.22,-.137],[1.459,.293,.198,-.126]],navy,pearl)
 t.bake();h.bake()
 // Give the breastplate its forward projection without moving joints.
 for(const o of m.body.children)if(o instanceof T.Mesh)o.scale.z=1.18
 const back=rear(m.body)
 for(const s of sides){
  const r=new Skin(m.body,s)
  r.plate([[.166,.483],[.296,.532],[.393,.431],[.365,.241],[.232,.197],[.186,.279]],.381,.163,edge,-.30,.032,false,shadow)
  r.plate([[.23,.599],[.456,.68],[.58,.592],[.487,.427],[.241,.452]],.484,.218,shadow,-.40,.051,false,navy)
  r.plate([[.226,.578],[.455,.655],[.55,.588],[.465,.463],[.248,.482]],.515,.214,white,-.40,.046,false,pearl)
  r.loft([[.402,.066,.154,.038,.415],[.518,.127,.224,.082,.447,.056],[.694,.159,.323,.045,.478,.052],[1.117,.139,.258,.01,.525]],(b,j)=>b===0?edge:j===3?gunmetal:white,white)
  // The waist rail sweeps out from the buckle onto the side skirt.
  r.plate([[.11,.176],[.276,.241],[.418,.235],[.508,.154],[.41,.091],[.128,.082]],.419,.112,edge,-.147,0,false,shadow)
  stroke(r,[.127,.183],[.273,.232],.017,.424,snow,-.147)
  stroke(r,[.271,.232],[.414,.226],.017,.424,white,-.147)
  stroke(r,[.411,.226],[.477,.172],.015,.424,pearl,-.147)
  // Recessed side ducts under a continuous white leading edge.
  const slope=-.32
  r.plate([[.085,1.117],[.628,1.253],[.734,1.147],[.645,.79],[.155,.538]],.604,.224,cobalt,slope,.048,false,navy)
  r.plate([[.133,1.05],[.626,1.198],[.579,.874],[.165,.658]],.625,.125,navy,slope,.048,true,shadow,.069)
  for(let j=0;j<3;j++){
   const y=.794+.099*j,x=.534+j*.017
   r.plate([[.208,y],[x,y+.121],[x+.008,y+.163],[.203,y+.046]],.619,.04,gold,slope,.048,false,0x914026)
   stroke(r,[.213,y+.041],[x,y+.158],.007,.623,0xffda78,slope,.048)
  }
  r.plate([[.074,1.21],[.503,1.371],[.665,1.337],[.712,1.228],[.12,1.057]],.594,.24,snow,-.45,.068,false,pearl)
  r.loft([[1.207,.235,.257,.055,.417],[1.354,.194,.26,.032,.445,.035],[1.466,.098,.157,-.067,.421,.012]],(b,j)=>j===2?white:navy,pearl)
  r.loft([[1.29,.11,.189,-.014,.314],[1.404,.094,.213,-.018,.31],[1.498,.069,.168,-.046,.312]],white,pearl)
  r.plate([[.349,1.328],[.37,1.447],[.521,1.45],[.581,1.314]],.242,.105,navy,-.106,0,true,pearl)
  const first=m.body.children.length
  r.bake()
  for(const o of m.body.children.slice(first))o.scale.z=1.18
  // Flank the original packed nose. Keep both auxiliary jets recessed.
  const b=new Skin(back,s)
  b.loft([[.26,.123,.136,.528,.415],[.528,.246,.245,.61,.409],[1.139,.236,.258,.582,.428],[1.327,.155,.182,.551,.384]],(i,j)=>j===2?navy:gunmetal,steel)
  b.plate([[.168,1.34],[.551,1.319],[.724,1.013],[.574,.529],[.162,.512]],.963,.205,0x283957,-.073,0,false,shadow)
  b.plate([[.216,1.209],[.519,1.203],[.589,1.017],[.206,1.02]],.972,.058,gunmetal,-.073,0,true,steel,.024)
  for(let j=0;j<3;j++)stroke(b,[.249,1.065+.047*j],[.512-.015*j,1.065+.047*j],.015,.969,steel,-.073)
  b.plate([[.245,.75],[.537,.757],[.572,.688],[.527,.576],[.242,.576]],.975,.038,shadow,-.073,0,false,seam)
  for(const x of [.289,.49])fastener(b,x,.636,.978-.073*x,.02)
  stroke(b,[.601,.876],[.626,.955],.026,.978,gold,-.073)
  b.bake()
  const port=m.runJets[s===1?1:0].parent!
  port.scale.setScalar(.52);port.position.set(s*.375,.31,-.595);port.rotation.x=-1.31
 }
}
