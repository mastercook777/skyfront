import * as T from 'three'
import {Skin, type Point, olive, shadow, graphite, black, ivory, steel, gunmetal, ink,
 yellow, amber, red, block, hull, turn, circle} from './skin'

// The casing and feed stay rigid; only the six-barrel rotor and its collars spin.
export function gatling(parent:T.Group,s:number,near:boolean){
 const casing=new Skin(parent,s,near)
 let g=casing
 hull(g,[[-.665,.163,-.178,.173],[-.532,.245,-.252,.234],[.117,.264,-.246,.241],[.351,.214,-.219,.184]],
  (b,j)=>j===3||j===5?gunmetal:b===0?ink:graphite,gunmetal)
 block(g,0,.244,.112,.181,.041,.253,gunmetal)
 block(g,0,.293,.057,.136,.018,.187,steel)
 for(const z of [-.332,-.045,.189])block(g,0,.153,z,.268,.052,.039,gunmetal)
 block(g,.218,.029,.183,.077,.162,.61,gunmetal)
 block(g,.282,.034,.032,.028,.113,.254,shadow)
 block(g,.301,.034,-.014,.019,.076,.096,yellow)
 for(const z of [-.222,.245])block(g,0,.314,z,.094,.109,.086,gunmetal)
 block(g,0,.422,.231,.053,.045,.487,graphite)
 block(g,0,.418,.294,.091,.062,.087,steel)
 turn(g,0,0,[[.255,.269],[.342,.293],[.422,.283],[.453,.24]],b=>[graphite,gunmetal,steel][b],black,16)
 const rotor=new T.Group();rotor.name='gatling-rotor';parent.add(rotor)
 g=new Skin(rotor,s,near)
 turn(g,0,0,[[.425,.065],[1.409,.062]],graphite,ink,8)
 for(let i=0;i<6;i++){
  const x=.151*Math.sin(i*Math.PI/3),y=.151*Math.cos(i*Math.PI/3)
  turn(g,x,y,[[.44,.074],[1.438,.074],[1.451,.065],[1.451,.048],[1.381,.048]],(b,j)=>b===3?black:b?steel:j%4===0?gunmetal:0x555563,black,near?12:8)
 }
 for(const [z,c] of [[.91,yellow],[1.313,gunmetal]]){
  g.join([[z,.239],[z+.017,.25],[z+.118,.249],[z+.137,.237],[z+.137,.219],[z,.219],[z,.239]]
   .map(([d,r])=>circle(0,0,d,r,16)),b=>[steel,c,steel,gunmetal,ink,gunmetal][b],ink)
 }
 g.bake();g=casing
 hull(g,[[-.58,.132,-.293,.063,.387],[-.48,.16,-.323,.118,.397],[-.083,.164,-.323,.118,.397],[.012,.128,-.284,.045,.397]],
  (b,j)=>b===1&&j===2?gunmetal:graphite,steel)
 block(g,.414,.054,-.259,.179,.034,.102,steel)
 for(const z of [-.066,-.428])block(g,.402,-.111,z,.164,.18,.054,gunmetal)
 block(g,.402,-.14,.04,.112,.11,.055,ink)
 // Curved brass and dark links, spaced by arc length so the loop reads at glancing angles.
 g.bake()
 const belt=new T.Group()
 belt.name='feed-loop'
 parent.add(belt)
 const links=new Skin(belt,s)
 const curve=new T.CatmullRomCurve3([[.4,-.143,.026],[.53,-.422,.066],[.422,-.769,.099],
  [.118,-.839,.151],[-.108,-.523,.088],[-.097,-.189,.065]].map(p=>new T.Vector3(...p)))
 const count=near?29:23
 const path=curve.getSpacedPoints(count)
 links.join(path.map((p,i)=>{
  const u=curve.getTangentAt(i/count),a=new T.Vector3(.2,.01,1).cross(u).normalize(),b=u.clone().cross(a)
  return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y]):Point=>p.clone().addScaledVector(a,x*.023).addScaledVector(b,y*.048).toArray())
 }),graphite,gunmetal)
 for(let i=0;i<count;i++){
  const t=i/(count-1),p=curve.getPointAt(t),u=curve.getTangentAt(t),
   axis=new T.Vector3(.2,.01,1).cross(u).normalize(),v=u.clone().cross(axis)
  const loop=(l:number,r:number)=>Array.from({length:6},(_,j):Point=>{
   const a=j*Math.PI/3
   return p.clone().addScaledVector(v,l).addScaledVector(u,r*Math.cos(a)).addScaledVector(axis,r*Math.sin(a)).toArray()
  })
  links.join([loop(-.104,.024),loop(-.041,.041),loop(.053,.043),loop(.102,.034)],b=>b===1?gunmetal:0xdf9e39,0xffc559,amber)
 }
 links.bake()
 return belt
}

export function rack(parent:T.Group,s:number){
 const g=new Skin(parent,s)
 hull(g,[[-.633,.177,-.242,.079],[-.511,.241,-.26,.209],[.091,.245,-.23,.229],[.151,.236,-.224,.221]],b=>b===1?graphite:gunmetal,black)
 hull(g,[[-.69,.139,-.155,.092],[-.647,.17,-.19,.134],[-.589,.183,-.18,.153]],gunmetal,steel,ink)
 for(const y of [-.082,0,.082])block(g,0,y,-.688,.097,.012,.016,steel)
 hull(g,[[-.518,.149,-.394,-.161],[-.173,.163,-.421,-.174],[-.051,.104,-.342,-.209]],gunmetal,graphite,ink)
 g.hub(.169,-.287,-.267,.096)
 block(g,.207,-.048,.015,.066,.129,.409,olive)
 for(const x of [-.098,.098])for(const y of [-.094,.094]){
  turn(g,x,y,[[.154,.087],[.18,.081],[.183,.066],[.168,.058]],b=>[gunmetal,yellow,amber][b],0xff8104)
  turn(g,x,y,[[.168,.047],[.191,.032]],yellow,0xffe77c,8)
 }
 g.bake()
}
export function rockets(parent:T.Group,s:number){
 const g=new Skin(parent,s,false)
 for(const x of [-.305,0,.305]){
  block(g,x,.162,.449,.046,.107,.927,gunmetal)
  block(g,x,.103,.415,.088,.073,.156,graphite)
  turn(g,x,0,[[-.488,.083],[.141,.087],[.196,.09],[.556,.085],[.6,.085],[.734,.046],[.775,.009]],
   b=>[gunmetal,yellow,ivory,steel,red,red][b],red,10)
  for(const sign of [-1,1])block(g,x+sign*.084,0,-.236,.036,.01,.211,steel)
 }
 g.bake()
}
