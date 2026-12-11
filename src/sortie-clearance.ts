// SORTIE P2.6: illustrated shots, registered lighting and localized action.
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
function reset(c:CanvasRenderingContext2D){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.fillStyle='#07101b';c.fillRect(0,0,W,H);}
function cover(c:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number,fx=.5,fy=.5){const z=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/z,sh=h/z;c.drawImage(img,(img.naturalWidth-sw)*fx,(img.naturalHeight-sh)*fy,sw,sh,x,y,w,h);}
function polygon(c:CanvasRenderingContext2D,pts:readonly Point[]){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*S,y*T):c.moveTo(x*S,y*T));c.closePath();}
function radial(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,stops:readonly (readonly [number,string])[]){c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);for(const [offset,color] of stops)g.addColorStop(offset,color);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
function vignette(c:CanvasRenderingContext2D,strength=.5){const v=c.createRadialGradient(660,340,270,660,340,755);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,`rgba(3,6,14,${strength})`);c.fillStyle=v;c.fillRect(0,0,W,H);}
function light(c:CanvasRenderingContext2D,points:readonly Point[],level:number,depth:number,side:number){if(level<.002)return;const x=points.reduce((v,p)=>v+p[0],0)/points.length*S,y=points.reduce((v,p)=>v+p[1],0)/points.length*T;
 // Wall/beam spill is broad and anisotropic. Reflections stay on floor below the horizon.
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=level;
 radial(c,x+side*13*depth,y+11*depth,104*depth+4,112*depth+3,[[0,'rgba(250,47,22,.40)'],[.34,'rgba(206,33,14,.19)'],[1,'rgba(100,5,0,0)']]);
 const floorY=477+145*depth, floorX=640+(x-640)*1.05;
 radial(c,floorX,floorY,45*depth+2,113*depth+2,[[0,'rgba(234,46,24,.30)'],[.24,'rgba(225,31,11,.16)'],[1,'rgba(150,12,0,0)']]);
 radial(c,x,y,44*depth+2,44*depth+2,[[0,'rgba(255,97,54,.85)'],[.26,'rgba(255,44,16,.44)'],[1,'rgba(255,25,0,0)']]);
 c.restore();
 c.save();c.globalAlpha=level;polygon(c,points);const g=c.createLinearGradient(x-12*depth,y-24*depth,x+14*depth,y+24*depth);g.addColorStop(0,'#ffad78');g.addColorStop(.29,'#ff6243');g.addColorStop(.55,'#fff0c6');g.addColorStop(1,'#f54628');c.fillStyle=g;c.fill();c.restore();
}
export function renderGuide(c:CanvasRenderingContext2D,img:HTMLImageElement,p:number){const pose=guidePose(p);reset(c);c.save();c.translate(640,452);c.scale(pose.zoom,pose.zoom);c.translate(-640,-452);cover(c,img,0,0,W,H);c.fillStyle=`rgba(1,5,13,${pose.ambient})`;c.fillRect(0,0,W,H);
 for(let i=FIXTURES.length-1;i>=0;i--){const f=FIXTURES[i],level=pose.levels[i];light(c,f.left,level,f.depth,-1);light(c,f.right,level,f.depth,1);}
 c.save();c.globalCompositeOperation='screen';radial(c,640,451,115,90,[[0,`rgba(173,212,255,${.10+.16*ease(p)})`],[1,'rgba(65,120,180,0)']]);c.restore();c.restore();vignette(c,.38);return pose;}
// Both compositions are existing original art, not transparent boxes pasted over a gradient.
export function renderPilot(c:CanvasRenderingContext2D,pilot:HTMLImageElement,operator:HTMLImageElement,p:number,elapsed:number){const pose=pilotPose(p);reset(c);c.save();c.translate(855,340);c.scale(pose.zoom,pose.zoom);c.translate(-855,-340);cover(c,pilot,0,0,W,H);c.restore();
 c.fillStyle='rgba(5,12,24,.10)';c.fillRect(0,0,W,H);c.save();c.globalCompositeOperation='screen';radial(c,810,390,300,230,[[0,`rgba(48,139,212,${.055+.09*pose.reflect})`],[1,'rgba(38,119,220,0)']]);radial(c,1150,70,440,160,[[0,'rgba(227,78,36,.16)'],[1,'rgba(227,78,36,0)']]);c.restore();
 // A subtle reflected scan moves across the integrated cockpit portrait; no fabricated face redraw.
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=.40*pose.reflect;const x=580+360*ease(p/.8),g=c.createLinearGradient(x-100,0,x+100,60);g.addColorStop(0,'rgba(50,177,218,0)');g.addColorStop(.48,'rgba(50,177,218,.15)');g.addColorStop(.52,'rgba(125,224,255,.17)');g.addColorStop(1,'rgba(50,177,218,0)');c.fillStyle=g;c.fillRect(x-100,128,200,390);c.restore();
 // Opaque angled communication insert. It enters left, away from the hero's eyes.
 if(pose.link>.001){const shift=-(1-pose.link)*530; c.save();c.translate(shift,0);c.beginPath();c.moveTo(0,0);c.lineTo(525,0);c.lineTo(376,H);c.lineTo(0,H);c.closePath();c.clip();cover(c,operator,0,0,540,H,.54,.48);c.fillStyle='rgba(10,28,47,.13)';c.fillRect(0,0,540,H);const edge=c.createLinearGradient(0,0,540,0);edge.addColorStop(0,'rgba(4,12,24,.02)');edge.addColorStop(1,'rgba(4,12,24,.26)');c.fillStyle=edge;c.fillRect(0,0,540,H);c.restore();c.save();c.translate(shift,0);c.strokeStyle='#89aabd';c.lineWidth=2;c.globalAlpha=.8;c.beginPath();c.moveTo(525,0);c.lineTo(376,H);c.stroke();c.globalAlpha=1;c.fillStyle='rgba(4,15,25,.76)';c.fillRect(32,600,238,37);c.fillStyle='#9dd9e2';c.font='600 15px monospace';c.fillText('COMMS / LINK',44,624);for(let i=0;i<7;i++){const h=3+19*pose.talk*(.28+.72*Math.abs(Math.sin(elapsed*17+i*1.83)));c.fillStyle='#72d4d0';c.fillRect(191+i*9,619-h/2,4,h);}c.restore();}
 vignette(c,.36);return pose;}
