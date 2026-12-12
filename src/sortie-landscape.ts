import * as T from 'three';
import {CHANNELS,LANES,HQ_X} from './map';
import {createHQ,createOutpost,repairMark} from './facilities';
import {bridgeDeckGeometry} from './bridge-art';
import {dressWarfield} from './warfield';
import {ease,clamp} from './sortie-timeline';
import {terrainColor,terrainNoise,environmentStamps} from './terrain-art';
import {sampleRoad,type RoadSample} from './road-network';
import {citySites,cityLots} from './city-layout';
import {defenseWalls,repairStructures} from './warfield-layout';
// A separate OP-only landscape, not the symmetric gameplay world.
// Existing bridge and local action coordinates are deliberately invariant.
const X=156,Z=132;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const fract=(x:number)=>x-Math.floor(x);
const rand=(n:number,s=0)=>fract(Math.sin(n*127.1+s*71.9)*43758.5453);
export function sortieRiver(channel:number,z:number){
 const k=channel<0?0:1,span=Math.sin(z*Math.PI/28)**2;
 const far=ease((Math.abs(z)-31)/32);
 const offset=span*(k===0?3.6*Math.sin(z*.048+.7):4.2*Math.cos(z*.051-.8))+far*(k===0?7.2*Math.sin(z*.038+1):9*Math.sin(z*.044-1));
 return {x:channel+offset,half:2.30+span*(.36+.25*Math.sin(z*.10+k))+far*(.75+.35*Math.sin(z*.07+k))};
}
export function sortieRoad(lane:number,x:number){
 const points=[-X,-54,-12,0,12,54,X],i=Math.max(0,Math.min(points.length-2,points.findIndex(a=>a>=x)-1));
 const a=points[i],b=points[i+1],u=clamp((x-a)/(b-a));
 const sign=(i+lane/28)%2===0?1:-1,amp=i===0||i===5?13:i===1||i===4?6.0:1.1;
 return lane+sign*amp*Math.sin(Math.PI*u)**2*(.78+.22*Math.cos(u*Math.PI*2+lane*.04));
}
export function sortieGroundHeight(x:number,z:number){
 const outer=ease(Math.max((Math.abs(x)-65)/44,(Math.abs(z)-45)/42));
 const bank=Math.min(...CHANNELS.map(c=>Math.abs(x-sortieRiver(c,z).x)));
 return outer*ease((bank-4)/10)*(2.4+9*(.5+.5*Math.sin(x*.047+z*.025))*(.5+.5*Math.cos(z*.065-x*.019)));
}
export function sortieRoadSample(x:number,z:number):RoadSample|null{
 const local=sampleRoad(x,z);
 let best:RoadSample|null=local&&!['military-main','north-crossing','south-crossing'].includes(local.road.id)?local:null;
 for(const lane of LANES){
  const slope=(sortieRoad(lane,x+.1)-sortieRoad(lane,x-.1))/.2;
  const center=Math.abs(z-sortieRoad(lane,x))/Math.hypot(1,slope),width=lane===0?3.7:3.2,edge=center-width/2;
  if(edge<=4.5&&(!best||edge<best.edge))best={road:{id:'cinematic-'+lane,kind:lane===0?'arterial':'street',width,points:[]},center,edge,along:x+X};
 }
 return best;
}
export function sortieBankDistance(x:number,z:number){return Math.min(...CHANNELS.map(c=>{const r=sortieRiver(c,z);return Math.abs(x-r.x)-r.half+2.75;}));}
export function sortieRaidReserve(x:number,z:number,margin=0){return x>16-margin&&x<49+margin&&z>4-margin&&z<25+margin;}
function clearScenery(x:number,z:number,margin:number){
 return sortieBankDistance(x,z)>3.05+margin&&(sortieRoadSample(x,z)?.edge??Infinity)>margin&&
 !sortieRaidReserve(x,z,margin)&&!LANES.some(l=>Math.abs(z-l)<8+margin&&Math.abs(x)<64)&&
 ![...citySites,...cityLots,...defenseWalls,...repairStructures].some(r=>Math.abs(x-r.x)<r.w/2+margin&&Math.abs(z-r.z)<r.d/2+margin)&&
 !(Math.abs(x)>HQ_X-9&&Math.abs(z)<12+margin)&&!LANES.some(l=>Math.hypot(x,z-l)<4+margin);
}
function groundTexture(){
 const n=1152,c=document.createElement('canvas');c.width=c.height=n;const ctx=c.getContext('2d')!;
 const px=(x:number)=>(x+X)*n/(2*X),py=(z:number)=>(Z-z)*n/(2*Z);
 ctx.fillStyle='#78836a';ctx.fillRect(0,0,n,n);
 // Large broken fields, earth tones and hedged, irregular parcels.
 for(let i=0;i<290;i++){
  const x=rand(i,1)*2*X-X,z=rand(i,2)*2*Z-Z,w=4+rand(i,3)*15,d=3+rand(i,4)*12;
  ctx.save();ctx.translate(px(x),py(z));ctx.rotate((rand(i,5)-.5)*1.7);
  const colors=['#68795c','#8e916a','#959273','#7d875f','#a29b79','#63765f','#899179'];
  ctx.fillStyle=colors[Math.floor(rand(i,7)*colors.length)];ctx.globalAlpha=.36+rand(i,8)*.3;
  ctx.beginPath();ctx.moveTo(-w,-d*.62);ctx.lineTo(w*.72,-d);ctx.lineTo(w,d*.64);ctx.lineTo(-w*.78,d);ctx.closePath();ctx.fill();
  if(i%5===0){ctx.strokeStyle='#5c7055';ctx.lineWidth=1.4;ctx.stroke();}
  ctx.restore();
 }
 ctx.globalAlpha=1;
 // Broad soft patches of forest shadow, no repeating map tile.
 for(let i=0;i<90;i++){const x=rand(i,12)*n,z=rand(i,13)*n,r=12+rand(i,14)*55;const g=ctx.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,i%2?'#485e4348':'#b7a77a40');g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2);}
 function stroke(points:readonly [number,number][],width:number,color:string){
  ctx.beginPath();points.forEach(([x,z],i)=>i?ctx.lineTo(px(x),py(z)):ctx.moveTo(px(x),py(z)));ctx.lineWidth=width*n/(2*X);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.stroke();
 }
 for(const lane of LANES){
  const route:[number,number][]=Array.from({length:313},(_,i)=>[i-X,sortieRoad(lane,i-X)]);
  stroke(route,5.0,'#9c987e');stroke(route,3.7,'#68716c');
 }
 for(const side of [-1,1]){
  const track:[number,number][]=Array.from({length:201},(_,i)=>{const z=i-100;return [side*(39+5*Math.sin(z*.065+side)+2*Math.cos(z*.11)),z];});
  stroke(track,2.8,'#a69b7c');stroke(track,1.7,'#887f67');
  // Preserve a local flat staging apron at HQ.
  ctx.fillStyle='#777c72';ctx.fillRect(px(side*HQ_X-6),py(5),12*n/(2*X),10*n/(2*Z));
 }
 const image=ctx.getImageData(0,0,n,n);for(let i=0;i<image.data.length;i+=4){const q=rand(i/4,17)*8-4;for(let k=0;k<3;k++)image.data[i+k]=Math.max(0,Math.min(255,image.data[i+k]+q));}ctx.putImageData(image,0,0);
 // Retain the accepted broad field colors outside the valley. Bake the
 // high-density original material grammar into the same terrain texture,
 // with roads and bank shading sampled in the new cinematic coordinates.
 const final=document.createElement('canvas');final.width=2304;final.height=2048;const fc=final.getContext('2d')!;
 fc.drawImage(c,0,0,final.width,final.height);
 const detail=document.createElement('canvas');detail.width=960;detail.height=672;const dc=detail.getContext('2d')!,data=dc.createImageData(960,672);
 for(let j=0;j<672;j++)for(let i=0;i<960;i++){
  const x=(i/959*2-1)*70,z=(1-j/671*2)*49,k=(j*960+i)*4;
  const a=(1-ease((Math.abs(x)-60)/10))*(1-ease((Math.abs(z)-39)/10));
  const color=terrainColor(x,z,{road:sortieRoadSample(x,z),bank:sortieBankDistance(x,z)});
  data.data[k]=color[0];data.data[k+1]=color[1];data.data[k+2]=color[2];data.data[k+3]=Math.round(a*255);
 }
 dc.putImageData(data,0,0);fc.drawImage(detail,(X-70)*final.width/(2*X),(Z-49)*final.height/(2*Z),140*final.width/(2*X),98*final.height/(2*Z));
 const tex=new T.CanvasTexture(final);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function surface(rows:number[][][],material:T.Material,uvWorld=true){
 const p:number[]=[],uv:number[]=[],idx:number[]=[],cols=rows[0].length;
 for(const row of rows)for(const [x,y,z] of row){p.push(x,y,z);uv.push(uvWorld?(x+X)/(2*X):x/5,uvWorld?(z+Z)/(2*Z):z/10);}
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<cols-1;i++){const a=j*cols+i,b=a+cols;idx.push(a,b,b+1,a,b+1,a+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const m=new T.Mesh(geo,material);m.receiveShadow=true;return m;
}
export function createSortieLandscape(scene:T.Scene){
 const root=new T.Group();root.name='op-cinematic-landscape';scene.add(root);
 const mat=(color:number)=>new T.MeshStandardMaterial({color,roughness:.91});
 const ground=mat(0xffffff);ground.map=groundTexture();
 const detailBytes=new Uint8Array(128*128*4);for(let j=0;j<128;j++)for(let i=0;i<128;i++){const q=128+36*Math.sin(i/128*Math.PI*12+Math.sin(j/128*Math.PI*6))*Math.cos(j/128*Math.PI*8)+24*(rand(i+j*128,55)-.5),k=(i+j*128)*4;detailBytes[k]=detailBytes[k+1]=detailBytes[k+2]=q;detailBytes[k+3]=255;}
 const bump=new T.DataTexture(detailBytes,128,128,T.RGBAFormat);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(80,68);bump.magFilter=T.LinearFilter;bump.minFilter=T.LinearMipmapLinearFilter;bump.generateMipmaps=true;bump.needsUpdate=true;ground.bumpMap=bump;ground.bumpScale=.055;
 const rows:number[][][]=[],waterRows=[[] as number[][][],[] as number[][][]];
 // Each river's bank, bed and surface share exact coordinates for every row.
 for(let z=-Z;z<=Z;z+=1.5){
  const a=sortieRiver(CHANNELS[0],z),b=sortieRiver(CHANNELS[1],z);
  const row:number[][]=[];
  const dry=(l:number,r:number,n:number,skip=false)=>{for(let i=skip?1:0;i<=n;i++){const x=mix(l,r,i/n);row.push([x,sortieGroundHeight(x,z),z]);}};
  const cut=(q:{x:number;half:number},i:number)=>{
   row.push([q.x-q.half,-.44,z],[q.x+q.half,-.44,z],[q.x+q.half+.72,sortieGroundHeight(q.x+q.half+.72,z),z]);
   waterRows[i].push([[q.x-q.half-.40,-.19,z],[q.x+q.half+.40,-.19,z]]);
  };
  dry(-X,a.x-a.half-.72,47);cut(a,0);dry(a.x+a.half+.72,b.x-b.half-.72,10,true);cut(b,1);dry(b.x+b.half+.72,X,47,true);
  rows.push(row);
 }
 root.add(surface(rows,ground));
 const water=mat(0x3b686c);water.roughness=.52;
 const wave=new Uint8Array(128*128*4);for(let j=0;j<128;j++)for(let i=0;i<128;i++){const a=i/128*Math.PI*2,b=j/128*Math.PI*2,w=Math.sin(a*5+b*2+Math.sin(b*3)*.8)*.48+Math.cos(a*11-b*4)*.22+Math.sin(b*7+a*3)*.18,k=(i+j*128)*4;wave[k]=204+w*24;wave[k+1]=224+w*25;wave[k+2]=235+w*20;wave[k+3]=255;}
 const flow=new T.DataTexture(wave,128,128,T.RGBAFormat);flow.colorSpace=T.SRGBColorSpace;flow.wrapS=flow.wrapT=T.RepeatWrapping;flow.magFilter=T.LinearFilter;flow.minFilter=T.LinearMipmapLinearFilter;flow.generateMipmaps=true;flow.needsUpdate=true;water.map=flow;water.bumpMap=flow;water.bumpScale=.09;
 for(const r of waterRows)root.add(surface(r,water,false));
 const bridgeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.83}),rail=mat(0x7b8884);
 const colors=[0x888e84,0x59615e,0x394541,0xb9b193].map(c=>new T.Color(c));
 const deck=bridgeDeckGeometry(colors);
 for(const z of LANES)for(const x of CHANNELS){
  const m=new T.Mesh(deck,bridgeMat);m.position.set(x,0,z);root.add(m);
  for(const s of [-1,1]){const r=new T.Mesh(new T.BoxGeometry(7.5,.16,.18),rail);r.position.set(x,.87,z+s*2.2);root.add(r);
   for(const dx of [-3,0,3]){const post=new T.Mesh(new T.BoxGeometry(.19,.52,.22),rail);post.position.set(x+dx,.7,z+s*2.2);root.add(post);}
  }
 }
 root.add(createHQ(false),createHQ(true),repairMark(false),repairMark(true));for(let i=0;i<3;i++)root.add(createOutpost(i));
 // Keep established military props (including the raid area), but do not
 // instantiate the gameplay terrain atlas, rectangular relief or vegetation.
 dressWarfield(scene);
 const treeSites:{x:number;z:number;h:number}[]=[];
 for(let i=0;i<2100;i++){
  const x=rand(i,23)*2*X-X,z=rand(i,24)*2*Z-Z;
  const outside=Math.abs(x)>65||Math.abs(z)>45;
  const woodland=Math.sin(x*.10+Math.sin(z*.07)*1.6)+Math.cos(z*.12-x*.03);
  if(woodland<(outside?-.05:1.35))continue;
  if(!outside)continue;
  if(CHANNELS.some(q=>{const r=sortieRiver(q,z);return Math.abs(x-r.x)<r.half+2.3;})||LANES.some(l=>Math.abs(z-sortieRoad(l,x))<4.5))continue;
  if(Math.abs(Math.abs(x)-(39+5*Math.sin(z*.065+Math.sign(x))+2*Math.cos(z*.11)))<3.4)continue;
  treeSites.push({x,z,h:1.6+rand(i,25)*2.5});
 }
 const crown=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat(0xffffff),treeSites.length);
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.09,.15,1,6),mat(0x635844),treeSites.length);
 const obj=new T.Object3D(),palette=[0x4b6546,0x59744e,0x647953,0x7b8659,0x3f6048];
 treeSites.forEach(({x,z,h},i)=>{const y=sortieGroundHeight(x,z);obj.position.set(x,y+h*.63,z);obj.scale.set(h*.53,h*.65,h*.45);obj.rotation.set(0,rand(i,26)*6.28,0);obj.updateMatrix();crown.setMatrixAt(i,obj.matrix);crown.setColorAt(i,new T.Color(palette[i%palette.length]));obj.position.set(x,y+h*.26,z);obj.scale.set(1,h*.52,1);obj.updateMatrix();trunks.setMatrixAt(i,obj.matrix);});
 crown.instanceMatrix.needsUpdate=true;trunks.instanceMatrix.needsUpdate=true;crown.computeBoundingSphere();trunks.computeBoundingSphere();root.add(crown,trunks);
 // Restore multi-part vegetation and physical small details. Use the new
 // roads, banks and reserved actor corridors rather than the game map.
 const stamps=environmentStamps().filter(s=>s.kind!=='reed'&&clearScenery(s.x,s.z,s.kind==='scrub'?.65:2.0));
 const local:Array<{x:number;z:number;h:number;yaw:number;kind:string;shade:number}>=stamps.slice();
 for(const c of CHANNELS)for(const side of [-1,1])for(let i=0;i<85;i++){
  const z=-42+i+rand(i,c)*.8,r=sortieRiver(c,z),x=r.x+side*(r.half+1.05+rand(i,side+7)*.6);
  if(LANES.some(l=>Math.abs(l-z)<4.6)||!clearScenery(x,z,.15))continue;
  local.push({x,z,h:.35+rand(i,side+1)*.45,yaw:rand(i,83)*6.28,kind:'reed',shade:rand(i,12)});
 }
 for(let i=0;i<190;i++){const x=(rand(i,91)-.5)*124,z=(rand(i,92)-.5)*82;if(!clearScenery(x,z,.45)||terrainNoise(x*.2,z*.2)<.53)continue;local.push({x,z,h:.18+rand(i,93)*.36,yaw:rand(i,94)*6.28,kind:i%4===0?'rock':'scrub',shade:rand(i,95)});}
 const pieces:{x:number;y:number;z:number;sx:number;sy:number;sz:number;a:number;color:number;geo:number}[]=[];
 for(const s of local){const y=sortieGroundHeight(s.x,s.z),h=s.h,shade=palette[Math.min(4,Math.floor(s.shade*5))];
  if(s.kind==='broadleaf'||s.kind==='conifer'){
   pieces.push({x:s.x,y:y+h*.34,z:s.z,sx:h*.20,sy:h*.68,sz:h*.20,a:s.yaw,color:0x655541,geo:1});
   for(let i=0;i<3;i++){const a=s.yaw+i*2.094,r=s.kind==='conifer'?0:h*(i===0?0:.20);pieces.push({x:s.x+Math.cos(a)*r,y:y+h*(s.kind==='conifer'?.44+i*.22:i===0?.81:.64),z:s.z+Math.sin(a)*r,sx:h*(s.kind==='conifer'?.29-i*.055:.35),sy:h*(s.kind==='conifer'?.55:.37),sz:h*.34,a,color:shade,geo:s.kind==='conifer'?2:0});}
  }else if(s.kind==='reed'){for(let i=0;i<3;i++){const a=s.yaw+i*2.1;pieces.push({x:s.x+Math.cos(a)*.12,y:y+h*.42,z:s.z+Math.sin(a)*.12,sx:.065,sy:h*.86,sz:.065,a,color:0x9a9b60,geo:2});}}
  else pieces.push({x:s.x,y:y+h*.35,z:s.z,sx:h*.78,sy:h*.54,sz:h*.62,a:s.yaw,color:s.kind==='rock'?0x8e8977:shade,geo:0});
 }
 const gs=[new T.IcosahedronGeometry(1,1),new T.CylinderGeometry(.38,.68,1,6),new T.ConeGeometry(1,1,7)];
 for(let g=0;g<3;g++){const list=pieces.filter(p=>p.geo===g);if(!list.length)continue;const inst=new T.InstancedMesh(gs[g],mat(0xffffff),list.length);list.forEach((p,i)=>{obj.position.set(p.x,p.y,p.z);obj.scale.set(p.sx,p.sy,p.sz);obj.rotation.set(0,p.a,0);obj.updateMatrix();inst.setMatrixAt(i,obj.matrix);inst.setColorAt(i,new T.Color(p.color));});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();root.add(inst);}
 return root;
}
