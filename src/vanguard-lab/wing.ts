import {T,Skin,type Rig,strip,ink,pearl,ice,snow,cobalt,scarlet,paint,stroke,rear} from './surface'

// Both skins are painted in the wing's local frame. Neutralize only the
// ground rest angle; the folding motion is still driven by poseVanguardMech.
export function wing(m:Rig,i:number){
 const s=i?1:-1,pivot=m.wings[i]
 strip(pivot)
 pivot.position.set(s*.61,1.013,-.569)
 const panel=new T.Group()
 panel.scale.set(1.30,1.13,1)
 panel.rotation.x=.016
 panel.rotation.z=-s*.26
 panel.rotation.y=s*.153
 pivot.add(panel)
 const path=[[-.166,.133],[.19,.088],[1.293,-1.088],[1.13,-1.411],[-.097,-.803],[-.218,-.63]]
 const hull=new Skin(panel,s,false)
 hull.plate(path,.046,.092,snow,0,0,false,pearl)
 hull.bake()
 for(const face of [1,-1]){
  const g=new Skin(face===1?panel:rear(panel),face*s)
  if(face<0)paint(g,path,.047,snow)
  paint(g,[[.071,.083],[.193,.09],[1.292,-1.089],[1.231,-1.16]],.049,cobalt)
  paint(g,[[.036,-.102],[.086,-.277],[1.092,-1.088]],.05,scarlet)
  paint(g,[[.086,-.277],[.031,-.376],[1.092,-1.088]],.05,0x19396c)
  stroke(g,[.082,-.69],[1.178,-1.253],.007,.051,0x708299)
  stroke(g,[.474,-.877],[.45,-1.066],.007,.052,0x708299)
  paint(g,[[1.182,-.974],[1.293,-1.087],[1.129,-1.414],[1.024,-1.358]],.053,scarlet)
  stroke(g,[1.13,-1.241],[1.18,-1.141],.047,.056,ice)
  for(const x of [.323,.837]){
   const y=-.646-.514*x
   stroke(g,[x,y],[x+.055,y-.028],.019,.053,ink)
  }
  g.bake()
 }
}
