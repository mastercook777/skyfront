import * as T from 'three';
import type {LockState} from './special-weapon';
type Target={root:T.Object3D};
// World-space search radius, not a decorative screen-space circle. One reusable
// shader plane, no depth writes or dynamic geometry, subdued tactical projection.
export function createSearchRadar(range:number){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,uniforms:{phase:{value:0},full:{value:0}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vUv;uniform float phase;uniform float full;
 void main(){vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;
 float angle=atan(p.y,p.x);float d=mod(phase-angle+6.2831853,6.2831853);
 float sweep=(1.-smoothstep(0.,1.12,d))*smoothstep(.04,.25,r);
 float lead=(1.-smoothstep(.012,.048,d))*smoothstep(.08,.22,r);
 float outer=smoothstep(.982,.990,r)*(1.-smoothstep(.995,1.,r));
 float inner=(1.-smoothstep(.005,.013,abs(r-.50)))*.32;
 float ticks=step(.89,cos(angle*16.))*smoothstep(.94,.96,r)*(1.-smoothstep(.98,.99,r));
 float alpha=.035*(1.-r*.4)+sweep*.13+lead*.14+outer*.25+inner*.12+ticks*.15;
 vec3 tint=mix(vec3(.32,.82,.86),vec3(.55,.92,.75),full);
 gl_FragColor=vec4(tint,min(.39,alpha));}`});
 const mesh=new T.Mesh(new T.PlaneGeometry(range*2,range*2),m);mesh.name='missile-search-radar';mesh.rotation.x=-Math.PI/2;mesh.visible=false;mesh.renderOrder=1;return mesh;
}
export class LockDisplay<A extends Target>{
 private nodes:HTMLElement[]=[];private assigned=new Map<A,HTMLElement>();private point=new T.Vector3();
 private radar:ReturnType<typeof createSearchRadar>;
 constructor(private host:HTMLElement,scene:T.Scene,range:number){this.radar=createSearchRadar(range);scene.add(this.radar);this.host.dataset.searching='false';}
 range(active:boolean,x:number,z:number,dt:number,full:boolean){
  if(active&&!this.radar.visible)this.radar.material.uniforms.phase.value=0;
  this.radar.visible=active;this.radar.position.set(x,.23,z);
  if(active)this.radar.material.uniforms.phase.value=(this.radar.material.uniforms.phase.value+dt*4.4)%(Math.PI*2);
  this.radar.material.uniforms.full.value=full?1:0;this.host.dataset.searching=String(active);
 }
 update(state:LockState<A>,camera:T.Camera,w:number,h:number){
  const targets=state.active?[...state.locked,...(state.acquiring?[state.acquiring]:[])]:[];
  // Retain the node by target identity, not its index in the locked array.
  // A different target must never inherit a previous target's confirmation.
  const wanted=new Set(targets);
  for(const [target,n] of this.assigned)if(!wanted.has(target)){n.hidden=true;n.dataset.locked='false';this.assigned.delete(target);}
  const used=new Set(this.assigned.values());
  for(const target of targets){
   let n=this.assigned.get(target);
   if(!n){n=this.nodes.find(node=>!used.has(node));
    if(!n){n=document.createElement('div');n.className='missileLockReticle';n.hidden=true;n.innerHTML='<b></b><i></i><small class="lockConfirmation">LOCKED</small>';this.host.append(n);this.nodes.push(n);}
    n.hidden=true;n.dataset.locked='false';this.assigned.set(target,n);used.add(n);
   }
   const locked=state.locked.includes(target),p=this.point.copy(target.root.position);p.y+=1;p.project(camera);
   n.style.transform='translate3d('+((p.x*.5+.5)*w).toFixed(1)+'px,'+((.5-p.y*.5)*h).toFixed(1)+'px,0) translate(-50%,-50%)';
   n.style.setProperty('--lock-progress',String(locked?1:state.progress));
   n.dataset.locked=String(locked);
   n.hidden=p.z< -1||p.z>1||Math.abs(p.x)>.98||Math.abs(p.y)>.98;
  }
 }
 clear(){this.radar.visible=false;this.host.dataset.searching='false';this.assigned.clear();for(const n of this.nodes){n.hidden=true;n.dataset.locked='false';}}
}
