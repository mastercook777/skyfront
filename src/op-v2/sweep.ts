import * as T from 'three';
import {RAID_HIT} from '../sortie-raid';
import {ease,clamp} from '../sortie-timeline';

const count=40;
const start=-.152,end=.21;
// Pre-sample the actual animation once before playback. Each exposure shows
// the last 90 ms of the tip and heel in world coordinates, even on a seek.
export class Sweep{
 private ribbon:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
 private path:T.Vector3[][]=[];
 constructor(scene:T.Scene){
  const geo=new T.PlaneGeometry(1,1,count,1);
  const material=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
   vertexShader:`varying vec2 st;void main(){
    st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 st;uniform float strength;void main(){
    float tip=st.y;
    float line=smoothstep(.84,.977,tip)*(1.-smoothstep(.977,1.,tip));
    float shaft=smoothstep(.18,.93,tip)*(.36+.41*st.x);
    vec3 cyan=mix(vec3(.04,.58,.99),vec3(.8,1.,1.),line+.23*st.x);
    gl_FragColor=vec4(cyan,strength*smoothstep(.0,.73,st.x)*min(1.,line+shaft));
   }`
  });
  this.ribbon=new T.Mesh(geo,material);this.ribbon.frustumCulled=false;
  this.ribbon.visible=false;scene.add(this.ribbon);
 }
 bake(pose:(t:number)=>T.Object3D){
  for(let i=0;i<=count;i++){
   const blade=pose(RAID_HIT+start+(end-start)*i/count);
   this.path.push([-2.68,-.32].map(y=>blade.localToWorld(new T.Vector3(0,y,0))));
  }
 }
 animate(t:number){
  const a=t-RAID_HIT;
  const weight=ease((a+.11)/.096)*(1-ease((a-.087)/.12));
  this.ribbon.visible=weight>0;
  if(!weight)return;
  this.ribbon.material.uniforms.strength.value=weight;
  const pos=this.ribbon.geometry.getAttribute('position');
  for(let i=0;i<=count;i++){
   const index=clamp((a-.09*(1-i/count)-start)/(end-start))*count;
   const j=Math.min(count-1,Math.floor(index));
   for(let k=0;k<2;k++){
    const u=this.path[j][k],v=this.path[j+1][k],s=index-j;
    pos.setXYZ(k*(count+1)+i,u.x+s*(v.x-u.x),u.y+s*(v.y-u.y),u.z+s*(v.z-u.z));
   }
  }
  pos.needsUpdate=true;
 }
}
