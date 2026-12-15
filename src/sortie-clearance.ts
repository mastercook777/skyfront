// SORTIE P2.7: illustrated shots, registered lighting and localized action.
// All positions are normalized to the existing 1280 x 720 cinematic canvas.
// Pure song-progress functions: scrubbing does not create new random effects.
const W=1280,H=720;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const S=W/1648;
const T=H/928;
type Point=readonly [number,number];
type Fixture={left:readonly Point[];right:readonly Point[];depth:number};
// Register against the actual dormant red lenses in guide-painted.webp.
const FIXTURES:readonly Fixture[]=[
 {left:[[133,285],[158,294],[131,357],[105,350]],right:[[1506,294],[1531,285],[1560,351],[1537,359]],depth:1},
 {left:[[375,405],[391,412],[375,450],[358,445]],right:[[1274,412],[1290,405],[1307,445],[1291,450]],depth:.69},
 {left:[[508,471],[520,476],[510,505],[498,501]],right:[[1136,476],[1148,471],[1158,501],[1146,505]],depth:.48},
 {left:[[584,507],[592,511],[585,532],[577,528]],right:[[1060,510],[1068,507],[1076,528],[1068,532]],depth:.35},
 {left:[[632,531],[638,535],[633,550],[627,548]],right:[[1013,535],[1019,531],[1025,548],[1019,550]],depth:.26},
 {left:[[667,547],[672,549],[668,561],[663,559]],right:[[979,549],[984,547],[989,559],[984,561]],depth:.19},
 {left:[[690,555],[694,557],[691,567],[687,565]],right:[[953,557],[957,555],[961,565],[957,567]],depth:.14},
 {left:[[708,564],[712,565],[709,573],[705,572]],right:[[936,565],[940,564],[943,572],[939,573]],depth:.11},
 {left:[[724,571],[727,572],[725,578],[722,577]],right:[[923,572],[926,571],[929,577],[926,578]],depth:.085},
 {left:[[735,575],[737,576],[736,581],[733,580]],right:[[912,576],[914,575],[917,580],[914,581]],depth:.06},
 {left:[[745,580],[747,581],[746,585],[744,584]],right:[[902,581],[904,580],[906,584],[904,585]],depth:.045},
];
export function guidePose(p:number){p=clamp(p);return {zoom:1+.105*ease(p),levels:FIXTURES.map((_,i)=>ease((p-i*.073)/.11)),ambient:.62-.44*ease(p/.87)};}
export function pilotPose(p:number){p=clamp(p);return {zoom:1.015+.075*ease(p),link:ease((p-.22)/.17),talk:ease((p-.34)/.10)*(1-ease((p-.82)/.13)),reflect:ease((p-.06)/.19)*(1-ease((p-.72)/.23))};}
export function throttlePose(p:number){p=clamp(p);const q=ease((p-.12)/.58),settle=Math.sin((p-.70)*48)*Math.exp(-Math.max(0,p-.7)*24)*ease((p-.70)/.035);return {travel:q,angle:.045-.285*q+.009*settle,green:p>.72,light:.18+.82*ease((p-.71)/.08),shake:.8*Math.sin(p*48)*ease((p-.12)/.13)*(1-ease((p-.57)/.13))};}
export function throttleCuffExtension(angle:number){return Math.max(0,Math.ceil(695*1.5*Math.abs(Math.sin(angle))+26));}
function reset(c:CanvasRenderingContext2D){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.fillStyle='#07101b';c.fillRect(0,0,W,H);}
function cover(c:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number,fx=.5,fy=.5){const z=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/z,sh=h/z;c.drawImage(img,(img.naturalWidth-sw)*fx,(img.naturalHeight-sh)*fy,sw,sh,x,y,w,h);}
function polygon(c:CanvasRenderingContext2D,pts:readonly Point[]){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*S,y*T):c.moveTo(x*S,y*T));c.closePath();}
function radial(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,stops:readonly (readonly [number,string])[]){c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);for(const [offset,color] of stops)g.addColorStop(offset,color);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
function vignette(c:CanvasRenderingContext2D,strength=.5){const v=c.createRadialGradient(660,340,270,660,340,755);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,`rgba(3,6,14,${strength})`);c.fillStyle=v;c.fillRect(0,0,W,H);}
function light(c:CanvasRenderingContext2D,points:readonly Point[],level:number,depth:number,side:number,green=false){if(level<.002)return;const x=points.reduce((v,p)=>v+p[0],0)/points.length*S,y=points.reduce((v,p)=>v+p[1],0)/points.length*T;
 // Wall/beam spill is broad and anisotropic. Reflections stay on floor below the horizon.
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=level;
 radial(c,x+side*13*depth,y+11*depth,104*depth+4,112*depth+3,[[0,green?'rgba(41,245,131,.40)':'rgba(250,47,22,.40)'],[.34,green?'rgba(20,194,98,.19)':'rgba(206,33,14,.19)'],[1,green?'rgba(0,100,45,0)':'rgba(100,5,0,0)']]);
 const floorY=477+145*depth, floorX=640+(x-640)*1.05;
 radial(c,floorX,floorY,45*depth+2,113*depth+2,[[0,green?'rgba(34,225,120,.30)':'rgba(234,46,24,.30)'],[.24,green?'rgba(25,215,100,.16)':'rgba(225,31,11,.16)'],[1,green?'rgba(0,150,63,0)':'rgba(150,12,0,0)']]);
 radial(c,x,y,44*depth+2,44*depth+2,[[0,green?'rgba(100,255,175,.85)':'rgba(255,97,54,.85)'],[.26,green?'rgba(30,255,112,.44)':'rgba(255,44,16,.44)'],[1,green?'rgba(0,255,100,0)':'rgba(255,25,0,0)']]);
 c.restore();
 c.save();c.globalAlpha=level;polygon(c,points);const g=c.createLinearGradient(x-12*depth,y-24*depth,x+14*depth,y+24*depth);g.addColorStop(0,green?'#a1ffd2':'#ffad78');g.addColorStop(.29,green?'#38f28b':'#ff6243');g.addColorStop(.55,green?'#e4fff0':'#fff0c6');g.addColorStop(1,green?'#1fe477':'#f54628');c.fillStyle=g;c.fill();c.restore();
}
export function renderGuide(c:CanvasRenderingContext2D,img:HTMLImageElement,p:number,green=false,cameraProgress=p){const pose=guidePose(p);pose.zoom=guidePose(cameraProgress).zoom;reset(c);c.save();c.translate(640,452);c.scale(pose.zoom,pose.zoom);c.translate(-640,-452);cover(c,img,0,0,W,H);c.fillStyle=`rgba(1,5,13,${pose.ambient})`;c.fillRect(0,0,W,H);
 for(let i=FIXTURES.length-1;i>=0;i--){const f=FIXTURES[i],level=pose.levels[i];light(c,f.left,level,f.depth,-1,green);light(c,f.right,level,f.depth,1,green);}
 c.save();c.globalCompositeOperation='screen';radial(c,640,451,115,90,[[0,`rgba(173,212,255,${.10+.16*ease(p)})`],[1,'rgba(65,120,180,0)']]);c.restore();c.restore();vignette(c,.38);return pose;}
