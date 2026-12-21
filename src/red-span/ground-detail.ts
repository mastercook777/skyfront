import * as T from 'three';
import {size,grid,stride,dx,heights} from './land';

// One metre per texel. R holds contact shadows, G the worn footpaths.
export class GroundShade {
 private pixels=new Uint8Array(8*size*size).fill(255);
 readonly map=new T.DataTexture(this.pixels,size*2,size*2,T.RGFormat);
 constructor(){
  this.map.magFilter=T.LinearFilter;this.map.minFilter=T.LinearMipmapLinearFilter;
  this.map.generateMipmaps=true;this.map.needsUpdate=true;
 }
 stamp(x:number,z:number,w:number,d:number,alpha:number,rect=false,channel=0){
  const span=size*2;
  x+=size;z+=size;
  for(let j=Math.max(0,Math.floor(z-d));j<Math.min(z+d,span);j++){
   const q=((j+.5-z)/d)**2;
   for(let i=Math.max(0,Math.floor(x-w));i<Math.min(x+w,span);i++){
    const p=((i+.5-x)/w)**2,edge=rect?Math.max(p,q):p+q;
    if(edge>=1)continue;
    const k=2*(j*span+i)+channel;
    this.pixels[k]=Math.min(this.pixels[k],255*(1-alpha*Math.min(1,(1-edge)*(rect?4:1.8))));
   }
  }
 }
 track(width:number,...points:number[][]){
  for(let k=1;k<points.length;k++){
   const [ax,az]=points[k-1],[x,z]=points[k],length=Math.hypot(x-ax,z-az);
   for(let i=0;i<=length;i++)this.stamp(ax+(x-ax)*i/length,az+(z-az)*i/length,width,width,.85,false,1);
  }
 }
 structure(x:number,z:number,w:number,d:number,h:number){
  this.stamp(x,z,w*.56+2,d*.56+2,.6,true);
  for(let i=1;i<=4;i++)this.stamp(x+h*i*.105,z+h*i*.08,w*.52+1,d*.52+1,.44,true);
 }
 slab(scene:T.Object3D,x:number,y:number,z:number,w:number,d:number,tint:number){
  const g=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y,z);
  const mat=new T.MeshLambertMaterial({color:tint});
  const slab=new T.Mesh(g,mat);slab.receiveShadow=true;scene.add(slab);
  mat.onBeforeCompile=s=>{
   s.uniforms.castMap={value:this.map};
   s.vertexShader='varying vec3 vSite;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSite=position;');
   s.fragmentShader='uniform sampler2D castMap; varying vec3 vSite;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uv=vSite.xz/vec2(14.,10.);
    float grain=fract(sin(dot(floor(vSite.xz*1.6),vec2(11.7,58.3)))*438.12);
    float fade=fract(dot(floor(uv),vec2(.713,.432)));
    vec2 seam=abs(fract(uv)-.5);
    float joint=smoothstep(.451,.50,max(seam.x,seam.y));
    diffuseColor.rgb*=(.87+.16*fade+.12*grain-.21*joint)*texture2D(castMap,vSite.xz/1920.+.5).r;
   `);
  };
 }
}

// Each tile shares the original vertices and edge normals. Only visible tiles
// submit indices. Preserve the PlaneGeometry diagonal and original elevations.
export function terrainTiles(scene:T.Scene,source:T.BufferGeometry,material:T.Material,water=false){
 const tile=grid/8;
 for(let z=0;z<grid;z+=tile)for(let x=0;x<grid;x+=tile){
  const index:number[]=[];
  let low=Infinity,high=-Infinity;
  for(let j=z;j<z+tile;j++)for(let i=x;i<x+tile;i++){
   const a=j*stride+i,b=a+1,c=a+stride,d=c+1;
   const min=Math.min(heights[a],heights[b],heights[c],heights[d]);
   if(water&&min>=1)continue;
   index.push(a,c,b,c,d,b);
   low=Math.min(low,min,source.getAttribute('position').getY(a));high=Math.max(high,heights[a],heights[b],heights[c],heights[d]);
  }
  if(!index.length)continue;
  const g=new T.BufferGeometry();
  for(const key of Object.keys(source.attributes))g.setAttribute(key,source.getAttribute(key));
  g.setIndex(index);
  g.boundingBox=new T.Box3(new T.Vector3(x*dx-size,water?0:low,z*dx-size),
   new T.Vector3((x+tile)*dx-size,water?0:high,(z+tile)*dx-size));
  g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);
 }
}
