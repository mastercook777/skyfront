import {wind} from './wind';

type C=CanvasRenderingContext2D;
// These are drawings in portrait coordinates. The eyebrows and brow shadows
// go underneath the moving points. The painted crown stays on the fixed plate.
export function brow(c:C,rose:boolean){
 const skin=c.createLinearGradient(0,179,0,264);
 const paint=(path:string,color:string|CanvasGradient)=>{
  c.fillStyle=color;c.fill(new Path2D(path));
 };
 if(rose){
  skin.addColorStop(0,'#cc877a');skin.addColorStop(.55,'#f9cbb5');skin.addColorStop(1,'#facebb');
  paint('M590 145H646Q645 188 626 219Q614 226 596 249L579 265L553 273L537 265Q562 252 569 219L577 190Z',skin);
  paint('M594 245Q614 226 635 225Q607 235 594 250Z','#ae665f8d');
  paint('M596 244Q611 228 637 227Q609 234 596 244Z','#412832');
  paint('M596 244Q611 231 635 227Q611 228 596 244Z','#231a25');
  paint('M558 216L575 224L575 228L557 221Z','#462531');
 }else{
  skin.addColorStop(0,'#a66954');skin.addColorStop(.6,'#f4b99b');skin.addColorStop(1,'#f5bea3');
  paint('M458 144H501L500 175Q496 202 484 218L469 239L449 256L425 268L420 256Q441 245 444 224Z',skin);
  paint('M450 248Q466 232 485 226Q464 226 450 248Z','#ae6a52');
  paint('M451 246Q468 231 484 227L484 224Q465 228 451 246Z','#241821');
  paint('M435 222L448 225L448 228L437 227Z','#251922');
 }
}

type Point=[number,number];
type Curve=[Point,Point,Point,Point,Point,Point,Point];
// Each contour runs down the lit edge and back along the shade edge.
// Apply progressively greater rotation towards the end, with a small lag
// between the main bang and the thinner point over the far brow.
const roseMain:Curve=[[594,147],[581,194],[575,246],[549,262],[597,235],[624,175],[629,134]];
const roseSide:Curve=[[625,144],[623,185],[612,233],[592,254],[627,226],[642,175],[642,126]];
const ashMain:Curve=[[452,149],[448,199],[458,238],[426,257],[474,239],[491,185],[496,128]];
const ashSide:Curve=[[486,155],[486,193],[475,225],[456,247],[486,224],[498,189],[499,152]];

export function bangs(c:C,rose:boolean,t:number,still:boolean){
 function paint(shape:Curve,side:boolean){
  const q=still?0:wind(t-(side?.32:.12)-(rose?0:.13));
  const p=still?0:wind(t-(side?.45:.26)-(rose?0:.13));
  const angle=(rose?(side?.115:.146):(side?.093:.136));
  const [rx,ry]=shape[0];
  function point(i:number):Point{
   const [x,y]=shape[i];
   const gain=[0,.29,.94,1,.84,.22,0][i];
   const a=angle*gain*(i===3?p:q),sn=Math.sin(a),cs=Math.cos(a);
   return [rx+(x-rx)*cs-(y-ry)*sn,ry+(x-rx)*sn+(y-ry)*cs];
  }
  const [a,b,d,e,f,g,h]=shape.map((_,i)=>point(i));
  const outline=new Path2D();
  outline.moveTo(...a);outline.bezierCurveTo(...b,...d,...e);outline.bezierCurveTo(...f,...g,...h);
  c.save();c.translate(rose?6:4,rose?6:5);c.fillStyle=rose?'#ad605681':'#884a30a6';c.fill(outline);c.restore();
  const tone=c.createLinearGradient(a[0],a[1],e[0],e[1]);
  const palette=rose?(side?['#623e50','#82525f','#865b66']:['#986c7d','#906572','#825362']):
                    (side?['#322528','#403031','#483436']:['#523d40','#473739','#402d30']);
  tone.addColorStop(0,palette[0]);tone.addColorStop(.62,palette[1]);tone.addColorStop(1,palette[2]);
  c.fillStyle=tone;c.fill(outline);
  c.save();c.clip(outline);
  function brush(start:Point,control:Point,end:Point,width:number,color:string){
   const path=new Path2D();path.moveTo(...start);
   path.quadraticCurveTo(control[0]-width,control[1],...end);
   path.quadraticCurveTo(control[0]+width,control[1],...start);
   c.fillStyle=color;c.fill(path);
  }
  const mix=(u:Point,v:Point,k:number):Point=>[u[0]+(v[0]-u[0])*k,u[1]+(v[1]-u[1])*k];
  brush(mix(a,h,.84),mix(g,f,.51),e,side?4:8,rose?'#48253669':'#170e1878');
  brush(mix(a,h,.26),mix(b,d,.58),e,side?2:5,rose?'#c88a9782':'#93626366');
  brush(mix(a,h,.62),mix(g,f,.66),e,1.25,rose?'#e9a7a981':'#b57a7075');
  brush(mix(a,h,.12),mix(b,d,.67),e,1.5,rose?'#532b4073':'#1e141a91');
  c.restore();
  c.lineWidth=side?1.2:1.45;c.strokeStyle=rose?'#402230':'#21171b';c.stroke(outline);
 }
 paint(rose?roseSide:ashSide,true);
 paint(rose?roseMain:ashMain,false);
}
