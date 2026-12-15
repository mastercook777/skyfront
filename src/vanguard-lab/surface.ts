import * as T from 'three'
import {Skin,type Point,ink,gunmetal,steel,white,pearl,blue,navy,azure,red,gold,ice} from '../astra/skin'
export {T,Skin,ink,gunmetal,steel,white,pearl,blue,navy,azure,red,gold,ice}
export type {Point}
export {strip,type Rig} from '../astra/armor'
export const snow=0xfafaff, cobalt=0x1649af, shadow=0x15233f, seam=0x475e81, scarlet=0xf0283e
export const sides=[-1,1] as const

// Planar enamel markings share the rigid shell's vertex-color batch.
export function paint(g:Skin,p:number[][],z:number,c:number,dx=0,dy=0){
 const pts=p.map(([x,y]):Point=>[x,y,z+x*dx+y*dy])
 for(let i=2;i<pts.length;i++){
  const [x,y]=pts[0],a=pts[i-1],b=pts[i]
  if((a[0]-x)*(b[1]-y)>(a[1]-y)*(b[0]-x))g.tri(pts[0],a,b,c)
  else g.tri(pts[0],b,a,c)
 }
}
export function stroke(g:Skin,a:number[],b:number[],w:number,z:number,c:number,dx=0,dy=0){
 const [x,y]=a,[u,v]=b,k=w/(2*Math.hypot(x-u,y-v)),h=(y-v)*k,l=(u-x)*k
 paint(g,[[x+h,y+l],[u+h,v+l],[u-h,v-l],[x-h,y-l]],z,c,dx,dy)
}
export function fastener(g:Skin,x:number,y:number,z:number,r=.012){
 for(const [radius,c] of [[r,gunmetal],[r*.59,steel]]){
  paint(g,Array.from({length:8},(_,i)=>[x+radius*Math.cos(i*Math.PI/4),y+radius*Math.sin(i*Math.PI/4)]),z,c)
  z+=.001
 }
}
export function rear(group:T.Group){
 const back=new T.Group()
 back.rotation.y=Math.PI
 group.add(back)
 return back
}

// Local horizontal coordinate goes from the nose towards the back.
export function outboard(group:T.Group,s:number){
 const frame=new T.Group()
 frame.rotation.y=s*Math.PI/2
 group.add(frame)
 return new Skin(frame,s)
}
