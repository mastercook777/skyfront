import * as T from 'three';
import {LIMIT_X,LIMIT_Z} from './map';
export const boundaryDistance=(x:number,z:number)=>[LIMIT_X+x,LIMIT_X-x,LIMIT_Z+z,LIMIT_Z-z];
export function boundaryOpacity(distance:number){const u=Math.max(0,Math.min(1,1-distance/11));return .18+.40*u*u*(3-2*u);}
// One narrow projected dashed rail per side, coinciding with the movement clamp.
// No vertical barrier, no collision object, no emissive bloom.
export class BattleBoundary{
 readonly root=new T.Group();private readonly mats:T.MeshBasicMaterial[]=[];
 constructor(scene:T.Scene){this.root.name='battle-operation-boundary';this.root.visible=false;scene.add(this.root);
 for(let side=0;side<4;side++){const vertical=side<2,extent=vertical?LIMIT_Z:LIMIT_X,fixed=(side%2===0?-1:1)*(vertical?LIMIT_X:LIMIT_Z),pos:number[]=[];
 const quad=(a:number,b:number,w:number)=>{const p=(v:number,o:number)=>vertical?[fixed+o,.13,v]:[v,.13,fixed+o];const v=[p(a,-w),p(b,-w),p(b,w),p(a,w)];pos.push(...v[0],...v[1],...v[2],...v[0],...v[2],...v[3]);};
 for(let a=-extent;a<extent;a+=3.4)quad(a,Math.min(a+1.7,extent),.055);
 // Stronger short corner brackets rather than a solid glowing rectangle.
 quad(-extent,-extent+2.8,.10);quad(extent-2.8,extent,.10);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));const mat=new T.MeshBasicMaterial({color:0x9bd5db,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});this.mats.push(mat);const mesh=new T.Mesh(g,mat);mesh.renderOrder=2;this.root.add(mesh);}
 }
 update(x:number,z:number,visible:boolean){this.root.visible=visible;if(visible)boundaryDistance(x,z).forEach((d,i)=>this.mats[i].opacity=boundaryOpacity(d));}
}
