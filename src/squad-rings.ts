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
uniform float opacity;
varying vec2 vLocal;
void main(){
 float r=length(vLocal)*1.25;
 float aa=max(fwidth(r)*0.55,0.008);
 float edge=1.0-smoothstep(0.071-aa,0.071+aa,abs(r-1.0));
 float soft=0.42*(1.0-smoothstep(0.0,0.24,abs(r-0.98)));
 gl_FragColor=vec4(tint,opacity*max(edge,soft));
 #include <colorspace_fragment>
}`;

// One shared breath per squad. Land bright, then settle into the loop.
export function squadOpacity(seconds:number){
 const age=SQUAD_SECONDS-seconds;
 const breath=.51+.17*Math.cos(age*Math.PI/1.1);
 const landing=1-T.MathUtils.smoothstep(age,0,.65);
 return (breath+.14*landing)*T.MathUtils.smoothstep(seconds,0,.8);
}

export function squadRings(scene:T.Scene,enemy:boolean){
 const geometry=new T.PlaneGeometry(2,2);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader,fragmentShader,
  uniforms:{tint:{value:new T.Color(enemy?0xffa565:0x54deff)},opacity:{value:0}}
 });
 const rings=Array.from({length:3},()=>{
  const ring=new T.Mesh(geometry,material);
  ring.name=enemy?'orange-squad-ring':'blue-squad-ring';
  ring.rotation.x=-Math.PI/2;ring.renderOrder=8;ring.visible=false;scene.add(ring);
  return ring;
 });
 return {
  update(units:readonly Troop[],seconds:number){
   material.uniforms.opacity.value=squadOpacity(seconds);
   let n=0;
   if(seconds>0)for(const u of units){
    // A culled model can still hold its last visible position or a pooled transform.
    if(!u.squad||u.hp<=0||u.carried||u.fall>0||!u.root.visible)continue;
    const p=u.root.position,ring=rings[n++];
    ring.position.set(p.x,.54,p.z);
    ring.scale.setScalar(1.25*(unitFootprint[u.card.id]+.80));
    ring.visible=true;
    if(n===rings.length)break;
   }
   for(;n<rings.length;n++)rings[n].visible=false;
  },
  dispose(){scene.remove(...rings);geometry.dispose();material.dispose();}
 };
}
