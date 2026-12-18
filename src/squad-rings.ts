import * as T from 'three';
import {SQUAD_SECONDS,type SquadState} from './squad';
import {unitFootprint} from './unit-scale';
import type {Card} from './army';

// Three shared ground markers per pilot. Animate on match time so a pause,
// camera change or a late render cannot restart the activation pulse.
type Troop=SquadState&{root:T.Group;card:Card;hp:number;fall:number;carried?:boolean};
const vertexShader=`
varying vec2 vLocal;
void main(){
 vLocal=position.xy;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const fragmentShader=`
uniform vec3 tint;
uniform float age;
uniform float fade;
varying vec2 vLocal;
float band(float r,float mid,float halfWidth,float aa){
 return 1.0-smoothstep(halfWidth,halfWidth+aa,abs(r-mid));
}
void main(){
 vec2 p=vLocal*2.1;
 float r=length(p);
 float aa=max(fwidth(r)*0.6,0.012);
 float a=atan(p.y,p.x);
 float beat=0.5+0.5*cos(age*4.5);
 float core=band(r,0.88,0.065,aa);
 float rim=band(r,1.095,0.085,aa)*smoothstep(-0.6,-0.35,cos(3.0*a-1.8*age));
 float marks=band(r,1.07,0.104,aa)*smoothstep(0.90,0.98,cos(3.0*a-1.8*age));
 float glow=0.50*(1.0-smoothstep(0.0,0.39,abs(r-0.9)));
 float start=clamp(age/1.15,0.0,1.0);
 float pulse=band(r,0.55+1.38*(1.0-(1.0-start)*(1.0-start)),0.11,aa)*(1.0-start*start);
 float shade=band(r,0.89,0.17,aa);
 float lit=max(max(core,rim),max(marks,pulse));
 float alpha=max(max(0.76*shade,lit),glow+0.2*(1.0-start)*(1.0-smoothstep(0.4,1.0,r)));
 if(alpha<0.012)discard;
 vec3 color=mix(tint*0.055,tint,max(lit,glow*2.7));
 color=mix(color,vec3(1.0),max(marks,pulse)*0.88+core*(0.11+0.2*beat));
 gl_FragColor=vec4(color,alpha*fade);
 #include <colorspace_fragment>
}`;

export function squadRings(scene:T.Scene,enemy:boolean){
 const geometry=new T.PlaneGeometry(2,2);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader,fragmentShader,
  uniforms:{tint:{value:new T.Color(enemy?0xff671b:0x00ebff)},age:{value:0},fade:{value:1}}
 });
 const rings=Array.from({length:3},()=>{
  const ring=new T.Mesh(geometry,material);
  ring.name=enemy?'orange-squad-ring':'blue-squad-ring';
  ring.rotation.x=-Math.PI/2;ring.renderOrder=8;ring.visible=false;scene.add(ring);
  return ring;
 });
 return {
  update(units:readonly Troop[],seconds:number){
   const age=SQUAD_SECONDS-seconds;
   material.uniforms.age.value=age;
   material.uniforms.fade.value=seconds>2?1:.68+.32*Math.cos(seconds*10);
   let n=0;
   if(seconds>0)for(const u of units){
    if(!u.squad||u.hp<=0||u.carried||u.fall>0)continue;
    const p=u.root.position,ring=rings[n++];
    ring.position.set(p.x,.54,p.z);
    ring.scale.setScalar(2.1*(unitFootprint[u.card.id]+.46));
    ring.visible=true;
    if(n===rings.length)break;
   }
   for(;n<rings.length;n++)rings[n].visible=false;
  },
  dispose(){scene.remove(...rings);geometry.dispose();material.dispose();}
 };
}
