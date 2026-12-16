import {W,PW,band,brow,bend,curve,triangle,make,lids,clamp,ease,tau,windFor,bake,pilotPose,plane,nativeTexture,mapLayer} from './motion.js';

export function operatorCels(art,strong=false){
const gust=windFor(strong,true);
const L=[
 // y   outer  inner   mass   shade   lock   lift   open    fold
 [70,  370,385,397,410,420,   0,0,0],
 [110, 350,362,370,380,391,  0,0,0],
 [150, 338,349,357,365,375,  1,0,0],
 [185, 325,336,343,349,356,  5,0,1],
 [210, 315,327,333,340,347,  9,0,2],
 [245, 301,316,322,334,346, 15,2,4],
 [270, 281,306,310,328,348, 20,5,6],
 [290, 266,297,305,326,351, 23,9,8],
 [310, 252,281,294,328,363, 24,14,9],
 [340, 233,265,286,334,416, 25,19,10],
 [355, 226,249,277,330,424, 24,20,10],
 [370, 220,236,274,330,423, 23,20,11],
 [383, 217,232,265,327,418, 23,18,12],
 [394, 216,231,254,322,408, 23,15,12],
 [408, 217,233,251,318,393, 23,10,13],
 [430, 224,236,245,304,391, 23,6,14],
 [449, 215,229,243,292,390, 24,4,15],
 [470, 188,209,221,277,332, 26,3,15],
 [495, 155,185,206,260,294, 27,5,14],
 [530, 121,149,191,237,273, 29,7,12],
 [560, 104,137,185,222,268, 30,8,10],
 [590, 97,130,157,206,267, 30,5,9],
 [630, 32,105,133,198,266, 29,4,7],
 [675, 29,76,121,206,275, 25,2,7],
 [720, 7,45,105,209,276, 22,3,6],
 [768, 1,42,99,200,266, 18,2,4],
 [830, 26,71,112,206,264, 12,2,2],
 [902, 33,69,120,200,258, 8,0,1],
 [960, 60,90,128,190,245, 3,0,0]
];
// right edge, free temple curl and soft side lock. The hairline never moves.
const R=[
 [85,670,663,652,648,644,0,0,0],
 [130,715,704,690,673,656,1,0,0],
 [166,731,723,719,697,673,3,0,1],
 [190,743,735,731,702,672,5,1,1],
 [210,750,740,733,701,673,7,3,2],
 [240,755,748,736,700,668,9,6,3],
 [260,751,745,734,699,670,11,7,4],
 [279,739,730,713,697,668,12,5,5],
 [300,721,711,697,685,656,11,3,4],
 [320,703,698,693,680,647,9,2,3],
 [345,689,677,670,661,642,7,1,2],
 [380,676,668,660,644,621,6,1,1],
 [402,665,655,647,638,610,4,0,0],
 [425,676,659,646,635,603,1,0,0],
 [445,680,664,654,638,615,0,0,0]
];
function geometry(table,t){
 const left=table===L,sg=left?-1:1,rows=[];
 for(let y=table[0][0];y<=table.at(-1)[0];y+=Math.min(4,table.at(-1)[0]-y||4)){
  const [x,i,j,k,z,g,o,m]=[1,2,3,4,5,6,7,8].map(a=>curve(table,y,a));
  const r=left?clamp((y-150)/410):clamp((y-120)/220);
  const lag=t-(left?.16:0)-(left?.115+.56*r:.015+.27*r);
  const w=gust(lag),f=gust(lag-.09,2),h=gust(lag-.19,3);
  const ca=.07*Math.sin(t*tau/3-6*r+(left?1:0))+.035*Math.sin(t*tau*7/12-5*r);
  const open=left?o*.14*f:o*.32*gust(lag+.18,2);
  const base=g*(left?.5*gust(lag-.04,2)+.18*gust(lag-.08,3)+ca:.72*w+.22*f+ca);
  const fold=m*(.67*gust(lag-.42,2)+.11*Math.sin(4*lag*tau/12+2*r));
  const dx=left?-base-open:-base+open*.75;
  const dy=left?-(.52*base+.41*open+5*h*r):.36*base+open*.6;
  const loose=dx, jx=left?dx:-base*.88, jy=left?dy:dy*.63;
  const rim=left?Math.min(-3,x-110):Math.max(820,x+45);
  const splits=[[rim,dx,dy],[x,dx,dy],[i,loose,dy*.99],
    [j,jx,jy],[k,-fold+(left?.35*ease((y-205)/65)*ease((460-y)/110)*(jx+fold):0),-fold*.45],[z,0,0]];
  // Neighboring rails must never change order even when a gap closes.
  const a=[];for(let u=0;u<splits.length;u++){
   const [s,off,lift]=splits[u];let X=s+off;
   if(u>0&&u<5)X=sg<0?Math.max(X,a[u-1][0]+.6):Math.min(X,a[u-1][0]-.6);
   a.push([X,y+lift,s,y])
  }
  rows.push(a)
 }
 return rows;
}
// Render textured, piecewise ruled surfaces, with the original painted
// edge lighting and ink. Premultiplied interpolation at transparent edges.
function drawSurface(dst,src,table,t){
 const rows=geometry(table,t);
 for(let i=1;i<rows.length;i++)for(let j=1;j<6;j++){
  const a=rows[i-1],b=rows[i];
  triangle(dst,src,a[j-1],a[j],b[j]);triangle(dst,src,b[j],b[j-1],a[j-1])
 }
}
const fibers=[
 {id:'inside',paint:'wine',edge:1,delay:.26,travel:.46,hz:1.48,damp:.73,phase:3.5,eddy:.26,
  knots:[[367,184,20,0],[332,242,25,1],[291,296,21,4],[259,334,17,7],[251,366,13,11],[246,391,8,17],[235,405,4,22],[220,409,0,26]]},
 {id:'fold',paint:'mauve',edge:1,delay:.19,travel:.52,hz:1.36,damp:.62,phase:1.15,eddy:.38,
  knots:[[375,147,26,0],[354,202,36,2],[321,262,37,4],[288,305,33,6],[280,341,27,8],[278,374,20,10],[283,400,11,13],[302,411,0,16]]},
 {id:'sweep',paint:'rose',edge:1,delay:.08,travel:.42,hz:1.65,damp:.59,phase:4.9,eddy:.58,
  knots:[[391,109,19,0],[363,159,27,1],[335,218,32,3],[296,268,30,8],[258,315,25,11],[232,357,19,14],[219,393,13,16],[222,422,7,22],[240,440,0,33]]},
 {id:'split',paint:'mauve',edge:1,delay:.01,travel:.36,hz:1.94,damp:.53,phase:2.4,eddy:.91,
  knots:[[360,176,12,0],[329,223,17,2],[294,269,15,9],[259,304,13,15],[230,333,10,21],[211,355,6,23],[194,367,3,32],[180,370,0,41]]},
 {id:'wisp',paint:'rose',edge:1,delay:0,travel:.24,hz:2.15,damp:.51,phase:0,eddy:.92,
  knots:[[403,104,9,0],[369,135,12,1],[335,170,10,8],[312,201,6.3,13],[298,231,3.6,22],[284,250,1.8,31],[274,256,0,40]]},
 {id:'temple',paint:'rose',edge:-1,delay:.06,travel:.28,hz:2.08,damp:.57,phase:4,eddy:.65,
  knots:[[658,82,19,0],[694,120,21,0],[722,158,16,0],[741,204,9,0],[750,240,7.5,2],[748,265,5,8],[739,286,3,15],[728,299,0,25]]},
 {id:'side',paint:'mauve',edge:-1,delay:.14,travel:.39,hz:1.6,damp:.66,phase:5.7,eddy:.62,
  knots:[[666,141,12,0],[702,186,18,1],[725,238,15,2],[726,284,12,5],[712,318,8,9],[707,338,4,16],[710,349,0,27]]}
];
function prepareFold(){

 // Open the two painted closed loops at their occluded junctions. The new
 // thinner ends travel behind the retained shoulder sweep and headset.
 const plate=make(W+2,962);
 plate.drawImage(art,1,1);plate.translate(1,1);band(plate);
 function cut(path,closing,ink){
  const edge=new Path2D(path);
  plate.save();plate.globalCompositeOperation='destination-out';
  plate.fill(new Path2D(path+closing));plate.restore();
  plate.save();plate.beginPath();plate.rect(0,0,W,440);plate.clip();plate.strokeStyle=ink;plate.lineWidth=1.08;plate.stroke(edge);plate.restore();
 }
 cut('M339 148C318 216 310 269 293 325C278 380 263 415 223 443','L60 443V148Z','#382331');
 cut('M719 147Q753 237 725 288','L815 299V147Z','#39232e');
 const raw=plate.getImageData(0,0,W+2,962).data;
 const result=new Uint8ClampedArray(raw.length);
 for(let i=0;i<raw.length;i+=4){let a=raw[i+3];result[i+3]=a;for(let j=0;j<3;j++)result[i+j]=raw[i+j]*a/255}
 return result
}
const roseMain = [[594, 147], [581, 194], [575, 246], [549, 262], [597, 235], [624, 175], [629, 134]];
const roseSide = [[625, 144], [623, 185], [612, 233], [592, 254], [627, 226], [642, 175], [642, 126]];
const ashMain = [[452, 149], [448, 199], [458, 238], [426, 257], [474, 239], [491, 185], [496, 128]];
const ashSide = [[486, 155], [486, 193], [475, 225], [456, 247], [486, 224], [498, 189], [499, 152]];
function bangs2(c, rose, t) {
  function paint(shape, side) {
    const p = side ? 1.7 : 0;
    const rhythm = t - (side ? 0.23 : 0.015);
    const head = gust(rhythm), end = gust(rhythm - (side ? 0.21 : 0.14));
    const move = gust(rhythm + 0.16) - gust(rhythm - 0.2);
    const flow = gust(rhythm - 0.14, 3), q = head * 0.84 + end * 0.16;
    const flutter = Math.sin(t * tau * (side ? 13 : 9) / 12 + p) + 0.39 * Math.sin(t * tau * 17 / 12 - p);
    const flex = flutter * (0.85 + head * 2.4) + move * 5.6 - flow * 2;
    const s = side ? 12 : 19;
    const shift = s * (0.27 * q + 0.73 * end) + flex;
    const roll=clamp(.69*move+.24*flow+.07*flutter,-.78,.78);
    const dy = -(side ? 0.48 : 0.59) * shift + flow * 1.8 - 0.88 * flex;
    const off = [
      [0, 0],
      [-s * q * 0.43, -1 * q],
      [-s * q - flex * 0.21, -6 * q + flex * 0.46],
      [-shift, dy],
      [-s * q * 0.71 + flex * 0.21, -4 * q + flex * 0.37],
      [-s * q * 0.14, 0],
      [0, 0]
    ];
    function point(i) {
      return [shape[i][0] + off[i][0]+(i===2?3.7:i===4?-3.7:0)*roll, shape[i][1] + off[i][1]];
    }
    const [a, b, d, e, f, g, h] = shape.map((_, i) => point(i));
    const outline = new Path2D();
    outline.moveTo(...a);
    outline.bezierCurveTo(...b, ...d, ...e);
    outline.bezierCurveTo(...f, ...g, ...h);
    c.save();
    c.translate(rose ? 6 : 4, rose ? 6 : 5);
    c.fillStyle = rose ? "#ad605681" : "#884a30a6";
    c.fill(outline);
    c.restore();
    const tone = c.createLinearGradient(a[0], a[1], e[0], e[1]);
    const palette = rose ? side ? ["#623e50", "#82525f", "#865b66"] : ["#986c7d", "#906572", "#825362"] : side ? ["#322528", "#403031", "#483436"] : ["#523d40", "#473739", "#402d30"];
    tone.addColorStop(0, palette[0]);
    tone.addColorStop(0.62, palette[1]);
    tone.addColorStop(1, palette[2]);
    c.fillStyle = tone;
    c.fill(outline);
    c.save();
    c.clip(outline);
    function brush(start, control, end2, width, color) {
      const path = new Path2D();
      path.moveTo(...start);
      path.quadraticCurveTo(control[0] - width, control[1], ...end2);
      path.quadraticCurveTo(control[0] + width, control[1], ...start);
      c.fillStyle = color;
      c.fill(path);
    }
    const mix = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k];
    brush(mix(a, h, 0.84), mix(g, f, 0.51), e, side ? 4 : 8, rose ? "#48253669" : "#170e1878");
    brush(mix(a, h, 0.26), mix(b, d, 0.58), e, side ? 2 : 5, rose ? "#c88a9782" : "#93626366");
    brush(mix(a, h, 0.62), mix(g, f, 0.66), e, 1.25, rose ? "#e9a7a981" : "#b57a7075");
    brush(mix(a, h, 0.12), mix(b, d, 0.67), e, 1.5, rose ? "#532b4073" : "#1e141a91");
    {
      const mid=mix(mix(b,d,.24+roll*.22),mix(g,f,.26+roll*.23),.47+roll*.31);
      const origin=mix(a,h,.49+.32*roll);
      const tip=mix(mid,e,.58);
      c.globalAlpha=.29+.15*roll;
      brush(origin,mid,tip,side?2.4:5.8,'#f7b4bd');
      c.globalAlpha=.43+.24*roll;
      brush(mix(origin,mid,.41),mid,mix(mid,tip,.4),side?.85:1.65,'#ffd5cc');
    }
    c.restore();
    c.lineWidth = side ? 1.2 : 1.45;
    c.strokeStyle = rose ? "#402230" : "#21171b";
    c.stroke(outline);
  }
  paint(rose ? roseSide : ashSide, true);
  paint(rose ? roseMain : ashMain, false);
}
const hair3=fibers.map(f=>({...f,knots:f.knots.map(k=>k.slice())}));
const named=Object.fromEntries(hair3.map(f=>[f.id,f]));

