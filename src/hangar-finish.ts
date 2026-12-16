import * as T from 'three';

// Low-resolution carrier light probe. The open port and ceiling strips reflect
// on the existing Standard materials without modifying the shared battle rigs.
export function installProbe(scene:T.Scene){
 const prior=scene.environment,intensity=scene.environmentIntensity;
 const w=128,h=64,texels=new Uint16Array(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=(i+.5)/w,v=(j+.5)/h;
  const lon=(u-.5)*Math.PI*2,lat=(v-.5)*Math.PI;
  const x=Math.cos(lat)*Math.cos(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.sin(lon);
  let light=y<0?[.075,.09,.15]:[.15,.21,.33];
  if(x<-.7&&y>-.06&&y<.57)light=[1.8,3.2,5.4];
  if(y>.52&&Math.abs(Math.abs(x)-.34)<.075)light=[8,9,11];
  if(y>-.1&&y<.54&&x>.45&&Math.abs(z)<.56)light=[3.8,1.45,.51];
  if(z>.78&&y>.26&&y<.39)light=[2,2.25,2.7];
  const p=(j*w+i)*4;
  for(let c=0;c<4;c++)texels[p+c]=T.DataUtils.toHalfFloat(light[c]??1);
 }
 const env=new T.DataTexture(texels,w,h,T.RGBAFormat,T.HalfFloatType);
 env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
 scene.environment=env;scene.environmentIntensity=.13;
 return ()=>{scene.environment=prior;scene.environmentIntensity=intensity;env.dispose();};
}

// Only the visible floor uses this response. The UV layout stays continuous
// across the cut-out, while the lift's illumination falls off below deck.
export function deckMaterial(map:T.Texture){
 const mat=new T.MeshBasicMaterial({map,toneMapped:false});
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 deckPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n deckPos=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=`
   varying vec3 deckPos;
   float deckLobe(vec2 q,vec2 size){
    q/=size;
    return exp2(-dot(q,q));
   }
   // Stretch reflected luminaires towards the eye on brushed steel.
   float deckStrip(vec2 lamp, vec2 viewDir, float height){
    vec2 v=deckPos.xz-lamp;
    float along=dot(v,viewDir);
    float side=dot(v,vec2(viewDir.y,-viewDir.x));
    return deckLobe(vec2(side,along-height),vec2(.31,1.48))+
      .46*deckLobe(vec2(side,along-height),vec2(.8,2.65));
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 q=deckPos.xz;
   vec3 eye=normalize(cameraPosition-deckPos);
   vec2 direction=normalize(eye.xz);
   vec3 metal=diffuseColor.rgb;
   float brushed=clamp(.65+metal.g*2.0,.45,1.15);
   float port=deckLobe(q-vec2(-6.45,-3.),vec2(2.3,10.0));
   float key=deckLobe(q-vec2(-.65,.9),vec2(2.6,3.1));
   float apron=deckLobe(q-vec2(.0,8.7),vec2(4.8,3.6));
   metal*=vec3(.46,.49,.62)+vec3(.78,.84,.91)*key+vec3(.42,.51,.58)*apron
      +vec3(.33,.59,.8)*port;
   float amber=deckStrip(vec2(-2.95,-1.87),direction,1.3)+deckStrip(vec2(2.95,-1.87),direction,1.3)
     +.82*deckStrip(vec2(6.9,.35),direction,1.1)+.7*deckStrip(vec2(6.9,6.2),direction,1.);
   float blue=deckStrip(vec2(-5.75,5.1),direction,.18)+deckStrip(vec2(5.75,5.1),direction,.18);
   metal+=brushed*(vec3(.166,.060,.018)*amber+vec3(.042,.097,.16)*blue);
   metal+=vec3(.04,.069,.103)*port*(1.-eye.y);
   diffuseColor.rgb=metal*mix(.1,1.,smoothstep(-2.5,0.,deckPos.y));
  `);
 };
 return mat;
}

// Retain the scene's directional shadow and paint short-range bounce from
// the actual service fixtures into the two instanced architectural batches.
export function structureMaterial(){
 const mat=new T.MeshStandardMaterial({color:0xf0f3ff,metalness:.31,roughness:.54});
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 housing;\n'+shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n housing=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=`
   varying vec3 housing;
   float bounceAt(vec3 offset, vec3 radius){
    offset/=radius;
    return exp2(-dot(offset,offset));
   }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=vec3(abs(housing.x),housing.yz);
   float low=bounceAt(p-vec3(2.95,.8,-2.63),vec3(.73,.57,1.1));
   float mid=bounceAt(p-vec3(2.95,1.97,-1.86),vec3(.81,.54,1.31));
   float rim=bounceAt(p-vec3(2.95,4.76,-2.44),vec3(.92,.64,.97));
   float stairs=bounceAt(housing-vec3(6.2,.72,.0),vec3(1.12,.8,1.2));
   float daylight=bounceAt(housing-vec3(-4.3,3.,-5.),vec3(1.75,3.6,5.));
   float service=bounceAt(housing-vec3(6.58,1.88,9.09),vec3(.86,.78,1.24))+bounceAt(housing-vec3(6.58,1.88,12.26),vec3(.86,.78,1.24));
   float occlusion=.44+.56*smoothstep(-.03,1.24,p.y);
   outgoingLight*=occlusion*(.7+.3*smoothstep(-4.6,0.,housing.z));
   outgoingLight+=(.13+diffuseColor.rgb)*(
    vec3(.72,.22,.043)*(low+.73*mid+.75*stairs+.87*service)+vec3(.1,.33,.68)*(rim+.45*daylight));
   #include <opaque_fragment>
  `);
 };
 return mat;
}
