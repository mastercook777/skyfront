import * as T from 'three'
import {fitHands} from '../astra/hands'
import {shin,thigh} from '../astra/balance'
import {Skin,PairedSkin,duct,type Point, olive, light, dark, shadow, graphite, black, ivory, steel, gunmetal, ink, ice, red,
 yellow, amber, pivot, hull, frame, armor, finish} from './skin'

// Stepped helmet with a sloping brow, swept temple armour and an elevated
// longitudinal crest. The brow's underside frames the eyes in profile too.
function helmet(head:T.Group){
 const g=new PairedSkin(head)
 g.loft([[-.153,.128,.137,-.035],[.002,.146,.137,-.041],[.123,.147,.156,-.044]],gunmetal,ink)
 // Each half-ring starts at the brow and ends at the nape. Set the side
 // return lower than the forehead so the helmet wraps around the jaw.
 function shell(y:number,w:number,fore:number,aft:number,drop:number):Point[]{
  const half:Point[]=[[0,0,1],[.418,.146,.972],[.817,.284,.739],[1,.17,.307],[1,-.333,-.255],
   [.803,-.88,-.787],[.495,-1,-1],[0,-1,-1]]
  const ring=half.concat(half.slice(1,-1).reverse().map(([x,h,z]):Point=>[-x,h,z]))
  return ring.map(([x,h,z])=>[x*w,y+h*drop,(fore+aft)*.5+z*(fore-aft)*.5])
 }
 g.join([shell(.216,.272,.344,-.318,.174),shell(.235,.29,.361,-.332,.165),
  shell(.308,.284,.333,-.338,.127),shell(.43,.258,.213,-.314,.078),
  shell(.516,.182,.074,-.247,.044),shell(.544,.102,.006,-.16,.012)],
  (b,j)=>b===0?shadow:b===1?dark:j===2||j===11?light:j>=4&&j<=9?dark:olive,olive,ink)

 // The forehead block breaks the top silhouette and carries a recessed
 // green sight. Its top ridge runs back to a separate occipital cap.
 const crest=(z:number,y:number,w:number,h:number):Point[]=>[
  [-.72,-1],[.72,-1],[1,-.65],[1,.63],[.73,1],[-.73,1],[-1,.63],[-1,-.65]
 ].map(([u,v])=>[u*w,y+v*h,z-v*.031])
 g.join([crest(-.288,.371,.064,.033),crest(-.166,.476,.083,.061),
  crest(.018,.531,.105,.091),crest(.231,.494,.113,.117),
  crest(.323,.478,.112,.098),crest(.342,.476,.093,.082),
  crest(.346,.474,.071,.052),crest(.319,.474,.063,.044)],
  (b,j)=>b===6?gunmetal:b===5?dark:b===4||j===3||j===5?light:j===0?shadow:j===2||j===6?dark:olive,black,shadow)
 g.plate([[-.048,.453],[.048,.453],[.044,.486],[-.044,.486]],.484,.024,ice,0,-.332,false,shadow)
 g.loft([[.211,.029,.032,.338],[.276,.077,.052,.348],[.355,.093,.062,.321],
  [.423,.083,.048,.292]],(b,j)=>j===0||j===8?olive:j===1||j===7?light:shadow,dark)
 g.loft([[.241,.012,.028,.371],[.302,.054,.043,.379],[.365,.059,.046,.359]],
   (b,j)=>j===0||j===8?dark:shadow,light)
 // The face has three different depths, a dark eye well, projecting mask and chin.
 g.loft([[.019,.123,.132,.105],[.119,.206,.158,.106],[.215,.226,.168,.124],[.308,.219,.156,.12]],black,ink)
 const mask=(y:number,w:number,z:number,d:number):Point[]=>[
  [0,y,z],[w*.54,y,z-.021],[w,y,z-d],[w*.84,y,.183],[-w*.84,y,.183],
  [-w,y,z-d],[-w*.54,y,z-.021]]
 // Cut the two fine dark seams into the mask itself. Their endpoints
 // follow the cheek planes even when seen edge-on.
 const lip=(t:number)=>mask(.052+.079*t,.083+.029*t,.332+.009*t,.064+.013*t)
  .map(([x,y,z],j):Point=>[x,y-(j===1||j===6?.012:0),z])
 g.join([mask(-.004,.057,.302,.043),lip(0),lip(.29),lip(.40),lip(.68),lip(.79),lip(1),
  mask(.158,.075,.333,.053),mask(.183,.023,.319,.026)],
  (b,j)=>j===0||j===6?b===2||b===4?shadow:ivory:j===1||j===5?0xadb2a8:steel,ivory,gunmetal)
 g.loft([[-.049,.025,.025,.308],[-.016,.048,.037,.324],[.041,.049,.036,.333],[.063,.034,.024,.316]],(b,j)=>j===0||j===8?0xc6c7b8:steel,ivory)
 g.paired=true
 // A narrow return across the outer eye corner makes it visible in profile.
 const eye:Point[]=[[.028,.212,.311],[.113,.234,.288],[.17,.249,.263],[.143,.213,.273],[.045,.179,.305]]
 g.tri(eye[0],eye[4],eye[1],ice)
 g.tri(eye[1],eye[4],eye[3],ice)
 g.tri(eye[1],eye[3],eye[2],ice)
 g.loft([[-.048,.034,.089,.14,.132,-.019],[.064,.055,.136,.147,.142,-.037],
  [.161,.072,.127,.153,.167,.016],[.226,.046,.091,.134,.199,.052]],
  (b,j)=>j===0||j===8?dark:j===1?olive:shadow,olive)
 g.loft([[.004,.045,.079,-.065,.219],[.052,.064,.123,-.014,.235],[.186,.061,.143,.009,.241],
  [.243,.041,.103,-.013,.237]],(b,j)=>j===0||j===8?olive:j===2?dark:shadow,olive)
 g.hub(.298,.132,-.013,.086)
 g.loft([[.071,.023,.062,.101,.258],[.128,.034,.064,.11,.264],[.205,.031,.058,.095,.262]],graphite,gunmetal)
 g.loft([[.091,.014,.032,.153,.268],[.129,.019,.036,.156,.272],[.171,.014,.034,.144,.273]],red,graphite)
 // Nest the gold forks under the central brow boss, then sweep the
 // thinner outer tips back. The leading ridges remain visible edge-on.
 g.loft([[.245,.016,.029,.357,.039],[.318,.054,.041,.336,.121],
  [.409,.048,.035,.303,.229],[.51,.033,.027,.25,.315],[.773,.003,.005,.069,.542]],
  (b,j)=>j===2||j===3||j===4?amber:j===1||j===0?0xffcd39:yellow,yellow)
 // Cheek vents and overlapping temple guards make the profile stepped.
 g.loft([[.033,.028,.068,-.119,.239],[.16,.05,.133,-.104,.257],
  [.259,.045,.137,-.073,.249],[.316,.024,.088,-.047,.237]],(b,j)=>j===2?olive:dark,light)
 finish(g,head)
}