// Only lift already painted ridges. The light moves along the actual loop,
 // avoiding new mark-making across seams, uniform, ear cup or skin.
function shoulder3(data,t){
 const tilt=gust(t-.68)-gust(t-1.1),turn=gust(t-.9,3);
 const peak=413-43*tilt+18*turn;
 for(let y=302;y<536;y++){
  const x0=302-.36*(y-305)-.0021*(y-305)**2;
  const env=ease((y-302)/45)*ease((536-y)/40);
  const slope=Math.exp(-(((y-peak)/47)**2));
  const tone=env*((.10+.14*tilt+.12*turn)*slope-.041);
  for(let x=Math.max(36,Math.floor(x0)-65);x<Math.min(351,x0+60);x++){
   const i=(PW*y+x+80)*4;
   if(data[i+3]<245)continue;
   const weight=ease((data[i]-136)/49)*ease((69-Math.abs(x-x0))/34);
   const value=tone*weight;
   data[i]+=value*(262-data[i]);data[i+1]+=value*(210-data[i+1]);data[i+2]+=value*(205-data[i+2]);
  }
 }
}
function dress(){
 const {sweep,split,fold,temple,inside,wisp,side}=named;
 sweep.knots=[[391,106,14,0],[365,159,21,0],[336,215,27,2],[296,268,30,7],[257,316,26,12],[231,357,20,15],[217,394,14,15],[221,422,7,23],[242,441,0,34]];
 split.knots=[[357,181,9,0],[325,236,14,1],[299,277,15,5],[274,317,14,11],[244,344,11,23],[216,363,7,31],[196,373,3,34],[181,373,0,39]];
 split.eddy=.65;split.delay=-.085;split.travel=.39;
 inside.knots=[[368,189,13,0],[332,241,25,1],[282,297,22,4],[255,336,17,7],[247,367,12,11],[246,392,8,24],[234,410,4,37],[222,416,0,49]];
 inside.travel=.72;inside.delay=.24;inside.eddy=.52;
 fold.knots[3]=[286,304,32,7];fold.knots[4]=[275,344,26,10];
 temple.knots[2]=[721,161,13,0];temple.knots[4]=[751,241,8,4];
 wisp.knots[2]=[337,168,9,7];wisp.knots[4]=[298,231,4,24];
 side.knots[4]=[714,316,9,12];
 hair3.forEach(l=>bake(l,gust));
}
const dyes={
 sweep:['#3b2232','#644354','#916578','#b78193','#ecafbb','#ffe5da'],
 inside:['#301d2c','#432538','#6a4057','#925f72','#c991a0','#ecb6bc'],
 fold:['#372034','#583c4a','#82596c','#9e7081','#da9fa9','#ffccd1'],
 split:['#321e2e','#503344','#7a5163','#a27182','#e6acb8','#ffdbd3'],
 wisp:['#40263a','#603548','#925d70','#bf8994','#f9bcc1','#ffe6dd'],
 temple:['#422438','#693a4e','#9d6376','#c38897','#ecacb3','#ffefe3'],
 side:['#391d2c','#49283e','#79495c','#9e6375','#cb8a9d','#ffd3c9']
};
function project(f,t){
 const p=bend(f,t),m=p.length-1,n=10*m,points=[];
 // The driver is the difference between the arriving air and the
 // recovering end. Torque decays towards the rooted end of each lock.
 for(let i=0;i<=n;i++){
  const u=i/n,j=Math.min(m-1,Math.floor(u*m)),h=u*m-j;
  const A=p[Math.max(0,j-1)],B=p[j],C=p[j+1],D=p[Math.min(m,j+2)];
  const val=k=>B[k]+.5*h*(1-h)*((C[k]-A[k])*(1-h)-(D[k]-B[k])*h)+(C[k]-B[k])*h*h*(3-2*h);
  const deriv=k=>.5*(C[k]-A[k])*(1-h)*(1-3*h)+.5*(D[k]-B[k])*h*(3*h-2)+6*(C[k]-B[k])*h*(1-h);
  const x=val('x'),y=val('y'),z=val('z'),tx=deriv('x'),ty=deriv('y'),tz=deriv('z');
  const d=Math.hypot(tx,ty),depth=tz/Math.hypot(d,tz);
  const time=t-f.travel*u-f.delay,flow=gust(time),delta=gust(time+.23)-gust(time-.19);
  const twist=ease((u-.1)/.47)*(.29*Math.sin(f.phase+u*5.3)+.72*delta
   +(.18+.50*flow)*Math.sin(f.phase+time*tau*5/12-u*5.5)+depth*.81
   +.30*gust(time-.23,3)*Math.cos(f.phase-5*u));
  const az=clamp(twist*(f.id==='wisp'?1.02:1.24),-1.25,1.25),ca=Math.cos(az),sa=Math.sin(az);
  const ell=Math.sqrt(.13+.87*ca*ca);
  const radius=.5*val('w')*ell;
  const nx=-ty/d*f.edge,ny=tx/d*f.edge;
  // Specular highlight follows the tangent and the rolled broad face.
  const incidence=f.edge*(nx*(-.42)+ny*(-.81));
  const glint=clamp(.66*ca+.23*incidence-.45*depth-.1*sa);
  const shine=clamp(.48+.50*sa-.42*depth+.1*ny,-.58,.85);
  points.push({x,y,z,nx:nx*radius,ny:ny*radius,sa,ca,glint,shine,u,ell});
 }
 return points
}
function shape3(q,a=0,b=1,center=()=>0,half=()=>1){
 const line=new Path2D(),n=q.length-1;
 const k=Math.max(0,Math.round(n*a)),j=Math.min(n,Math.round(n*b));
 for(const sign of [1,-1])for(let h=k;h<=j;h++){
  const i=sign===1?h:k+j-h,p=q[i],u=(i-k)/(j-k||1),s=clamp(center(p,u)+sign*half(p,u),-1,1);
  line.lineTo(p.x+s*p.nx,p.y+s*p.ny)
 }
 line.closePath();return line
}
function colorRamp(c,q,palette,stops){
 const a=q[0],b=q.at(-1),r=c.createLinearGradient(a.x,a.y,b.x,b.y);
 for(const [at,i] of stops)r.addColorStop(at,palette[i]);return r
}
function satin(c,f,q,t){
 const p=dyes[f.id],outline=shape3(q);
 const stroke=(path,color,weight)=>{c.globalAlpha=weight;c.fillStyle=color;c.fill(path)};
 // Occlusion stays on the earlier, deeper locks. No shadow on the sky.
 c.save();c.globalCompositeOperation='source-atop';c.translate(1.8,3.2);
 stroke(outline,'#291629',.4);c.translate(1,1.4);stroke(outline,'#351739',.15);c.restore();
 c.save();stroke(outline,colorRamp(c,q,p,[[0,1],[.34,2],[.67,2],[1,1]]),1);
 // Clip each longitudinal strip in material coordinates. Replaying the
 // full curved outline as a canvas clip for every glint stalls CPU canvases.
 function streak(a,b,offset,width,col,alpha,drift=0,edge=.8){
  const path=shape3(q,a,b,(s,v)=>offset+drift*(v-.5)+.35*s.sa,
   (s,v)=>width*(1-edge+edge*4*v*(1-v)));
  stroke(path,p[col],alpha)
 }
 streak(0,1,-.88,.55,1,.68,.15,.42);
 streak(.06,.96,-.61,.11,0,.38,.25);
 streak(.04,.98,.36,.64,3,.65,-.15,.42);
 streak(.12,.91,.13,.32,2,.55,-.15);
 streak(.16,.9,-.14,.04,1,.44,.2);
 streak(.07,.85,.71,.11,4,.42,-.04);
 // A lit face and a thinner broken reflection share one rolling normal.
 function reflection(a,b,width,col,opacity,bias){
  const samples=q.slice(Math.round(a*(q.length-1)),Math.round(b*(q.length-1))+1);
  const begin=samples[0],end=samples.at(-1);
  const grad=c.createLinearGradient(begin.x,begin.y,end.x,end.y);
  for(let k=0;k<=10;k++){
   const s=samples[Math.round((samples.length-1)*k/10)];
   const power=opacity*clamp((s.glint-.16)*1.38)*Math.sin(Math.PI*k/10)**.52;
   grad.addColorStop(k/10,p[col]+Math.round(255*power).toString(16).padStart(2,'0'));
  }
  stroke(shape3(q,a,b,(s,r)=>s.shine+bias+.03*Math.sin(r*7), (s,r)=>width*(.6+.4*s.ca)*4*r*(1-r)),grad,1)
 }
 const sail=q[Math.floor(q.length*.48)],pos=.52-.15*sail.sa+.06*Math.sin(f.phase);
 reflection(.12,.94,.38,4,.34,0);
 reflection(pos-.17,pos+.16,.265,4,.88,.03);
 reflection(pos-.145,pos+.044,.12,5,.88,.065);
 reflection(pos-.116,pos-.016,.064,5,.89,-.16);
 reflection(pos+.01,pos+.104,.14,4,.83,-.29);
 reflection(pos-.035,pos+.064,.065,5,.98,-.32);
 reflection(pos-.13,pos-.071,.12,5,.8,-.275);
 reflection(pos-.046,pos+.068,.035,5,.91,-.09);
 reflection(.47,.89,.036,5,.74,-.04);
 streak(.19,.82,.86,.061,5,.62,-.14,.94);
 streak(.32,.91,.05,.022,5,.41,-.28);
 streak(.1,.76,-.36,.025,0,.36,.24);
 c.globalAlpha=.94;c.lineJoin='round';c.strokeStyle=p[0];
 c.lineWidth=f.id==='wisp'?.82:1.23;c.stroke(outline);c.restore()
}
// Draw roots through a lengthwise transition, anchored to the ink of the
// portrait. Depth stays stable even as the projected tips swap sides.
let fan,join3,feather,patches;
function paint3(c,t){
 if(!fan){fan=make(2*W,980);join3=make(2*W,980);feather=make(2*W,980)}
 fan.setTransform(2,0,0,2,0,0);fan.clearRect(0,0,W,490)
 const curves=hair3.map(f=>project(f,t));
 for(const i of [1,0,6,5,2,3,4]){
  if(i===4){
    // Rasterize the V3 path unchanged, then replace only its small root
    // rectangle. This keeps antialiasing on every distant tip identical.
    if(!rootTile)rootTile=make(228,184);
    rootTile.setTransform(1,0,0,1,0,0);
    rootTile.clearRect(0,0,228,184);
    rootTile.drawImage(fan.canvas,532,240,228,184,0,0,228,184);
    satin(fan,hair3[i],curves[i],t);
    rootPath(curves[i]);
    rootTile.setTransform(2,0,0,2,-532,-240);
    satin(rootTile,hair3[i],curves[i],t);
    fan.save();fan.setTransform(1,0,0,1,0,0);
    fan.clearRect(532,240,228,184);fan.drawImage(rootTile.canvas,532,240);fan.restore();
  }else satin(fan,hair3[i],curves[i],t);
 }
 c.save();c.imageSmoothingQuality='low';c.globalCompositeOperation='destination-over';
 c.drawImage(fan.canvas,144,180,700,770,72,90,350,385);
 c.drawImage(fan.canvas,1250,128,390,622,625,64,195,311);c.restore();
 // Bring the near edge of the ribbon over its old cut. Feather only
 // within opaque painted hair; keep outer ink sharp and protect hardware.
 function register(x,w,start,from,to,end){
  const g=join3.createLinearGradient(0,start,0,end);
  g.addColorStop(0,'#0000');g.addColorStop((from-start)/(end-start),'#000');
  g.addColorStop((to-start)/(end-start),'#000');g.addColorStop(1,'#0000');
  join3.fillStyle=g;join3.fillRect(x,start,w,end-start)
 }
 if(!patches){
  join3.setTransform(2,0,0,2,0,0);
  register(112,255,156,241,269,338);register(661,150,125,170,199,224);
  feather.setTransform(2,0,0,2,0,0);
  for(let y=120;y<340;y++){
   // Feather across the retained hair flow. Keep the original ear cup clear.
   const edge=Math.min(349,351-.54*(y-200)-.0006*(y-230)**2);
   const left=feather.createLinearGradient(edge-34,0,edge,0);
   left.addColorStop(0,'#000');left.addColorStop(.38,'#000c');left.addColorStop(1,'#0000');
   feather.fillStyle=left;feather.fillRect(110,y,264,1);
   const right=feather.createLinearGradient(689+.26*(y-145),0,720+.26*(y-145),0);
   right.addColorStop(0,'#0000');right.addColorStop(1,'#000');
   feather.fillStyle=right;feather.fillRect(670,y,145,1);
  }
  // Cache only the non-empty registration masks. Never run a full-size
  // source-in or destination-in composite for a small hairline.
  join3.globalCompositeOperation='destination-in';
  join3.drawImage(feather.canvas,0,0,W,490);
  patches=[[112,156,255,182],[661,125,150,99]].map(([x,y,w,h])=>{
   const mask=make(w*2,h*2);
   mask.drawImage(join3.canvas,-2*x,-2*y);
   return {mask,sheet:make(w*2,h*2),x,y,w,h}
  });
  join3.canvas.width=feather.canvas.width=0
 }
 for(const {mask,sheet,x,y,w,h} of patches){
  sheet.globalCompositeOperation='copy';sheet.drawImage(mask.canvas,0,0);
  sheet.globalCompositeOperation='source-in';sheet.drawImage(fan.canvas,x*2,y*2,w*2,h*2,0,0,w*2,h*2);
  c.drawImage(sheet.canvas,x,y,w,h)
 }
 splice(c,t,curves[4]);
}


