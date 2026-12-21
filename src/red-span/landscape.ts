import * as T from 'three';
import {viaductHeight,ground,heights,noise,seed,mix,step,size,grid,stride,dx,clamp} from './land';

import {GroundShade} from './ground-detail';
import {surface,type Cull} from './visibility';
const V=T.Vector3;
const rand=seed(642);
function grain(){
 const a=new Uint8Array(256*256*4);
 for(let i=0;i<65536;i++){
  let x=i%256,y=i>>8;
  for(let j=0;j<4;j++)a[4*i+j]=rand()*255;
  a[4*i+1]=128+104*(noise(x*.125,y*.125)*.66+noise(x*.25,y*.25)*.34)
 }
 const t=new T.DataTexture(a,256,256);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
const grainTex=grain();
const sun=new V(-.79,.67,.13).normalize();
const clock={value:0};
export function landscape(scene:T.Scene,tactical=false,shade?:GroundShade,passes?:Cull[]){
 let sky:T.Mesh|undefined;
 if(!tactical){
 scene.fog=new T.FogExp2(0xb0d1e5,.00089);
 sky=new T.Mesh(new T.SphereGeometry(5450,40,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 uniforms:{grain:{value:grainTex},sun:{value:sun},t:clock},
 vertexShader:`varying vec3 v;
 void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v; uniform vec3 sun;uniform sampler2D grain;uniform float t;
 float n(vec2 p){return texture2D(grain,p/256.).g;}
 void main(){
 vec3 d=normalize(v);float h=max(0.,d.y),s=max(0.,dot(d,sun));
 vec3 c=mix(vec3(.88,.928,.94),vec3(.075,.438,.755),pow(smoothstep(-.055,.42,h),.56));
 c=mix(c,vec3(.055,.27,.57),max(0.,(h-.42)*1.23));
 c+=vec3(.25,.17,.097)*(pow(s,5.)+.85*pow(s,52.));
 vec2 p=d.xz/(max(.028,d.y)+.06)*8.+vec2(t*.072,.0);
 float u=n(p)+n(2.55*p)*.56+n(p*6.)*.24+n(p*14.)*.14+n(p*40.)*.055;
 float lit=n(p+vec2(-2.,-1.))+.48*n(p*2.55-vec2(2.,1.));
 float f=smoothstep(1.04,1.168,u)*smoothstep(.015,.155,h);
 vec3 cloud=mix(vec3(.69,.785,.887),vec3(1.,.995,.949),smoothstep(.48,.94,lit+.19*u-.14));
 c=mix(c,cloud,f*.94);
 c+=vec3(1.,.94,.73)*(.65*pow(s,800.)+smoothstep(.99945,.99965,s));
 gl_FragColor=vec4(c,1.);
 }`
 }));
 sky.renderOrder=-8;sky.frustumCulled=false;scene.add(sky);
 const light=new T.DirectionalLight(0xffeed2,2.64);light.position.copy(sun).multiplyScalar(1700);light.castShadow=true;
 Object.assign(light.shadow.camera,{left:-950,right:950,top:950,bottom:-950,near:150,far:3050});
 light.shadow.camera.updateProjectionMatrix();light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.00014;light.shadow.normalBias=1.1;
 scene.add(light,light.target,new T.HemisphereLight(0xd1ebff,0xc59773,1.43));
 const rim=new T.DirectionalLight(0xc7deff,.39);rim.position.set(.2,.38,1);scene.add(rim);
 // Continuous, folded alpine catchment outside the flight bowl.
 const peaks=new T.BufferGeometry(),verts:number[]=[],colors:number[]=[],indices:number[]=[];
 const m=340;
 for(let j=0;j<=m;j++)for(let i=0;i<=m;i++){
  const x=(i-m/2)*22,z=(j-m/2)*22,r=Math.max(Math.abs(x),Math.abs(z));
  let h=178+152*noise(x*.002,z*.002)+106*(1-Math.abs(noise(x*.004,z*.004)))+68*noise(x*.011,z*.011)+37*noise(x*.027,z*.027);
  h=mix(-80,h,step(795,1650,r))+step(1750,2880,r)*(208+248*noise(.0016*x,.0016*z));
  verts.push(x,h,z);
  const snow=step(374,490,h+113*noise(x*.008,z*.008)+85*noise(x*.034,z*.034));
  const c=new T.Color(0x476076).lerp(new T.Color(0xf2f6fa),snow);
  colors.push(c.r,c.g,c.b);
  if(i&&j&&r>820){const a=j*(m+1)+i;indices.push(a-1,a,a-m-2,a-m-2,a,a-m-1)}
 }
 peaks.setAttribute('position',new T.Float32BufferAttribute(verts,3));peaks.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 peaks.setIndex(indices);peaks.computeVertexNormals();
 const snow=new T.MeshLambertMaterial({vertexColors:true});
 snow.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',`gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.78,.87,.923),.44+.54*smoothstep(790.,3560.,vFogDepth));`)};
 scene.add(new T.Mesh(peaks,snow));
 }
 const geo=new T.PlaneGeometry(size*2,size*2,grid,grid);geo.rotateX(-Math.PI/2);
 const pos=geo.getAttribute('position');
 const color=new Float32Array(heights.length*3);
 for(let i=0;i<heights.length;i++){
  const z=pos.getZ(i),x=pos.getX(i);
  // Clear the rock poking through the broken viaduct. The deck still
  // defines the same flight clearance and the ravine stays impassable.
  const cut=shade&&z< -92&&z> -268?1-step(8,19,Math.abs(x+455)):0;
  pos.setY(i,mix(heights[i],Math.min(heights[i],viaductHeight(z)-1.6),cut));
 }
 geo.computeVertexNormals();
 const normals=geo.getAttribute('normal');
 const grass=new T.Color(0x899952),dark=new T.Color(0x33594b),field=new T.Color(0xc5a361),rock=new T.Color(0x494e54),lime=new T.Color(0xb8a286),sand=new T.Color(0xd0bb8a);
 const c=new T.Color(),scorched=new T.Color(0x564337);
 for(let i=0;i<heights.length;i++){
  const x=pos.getX(i),z=pos.getZ(i),h=heights[i],y=normals.getY(i);
  const broad=noise(x*.0067,z*.0067),grain=noise(x*.055,z*.055),tree=grove(x,z);
  const cliffs=step(.884,.57,y+grain*.068);
  c.copy(grass).lerp(field,step(.1,.83,broad+.23*grain)).lerp(dark,step(-.48,.5,tree)*.94)
   .lerp(sand,1-step(3,10,h+grain*2));
  const strata=clamp(.36+.18*Math.sin(h*.22+.017*x+grain)+.39*noise(x*.029,z*.029)+.31*grain);
  c.lerp(new T.Color().lerpColors(rock,lime,strata),cliffs);
  const shade=clamp(((heights[i-3]??h)+(heights[i+3]??h)+(heights[i+stride*3]??h)+(heights[i-stride*3]??h)-4*h)*.019,0,.43);
  c.multiplyScalar((1-shade)*(.96+.21*grain+.094*noise(x*.14,z*.14))*(1-.16*step(150,275,h)));
  if(tactical&&h>2){
   // Fire damage follows the rail siding, the gun ridge and the crash scar.
   const scorch=Math.min(Math.hypot((x+318)*.34,z-10),Math.hypot(x+453,(z+65)*.6),
    Math.hypot((x-300)*.67,z-18),Math.hypot(x-228,(z+503)*.86));
   const edge=step(84,17,scorch+grain*13+broad*21);
   c.lerp(scorched,edge*(.65+grain*.3));
  }
  c.toArray(color,i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(color,3));
 const land=new T.MeshLambertMaterial({vertexColors:true});
 if(shade)land.addEventListener('dispose',()=>shade.map.dispose());
 land.onBeforeCompile=s=>{
  if(shade)s.uniforms.castMap={value:shade.map};
  s.uniforms.noiseMap={value:grainTex};
  s.vertexShader='varying vec3 vSite;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSite=position;');
  s.fragmentShader=(shade?'uniform sampler2D castMap; ':'')+'uniform sampler2D noiseMap; varying vec3 vSite;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=vSite.xz+vec2(.4,.6)*vSite.y;
   float fleck=texture2D(noiseMap,p*.0029).g;
   float grit=texture2D(noiseMap,p*.017).g;
   float vein=texture2D(noiseMap,p*.0053+vSite.y*.0035).r;
   float dust=texture2D(noiseMap,p*.026).r;
   float bands=texture2D(noiseMap,vec2((vSite.x+vSite.z)*.0025,vSite.y*.025+fleck*.03)).g;
   float cliff=1.-smoothstep(.48,.88,normalize(cross(dFdx(vSite),dFdy(vSite))).y);
   diffuseColor.rgb*=.28+.48*fleck+.27*grit+.31*vein+.2*dust+.21*bands;
   diffuseColor.rgb*=mix(1.,.65+.5*bands+.28*smoothstep(.34,.59,grit),cliff);
   ${shade?`
   vec2 face=vec2((vSite.x+.73*vSite.z)*.012,vSite.y*.031+fleck*.26);
   float slab=texture2D(noiseMap,face).g;
   float shelf=smoothstep(.57,.64,slab*.71+grit*.29);
   diffuseColor.rgb*=mix(1.,.73+.37*slab+.27*shelf,cliff);
   diffuseColor.rgb*=mix(vec3(.83,.9,.94),vec3(1.13,1.07,.97),smoothstep(.32,.68,grit+.15*(dust-.5)));
   vec2 printMap=texture2D(castMap,vSite.xz/1920.+.5).rg;
   float worn=smoothstep(.08,.8,1.-printMap.g+.3*(dust-.5));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.37,.21)*(.64+.49*grit+.26*dust),worn*.88);
   diffuseColor.rgb*=printMap.r;
   `:''}
  `);
 };
 if(passes)passes.push(surface(scene,geo,land,false,grid,heights));
 else {const mesh=new T.Mesh(geo,land);mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh);}
 const water=new T.PlaneGeometry(size*2,size*2,grid,grid);water.rotateX(-Math.PI/2);
 water.setAttribute('depth',new T.BufferAttribute(heights,1));
 if(!passes){
 const ii=geo.index!.array,idx:number[]=[];
 for(let i=0;i<ii.length;i+=3)if(Math.min(heights[ii[i]],heights[ii[i+1]],heights[ii[i+2]])<1)idx.push(ii[i],ii[i+1],ii[i+2]);
 water.setIndex(idx);
 }
 const riverMat=new T.MeshLambertMaterial({color:0xffffff});
 riverMat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{grain:{value:grainTex},t:clock});
  s.vertexShader='attribute float depth;varying float vFloor;varying vec3 vSite;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFloor=depth;vSite=position;');
  s.fragmentShader='uniform sampler2D grain; uniform float t; varying vec3 vSite;varying float vFloor;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 uv=vSite.xz;
  float a=texture2D(grain,(uv+vec2(t*1.5,-t*3.))*vec2(.005,.019)).g;
  float b=texture2D(grain,(uv+vec2(-t*2.,-t*1.7))*vec2(.003,.013)).r;
  float c=texture2D(grain,(uv-vec2(0.,t*2.))*.002).g;
  float shore=-vFloor+(a+b-1.)*.95;
  vec3 eye=normalize(${tactical?'cameraPosition*vec3(6.,10.,6.)+vec3(346.,64.12,0.)':'cameraPosition'}-vSite);
  float f=pow(1.-abs(eye.y),3.);
  vec3 base=mix(vec3(.085,.575,.54),vec3(.006,.143,.19),smoothstep(1.,18.,shore+c*4.));
  base=mix(base,vec3(.035,.38,.415),c*.47);
  float ripple=(a*.62+b*.38-.49);
  float wave=smoothstep(.18,.32,ripple)*.65;
  float foam=(1.-smoothstep(.1,1.7,shore))*.75+.34*(1.-smoothstep(.08,.34,abs(shore-2.4-sin(t+uv.y*.16)*.27)));
  diffuseColor.rgb=mix(base*(.9+.58*ripple),vec3(.38,.74,.91),.09+.66*f+wave*.5)+vec3(.27,.41,.42)*foam;
  ${shade?`
  float pool=length((uv+vec2(316.,169.))*vec2(.68,1.0))+16.*ripple+3.*a;
  float spray=1.-smoothstep(4.,31.,pool);
  float stream=texture2D(grain,vec2(uv.x+.22*uv.y,uv.y-.08*uv.x)*vec2(.016,.004)-vec2(0.,t*.012)+ripple*.018).g;
  diffuseColor.rgb*=.79+.26*stream+.18*a;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.88,.87),spray*(.5+.46*b)+.21*spray*sin(pool*.86-t*4.));
  float wake=length(vec2(abs(uv.x)-120.,uv.y)*vec2(1.65,1.));
  diffuseColor.rgb+=vec3(.28,.39,.36)*(1.-smoothstep(19.,27.,wake+ripple*8.))*a;
  float shadow=1.-smoothstep(9.,14.,abs(uv.y-20.+ripple*3.));
  diffuseColor.rgb*=1.-.32*shadow*(1.-smoothstep(179.,221.,abs(uv.x-25.)));
  `:''}
  // Intersect the reflected view with the bridge plane, perturbed by the current.
  if(eye.z*uv.y>0. && abs(uv.y)<380.){
   float reach=uv.y/eye.z;
   vec2 hit=vec2(abs(uv.x-eye.x*reach+5.*(a-b)),eye.y*reach+ripple*24.);
   float cable=hit.x<120.?85.+70.*pow(hit.x/120.,2.):155.-.82*(hit.x-120.);
   float deck=1.-smoothstep(6.,16.,abs(hit.y-61.));
   float tower=(1.-smoothstep(4.,11.,abs(hit.x-120.)))*(1.-smoothstep(150.,172.,hit.y));
   float wire=1.-smoothstep(1.,4.,abs(hit.y-cable));
   float span=max(max(deck,tower),wire*.72)*(1.-smoothstep(205.,224.,hit.x));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.086,.058),span*(.36+.29*f+.24*ripple));
  }
  `).replace('#include <opaque_fragment>',`
  vec3 reflection=reflect(-eye,normalize(vec3(ripple*.25,1.,(a-b)*.22)));
  outgoingLight+=vec3(1.,.929,.75)*(wave*.29+.8*pow(max(0.,dot(reflection,normalize(vec3(-.79,.67,.13)))),98.));
  #include <opaque_fragment>`)
 };
 // Thin animated sheets follow a parabolic drop from the lip of the ravine.
 for(const [x,width,start] of [[-328,21,-251],[-305,12,-252]]){
  const fall=new T.PlaneGeometry(1,1,16,44),pos=fall.getAttribute('position');
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i),q=.5-pos.getY(i),v=Math.max(0,(q-.26)/.74);
   const z=q<.26?start-52+q*200:start+81*v;
   pos.setXYZ(i,x+u*width*(1+v*.65),211+(.26-q)*7-211*v*v+noise(u*8,v*10),z+2*noise(u*12,q*3))
  }
  fall.computeVertexNormals();
  const sheet=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{grain:{value:grainTex},t:clock},
   vertexShader:`varying vec2 w;varying float depth;
    void main(){w=uv;vec4 p=modelViewMatrix*vec4(position,1.);depth=-p.z;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec2 w;varying float depth;uniform sampler2D grain;uniform float t;
    void main(){
     vec2 uv=vec2(w.x*.37,w.y*.41+t*.167);
     float a=texture2D(grain,uv).g,b=texture2D(grain,uv*vec2(2.7,1.5)).r;
     float foam=clamp(.68*a+.55*b+.3*(1.-w.y),0.,1.);
     vec3 c=mix(vec3(.31,.72,.78),vec3(1.),foam);
     float edge=1.-smoothstep(.28,.53,abs(w.x-.5)+.28*(a-.5)+.15*(b-.5));
     gl_FragColor=vec4(mix(c,vec3(.69,.82,.90),smoothstep(140.,1350.,depth)),edge*(.47+.5*foam)*smoothstep(0.,.16,1.-w.y));
    }`
  });
  scene.add(new T.Mesh(fall,sheet))
 }
 if(passes)passes.push(surface(scene,water,riverMat,true,grid,heights));
 else {const waterMesh=new T.Mesh(water,riverMat);waterMesh.receiveShadow=true;scene.add(waterMesh);}
 return (camera:T.Camera,t:number)=>{clock.value=t;sky?.position.copy(camera.position)}
}
export function grove(x:number,z:number){return noise(31+x*.012,14+z*.012)+noise(x*.04,z*.04)*.31+noise(x*.004,z*.004)*.22}
