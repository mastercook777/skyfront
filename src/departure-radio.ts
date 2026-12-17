import {ease} from './departure-time';

// The radio pause runs from 0.64 to 0.96 s. Hold the closed drawing
// across two animation frames at 24 fps. The eyes lead the camera.
export function radioAct(age:number){
 const lid=age<.665||age>=.845?0:age<.704||age>=.790?1:2;
 const dip=ease(age,.46,.757)*(1-ease(age,.77,1.06));
 const focus=ease(age,.785,1.23);
 const follow=1-ease(age,-.09,.35);
 // Hold the framing once her eyes are up. The last word only
 // changes the mouth drawing and the receiver light.
 const zoom=1+.038*ease(age,-.1,.65)+.078*focus;
 return {lid,dip,focus,follow,zoom};
}

type Pen=CanvasRenderingContext2D;

// Two separate lash contours in the original radio camera. Leave the
// brow line, fringe and headset untouched even at full closure.
function eyelids(c:Pen,closed:boolean){
 if(!closed){
  // Keep the shadowed pupils under the descending lashes.
  c.fillStyle='#412642';
  c.fill(new Path2D('M685 511L740 520Q732 544 710 543Q687 542 685 511 M891 532L925 520Q918 554 898 555Q889 554 891 532'));
  c.fillStyle='#1b112a';
  c.fill(new Path2D('M700 510L725 513Q722 536 712 535Q702 534 700 510 M898 528L914 522Q909 546 902 546Q895 546 898 528'));
 }
 const tone=c.createLinearGradient(0,480,0,556);
 tone.addColorStop(0,'#865052');tone.addColorStop(.46,'#be807c');tone.addColorStop(1,'#e1a99e');
 const fill=(color:string|CanvasGradient,path:string)=>{
  c.fillStyle=color;c.fill(new Path2D(path));
 };
 fill(tone,closed
  ? 'M607 481L664 476Q727 485 786 519L756 552L679 552L628 518Z'
  : 'M607 481L664 476Q727 485 786 519L760 538Q693 516 642 517Z');
 fill('#794852',closed
  ? 'M633 497Q690 509 754 531Q685 514 633 497'
  : 'M633 491Q702 495 758 521Q690 500 633 491');
 fill('#231524',closed
  ? 'M616 508L644 518L634 508Q686 542 759 540Q692 555 647 530L632 533L638 527Z'
  : 'M610 496L645 505L633 495Q692 502 766 531Q696 514 640 518L626 521L633 515Z');
 fill('#342030',closed?'M659 536L646 545L654 534L678 541L668 549L673 539Z':'M654 517L644 528L648 515Z');
 const far=c.createLinearGradient(882,532,938,548);
 far.addColorStop(0,'#955d66');far.addColorStop(.58,'#c5989e');far.addColorStop(1,'#95cdd1');
 fill(far,closed
  ? 'M872 549L889 520L942 495L953 499L928 562L870 561Z'
  : 'M872 549L889 520L942 495L953 499L933 528Z');
 fill('#201829',closed
  ? 'M874 551Q922 550 946 525L942 535L949 533Q921 563 874 551'
  : 'M873 547Q900 524 946 509L938 517L951 513L933 530Q898 534 873 547');
}

export function radioExpression(c:Pen,age:number,lid:number){
 if(lid)eyelids(c,lid===2);
 // A single cool reflection catches the open eyes as the clearance starts.
 const catchlight=ease(age,.845,.936)*(1-ease(age,.95,1.185));
 if(!catchlight)return;
 c.save();c.globalAlpha=catchlight*.9;c.fillStyle='#d2ffff';
 for(const [x,y,r] of [[724,532,5],[912,542,3]]){
  c.beginPath();c.ellipse(x,y,r,r*.58,-.22,0,Math.PI*2);c.fill();
 }
 c.restore();
}