let rootTile;
// Re-register the top of the loose temple strand. The two columns in each
// row follow the outer and inner ink contours on the original portrait.
// The lower end smoothly reacquires the projected V3 curve, including roll.
const hairline=[
 [124,364,395],[134,354,383],[144,345,369],[151,339,360],
 [157,334.7,352.9],[165,328.3,343.8],[175,320.6,333.1],
 [185,313.7,323.9],[195,307.7,315.8],[205,302.8,309.4],[215,298,303]];
function rootPath(q){
 const bend=Math.max(-.25,Math.min(1.2,(201-q[30].y)/12));
 for(const p of q){
   const y=p.y;
   if(y<=124||y>=204)continue;
   const mix=ease((y-124)/21)*ease((204-y)/35);
   const left=curve(hairline,y,1),right=curve(hairline,y,2);
   const angle=(curve(hairline,y+1,1)-curve(hairline,y-1,1))*.5;
   const offset=8.8*bend*ease((y-142)/45);
   const radius=(right-left)*.5/(1+angle*angle);
   p.x+=((left+right)*.5-offset-p.x)*mix;
   p.nx+=(-radius-p.nx)*mix;
   p.ny+=(radius*angle-p.ny)*mix;
 }
}
let junction;
function splice(c,t,curve4){
 if(!junction)junction=make(252,192);
 const m=junction;
 m.setTransform(2,0,0,2,-516,-244);m.clearRect(258,122,126,96);
 satin(m,named.wisp,curve4,t);
 const fade=m.createLinearGradient(0,122,0,218);
 for(const [v,a] of [[122,0],[135,0],[144,.16],[153,1],[187,1],[204,0],[218,0]])
    fade.addColorStop((v-122)/96,'rgba(0,0,0,'+a+')');
 m.save();m.globalCompositeOperation='destination-in';m.fillStyle=fade;m.fillRect(258,122,126,96);m.restore();
 c.save();c.imageSmoothingQuality='low';c.drawImage(m.canvas,258,122,126,96);c.restore()
}

