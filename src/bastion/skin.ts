
import * as T from 'three'
import {Skin, type Point, steel, gunmetal, ink} from '../astra/skin'
export {Skin, type Point, steel, gunmetal, ink, ice, red, pearl} from '../astra/skin'

export const olive=0x737c4f, light=0x949966, dark=0x505a3d, shadow=0x333c30,
 yellow=0xffb408, amber=0xc5780d, ivory=0xd5d2be, graphite=0x292936, black=0x0c0c14
export function pivot(parent:T.Group,name:string,x=0,y=0,z=0){
 const o=new T.Group()
 o.name=name
 parent.add(o)
 o.position.set(x,y,z)
 return o
}
type Paint=number|((band:number,side:number)=>number)
type Station=[z:number,w:number,bottom:number,top:number,x?:number]
export function ring([z,w,b,t,x=0]:Station):Point[]{
 return [[-.74,0],[.74,0],[1,.24],[1,.66],[.69,.96],[0,1],[-.69,.96],[-1,.66],[-1,.24]]
  .map(([u,v])=>[x+u*w,b+v*(t-b),z])
}
export function hull(g:Skin,rows:Station[],paint:Paint,front=dark,back=gunmetal){
 g.join(rows.map(ring),paint,front,back)
}
export function circle(x:number,y:number,z:number,r:number,n=12):Point[]{
 return Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n),z])
}
export function turn(g:Skin,x:number,y:number,profile:number[][],paint:Paint,cap=ink,n=12){
 g.join(profile.map(([z,r])=>circle(x,y,z,r,n)),paint,cap,graphite)
}
export function block(g:Skin,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
 hull(g,[[z-d,w,y-h,y+h,x],[z,w,y-h,y+h,x]],c,c,c)
}
// Keep the Astra optic batch. Give only this unit's sensors a green lens
// that stays saturated under the Lab's filmic tone map.
const lens=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
export function finish(g:Skin,group:T.Group){
 g.bake()
 for(const o of group.children){
  if(o instanceof T.Mesh && o.name==='astra-optic'){
   const colors=o.geometry.attributes.color
   o.material=lens
   const p=o.geometry.attributes.position
   for(let i=0;i<colors.count;i++){
    const k=T.MathUtils.clamp(1-Math.abs(p.getX(i))/.21,0,1)
    colors.setXYZ(i,.02+.32*k*k,.69+.31*k,.035+.18*k)
   }
  }
 }
}
export const frame=(b:number,j:number)=>j===1||j===7?steel:b%2?graphite:gunmetal
export const armor=(b:number,j:number)=>j===2||j===6?dark:j===0||j===8?olive:b===0?dark:light

// Mirror at authoring time so both sides share one set of material batches.
export class PairedSkin extends Skin{
 paired=false
 override tri(a:Point,b:Point,c:Point,paint:number){
  super.tri(a,b,c,paint)
  if(this.paired)super.tri([-a[0],a[1],a[2]],[-c[0],c[1],c[2]],[-b[0],b[1],b[2]],paint)
 }
}

// Eight matching corners let the surrounding shell run continuously into the
// mouth. Depth increases toward the viewer. Reversing it builds the inner wall.
export function duct(g:Skin,corners:Point[],at:(x:number,y:number,z:number)=>Point,chest:boolean){
 const loop=(w:number,h:number,z:number):Point[]=>[
  [-.89,-1],[.86,-1],[1,-.79],[1,.79],[.86,1],[-.89,1],[-1,.8],[-1,-.78]
 ].map(([x,y])=>at(x*w,y*h,z))
 const width=chest?.241:.222,height=chest?.165:.143
 const band=(w:number,h:number,z:number)=>loop(width*w,height*h,z)
 g.join([corners,band(1.095,1.13,-.022),band(1.028,1.04,-.024),band(1,1,.003),
  band(.95,.934,.015),band(.798,.703,.015),band(.76,.647,-.018),band(.735,.626,-.117)],
  (b,j)=>{
   if(b===0)return [dark,olive,olive,light,light,olive,olive,dark][j]
   if(b===1)return shadow
   if(!chest)return [gunmetal,steel,dark,graphite,ink][b-2]
   return [amber,0xffcb48,yellow,j===4?0x985000:amber,j===0?0x8a581b:0x382519][b-2]
  },black)
 // Tilted vanes have a lit leading edge, dark return and a gap to the back wall.
 for(const y of chest?[.008]:[-.06,.006,.072]){
  const end=(x:number):Point[]=>[[.009,-.079],[.008,-.039],[-.002,-.033],[-.013,-.038],[-.005,-.079]]
   .map(([h,z])=>at(x,y+h,z))
  g.join([end(-width*.77),end(width*.77)],(_,j)=>[chest?0x9d6a1c:yellow,0xffd253,chest?amber:yellow,0x694118,ink][j],gunmetal)
 }
}
