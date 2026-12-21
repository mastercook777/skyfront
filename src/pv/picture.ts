import {answer,canopy} from './response';
import {director,extended,pictureTime,breathing,finalCut} from './director';
import * as T from 'three';
import {stampInsignia} from '../faction-insignia';
import {railIn,byId,smooth,titles,type Line} from './edit';
import {surface,atlas,label,line,type C} from './atlas';
import {Stage,airways,passengerView,escortedFlight,harbor,rand} from './stage';
import {airport,civilian} from './civil';
import {boardFaces,exposure,PlateReview,portPass} from './plate-review';
import {grasp} from './grip';
import {perform} from './acting';
import {service,convoy} from './service';
import {porthole,morning,contactDust,onDeck,consoleInsert,receive,strike} from './continuity';
import {painted,wake} from './painted';
import {enginePass,orePass,streetPass} from './industry';
// Only the two terminal plates share this path. Composite them away
// from the display and publish one opaque frame, including the captions.
function terminalBuffer(display:HTMLCanvasElement){
 const canvas=document.createElement('canvas');
 canvas.width=display.width;canvas.height=display.height;
 return canvas.getContext('2d',{alpha:false,willReadFrequently:true})!;
}
function whiteTerminal(c:C){
 // Below the board, a horizontal strip always crosses the dark mullions
 // and apron, even at the tightest zoom. Never read back the display.
 const w=c.canvas.width;
 const row=c.getImageData(0,Math.floor(c.canvas.height*.65),w,1).data;
 let pale=0;
 for(let i=0;i<row.length;i+=4){
  if(row[i]>230&&row[i+1]>230&&row[i+2]>230)pale++;
 }
 return pale>.95*w;
}
function passStage(n:number,review:PlateReview){
 if(n===3||n===4)return passengerView(n,true);
 if(n===23)return convoy(review.image('voyager'));
 if(n===5)return orePass();
 if(n===6)return enginePass();
 if(n===7)return portPass();
 if(n===8||n===9)return streetPass(n===9);
 if(n===19||n===20)return grasp(n===20);
 if(n===21)return service(n,true);
 if(n===26)return service(n,true);
 return new Stage();
}

const plates={
 sky:'op/sortie/sky-hd.webp',cloud:'op/sortie/cloud-sea-v1.webp',
 ash:'op/cast-v2/pilot.webp',helmet:'op/cast-v2/pilot-helmet.webp',rose:'hub/operator-duty-c2.webp',
 ready:'op/cast-v2/operator.webp',cab:'op/cockpit-frame.webp',pilot:'op/direction/pilot.webp',
 mate:'comms/vf02/helmet.png'
};
type Plate=keyof typeof plates;
function required(n:number):Plate[]{
 if(n===24)return ['mate','ash'];
 if(n===25)return ['sky','rose','ready'];
 if(n===26)return ['ash'];
 if(n===28)return ['helmet','pilot','cab'];
 if([1,2,3,4,5,7,8,9,10,11,12,14,15,16,17,19,20,21,22,23].includes(n))return ['sky','cloud'];
 return [];
}
function light(c:C,x:number,y:number,r:number,col:string){
 const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,col);glow.addColorStop(1,col.slice(0,7)+'00');
 c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
}
function cap(c:C,x:number,y:number,z:number){
 c.save();c.translate(x,y);c.scale(z,z);
 c.fillStyle='#c9d8e0';c.beginPath();c.arc(0,0,132,Math.PI,2*Math.PI);c.lineTo(116,81);c.lineTo(-122,81);c.fill();
 c.fillStyle='#162b47';c.beginPath();c.roundRect(-110,-38,220,116,50);c.fill();
 c.fillStyle='#294983';c.fillRect(-39,-127,78,84);stampInsignia(c,0,-83,70,'#fff');
 for(const k of [-1,1]){c.fillStyle='#8f3a3e';c.fillRect(k*114-14,-13,28,84);line(c,k*124,43,k*92,75,'#eff7fc',21)}
 c.restore();
}
function board(c:C,p:number){
 c.save();c.translate(105,80);c.fillStyle='#102937';c.fillRect(0,0,574,292);
 label(c,'D E P A R T U R E S',215,46,27);
 for(let i=0;i<5;i++){line(c,18,55+i*44,551,55+i*44,'#749aad');label(c,'0'+(7+Math.floor(i/3))+':'+(11+i*9)+'    A'+(13+i*6),144,89+i*44,26);
 const off=p>.05+i*.131;label(c,off?'CANCELLED':'ON TIME',411,89+i*44,26,off?'#ff9c72':'#82edf0')}
 c.restore();
}
function bridge(c:C,p:number){
 c.fillStyle='#101d2b';c.fillRect(0,549,1600,351);
 for(let j=0;j<4;j++)line(c,190+j*450,0,125+j*450,566,'#193144',46);
 for(const x of [0,1048]){
  c.fillStyle='#17283b';c.fillRect(x,448,558,214);
  for(let i=0;i<14;i++)line(c,x+28,476+i*12,x+28+rand(i)*336,476+i*12,'#69b2cb',3);
  light(c,x+357,526,94+26*Math.sin(p*22),'#78fff476');
 }
}
function captionShade(c:C,top:boolean,y:number,opacity=1){
 const edge=top?y+100:y-144;
 const fade=c.createLinearGradient(0,edge,0,top?0:900);
 fade.addColorStop(0,'#03101c00');fade.addColorStop(.64,'#021122ba');fade.addColorStop(1,'#02081687');
 c.save();c.globalAlpha=opacity;c.fillStyle=fade;
 c.fillRect(0,top?0:edge,1600,top?edge:900-edge);c.restore();
}

