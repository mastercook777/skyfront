import {T,outboard,Skin,type Rig,type Point,strip,ink,steel,white,pearl,navy,gold,ice,snow,cobalt,shadow,scarlet,sides,paint,stroke} from './surface'

// Each row runs from the brow centre, across a temple, to the nape.
// The turned-down central peak and long rear break are part of the shell,
// so the silhouette carries through to profile without a separate visor bar.
const crown:Point[][]=[
 [[0,.105,.49],[.08,.152,.446],[.174,.203,.325],[.24,.256,.157],[.263,.261,0],[.24,.24,-.24],[.164,.209,-.413],[.059,.197,-.49],[0,.196,-.512]],
 [[0,.145,.49],[.079,.185,.44],[.181,.238,.333],[.263,.293,.167],[.29,.302,-.015],[.265,.291,-.233],[.159,.247,-.397],[.063,.223,-.488],[0,.221,-.51]],
 [[0,.246,.468],[.091,.292,.433],[.196,.324,.298],[.252,.363,.166],[.279,.387,-.031],[.249,.371,-.18],[.162,.324,-.302],[.065,.303,-.37],[0,.302,-.392]],
 [[0,.375,.392],[.094,.379,.372],[.179,.413,.275],[.233,.458,.141],[.242,.476,-.044],[.206,.443,-.181],[.127,.405,-.283],[.063,.382,-.323],[0,.38,-.327]],
 [[0,.49,.26],[.087,.486,.251],[.159,.498,.171],[.181,.52,.072],[.18,.526,-.036],[.144,.509,-.146],[.098,.478,-.217],[.055,.466,-.229],[0,.465,-.238]],
 [[0,.559,.062],[.067,.555,.056],[.08,.55,.034],[.091,.548,-.016],[.089,.543,-.072],[.08,.533,-.116],[.071,.52,-.146],[.053,.515,-.162],[0,.515,-.173]]
]
function panels(g:Skin,rows:Point[][],color:(r:number,j:number)=>number){
 for(let i=1;i<rows.length;i++)for(let j=0;j<rows[i].length-1;j++){
  const a=rows[i-1][j],b=rows[i-1][j+1],c=rows[i][j+1],d=rows[i][j]
  const col=color(i-1,j)
  g.tri(a,b,c,col);g.tri(a,c,d,col)
 }
}
export function helmet({head}:Rig){
 strip(head)
 head.scale.set(.994,.868,.91)
 head.position.set(0,1.624,.164)
 const g=new Skin(head)
 g.loft([[-.144,.104,.064,.167],[-.057,.162,.162,.063],[.004,.216,.24,-.028],[.079,.241,.274,-.035],[.23,.25,.279,-.041],[.381,.168,.203,-.031]],shadow,navy)
 g.loft([[-.018,.155,.106,-.128],[.035,.222,.139,-.163],[.154,.258,.154,-.163],[.225,.231,.117,-.136]],(b,j)=>b===0?navy:j===4?cobalt:0x143482,navy)
 // The white stripe is part of the upper two bands. The lens mounts
 // across the seam, flush with the slope of the forehead.
 g.plate([[-.041,.464],[.041,.464],[.035,.365],[0,.349],[-.035,.365]],.813,.057,cobalt,0,-1.118,false,navy)
 paint(g,[[-.033,.456],[.033,.456],[.028,.371],[0,.362],[-.028,.371]],.82,0xffac17,0,-1.118)
 stroke(g,[-.022,.439],[.022,.439],.009,.823,snow,0,-1.118)
 // Blue chin and continuous, diamond-section ivory faceplate.
 g.loft([[-.214,.033,.042,.274],[-.186,.056,.052,.303],[-.097,.042,.04,.343],[-.082,.029,.031,.345]],(_,j)=>j===0||j===8?cobalt:navy,0x3674cc,shadow)
 g.bake()
 for(const s of sides){
  const p=new Skin(head,s)
  // Preserve crisp edges on the brow, but blend normals across the
  // crown. Both halves meet with a vertical normal plane at the centre.
  const shell=new Skin(head,s)
  for(let i=1;i<crown.length;i++)for(let j=0;j<crown[i].length-1;j++){
   const a=crown[i-1][j],b=crown[i-1][j+1],c=crown[i][j+1],d=crown[i][j]
   const col=i===1?0x102d76:j===0&&i>2?snow:cobalt
   shell.tri(a,b,c,col);shell.tri(a,c,d,col)
  }
  const last=crown[5]
  for(let i=0;i<last.length-1;i++){
   shell.tri(last[i],last[i+1],[0,.562,-.017],i===0?snow:cobalt)
   const a=crown[0][i],b=crown[0][i+1]
   p.tri(a,b,[0,.192,-.035],shadow)
  }
  const start=head.children.length
  shell.bake()
  for(const mesh of head.children.slice(start)){
   if(!(mesh instanceof T.Mesh))continue
   const {position,normal}=mesh.geometry.attributes
   const hardRim=6*(crown[0].length-1)
   const average=new Map<string,T.Vector3>()
   const key=(i:number)=>[position.getX(i),position.getY(i),position.getZ(i)].join(',')
   for(let i=hardRim;i<normal.count;i++){
    const k=key(i),n=new T.Vector3().fromBufferAttribute(normal,i)
    average.set(k,n.add(average.get(k)??new T.Vector3()))
   }
   for(let i=hardRim;i<normal.count;i++){
    const n=average.get(key(i))!.clone()
    if(position.getX(i)===0)n.x=0
    n.normalize().lerp(new T.Vector3().fromBufferAttribute(normal,i),.115).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
   }
  }
  // Deep optical well. Follow the leading edge in depth all the way
  // around the temple. A second, smaller cyan facet catches the light.
  p.plate([[0,.136],[.226,.274],[.235,.148],[.142,.039],[.06,.032],[0,.073]],.462,.137,0x061121,-.855,0,false,ink)
  p.plate([[.055,.111],[.182,.189],[.156,.122],[.114,.093],[.072,.083]],.469,.017,ice,-.855,0,false,navy)
  paint(p,[[.077,.112],[.16,.16],[.134,.121],[.09,.098]],.471,0xadffff,-.855)
  // Face and swept cheek are separate surfaces. A dark channel defines
  // the jaw line at three-quarter angles, leaving a single ridge at centre.
  const mask:Point[][]=[
   [[0,-.187,.304],[.048,-.174,.301],[.075,-.154,.28],[.137,-.111,.21]],
   [[0,-.084,.374],[.076,-.081,.345],[.102,-.073,.309],[.16,-.064,.195]],
   [[0,.026,.426],[.084,.01,.366],[.134,.025,.314],[.194,.077,.188]],
   [[0,.089,.435],[.065,.045,.383],[.137,.053,.324],[.204,.139,.193]]]
  panels(p,mask,(_,j)=>j===0?snow:j===1?white:shadow)
  const cheek:Point[][]=[
   [[.078,-.161,.271],[.143,-.122,.179],[.212,-.046,.079],[.187,-.019,-.073]],
   [[.112,-.082,.302],[.182,-.039,.217],[.224,.031,.113],[.217,.01,-.074]],
   [[.139,.046,.312],[.218,.107,.221],[.244,.165,.117],[.229,.144,-.059]],
   [[.214,.14,.272],[.23,.165,.222],[.25,.244,.117],[.244,.222,-.052]]]
  panels(p,cheek,(_,j)=>j===0?snow:j===1?white:navy)
  for(let i=0;i<cheek.length-1;i++)p.tri(cheek[i][0],cheek[i+1][0],[.12,-.039,.157],shadow)
  p.tri([.244,.165,.117],[.217,.14,.272],[.25,.244,.117],cobalt)
  p.tri([.25,.244,.117],[.217,.14,.272],[.263,.261,0],navy)
  // Aft-swept ear fairing with a red inset bezel viewed in local
  // outboard coordinates, and a tapered four-sided ivory antenna.
  const side=outboard(head,s)
  side.plate([[-.107,.038],[.002,.008],[.312,.078],[.494,.206],[.317,.336],[-.066,.263]],.254,.21,cobalt,-.28,.06,false,navy)
  side.plate([[-.064,.051],[.247,.058],[.36,.133],[.15,.117]],.228,.115,0x123478,-.28,.06,false,navy)
  // Temple return meets the optical housing and tucks under the ear.
  side.plate([[-.278,.135],[-.217,.252],[-.04,.277],[-.083,.135]],.26,.063,navy,0,0,false,shadow)
  side.plate([[-.119,.072],[-.066,.278],[.132,.244],[.075,.091],[-.062,.018]],.335,.11,scarlet,-.37,0,true,0xb7233b,.041)
  side.bake()
  // The hub projects the inherited antenna anchors into its inspection frame.
  const tip=head.getObjectByName('astra-antenna-tip-'+s)!
  tip.position.set(s*.422,.864,-.289)
  const blade:Point[][]=[[.228,.283,.055,.043],[.268,.291,.044,.047],[.552,.349,-.117,.03],[.864,.422,-.289,.003]].map(([y,x,z,w])=>
   [[x,y,z+w*1.39],[x+.74*w,y,z-.12*w],[x,y,z-1.46*w],[x-.74*w,y,z]] as Point[])
  p.join(blade,(b,j)=>b===0?scarlet:j===0?snow:j===1?steel:j===2?pearl:white,snow,navy)
  p.bake()
 }
}