// Helmet close-up: lock the moving reflection to the painted visor, in image coordinates.
export function renderPilot(c:CanvasRenderingContext2D,pilot:HTMLImageElement,operator:HTMLImageElement,p:number,elapsed:number,staticCockpit?:HTMLImageElement){const pose=pilotPose(p);reset(c);c.save();c.translate(855,340);c.scale(pose.zoom,pose.zoom);c.translate(-855,-340);if(staticCockpit){cover(c,staticCockpit,0,0,W,H);c.fillStyle='rgba(5,14,25,.42)';c.fillRect(0,0,W,H);const z=790/pilot.naturalHeight,iw=pilot.naturalWidth*z;c.drawImage(pilot,790-iw*.56,-12,iw,790);}
 else{cover(c,pilot,0,0,W,H);
 c.save();c.scale(S,T);c.beginPath();c.moveTo(864,340);c.bezierCurveTo(864,232,950,167,1080,142);c.bezierCurveTo(1235,142,1435,211,1495,288);c.bezierCurveTo(1560,365,1508,546,1414,692);c.lineTo(1372,736);c.bezierCurveTo(1322,685,1260,693,1187,708);c.bezierCurveTo(1084,688,938,546,878,462);c.bezierCurveTo(861,430,859,381,864,340);c.closePath();c.clip();
 c.globalCompositeOperation='screen';const x=950+390*ease(p/.9),g=c.createLinearGradient(x-115,180,x+115,235);g.addColorStop(0,'rgba(70,163,220,0)');g.addColorStop(.42,`rgba(69,173,223,${.055*pose.reflect})`);g.addColorStop(.55,`rgba(140,228,255,${.16*pose.reflect})`);g.addColorStop(1,'rgba(69,173,223,0)');c.fillStyle=g;c.fillRect(x-150,110,300,650);c.restore();}c.restore();
 c.fillStyle='rgba(5,12,24,.055)';c.fillRect(0,0,W,H);c.save();c.globalCompositeOperation='screen';radial(c,1150,70,440,160,[[0,'rgba(227,78,36,.12)'],[1,'rgba(227,78,36,0)']]);c.restore();
 // Opaque angled communication insert. It enters left, away from the hero's eyes.
 if(pose.link>.001){const shift=-(1-pose.link)*530; c.save();c.translate(shift,0);c.beginPath();c.moveTo(0,0);c.lineTo(525,0);c.lineTo(376,H);c.lineTo(0,H);c.closePath();c.clip();if(staticCockpit){c.fillStyle='#172b3d';c.fillRect(0,0,540,H);const z=680/operator.naturalHeight,iw=operator.naturalWidth*z;c.drawImage(operator,210-iw*.56,36,iw,680);}else cover(c,operator,0,0,540,H,.54,.48);c.fillStyle='rgba(10,28,47,.13)';c.fillRect(0,0,540,H);const edge=c.createLinearGradient(0,0,540,0);edge.addColorStop(0,'rgba(4,12,24,.02)');edge.addColorStop(1,'rgba(4,12,24,.26)');c.fillStyle=edge;c.fillRect(0,0,540,H);c.restore();c.save();c.translate(shift,0);c.strokeStyle='#89aabd';c.lineWidth=2;c.globalAlpha=.8;c.beginPath();c.moveTo(525,0);c.lineTo(376,H);c.stroke();c.globalAlpha=1;c.fillStyle='rgba(4,15,25,.76)';c.fillRect(32,600,238,37);c.fillStyle='#9dd9e2';c.font='600 15px monospace';c.fillText('COMMS / LINK',44,624);for(let i=0;i<7;i++){const h=3+19*pose.talk*(.28+.72*Math.abs(Math.sin(elapsed*17+i*1.83)));c.fillStyle='#72d4d0';c.fillRect(191+i*9,619-h/2,4,h);}c.restore();}
 vignette(c,.36);return pose;}