export function torso(pelvis:T.Group,body:T.Group,head:T.Group){
 helmet(head)
 const g=new PairedSkin(body)
 // Recess the core behind both intake cavities. A broad swept coaming
 // surrounds the neck and joins the two housings across the sternum.
 g.loft([[.042,.325,.268,0],[.32,.401,.328,0],[.53,.359,.337,.006],
  [.739,.503,.396,.005],[.955,.633,.402,-.017],[1.328,.849,.413,-.084],
  [1.481,.639,.302,-.129]],(b,j)=>b>=4?shadow:frame(b,j),ink)
 // The sternum sits over a two-piece graphite swivel. Leave clearance
 // for the pelvic mounts at the sides of the tapered lower section.
 g.loft([[.134,.421,.351,0],[.326,.444,.365,.008],[.52,.467,.383,.015],
  [.697,.537,.392,.013],[.959,.624,.423,0]],(b,j)=>b===1?ink:graphite,shadow)
 g.loft([[.515,.104,.037,.398],[.636,.227,.083,.403],[.746,.25,.091,.39],[.915,.294,.091,.397],
  [.974,.199,.071,.389]],(b,j)=>b===0?ink:j===0||j===8?0x42444d:graphite,ink)
 g.loft([[1.316,.383,.357,-.052],[1.48,.453,.351,-.031],[1.592,.356,.285,-.047]],dark,ink)
 g.loft([[.815,.099,.152,.396],[.967,.189,.172,.435],[1.298,.262,.192,.482],
  [1.455,.299,.211,.433],[1.527,.204,.147,.356]],(b,j)=>b===0?shadow:j===0||j===8?olive:dark,light)
 // Layered keystone, with a forward ridge and bevelled sides.
 g.loft([[.777,.095,.068,.468],[.871,.147,.091,.504],[1.128,.191,.086,.577],
  [1.336,.227,.084,.621],[1.397,.181,.082,.584]],(b,j)=>j===0||j===8?graphite:shadow,olive)
 g.loft([[.851,.062,.038,.542],[.955,.091,.048,.58],[1.236,.115,.039,.659],[1.29,.114,.036,.68]],
  (b,j)=>j===0||j===8?ivory:steel,gunmetal)
 g.plate([[-.081,1.315],[.081,1.315],[.049,1.21],[-.049,1.21]],.412,.056,graphite,0,.244,false,gunmetal)
 g.paired=true
 const rim:Point[]=[[.253,.948,.549],[.676,.971,.424],[.862,1.108,.359],[.888,1.362,.332],
  [.749,1.509,.369],[.269,1.522,.553],[.164,1.436,.602],[.199,1.104,.563]]
 const shoulder:Point[]=[[.216,.847,.026],[.582,.896,.018],[.826,1.03,-.016],[.889,1.371,-.02],
  [.687,1.56,-.073],[.283,1.537,.002],[.106,1.442,.083],[.136,1.018,.04]]
 const back=shoulder.map(([x,y,z]):Point=>[x*.92,1.27+(y-1.27)*.79,z-.343])
 g.join([back,shoulder,rim],(b,j)=>j===4?light:j===0||j===1?shadow:j===2?dark:olive,shadow,shadow)
 // Loft from the same eight vertices to the inset lip. No separate front panel.
 duct(g,rim,(x,y,z)=>[.502+x*.973+.139*y,1.225+y*.93-.126*x,.605+z-.389*x-.184*y],true)
 // Load-bearing yoke behind the bell and the upper pod.
 hull(g,[[-.523,.146,1.171,1.494,.692],[-.274,.249,1.129,1.636,.702],
  [.093,.223,1.234,1.658,.718],[.177,.181,1.282,1.537,.733]],(b,j)=>j===2||j===7?graphite:j===4||j===5?dark:shadow,gunmetal)
 g.hub(.931,1.331,-.093,.167)
 // Return the green rib panels underneath the chest intakes.
 g.loft([[.595,.059,.14,.188,.434,.053],[.742,.126,.184,.228,.487,.057],
  [.974,.176,.213,.212,.515,.075],[1.108,.187,.19,.214,.575,.055]],
  (b,j)=>j===8||j===0?dark:j===1?olive:shadow,olive)
 // Raised neck guards taper into the shoulder, exposing a dark collar well.
 g.loft([[1.437,.161,.229,-.008,.452],[1.536,.111,.266,-.046,.441,-.028],
  [1.673,.047,.177,-.04,.37,-.02]],(b,j)=>j===0||j===8?yellow:j===1?amber:dark,light)
 // Paired diagonal braces fold back under the ribs. Recess a red insert
 // between each brace and the narrow central pivot.
 g.loft([[.321,.057,.163,.092,.382,.047],[.464,.103,.229,.099,.405,.047],
  [.722,.13,.255,.094,.466,.067],[.899,.127,.257,.069,.537,.038]],
  (b,j)=>j===0||j===8?graphite:j===1||j===2?gunmetal:ink,graphite)
 g.plate([[.092,.524],[.247,.696],[.468,.752],[.395,.436],[.32,.33],[.217,.354]],
  .486,.144,0x40424c,-.211,.072,false,ink)
 g.plate([[.135,.494],[.191,.55],[.296,.369],[.224,.351]],.501,.066,ink,-.211,.072,false,graphite)
 g.plate([[.158,.493],[.189,.519],[.267,.376],[.227,.376]],.504,.033,red,-.211,.072,false,graphite)
 g.bake()
 const p=new PairedSkin(pelvis,1,false)
 p.loft([[-.32,.37,.295,.057],[-.056,.68,.395,0],[.134,.695,.405,0],
  [.262,.582,.392,.009],[.306,.46,.354,.014]],(b,j)=>b===3?gunmetal:j===1||j===7?0x454850:graphite,ink)
 // A broad folded centre guard narrows to a flat shoe. Cut the front
 // corners back so the two recessed yellow surrounds read in profile.
 const guard=(y:number,w:number,z:number,drop:number):Point[]=>[
  [0,y,z],[w*.64,y,z-.016],[w,y-drop,z-.108],[w*.91,y-drop,.306],
  [-w*.91,y-drop,.306],[-w,y-drop,z-.108],[-w*.64,y,z-.016]]
 p.join([guard(-.402,.091,.547,0),guard(-.354,.119,.583,.006),guard(.072,.204,.633,.035),
  guard(.341,.171,.494,.071),guard(.362,.15,.452,.062)],
  (b,j)=>b===0||j===2||j===4?dark:b===3?light:j===1||j===5?0x626c46:olive,light,shadow)
 p.paired=true
 p.plate([[.211,.122],[.284,.094],[.278,-.129],[.19,-.16],[.186,-.084],[.205,.055]],
  .55,.118,yellow,-.115,.021,true,amber,.036)
 p.plate([[.181,.192],[.311,.148],[.304,-.168],[.154,-.212]],.491,.153,graphite,-.1,.03,false,ink)
 // Independent hip saddles carry the front shields and the outboard
 // fairings. Their top edges rise around the swivel, leaving the centre open.
 p.loft([[.024,.179,.191,.201,.491],[.201,.195,.209,.211,.465,.029],
  [.314,.157,.202,.199,.426,.026],[.343,.097,.138,.171,.41,.035]],
  (b,j)=>b===2?gunmetal:j===1||j===2?graphite:ink,gunmetal)
 p.loft([[-.435,.137,.24,-.263,.562,-.03],[-.14,.192,.341,-.172,.624,.06],
  [.186,.143,.306,-.131,.558,.03]],armor,olive)
 p.loft([[-.614,.164,.066,-.371,.381,-.062],[-.124,.277,.137,-.36,.35],
  [.09,.214,.111,-.305,.324]],armor,light)
 p.loft([[-.363,.046,.136,.049,.872,.035],[-.251,.092,.233,.045,.869,.046],
  [-.069,.107,.258,.036,.857,.026],[-.052,.105,.256,.036,.853,.024],
  [.208,.089,.223,.019,.738,-.05],[.275,.058,.147,.019,.689,-.035]],
  (b,j)=>b===2||j===7?dark:j===1?0x646c47:olive,light)
 p.plate([[.582,.317],[.719,.277],[.849,.011],[.659,-.048]],.52,.183,graphite,-.259,-.24,false,ink)
 p.plate([[.632,.276],[.702,.244],[.754,.122],[.68,.151]],.531,.048,red,-.259,-.24,false,graphite)
 // Sweep the outer bevel back over the thigh. The diagonal break is
 // part of the plate surface, with a return lip on its lower edge.
 const skirt=(x:number,y:number,u:number,v:number,z:number):Point[]=>{
  const dx=u-x,dy=v-y
  return [[x,y,z-.063],[x+.19*dx,y+.19*dy,z],[x+.72*dx,y+.72*dy,z-.064],
   [u,v,z-.193],[u-.022,v,z-.345],[x+.021,y,z-.249]]
 }
 const shields=[skirt(.423,-.498,.574,-.428,.67),skirt(.398,-.395,.719,-.27,.649),
  skirt(.338,-.246,.838,-.03,.627),skirt(.332,-.229,.831,-.014,.624),
  skirt(.296,.102,.72,.158,.552),skirt(.344,.259,.623,.293,.456),
  skirt(.361,.276,.606,.306,.423)]
 p.join(shields,
  (b,j)=>j>2||b===2?shadow:b===5?light:j===0?dark:j===2?0x626b45:olive,light,dark)
 // A small ivory stencil sits on the upper panel, above the fold.
 const [a,b,c]=[shields[3][1],shields[4][1],shields[4][2]]
 const mark=(u:number,v:number):Point=>[
  a[0]*v+b[0]*(1-u-v)+c[0]*u,a[1]*v+b[1]*(1-u-v)+c[1]*u,
  a[2]*v+b[2]*(1-u-v)+c[2]*u+.003]
 p.tri(mark(.04,.144),mark(.343,.394),mark(.251,.191),ivory)
 p.tri(mark(.343,.394),mark(.698,.117),mark(.457,.186),ivory)
 p.tri(mark(.247,.144),mark(.441,.144),mark(.344,.036),ivory)
 // Small captive fastener in the top corner of each shield.
 const bolt=(r:number,z:number):Point[]=>Array.from({length:6},(_,i)=>{
  const x=.498+r*Math.cos(i*Math.PI/3),y=.217+r*Math.sin(i*Math.PI/3)
  return [x,y,z-.382*(x-.498)-.51*(y-.217)]
 })
 p.join([bolt(.024,.421),bolt(.024,.463),bolt(.016,.465)],b=>b?dark:shadow,0xaf8654)
 p.bake()
}

