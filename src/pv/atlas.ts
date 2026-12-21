import {director,finalCut} from './director';
import {bridge,channel,contact,hub,rally,buildings} from '../lifeline-map';
import {smooth} from './edit';
import {rand} from './stage';
import {trace} from './continuity';
export type C=CanvasRenderingContext2D;
export function surface(w=1600,h=900){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas.getContext('2d')!;
}
export function label(c:C,text:string,x:number,y:number,size:number,ink='#fff'){
 c.save();c.fillStyle=ink;c.font='bold '+size+'px Arial, sans-serif';c.textAlign='center';c.shadowColor='#00101f';c.shadowBlur=8;c.fillText(text,x,y);c.restore();
}
export function line(c:C,x:number,y:number,a:number,b:number,color:string,w=1){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
}
const points=[[80,109],[190,17],[374,96],[535,44],[785,24],[924,76],[1145,95],[1328,172],[1540,189],[1491,359],[1530,545],[1322,731],[1121,672],[950,774],[733,798],[765,703],[961,611],[1057,509],[986,383],[845,399],[681,323],[576,307],[398,394],[330,522],[455,642],[619,658],[571,792],[388,730],[132,821],[94,682],[198,583],[118,480],[224,342],[121,312],[203,166]];
// Project the harbours at river mouths in the 1600 x 900 camera gate.
const ports=[[334,530],[441,361],[634,313],[813,389],[1051,495],[923,623],[628,679],[497,648],[754,693]];
const tones=['#92cef8','#da8051','#5fdabe'];
export function atlas(){
 const land=new Path2D();let seed=0;
 function coast(x:number,y:number,u:number,v:number){
  if(Math.hypot(u-x,v-y)<5){land.lineTo(u,v);return}
  const r=(rand(++seed)-.5)*.57,a=(x+u)/2+(y-v)*r,b=(y+v)/2+(u-x)*r;
  coast(x,y,a,b);coast(a,b,u,v);
 }
 land.moveTo(80,109);points.forEach(([x,y],i)=>{const [u,v]=points[(i+1)%points.length];coast(x,y,u,v)});land.closePath();
 for(const [x,y] of ports)for(let j=0;j<9;j++){const a=x+rand(++seed)*41-24,b=y+rand(++seed)*24-12;land.moveTo(a,b);land.ellipse(a,b,rand(++seed)*12,rand(++seed)*8,-.6,0,7,true)}
 const sea=surface(),relief=surface(),regions=surface();
 const ocean=sea.createRadialGradient(700,450,0,710,430,940);ocean.addColorStop(0,'#125074');ocean.addColorStop(1,'#051326');sea.fillStyle=ocean;sea.fillRect(0,0,1600,900);
 for(let i=0;i<1600;i+=50){line(sea,i,0,i,900,'#8bcfff18');line(sea,0,i,1600,i,'#8bcfff18')}
 for(let j=12;j>=1;j--){sea.lineWidth=j*6;sea.strokeStyle='#6eeeff12';sea.stroke(land)}
 relief.clip(land);regions.clip(land);relief.fillStyle='#8b886e';relief.fillRect(0,0,1600,900);
 const rock=surface(800,450),raw=rock.createImageData(800,450);
 const noise=(x:number,y:number)=>Math.sin(x*4+Math.sin(y*2.2))+Math.sin(x*1.5-y*2.56)+Math.cos(y*4.1-x*.4);
 const height=new Float32Array(360000);
 for(let i=0;i<height.length;i++){
  const x=i%800,y=i/800|0;
  const ridge=Math.exp(-Math.abs(y-74-x*.15-43*Math.sin(x*.018))*.022);
  height[i]=(ridge+.24)*(Math.abs(noise(x/46,y/44))*22+noise(x/14,y/16)*5+noise(x/5,y/5)*2+rand(i)*4);
  const v=Math.min(224,93+height[i]*.83+(height[i]-(height[i-801]||0))*3.8);
  raw.data.set([v*1.03,v,v*.89,255],i*4);
 }
 rock.putImageData(raw,0,0);relief.drawImage(rock.canvas,0,0,1600,900);
 for(const [x,y,r,i] of [[350,155,385,0],[1110,216,562,1],...ports.map(([x,y])=>[x,y,145,2])]){
  const g=regions.createRadialGradient(x,y,r*.28,x,y,r);g.addColorStop(0,tones[i]);g.addColorStop(1,tones[i]+'00');regions.fillStyle=g;regions.fillRect(0,0,1600,900);
 }
 const layers={ocean:1,relief:1,regions:1,ports:1,routes:1,text:1};
 return {layers,draw(c:C,n:number,p:number,t:number,span?:HTMLImageElement,terrain?:HTMLImageElement){
  // Each region returns to the same full chart before the next
  // approach. Keep the labels and the travelling markers on that chart.
  const local=terrain&&n>=10&&n<=12;
  const a=local?(director?smooth(p,0,.31)*(1-smooth(p,.67,.97)):smooth(p,0,.49)*(1-smooth(p,.78,1))):smooth(p,0,.55);
  const zoom=n===9?3.2-2.2*smooth(p):n===13?(terrain?1+(director?.27:.095)*smooth(p,director?.03:.35,.82):1.35-.35*a):n===27?1+3*smooth(p,0,.56):1+.45*a;
  const x=n===9?685+115*smooth(p):n===10?800-214*a:n===11?800+221*a:n===12?800-78*a:n===27?800-109*a:800;
  const y=n===12?450+106*a:n===10||n===11?450-76*a:n===27?450+63*a:450;
  c.save();c.fillStyle='#081d2e';c.fillRect(0,0,1600,900);c.translate(800,450);c.scale(zoom,zoom);c.translate(-x,-y);
  const alpha=c.globalAlpha;
  if(terrain&&layers.ocean&&layers.relief){
   c.drawImage(terrain,0,0,1600,900);
   c.fillStyle='#00142342';c.fillRect(0,0,1600,900);
   // Plate graticule stays below aviation ink. Accent port chains, not territory.
   for(let i=0;i<1600;i+=100)line(c,i,0,i,900,'#d7faff16',.8);
   for(let j=0;j<900;j+=100)line(c,0,j,1600,j,'#d7faff16',.8);
   if(layers.regions)for(const [i,[u,v]] of ports.entries()){
    const region=i<3?0:i<5?1:2;
    const hot=n===region+10&&a>0;
    const ink=['#a3d9ff','#ffc789','#88ffdf'][region];
    const g=c.createRadialGradient(u,v,1,u,v,hot?23+39*a:23);
    g.addColorStop(0,ink+(hot?Math.round(85*(1+a)).toString(16):'55'));g.addColorStop(1,ink+'00');
    c.fillStyle=g;c.fillRect(u-64,v-64,128,128);
    if(hot){
     c.save();c.globalAlpha*=a;c.strokeStyle=ink;c.lineWidth=1.55;c.beginPath();
     c.arc(u,v,16+9*a,0,7);c.stroke();c.restore();
    }
   }
  }else for(const [key,ctx] of [['ocean',sea],['relief',relief],['regions',regions]] as const){
   c.globalAlpha=alpha*layers[key]*(key==='regions'?(n===9?.67*smooth(p,.66,1):.67):1);
   c.globalCompositeOperation=key==='regions'?'overlay':'source-over';c.drawImage(ctx.canvas,0,0);
  }
  c.globalCompositeOperation='source-over';
  const outage=n===27&&p>.17||n===13&&t>=72.91;
  const reveal=n===9?smooth(p,.32,.73):1;
  const isolate=director&&n===13?smooth(t,69.42,72.46):0;
  c.globalAlpha=alpha*layers.routes*reveal;
  for(const [i,j] of [[0,4],[0,7],[1,2],[3,4],[6,7],[1,8],[7,4],[8,7],[2,3],[1,3],[4,5],[5,8],[0,8]]){
   const [u,v]=ports[i],[b,d]=ports[j];
   if(isolate)c.globalAlpha=alpha*layers.routes*(i===0&&j===4?1:1-.87*isolate);
   if(i===0&&j===4&&outage){
    const a=n===27?(span?smooth(p,.17,.23):1):smooth(t,72.91,73.48),gap=.055*a;
    const x=(s:number)=>u+(b-u)*s,y=(s:number)=>v+(d-v)*s;
    const col=a<.65?'#ffba55':'#ff664c';
    line(c,u,v,x(.5-gap),y(.5-gap),col,4);
    line(c,x(.5+gap),y(.5+gap),b,d,col,4);
    const r=(director?15:10)*a;
    for(const k of [-1,1])line(c,x(.5)-r,y(.5)-r*k,x(.5)+r,y(.5)+r*k,col,4);
    c.save();c.strokeStyle=col;c.lineWidth=2;c.globalAlpha*=.65+.31*Math.sin(7*t);
    c.beginPath();c.arc(x(.5),y(.5),a*25,0,7);c.stroke();c.restore();
    continue;
   }
   const primary=i===0&&j===4;
   line(c,u,v,b,d,'#0010229c',primary?6:3);
   line(c,u,v,b,d,primary?'#f4fcff':'#a0d8fca4',primary?2.55:1.25);
   if(finalCut&&primary&&(n===13||n===12)){
    // Keep the last service on the same line as the port dissolves.
    // It stops at the break instead of looping past the blockade.
    const f=.02+.48*smooth(t,67.37,72.91);
    trace(c,u,v,b,d,f);
   }else trace(c,u,v,b,d,t*.13+i*.17);
  }
  c.globalAlpha=alpha*layers.ports*reveal;
  for(const [x,y] of ports){
   c.strokeStyle='#a9fff3';c.lineWidth=1.4;c.beginPath();c.arc(x,y,8+Math.sin(t*2+x)*3,0,7);c.stroke();
   c.fillStyle='#fff';c.fillRect(x-3,y-3,6,6);
  }
  if((n!==9||p>.76)&&n!==27){
   c.globalAlpha=alpha*layers.text*(n===9?smooth(p,.76,1):1)*(1-.79*isolate);
   ['AURORA','MERIDIAN','FREE PORTS'].forEach((v,i)=>{
    if(!local&&n>=10&&n<=12&&n!==10+i)return;
    const anchor=director&&n===12&&i===2?1073-77*a:[352,1157,1073][i];
    if(Math.abs(anchor-x)*zoom<630){
     const active=n===10+i,cy=[222,253,director?651:673][i],ink=['#d4eeff','#ffdbac','#acffde'][i];
     c.save();c.shadowBlur=9;c.shadowColor='#000811';
     if(local&&!active)c.globalAlpha*=1-smooth(a,.02,.34);
     const weight=active?(local?a:1):0;
     c.fillStyle='#031424ac';const w=(36+10*weight)*v.length*.71+28;
     c.fillRect(anchor-w/2,cy-34,w,47);
     line(c,anchor-w/2,cy+13,anchor+w/2,cy+13,ink,1+2*weight);
     label(c,v,anchor,cy,31+10*weight,ink);c.restore();
    }
   });
   label(c,'I N N E R   S E A',670,453,20,'#d1eafc');
  }
  c.restore();
  if(n===27&&p>.29)tactical(c,p,span);
 }};
}
function tactical(c:C,p:number,span?:HTMLImageElement){
 c.save();c.globalAlpha=smooth(p,.29,.47);c.fillStyle='#081e30';c.fillRect(0,0,1600,900);
 if(span){
  const f=smooth(p,.29,.91),scale=1+.157*f;
  c.translate(800,399);c.scale(scale,scale);c.translate(-783+43*f,-393);
  c.drawImage(span,0,0,1600,900);
  c.fillStyle='#031c3245';c.fillRect(0,0,1600,900);
  c.fillStyle='#000e1c54';c.fillRect(0,0,1600,248);c.fillRect(0,509,1600,391);
  for(let i=0;i<1600;i+=44){line(c,i,0,i,900,'#a3cfff19',1);line(c,0,i,1600,i,'#a3cfff19',1)}
  const stopped=smooth(p,.36,.61),front=428+154*stopped;
  line(c,0,397,front,397,'#9ce4fc',3);
  // A thin pulse searches for a crossing, then dies on the western approach.
  const probe=front+(646-front)*((p*7)%1);
  line(c,front,397,probe,397,'#ffce73',2);
  for(const x of [688,770,854])line(c,x-11,397,x+11,397,'#ff7554a6',3);
  for(let i=0;i<5;i++){
   const x=front-55*i;
   c.fillStyle='#192433';c.fillRect(x-43,390,48,22);
   c.fillStyle='#ffd583';c.fillRect(x-43,390,31,16);c.fillRect(x-9,392,9,13);
   if(p>.62){c.fillStyle='#ff714d';c.fillRect(x-46,391,3,13)}
  }
  for(const x of [671,898]){
   c.fillStyle='#e34b2f9c';c.fillRect(x-7,282,14,144);
   c.strokeStyle='#ff8a5d';c.lineWidth=2;c.beginPath();c.arc(x,363,79+Math.sin(p*32)*6,0,7);c.stroke();
  }
  const lost=smooth(p,.51,.64);
  c.fillStyle='#ff5b39';c.fillRect(646,466,280*lost,4);
  label(c,'RED SPAN',783,211,director?46:39,'#ff9c79');
  if(director){
   const pulse=smooth(p,.776,.839)*(1-smooth(p,.839,.991));
   for(const x of [671,898]){
    c.save();c.globalAlpha*=pulse*.75;c.strokeStyle='#ffd2a2';c.lineWidth=3;
    c.beginPath();c.arc(x,363,87+41*pulse,0,7);c.stroke();c.restore();
   }
  }
  // The mission starts west of the stranded column. The inbound track
  // stops at its rear rather than tracing an impossible crossing.
  const approach=smooth(p,.71,.96);
  if(approach>0){
   const x=98+184*approach,y=573-143*approach;
   c.save();c.globalAlpha*=Math.min(1,approach*5);
   line(c,59,604,x,y,'#80d8ff',2.5);
   c.translate(x,y);c.rotate(-.66);
   c.fillStyle='#b7ecff';c.beginPath();c.moveTo(16,0);c.lineTo(-13,-12);c.lineTo(-6,0);c.lineTo(-13,12);c.fill();
   c.restore();
  }
  label(c,'WEST',222,329,23,'#cdf1ff');
  label(c,'FREIGHT HUB',1139,485,23,'#bde3f1');
  label(c,p<.61?'CONVOY':'CONVOY   /   HALTED',453,554,28,'#ffe2a2');
  c.restore();return;
 }
 c.translate(800,410);const scale=22+6*smooth(p,.29,.9);c.scale(scale,scale);c.translate(-bridge.x,0);
 for(let i=-60;i<60;i+=2){line(c,i,-40,i,40,'#183648',.036);line(c,-50,i,30,i,'#183648',.036)}
 for(const [x,z,w,h] of buildings){c.fillStyle='#224256';c.fillRect(x-w/2,z-h/2,w,h);c.strokeStyle='#537789';c.lineWidth=.045;c.strokeRect(x-w/2,z-h/2,w,h)}
 for(let j=-25;j<25;j+=.2)line(c,channel(j),j,channel(j),j+.26,'#17567a',9.3);
 line(c,-60,0,20,0,'#406079',2.7);line(c,-55,0,bridge.x-5,0,'#75eaff',.23);
 for(const x of [-19,-11]){
  line(c,x,-3.25,x,1.86,'#ff4b39',.8);line(c,x,-3.25,x+2,1.2,'#ffaf8b',.08);
  c.strokeStyle='#ff8d6c';c.beginPath();c.arc(x,0,2.5+Math.sin(22*p)*.47,0,7);c.stroke();
 }
 for(let i=0;i<5;i++){c.fillStyle='#ffcb75';c.fillRect(contact.x-i*1.75,-.75,1.12,.64);c.fillRect(contact.x+.08-i*1.75,-.04,1.1,.64)}
 for(const [node,text,y,color] of [[contact,'CONVOY  /  HALTED',4.3,'#ffda93'],[bridge,'RED SPAN',-5,'#ff8d72'],[hub,'FREIGHT HUB',3,'#99efff'],[rally,'WEST',-2,'#b9d7ef']] as const)label(c,text,node.x,y,1.18,color);
 c.restore();
}
