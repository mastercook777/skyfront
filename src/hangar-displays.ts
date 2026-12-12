// Live display projection registered to the accepted 1672 x 941 cabin painting.
 // The canvas uses the very same cover crop as the foreground; only screen interiors are repainted.
const REF_W=1672,REF_H=941,W=180,H=80;
type Screen={x:number;y:number;ux:number;uy:number;vx:number;vy:number};
const screens:Screen[]=[
 {x:320,y:646,ux:166,uy:-3,vx:36,vy:77},
 {x:1130,y:640,ux:166,uy:-3,vx:42,vy:71},
];
export class HubDisplays{
 private readonly c:CanvasRenderingContext2D;
 private last=-1;
 constructor(private readonly canvas:HTMLCanvasElement){
  canvas.width=836;canvas.height=471;this.c=canvas.getContext('2d')!;
 }
 draw(t:number,reduced=false){
  const tick=reduced?0:Math.floor(t*15);
  if(tick===this.last)return;this.last=tick;
  const c=this.c,s=this.canvas.width/REF_W,h=this.canvas.height/REF_H,time=tick/15;
  c.setTransform(s,0,0,h,0,0);c.clearRect(0,0,REF_W,REF_H);
  screens.forEach((p,index)=>{
   // Soft emitted cyan spill on the adjacent console lip, not an animated image.
   const gx=p.x+(p.ux+p.vx)/2,gy=p.y+p.vy+3;
   c.save();c.translate(gx,gy);c.scale(1,.30);
   const spill=c.createRadialGradient(0,0,4,0,0,115);
   spill.addColorStop(0,'rgba(69,178,220,.13)');spill.addColorStop(1,'rgba(69,178,220,0)');
   c.fillStyle=spill;c.fillRect(-115,-115,230,230);c.restore();
   c.save();c.transform(p.ux/W,p.uy/W,p.vx/H,p.vy/H,p.x,p.y);
   c.beginPath();c.rect(1,1,W-2,H-2);c.clip();
   const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b2537');bg.addColorStop(1,'#123d50');
   c.fillStyle=bg;c.fillRect(0,0,W,H);
   c.strokeStyle='rgba(91,182,216,.19)';c.lineWidth=.6;
   c.beginPath();for(let x=4;x<W;x+=15){c.moveTo(x,0);c.lineTo(x,H);}for(let y=4;y<H;y+=12){c.moveTo(0,y);c.lineTo(W,y);}c.stroke();
   c.fillStyle='#91d3e5';c.font='5px monospace';c.fillText(index?'FRAME / DIAGNOSTIC BUS':'BAY / SURVEILLANCE',7,9);
   c.fillStyle='#5c9fb7';c.fillText('LINK',W-23,9);
   const scan=(time*24)%(W-12)+6;
   const trace=(x:number)=>.5+.20*Math.sin(x*.22+time*1.9+index)+.14*Math.sin(x*.49-time*2.3)+.09*Math.cos(x*.91+time*.7);
   const left=7,right=index?125:83,top=index?19:29,bottom=70;
   c.beginPath();c.moveTo(left,bottom);
   for(let x=left;x<=right;x+=2)c.lineTo(x,bottom-(bottom-top)*trace(x));
   c.lineTo(right,bottom);c.closePath();c.fillStyle='rgba(73,188,223,.26)';c.fill();
   c.beginPath();for(let x=left;x<=right;x+=2){const y=bottom-(bottom-top)*trace(x);if(x===left)c.moveTo(x,y);else c.lineTo(x,y);}
   c.strokeStyle='#76c8e0';c.lineWidth=1.1;c.stroke();
   if(!index){
    const cx=132,cy=44,r=28,a=time*1.05;
    c.strokeStyle='rgba(105,190,221,.64)';c.lineWidth=.7;
    for(const radius of [10,19,r]){c.beginPath();c.arc(cx,cy,radius,0,Math.PI*2);c.stroke();}
    c.beginPath();c.moveTo(cx-r,cy);c.lineTo(cx+r,cy);c.moveTo(cx,cy-r);c.lineTo(cx,cy+r);c.stroke();
    c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r,a-.52,a);c.closePath();c.fillStyle='rgba(95,215,230,.23)';c.fill();
    c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);c.strokeStyle='#a6ebef';c.stroke();
    for(const [bx,by] of [[-12,8],[9,-16],[18,5]]){c.fillStyle='rgba(151,229,230,.8)';c.fillRect(cx+bx-1,cy+by-1,2,2);}
   }else{
    for(let j=0;j<5;j++){const y=20+j*10,level=.45+.27*Math.sin(time*.9+j*1.2);
     c.fillStyle='#26556a';c.fillRect(134,y,37,4);c.fillStyle='#69bdd4';c.fillRect(134,y,37*level,4);}
    c.fillStyle='rgba(130,224,242,.32)';c.fillRect(scan,14,1,56);
   }
   c.fillStyle='rgba(145,220,237,.21)';c.fillRect(5,74,W-10,1);c.restore();
  });
  this.canvas.dataset.displayTick=String(tick);
 }
}
