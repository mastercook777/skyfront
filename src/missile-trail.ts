import * as T from 'three';
// Stylized anime trail. Fixed-size camera-facing strip, one draw per trail,
// soft edges and a dense center in the same shader. No geometry recreation.
export const TRAIL_LIMIT=48,TRAIL_POINTS=80,TRAIL_LIFE=1.22;
const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`
 attribute vec3 trailTangent;
 attribute float edge;
 attribute float radius;
 attribute float alpha;
 varying float vEdge;
 varying float vAlpha;
 void main(){
  vec3 p=(modelMatrix*vec4(position,1.0)).xyz;
  vec3 t=normalize(mat3(modelMatrix)*trailTangent);
  vec3 view=normalize(cameraPosition-p);
  vec3 right=cross(t,view);
  if(dot(right,right)<0.00001)right=cross(t,vec3(0.0,1.0,0.0));
  if(dot(right,right)<0.00001)right=vec3(1.0,0.0,0.0);
  p+=normalize(right)*edge*radius;
  vEdge=edge;vAlpha=alpha;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);
 }`,
 fragmentShader:`
 varying float vEdge;
 varying float vAlpha;
 void main(){
  float s=abs(vEdge);
  float core=1.0-smoothstep(0.16,0.58,s);
  float halo=1.0-smoothstep(0.36,1.0,s);
  vec3 tint=mix(vec3(0.72,0.75,0.73),vec3(0.91,0.92,0.87),core);
  gl_FragColor=vec4(tint,vAlpha*(core*0.65+halo*0.35));
 }`});
export class MissileTrail{
 readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
 private points=new Float32Array(TRAIL_POINTS*3);
 private times=new Float32Array(TRAIL_POINTS);
 private n=0;private first=0;private lastTime=0;
 live=false;
 constructor(){
  const g=new T.BufferGeometry();
  for(const [name,size] of [['position',3],['trailTangent',3],['edge',1],['radius',1],['alpha',1]] as const)g.setAttribute(name,new T.BufferAttribute(new Float32Array(TRAIL_POINTS*2*size),size).setUsage(T.DynamicDrawUsage));
  const index:number[]=[];for(let i=0;i<TRAIL_POINTS-1;i++){const j=i*2;index.push(j,j+1,j+2,j+1,j+3,j+2);}
  g.setIndex(index);g.setDrawRange(0,0);const edge=g.getAttribute('edge');for(let i=0;i<TRAIL_POINTS;i++){edge.setX(i*2,-1);edge.setX(i*2+1,1);}
  this.mesh=new T.Mesh(g,material);this.mesh.name='missile-smoke-ribbon';this.mesh.frustumCulled=false;this.mesh.visible=false;
 }
 reset(){this.first=this.n=0;this.lastTime=0;this.live=true;this.mesh.visible=false;this.mesh.geometry.setDrawRange(0,0);}
 private put(x:number,y:number,z:number,now:number){
  if(this.n===TRAIL_POINTS){this.first=(this.first+1)%TRAIL_POINTS;this.n--;}
  const i=(this.first+this.n++)%TRAIL_POINTS;this.points[i*3]=x;this.points[i*3+1]=y;this.points[i*3+2]=z;this.times[i]=now;this.lastTime=now;
 }
 append(p:T.Vector3,now:number){
  if(!this.n){this.put(p.x,p.y,p.z,now);return;}
  const i=(this.first+this.n-1)%TRAIL_POINTS,j=i*3,x=this.points[j],y=this.points[j+1],z=this.points[j+2],d=Math.hypot(p.x-x,p.y-y,p.z-z);
  if(d<.045)return;
  const count=Math.min(16,Math.max(1,Math.ceil(d/.43))),start=this.lastTime;
  for(let k=1;k<=count;k++){const t=k/count;this.put(x+(p.x-x)*t,y+(p.y-y)*t,z+(p.z-z)*t,start+(now-start)*t);}
 }
 finish(){this.live=false;}
 update(now:number){
  while(this.n&&now-this.times[this.first]>=TRAIL_LIFE){this.first=(this.first+1)%TRAIL_POINTS;this.n--;}
  const g=this.mesh.geometry;this.mesh.visible=this.n>1;g.setDrawRange(0,Math.max(0,this.n-1)*6);
  if(!this.mesh.visible)return this.live||this.n>0;
  const p=g.getAttribute('position'),t=g.getAttribute('trailTangent'),r=g.getAttribute('radius'),a=g.getAttribute('alpha');
  for(let i=0;i<this.n;i++){
   const at=(this.first+i)%TRAIL_POINTS,prev=(this.first+Math.max(0,i-1))%TRAIL_POINTS,next=(this.first+Math.min(this.n-1,i+1))%TRAIL_POINTS;
   const age=Math.max(0,now-this.times[at]),u=Math.min(1,age/TRAIL_LIFE),dx=this.points[next*3]-this.points[prev*3],dy=this.points[next*3+1]-this.points[prev*3+1],dz=this.points[next*3+2]-this.points[prev*3+2];
   const width=.20+.40*Math.sqrt(u),fade=(1-u*u)*(this.live?1:Math.min(1,(1-u)*3)),tail=Math.min(1,(i+1)/3);
   for(let j=0;j<2;j++){const k=i*2+j;p.setXYZ(k,this.points[at*3],this.points[at*3+1]+age*.11,this.points[at*3+2]);t.setXYZ(k,dx,dy,dz);r.setX(k,width);a.setX(k,.87*fade*tail);}
  }
  p.needsUpdate=t.needsUpdate=r.needsUpdate=a.needsUpdate=true;
  return true;
 }
}
// Keep authored launch and impact endpoints and timing. A bounded, stylized
// lateral weave separates sibling missiles in the overhead game camera.
export function circusPosition(start:T.Vector3,control:T.Vector3,end:T.Vector3,t:number,side:number,lane:number){
 const u=1-t,p=start.clone().multiplyScalar(u*u).addScaledVector(control,2*u*t).addScaledVector(end,t*t);
 const dx=end.x-start.x,dz=end.z-start.z,len=Math.max(.001,Math.hypot(dx,dz));
 const env=Math.sin(Math.PI*t),phase=(lane%3)*.68;
 const swing=side*(1.65+(lane%4)*.38)*env*(.65+Math.sin(t*Math.PI*2.1+phase));
 p.x+=dz/len*swing;p.z-=dx/len*swing;
 p.y+=Math.sin(t*Math.PI*2)*side*.7+env*(.45+.20*(lane%3));
 return p;
}
