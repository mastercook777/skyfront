import {W,PW,pad,make,lids,clamp,ease,tau,windFor,bake,pilotPose,plane,nativeTexture,mapLayer} from './motion.js';

export function pilotCels(pilot,strong=false){
const gust=windFor(strong,false);
// Outer locks are cut directly from the pilot ink. The skyline is the
// original alpha; only the short inside edges need their ink continued.
const airCuts=[
 ['crest',350,-48,156,126,
 'M378 19L383 -9H490L485 42L471 62L457 36C445 20 422 9 389 17Z',
 [455,29,460,45],.55],
 ['ear',162,114,150,132,
 'M180 185L222 197Q238 194 250 179L277 154L299 140L291 176Q257 209 241 212L188 226Z',
 [251,189,287,156],.65],
 ['low',150,75,174,132,
 'M179 153L230 145L250 132Q273 118 293 93L310 109Q282 126 249 157L230 167L181 170Z',
 [248,145,295,112],.66],
 ['high',183,36,192,132,
 'M206 85L231 85L245 99L260 102C288 101 317 69 350 55L358 80C317 93 298 127 247 122L218 121Z',
 [280,103,340,79],.7],
 ['temple',480,69,168,156,
 'M506 110Q535 104 562 143Q570 155 580 169L595 180L616 168L620 201L596 200L576 190Q563 184 547 160L513 134Z',
 [566,166,523,124],.7]
];
function releaseOuter(src){
 const ink=(d,tone,width)=>{src.lineWidth=width;src.strokeStyle=tone;src.stroke(new Path2D(d))};
 const fill=(d,tone)=>{src.fillStyle=tone;src.fill(new Path2D(d))};
 function away(d){src.save();src.globalCompositeOperation='destination-out';fill(d,'#000');src.restore()}
 function bed(d,x,y,u,v,...cols){
  const g=src.createLinearGradient(x,y,u,v);
  cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));fill(d,g)
 }
 // Crown beneath the upper arc. Continue the darker ridge at the part.
 away('M368 -5H488L481 30L469 28L455 26C434 20 419 16 380 20Z');
 bed('M417 20Q442 15 464 39L464 44Q452 30 433 26Z',447,20,443,39,'#281e23','#4e383d','#2f232a');
 ink('M417 20Q442 15 464 39','#21171d',1.25);
 // The lit under-lock follows the sweep of the ear. The interior ink is
 // kept behind the moving edge, including under the two inner sweeps.
 away('M180 189L224 194L241 188L256 185L249 210L226 227L182 223Z');
 bed('M233 221Q236 193 259 180L267 178Q245 196 233 221',231,203,247,214,'#eacacf','#825f65','#392830','#261d25');
 ink('M233 221Q236 193 259 180','#20161e',1.3);
 fill('M235 212Q239 198 255 186Q241 195 235 212','#eacacf');
 away('M170 132L228 143L242 137L261 132L250 158L226 183L182 175Z');
 bed('M230 181Q231 148 272 121L284 124Q246 153 230 181',240,146,254,160,'#f0d1d6','#795861','#35262e','#281e23');
 ink('M230 181Q231 148 272 121','#20161e',1.25);
 fill('M232 174Q236 150 265 128Q243 152 232 174','#f7d8d6');
 away('M200 74L237 82L261 101L288 96L269 116L244 130H207Z');
 bed('M234 145Q240 107 303 88L304 98Q248 114 234 145',248,106,259,123,'#ffdeda','#94686e','#443138','#281e24');
 ink('M234 144Q240 107 299 89','#21171d',1.15);
 fill('M235 139Q245 110 287 95Q251 109 235 139','#f8d8d4');
 bed('M242 146Q248 121 296 97L310 98Q263 113 242 146',258,116,269,129,'#e1b9bd','#704e58','#392931');
 ink('M242 146Q248 121 296 97','#22171f',1.1);
 // Right temple, thin curved back strand visible as the tip lifts.
 away('M572 173L588 176L622 156L624 209L591 204Q588 190 572 183Z');
 bed('M561 165Q590 177 589 212Q585 191 561 170Z',578,171,565,184,'#d9afac','#77525a','#3c2a30','#261b24');
 ink('M569 169Q590 177 589 212','#211720',1.25);
 fill('M578 177Q586 185 588 201Q589 185 578 177','#e6c1bc');
}
// A damped tip responds to changes of pressure as the heavier core
// comes back to rest. All input frequencies wrap at the 12s loop.
const response={
 crest:[.035,.165,3.32,.39,.86],top:[.205,.24,2.17,.64,.46],
 back:[.33,.18,2.75,.5,.73],high:[.255,.24,2.03,.62,.54],
 low:[.105,.184,2.91,.425,.85],ear:[.38,.22,2.48,.51,.82],
 arch:[.16,.235,2.49,.57,.54],wave:[.245,.265,1.89,.66,.59],
 curl:[.086,.159,3.05,.46,.91],temple:[.008,.164,2.97,.435,.83],
 edge:[.182,.226,2.06,.61,.51],hook:[.093,.213,2.53,.57,.57],
 fringe:[.135,.235,2.04,.645,.49],split:[.012,.145,3.1,.45,.81],
 short:[.255,.148,2.39,.59,.48]
};
function tune(l){
 if(response[l.id])[l.delay,l.travel,l.hz,l.damp,l.eddy]=response[l.id];
 l.loose=['low','crest','ear','temple','curl','split','back'].includes(l.id);
 l.free=airCuts.some(q=>q[0]===l.id);
 bake(l,gust);
}