// Isolated hand/lever art and the painted console housing are two separate alpha layers.
const throttleBackground=new WeakMap<CanvasRenderingContext2D,{guide:HTMLImageElement;cockpit:HTMLImageElement;guideSrc:string;cockpitSrc:string;plate:HTMLCanvasElement}>();
export function renderThrottle(c:CanvasRenderingContext2D,guide:HTMLImageElement,cockpit:HTMLImageElement,consoleArt:HTMLImageElement,grip:HTMLImageElement,p:number,authorized=false){const pose=throttlePose(p);if(authorized){pose.green=true;pose.light=1;}reset(c);
 const cached=throttleBackground.get(c);
 if(cached&&cached.guide===guide&&cached.cockpit===cockpit&&cached.guideSrc===guide.src&&cached.cockpitSrc===cockpit.src&&cached.plate.width===c.canvas.width&&cached.plate.height===c.canvas.height)c.drawImage(cached.plate,0,0);
 else{c.save();c.filter='blur(7px) brightness(.33) saturate(.8)';cover(c,guide,-30,-30,W+60,H+60,.5,.6);c.restore();
 c.save();c.globalAlpha=.85;c.filter='brightness(.68) saturate(.9)';cover(c,cockpit,-150,-140,W+300,H+390,.5,.9);c.restore();
 const plate=document.createElement('canvas');plate.width=c.canvas.width;plate.height=c.canvas.height;plate.getContext('2d')!.drawImage(c.canvas,0,0);throttleBackground.set(c,{guide,cockpit,guideSrc:guide.src,cockpitSrc:cockpit.src,plate});}
 c.save();c.translate(pose.shake,0);
 const cs=1.48,cx=-28,cy=-5;c.drawImage(consoleArt,cx,cy,420*cs,504*cs);
 const color=pose.green?'72,255,155':'255,65,41',hot=pose.green?'#c1ffe0':'#ffc1a3';
 // Paint the instrument's emissive glass in the perspective of the existing recess.
 c.save();c.translate(cx,cy);c.scale(cs,cs);c.beginPath();c.moveTo(146,155);c.lineTo(419,221);c.lineTo(419,345);c.lineTo(96,281);c.closePath();c.clip();
 c.transform(1,.242,-.397,1,146,155);const glass=c.createLinearGradient(0,0,0,128);glass.addColorStop(0,pose.green?'#102720':'#2b171a');glass.addColorStop(.55,pose.green?'#16382c':'#381c1c');glass.addColorStop(1,pose.green?'#0b1c19':'#1c1117');c.fillStyle=glass;c.fillRect(0,0,330,130);
 c.lineWidth=.8;c.strokeStyle=`rgba(${color},.36)`;c.strokeRect(4,4,306,119);c.strokeStyle=`rgba(${color},.16)`;c.strokeRect(7,7,300,113);
 // Compact instrument typography, with space reserved for the hand at full travel.
 c.textAlign='left';c.textBaseline='middle';c.fillStyle=`rgba(${color},.75)`;c.font='600 10px monospace';c.fillText('CATAPULT  /  01',19,21);c.fillStyle=`rgba(${color},.32)`;c.fillRect(19,33,145,1);
 c.shadowColor=`rgba(${color},.65)`;c.shadowBlur=4;c.fillStyle=hot;c.font='600 25px monospace';c.fillText(pose.green?'LAUNCH':'STANDBY',19,59);c.shadowBlur=0;
 c.fillStyle=`rgba(${color},.78)`;c.font='500 9px monospace';c.fillText(pose.green?'CLEAR TO DEPART':'AWAIT CLEARANCE',19,80);
 for(let i=0;i<9;i++){c.fillStyle=`rgba(${color},${pose.green?.78:i<Math.floor(pose.travel*9)?.67:.19})`;c.fillRect(19+i*13,94,10,4);}
 // Faint raster texture and restrained specular edge, rather than an overlaid neon outline.
 c.fillStyle='rgba(0,0,0,.075)';for(let i=1;i<128;i+=3)c.fillRect(0,i,330,.55);const sheen=c.createLinearGradient(0,0,180,128);sheen.addColorStop(0,'rgba(195,226,239,.065)');sheen.addColorStop(.46,'rgba(195,226,239,.015)');sheen.addColorStop(1,'rgba(195,226,239,0)');c.fillStyle=sheen;c.fillRect(0,0,330,128);c.restore();
 c.save();c.translate(cx,cy);c.scale(cs,cs);c.shadowColor=`rgb(${color})`;c.shadowBlur=5;c.fillStyle=hot;c.beginPath();c.moveTo(34,4);c.lineTo(169,39);c.lineTo(165,56);c.lineTo(32,22);c.closePath();c.fill();c.restore();
 c.save();c.globalCompositeOperation='screen';radial(c,340,345,245,168,[[0,`rgba(${color},${pose.green?.26:.17})`],[1,`rgba(${color},0)`]]);radial(c,100,42,112,52,[[0,`rgba(${color},.44)`],[1,`rgba(${color},0)`]]);c.restore();
 // Positive travel is physical rotation about the bottom of the shaft. Grip, glove and cuff remain registered.
 const gx=500,gy=-25,gs=1.5,px=gx+105*gs,py=gy+504*gs;
 // Fixed cockpit sill behind the moving cuff; it is not attached to the lever.
 c.save();const sill=c.createLinearGradient(0,550,0,720);sill.addColorStop(0,'#34404e');sill.addColorStop(.08,'#202b38');sill.addColorStop(1,'#101923');c.fillStyle=sill;c.beginPath();c.moveTo(810,720);c.lineTo(1120,615);c.lineTo(1280,568);c.lineTo(1280,720);c.closePath();c.fill();c.strokeStyle='#485666';c.lineWidth=2;c.beginPath();c.moveTo(810,720);c.lineTo(1120,615);c.lineTo(1280,568);c.stroke();c.restore();
 // Deep base behind the rotating cutout hides its lower crop outside the actual hinge.
 c.save();c.fillStyle='#111b28';c.beginPath();c.moveTo(548,692);c.lineTo(733,666);c.lineTo(875,720);c.lineTo(514,720);c.closePath();c.fill();c.strokeStyle='#3d4957';c.lineWidth=3;c.stroke();c.restore();
 c.save();c.translate(px,py);c.rotate(pose.angle);c.translate(-px,-py);
 // Extend the existing painted cuff below its original crop in local space.
 // Sample only the bottom few rows; the original hand/lever pixels remain intact.
 // The extension follows the same rigid pivot and is clipped by the frame.
 const ext=throttleCuffExtension(pose.angle),strip=Math.max(1,Math.round(grip.naturalHeight*8/504));
 if(ext>0)c.drawImage(grip,0,grip.naturalHeight-strip,grip.naturalWidth,strip,gx,gy+504*gs-1,695*gs,ext);
 c.drawImage(grip,gx,gy,695*gs,504*gs);
 c.save();c.globalCompositeOperation='screen';radial(c,640,286,185,125,[[0,`rgba(${color},${pose.green?.14:.075})`],[1,`rgba(${color},0)`]]);c.restore();c.restore();c.restore();
 vignette(c,.50);return pose;}