import * as T from 'three';
import {pocket} from './hangar-cradle';
import {deckMaterial} from './hangar-finish';

export const shaft={halfWidth:2.94,back:-1.61,front:2.32,travel:9};
export type DockFrame='vanguard'|'bastion';
// The display rig has no named antenna sockets. Cache the two highest
// vertices of the posed helmet once, before the carriage starts moving.
export function antennaTips(head:T.Group){
 const tips=[new T.Vector3(0,-Infinity,0),new T.Vector3(0,-Infinity,0)];
 const v=new T.Vector3();
 head.updateWorldMatrix(true,true);
 head.traverseVisible(o=>{
  if(!(o instanceof T.Mesh))return;
  const p=o.geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
   const tip=tips[v.x>0?1:0];
   if(v.y>tip.y)tip.copy(v);
  }
 });
 for(const [i,point] of tips.entries()){
  const socket=new T.Object3D();socket.name='astra-antenna-tip-'+(i?1:-1);
  socket.position.copy(head.worldToLocal(point));head.add(socket);
 }
}

export const cycleDuration=4.6;
const riseStart=2.46;
export const liftRiseDuration=1.85;
const lockStart=riseStart+liftRiseDuration;
export function sampleLift(seconds:number){
 // Release, descend, exchange below the sight line, rise and latch.
 const ease=(t:number)=>{const x=T.MathUtils.clamp(t,0,1);return x*x*x*(10+x*(-15+6*x));};
 const down=ease((seconds-.29)/1.85),up=ease((seconds-riseStart)/liftRiseDuration);
 return {y:-shaft.travel*(down-up),exchange:seconds>=2.3,
  phase:seconds<.29?'unlock':seconds<2.14?'down':seconds<riseStart?'exchange':seconds<lockStart?'up':seconds<cycleDuration?'lock':'ready'};
}

// The fixed deck and lift sample a single material at the same world coordinates.
// Cut the receiver as well, so the open shaft cannot catch a floating shadow.
function panels(rectangles:number[][]){
 const positions:number[]=[],uv:number[]=[];
 for(const [left,back,right,front] of rectangles){
  for(const [x,z] of [[left,back],[left,front],[right,back],[right,back],[left,front],[right,front]]){
   positions.push(x,-.012,z);uv.push((x+16)/32,(16-z)/40);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.computeVertexNormals();return geometry;
}
export function createLift(scene:T.Scene,root:T.Group,map:T.Texture,vanguard:T.Group){
 const {halfWidth:w,back,front,travel}=shaft;
 const carriage=new T.Group();carriage.name='frame-carriage';root.add(carriage);
 const receiver=scene.getObjectByName('bay-receiver') as T.Mesh<T.PlaneGeometry,T.ShadowMaterial>;
 receiver.visible=false;
 const finish=deckMaterial(map);
 function surface(parent:T.Group,geometry:T.BufferGeometry){
  const deck=new T.Mesh(geometry,finish);
  const shadow=new T.Mesh(geometry,receiver.material);
  shadow.position.y=.012;shadow.receiveShadow=true;
  parent.add(deck,shadow);
 }
 surface(root,panels([[-16,-24,16,back],[-16,front,16,16],[-16,back,-w,front],[w,back,16,front]]));
 // Cut a real pocket through the elevator skin. The flush follower underneath
 // carries the same track UVs and rises with the trucks before they roll away.
 const {halfWidth:r,back:a,front:b}=pocket;
 surface(carriage,panels([[-w+.022,back+.022,w-.022,a],[-w+.022,b,w-.022,front-.022],
  [-w+.022,a,-r,b],[r,a,w-.022,b]]));
 const sled=new T.Group(),follower=new T.Group();
 sled.name='rail-cradle';follower.name='track-infill';
 carriage.add(sled,follower);
 follower.position.y=-pocket.stroke;
 surface(follower,panels([[-r,a,r,b]]));
 surface(sled,panels([[-1.457,-1.37,-.274,1.63],[.274,-1.37,1.457,1.63]]));
 const centre=(back+front)/2,depth=front-back;
 const steel=new T.MeshBasicMaterial({color:0x111a29}),guide=new T.MeshBasicMaterial({color:0x485566});
 const signals=new T.MeshBasicMaterial({color:0xb7d4da,toneMapped:false});
 const cube=new T.BoxGeometry();
 function part(parent:T.Group,x:number,y:number,z:number,width:number,height:number,length:number,mat:T.Material){
  const piece=new T.Mesh(cube,mat);piece.scale.set(width,height,length);piece.position.set(x,y,z);parent.add(piece);
 }
 part(carriage,0,-.451,centre,2*w-.046,.116,depth-.046,steel);
 part(root,0,-travel-.4,centre,w*2,.3,depth,steel);
 for(const side of [-1,1]){
  part(root,side*(w+.08),-travel/2,centre,.16,travel,depth,steel);
  part(root,0,-travel/2,centre+side*(depth/2+.08),2*w,travel,.16,steel);
  for(const z of [back+.62,front-.62]){
   part(root,side*(w+.078),.003,z,.089,.018,.68,signals);
  }
  for(const y of [-.43,-1.31,-2.19])part(root,side*2.22,y,back+.04,.53,.075,.065,signals);
  for(const x of [1.77,2.67])part(root,side*x,-travel/2,back+.014,.12,travel,.046,guide);
 }
 // Successively deeper sight lines cut the light from the observation deck.
 for(const [height,opacity] of [[-.08,.34],[-.91,.53],[-1.84,.86],[-2.8,1]]){
  const shade=new T.Mesh(new T.PlaneGeometry(2*w,depth),new T.MeshBasicMaterial({color:0x070e1a,transparent:true,opacity,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;shade.position.set(0,height,centre);root.add(shade);
 }
 const origin=vanguard.position.y;
 let bastion:T.Group|undefined;
 let selected:DockFrame='vanguard',target:DockFrame='vanguard',start:number|null=null;
 function position(y:number){
  carriage.position.y=y;
  vanguard.position.y=origin+y;vanguard.visible=selected==='vanguard';
  if(bastion){bastion.position.y=.015+y;bastion.visible=selected==='bastion';}
 }
 return {
  carriage,sled,follower,
  get frame(){return selected;},
  get busy(){return start!==null;},
  get bastion(){return bastion;},
  beginArrival(){
   start=-riseStart;
   position(-travel);
   signals.color.setHex(0xffb740);
  },
  begin(destination:DockFrame,time:number,alternate:T.Group){
   if(start!==null||selected===destination)return;
   if(!bastion){bastion=alternate;bastion.visible=false;scene.add(bastion);}
   start=time;target=destination;
  },
  update(time:number,immediate=false){
   if(start===null)return 'ready';
   const t=immediate?cycleDuration:time-start;
   const {y,exchange,phase}=sampleLift(t);
   if(exchange)selected=target;
   position(y);
   signals.color.setHex(phase==='ready'?0xb7d4da:Math.sin(t*8)>.1?0xffb740:0xa35a21);
   if(phase==='ready')start=null;
   return phase;
  },
  dispose(){
   receiver.visible=true;vanguard.position.y=origin;vanguard.visible=true;bastion?.removeFromParent();
  }
 };
}