// Keep the exposure independent of line breaks and short voice pauses.
// Evaluate on the presentation clock so seeks, slow frames and replay agree.
function subtitlesAt(c:C,lines:readonly Line[],clock:number,keys:boolean){
 const above=(line:Line)=>keys&&pictureTime(line.start)>=133&&pictureTime(line.end)<=136.14;
 const active=lines.find(line=>line.start<=clock&&clock<line.end);
 if(finalCut){
  let upper=0,lower=0;
  for(const line of lines){
   const gap=Math.max(line.start-clock,clock-line.end);
   if(gap>=.68)continue;
   const opacity=1-smooth(gap,.32,.68);
   if(above(line))upper=Math.max(upper,opacity);
   else lower=Math.max(lower,opacity);
  }
  if(upper)captionShade(c,true,115,upper);
  if(lower)captionShade(c,false,762,lower);
 }
 if(active)caption(c,active,above(active));
}
function caption(c:C,l:Line,top=false){
 const size=45;
 c.font='600 '+size+'px "Microsoft YaHei", sans-serif';c.textAlign='center';
 const rows=[''];
 for(const letter of l.text.match(/[a-zA-Z0-9'’.,!?…]+ *|./gu)??[]){
  if(c.measureText(rows.at(-1)+letter).width>1300)rows.push('');
  rows[rows.length-1]+=letter;
 }
 // Balance long English lines. Do not strand "all." or "continent,"
 // on their own. Keep the same font and baseline across shot boundaries.
 if(director&&rows.length===2&&l.text.includes(' ')){
  const words=l.text.trim().split(/ +/);
  let score=Infinity;
  for(let i=1;i<words.length;i++){
   const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
   const x=c.measureText(a).width,y=c.measureText(b).width;
   const cost=Math.abs(x-y)+(/ (the|of|to|a|an|and|our|in|for|their|that|across)$/i.test(a)?245:0)
    -(/[,.;:]$/.test(a)?190:0);
   if(Math.max(x,y)<=1300&&cost<score){score=cost;rows.splice(0,2,a,b)}
  }
 }
 const y=top?115:799-58*(rows.length-1);
 if(!finalCut)captionShade(c,top,y);
 if(l.track)line(c,752,y-65,848,y-65,l.track===1?'#ffb9bb':'#a7eef9',4);
 c.strokeStyle='#0a1528aa';c.lineWidth=5;c.lineJoin='round';c.fillStyle='white';
 rows.forEach((r,i)=>{c.strokeText(r,800,y+58*i);c.fillText(r,800,y+58*i)});
}
function create(n:number){
 if(n===3||n===4)return passengerView(n);
 if(n===16)return escortedFlight();
 if(n===7||n===12)return harbor(n);
 if(n===14)return airport(false);
 if(n>=19&&n<=26&&n!==25)return service(n);
 if([5,6,8,9,10,11,15,17].includes(n))return civilian(n);
 return new Stage();
}
export class Picture{
 private renderer:T.WebGLRenderer;
 private images=new Map<Plate,HTMLImageElement>();
 private pending=new Map<Plate,Promise<void>>();
 private stages=new Map<number,Stage>();
 private smoke?:ReturnType<typeof wake>;
 private haze?:HTMLCanvasElement;
 private map?:ReturnType<typeof atlas>;
 private chart?:C;
 private faces?:HTMLCanvasElement;
 private terminal?:C;
 private releaseTerminal(){
  if(!this.terminal)return;
  this.faces=undefined;
  this.terminal.canvas.width=0;
  this.terminal=undefined;
 }
 private dead=false;
 review?:PlateReview;
 private readonly revised=typeof location==='undefined'||!location.pathname.endsWith('/campaign-pv-studio.html')||
  new URLSearchParams(location.search).get('acting')!=='p11';
 trials=new Map<number,ImageBitmap>();
 peak={calls:0,triangles:0,geometries:0};
 constructor(private c:C){
  this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  this.renderer.setSize(c.canvas.width,c.canvas.height,false);
 }
 warm(n:number){
  if(n>28||this.dead)return Promise.resolve();
  // The late acting shots replace the entire blocking cast. Do not
  // download both casts or let an unused fallback fail the performance.
  const review=this.review;
  const replaces=finalCut&&review&&n>=24&&n<=28&&n!==27;
  const load=(k:Plate)=>{
   if(!this.pending.has(k)){
    const im=new Image();this.images.set(k,im);im.src='./'+plates[k];
    this.pending.set(k,im.decode().catch(()=>{
     if(this.dead)return;
     im.src='./'+plates[k]+'?retry=1';
     return im.decode();
    }).catch(()=>{
     this.pending.delete(k);this.images.delete(k);
     if(!this.dead)throw Error('PV media '+k);
    }));
   }
   return this.pending.get(k)!;
  };
  const assets=(replaces?required(n).filter(k=>k==='pilot'):required(n)).map(load);
  if(review)assets.push(review.warm(n).then(async()=>{
   if(replaces&&!this.dead&&!review.get(n))await Promise.all(required(n).map(load));
  }));
  return Promise.all(assets).then(()=>{
   // Build the four transports while looking out of the window. The
   // WebGL surface is private until draw copies it to the visible canvas.
   if(this.dead||!this.review)return;
   // 02 and 03 share the dawn plate. Stage the first visible pass
   // during the black opening, or before admitting a direct 02 seek.
   // compile() alone leaves instance buffers and the first GPU draw
   // for the cut. At p=0 the whole aircraft is outside the frustum.
   if(n===2&&this.review.get(3)&&!this.stages.has(-3)){
    const liner=this.stage(3);
    liner.animate(.58);
    this.renderer.render(liner.scene,liner.eye);
   }
   if(n===5&&!this.stages.has(-105)){
    const route=this.stage(5,true);
    route.animate(0);
    this.renderer.render(route.scene,route.eye);
   }
   // Start the flight shaders during the preceding hold. Keep the actual
   // aircraft draw on its own frame and skip precompilation on direct entry.
   if((n===3||n===4||n===8||n===9||n===21||n===23||
     (finalCut&&[6,16,19,20,26].includes(n)))&&Number(this.c.canvas.dataset.shot)===n-1&&
     this.review.get(n)&&!this.stages.has(-n)){
    const flight=this.stage(n);
    flight.animate(finalCut&&n===26?.42:0);
    if(finalCut){
     // Allocate vertex buffers as well as shaders on the preceding shot.
     // The private target never reaches the display until the cut.
     this.renderer.render(flight.scene,flight.eye);
    }else this.renderer.compile(flight.scene,flight.eye);
   }
  });
 }
 // The hero assemblies have no plate dependencies. Build them while
 // a held image is already on screen and keep the three-stage limit.
 prepareHold(t:number){
  if(!finalCut||!this.review||this.dead)return;
  // Keep CPU work off the impact, aircraft conversion and key strike.
  if(t>=103.11&&t<103.59&&!this.smoke)this.smoke=wake();
  const n=t>=101.04&&t<102.1?21:t>=139.43&&t<139.94?26:0;
  if(!n||this.stages.has(-n))return;
  const stage=this.stage(n,false,true);
  stage.animate(n===21?0:.42);
  this.renderer.render(stage.scene,stage.eye);
 }
 stage(n:number,route=false,advance=false){
  const pass=advance||this.review?.get(n),key=route?-105:pass?-n:n;
  if(!this.stages.has(key)){
   if((n>=9&&n<=13)||n===27)this.map??=atlas();
   const stage=(route?airways():pass?passStage(n,this.review!):this.review&&n===23?service(n,true):create(n)).bake();
   this.stages.set(key,stage);
   if(this.stages.size>3){
    const first=this.stages.keys().next().value!;
    this.stages.get(first)!.dispose();this.stages.delete(first);
   }
  }
  return this.stages.get(key)!;
 }
 draw(n:number,p:number,t:number,subtitles:readonly Line[]=[]){
  if(this.dead)return;
  const clock=t;
  t=pictureTime(t);
  if(breathing){
   // The extra length belongs to the end of the performance. Don't
   // stretch the smoke transition, helmet cuts or latch to fill it.
   if(n===22)p=(t-115.54)/(119-115.54);
   if(n===26)p=(t-140)/13;
  }
  // Preserve the landing on its recorded impact and give the admission
  // to the empty terminal. Keep the console switch tied to the same sample.
  if(director){
   if(n===21)p=(t-111)/5;
   if(n===28)p=t<166?.25*smooth(t,163.68,166):(t-163)/12;
  }
  const route=!!this.review&&n===5&&t<railIn;
  const stage=this.stage(n,route),r=this.renderer;
  if(n===5&&this.review){
   const shot=byId('05')!;
   p=route?(t-shot.start)/(railIn-shot.start):(t-railIn)/(shot.end-railIn);
  }
  if(director&&n===26&&p>.42)p=.42+.58*Math.min(1,(t-145.46)/5.46);
  if(r.getContext().isContextLost())throw Error('PV WebGL lost');
  const pass=route?undefined:this.review?.get(n,p);
  const terminal=finalCut&&pass&&(n===14||(n===22&&t<117.34));
  if(!terminal)this.releaseTerminal();
  const c=terminal?(this.terminal??=terminalBuffer(this.c.canvas)):this.c;
  c.save();c.scale(c.canvas.width/1600,c.canvas.height/900);
  c.fillStyle='#080e17';c.fillRect(0,0,1600,900);
  const plate=(key:Plate,x:number,y:number,w:number,h?:number,alpha=1)=>{
   let im:HTMLImageElement|HTMLCanvasElement=this.images.get(key)!;
   if(key==='cloud'){
    if(!this.haze){
     const cloud=surface(1280,720);cloud.drawImage(im,0,0,1280,720);
     cloud.globalCompositeOperation='destination-in';const g=cloud.createLinearGradient(0,0,0,274);
     g.addColorStop(0,'#fff0');g.addColorStop(1,'#fff');cloud.fillStyle=g;cloud.fillRect(0,0,1280,720);
     this.haze=cloud.canvas;
    }
    im=this.haze;
   }
   c.save();c.globalAlpha=alpha;c.drawImage(im,x,y,w,h??w*im.height/im.width);c.restore();
  };
  if(this.review&&this.c.canvas.dataset.shot!==String(n).padStart(2,'0'))this.review.retain(n);
  const cold=n>=14&&n<=22&&n!==19;
  if(pass&&n!==9){
   if(n===2||n===3||n===4||n===23)morning(c,n,p,this.review!.image);
   else if(n===26&&p>=.42)onDeck(c,this.review!.image,p);
   else if((n===22&&t>=117.34)||n===24||n===25||(n===26&&p<.42))perform(c,n,t,this.review!.image,this.revised);
   else if([7,12,14,22].includes(n)){
    const faces=terminal&&n===14?(this.faces??=boardFaces()):undefined;
    exposure(c,pass,n,p,faces);
    if(terminal&&whiteTerminal(c)){
     // One same-time retry. If still blank, keep the last presentation
     // while the audio and picture clock continue to the next tick.
     exposure(c,pass,n,p,faces);
     if(whiteTerminal(c)){c.restore();return}
    }
   }
   else if(n===28&&p<.25)receive(c,pass,p);
   else painted(c,pass,n,p,n===17?this.review!.image('afterglow'):undefined);
  }
  else if(!pass&&required(n).includes('sky')){
   plate('sky',-96-38*p,-131+68*p,1840,1035);
   if(route){
    if(this.review?.get(5))morning(c,n,p,this.review.image);
    else plate('cloud',-330+290*p,66-92*p,2130,1198,.97);
   }
   if([1,2,3,4,9,16,23].includes(n))plate('cloud',-70-198*p,n===2?113+212*p:312+43*p,1950,1097,.88);
   if(cold){c.fillStyle=n===17?'#00102bea':'#425263b8';c.fillRect(0,0,1600,900)}
   else light(c,270,248,650,'#ffdf98a5');
  }
  if(n===1||n===2){
   const f=n===1?0:smooth(p,0,.83);
   // Finish clearing the foreground bank before the camera tracks
   // the nose. Keep the same sky and exposure on both sides of 9 s.
   const bank=pass?1-smooth(p,.52,1):1;
   plate('cloud',-548+174*f,-291+882*f,2470,1389,.95*bank);
   c.save();c.globalAlpha=bank;light(c,530,317,790,'#ffefcbbf');c.restore();
   c.fillStyle='#091320';c.globalAlpha=.86*(1-f);c.fillRect(0,0,1600,900);c.globalAlpha=1;
   c.fillStyle='#000';c.globalAlpha=n===1?1-.17*smooth(p,director?.49:.875,1):.83*(1-smooth(p,0,.43));c.fillRect(0,0,1600,900);c.globalAlpha=1;
  }
  if(n===9||n===27||n===13)this.map!.draw(c,n,p,t,n===27?pass:undefined,this.review?.terrain());
  if(n===9&&pass&&p<.62){
   // Continue the street tilt under the aircraft. Let the same cloud
   // deck part to reveal the route, without a second aircraft entrance.
   c.save();
   c.globalAlpha=1-smooth(p,.25,.62);
   c.fillStyle='#89aed6';c.fillRect(0,0,1600,900);
   plate('cloud',-370+411*p,-255+520*p,2320,1305,c.globalAlpha);
   c.globalAlpha=1-smooth(p,0,.28);
   painted(c,pass,8,1);
   c.restore();
  }else if(n===9&&!pass&&p<.47){
   const mix=1-smooth(p,.025,.47);
   c.fillStyle='#6a9bc9';c.globalAlpha=mix*.89;c.fillRect(0,0,1600,900);c.globalAlpha=1;
   plate('cloud',-365+350*p,-308+540*p,2250,1266,mix);
  }
  if(pass&&n===21&&p>.59){
   const f=smooth(p,.59,.81);
   c.save();c.translate(810,763);c.scale(1,.142);
   light(c,0,0,430*f+.01,'#080a12df');c.restore();
  }
  if(stage.world.children.length&&!(pass&&n===26&&p<.42)){
   stage.animate(p);
   if(director&&n===20){
    // The recoil impulse reaches the operator a fraction after the flash.
    const dt=Math.max(0,t-109.607),kick=Math.sin(49*dt)*Math.exp(-12*dt);
    stage.eye.setViewOffset(1600,900,7*kick,-12*kick,1600,900);
   }
   r.render(stage.scene,stage.eye);
   const {render,memory}=r.info;
   this.peak.calls=Math.max(render.calls,this.peak.calls);this.peak.triangles=Math.max(render.triangles,this.peak.triangles);this.peak.geometries=Math.max(memory.geometries,this.peak.geometries);
   c.globalAlpha=n===9?1-smooth(p,.62,.89):1;c.drawImage(r.domElement,0,0,1600,900);c.globalAlpha=1;
  }
  if(route){
   plate('cloud',-660+630*p,405-346*smooth(p,.78,1),2580,1451,.68);
   light(c,330,287,719,'#fff4d650');
  }
  if(finalCut&&n===5&&Math.abs(t-railIn)<.46){
   // Follow the aircraft through the upper cloud deck. The top of the
   // viaduct clears first, as the eye follows the engine across frame.
   const age=t-railIn;
   const strength=smooth(age,-.46,-.014)*(1-smooth(age,.02,.46));
   plate('cloud',-518-age*732,-380-340*age,2576,1449,.91*strength);
  }
  if(pass&&n===3){
   plate('cloud',-410-847*p,614-335*Math.sin(p*3),2920,1643,.21*smooth(p,0,.26)*(1-smooth(p,.74,1)));
  }
  if(pass&&n===4&&p<.19){
   c.save();c.globalAlpha=1-smooth(p,0,.19);light(c,1130,482,749,'#ffebbd51');c.restore();
  }
  if(pass&&n===23){
   plate('cloud',-180-577*p,311+61*p,2480,1395,.42);
   light(c,73,239,835,'#ffd39060');
  }
  if(pass&&n===21)contactDust(c,p);
  if(pass&&n===26&&p>=.42){
   const k=smooth(p,.68,.87);
   light(c,1207,126,780,'#9ad6ff36');
   c.save();c.globalAlpha=.48*k;
   light(c,790,744,396,'#badaea77');
   for(let i=0;i<52;i++){
    const age=(p*2.6+rand(i*7))%1;
    c.fillStyle='#f0f6ff';c.globalAlpha=.48*k*Math.sin(age*Math.PI);
    c.fillRect(328+965*rand(i+35)+87*age,808-710*age,1.1+2*rand(i+41),2);
   }
   c.restore();
  }
  if(pass&&n===20&&t>=109.58&&t<110.24){
   const tip=stage.scene.getObjectByName('muzzle')?.getWorldPosition(new T.Vector3()).project(stage.eye);
   if(tip)strike(c,t,800*(1+tip.x),450*(1-tip.y));
  }
  if(pass&&n>=10&&n<=12){
   // Move from place name to the city on the verb. Each place stays
   // on screen until the next name. Only the final turn returns to wide.
   // End on a common chart registration before the next capital.
   // The geography stays put while the highlighted port changes.
   const alpha=director?1-smooth(p,.163,.323)+(n===12?smooth(p,.887,1):
    finalCut?smooth(p,.926,1):0)
    :1-smooth(p,.31,.55)+smooth(p,.835,1);
   if(alpha>0){
    // Composite the opaque chart only once. Layer-by-layer opacity
    // darkens the region art and makes the white routes linger.
    const chart=this.chart??=surface();
    this.map!.draw(chart,n,p,t,undefined,this.review?.terrain());
    c.save();c.globalAlpha=alpha;c.drawImage(chart.canvas,0,0,1600,900);c.restore();
   }
  }else if([10,11,12].includes(n)&&p<.6){
   c.save();c.globalAlpha=1-smooth(p,.32,.6);this.map!.draw(c,n,p,t,undefined,this.review?.terrain());c.restore();
  }
  if(pass&&n===19&&p>.16&&p<.69){
   for(let i=0;i<84;i++){
    const t=p-.16-.23*rand(i+501);
    if(t<=0)continue;
    c.fillStyle=i%3?'#77442b':'#e3ae7c';
    c.fillRect(rand(i+81)*1480+86*t,186+355*rand(i)+3900*t*t,2+4*rand(i+16),4);
   }
  }
  if(n===3&&pass){
   c.save();c.globalAlpha=smooth(p,0,.21)*(1-smooth(p,.81,1));
   light(c,240+886*p,22,496,'#ffedba58');c.restore();
  }else if(n===3||n===16||n===23)light(c,240+886*p,22,496,cold?'#9cbced36':'#ffedba58');
  // A near bank passes the window, outside the cabin seal. Carry the
  // identical foreground through 18 s while the lens clears the frame.
  const windowPass=(n===4&&pass||route&&this.review?.get(5))&&t>17.13&&t<18.82;
  if(windowPass){
   const sweep=smooth(t,17.13,17.96),age=t-18;
   const opacity=sweep*(1-smooth(t,18.04,18.82));
   plate('cloud',-358-202*age,617-1160*sweep-112*age,2680,1508,opacity);
  }
  if(n===4){
   c.save();if(pass)c.globalAlpha=1-smooth(t,17.7,18);
   porthole(c,p,pass?smooth(t,17.23,17.99):0);c.restore();
  }
  if(n===3||n===4||n===16||pass&&(n===8||n===9))c.canvas.dataset.airframe=stage.world.getObjectByName('transport-shell')?.name??'missing';
  else delete this.c.canvas.dataset.airframe;
  if(n===5&&!pass&&!route){c.fillStyle='#1c1b359f';c.fillRect(0,0,Math.max(0,1100-p*1710),900);light(c,1370,150,760,'#ffbf697e')}
  if(n===6&&pass&&p>.688&&p<.89){
   // Two tack welds on the mounting shoes, not the spinning fan.
   for(const [start,x,y] of [[.688,683,341],[.79,878,331]]){
    const dt=(p-start)*6.625;
    if(dt<0||dt>.63)continue;
    c.save();c.globalAlpha=smooth(dt,0,.045)*(1-smooth(dt,.24,.52));
    light(c,x,y,145,'#84dcffbf');light(c,x,y,41,'#f3ffffee');
    for(let j=0;j<40;j++){
     const age=dt-.23*rand(j+313);
     if(age<0||age>.32)continue;
     const dx=rand(j+171)*620-310,dy=rand(j+76)*174-84;
     const u=x+age*dx,v=y+age*dy+1040*age*age;
     line(c,u,v,u+dx*.018,v+(dy+2080*age)*.018,'#ffdc94',2.2);
    }
    c.restore();
   }
  }else if(n===6&&!pass&&p>.69&&p<.89){
   c.save();if(pass)c.translate(-126,-31);
   light(c,814,363,172,'#bafaffdb');for(let j=0;j<57;j++){
    const f=(p*13+rand(j))%1,x=rand(j+73)*450-225;line(c,814+x*f,363+f*f*415,814+x*f*1.07,363+f*f*466,'#ffdd9f',3);
   }
   c.restore();
  }
  // One pane of glass goes dark with the cancellations. Keep the
  // composition locked for its echo in shot 22.
  if(director&&pass&&n===14){
   const fall=smooth(p,.3,1);
   const shade=c.createLinearGradient(0,79,1200,900);
   shade.addColorStop(0,'#101a33c4');shade.addColorStop(1,'#10254841');
   c.save();c.globalAlpha=.64*fall;c.fillStyle=shade;c.fillRect(0,0,1600,900);
   if(finalCut){
    // A cloud cuts the direct sun on the apron and across the chairs.
    // Leave skylight in the unlit areas instead of fading to black.
    const edge=2000-2540*smooth(p,.53,.99);
    const front=c.createLinearGradient(edge,0,edge+497,-188);
    front.addColorStop(0,'#19345200');front.addColorStop(1,'#1b345a69');
    c.globalAlpha=1;c.fillStyle=front;c.fillRect(0,0,1600,900);
   }
   c.restore();
  }
  if(n===14&&!pass)board(c,p);
  if(n===15&&!pass)for(let j=0;j<15;j++){c.strokeStyle='#1b2c37';c.lineWidth=18;c.beginPath();c.ellipse(57+26*j,65*j-41,29,61,-.36,0,7);c.stroke()}
  if(n===17&&!pass)light(c,891,431,940,'#ff9e54'+Math.floor(252*Math.exp(-Math.abs(p-.28)*24)).toString(16).padStart(2,'0'));
  if(director&&n===16){
   const bank=smooth(t,88.36,89.99);
   c.save();c.globalAlpha=bank*.57;c.fillStyle='#03102a';c.fillRect(0,0,1600,900);c.restore();
  }
  if(n===18||(pass&&n===19&&t<100.84)){
   const modern=!!this.review;
   c.save();
   c.globalAlpha=n===19?1-smooth(t,100,100.63):1;
   c.fillStyle='#000';c.fillRect(0,0,1600,900);
   c.globalAlpha=n===19?1-smooth(t,100,100.46):smooth(p,0,modern?.115:.35);
   label(c,titles.date,800,365,51,'#ffcf93');
   c.globalAlpha=n===19?1-smooth(t,100.1,director?100.47:100.84):modern?smooth(p,extended?.64:director?.708:.74,extended?.738:director?.83:.957):smooth(p,.39,.75);
   label(c,titles.war,800,470,73);c.restore();
  }
  if(n===19&&!pass)light(c,213,135,813,'#ffbb609f');
  if(pass&&(n===20||n===21)){
   for(const at of [109.58,111.7,113.68,113.96,114.49]){
    const f=t-at;
    if(f<0||f>.32)continue;
    const tip=stage.scene.getObjectByName('muzzle')?.getWorldPosition(new T.Vector3()).project(stage.eye);
    const x=tip?800*(1+tip.x):at<113?190:1410;
    const y=tip?450*(1-tip.y):578;
    c.save();c.globalAlpha=Math.exp(-13*f);
    light(c,x,y,339+470*f,'#ffaf58d8');light(c,x,y,100,'#fff7ddfa');
    c.restore();
   }
  }
  if(n===21)light(c,803,772,522*p,'#d1ab7478');
  if(pass&&(n===21||n===22)){
   const plume=director?116+(t-115.54)*1.48:t;
   if(plume>115.09&&plume<116.75){
    this.smoke??=wake();this.smoke(c,plume);
   }
  }
  if(n===22&&!pass)for(let i=0;i<17;i++)line(c,800,335,800+(rand(i)-.5)*810,rand(i+20)*771,'#edfaff9c',2);
  if(n===23&&p<.81){
   c.save();c.globalAlpha=smooth(p,0,director?.103:.2)*(1-smooth(p,.59,.81));
   if(director){
    light(c,205,118,548,'#071838b5');
    c.shadowColor='#07101f';c.shadowBlur=10;
   }
   label(c,titles.year,260,167,director?57:49);c.restore();
  }
  if(n===24&&!pass){
   plate('mate',35,124+8*Math.sin(9*p),642);
   c.save();c.translate(1580,0);c.scale(-1,1);plate('ash',0,72+16*smooth(p,.36,.49)-17*smooth(p,.49,.63),628);c.restore();
   line(c,0,676,1600,676,'#293644',36);line(c,0,662,1600,662,'#ffbb62',8);
   cap(c,750,595,.79);light(c,512,156,548,'#ffb46d51');
  }
  if(n===25&&!pass){
   bridge(c,p);
   if(p<.43)plate('rose',417-p*56,60,718);
   else plate('ready',533,30+8*Math.sin(p*6),706);
   c.fillStyle='#213948';c.beginPath();c.moveTo(0,492);c.lineTo(595,604);c.lineTo(692,900);c.lineTo(0,900);c.fill();
   line(c,0,503,580,614,'#75cad9',6);light(c,411,596,312,'#75e4ff5f');
  }
  if(n===26&&!pass){
   if(p<.42){
    const f=smooth(p,0,.34);
    c.save();
    const mark=f;
    plate('ash',702,47,626);cap(c,631,749-263*smooth(p,.19,.42),1.16);
    c.fillStyle='#162c48';c.fillRect(0,0,1600-1183*mark,900);
    stampInsignia(c,800-593*mark,392,589-365*mark,'#f2f4f9');
    label(c,'0 7 2',800-593*mark,680-129*mark,54);c.restore();
   }else for(let i=0;i<5;i++)if(p>.46+i*.061)light(c,496+i*145,191,92,'#5feaff87');
  }
  if(n===28){
   if(p<.51){
    if(pass&&p>=.25)consoleInsert(c,this.review!.image,p);
    if(!pass){plate('helmet',468,35+37*smooth(p,.12,.32),665);plate('cab',0,0,1600,900)}
   }
   else if(pass){
    // Red interlock reflected in the canopy. No rail movement or
    // launch flash until the actual hangar gives the green signal.
    const ready=smooth(t,169.22,174.9);
    // The receiver cools as Ash answers, then the red hold takes over.
    const focus=this.revised?smooth(t,169.44,170.38)*(1-smooth(t,170.92,172.07)):0;
    const z=1.02+.061*ready+.026*focus;
    c.save();c.translate(836,407);c.scale(z,z);c.translate(-836,-407);
    plate('pilot',0,0,1600,900);
    if(finalCut){
     answer(c,t-153);
     canopy(c,t-153);
    }
    c.globalCompositeOperation='screen';
    if(focus){
     c.globalAlpha=focus;
     light(c,949,387,383,'#64dbff40');
    }
    const signal=smooth(t,171.62,172.02)*(.64+.36*Math.cos((t-172.05)*8.4));
    c.globalAlpha=signal;
    light(c,153,233,824,'#ff4931a4');
    light(c,568,343,154,'#ff885345');
    c.restore();
   }else plate('pilot',0,0,1600,900);
   c.fillStyle='#011126';c.globalAlpha=(pass?.39:.74)*(1-smooth(p,.07,.72));c.fillRect(0,0,1600,900);c.globalAlpha=1;
   light(c,481,680,635,'#5ad5ff61');
   if(director&&t>171.84){
    // Allow the young voice to answer first. Set type on the dark
    // canopy spar instead of crossing the white shell of his helmet.
    const ink=smooth(t,171.84,172.51)*(1-smooth(t,174.41,174.94));
    c.save();c.globalAlpha=ink;
    light(c,176,153,500,'#02112cda');
    c.shadowBlur=9;c.shadowColor='#050d19';
    c.textAlign='left';c.font='600 32px sans-serif';c.fillStyle='#b6e2f8';
    c.fillText('MISSION 01',111,125);
    c.font='700 67px sans-serif';c.fillStyle='#fff';c.fillText('LIFELINE',107,201);
    c.restore();
   }else if(!director&&p>.54){c.globalAlpha=smooth(p,.54,.68)*(1-smooth(p,.89,.984));label(c,titles.mission,417,142,41);c.globalAlpha=1}
  }
  if(director&&pass&&n===26&&t>=150.14){
   // "The sky would belong to everyone again." Return to the boy's
   // actual left seat. A new camera arc, same four-engine aircraft.
   const seat=this.stage(4),u=(t-150.14)/2.86;
   const open=smooth(t,150.14,150.91);
   seat.animate(.13+.75*u);
   seat.eye.rotateZ(.036*(1-u));
   seat.eye.rotateX(.061*smooth(u,.32,1));
   r.render(seat.scene,seat.eye);
   const glass=this.chart??=surface();
   glass.save();
   morning(glass,4,.13+.75*u,this.review!.image);
   glass.drawImage(r.domElement,0,0,1600,900);
   porthole(glass,.39+.52*u,.41*u);
   glass.restore();
   c.save();c.globalAlpha=open;
   c.drawImage(glass.canvas,0,0,1600,900);
   c.globalAlpha=.66*Math.sin(open*Math.PI);
   light(c,598,65,1190,'#fff3cdbb');
   c.globalAlpha=breathing?smooth(clock,163.39,164.94):.71*smooth(t,152.38,153);
   c.fillStyle='#06162a';c.fillRect(0,0,1600,900);c.restore();
  }
  if(breathing&&pass&&(n===22||n===23)){
   // Carry the sunlit edge of the visor onto the flight deck.
   const wash=smooth(clock,128.12,129.25)*(1-smooth(clock,129.25,130.23));
   c.save();c.globalAlpha=wash*.59;
   light(c,149,328,1330,'#ffe1adba');c.restore();
  }
  if(breathing&&pass&&n===27&&clock<165.67){
   c.save();c.fillStyle='#06162a';c.globalAlpha=1-smooth(clock,165,165.67);
   c.fillRect(0,0,1600,900);c.restore();
  }
  const grade=c.createRadialGradient(820,414,307,800,450,953);
  grade.addColorStop(0,'#00142200');grade.addColorStop(1,'#00122d75');c.fillStyle=grade;c.fillRect(0,0,1600,900);
  const trial=this.trials.get(n);if(trial)c.drawImage(trial,0,0,1600,900);
  // Keep a subtitle on one baseline until its sentence ends. A cut
  // from the fist bump to the keys must not move it across the screen.
  subtitlesAt(c,subtitles,clock,!!pass&&n===25);
  c.restore();
  if(terminal)this.c.drawImage(c.canvas,0,0);
 }
 dispose(){
  this.dead=true;this.review?.dispose();this.releaseTerminal();
  for(const im of this.images.values())im.removeAttribute('src');
  for(const image of this.trials.values())image.close();
  this.stages.forEach(s=>s.dispose());this.stages.clear();
  this.renderer.dispose();this.renderer.forceContextLoss();
 }
}
