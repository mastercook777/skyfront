import * as T from 'three';
// Shared muted industrial finish; keep saturated team colors and emissive HUD/FX.
export function militaryMaterial(color:number,metalness=.12,roughness=.76){
 const c=new T.Color(color),hsl={h:0,s:0,l:0};c.getHSL(hsl);if(hsl.s<.70)c.setHSL(hsl.h,hsl.s*.91,hsl.l);
 return new T.MeshStandardMaterial({color:c,metalness,roughness:Math.max(.18,Math.min(.98,roughness))});
}
export function configureBattleLighting(scene:T.Scene){
 scene.background=new T.Color(0x34484b);scene.fog=new T.Fog(0x465853,120,235);
 scene.add(new T.HemisphereLight(0xc9e0ee,0x857b66,1.52));
 const sun=new T.DirectionalLight(0xffe8ca,2.55);sun.position.set(-43,66,-34);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-85,right:85,top:80,bottom:-80,near:8,far:180});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00024;sun.shadow.normalBias=.065;sun.shadow.radius=2;scene.add(sun);
}
export function configureSurfaceSampling(scene:T.Scene,maxAnisotropy:number){
 const seen=new Set<T.Texture>();scene.traverse(o=>{if(!(o instanceof T.Mesh))return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
 if(!(m instanceof T.MeshStandardMaterial)||!m.map||seen.has(m.map))continue;const t=m.map;seen.add(t);if(t.generateMipmaps){t.anisotropy=Math.max(1,Math.min(4,maxAnisotropy));t.needsUpdate=true;}
 }});
}
// Exact boundary coordinates and no faces inside the playable rectangle.
export function peripheralHeight(x:number,z:number,fieldX:number,fieldZ:number){const d=Math.max(Math.abs(x)-fieldX,Math.abs(z)-fieldZ),u=Math.max(0,Math.min(1,(d-4)/22)),fade=u*u*(3-2*u),n=.5+.5*Math.sin(x*.083+Math.sin(z*.08))*Math.cos(z*.098);return fade*(.35+n*5);}
export function peripheralGeometry(fieldX:number,fieldZ:number){
 const axis=(extent:number,field:number)=>[...new Set([...Array.from({length:Math.ceil(extent*2/4)+1},(_,i)=>-extent+Math.min(extent*2,i*4)),-field,field])].sort((a,b)=>a-b);
 const xs=axis(130,fieldX),zs=axis(110,fieldZ),pos:number[]=[],colors:number[]=[],uv:number[]=[],idx:number[]=[];
 const c0=new T.Color(0x7b8a66),c1=new T.Color(0x5e7357),c=new T.Color();
 for(const z of zs)for(const x of xs){const d=Math.max(Math.abs(x)-fieldX,Math.abs(z)-fieldZ),fade=Math.max(0,Math.min(1,d/22)),n=.5+.5*Math.sin(x*.083+Math.sin(z*.08))*Math.cos(z*.098);pos.push(x,peripheralHeight(x,z,fieldX,fieldZ),z);uv.push((x+130)/260,(z+110)/220);c.copy(c0).lerp(c1,n*.65);colors.push(c.r,c.g,c.b);}
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){if(xs[i]>=-fieldX&&xs[i+1]<=fieldX&&zs[j]>=-fieldZ&&zs[j+1]<=fieldZ)continue;const a=j*xs.length+i,b=a+xs.length;idx.push(a,b,b+1,a,b+1,a+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
