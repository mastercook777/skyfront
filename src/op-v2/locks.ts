// Painted animation in the 760-unit character layout. Two cubic contours
// describe a complete cel, including its return edge. Only ink and paint
// are interpolated between the key drawings. No texture or UV displacement.
type C=CanvasRenderingContext2D;
type Edge=[number,number,number,number,number,number,number,number];
type Palette=readonly [string,string,string,string,string,string];
const ash:Palette=['#19131c','#2c2129','#503c41','#805f60','#c89590','#ffe7d7'];
const umber:Palette=['#1c161e','#291f29','#423138','#674f52','#ac8781','#f4c6b4'];
const rose:Palette=['#341f30','#512f42','#804f63','#ad7184','#dda0ad','#ffe4da'];

function point(a:Edge,t:number){
 const k=1-t,A=k*k*k,B=3*k*k*t,C=3*k*t*t,D=t*t*t;
 return [a[0]*A+a[2]*B+a[4]*C+a[6]*D,a[1]*A+a[3]*B+a[5]*C+a[7]*D];
}
function paint(c:C,p:Palette,l:Edge,r:Edge,shine=.47,rim=.14){
 const path=new Path2D();
 path.moveTo(l[0],l[1]);path.bezierCurveTo(l[2],l[3],l[4],l[5],l[6],l[7]);
 path.lineTo(r[6],r[7]);path.bezierCurveTo(r[4],r[5],r[2],r[3],r[0],r[1]);path.closePath();
 c.save();c.clip(path);
 const base=c.createLinearGradient(l[0],l[1],l[6],l[7]);
 for(const [a,color] of [[0,p[1]],[.49,p[2]],[.78,p[2]],[1,p[1]]] as const)base.addColorStop(a,color);
 c.fillStyle=base;c.fill(path);
 // Changing width, interrupted reflection and tapered graphite accents.
 function stroke(start:number,end:number,side:number,width:number,color:string,opacity:number,curve=0){
  const n=20;
  c.beginPath();
  for(let i=0;i<=2*n;i++){
   const u=i<=n?i/n:2-i/n,t=start+(end-start)*u;
   const a=point(l,t),b=point(r,t);
   const v=side+curve*u+Math.sin(Math.PI*u)*width*(i<=n?1:-1);
   c.lineTo(a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v);
  }
  c.closePath();c.fillStyle=color;c.globalAlpha=opacity;c.fill();
 }
 stroke(0,1,.91,.26,p[1],.84,-.08);
 stroke(0,.99,.34,.38,p[3],.79,-.18);
 stroke(.03,.96,rim,.14,p[4],.79,.05);
 stroke(.07,.94,.06,.047,p[5],.79);
 stroke(shine-.26,shine+.25,rim+.045,.085,p[5],.8,-.07);
 stroke(shine-.16,shine+.1,rim+.13,.034,p[5],.67,-.077);
 stroke(.1,.83,.54,.06,p[2],.55,-.08);
 stroke(.02,.76,.83,.051,p[0],.47,-.13);
 stroke(.36,1,.64,.036,p[1],.5,.08);
 stroke(.21,.81,.43,.018,p[4],.45,-.11);
 stroke(.12,.92,.04,.023,p[5],.85,.091);
 c.restore();
 c.lineWidth=1.03;c.lineJoin='round';c.strokeStyle=p[0];c.stroke(path);
}
// The fixed registration plate sits IN FRONT of the new cels. A short
// wash in the root shadow hides the thick end of each complete drawing.
function lift(c:C,path:string,a:number,b:number,x:number,y:number){
 c.save();c.globalCompositeOperation='destination-out';
 const fade=c.createLinearGradient(a,b,x,y);
 fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
 c.fillStyle=fade;c.fill(new Path2D(path));c.restore();
}
export type Layer={rect:[number,number,number,number];draw:(base:C,cel:C,u:number)=>void};
const pilot:Layer[]=[
 {rect:[154,55,96,48],draw(b,c,u){
  lift(b,'M162 64H210L205 86L197 94L165 96Z',205,84,193,84);
  paint(c,ash,[232,71,211,81,188,92-4*u,174-3*u,72-8*u],
   [226,92,205,105,182-2*u,93-6*u,174-3*u,72-8*u],.6);
 }},
 {rect:[133,103,89,42],draw(b,c,u){
  lift(b,'M144 105L181 114L190 114L189 138H143Z',186,119,180,120);
  paint(c,umber,[210,106,196,117,174,134-4*u,155-4*u,122-7*u],
   [204,122,186,137+u,167,137-6*u,155-4*u,122-7*u],.54);
 }},
 {rect:[131,145,94,38],draw(b,c,u){
  lift(b,'M140 150L181 154L189 160L184 176H140Z',184,159,181,159);
  paint(c,ash,[210,140,196,154,175,172-3*u,156-4*u,160-7*u],
   [212,159,190,176+u,169,175-5*u,156-4*u,160-7*u],.49);
 }},
 {rect:[435,116,69,49],draw(b,c,u){
  lift(b,'M455 145L470 140H495V156L470 156L451 150Z',459,150,466,150);
  paint(c,umber,[443,121,455,136,472+4*u,156-5*u,484+3*u,146-8*u],
   [443,139,453,150,475+5*u,165-6*u,484+3*u,146-8*u],.6,.064);
 }},
];
const operator:Layer[]=[
 {rect:[546,99,99,150],draw(b,c,u){
  lift(b,'M565 115H631V241L578 226L581 214Q589 185 579 153L573 142Z',575,132,581,150);
  paint(c,rose,[558,98,587+3*u,140-2*u,623+16*u,206-11*u,571,228],
   [558,121,585+2*u,152-2*u,614+15*u,206-11*u,571,222],.33,.17);
 }},
 {rect:[511,319,119,94],draw(b,c,u){
  lift(b,'M525 319H625V413L561 410L546 402Q546 390 543 373L533 357Z',524,325,530,339);
  paint(c,rose,[519,314,535+8*u,348-8*u,592+25*u,385-18*u,553,411],
   [521,340,534+7*u,364-7*u,578+24*u,389-16*u,544,405],.47);
 }},
 {rect:[125,175,150,181],draw(b,c,u){
  lift(b,'M146 200L232 207L231 224Q199 255 194 287L193 328L182 341H142Z',215,228,197,243);
  paint(c,rose,[261,180,221,236-7*u,141-26*u,295-15*u,188,355],
   [249,219,212,256-7*u,159-23*u,302-12*u,196,345],.41,.145);
 }}
];
export const layers=(rose:boolean)=>rose?operator:pilot;
