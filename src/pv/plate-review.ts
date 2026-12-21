import {director,extended,finalCut} from './director';
import {air,group,rand,Stage} from './stage';
import {line,type C} from './atlas';
import {actingIDs,platePath,pose,reviewIDs} from './plate-ids';
import {smooth} from './edit';

// Optional Studio pass. Both airport images use the original fixed lens.
// The camera in the port travels 12 m along the quay, behind a close crane leg.
export function portPass(){
 const s=new Stage(),plane=air(s),leg=group(s.world,3,0,-10);
 plane.scale.setScalar(.89);
 const rust=0xb6552a,edge=0xe59548,dark=0x4a3232;
 s.box(leg,rust,0,0,0,1.11,14,1.14,0,.19,-.13);
 for(const x of [-.52,.52])s.box(leg,dark,x,0,.63,.15,14,.18,0,0,-.13);
 s.box(leg,edge,.43,0,.73,.055,14,.07,0,0,-.13);
 s.box(leg,rust,1.65,.4,-.3,.78,11,.74,0,0,-.66);
 for(let j=-6;j<=6;j++){
  s.box(leg,dark,-1.36,j*.86,-.8,1.03,.065,.12);
  s.orb(leg,0x774232,j*.099-.37,j*.76,.67,.065,.065,.055);
 }
 for(const x of [-1.83,-.94])s.box(leg,0x614840,x,0,-.8,.08,14,.11);
 for(const x of [4.3,4.39,4.62])s.box(leg,0x333036,x,0,-4,.032,12,.04);
 s.animate=p=>{
  const x=12*(1-(1-p)**2.5);
  s.look(x,0,0,x,0,-100);
  plane.position.set(1+134*p,37+13*p,-162-18*p);
  plane.rotation.set(-.085,1.71,-.07+.095*p,'YXZ');
 };
 return s;
}

function tide(c:C,p:number){
 c.save();c.beginPath();
 // Clip highlights to open water, clear of the freighter, pier and quay.
 c.moveTo(120,203);c.lineTo(304,203);c.lineTo(305,234);c.lineTo(575,248);
 c.lineTo(592,205);c.lineTo(760,205);c.lineTo(760,324);c.lineTo(627,324);
 c.lineTo(203,251);c.lineTo(201,227);c.lineTo(120,227);c.closePath();c.clip();
 c.fillStyle='#fffee3';
 for(let i=0;i<480;i++){
  const x=128+626*rand(i+51),y=202+122*rand(i+811),a=Math.max(0,Math.sin(53*p+rand(i+672)*58));
  c.globalAlpha=.67*a**6;c.fillRect(x+2*Math.sin(p*12+i),y,1+rand(i+430)*6,a*.84);
 }
 c.restore();
}

const times=['07:10','07:25','07:40','08:05','08:20'];
const gates=['A13','A19','B04','C12','C21'];

// Rasterise at a fixed size. Each flap reveals a second face without
// re-hinting a line of skewed, nearly zero-height type during the pull.
export function boardFaces(){
 const sheet=document.createElement('canvas');
 sheet.width=3*80;sheet.height=3*122;
 const c=sheet.getContext('2d')!;
 c.scale(3,3);
 c.fillStyle='#d4e2e4';c.font='bold 11px monospace';
 for(let i=0;i<5;i++){
  c.fillText(times[i],2,16*i+12);c.fillText(gates[i],44,16*i+12);
 }
 c.textAlign='center';c.font='bold 12px monospace';c.shadowBlur=5;
 for(let j=0;j<2;j++){
  c.fillStyle=c.shadowColor=j?'#ffac58':'#98e6ed';
  c.fillText(j?'CANCELLED':'ON TIME',40,94+20*j);
 }
 return sheet;
}

function departures(c:C,p:number,faces?:HTMLCanvasElement){
 // Register five strips to the original sign corners, including its vanishing point.
 const left=47,right=211;
 c.save();
 c.beginPath();c.moveTo(left,48);c.lineTo(right,94);c.lineTo(right,171);c.lineTo(left,147);c.closePath();c.clip();
 const ink=c.createLinearGradient(45,0,212,0);
 ink.addColorStop(0,'#192538');ink.addColorStop(.7,'#101d2d');ink.addColorStop(1,'#263041');
 c.fillStyle=ink;c.fillRect(44,42,176,136);
 for(let i=0;i<5;i++){
  const top=51+i*18.3,tilt=.278-i*.025;
  c.save();c.transform(1,tilt,0,1,52,top);
  const k=smooth(p,.075+i*.119,.136+i*.119);
  const ink=k>.5?'#ffac58':'#98e6ed';
  line(c,0,0,154,0,'#4a5863',.54);
  if(faces){
   c.drawImage(faces,0,48*i,213,48,0,0,71,16);
   const h=16*k;
   if(k<1)c.drawImage(faces,0,249+3*h,240,48-3*h,73,h,80,16-h);
   if(k>0)c.drawImage(faces,0,309,240,3*h,73,0,80,h);
   if(k>0&&k<1){
    c.globalAlpha=4*k*(1-k);
    line(c,73,h,153,h,'#07101e',2.1);
    line(c,73,h-.8,153,h-.8,'#708397',.45);
   }
   c.restore();continue;
  }
  c.font='bold 11px monospace';c.fillStyle='#d4e2e4';
  c.fillText(times[i],2,12);
  c.fillText(gates[i],44,12);
  c.translate(113,7);c.scale(1,Math.max(.025,Math.abs(2*k-1))*.86);
  c.fillStyle=ink;c.textAlign='center';c.shadowColor=ink;c.shadowBlur=3;
  c.font='bold 12px monospace';c.fillText(k>.5?'CANCELLED':'ON TIME',0,4);
  c.restore();
 }
 c.restore();
}

