import {riverSection} from './river-art';
import {defenseWalls} from './warfield-layout';
import {roads} from './road-network';
import {citySites,cityLots} from './city-layout';
import {FIELD_X,FIELD_Z,HQ_X,CHANNELS,LANES} from './map';
import type {Owner} from './territory';
type Position={x:number;z:number};
type Post={name:string;z:number;owner:Owner;contested:boolean;threatened:boolean};
type Snapshot={blueHp:number;orangeHp:number;posts:Post[]};
export const formatTime=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
export class Awareness{
 blueSeconds=0;orangeSeconds=0;captures=0;losses=0;blueHp=800;orangeHp=800;alert='';kind='';private ttl=0;private hqTtl=0;private states=new Map<string,{owner:Owner;threatened:boolean}>();
 reset(){this.blueSeconds=this.orangeSeconds=this.captures=this.losses=0;this.blueHp=this.orangeHp=800;this.alert=this.kind='';this.ttl=this.hqTtl=0;this.states.clear();}
 update(dt:number,s:Snapshot){
  this.ttl=Math.max(0,this.ttl-dt);this.hqTtl=Math.max(0,this.hqTtl-dt);
  if(s.blueHp<this.blueHp)this.hqTtl=4;
  this.blueHp=s.blueHp;this.orangeHp=s.orangeHp;
  for(const p of s.posts){
   if(p.owner==='blue')this.blueSeconds+=dt;
   if(p.owner==='orange')this.orangeSeconds+=dt;
   const prev=this.states.get(p.name);
   if(p.owner==='blue'&&prev?.owner!=='blue'){this.captures++;this.alert='OUTPOST '+p.name+' CAPTURED';this.kind='good';this.ttl=3;}
   if(prev?.owner==='blue'&&p.owner!=='blue'){this.losses++;this.alert='OUTPOST '+p.name+' LOST';this.kind='danger';this.ttl=4;}
   else if(p.owner==='blue'&&p.threatened&&!prev?.threatened){this.alert='OUTPOST '+p.name+' UNDER ATTACK';this.kind='danger';this.ttl=4;}
   this.states.set(p.name,{owner:p.owner,threatened:p.threatened});
  }
 }
 get warning(){return this.hqTtl>0?{text:'⚠ HQ UNDER ATTACK',kind:'danger',hq:true}:this.ttl>0?{text:this.alert,kind:this.kind,hq:false}:null;}
}
type MapData={friendlySquad?:Position[];rivalSquad?:Position[];repairs?:readonly {x:number;z:number;owner:Owner;contested:boolean;threatened:boolean;orangeThreatened:boolean}[];fronts?:{z:number;blue:number;orange:number;contact:number|null}[];posts:Post[];friends:Position[];enemies:Position[];friendlyAir?:Position[];enemyAir?:Position[];player:Position|null;rival:Position|null;center:Position;halfX:number;halfZ:number;hqAlert:boolean;heading:number};
// Retain the entire no-crossing band under the visible current. Sample
// the fixed course once, independent of the radar refresh and canvas size.
const radarRivers=CHANNELS.map(x=>{
 const left:Position[]=[],right:Position[]=[];
 for(let z=-FIELD_Z;z<=FIELD_Z;z+=1.5){
  const p=riverSection(x,z);
  left.push({x:x+p.left,z});right.push({x:x+p.right,z});
 }
 return {x,banks:left.concat(right.reverse())};
});
export function drawMinimap(canvas:HTMLCanvasElement,data:MapData){
 const c=canvas.getContext('2d');if(!c)return;const w=canvas.width,h=canvas.height;
 const X=(x:number)=>(x/FIELD_X+1)*w/2,Z=(z:number)=>(z/FIELD_Z+1)*h/2;
 const rect=(x:number,z:number,dx:number,dz:number,fill:string)=>{c.fillStyle=fill;c.fillRect(X(x-dx/2),Z(z-dz/2),dx*w/(2*FIELD_X),dz*h/(2*FIELD_Z));};
 c.clearRect(0,0,w,h);c.fillStyle='#263c34';c.fillRect(0,0,w,h);
 for(const {x,banks} of radarRivers){
  rect(x,0,6.3,FIELD_Z*2,'#38585c');
  c.beginPath();c.moveTo(X(banks[0].x),Z(banks[0].z));
  for(let i=1;i<banks.length;i++)c.lineTo(X(banks[i].x),Z(banks[i].z));
  c.closePath();c.fillStyle='#53869a';c.fill();
 }
 for(const x of [-31,31])rect(x,28,27,22,'#405c3d');
 // Same sampled paths as terrain. Round joins and widths distinguish the lanes.
 for(const p of cityLots)rect(p.x,p.z,p.w,p.d,p.kind==='court'?'#727b70':'#5d6b65');
 for(const p of citySites)rect(p.x,p.z,p.w,p.d,'#92988c');
 c.lineCap='round';c.lineJoin='round';
 for(const p of [...roads].sort((a,b)=>a.width-b.width)){c.strokeStyle=p.kind==='track'?'#8f8064':p.kind==='service'?'#757f73':'#a0a69a';c.lineWidth=Math.max(1,p.width*w/(2*FIELD_X));c.beginPath();p.points.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));c.stroke();}
 c.lineCap='butt';c.lineJoin='miter';
 for(const p of defenseWalls)rect(p.x,p.z,p.w+1,p.d,'#a5b1a4');
 rect(-HQ_X,0,9,9,data.hqAlert?'#ff5953':'#5bc9ff');rect(HQ_X,0,9,9,'#ff9b61');
 for(const p of data.posts){c.beginPath();c.arc(X(0),Z(p.z),5.8,0,Math.PI*2);c.fillStyle=p.owner==='blue'?'#59c9ff':p.owner==='orange'?'#ff9b61':'#e8d7a4';c.fill();c.strokeStyle=p.threatened&&p.owner==='blue'?'#ff5555':'#17262b';c.lineWidth=2;c.stroke();c.fillStyle='#19282e';c.font='bold 8px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(p.name,X(0),Z(p.z));}
 for(const p of data.repairs??[]){const x=X(p.x),z=Z(p.z),active=p.owner==='blue'?!p.threatened:p.owner==='orange'?!p.orangeThreatened:false;c.fillStyle=p.owner==='blue'?'#59c9ff':p.owner==='orange'?'#ff9b61':'#d9d7b4';c.fillRect(x-5,z-5,10,10);c.fillStyle=active?'#234f3d':'#34433e';c.fillRect(x-4,z-4,8,8);c.fillStyle=p.contested?'#ffe1a0':'#d1f4d4';c.fillRect(x-3,z-1,6,2);c.fillRect(x-1,z-3,2,6);}
 // Contact diamonds indicate real nearby opposing weapon ranges, not a scripted front.
 for(const f of data.fronts??[]){if(f.contact===null)continue;const x=X(f.contact),z=Z(f.z);c.save();c.strokeStyle='#ffdf9f';c.lineWidth=1.4;c.setLineDash([2,3]);c.beginPath();c.moveTo(x,z-13);c.lineTo(x,z+13);c.stroke();c.setLineDash([]);c.fillStyle='#ffdf9f';c.beginPath();c.moveTo(x,z-4);c.lineTo(x+4,z);c.lineTo(x,z+4);c.lineTo(x-4,z);c.closePath();c.fill();c.restore();}
 const dots=(arr:Position[],color:string)=>{c.fillStyle=color;for(const a of arr){c.beginPath();c.arc(X(a.x),Z(a.z),1.7,0,Math.PI*2);c.fill();}};
 dots(data.friends,'#80e4ff');dots(data.enemies,'#ffb58b');
 const markSquad=(group:Position[]|undefined,color:string)=>{
  if(!group?.length)return;
  c.save();
  for(const p of group){
   c.beginPath();c.arc(X(p.x),Z(p.z),4.4,0,Math.PI*2);
   c.strokeStyle='#11252e';c.lineWidth=3.5;c.stroke();
   c.strokeStyle=color;c.lineWidth=2;c.stroke();
  }
  c.restore();
 };
 markSquad(data.friendlySquad,'#5dffff');markSquad(data.rivalSquad,'#ff853a');
 const air=(arr:Position[],color:string)=>{c.strokeStyle=color;c.lineWidth=1.6;for(const a of arr){const x=X(a.x),z=Z(a.z);c.beginPath();c.moveTo(x,z-3.5);c.lineTo(x+3.5,z+2.5);c.lineTo(x-3.5,z+2.5);c.closePath();c.stroke();}};air(data.friendlyAir??[],'#a7f2ff');air(data.enemyAir??[],'#ffc39b');
 c.strokeStyle='#e3ecec99';c.lineWidth=1;c.strokeRect(X(data.center.x-data.halfX),Z(data.center.z-data.halfZ),data.halfX*w/FIELD_X,data.halfZ*h/FIELD_Z);
 if(data.rival){c.fillStyle='#ff7d47';c.strokeStyle='#fff0ce';c.lineWidth=1;c.beginPath();const x=X(data.rival.x),z=Z(data.rival.z);c.moveTo(x,z-5);c.lineTo(x+5,z);c.lineTo(x,z+5);c.lineTo(x-5,z);c.closePath();c.fill();c.stroke();}
 if(data.player){c.save();c.translate(X(data.player.x),Z(data.player.z));c.rotate(-data.heading+Math.PI);c.fillStyle='#fff';c.strokeStyle='#1b657f';c.lineWidth=1;c.beginPath();c.moveTo(0,-6);c.lineTo(4,4);c.lineTo(0,2);c.lineTo(-4,4);c.closePath();c.fill();c.stroke();c.restore();}
}