const ashRig=[
 ['crest',.11,.21,2.43,.59,1.8,[[477,57,32,0],[465,30,23,1],[445,13,20,7],[417,7,17,13],[390,13,14,21]]],
 ['top',.20,.24,2.13,.61,.2,[[472,58,48,0],[443,39,36,1],[402,32,24,3],[360,28,19,6],[331,5,20,12]]],
 ['back',.27,.16,2.65,.56,4.2,[[403,49,39,0],[363,48,31,1.7],[324,52,18,6],[296,43,17,14],[284,22,15,22]]],
 ['arch',.16,.21,2.55,.57,3,[[392,59,37,0],[340,62,27,2],[295,75,16,5],[260,102,19,8]]],
 ['high',.20,.23,2.39,.55,5.7,[[382,68,62,0],[336,86,48,1.4],[293,105,33,4],[250,110,23,9],[220,90,21,16]]],
 ['low',.28,.21,2.11,.61,1.1,[[316,101,35,0],[274,127,27,2],[244,150,21,7],[218,159,19,12],[195,153,18,17]]],
 ['ear',.21,.235,2.64,.55,3.9,[[307,149,28,0],[270,174,25,2],[240,201,22,7],[217,210,16,10],[195,201,18,15]]],
 ['neck',.37,.22,1.95,.74,5.8,[[290,195,22,0],[259,213,21,3],[239,234,19,8],[231,261,17,12]]],
 ['nape',.43,.26,2.12,.66,2.8,[[272,211,23,0],[264,245,25,3],[273,274,21,6],[261,296,19,12]]],
 ['nape2',.48,.24,2.5,.64,.4,[[283,255,17,0],[287,290,15,3],[272,312,12,11]]],
 ['cowlick',.04,.165,2.85,.55,5.4,[[499,105,21,0],[524,92,16,-2],[530,67,16,-9],[519,48,14,-16]]],
 ['hook',.01,.20,2.31,.6,2.6,[[509,105,26,0],[541,109,28,-3],[569,122,28,-3],[586,142,29,-2],[585,160,25,-6]]],
 ['temple',.035,.21,2.65,.6,4.5,[[510,112,25,0],[542,128,24,-2],[562,163,24,-4],[590,187,25,-10],[611,180,26,-17]]],
 ['edge',.12,.195,2.14,.61,1.8,[[535,141,20,0],[552,182,19,-1],[565,222,24,-6],[581,244,20,-13],[600,250,20,-18]]],
 ['cheek',.17,.24,2.25,.62,3.6,[[545,190,22,0],[556,229,21,2],[559,258,15,7],[551,282,17,12]]],
 ['under',.25,.24,2.23,.63,5.9,[[546,211,19,0],[539,244,20,2],[532,279,16,5],[541,304,14,9]]],
 ['wave',.28,.24,2.2,.61,.52,[[439,83,34,0],[404,112,32,1],[366,142,29,2],[317,155,23,5],[270,132,18,11]]],
 ['curl',.35,.18,2.63,.61,3.77,[[354,151,27,0],[319,184,21,2],[290,197,17,8],[261,188,16,13]]],
 ['fringe',.125,.23,2.04,.58,1.56,[[476,110,26,0],[468,151,23,2],[462,192,19,6],[452,230,14,11],[426,257,0,14]]],
 ['split',.052,.155,2.55,.55,4.9,[[496,126,12,0],[489,175,13,3],[476,217,9,9],[456,246,0,15]]],
 ['short',.22,.15,2.58,.57,3.7,[[438,119,15,0],[429,160,12,3],[422,194,9,5],[416,222,0,9]]]
].map(([id,delay,travel,hz,damp,phase,knots])=>({id,delay,travel,hz,damp,phase,knots,eddy:.47}));
const ashMap=Object.fromEntries(ashRig.map((l,i)=>[l.id,i]));
let ash,ashRest,ashTex,ashImage,grids,frontLocks;
// Elliptical profile around the longitudinal tangent. Bake spring angles
// once, then sample by absolute time for the same poses on seek and loop.
function scalpWeights(x,y){
 const influences=[];
 const left=(1-ease((x-322)/40))*(1-ease((y-188)/28)*ease((x-275)/16));
 const right=ease((x-505)/33);
 const free=Math.max(1-ease((y-116)/60),left,right);
 if(!free)return influences;
 let total=.06;
 for(let j=0;j<16;j++){
  const l=ashRig[j],K=l.knots;let min=1e6,best;
  for(let i=1;i<K.length;i++){
   const [ax,ay,wa]=K[i-1],[bx,by,wb]=K[i];
   const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
   const h=clamp(((x-ax)*dx+(y-ay)*dy)/len);
   const X=x-ax-h*dx,Y=y-ay-h*dy;
   const err=(X*X+Y*Y)/((wa+h*(wb-wa))**2);
   if(err<min){
    const q=Math.sqrt(len);
    best={j,i,h,n:(dx*Y-dy*X)/q,nx:-dy/q,ny:dx/q};
    min=err
   }
  }
  if(min>5)continue;
  best.weight=Math.exp(-1.38*min)*(l.free?.105:1);
  total+=best.weight;influences.push(best)
 }
 for(const a of influences)a.weight*=free/total;
 return influences;
}
function scalpPoint(p,poses){
 const {x,y,local}=p;
 let dx=0,dy=0,light=0;
 for(let h=0;h<local.length;h++){
  const {j,i,h:u,n,nx,ny,weight:w}=local[h],a=poses[j][i-1],b=poses[j][i];
  const roll=(a.turn+(b.turn-a.turn)*u);
  const contract=n*(Math.cos(roll)-1)*.42;
  dx+=w*(a.dx+(b.dx-a.dx)*u+nx*contract);
  dy+=w*(a.dy+(b.dy-a.dy)*u+ny*contract);
  const shine=Math.exp(-(((n+4-13*roll)/9)**2)); light+=w*(.55*(a.light+(b.light-a.light)*u)+1.55*(shine-.21)*Math.sin(2.85*roll));
 }
 // A broad glancing reflection follows the crown's painted streak, fading at both ends.
 if(x>272&&x<430&&y<140){
  const roll=poses[ashMap.high][2].turn-.35*poses[ashMap.back][2].turn;
  const along=(x-348)*.31+(y-86);
  const rim=Math.exp(-(((along-21*roll)/9)**2));
  light+=1.43*(rim-.21)*Math.sin(roll*3.6)*ease((x-272)/46)*ease((430-x)/60)
 }
 return [x+dx,y+dy+pad,x,y+pad,light]
}
function setupPilot(){
 ashRig.forEach(tune);
 ash=make(PW,960);const src=make(W,960);
 src.translate(0,pad);src.drawImage(pilot,0,0);
 const cut=(d,fill)=>{src.fillStyle=fill;src.fill(new Path2D(d))};
 const shade=(y,z,colors)=>{const g=src.createLinearGradient(0,y,0,z);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g};
 // Hair behind the two airborne curls.
 cut('M270 130Q316 156 366 136L382 139L373 157Q308 184 270 130',shade(130,169,['#45333a','#382930','#2c2026']));
 cut('M262 187Q283 200 323 178L322 199Q285 213 262 187',shade(172,207,['#46353b','#32242b','#291d25']));
 // Warm underpainting for the sliver of forehead exposed by the parting.
 const skin=shade(147,259,['#af6950','#e7a288','#f4b89b','#f6bfa4']);
 cut('M424 153L463 142L493 147L499 171Q494 201 482 218Q468 239 454 250L443 258L430 266L420 265L420 247L437 236L433 218L412 204Z',skin);
 cut('M414 174L438 145L446 160L430 204L421 220L410 216L410 187Z',shade(166,208,['#b97360','#e5a186','#efb299']));
 cut('M396 205L414 210Q433 217 447 225L443 227Q432 225 412 216L396 211Z','#29191d');
 cut('M412 212L435 220L445 225L435 223L415 216Z','#392328');
 cut('M413 217Q433 222 438 229Q426 222 413 219Z','#a46654');
 // Remove the second painted cast shadow that would otherwise stay over the nose.
 cut('M496 165L499 172L504 174Q501 195 481 225L461 239L450 251L444 253L451 227L463 181Z', shade(168,252,['#eba888','#f1b194','#f4b99b','#f5bd9f']));
 cut('M450 248Q468 227 482 224L486 226Q474 234 467 240L450 252Z','#efb797');
 cut('M461 234Q477 222 492 221Q477 223 461 238Z','#ac6a56');
 cut('M463 237Q472 225 499 219L496 224Q479 225 463 237Z','#271920');
 cut('M463 237Q477 226 495 223Q482 226 463 237Z','#171216');
 // Feather only the exposed skin on the sloping join, excluding the ink and eyebrows.
 const brow=src.getImageData(468,pad+170,48,54),pixels=brow.data,rest=pixels.slice();
 for(let y=4;y<50;y++)for(let x=4;x<44;x++){
  const p=4*(y*48+x),d=Math.abs(x-37+.416*y);
  if(rest[p]<220||rest[p+1]<140||d>13)continue;
  let w=0,r=0,g=0,b=0;
  for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++){
   const q=p+4*(48*v+u);
   if(rest[q]<219||rest[q+1]<142)continue;
   const a=Math.exp(-(v*v+u*u)/19);w+=a;r+=a*rest[q];g+=a*rest[q+1];b+=a*rest[q+2];
  }
  const weight=ease((13-d)/6)*ease((y-4)/5)*ease((50-y)/5);
  for(const [j,value] of [r,g,b].entries())pixels[p+j]+=weight*(value/w-rest[p+j])
 }
 src.putImageData(brow,468,pad+170);
 releaseOuter(src);ashTex=nativeTexture(src);
 grids=plane(148,-43,658,347,3,scalpWeights,ashTex,pad);
 ashImage=ash.createImageData(PW,415);
 ash.drawImage(pilot,80,pad);ashRest=ash.getImageData(0,0,PW,415).data;
 for(let y=12;y<402;y++)ashRest.fill(0,4*(y*PW+228),4*(y*PW+738)); setupLocks();
}
const leaves=[...airCuts,
 // Each cel includes the ink contour right up to the tip. The opaque
 // base behind the cut gives the two tips different contact shadows.
 ['wave',240,45,216,150,'M270 132C297 152 340 155 382 121L432 75L443 94Q402 128 381 147C345 177 292 167 270 132',[360,148,419,104],.52],
 ['curl',234,142,132,78,'M261 188Q296 207 330 168L354 157L340 184Q308 222 261 188',[294,191,340,175],.53],
 ['short',380,70,84,168,'M443 110Q416 141 413 174Q411 199 416 221Q423 204 439 178L459 112Z',[420,163,443,105],.55],
 ['split',412,79,102,186,'M457 137L496 115C505 177 486 220 455 246C476 220 473 204 469 189Z',[482,181,483,117],.55],
 ['fringe',390,75,126,198,'M480 88Q443 112 440 160C437 195 443 212 444 224Q444 240 426 257C467 238 492 181 497 117L489 93Z',[460,151,470,91],.49]
];
function setupLocks(){
 const raw=make(W,960),scratch=new ImageData(PW,430);
 frontLocks=leaves.map(([name,x,y,w,h,d,fade,cast])=>{
  const l=ashRig[ashMap[name]],k=l.knots;
  raw.setTransform(1,0,0,1,0,0);raw.clearRect(0,0,W,960);raw.save();raw.translate(0,pad);
  const shape=new Path2D(d);
  raw.clip(shape);raw.drawImage(pilot,0,0);
  if(name==='split'){
    const wash=raw.createLinearGradient(473,182,475,243);
    wash.addColorStop(0,'#32222900');wash.addColorStop(.26,'#392a2cec');wash.addColorStop(1,'#39262c');
    raw.fillStyle=wash;raw.fill(shape);
  }
  if(!l.free){raw.strokeStyle='#201620';raw.lineWidth=2;raw.stroke(shape)}
  else{
   raw.globalCompositeOperation='source-atop';raw.strokeStyle='#21161fd6';raw.lineWidth=2.4;raw.stroke(shape);
  }
  raw.globalCompositeOperation='destination-in';
  const grad=raw.createLinearGradient(...fade);
  grad.addColorStop(0,'#000');grad.addColorStop(.55,'#000e');grad.addColorStop(1,'#0000');
  raw.fillStyle=grad;raw.fillRect(x,y,w,h);raw.restore();
  const tex=nativeTexture(raw);
  // Dark ink and reflected brown rims, no trapped forehead matte.
  if(!l.free&&!['wave','curl'].includes(name)){
   for(let v=177;v<y+h;v++)for(let u=x;u<x+w;u++){
    const a=((v+pad+1)*(W+2)+u+1)*4,weight=tex[a+3]/255;
    if(weight<.002)continue;
    if(tex[a]>145*weight||tex[a]-tex[a+1]>40*weight){
     tex[a]=weight*49;tex[a+1]=weight*35;tex[a+2]=weight*40;
    }
   }
  }

  // Project material coordinates along each sweep, using actual knot spacing.
  // Monotone slices prevent a seam across tight bends of the crest.
  const [vx,vy]=({crest:[-.964,-.266],temple:[.97,.243],high:[-1,0],ear:[-1,0],low:[-1,0],wave:[-1,0],curl:[-.98,.2]})[name]||[-.149,.989];
  const project=(X,Y)=>X*vx+Y*vy;
  const knots=k.map(([x,y])=>project(x,y));
  const normal=(X,Y)=>{
   const q=project(X,Y),r=clamp((q-knots[0])/(knots.at(-1)-knots[0]));
   let j=0;while(j<k.length-2&&q>knots[j+1])j++;
   const b=clamp((q-knots[j])/(knots[j+1]-knots[j]));
   const center=i=>k[j][i]+b*(k[j+1][i]-k[j][i]);
   const dist=(Y-center(1))*vx-(X-center(0))*vy;
   const span=Math.max(6,center(2));
   return {wing:l.free,r,j,b,dist,vx,vy,span,spec:name==='fringe'?1.25:1,slim:l.free?.57:name==='split'?1.04:.84}
  };
  return {l,name,x,y,w,h,cast,tex:tex.slice(0,4*(W+2)*(y+h+pad+4)),grid:plane(x,y,x+w,y+h,2,normal,tex,pad),paper:make(w,h),tile:scratch}
 })
}
function tipPoint(p,pose){
 const {x,y,local:{wing,r,j,b,dist,vx,vy,span,spec,slim}}=p;
 const a=pose[j],e=pose[j+1],blend=k=>a[k]+(e[k]-a[k])*b;
 const turn=blend('turn')*(1.11+.22*(1-r));
 const roll=Math.sin(turn),azimuth=.34*Math.sin(r*3.7);
 const width=Math.sqrt(1-.76*(Math.sin(azimuth+turn)**2))/Math.sqrt(1-.76*Math.sin(azimuth)**2);
 const contract=dist*slim*(width-1)*(1-.58*ease((r-.75)/.25));
 const slide=Math.max(-18,Math.min(18,dist))*roll*.145;
 // Rotate the cross section with the bent spine at the tip.
 const lean=wing?blend('lean')*ease((r-.46)/.48):0;
 const deltaX=blend('dx')-vy*contract+vx*(slide-Math.sin(lean)*dist);
 const deltaY=blend('dy')+vx*contract+vy*(slide-Math.sin(lean)*dist);
 const line=(dist/span-.16-.65*roll)/(.32-.1*Math.abs(roll));
 const glint=Math.exp(-line*line);
 const light=.43*blend('light')+spec*(glint-.23)*Math.sin(2.7*turn)*1.97-.31*roll*roll;
 return [x+deltaX,y+pad+deltaY,x,y+pad,light]
}
function pilotFrame(t){
 const poses=ashRig.map(l=>pilotPose(l,t,gust));
 const data=ashImage.data;
 // Only the live scalp is cleared. Retain the area that never moves.
 data.set(ashRest);
 mapLayer(grids,poses,ashTex,data,scalpPoint);
 ash.putImageData(ashImage,0,0,190,0,562,410);
 ash.save();ash.translate(80,pad);
 const blink=Math.min(...[4.47,10.2].map(i=>Math.abs(t-i)));
 if(blink<.092){ash.save();ash.scale(960/760,960/760);lids(ash,false,blink<.059);ash.restore()}
 for(const {l,name,x,y,w,h,cast,grid,tex,tile,paper} of frontLocks){
  const pose=poses[ashMap[name]];
  tile.data.fill(0,(y+pad)*4*PW,(y+pad+h)*4*PW);
  mapLayer(grid,pose,tex,tile.data,tipPoint);
  paper.putImageData(tile,-80-x,-pad-y);
  ash.save();
  const raised=Math.abs(pose.at(-1).dy)*.13;
  ash.shadowOffsetX=1.9+pose.at(-1).turn;ash.shadowOffsetY=3.4+raised;
  if(l.free){
   ash.globalCompositeOperation='source-atop';ash.shadowOffsetX+=1000;
   ash.shadowBlur=2.1+raised*.45;ash.shadowColor='rgba(21,12,23,.42)';
   ash.drawImage(paper.canvas,x-1000,y);ash.restore();ash.drawImage(paper.canvas,x,y);continue
  }
  ash.shadowColor=(name==='wave'||name==='curl')?'rgba(19,14,24,.36)':'rgba(103,41,26,.37)';ash.shadowBlur=(name==='wave'||name==='curl')?2.8:1.4;
  ash.drawImage(paper.canvas,x,y);ash.restore();
 }
 ash.restore()
}

 setupPilot();
 return t=>{pilotFrame(t);return ash.canvas};
}