export function exposure(c:C,image:HTMLImageElement,n:number,p:number,faces?:HTMLCanvasElement){
 c.save();
 if(n===7||n===12){
  if(n===7){c.scale(900/324,900/324);c.translate(-39-34*(1-(1-p)**2.5),0)}
  else{
   const sail=director?smooth(p,.12,1):0;
   c.scale(3.63,3.63);c.translate(-268+39*sail,-36-8*sail);
  }
  c.drawImage(image,0,0,760,324);
  tide(c,p);
 }else{
  c.scale(1600/760,900/428);
  if(finalCut&&n===14){
   // Read the board while the shutters clatter. Open out to the family
   // and tower, then lock to exactly the wide lens used after the war.
   // Wait for the last flap to seat at 78.46 s before moving the lens.
   const pull=smooth(p,.5,.95),z=1+.71*(1-pull);
   c.translate((1-z)*92,(1-z)*54);c.scale(z,z);
  }
  c.drawImage(image,0,0,760,428);
  if(n===14)departures(c,extended?p*7/5.66:p,faces);
  // Only loose dust moves in the wreckage. Never move the airfield or camera.
  for(let i=0;i<85;i++){
   const w=n===14?18:67;
   const x=(rand(i+2)*840+w*p)%840-40,y=rand(i+11)*363+42+Math.sin(i+p*4)*3;
   c.fillStyle=n===14?'#fff3c6':'#e2e8eb';
   c.globalAlpha=(.13+.37*rand(i+22))*(.5+.5*Math.sin(i+7*p));
   c.fillRect(x,y,.44+rand(i+1)*1.2,.38+rand(i+7));
  }
 }
 c.restore();
}


export class PlateReview{
 private images=new Map<string,HTMLImageElement>();
 private jobs=new Map<string,Promise<void>>();
 private closed=false;
 private ready=new Set<string>();
 private timers=new Set<number>();
 constructor(private error:(id:string)=>void){}
 warm(n:number){
  return Promise.all(reviewIDs(n).map(id=>this.load(id))).then(()=>{});
 }
 private load(id:string){
  if(!id||this.closed)return Promise.resolve();
  if(!this.jobs.has(id)){
   const im=new Image();
   im.src=platePath(id);
   this.images.set(id,im);
   let timer=0;
   const deadline=new Promise<never>((_,reject)=>{
    timer=window.setTimeout(()=>reject(new Error(id)),5800);
    this.timers.add(timer);
   });
   // A transient edge error must not replace the entire performance with
   // the blocking pass. Retry once inside the original warm-up deadline.
   const decode=im.decode().catch(()=>{
    if(this.closed||this.images.get(id)!==im)return;
    im.src=platePath(id)+'?retry=1';
    return im.decode();
   });
   this.jobs.set(id,Promise.race([decode,deadline]).then(()=>{if(!this.closed)this.ready.add(id)}).catch(()=>{
    im.removeAttribute('src');
    this.images.delete(id);
    this.jobs.delete(id);
    if(!this.closed)this.error(id);
   }).finally(()=>{clearTimeout(timer);this.timers.delete(timer)}));
  }
  return this.jobs.get(id)!;
 }
 get(n:number,p=0){
  const id=actingIDs[n]?.[0]??pose(n,p);
  if(!id||!reviewIDs(n).every(k=>this.ready.has(k)))return;
  return this.images.get(id);
 }
 terrain(){return this.ready.has('terrain')?this.images.get('terrain'):undefined}
 image=(id:string)=>this.images.get(id)!;
 retain(n:number){
  // Keep animation pairs together. Re-decoding an evicted plate is safe on reverse seek.
  const keep=new Set([...reviewIDs(n),...reviewIDs(n+1)]);
  for(const id of this.ready)if(!keep.has(id)){
   this.images.delete(id);this.jobs.delete(id);this.ready.delete(id);
  }
 }
 dispose(){
  this.closed=true;
  for(const timer of this.timers)clearTimeout(timer);
  this.timers.clear();
  for(const im of this.images.values())im.removeAttribute('src');
  this.images.clear();this.jobs.clear();this.ready.clear();
 }
}
