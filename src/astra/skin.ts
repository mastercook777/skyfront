import * as T from 'three'

// Local +Z faces the viewer. Author right-hand sections once, mirror winding on the left.
export type Point=[number,number,number]
type Row=[height:number,halfWidth:number,depth:number,z:number,x?:number,slope?:number]
type Finish=number|((band:number,face:number)=>number)
const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.23})
const alloy=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.48})
const sensor=new T.MeshBasicMaterial({vertexColors:true})
export const white=0xe1e9ee,pearl=0xa4b6c5,blue=0x1955a0,navy=0x153565,
 azure=0x357ecf,red=0xd6273b,gold=0xf5ab40,ink=0x101d2b,gunmetal=0x344456,steel=0x7f94a3,ice=0x35f8ee
const finish=(c:number)=>c===ice?sensor:[gunmetal,steel,ink,gold].includes(c)?alloy:enamel
const section=[[0,1], [.68,.85],[1,.46],[1,-.58],[.64,-1],[-.64,-1],[-1,-.58],[-1,.46],[-.68,.85]]
export class Skin{
 private batches=new Map<T.Material,{position:number[],color:number[]}>()
 constructor(private parent:T.Group,private side=1,private near=true){}
 tri(a:Point,b:Point,c:Point,paint:number){
  const mat=finish(paint)
  if(!this.batches.has(mat))this.batches.set(mat,{position:[],color:[]})
  const data=this.batches.get(mat)!,col=new T.Color(paint)
  for(const [x,y,z] of this.side===1?[a,b,c]:[a,c,b]){
   data.position.push(x*this.side,y,z)
   data.color.push(col.r,col.g,col.b)
  }
 }
 // Join matching loops. Reversing travel in depth creates an intake wall.
 join(rings:Point[][],color:Finish,cap:number,base?:number){
  for(let r=1;r<rings.length;r++){
   const a=rings[r-1],b=rings[r]
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length,c=typeof color==='number'?color:color(r-1,i)
    this.tri(a[i],a[j],b[j],c)
    this.tri(a[i],b[j],b[i],c)
   }
  }
  const top=rings[rings.length-1],bottom=rings[0]
  for(let i=1;i<top.length-1;i++){
   this.tri(top[0],top[i],top[i+1],cap)
   if(base)this.tri(bottom[0],bottom[i+1],bottom[i],base)
  }
 }
 loft(rows:Row[],paint:Finish,cap=white,base=gunmetal){
  const rings=rows.map(([y,w,d,z,x=0,slope=0])=>section.map(([u,v]):Point=>[x+u*w,y+slope*u,z+d*v]))
  // Thin edge breaks along the two end loops, with consistent width on tapered profiles.
  if(!this.near||rows.length<3||rows.every(r=>r[1]<.105)){
   this.join(rings,paint,cap,base)
   return
  }
  const last=rings.length-1
  const trim=(i:number,j:number)=>rings[i].map(([x,y,z],k):Point=>{
   const [u,v,w]=rings[j][k]
   const a=Math.min(.19,.019/Math.hypot(x-u,y-v,z-w))
   return [x+(u-x)*a,y+(v-y)*a,z+(w-z)*a]
  })
  const rim=(i:number)=>rings[i].map(([x,y,z]):Point=>{
   const [,w,d,cz,cx=0]=rows[i]
   return [x+(cx-x)*Math.min(.13,.016/w),y,z+(cz-z)*Math.min(.13,.016/d)]
  })
  const profile=[rim(0),trim(0,1),...rings.slice(1,last),trim(last,last-1),rim(last)]
  this.join(profile,(r,j)=>{
   const b=Math.max(0,Math.min(last-1,r-1))
   const c=typeof paint==='number'?paint:paint(b,j)
   return r===0&&c===white?pearl:r===last+1&&c===blue?azure:c
  },cap,base)
 }
 // Biased extrusion of a planar profile, optionally stepping back inside its rim.
 plate(path:number[][],z:number,depth:number,color:number,dx=0,dy=0,inset=false,edge=pearl,mouthRecess?:number){
  let area=0
  path.forEach(([x,y],i)=>{const q=path[(i+1)%path.length];area+=x*q[1]-y*q[0]})
  const pts=area>0?path:[...path].reverse()
  const cx=pts.reduce((v,p)=>v+p[0],0)/pts.length,cy=pts.reduce((v,p)=>v+p[1],0)/pts.length
  const loop=(scale:number,d:number)=>pts.map(([a,b]):Point=>{
   const x=cx+(a-cx)*scale,y=cy+(b-cy)*scale
   return [x,y,z+d+x*dx+y*dy]
  })
  if(!this.near){
   // A rim and a dark mouth retain the silhouette at combat zoom.
   const loops=[loop(.95,-depth),loop(.96,0)]
   if(inset){loops.push(loop(.73,0));if(mouthRecess!==undefined)loops.push(loop(.68,-mouthRecess))}
   this.join(loops,r=>r===0?edge:color,inset?ink:color)
   return
  }
  const rings=[loop(.95,-depth),loop(1,-depth*.18),loop(.92,0)]
  if(inset)rings.push(loop(.76,0),loop(.64,-(mouthRecess??depth*.66)))
  this.join(rings,(r)=>[edge,color,color,gunmetal][r],inset?ink:color,gunmetal)
 }
 // Turn a stepped axial section around the outboard hinge.
 hub(x:number,y:number,z:number,r:number,n=12){
  if(!this.near)n=8
  const profile=this.near?[[x-.22,1],[x,1],[x+.022,.86],[x+.022,.68],[x+.009,.57],[x+.016,.37]]:[[x-.22,1],[x,1],[x+.022,.72]]
  const rings=profile.map(([u,k])=>
   Array.from({length:n},(_,i):Point=>[u,y+Math.cos(i*2*Math.PI/n)*r*k,z+Math.sin(i*2*Math.PI/n)*r*k]))
  this.join(rings,b=>[ink,steel,gunmetal,ink,steel][b],gunmetal,gunmetal)
 }
 // The default is unchanged for humanoid armor; axial aircraft frames supply their local up.
 bake(up:Point=[0,1,0]){
  for(const [material,{position,color}] of this.batches){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(position,3))
   g.setAttribute('color',new T.Float32BufferAttribute(color,3))
   g.computeVertexNormals()
   // Low-cost ambient shading in undercuts and on downward-facing returns.
   const normals=g.attributes.normal
   if(material!==sensor){
    const rgb=g.attributes.color
    for(let i=0;i<normals.count;i++){
     const occlusion=1-.36*Math.max(0,-(normals.getX(i)*up[0]+normals.getY(i)*up[1]+normals.getZ(i)*up[2]))
     rgb.setXYZ(i,rgb.getX(i)*occlusion,rgb.getY(i)*occlusion,rgb.getZ(i)*occlusion)
    }
   }
   const mesh=new T.Mesh(g,material)
   mesh.name='astra-'+(material===enamel?'ceramic':material===alloy?'frame':'optic')
   mesh.castShadow=mesh.receiveShadow=material!==sensor
   this.parent.add(mesh)
  }
  this.batches.clear()
 }
}
