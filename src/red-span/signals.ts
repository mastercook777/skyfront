import * as T from 'three';
import type {Order} from './bearing';
import {groundY} from '../map';

// A single batch per signal. Project the rim onto the surveyed surface so
// sloping pads and the crown of the road do not cut off the lower half.
export function dial(scene:T.Scene){
 const phase={value:0},time={value:0},tint={value:new T.Color()},mode={value:0};
 const geometry=new T.RingGeometry(.46,1.12,80,4);
 const position=geometry.attributes.position;
 const flat=position.array.slice();
 const field=new T.Mesh(geometry,new T.ShaderMaterial({
  uniforms:{phase,time,tint,mode},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   varying vec2 v;
   void main(){
    v=(uv-.5)*2.24;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 v; uniform vec3 tint; uniform float time,phase,mode;
   float band(float x,float t,float w){
    float aa=clamp(fwidth(x)*.63,.002,.05);
    return 1.-smoothstep(w-aa,w+aa,abs(x-t));
   }
   void main(){
    float r=length(v),a=fract(atan(v.x,-v.y)/6.2831853+1.);
    float q=abs(fract(a*4.+.5)-.5);
    float ticks=1.-smoothstep(.14,.16,q);
    float alpha=.51*band(r,.983,.018)+.65*band(r,.953,.041)*ticks;
    float bright=ticks*.38;
    if(mode==1.){
     // A moving column has a small pair of brackets, no false trigger radius.
     alpha=band(r,.91,.064)*(1.-smoothstep(.22,.26,abs(q-.5)));
    }else if(mode==2.){
     // The outer limit stays fixed. The inner fuse shrinks to impact.
     alpha=.87*band(r,.969,.032)+.8*band(r,.86-.37*phase,.036)+.12;
     bright=phase*(.42+.35*sin(time*13.));
    }else{
     float sweep=fract(time*.74);
     alpha+=band(r,.6+.35*sweep,.045)*(1.-sweep)*.63;
     alpha+=band(r,.824,.049)*step(a,phase)*step(.055,fract(a*12.));
     bright+=.4*step(a,phase);
    }
    gl_FragColor=vec4(mix(tint,vec3(1.),bright),min(1.,alpha));
    #include <colorspace_fragment>
   }`
 }));
 field.visible=false;field.frustumCulled=false;scene.add(field);
 let lastX=Infinity,lastZ=Infinity,lastR=0;
 return {hide(){field.visible=false;},show(x:number,z:number,r:number,color:number,t:number,fraction:number,style=0){
  field.visible=true;tint.value.setHex(color);phase.value=fraction;time.value=t;mode.value=style;
  if(lastX===x&&lastZ===z&&lastR===r)return;
  lastX=x;lastZ=z;lastR=r;
  const h=groundY(x,z);
  field.position.set(x,h+(r===3.1 ? .44 : .21),z);
  for(let i=0;i<position.count;i++){
   const u=flat[i*3]*r,v=flat[i*3+1]*r;
   const grade=style===1?0:T.MathUtils.clamp(groundY(x+u,z+v)-h,-.85,.85);
   position.setXYZ(i,u,grade,v);
  }
  position.needsUpdate=true;
 }};
}

export function padSignal(scene:T.Scene){
 const pad=dial(scene);
 const update=({goal:{x,z},mark}:Order,t:number,ready:boolean,loaded:number,capacity:number)=>{
  if(mark==='rescue')pad.show(x,z,3.1,ready?0x27ff9c:0x35f3ba,t,loaded/capacity);
  else if(mark==='home')pad.show(x,z,4.4,ready?0x86ffae:0x47deff,t,ready?1:0);
  else if(mark==='convoy'||mark==='escort')pad.show(x,z,3.1,0x64e6ff,t,0,1);
  else pad.hide();
 };
 return Object.assign(update,{hide:pad.hide});
}