export function limb(pelvis:T.Group,body:T.Group,s:number,near:boolean){
 const hip=pivot(pelvis,'hip',s*.436),knee=pivot(hip,'knee',0,-thigh),foot=pivot(knee,'ankle',0,-shin)
 const leg=new Skin(hip,s,near)
 leg.loft([[-1.055,.20,.234,-.02],[-.71,.262,.283,.01],[-.29,.306,.29,0],[-.08,.199,.241,0]],frame,ink)
 leg.loft([[-.894,.194,.25,.012],[-.754,.282,.33,.005],[-.37,.311,.345,.017],[-.231,.238,.276,.012]],
  (b,j)=>j===3||j===5?steel:j===2||j===6?0x9b9b94:ivory,steel)
 leg.plate([[-.166,-.558],[.209,-.612],[.156,-.712],[-.158,-.684]],.361,.103,gunmetal,0,0,false,ink)
 leg.plate([[-.126,-.612],[.163,-.64],[.135,-.666],[-.125,-.646]],.366,.043,steel,0,0,false,ink)
 leg.bake()
 const k=new Skin(knee,s,near)
 k.loft([[-1.907,.224,.26,0],[-1.419,.299,.313,-.04],[-.347,.26,.251,0],[-.08,.208,.211,0]],frame,ink)
 k.hub(.259,0,0,.209)
 k.loft([[-1.521,.272,.341,-.035],[-1.237,.362,.453,-.104],[-.811,.421,.509,-.158,.015,.091],
  [-.567,.345,.434,-.21,.014,.082],[-.349,.255,.317,-.184]],armor,olive)
 k.loft([[-.706,.132,.152,.214],[-.327,.259,.226,.19],[.095,.267,.262,.154],[.319,.146,.162,.104]],armor,light)
 k.plate([[-.135,.047],[.136,.047],[.108,-.437],[0,-.558],[-.108,-.437]],.451,.12,shadow,0,.12,true,gunmetal,.038)
 k.plate([[-.036,-.035],[.036,-.035],[.019,-.409],[-.021,-.347]],.453,.053,yellow,0,.12,false,amber)
 k.plate([[-.222,-.534],[0,-.705],[.247,-.552],[.306,-1.153],[.148,-1.343],[-.244,-1.272]],.423,.248,olive,-.105,.04,false,dark)
 k.plate([[.115,-.73],[.363,-.565],[.47,-.878],[.359,-1.17],[.234,-1.122]],.478,.318,light,-.489,0,false,olive)
 k.plate([[.176,-.853],[.419,-.697],[.445,-.8],[.192,-.966]],.489,.035,yellow,-.489,0,false,amber)
 k.plate([[-.118,-1.263],[.123,-1.263],[.11,-1.02],[-.119,-1.02]],.426,.132,gunmetal,0,0,true,shadow,.05)
 k.loft([[-1.786,.314,.367,-.017,0,.072],[-1.593,.351,.412,.012],[-1.348,.268,.326,.013]],armor,light)
 k.plate([[-.155,-1.596],[.137,-1.596],[.124,-1.846],[-.141,-1.846]],.404,.134,graphite,0,0,false,steel)
 k.loft([[-1.497,.106,.208,-.013,.319],[-1.238,.149,.272,-.024,.344],[-.993,.123,.227,-.036,.327]],armor,olive)
 k.plate([[-.284,-1.478],[-.154,-1.306],[.137,-1.32],[.294,-1.427],[.235,-1.706],[-.221,-1.685]],.451,.215,olive,0,.031,false,dark)
 k.plate([[-.126,-1.698],[.135,-1.683],[.145,-1.875],[-.137,-1.875]],.424,.084,gunmetal,0,0,false,ink)
 k.plate([[-.105,-1.221],[.094,-1.221],[.086,-1.128],[-.089,-1.128]],.422,.07,steel,0,0,false,graphite)
 k.loft([[-.879,.117,.089,.342],[-.696,.196,.097,.359],[-.537,.159,.068,.323]],(b,j)=>j===0||j===8?olive:dark,olive)
 k.plate([[-.059,-1.686],[.053,-1.686],[.044,-1.724],[-.077,-1.724]],.441,.055,yellow,0,0,false,amber)
 k.bake()
 knee.children.filter(c=>c instanceof T.Mesh).forEach(c=>c.scale.x=1.13)
 const f=new Skin(foot,s,near)
 hull(f,[[-.443,.242,-.22,.094],[-.297,.327,-.22,.171],[.243,.343,-.22,.113],[.642,.324,-.22,.022],[.802,.252,-.22,-.078]],(b,j)=>j===0||j===1||j===7?ink:graphite,gunmetal)
 hull(f,[[-.286,.276,-.124,.21],[.027,.324,-.139,.291],[.334,.309,-.12,.154],[.499,.303,-.137,.116],[.671,.277,-.14,.018]],(b,j)=>j===2||j===6?gunmetal:b>=2?yellow:b===1?olive:dark,amber)
 f.hub(.314,.079,-.07,.141)
 hull(f,[[.557,.212,-.183,.031],[.779,.223,-.199,-.028],[.872,.191,-.217,-.083]],(b,j)=>j===4||j===5?gunmetal:graphite,graphite)
 hull(f,[[-.33,.064,-.218,.064,.306],[-.162,.091,-.219,.079,.302],[.028,.084,-.214,-.028,.298]],gunmetal,graphite)
 f.bake()
 foot.scale.set(1.143,1,1.083)
 const arm=pivot(body,'shoulder',1.175*s,1.235),elbow=pivot(arm,'elbow',.05*s,-.789),hand=pivot(elbow,'wrist',0,-.7)
 const a=new Skin(arm,s,near)
 a.loft([[-.866,.148,.184,.019],[-.516,.184,.227,0],[-.197,.221,.242,0],[.12,.24,.27,0]],frame,gunmetal)
 a.loft([[-.597,.182,.198,0],[-.43,.238,.237,0],[-.175,.266,.254,0]],ivory,steel)
 a.hub(.25,0,0,.249)
 a.bake()
 const e=new Skin(elbow,s,near)
 e.hub(.187,0,0,.168)
 e.loft([[-.71,.161,.181,.012],[-.478,.223,.229,0],[-.162,.236,.219,0],[-.056,.132,.155,0]],frame,ink)
 e.loft([[-.584,.198,.239,.012],[-.483,.242,.278,.018],[-.393,.247,.271,.014],[-.155,.228,.234,.017],[-.091,.169,.202,.017]],(b,j)=>b===1?yellow:j===2?dark:olive,light)
 e.loft([[-.54,.045,.083,.145,.124],[-.412,.099,.118,.158,.143],[-.184,.113,.109,.159,.119],[-.114,.068,.077,.13,.122]],(b,j)=>j===0||j===8?light:j===1?olive:dark,olive)
 e.bake()
 elbow.children.filter(c=>c instanceof T.Mesh).forEach(c=>c.scale.x=1.188)
 // Both wrists use the closed Astra palm, mirrored at its mounting point.
 const palm=pivot(hand,'grip')
 fitHands(palm,-1,near)
 palm.scale.set(-s*1.27,1.27,1.27)
 return {hip,knee,foot,arm,elbow,hand}
}
