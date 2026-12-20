import * as T from 'three';
import {Kit,iron,cement,red,dark,white,glass,orange,keep,slate} from './kit';
import {seed} from './land';
export function incident(scene:T.Scene,k:Kit){
 const rnd=seed(407);
 const {box,cyl,beam,oval}=k;
 keep(232,-504,44,41,30);
 // Twin-boom lifter, sheared port wing and tail. The skid trail runs past both.
 k.group([230,21,-502],-.87,()=>{
  oval(0x574f39,-2,-2.92,27,13,.43,57);
  for(const s of [-1,1])box(0x322e26,s*6,-2.45,35,2.8,.5,67);
  for(let i=0;i<35;i++)box(rnd()>.43?iron:cement,rnd()*44-22,-2.4,4+rnd()*56,.4+rnd()*3,.65+rnd(),1+rnd()*4,rnd()*6);
  k.group([0,1,0],0,()=>{
   oval(white,0,0,-6,6.5,6.9,23);box(white,0,.2,2,11.7,10.5,27);
   oval(glass,0,3.25,-22.4,5.49,2.35,5.55);
   for(let s of [-1,1]){
    box(orange,s*5.95,.8,-2,1.11,3,26);
    for(let i=0;i<10;i++)box(dark,s*6.44,1,-13+i*2,.43,1,1.1)
   }
   cyl(dark,0,0,15,6.3,1,Math.PI/2);cyl(iron,0,0,15.5,5.52,1.2,Math.PI/2);
   for(let i=0;i<8;i++)beam(iron,[i-4,3,14],[i-4,3+rnd()*3,18+rnd()*4],.28);
   for(let s of [-1,1]){
    const span=s===1?31:12;
    box(white,s*(span/2+2),5,0,span,2.1,10,-s*.19);
    box(red,s*span,5.1,span*.085,4,2.36,10.5,-s*.19);
    cyl(iron,s*11,1,-1,3.65,13,Math.PI/2);cyl(white,s*11,1,-5,3.9,6,Math.PI/2);cyl(dark,s*11,1,-8.1,3,.5,Math.PI/2)
   }
  },.036,-.105);
  box(white,-24,2,17,21,2,10,-1.2,.1,.45);box(red,-24,3,17,5,2,10,-1.2,.1,.45);
  k.group([-6,2,35],.5,()=>{
   oval(cement,0,0,0,6,5,13);box(white,0,7,4,1.87,16,8,0,.4);box(red,0,12,6,2.15,5,8.3,0,.4);
   box(white,0,5,7,27,1.25,6)
  },.22,.35);
 });
 const smoke:T.Sprite[]=[];
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d')!;
 for(let i=0;i<80;i++){
  const a=rnd()*6.28,b=rnd()*32,x=64+b*Math.sin(a),y=64+b*Math.cos(a);
  const g=ctx.createRadialGradient(x,y,0,x,y,16+rnd()*15);
  g.addColorStop(0,'#ffffff77');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 }
 const tex=new T.CanvasTexture(canvas);
 for(let i=0;i<43;i++){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  scene.add(sprite);smoke.push(sprite)
 }
 return (t:number)=>smoke.forEach((o,i)=>{
  if(i>=30){
   const v=(i*.617+t*.32)%1;
   o.position.set(-317+19*Math.sin(i*2.75),2+v*26,-174+v*13+Math.sin(i)*5);
   o.scale.setScalar(17+v*37);o.material.opacity=.62*(1-v);o.material.rotation=t*.25+i;
   return
  }
  const steam=i>18,r=((i*.618+t*(steam?.061:.046))%1),w=(steam?16:19)+r*56;
  o.position.set((steam?554:216)+r*r*49+Math.cos(i*6.75+r*8)*r*12,(steam?69:24)+r*(steam?103:153),(steam?397:-509)-r*28+Math.sin(i+r*7)*r*16);
  o.scale.set(w,w,1);o.material.rotation=i+t*.1;
  o.material.color.setScalar(steam?.83:.048+r*.24);o.material.opacity=(1-r)*(steam?.36:.86)
 })
}