// Isolated hand/lever art and the painted console housing are two separate alpha layers.
export function renderThrottle(c:CanvasRenderingContext2D,guide:HTMLImageElement,cockpit:HTMLImageElement,consoleArt:HTMLImageElement,grip:HTMLImageElement,p:number){const pose=throttlePose(p);reset(c);c.save();c.filter='blur(7px) brightness(.33) saturate(.8)';cover(c,guide,-30,-30,W+60,H+60,.5,.6);c.restore();
 c.save();c.globalAlpha=.85;c.filter='brightness(.68) saturate(.9)';cover(c,cockpit,-150,-140,W+300,H+390,.5,.9);c.restore();
 c.save();c.translate(pose.shake,0);
 const cs=1.48,cx=-28,cy=-5;c.drawImage(consoleArt,cx,cy,420*cs,504*cs);
 const color=pose.green?'72,255,155':'255,65,41',hot=pose.green?'#c1ffe0':'#ffc1a3';
 // The existing display is an actual skewed surface; constrain the new light and labels to its glass.
 c.save();c.translate(cx,cy);c.scale(cs,cs);c.beginPath();c.moveTo(146,155);c.lineTo(419,221);c.lineTo(419,345);c.lineTo(96,281);c.closePath();c.clip();c.fillStyle=`rgba(${color},.10)`;c.fillRect(86,146,360,205);c.save();c.translate(258,249);c.rotate(.223);c.textAlign='center';c.textBaseline='middle';c.shadowColor=`rgb(${color})`;c.shadowBlur=12;c.fillStyle=hot;c.font='bold 31px system-ui, sans-serif';c.fillText(pose.green?'LAUNCH':'STANDBY',0,1);c.shadowBlur=0;c.fillStyle=`rgba(${color},.9)`;c.fillRect(-80,28,160,2);c.restore();c.restore();
 c.save();c.translate(cx,cy);c.scale(cs,cs);c.lineWidth=1.7;c.strokeStyle=`rgba(${color},.76)`;c.shadowColor=`rgb(${color})`;c.shadowBlur=7;c.beginPath();c.moveTo(146,155);c.lineTo(417,220);c.moveTo(96,281);c.lineTo(417,345);c.moveTo(96,281);c.lineTo(146,155);c.stroke();c.shadowBlur=6;c.fillStyle=hot;c.beginPath();c.moveTo(34,4);c.lineTo(169,39);c.lineTo(165,56);c.lineTo(32,22);c.closePath();c.fill();c.restore();
 c.save();c.globalCompositeOperation='screen';radial(c,340,345,245,168,[[0,`rgba(${color},${pose.green?.26:.17})`],[1,`rgba(${color},0)`]]);radial(c,100,42,112,52,[[0,`rgba(${color},.44)`],[1,`rgba(${color},0)`]]);c.restore();
 // Positive travel is physical rotation about the bottom of the shaft. Grip, glove and cuff remain registered.
 const gx=500,gy=-25,gs=1.5,px=gx+105*gs,py=gy+504*gs;
 // Deep base behind the rotating cutout hides its lower crop outside the actual hinge.
 c.save();c.fillStyle='#111b28';c.beginPath();c.moveTo(548,692);c.lineTo(733,666);c.lineTo(875,720);c.lineTo(514,720);c.closePath();c.fill();c.strokeStyle='#3d4957';c.lineWidth=3;c.stroke();c.restore();
 c.save();c.translate(px,py);c.rotate(pose.angle);c.translate(-px,-py);c.drawImage(grip,gx,gy,695*gs,504*gs);
 c.save();c.globalCompositeOperation='screen';radial(c,640,286,185,125,[[0,`rgba(${color},${pose.green?.14:.075})`],[1,`rgba(${color},0)`]]);c.restore();c.restore();c.restore();
 vignette(c,.50);return pose;}