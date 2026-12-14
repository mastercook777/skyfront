import {ease,clamp} from './sortie-timeline';
const W=824,H=464;
type Point=[number,number];
const wide:Point[]=[[508,201],[644,201],[670,223],[670,272],[647,298],[508,298],[485,273],[485,224]];
const close:Point[]=[[369,217],[635,217],[680,247],[680,310],[640,344],[354,344],[324,310],[324,244]];
export function bowGateOpen(progress:number){
 const p=clamp(progress);
 // Hydraulic unlock, controlled heavy travel, then soft seating in the recess.
 return .065*ease((p-.13)/.12)+.935*ease((p-.22)/.63);
}
export function bowEffects(progress:number){
 const p=clamp(progress);
 return {pressure:ease((p-.10)/.09)*(1-ease((p-.49)/.36)),
 vibration:.85*ease((p-.13)/.05)*(1-ease((p-.27)/.12))+.40*ease((p-.75)/.05)*(1-ease((p-.86)/.09)),
 cabinLight:.12,thrust:.86+.10*Math.sin(p*13)+.04*Math.sin(p*31)};
}
export function bowCamera(shot:'fortress'|'gate',progress:number){
 const p=clamp(progress),e=ease(p);
 return shot==='fortress'?{zoom:1.025+.095*e,cx:412+75*e+2.2*Math.sin(p*Math.PI),cy:232+7*e+2.6*Math.sin(p*Math.PI*2)}:{zoom:1.018+.21*ease((p-.45)/.55),cx:412+68*e,cy:232+25*e};
}
function path(c:CanvasRenderingContext2D,points:Point[]){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function crop(c:CanvasRenderingContext2D,img:HTMLImageElement,sx:number,sy:number,sw:number,sh:number,x:number,y:number,w:number,h:number){c.drawImage(img,sx*img.naturalWidth/W,sy*img.naturalHeight/H,sw*img.naturalWidth/W,sh*img.naturalHeight/H,x,y,w,h);}
function gates(c:CanvasRenderingContext2D,texture:HTMLImageElement,poly:Point[],open:number){
 const xs=poly.map(q=>q[0]),ys=poly.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,half=h/2;
 c.save();path(c,poly);c.clip();
 const displacement=(half+6)*open;
 for(const upper of [true,false]){
  const ly=upper?y-displacement:y+half+displacement;
  c.save();c.beginPath();c.rect(x-1,ly-1,w+2,half+2);c.clip();
  c.fillStyle='#48576d';c.fillRect(x-1,ly-1,w+2,half+2);
  if(upper)crop(c,texture,383,164,233,48,x-1,ly-1,w+2,half+2);
  else crop(c,texture,380,349,240,44,x-1,ly-1,w+2,half+2);
  const shade=c.createLinearGradient(0,ly,0,ly+half);shade.addColorStop(0,'rgba(8,16,31,.20)');shade.addColorStop(.6,'rgba(10,20,36,0)');shade.addColorStop(1,'rgba(3,9,17,.42)');
  c.fillStyle=shade;c.fillRect(x,ly,w,half);
  c.strokeStyle='#1c2634';c.lineWidth=Math.max(1,w*.007);c.beginPath();c.moveTo(x,upper?ly+half:ly);c.lineTo(x+w,upper?ly+half:ly);c.stroke();
  c.strokeStyle='#a3aab1';c.lineWidth=Math.max(.5,w*.003);c.beginPath();c.moveTo(x,upper?ly+half-2:ly+2);c.lineTo(x+w,upper?ly+half-2:ly+2);c.stroke();c.restore();
 }c.restore();
}
function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
// Cache the relit cabin once; compress the baked emissive fixtures along with
// their warm spill, without dimming the outer armor or the moving door leaves.
let darkSource:HTMLImageElement|null=null,darkPlate:HTMLCanvasElement|null=null;
function darkCabin(img:HTMLImageElement){
 if(darkSource===img&&darkPlate)return darkPlate;
 const plate=document.createElement('canvas');plate.width=img.naturalWidth;plate.height=img.naturalHeight;
 const c=plate.getContext('2d',{willReadFrequently:true})!;c.drawImage(img,0,0);const pixels=c.getImageData(0,0,plate.width,plate.height),d=pixels.data;
 const left=Math.floor(310*plate.width/W),right=Math.ceil(690*plate.width/W),top=Math.floor(210*plate.height/H),bottom=Math.ceil(350*plate.height/H);
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  const i=(y*plate.width+x)*4,l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
  // Flatten luminous amber into dormant fixtures, preserving panel/rail texture.
  const v=8+43*Math.pow(l/255,.93);d[i]=v*.78;d[i+1]=v*.94;d[i+2]=v*1.15;
 }
 c.putImageData(pixels,0,0);darkSource=img;darkPlate=plate;return plate;
}
function cabin(c:CanvasRenderingContext2D,img:HTMLImageElement,poly:Point[]){
 c.save();path(c,poly);c.clip();c.drawImage(darkCabin(img),0,0,W,H);
 const shade=c.createLinearGradient(0,217,0,346);shade.addColorStop(0,'rgba(2,7,15,.17)');shade.addColorStop(.70,'rgba(2,7,15,.25)');shade.addColorStop(1,'rgba(8,18,30,.06)');c.fillStyle=shade;c.fillRect(310,210,390,150);c.restore();
}
type Nozzle={x:number;y:number;rx:number;ry:number;length:number};
// Traced from the painted 824×464 plate, including the smaller aft outlets.
const nozzles:Nozzle[]=[{x:108,y:319,rx:6,ry:3,length:20},{x:140,y:339,rx:12,ry:5,length:31},{x:224,y:368,rx:16,ry:6,length:42},{x:368,y:380,rx:29,ry:10,length:60},{x:393,y:414,rx:16,ry:6,length:34},{x:489,y:414,rx:35,ry:11,length:58},{x:557,y:414,rx:15,ry:5,length:32},{x:611,y:380,rx:27,ry:9,length:57}];
// Exterior-only matte below hull; no refraction across armor or ship markings.
const airMatte:Point[]=[[0,310],[27,310],[44,319],[93,324],[122,337],[151,353],[183,355],[208,375],[245,380],[283,391],[315,403],[363,403],[383,427],[435,428],[463,434],[524,434],[545,426],[578,423],[596,397],[642,395],[669,363],[696,348],[729,323],[759,303],[824,285],[824,464],[0,464]];
function airWake(c:CanvasRenderingContext2D,img:HTMLImageElement,p:number){
 c.save();path(c,airMatte);c.clip();
 // Displace only small cloud patches, feathered by an elliptical alpha matte.
 // Draw the actual painting texture through flowing narrow strips, no per-frame readback.
 for(const [i,n] of nozzles.entries()){
  const cy=n.y+n.ry+25,rx=n.rx*2.8+10,ry=18+n.rx*.46;
  if(cy-ry>H)continue;
  c.save();c.beginPath();c.ellipse(n.x,cy,rx,ry,0,0,Math.PI*2);c.clip();
  for(let y=Math.max(n.y+n.ry,cy-ry);y<Math.min(H,cy+ry);y+=4){
   const k=1-Math.pow((y-cy)/ry,2),dx=Math.sin(p*13+y*.15+i)*3.5*k;
   c.globalAlpha=.16*Math.max(0,k);crop(c,img,n.x-rx+dx,y,2*rx,4,n.x-rx,y,2*rx,4);
  }c.restore();
  // Expanding downwash mist: soft horizontal wisps, advected outwards.
  for(let j=0;j<5;j++){
   const t=(p*1.48+j*.2+i*.071)%1,side=j%2===0?-1:1;
   const x=n.x+side*(n.rx*.35+t*(n.rx*2.3+14)),y=n.y+n.ry+12+t*22;
   c.save();c.translate(x,y);c.scale(2.9, .64);glow(c,0,0,8+t*16,'rgba(226,239,255,'+(.14*Math.sin(Math.PI*t))+')');c.restore();
  }
 }
 c.restore();
}
// P2.3: separate sky motion from the rigid fortress. The hand-traced holdout
// includes antennas and a narrow original-air margin so the approved silhouette
// remains intact; no generative repaint or hull warping.
const hull:Point[]=[[-5,232],[8,227],[55,211],[66,198],[80,180],[92,166],[101,154],[113,154],[115,139],[122,139],[126,159],[149,154],[152,139],[135,137],[137,130],[194,128],[231,120],[250,106],[256,88],[265,84],[265,73],[261,71],[261,53],[302,51],[302,35],[313,35],[315,52],[342,52],[342,77],[325,78],[324,95],[346,90],[357,84],[371,85],[382,68],[393,56],[388,47],[405,44],[407,31],[416,29],[420,6],[437,0],[485,0],[485,12],[496,7],[519,18],[528,34],[525,47],[555,52],[567,66],[565,85],[543,97],[566,102],[576,91],[576,61],[588,61],[588,101],[626,101],[634,87],[650,80],[666,86],[674,105],[719,117],[735,129],[819,132],[822,144],[767,153],[796,173],[813,197],[811,238],[794,257],[773,275],[747,289],[718,307],[691,326],[670,337],[651,360],[645,386],[625,399],[599,401],[578,423],[550,432],[526,430],[524,437],[461,440],[435,431],[414,430],[381,431],[361,407],[339,406],[313,402],[290,386],[271,381],[251,382],[218,383],[198,366],[185,365],[165,353],[145,350],[127,337],[112,333],[91,318],[70,312],[47,310],[25,299],[7,278],[-5,266]];
let heldSource:HTMLImageElement|null=null,heldShip:HTMLCanvasElement|null=null;
function shipHoldout(img:HTMLImageElement){
 if(heldSource===img&&heldShip)return heldShip;
 const out=document.createElement('canvas');out.width=img.naturalWidth;out.height=img.naturalHeight;
 const c=out.getContext('2d',{willReadFrequently:true})!;c.drawImage(img,0,0);c.globalCompositeOperation='destination-in';
 c.setTransform(out.width/W,0,0,out.height/H,0,0);c.filter='blur(3px)';path(c,hull);c.fillStyle='#fff';c.fill();c.filter='none';
 heldSource=img;heldShip=out;return out;
}
export function highAirMotion(progress:number){
 const p=clamp(progress);
 return {skyX:30-68*p,skyY:-11+7*p,midX:150-370*p,nearX:320-580*p,hover:2.2*Math.sin(p*Math.PI*1.6)};
}
// P2.4: two unique continuous density fields, not multiple copies of a wisp.
// The painted sky remains separate. The field has locally curved, torn edges,
// asymmetric density islands and gaps, so it reads as air rather than ribbons.
const FIELD_W=1600,FIELD_H=520;
const mistFields=new Map<boolean,HTMLCanvasElement>();
export function organicMistMotion(progress:number,foreground:boolean){
 const p=clamp(progress),m=highAirMotion(p);
 return {x:(foreground?m.nearX-390:m.midX-220)+8*Math.sin(p*4+(foreground?1:0)),
 y:-28+(foreground?11:5)*Math.sin(p*3.2+(foreground?.4:1.7)),
 shear:(foreground?.026:.012)*Math.sin(p*4.1+(foreground?.7:2)),
 stretch:1+(foreground?.025:.012)*Math.sin(p*3.8+.6),
 opacity:foreground?.89+.08*Math.sin(p*4.8+.4):.68+.09*Math.sin(p*3.1+1)};
}
function mistField(foreground:boolean){
 const existing=mistFields.get(foreground);if(existing)return existing;
 const tex=document.createElement('canvas');tex.width=800;tex.height=260;const c=tex.getContext('2d',{willReadFrequently:true})!,d=c.createImageData(tex.width,tex.height);
 const seed=foreground?43:109,fract=(x:number)=>x-Math.floor(x);
 const rand=(x:number,y:number)=>fract(Math.sin(x*127.1+y*311.7+seed*73.13)*43758.5453);
 const noise=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),u=ease(x-ix),v=ease(y-iy);return (rand(ix,iy)*(1-u)+rand(ix+1,iy)*u)*(1-v)+(rand(ix,iy+1)*(1-u)+rand(ix+1,iy+1)*u)*v;};
 // x, y, extent x/y, tilt, density: no common size, spacing or angle.
 const islands=foreground?[
 [170,310,180,48,-.16,.80],[480,174,220,48,.10,.78],[770,340,270,63,-.11,.91],
 [935,115,155,37,.18,.55],[1220,242,250,51,-.19,.82],[1510,354,170,76,.07,.68]
 ]:[ [140,126,190,47,-.12,.56],[460,324,210,67,.12,.68],[820,196,290,50,-.04,.67],[1130,390,225,69,-.16,.64],[1470,132,230,42,.08,.58] ];
 for(let y=0;y<tex.height;y++)for(let x=0;x<tex.width;x++){
  const X=x*2,Y=y*2,wx=X+(noise(X/180,Y/90)-.5)*90,wy=Y+(noise(X/145+21,Y/95)-.5)*76;
  let envelope=0;
  for(const [cx,cy,rx,ry,tilt,strength] of islands){const u=(wx-cx)/rx,v=(wy-cy-(wx-cx)*tilt)/ry;envelope=Math.max(envelope,strength*Math.exp(-u*u*1.6-v*v*1.7));}
  const broad=noise(wx/112,wy/52),fold=noise(wx/51+7,wy/23+9),filament=noise(wx/24+noise(wx/105,wy/45)*2.5,wy/10),fine=noise(wx/12,wy/6);
  const n=.48*broad+.29*fold+.17*filament+.06*fine;
  const holes=ease((n-.29)/.43),density=envelope*holes*(.72+.28*fold);
  const fade=ease(X/65)*ease((FIELD_W-X)/65)*ease(Y/38)*ease((FIELD_H-Y)/38);
  const i=(y*tex.width+x)*4;d.data[i]=221+Math.round(13*broad);d.data[i+1]=234+Math.round(10*broad);d.data[i+2]=248;d.data[i+3]=Math.round(255*Math.min(.60,density*.92)*fade);
 }c.putImageData(d,0,0);mistFields.set(foreground,tex);return tex;
}
function highMist(c:CanvasRenderingContext2D,p:number,foreground:boolean){
 const m=organicMistMotion(p,foreground),tex=mistField(foreground);c.save();c.translate(m.x,m.y);c.transform(m.stretch,m.shear,-m.shear*.45,1,0,0);c.globalAlpha=m.opacity;c.drawImage(tex,0,0,FIELD_W,FIELD_H);c.restore();
}
function movingSky(c:CanvasRenderingContext2D,img:HTMLImageElement,p:number){
 const m=highAirMotion(p);const w=W*1.22,h=H*1.22;c.drawImage(img,(W-w)/2+m.skyX,(H-h)/2+m.skyY,w,h);highMist(c,p,false);
}
function engine(c:CanvasRenderingContext2D,n:Nozzle,p:number,i:number){
 const phase=p*17+i*1.79,pulse=.83+.13*Math.sin(phase)+.04*Math.sin(phase*2.7),x=n.x,y=n.y+n.ry*.35;
 const length=n.length*pulse;
 c.save();c.globalCompositeOperation='screen';
 // Broad blue mantle, narrower white-blue core, then advecting shear streaks.
 for(const [j,width,alpha] of [[0,1.10,.38],[1,.65,.65],[2,.28,.87]] as const){
  const len=length*(1-j*.23),r=n.rx*width,g=c.createLinearGradient(x,y,x-4,y+len);
  g.addColorStop(0,'rgba(196,241,255,'+(alpha*pulse)+')');g.addColorStop(.25,'rgba(81,180,255,'+(alpha*.76*pulse)+')');g.addColorStop(.68,'rgba(43,133,255,'+(alpha*.25)+')');g.addColorStop(1,'rgba(32,110,255,0)');
  c.fillStyle=g;c.beginPath();c.moveTo(x-r,y);c.bezierCurveTo(x-r*.80,y+len*.30,x-r*.65-3,y+len*.72,x-5,y+len);c.bezierCurveTo(x+r*.57-3,y+len*.72,x+r*.76,y+len*.30,x+r,y);c.quadraticCurveTo(x,y+n.ry*.7,x-r,y);c.fill();
 }
 for(let j=0;j<5;j++){
  const t=(p*2.4+j*.2+i*.13)%1,xx=x+(j-2)*n.rx*.23-4*t,yy=y+t*length;
  c.strokeStyle='rgba(182,233,255,'+(.22*Math.sin(Math.PI*t)*pulse)+')';c.lineWidth=Math.max(.5,n.rx*.055);c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-1,yy+length*.15);c.stroke();
 }
 c.save();c.translate(x,n.y);c.scale(1,.42);glow(c,0,0,n.rx*1.65,'rgba(65,161,255,'+(.36*pulse)+')');glow(c,0,0,n.rx*.79,'rgba(194,240,255,'+(.45*pulse)+')');c.restore();c.restore();
}
// Cached soft, irregular dust texture: overlapping lobes rather than circles.
let dust:HTMLCanvasElement|null=null;
function dustTexture(){if(dust)return dust;dust=document.createElement('canvas');dust.width=96;dust.height=64;const c=dust.getContext('2d',{willReadFrequently:true})!;
 for(let i=0;i<14;i++){const x=19+(i*31%58),y=19+(i*17%26),r=12+(i*7%13);glow(c,x,y,r,'rgba(224,231,237,.42)');}return dust;}
