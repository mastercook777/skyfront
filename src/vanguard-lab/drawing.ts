import * as T from 'three'

// Thin drawing edges come from depth breaks in the actual posed geometry.
// Keep the direct studio render available for inspecting the raw surfaces.
export function drawing(renderer:T.WebGLRenderer){
 const target=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:new T.DepthTexture(1,1)})
 const pass=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={
  surface:{value:target.texture},depth:{value:target.depthTexture},pixel:{value:new T.Vector2()},
  range:{value:new T.Vector2()},scale:{value:1}
 }
 const shader=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`
   varying vec2 pos;
   void main(){
    pos=uv;
    gl_Position=vec4(position.xy,0.,1.);
   }`,
  fragmentShader:`
   varying vec2 pos;
   uniform sampler2D surface,depth;
   uniform vec2 pixel,range;
   uniform float scale;
   float z(vec2 uv){
    float t=texture2D(depth,uv).x;
    return range.x*range.y/(range.y-t*(range.y-range.x));
   }
   void main(){
    vec4 col=texture2D(surface,pos);
    float center=z(pos);
    float unit=center*scale;
    float edge=0.,shade=0.;
    for(int i=0;i<8;i++){
     float a=float(i)*.78539816;
     vec2 d=vec2(cos(a),sin(a))*pixel;
     float dz=(center-z(pos+d))/unit;
     edge=max(edge,smoothstep(2.,8.,dz));
     float diff=(center-z(pos+d*4.))/unit;
     shade+=smoothstep(2.,10.,diff)*(1.-smoothstep(24.,75.,diff));
    }
    vec3 paper=vec3(.984,.905,.867)-.056*length(pos-vec2(.5,.6));
    vec3 paint=col.rgb*vec3(1.12,1.06,1.08)+vec3(.006,.004,.014)*col.a;
    vec3 rgb=paint+paper*(1.-col.a);
    rgb=mix(rgb,vec3(.012,.018,.055),min(.91,edge*.82+shade*.075));
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
   }`
 })
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 return (scene:T.Scene,camera:T.PerspectiveCamera)=>{
  const {width:w,height:h}=renderer.domElement
  target.setSize(w,h)
  const width=1.18*renderer.getPixelRatio()
  uniforms.pixel.value.set(width/w,width/h)
  uniforms.range.value.set(camera.near,camera.far)
  uniforms.scale.value=width*2*Math.tan(camera.fov*Math.PI/360)/h
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  const stats={...renderer.info.render}
  renderer.setRenderTarget(null)
  renderer.render(pass,screen)
  return stats
 }
}
