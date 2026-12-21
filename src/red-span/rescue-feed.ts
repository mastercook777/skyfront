import {styleSkip} from '../sortie-skip';
import * as T from 'three';
import {battleAudio} from '../audio';
import {valleyChinese as zh} from '../lifeline-save';
import type {ValleyComms} from './comms';
import type {Director} from '../lifeline-director';
import type {SceneScope} from '../scene-scope';
import {unitMuzzle,updateUnitVisual} from '../unit-art';
import {menuPad} from '../lifeline-pad';

const smooth=T.MathUtils.smoothstep;
const loc=(en:string,cn:string)=>zh?cn:en;
const scripts={
 guns:{
  place:loc('HIGHWATCH   /   RADAR CREW','雷达高地   /   留守班'),
  first:loc('Incoming! Get behind the sandbags!','卧倒！又来了一发！'),
  second:loc('The viaduct’s gone. We’re cut off up here.','高架桥断了。我们下不去了。'),
  impact:[-2.7,.2,-1.4],cut:2.28,end:5.45
 },
 wreck:{
  place:loc('FALLEN WING   /   LIFTER 06','林谷   /   运输六号'),
  first:loc('Armor on the road. They’re closing in!','右翼有人！'),
  second:loc('Keep them off the tail. I’ve got him!','掩护我！快带他离开油箱！'),
  impact:[3.75,.38,1.84],cut:2.15,end:5.65
 }
};
type Site=keyof typeof scripts;