export function gateShake(p:number){
 const v=bowEffects(p).vibration;
 return {x:3.1*v*Math.sin(p*210),y:2.3*v*Math.sin(p*247),overscan:1.012};
}
function gateVapor(c:CanvasRenderingContext2D,p:number){
 const {pressure}=bowEffects(p);if(pressure<=0)return;
 c.save();const tex=dustTexture();
 // Short pressure jets are rooted on the lower side pistons, before the rolling cloud.
 const jet=ease((p-.115)/.035)*(1-ease((p-.29)/.20));
 for(const side of [-1,1]){const x=side<0?334:666,y=328;c.save();c.translate(x,y);c.scale(side,1);c.rotate(.13);const length=34+35*ease((p-.12)/.20),g=c.createLinearGradient(0,0,length,0);g.addColorStop(0,`rgba(240,247,252,${.92*jet})`);g.addColorStop(.25,`rgba(216,230,241,${.72*jet})`);g.addColorStop(1,'rgba(211,223,234,0)');c.fillStyle=g;c.beginPath();c.moveTo(-3,-4);c.quadraticCurveTo(length*.48,-15,length,0);c.quadraticCurveTo(length*.48,18,-3,4);c.closePath();c.fill();c.restore();}
 // One finite release per piston, no looping smoke or sparks. First fast jets,
 // then heavy rolling lower dust and suspended debris.
 for(const side of [-1,1])for(let j=0;j<7;j++){
  const age=clamp((p-.12-j*.021)/.55);if(age<=0||age>=1)continue;
  const x=(side<0?334:666)+side*(7+age*43)+(j%3-1)*5,y=328+age*17+(j%2)*5;
  c.globalAlpha=pressure*Math.sin(Math.PI*age)*(.82+j%2*.12);c.save();c.translate(x,y);c.rotate(side*.09);const w=35+age*65;c.drawImage(tex,-w/2,-w*.28,w,w*.56);c.restore();
 }
 c.globalAlpha=1;for(let i=0;i<26;i++){
  const age=clamp((p-.14-(i%8)*.009)/.48);if(age<=0||age>=1)continue;const side=i%2?-1:1,x=(side<0?336:664)+side*(age*(22+i%7*8)),y=329+(i%5-2)*3+age*age*20;
  c.fillStyle='rgba(212,208,191,'+(.45*pressure*(1-age))+')';c.fillRect(x,y,.55+i%3*.26,.55+i%3*.20);
 }c.restore();
}
export function renderBow(c:CanvasRenderingContext2D,fortress:HTMLImageElement,gate:HTMLImageElement,shot:'fortress'|'gate',progress:number,skyArt?:HTMLImageElement){
 const p=clamp(progress),cam=bowCamera(shot,p),fx=bowEffects(p),open=shot==='gate'?bowGateOpen(p):0,poly=shot==='gate'?close:wide;
 c.save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);c.clearRect(0,0,W,H);c.fillStyle='#1c518c';c.fillRect(0,0,W,H);
 const dx=Math.max(W-W*cam.zoom,Math.min(0,W/2-cam.cx*cam.zoom)),dy=Math.max(H-H*cam.zoom,Math.min(0,H/2-cam.cy*cam.zoom));
 c.save();
 // Clamp the base framing only. A separate overscanned transform leaves room
 // for the mechanical kick even when the pan is already at the image edge.
 if(shot==='gate'){const k=gateShake(p);c.translate(W/2+k.x,H/2+k.y);c.scale(k.overscan,k.overscan);c.translate(-W/2,-H/2);}
 c.translate(dx,dy);c.scale(cam.zoom,cam.zoom);
 if(shot==='fortress'&&skyArt){
  movingSky(c,skyArt,p);
  c.save();c.translate(0,highAirMotion(p).hover);c.drawImage(shipHoldout(fortress),0,0,W,H);
 }else c.drawImage(shot==='gate'?gate:fortress,0,0,W,H);
 if(shot==='gate')cabin(c,gate,poly);
 gates(c,gate,poly,open);
 if(shot==='fortress'){
  // Retain existing registered lift jets. The new backdrop/foreground are independent.
  airWake(c,skyArt??fortress,p);nozzles.forEach((n,i)=>engine(c,n,p,i));
  if(skyArt){c.restore();highMist(c,p,true);}
 }
 else{
  // Exterior amber service indicators are distinct from internal red/green guides.
  c.save();c.globalCompositeOperation='screen';const v=.065+.045*Math.sin(p*12);for(const q of [[305,266],[695,266]] as Point[])glow(c,q[0],q[1],24,'rgba(255,166,83,'+v+')');c.restore();
  gateVapor(c,p);
 }
 c.restore();
 if(shot==='gate'){const fade=ease((p-.93)/.07)*.23;c.fillStyle='rgba(4,9,18,'+fade+')';c.fillRect(0,0,W,H);}
 c.restore();return {open,zoom:cam.zoom,pressure:shot==='gate'?fx.pressure:0,thrust:shot==='fortress'?fx.thrust:0,cabinLight:fx.cabinLight};
}
