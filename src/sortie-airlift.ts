import * as T from 'three';
import {poseAircraft} from './vehicle';
import {createVanguardAircraft} from './vanguard-production';
import {createUnitModel,type UnitKind} from './unit-art';
import {cargoScale} from './unit-scale';
import {world} from './world';
import {airliftPose,ease} from './sortie-timeline';

// Dedicated cinematic scene. Never mutate the game simulation or the six painted shots.
const kinds:UnitKind[]=['tank','infantry','rocket'];
export class SortieAirlift{
 readonly renderer:T.WebGLRenderer;
 private readonly scene=new T.Scene();
 private readonly camera=new T.PerspectiveCamera(48,16/9,.1,240);
 private readonly plane=createVanguardAircraft();
 private readonly troops=kinds.map(k=>createUnitModel(k));
 private readonly dust:T.Sprite[]=[];
 private readonly shadows:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
 constructor(canvas:HTMLCanvasElement){
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  this.renderer.setSize(1280,720,false);this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.17;
  this.scene.background=new T.Color(0x9db7ca);this.scene.fog=new T.FogExp2(0x9db7ca,.016);
  this.scene.add(new T.HemisphereLight(0xd9ebff,0x776c55,2.0));
  const sun=new T.DirectionalLight(0xffe0b7,3.2);sun.position.set(-24,40,-28);this.scene.add(sun);
  const rim=new T.DirectionalLight(0x98c9ff,1.3);rim.position.set(12,10,22);this.scene.add(rim);
  world(this.scene);this.scene.add(this.plane,...this.troops);
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;
  const g=ctx.createRadialGradient(64,64,2,64,64,63);g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(.42,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  for(let i=0;i<15;i++){const s=new T.Sprite(new T.SpriteMaterial({map:tex,color:0xc7b393,transparent:true,opacity:0,depthWrite:false}));this.scene.add(s);this.dust.push(s);}
  for(let i=0;i<4;i++){const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,color:0x353e37,transparent:true,opacity:.36,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.055;this.scene.add(sh);this.shadows.push(sh);}
 }
 render(progress:number,elapsed:number){
  const a=airliftPose(progress),p=a.progress;
  this.plane.position.set(a.x,a.y,0);this.plane.rotation.set(0,Math.PI/2,-a.bank);
  poseAircraft(this.plane,0,26,elapsed*1000,true);
  this.plane.updateMatrixWorld(true);
  this.troops.forEach((u,i)=>{
   const q=a.units[i],scale=cargoScale(kinds[i]);
   if(q.phase==='carried'){
    u.position.copy(this.plane.localToWorld(new T.Vector3((i-1)*1.1,-1.05,-.55)));
    u.quaternion.copy(this.plane.quaternion);u.scale.setScalar(scale);
   }else{
    u.position.set(q.x,q.y,q.z);u.rotation.set(0,Math.PI/2,0);u.scale.setScalar(scale+(1-scale)*ease(q.fall/.60));
   }
   const sh=this.shadows[i];sh.position.set(u.position.x,.055,u.position.z);
   const w=(1.7+u.scale.x*1.5)*(1+u.position.y*.08);sh.scale.set(w,w*.7,1);
   sh.material.opacity=.42/(1+u.position.y*.33);
  });
  const sh=this.shadows[3];sh.position.set(a.x,.052,0);sh.scale.set(10,7,1);sh.material.opacity=.21;
  this.dust.forEach((s,j)=>{
   const i=Math.floor(j/5),k=j%5,q=a.units[i],d=q.dust,theta=k*2.399+i;
   s.visible=d>0&&d<1;s.position.set(q.landX+Math.cos(theta)*d*(1+k*.38),.18+d*(.7+k*.12),q.z+Math.sin(theta)*d*(1+k*.30));
   s.scale.setScalar(.8+d*(2.8+k*.3));s.material.opacity=.43*Math.sin(Math.PI*d);
  });
  if(p<.52){
   const e=ease(p/.52);this.camera.fov=48;
   this.camera.position.set(a.x+8.8-e*2.7,a.y-2.2+e*.7,-10.8-e*1.6);
   this.camera.lookAt(a.x-.8,a.y-1.5,0);
  }else{
   const e=ease((p-.52)/.48);this.camera.fov=43;
   this.camera.position.set(-18+e*4,3.5+e*.7,-10+e*2);
   this.camera.lookAt(-25+e*5,1.7+e*.35,0);
  }
  this.camera.updateProjectionMatrix();this.renderer.render(this.scene,this.camera);
  return a;
 }
}