// A short insert in the existing scene. Only actors, scenery and local FX
// advance. No parallel simulation, second canvas, or changes to tactical FOV.
export class RescueFeed {
 readonly camera=new T.PerspectiveCamera(40,2,.075,320);
 private panel=document.createElement('section');
 private fx=new T.Group();
 private shown=new Set<Site>();
 private site?:Site;
 private t=0;
 private fieldTime=0;
 private skip=false;
 private debris:T.Mesh[]=[];
 private tracer:T.Mesh[]=[];
 private shadows:T.Mesh[]=[];
 private streak=new T.Mesh(new T.BoxGeometry(.12,.12,3.4),new T.MeshBasicMaterial({color:0xffdd83}));
 private flare=new T.Mesh(new T.SphereGeometry(.26,9,6),new T.MeshBasicMaterial({color:0xb0ffff}));
 private flash=new T.PointLight(0xff9936,0,10,2);
 private parts:{node:T.Object3D;position:T.Vector3;rotation:T.Euler}[]=[];
 private actors:T.Group[]=[];
 private bars:T.Object3D[]=[];
 private point=new T.Vector3();
 private shots:{start:number;from:T.Vector3;to:T.Vector3}[]=[];
 private enemy?:T.Group;
 get active(){return !!this.site;}
 constructor(scope:SceneScope,scene:T.Scene,private game:HTMLElement,private radio?:ValleyComms){
  this.panel.id='life-insert';this.panel.hidden=true;
  this.panel.innerHTML='<aside><b></b><p></p></aside><button type="button" data-back></button>';
  const btn=this.panel.querySelector('button')!;
  styleSkip(btn,zh,'Skip transmission');btn.onclick=()=>this.dismiss();
  game.append(this.panel);menuPad(scope,this.panel);
  const shade=new T.PlaneGeometry(1,1);
  for(let i=0;i<3;i++){
   const shadow=new T.Mesh(shade,new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    vertexShader:'varying vec2 v; void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){gl_FragColor=vec4(.025,.012,.008,.67*(1.-smoothstep(.02,.48,length(v))));}'
   }));
   shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.65,.97,1);
   this.shadows.push(shadow);this.fx.add(shadow);
  }
  scene.add(this.fx);this.fx.visible=false;this.fx.add(this.flash,this.streak,this.flare);
  const geo=new T.IcosahedronGeometry(1,0),rod=new T.BoxGeometry(1,1,1);
  const sparks=new T.MeshBasicMaterial({color:0xffca64});
  const tracer=new T.MeshBasicMaterial({color:0xff6922});
  const friendly=new T.MeshBasicMaterial({color:0xa8f7ff});
  const puff=new T.IcosahedronGeometry(1,2);
  for(let i=0;i<43;i++){
   const cloud=i<15?new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.FrontSide}):sparks;
   if(i<15)cloud.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vDust;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDust=normalMatrix*normal;');
    shader.fragmentShader='varying vec3 vDust;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 dust=normalize(vDust);float rim=abs(dust.z);
     diffuseColor.a*=smoothstep(.04,.93,rim)*(.88+.12*sin(32.*dust.x+15.*dust.y));
     #include <opaque_fragment>`);
   };
   const mesh=new T.Mesh(i<15?puff:geo,cloud);
   this.fx.add(mesh);this.debris.push(mesh);
  }
  for(let j=0;j<3;j++){
   const m=new T.Mesh(rod,j===2?friendly:tracer);this.fx.add(m);this.tracer.push(m);
  }
 }
 dismiss(){if(this.t>.34)this.skip=true;}
 begin(d:Director){
  const site=d.battle?.beat;
  if((site!=='guns'&&site!=='wreck')||this.shown.has(site)||d.waiting.length!==3)return false;
  this.site=site;this.shown.add(site);
  this.fieldTime=d.elapsed;this.radio?.insert(site,0);
  this.t=0;this.skip=false;this.fx.visible=true;
  this.actors=d.waiting.map(u=>u.root);
  this.enemy=d.battle?.flankContact?.root;
  this.bars=[...d.waiting,...d.threats,...(d.battle?.flankContact?[d.battle.flankContact]:[])]
   .map(u=>u.bar.parent!).filter(o=>o.visible);
  for(const o of this.bars)o.visible=false;
  this.point.copy(this.actors[1].position);
  this.fx.position.copy(this.point);
  this.shots=[];this.parts=[];
  for(const a of this.actors){
   a.traverse(node=>{
    if(node===a||/^(trooper0|arm0[01]|aim0|knee0[01]|leg0[01]|weapon0|helmet)$/.test(node.name))
     this.parts.push({node,position:node.position.clone(),rotation:node.rotation.clone()});
   });
  }
  this.panel.querySelector('b')!.textContent=scripts[site].place;
  this.panel.querySelector('p')!.textContent=this.radio&&site==='wreck'?'':scripts[site].first;
  this.game.dataset.insert=site;this.panel.hidden=false;
  this.panel.querySelector('button')!.focus({preventScroll:true});
  battleAudio.flight(0,false,0);
  battleAudio.listener(this.point.x,this.point.z);
  return true;
 }
 private finish(){
  for(const {node,position,rotation} of this.parts){node.position.copy(position);node.rotation.copy(rotation);}
  for(const o of this.bars)o.visible=true;
  this.bars=[];this.actors=[];this.parts=[];this.enemy=undefined;
  this.radio?.leaveInsert(this.fieldTime);
  this.site=undefined;this.panel.hidden=true;this.fx.visible=false;
  delete this.game.dataset.insert;
  return false;
 }
 advance(dt:number,aspect:number){
  const site=this.site!;
  const script=scripts[site],wreck=site==='wreck',prev=this.t;
  const t=this.t+=dt;
  if(this.skip||t>=script.end)return this.finish();
  const impact=wreck?2.76:1.43,age=t-impact;
  const [x,y,z]=script.impact;
  const cue=(at:number)=>prev<at&&t>=at;
  this.radio?.insert(site,t);
  if(cue(script.cut))this.panel.querySelector('p')!.textContent=this.radio?'':script.second;
  if(!wreck&&cue(.19))battleAudio.play('artillery',this.point,.79);
  if(cue(impact))battleAudio.play('explosion',this.point,.94);
  const cam=this.camera;
  // Continuous wide reconnaissance pass. Hold the blocked route, the
  // rescue pad and the opposing firing line in the same frame.
  const u=smooth(t,0,script.end);
  cam.aspect=aspect;cam.fov=41*Math.max(1,1.62/aspect);cam.updateProjectionMatrix();
  if(wreck){
   cam.position.set(-17+10*u,16-4*u,-15-3*u);cam.lookAt(6,1,5);
  }else{
   cam.position.set(-13+15*u,12.5-3*u,21-4*u);cam.lookAt(2.5,1.2,-1);
  }
  const travel=smooth(t,impact-.82,impact);
  const from=wreck?new T.Vector3(15,1.54,11):new T.Vector3(5,16,25);
  const end=new T.Vector3(x,y,z);
  this.streak.visible=t>=impact-.82&&age<0;
  this.streak.position.lerpVectors(from,end,travel);
  this.streak.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),end.sub(from).normalize());
  if(wreck&&cue(impact-.82))battleAudio.play('shell',this.point,.8);
  const signal=smooth(t,script.end-2.3,script.end-.26);
  this.flare.visible=signal>0;
  this.flare.position.set(.3+signal*1.2,1+signal*7,.8);
  this.flare.scale.setScalar(.85+.22*Math.cos(21*t));
  if(cue(script.end-2.3))battleAudio.play('capture',this.point,.29);
  cam.position.add(this.point);
  const shake=age<0?0:.101*Math.exp(-5*age);
  cam.position.x+=shake*Math.sin(t*86);cam.position.y+=shake*Math.sin(t*65);
  this.flash.position.set(x,y+1,z);this.flash.intensity=age<0?0:240*Math.exp(-7*age);
  this.debris.forEach((m,i)=>{
   const a=age-(i%5)*.019,s=Math.sqrt(Math.max(0,a)),w=i*2.4;
   m.visible=a>0&&a<(i<15?2.6:.89);if(!m.visible)return;
   if(i<15){
    const r=(.77+i%4*.35)*s;
    m.scale.setScalar(r);m.position.set(x+s*Math.cos(w)*1.46+a*.6,y+s*(1+i%6*.67),z+s*Math.sin(w));
    const mat=m.material as T.MeshBasicMaterial;
    mat.opacity=(1-smooth(a,.41,2.6))*.86;
    mat.color.setRGB(.1,.081,.075).lerp(new T.Color(1,.32,.04),1-smooth(a,.05,.52));
   }else{
    m.scale.set(.045,.28,.055);m.rotation.z=w+a*6;m.position.set(x+5*a*Math.cos(w),y+a*(5+i%7-10*a),z+4*a*Math.sin(w));
   }
  });
  // The rear pair crosses behind the covering rifle. Bend hips and knees
  // during the concussion; the last man gets an arm over his partner.
  const contact=this.enemy?.position.clone().sub(this.point)??new T.Vector3(8,0,0);
  for(const [i,root] of this.actors.entries()){
   const run=wreck&&i<2?1-smooth(t,1.15+i*.46,4+i*.43):0;
   const duck=smooth(age,-.2,.1)*(1-smooth(age,.4,1.25));
   const low=Math.max(duck,i===2?.32:i===0?.72:.16);
   root.position.copy(this.point);root.position.x+=1.25*(i-1)+run*(i?.66:1.21);root.position.z+=run*(i?3.06:2.67);
   this.shadows[i].position.copy(root.position).sub(this.point);this.shadows[i].position.y=.05;
   root.rotation.y=1.56+smooth(run,.01,.28)*1.62;
   updateUnitVisual(root,dt);
   const soldier=root.getObjectByName('trooper0')!;
   const step=Math.sin(13*t+i)*Math.sin(run*Math.PI);
   soldier.position.y=-.25*low+.05*Math.abs(step);
   const torso=root.getObjectByName('aim0')!;
   torso.rotation.x=.19*low+(wreck&&i===0?.27:0);
   torso.rotation.y=i===1&&!wreck?-.89:0;
   for(let k=0;k<2;k++){
    const knee=root.getObjectByName('knee0'+k)!;
    const leg=root.getObjectByName('leg0'+k)!;
    leg.rotation.x=-.88*low+(k?1:-1)*(.32*low+step*.64);
    knee.rotation.x=1.57*low+Math.abs(step)*.39;
   }
   if(wreck&&i<2)root.getObjectByName('arm0'+i)!.rotation.z=(i?1:-1)*1.35*smooth(run,0,.12);
   if(!wreck&&i===1)root.getObjectByName('arm00')!.rotation.x=-1.93*(1-duck);
   const aim=i===2?.79:.92;
   root.getObjectByName('weapon0')!.rotation.x=aim;
   if(i===2){
    root.getObjectByName('arm00')!.rotation.x=-1.19;
    root.getObjectByName('arm00')!.rotation.z=.69;
   }
   if(!wreck&&i===1){
    const talk=.5+.5*Math.cos(4*t);
    root.getObjectByName('arm00')!.rotation.z=-.15-.18*talk;
    root.getObjectByName('helmet')!.rotation.y=-.23+.26*talk;
   }
  }
  for(const at of [.19,.39,.76,1.3,1.46,2.54,2.79,3.56,3.79,4.55,4.72,5.05]){
   if(!cue(at))continue;
   const reply=[.76,1.3,2.54,3.56,4.55,5.05].includes(at);
   const to=reply?contact.clone().add(new T.Vector3(0,1,0)):new T.Vector3(2.34,.59,.91*Math.sin(at*11));
   const from=reply?unitMuzzle(this.actors[2],to.clone().add(this.point)).sub(this.point):contact.clone().add(new T.Vector3(0,1,0));
   this.shots[reply?2:Math.round(at*10)%2]={start:t,from,to};
   battleAudio.play(reply?'bullet':'impact',this.point,.57);
  }
  this.tracer.forEach((m,i)=>{
   const shot=this.shots[i];m.visible=!!shot&&t-shot.start<.14;
   if(!m.visible)return;
   const f=(t-shot.start)/.14;
   m.position.lerpVectors(shot.from,shot.to,f);m.scale.set(.078,.078,2.06);
   m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),shot.to.clone().sub(shot.from).normalize());
  });
  return true;
 }
}
