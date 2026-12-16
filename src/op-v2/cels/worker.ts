import {operatorCels} from './operator.js';
import {pilotCels} from './pilot.js';
import type {Cel,Request} from './types';

let paint:Cel;
let operator=false;
let canvas:OffscreenCanvas;
// No independent animation clock. Return one cropped exposure per request.
self.onmessage=({data:{ink,rose,frame,strong}}:MessageEvent<Request>)=>{
 if(ink){
  operator=!!rose;
  paint=operator?operatorCels(ink,strong):pilotCels(ink,strong);
  ink.close();
  canvas=new OffscreenCanvas(operator?820:540,operator?950:410);
 }
 const image=paint(frame/30);
 canvas.getContext('2d',{willReadFrequently:true})!.drawImage(image,operator?-80:-216,0);
 const bitmap=canvas.transferToImageBitmap();

 self.postMessage({bitmap,frame},{transfer:[bitmap]});
};
