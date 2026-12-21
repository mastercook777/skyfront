import {calls} from './voice-edit';
import type {C} from './atlas';
import {smooth} from './edit';

// Offsets in the delivered young-07-r22 take. Corners stay on the
// perspective line of the lower visor. Keep the two breaths closed.
type Shape='rest'|'teeth'|'open'|'round'|'part';
const beats:[number,Shape][]=[
 [.035,'part'],[.085,'open'],[.196,'rest'],[.257,'teeth'],
 [.342,'part'],[.393,'open'],[.484,'teeth'],[.545,'round'],
 [.695,'teeth'],[.795,'rest'],
 [1.314,'part'],[1.384,'open'],[1.46,'teeth'],[1.61,'part'],
 [1.717,'teeth'],[1.824,'rest'],[1.913,'open'],[2.065,'teeth'],
 [2.172,'round'],[2.294,'part'],[2.399,'rest']
];
export function responsePose(t:number):Shape{
 let shape:Shape='rest';
 for(const [offset,pose] of beats){
  if(t<calls[2].start+offset)break;
  shape=pose;
 }
 return shape;
}

// Native art is 1672 x 941. Draw at 2x detail in the same camera space
// as the face, before the blue receiver and red interlock reflections.
export function answer(c:C,seconds:number){
 const shape=responsePose(seconds);
 if(shape==='teeth')return;
 c.save();
 c.scale(1600/1672,900/941);c.translate(730,362);c.scale(.5,.5);
 const path=(d:string,col:string|CanvasGradient)=>{
  c.fillStyle=col;c.fill(new Path2D(d));
 };
 const skin=c.createLinearGradient(455,430,681,407);
 skin.addColorStop(0,'#b17d79');skin.addColorStop(.8,'#aa7770');skin.addColorStop(1,'#a87370');
 const patch=new Path2D('M452 455 Q464 423 530 411 Q616 401 656 373 L693 367 L682 411 L597 449 L486 467 Z');
 c.save();c.clip(patch);
 c.fillStyle=skin;c.fillRect(452,360,240,111);
 path('M652 371 L641 391 647 409 615 447 698 426 698 371Z','#7ca8b2');
 c.restore();
 c.lineJoin='round';c.lineCap='round';
 if(shape==='rest'){
  const ink=new Path2D('M470 450 Q489 432 530 427 C560 422 590 422 614 412 Q643 400 675 381');
  c.strokeStyle='#35232c';c.lineWidth=5.4;c.stroke(ink);
  path('M468 452 Q478 436 505 433 L486 443Z','#211928');
 }else{
  const outline={
   part:'M469 451 Q493 425 540 421 Q616 415 676 380 Q652 411 595 428 Q512 452 469 451Z',
   open:'M469 451 Q485 424 536 418 Q611 415 676 380 Q656 416 597 441 Q533 465 469 451Z',
   round:'M497 445 Q521 420 561 418 Q605 414 649 396 Q625 429 582 440 Q531 456 497 445Z'
  }[shape];
  const mouth=new Path2D(outline);
  c.save();c.clip(mouth);
  c.fillStyle='#412532';c.fillRect(461,376,220,90);
  if(shape==='open')path('M504 461 Q526 440 567 441 Q594 440 620 430 L585 469Z','#92505a');
  if(shape!=='round')path('M487 438 Q545 402 658 383 L644 399 Q606 421 528 428 L490 442Z','#b0b4c6');
  c.restore();c.strokeStyle='#211929';c.lineWidth=4.4;c.stroke(mouth);
 }
 if(shape!=='open')path('M537 449 l15 -4 9 1 -21 5Z','#d5978b');
 c.restore();
}

// A reflected pair of overhead lamps moves down the curved visor as
// the pilot lifts his head. Keep the eyes readable through the answer.
export function canopy(c:C,seconds:number){
 const u=smooth(seconds,16.08,16.81);
 if(u<=0||u>=1)return;
 c.save();c.globalCompositeOperation='screen';
 c.beginPath();c.moveTo(626,392);c.quadraticCurveTo(694,263,842,335);
 c.lineTo(971,398);c.lineTo(1177,252);c.quadraticCurveTo(1191,370,1042,561);
 c.lineTo(902,595);c.quadraticCurveTo(704,559,626,392);c.clip();
 const x=523+721*u;
 const g=c.createLinearGradient(x,336,x+103,380);
 g.addColorStop(0,'#a5dbff00');g.addColorStop(.31,'#cff5ff50');g.addColorStop(.36,'#d3faff12');
 g.addColorStop(.51,'#d3faff48');g.addColorStop(.62,'#d3faff23');g.addColorStop(1,'#c0edff00');
 c.globalAlpha=.62*Math.sin(Math.PI*u);c.fillStyle=g;c.fillRect(600,220,602,390);
 c.restore();
}