// Operator, native 820 x 960 space. All eight short chains sample the
// same pressure as the seven long V3.1 ribbons. Their clocks differ.
const roseRig=[
 ['upper',.017,.195,2.68,.51,1.76,.71,[[503,99,12,0],[473,119,19,1],[448,133,15,5],[425,139,10,9],[405,140,5,17],[391,138,0,23]]],
 ['lower',.198,.269,2.15,.59,4.4,.65,[[504,126,14,0],[475,149,19,2],[446,165,17,5],[424,173,12,9],[401,175,6,17],[382,171,0,23]]],
 ['arc',.132,.262,1.98,.62,.48,.55,[[588,90,28,0],[557,119,24,1],[530,136,21,2],[503,143,16,5],[481,136,9,10],[461,121,0,15]]],
 ['bang',.265,.17,2.24,.6,3.75,.64,[[580,108,24,0],[549,129,22,1],[511,145,19,3],[482,171,10,6],[442,206,1,11]]],
 ['near',.152,.226,2.17,.59,2.66,.64,[[443,165,18,0],[452,202,25,1],[457,236,18,3],[472,269,10,6],[498,290,0,12]]],
 ['nearLow',.325,.272,1.81,.6,5.74,.8,[[439,198,19,0],[444,234,20,1],[456,271,14,2],[471,294,9,6],[490,309,0,12]]],
 ['far',.013,.209,2.39,.55,5.15,.79,[[668,146,22,0],[684,195,24,1],[680,244,18,3],[666,277,11,6],[637,296,0,11]]],
 ['bridge',.201,.46,1.48,.71,2.33,.48,[[348,276,33,0],[337,324,30,2],[314,385,27,4],[282,428,20,7],[221,470,12,12]]]
].map(([id,delay,travel,hz,damp,phase,eddy,knots])=>({id,delay,travel,hz,damp,phase,eddy,knots,edge:1,loose:id==='upper'||id==='far'}));
let crown4,under4,fly4;
function dressRose(){
 roseRig.forEach(l=>bake(l,gust));
 const raw=make(W,960);
 raw.drawImage(art,0,0);band(raw);
 const layer=make(W,960),shape=new Path2D('M460 120C481 137 505 143 548 120L588 91L589 102C553 131 515 181 460 120Z');
 layer.save();layer.clip(shape);layer.drawImage(art,0,0);
 layer.lineWidth=2.2;layer.strokeStyle='#4f2c40';layer.stroke(shape);
 const fade=layer.createLinearGradient(508,144,556,114);
 fade.addColorStop(0,'#000');fade.addColorStop(.53,'#000b');fade.addColorStop(1,'#0000');
 layer.globalCompositeOperation='destination-in';layer.fillStyle=fade;layer.fillRect(440,79,160,100);layer.restore();
 const paint=(d,col)=>{raw.fillStyle=col;raw.fill(new Path2D(d))};
 function shade(x,y,u,v,...cols){
   const g=raw.createLinearGradient(x,y,u,v);cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g
 }
 // Cover the ink under the raised forelock. Continue the diagonal planes
 // of the neighboring hair to the natural, dark overlap.
 paint('M460 120C486 141 513 138 540 123L529 144Q493 166 460 120',shade(487,130,481,149,'#946272','#754758','#613947'));
 paint('M467 129Q473 132 482 134L470 145Q458 148 451 158Q463 144 467 129',shade(459,135,474,147,'#a26e7b','#865362','#694050'));
 paint('M458 156Q480 137 495 128Q481 140 458 156','#512f40');
 paint('M496 150Q519 145 544 127Q529 146 496 150','#6d4254');
 // Repair two small ends on the darker lining under the headset.
 paint('M422 134Q439 130 458 124L450 139Q435 142 422 134',shade(432,132,433,142,'#aa7381','#734456','#452737'));
 paint('M416 164Q438 157 463 145Q450 166 429 177L415 179Z',shade(433,161,436,179,'#946172','#714154','#482b3e'));
 const source=nativeTexture(raw);
 const grid=plane(438,74,606,178,2,(x,y)=>{
   const q=clamp((588-x)/127)*5,j=Math.min(4,Math.floor(q)),b=q-j,k=roseRig[2].knots;
   return {j,b,n:y-k[j][1]-b*(k[j+1][1]-k[j][1])}
 });
 crown4={grid,tex:nativeTexture(layer),tile:new ImageData(PW,210),paper:make(168,104)};
 under4={source,cells:[]};
 // Place registration weights on the actual painted ridges.
 const bell=a=>Math.exp(-a*a);
 for(let y=38;y<331;y++)for(let x=400;x<724;x++){
  const c=ease((x-444)/35)*ease((630-x)/47)*ease((y-38)/38)*ease((173-y)/28);
  const left=ease((x-436)/18)*ease((475-x)/27)*ease((y-145)/29)*ease((213-y)/24);
  const side=ease((x-437)/37)*ease((y-244)/41)*ease((505-x)/16)*ease((330-y)/28);
  const a=side*ease((309-y+.31*(x-484))/24);
  const b=side*(1-ease((309-y+.31*(x-484))/24))*ease((x-454)/23);
  const d=ease((x-635)/25)*ease((682-x)/25)*ease((y-264)/24)*ease((327-y)/29);
  const band=x>=407&&x<461&&y>=121&&y<=181;
  if(c+left+a+b+d<.0001&&!band)continue;
  const stripe=bell((y-103+.58*(x-489))/18),ridge=bell((y-154+.62*(x-511))/21);
  under4.cells.push({x,y,c,left,a,b,d,band,stripe,ridge})
 }
 fly4=make(504,308);
}
function pose4(t){return Object.fromEntries(roseRig.map(l=>[l.id,pilotPose(l,t,gust)]))}
function roseVolume(data,t){
 const p=pose4(t),{source:s,cells}=under4,cap=p.arc[3],fine=p.bang[4],near=p.near[4],end=p.nearLow[4],far=p.far[4];
 const turn=cap.turn,roll=p.upper[3].turn;
 const broad=new Float32Array(724),narrow=new Float32Array(724);
 for(let x=400;x<724;x++){
  broad[x]=Math.sin(roll*3.7)*Math.exp(-(((x-500+roll*39)/28)**2));
  narrow[x]=Math.sin(3.4*turn)*Math.exp(-(((x-564+turn*33)/24)**2))
 }
 const right=data.slice(4*(260*PW+80+620),4*(333*PW+80));
 for(const {x,y,c,left,a,b,d,band,stripe,ridge} of cells){
  const k=4*((y+1)*(W+2)+x+1);
  if(d>0){
   const delta=clamp(far.dx*.32,-4,4)*d,vertical=clamp(far.dy*.29,-4,4)*d;
   const X=x-delta,Y=y-vertical,A=Math.floor(X),B=Math.floor(Y),u=X-A,v=Y-B;
   const j=4*((B-260)*PW+A-620),m=j+4*PW,o=4*(y*PW+x+80);
   if(right[j+3]===255&&right[m+7]===255&&data[o+3]===255){
     for(let k=0;k<3;k++)data[o+k]=(1-v)*((1-u)*right[j+k]+u*right[j+4+k])+v*((1-u)*right[m+k]+u*right[m+4+k]);
   }
   continue
  }
  {
   const dx=c*(.62*cap.dx*ridge+.36*p.upper[2].dx*stripe)+.24*left*fine.dx+.53*a*near.dx+.4*b*end.dx;
   const dy=c*(.69*cap.dy*ridge+.48*p.upper[2].dy*stripe)+.33*left*fine.dy+.37*a*near.dy+.36*b*end.dy;
   const u=Math.floor(-dx),v=Math.floor(-dy),h=-dx-u,g=-dy-v;
   const j=k+4*(u+v*(W+2)),m=j+4*(W+2),o=4*(y*PW+x+80);
   for(let z=0;z<3;z++)data[o+z]=(1-g)*((1-h)*s[j+z]+h*s[j+4+z])+g*((1-h)*s[m+z]+h*s[m+4+z]);
   const light=c*((stripe-.2)*broad[x]+(ridge-.21)*narrow[x])+.28*(a*near.turn+b*end.turn)*ease((486-x)/25);
   const z=light*34*ease((data[o]-81)/70)*ease((260-data[o])/48);
   data[o]+=z;data[o+1]+=.84*z;data[o+2]+=.68*z;
  }
 }
 // Interior motion is relative to the original drifting shoulder. Pin both
 // boundaries before sampling the already-deformed image.
 const row=new Uint8ClampedArray(4*256);
 for(let y=287;y<483;y++){
  const u=ease((y-287)/111)*ease((483-y)/64),center=341-.39*(y-287)-.0022*(y-318)**2;
  const start=4*(y*PW+80+156);row.set(data.subarray(start,start+1024));

  const angle=p.bridge[3].turn,dx=(p.bridge[4].dx*.39+.24*p.bridge[3].dy)*u;
  let room=0;for(let x=Math.max(162,Math.floor(center-83));x<center+62;x++){
   room=row[(x-156)*4+3]===255?Math.min(21,room+1):0;
   const n=x-center,v=ease((room-4)/17)*ease((62-Math.abs(n))/36)*ease((y-314)/36)*ease((359-x)/37);
   if(!v)continue;
   const shift=v*(dx+n*.24*u*(Math.cos(angle)-1));
   const X=x-156-shift,r=Math.floor(X),f=X-r,o=start+4*(x-156);
   if(row[4*r+3]!==255||row[4*r+7]!==255||data[o+3]!==255)continue;
   const z=v*u*(24*Math.sin(angle*2.2)*Math.exp(-(((n+18-angle*18)/11)**2))-11*Math.abs(angle)*Math.exp(-(((n-9)/9)**2)));
   for(let k=0;k<3;k++)data[o+k]=row[4*r+k]*(1-f)+row[4*r+4+k]*f+z*(1-.14*k);
  }
 }
}
function roseFrame(c,t){
 const p=pose4(t),{grid,tex,tile,paper}=crown4;
 tile.data.fill(0,4*PW*74,4*PW*178);
 mapLayer(grid,p.arc,tex,tile.data,({x,y,local:{j,b,n}},pose)=>{
  const l=pose[j],r=pose[j+1],v=k=>l[k]+b*(r[k]-l[k]);
  const spin=v('turn'),slide=Math.sin(spin);
  const shine=Math.exp(-(((n+3-8*slide)/4.6)**2));
  return [x+v('dx')-.72*n*v('lean'),y+v('dy')+.68*n*(Math.cos(spin)-1),x,y,(shine-.24)*Math.sin(spin*3)*1.4]
 });
 paper.putImageData(tile,-80-438,-74);
 const f=fly4; f.setTransform(2,0,0,2,-716,-100);f.clearRect(358,50,252,154);
 for(const l of roseRig.slice(0,2)){
  const q=project(l,t),shape=shape3(q);
  const low=l.id==='lower';
  const fade=f.createLinearGradient(low?426:430,136,low?488:477,112);
  fade.addColorStop(0,'#000');fade.addColorStop(.43,'#000c');fade.addColorStop(1,'#0000');
  f.save();f.clip(shape);
  const color=f.createLinearGradient(390,148,466,128);
  color.addColorStop(0,'#995c72');color.addColorStop(.52,low?'#8f586b':'#976275');color.addColorStop(1,'#946274');
  f.fillStyle=color;f.fill(shape);
  const strip=(a,b,mid,w,tone)=>{f.fillStyle=tone;f.fill(shape3(q,a,b,(s,z)=>mid+.24*s.sa,(s,z)=>w*4*z*(1-z)))};
  strip(.04,1,-.65,.58,'#53283c90');strip(.16,1,.55,.42,'#e7abb594');
  strip(.24,.99,.69,.15,'#ffdad2');strip(.29,.91,-.16,.083,'#c98393a0');
  strip(.31,.95,-.68,.085,'#3b1a3091');
  f.lineWidth=1.65;f.strokeStyle='#412033';f.stroke(shape);f.restore();
  f.save();f.globalCompositeOperation='destination-in';f.fillStyle=fade;f.fillRect(358,50,252,154);f.restore();
  c.save();c.beginPath();c.rect(378,52,236,160);c.clip();c.imageSmoothingQuality='low';c.shadowColor='#36132788';c.shadowBlur=1.7;c.shadowOffsetY=2.4+Math.abs(q.at(-1).y-l.knots.at(-1)[1])*.11;c.shadowOffsetX=1.5;
  c.drawImage(f.canvas,358,50,252,154);c.restore();f.clearRect(358,50,252,154)
 }
 c.save();c.shadowOffsetY=2.3+Math.abs(p.arc.at(-1).dy)*.14;c.shadowOffsetX=1.6;c.shadowColor='#391a2e87';c.shadowBlur=2.5;c.drawImage(paper.canvas,438,74);c.restore()
}
 const front=make(155,173),ctx=make(PW,960);
 ctx.drawImage(art,80,0);ctx.save();ctx.translate(80,0);band(ctx);ctx.restore();
 const base=ctx.getImageData(0,0,PW,960).data,rgba=ctx.createImageData(PW,960);
 for(let y=475;y<960;y++)base.fill(0,y*PW*4,(y*PW+136)*4);
 const tex2=prepareFold();dress();dressRose();
 return t=>{
 const data=rgba.data;data.set(base);
 drawSurface(data,tex2,L,t);drawSurface(data,tex2,R,t);
 shoulder3(data,t);roseVolume(data,t);ctx.putImageData(rgba,0,0);
 ctx.save();ctx.translate(80,0);paint3(ctx,t);roseFrame(ctx,t);
 const blink=Math.min(...[3.74,9.83].map(x=>Math.abs(t-x)));
 if(blink<.096){ctx.save();ctx.scale(960/760,960/760);lids(ctx,true,blink<.057);ctx.restore()}
 front.save();front.clearRect(0,0,155,173);front.translate(-510,-117);
 brow(front,true);bangs2(front,true,t);
 const fade=front.createLinearGradient(0,148,0,190);fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
 front.globalCompositeOperation='destination-in';front.fillStyle=fade;front.fillRect(510,117,155,173);
 front.restore();ctx.drawImage(front.canvas,510,117);ctx.restore();

 return ctx.canvas;
 };
}
