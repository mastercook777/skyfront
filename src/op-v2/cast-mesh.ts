import * as T from 'three';
import {TITLE_ANCHOR} from '../sortie-timeline';
import {decodeAssetImage,releaseAssetImage} from '../asset-network';
import {blink} from './cast';

// Rig coordinates are the unpadded 760-high masters. Hair sections have
// separate delayed responses but share vertices at every seam. The head,
// headset, capsule and mic boom are rigid all the way down to the chin.
const vertexShader=`
 uniform float clock;
 uniform float wind;
 uniform float rose;
 varying vec2 st;
 float gust(float delay){
  float p=clock-delay;
  return wind*(.52*sin(2.18*p)+.22*sin(3.63*p+.4)+.13*sin(5.05*p)+
   .74*pow(max(0.,sin(p*.89+.1)),5.));
 }
 void main(){
  st=uv;
  vec2 p=position.xy;
  float x=p.x,y=p.y;
  float breath=wind*sin(clock*mix(1.52,1.79,rose)+rose*.84);
  float nod=wind*(.011*sin(clock*1.31+rose)+.006*sin(clock*.77+.7));
  vec2 pivot=mix(vec2(320,270),vec2(407,300),rose);
  float head=1.-smoothstep(pivot.y+7.,pivot.y+88.,y);
  float angle=nod*head;
  vec2 q=p-pivot;
  p+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q-q;
  float chest=1.-smoothstep(380.,746.,y);
  p+=vec2(1.8,-3.9)*breath*chest;
  p.y+=head*1.8*wind*sin(clock*1.52-.68+rose);
  float w=0.;
  if(rose>.5){
   // Back curtain, exposed lock above the shoulder and temple on the far side.
   // Falloff ends before the band and the transmitter, including the full boom.
   float back=(1.-smoothstep(170.,273.,x))*smoothstep(115.,345.,y);
   float outer=smoothstep(517.,582.,x)*smoothstep(74.,197.,y)*(1.-smoothstep(312.,439.,y));
   float curl=smoothstep(514.,560.,x)*smoothstep(247.,342.,y)*(1.-smoothstep(373.,416.,y));
   float bangs=smoothstep(368.,426.,x)*(1.-smoothstep(476.,510.,x))*smoothstep(35.,128.,y)*(1.-smoothstep(132.,176.,y));
   w=back*gust(.15+y*.0015)+outer*gust(.11+y*.0016)+.56*curl*gust(.73);
   p+=vec2(-15.,-6.)*w+vec2(-3.,-1.8)*bangs*gust(.12);
  }else{
   float swept=(1.-smoothstep(162.,276.,x))*(1.-smoothstep(112.,183.,y));
   float crown=smoothstep(105.,245.,x)*(1.-smoothstep(45.,113.,y));
   float right=smoothstep(394.,474.,x)*(1.-smoothstep(141.,224.,y));
   float fringe=smoothstep(280.,334.,x)*(1.-smoothstep(349.,390.,x))*smoothstep(41.,114.,y)*(1.-smoothstep(130.,172.,y));
   w=swept*gust(.13+(280.-x)*.002)+.46*crown*gust(.17)+.81*right*gust(.31);
   p+=vec2(-8.5,-5.)*w+vec2(-3.6,-1.)*fringe*gust(.24);
  }
  // Depth bends only outside the face. Orthographic projection preserves
  // the approved scale and prevents changing the distance between the eyes.
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,3.*w,1.);
 }`;
const fragmentShader=`
 varying vec2 st;
 uniform sampler2D paint;
 uniform sampler2D eyelid;
 uniform float closeEye;
 uniform float light;
 uniform float rose;
 void main(){
  vec4 c=texture2D(paint,st);
  vec4 lid=texture2D(eyelid,st);
  c.rgb=mix(c.rgb,lid.rgb,lid.a*closeEye);
  float h=1.-st.y;
  c.rgb=mix(c.rgb,vec3(.045,.112,.216),smoothstep(.49,1.,h)*.49);
  c.rgb+=vec3(.048,.033,.021)*(1.-smoothstep(.03,.4,h))*light;
  vec2 eye=mix(vec2(.546,.231),vec2(.634,.246),rose);
  float gleam=1.-smoothstep(.0,.006,length(st-vec2(eye.x,1.-eye.y)));
  c.rgb+=gleam*light*.35*(1.-closeEye);
  gl_FragColor=c;
 }`;
export class MeshCast{
 private art=new Image();
 private key=NaN;
 private renderer?:T.WebGLRenderer;
 private mesh?:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
 private camera?:T.OrthographicCamera;
 constructor(private canvas:HTMLCanvasElement,private operator:boolean){
  this.art.src=import.meta.env.BASE_URL+'op/cast-v2/'+(operator?'operator':'pilot')+'.webp';
 }
 async prepare(){
  await decodeAssetImage(this.art);
  const W=760*this.art.naturalWidth/this.art.naturalHeight;
  const h=matchMedia('(pointer:coarse)').matches?760:1024,w=Math.round(W*h/760);
  const renderer=this.renderer=new T.WebGLRenderer({canvas:this.canvas,alpha:true,depth:false,antialias:false,preserveDrawingBuffer:true,premultipliedAlpha:false});
  renderer.setSize(w,h,false);renderer.setClearColor(0,0);
  const lid=document.createElement('canvas');lid.width=w;lid.height=h;
  const c=lid.getContext('2d')!;c.scale(h/760,h/760);blink(c,this.operator,.07);
  const paint=new T.Texture(this.art);paint.needsUpdate=true;
  const eyelid=new T.CanvasTexture(lid);
  const geo=new T.PlaneGeometry(W,760,92,116);
  geo.scale(1,-1,1);geo.translate(W/2,380,0);
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,depthTest:false,uniforms:{
   paint:{value:paint},eyelid:{value:eyelid},clock:{value:0},rose:{value:+this.operator},
   closeEye:{value:0},light:{value:0},wind:{value:0}
  }});
  this.mesh=new T.Mesh(geo,mat);this.mesh.frustumCulled=false;
  this.camera=new T.OrthographicCamera(0,W,-8,752,1,60);this.camera.position.z=24;
  this.draw(TITLE_ANCHOR,true);
 }
 draw(time:number,reduced:boolean){
  const key=reduced?-Infinity:Math.floor((time-TITLE_ANCHOR)*30);
  if(!this.mesh||!this.renderer||!this.camera||key===this.key)return;
  this.key=key;
  const t=reduced?0:key/30,op=this.operator,u=this.mesh.material.uniforms;
  u.clock.value=t;u.wind.value=reduced?0:1;
  u.light.value=.68+.32*Math.sin(1.6*t+Number(op));
  const age=t%(op?10.85:12.4);
  u.closeEye.value=Math.max(...(op?[2.8,7.24]:[4.45,9.63]).map(b=>T.MathUtils.smoothstep(age-b,0,.052)*(1-T.MathUtils.smoothstep(age-b,.097,.167))));
  this.renderer.render(this.mesh,this.camera);
 }
 dispose(){
  if(this.mesh){
   const {material,geometry}=this.mesh;
   material.uniforms.paint.value.dispose();material.uniforms.eyelid.value.dispose();
   geometry.dispose();material.dispose();
  }
  this.renderer?.dispose();this.renderer?.forceContextLoss();releaseAssetImage(this.art);
 }
}
