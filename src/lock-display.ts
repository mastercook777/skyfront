import * as T from 'three';
import type {LockState} from './special-weapon';
type Target={root:T.Object3D};
export class LockDisplay<A extends Target>{
 private nodes:HTMLElement[]=[];private point=new T.Vector3();
 private ring:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>;
 constructor(private host:HTMLElement,scene:T.Scene,range:number){
  this.ring=new T.Mesh(new T.RingGeometry(range-.055,range+.055,96),new T.MeshBasicMaterial({color:0x8bdce4,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide}));this.ring.rotation.x=-Math.PI/2;this.ring.visible=false;scene.add(this.ring);
 }
 range(active:boolean,x:number,z:number){this.ring.visible=active;this.ring.position.set(x,.16,z);}
 update(state:LockState<A>,camera:T.Camera,w:number,h:number){
  const targets=state.active?[...state.locked,...(state.acquiring?[state.acquiring]:[])]:[];
  while(this.nodes.length<targets.length){const n=document.createElement('div');n.className='missileLockReticle';n.hidden=true;n.innerHTML='<i></i><b></b><span></span>';this.host.append(n);this.nodes.push(n);}
  this.nodes.forEach((n,i)=>{const target=targets[i];if(!target){n.hidden=true;return;}const p=this.point.copy(target.root.position);p.y+=1;p.project(camera);n.hidden=p.z< -1||p.z>1||Math.abs(p.x)>.98||Math.abs(p.y)>.98;if(n.hidden)return;
   const locked=i<state.locked.length;n.dataset.locked=String(locked);n.style.transform='translate3d('+((p.x*.5+.5)*w).toFixed(1)+'px,'+((.5-p.y*.5)*h).toFixed(1)+'px,0) translate(-50%,-50%)';n.style.setProperty('--lock-progress',String(locked?1:state.progress));n.querySelector('span')!.textContent=locked?'LOCK':'ACQ';});
 }
 clear(){this.ring.visible=false;for(const n of this.nodes)n.hidden=true;}
}
