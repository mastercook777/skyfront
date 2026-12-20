import * as T from 'three';
import {Kit,V,iron,white,cement,slate,red,orange,dark,keep} from './kit';
import {ground,heights,dx,stride,size,step,mix,routes,cable,clamp,viaductHeight} from './land';
export const roads=new Float32Array(heights.length).fill(300);
export const paved=(x:number,z:number)=>roads[Math.round((z+size)/dx)*stride+Math.round((x+size)/dx)]<13;
export function buildRoads(k:Kit){
 const bed=new Float32Array(heights.length);
 routes.forEach((line,ri)=>{
  const way=new T.CatmullRomCurve3(line.map(([x,z])=>new V(x,0,z)));
  const nodes=way.getSpacedPoints(Math.ceil(way.getLength()/3));
  // A surveyed grade avoids roller-coaster roads on steep terrain.
  const elevation=nodes.map(({x,z})=>{
   if(ri===0)return 63+25*step(420,671,x);
   if(ri===1)return 63-39*step(38,277,z);
   if(ri===2)return 63+53*step(47,358,z)-26*step(433,568,z);
   if(ri===3)return viaductHeight(z);
   return 63-45*step(119,458,-z);
  });
  for(let i=0;i<nodes.length;i++){
   const p=nodes[i];let h=0;
   for(let d=-9;d<=9;d++)h+=elevation[clamp(i+d,0,nodes.length-1)]/19;
   p.y=h;
   if(ri===0&&Math.abs(p.x)<218)continue;
   const a=Math.round((p.x+size)/dx),b=Math.round((p.z+size)/dx);
   for(let m=b-5;m<=b+5;m++)for(let n=a-5;n<=a+5;n++){
    const j=m*stride+n,dist=Math.hypot(n*dx-size-p.x,m*dx-size-p.z);
    if(roads[j]>dist){roads[j]=dist;bed[j]=h}
   }
  }
  const verts:number[]=[],cols:number[]=[],faces:number[]=[];
  const half=ri===0?8.8:5.1;
  for(let i=0;i<nodes.length-1;i++){
   const p=nodes[i],q=nodes[i+1];
   const rail=(j:number)=>new V().subVectors(nodes[Math.min(j+1,nodes.length-1)],nodes[Math.max(j-1,0)]).normalize().applyAxisAngle(new V(0,1,0),Math.PI*.5).setY(0).normalize();
   const a=rail(i),b=rail(i+1);
   const strip=(l:number,r:number,c:number,h:number)=>{
    const v=verts.length/3,col=new T.Color(c);
    for(const point of [p.clone().addScaledVector(a,l),p.clone().addScaledVector(a,r),q.clone().addScaledVector(b,r),q.clone().addScaledVector(b,l)]){
     verts.push(point.x,point.y+h,point.z);cols.push(col.r,col.g,col.b)
    }
    faces.push(v,v+2,v+1,v,v+3,v+2)
   };
   const base=1.12-ri*.105;
   strip(-half,half,0x424d53,base);
   for(const s of [-1,1]){
    strip(half*s-.67,half*s+.67,cement,base+.03);
    strip((half-1.24)*s-.12,(half-1.24)*s+.12,white,base+.085);
    if(ri===0&&i%3===0)strip(3.88*s-.12,3.88*s+.12,white,base+.09);
    if(i%5===0&&!(ri===0&&Math.abs(p.x)<230)){
     const loc=p.clone().addScaledVector(a,half*s);
     k.box(white,loc.x,loc.y+1.23,loc.z,.48,1.86,.48);k.box(orange,loc.x,loc.y+2.05,loc.z,.52,.29,.52)
    }
   }
   if(i%3!==1||ri===0)strip(-.16,.16,0xffca57,base+.09);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(faces);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));mesh.receiveShadow=true;k.scene.add(mesh)
 });
 for(let i=0;i<heights.length;i++)if(roads[i]<20)heights[i]=mix(bed[i],heights[i],step(10,20,roads[i]));
}
export function crossings(k:Kit){
 const {box,beam,cyl}=k;
 // Red Span • paired latticed pylons and a suspended Warren deck.
 const vermilion=0xf04b29,shade=0x933322,pale=0xffca99;
 box(iron,0,62.4,0,452,2.8,20);
 for(const s of [-1,1]){
  const z=s*10.1;
  for(const y of [56,63.5,65])box(y===65?white:red,0,y,z,451,y===65?.55:1.15,1.2);
  for(let i=-22;i<22;i++){
   const x=10*i;
   beam(shade,[x,56,z],[x+5,63,z],.72,.77);beam(red,[x+5,63,z],[x+10,56,z],.7,.7);
   box(iron,x,57,0,1,1.2,20);
   if(i%3===0){box(slate,x,68,z,.31,8,.35);box(white,x,72,z-s,1,.29,2.5)}
  }
  for(let x=-228;x<228;x+=3){
   beam(red,[x,cable(x),z],[x+3,cable(x+3),z],.94);
   if(!(x%9)&&Math.abs(x)<219)beam(iron,[x,cable(x),z],[x,64,z],.245)
  }
  const x=s*120;
  box(cement,x,2,0,24,13,42);box(slate,x,8,0,22,2,40);
  for(let j of [-1,1]){
   const t=j*12;
   box(shade,x,33,t,10,51,10);box(red,x,100,t,7.2,117,6);
   box(cement,x,16,t,13,16,13);box(white,x,24,t,14,1.2,14);
   for(const e of [-1,1])box(vermilion,x+3.32*e,97,t,1.36,130,6.7);
   for(let l=27;l<156;l+=12)box(shade,x,l,t,8.5,.55,7);
   for(let l of [49,75,134,154])box(l===134?white:vermilion,x,l,t,8.92,2.12,7.42);
   box(red,x,161,t,10,3,8.5);box(iron,x,163,t,9.2,1.4,7.5);
   cyl(white,x,165,t,.42,3.5);cyl(orange,x,167,t,.87,1);
   box(cement,s*222,65,j*10,15,9,6)
  }
  for(const h of [36,54,102,131,151]){
   box(shade,x,h,0,6.2,5,23);box(red,x,h+2.4,0,8,1.3,23);box(vermilion,x,h-2.4,0,8,1,23);
   if(h>55)for(const j of [-1,1])beam(red,[x,h-11,j*10],[x,h,j*3],3,4.5)
  }
  for(const h of [33,119,142])for(const j of [-1,1])beam(red,[x,h-7,j*10],[x,h+7,-j*10],1.9,2);
  box(iron,s*183,34,0,9,51,17);
  box(cement,s*183,42,0,10,29,19)
 }
 // Concrete portals where the mountain roads go underground.
 for(const [x,y,z] of [[550,24,461],[-455,95,-297]]){
  const s=z>0?1:-1;
  box(iron,x,y+5,z,19,14,9);
  box(0x0e1a22,x,y+4,z-s*4.8,12,9,1);
  for(const d of [-1,1])box(cement,x+8*d,y+5,z,3,13,13);
  box(cement,x,y+11,z,20,3,13);box(orange,x,y+10,z-s*6.6,12,1,.5);
  box(white,x,y+12.6,z-s*5,8,.24,2)
 }
 // Two independent approaches end in ragged, hanging superstructure.
 for(const s of [-1,1]){
  const end=s===1?0:-304;
  for(let a=0;a<13;a++){
   const z=-160+s*(37+a*9),grade=viaductHeight(z);
   const drop=a<2?(2-a)**2*3:0,tilt=.114+(a<2?-s*.59:0);
   box(slate,-455,grade-drop,z,16,3,11,0,tilt);
   for(let j of [-1,1]){
    box(cement,-455+j*7.6,grade-drop+1,z,1,2.8,11,0,tilt);
    box(white,-455+j*5.6,grade-drop+1.7,z,.26,.14,10.2,0,tilt)
   }
   if(a%3===2){
    const base=Math.max(-5,ground(-455,z)-10);
    box(cement,-455,(grade+base)/2-1,z,7,Math.max(3,grade-base),5);
    box(iron,-455,grade-3,z,16,2,6);
   }
   if(a===0)for(let b=-6;b<=6;b+=2)beam(iron,[-455+b,grade-drop,z],[-455+b+.5,grade-drop-10-b*.26,z-9*s],.25)
  }
  box(orange,-455,viaductHeight(end),end,14,3,1)
 }
}
