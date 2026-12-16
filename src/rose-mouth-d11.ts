// D11 is drawn on the original unpadded 820 x 960 Rose ink plate.
// The visible turn in the upper lip sits to screen right of the corner midpoint.
// Each mouth is its own exposure. Keep the upper edge steady across the vowels.
const drawings=[
  {
    opening:'M550 340 Q559 339.6 569 339.6 C574 339.6 575 342 581 341 Q585 340.5 589 344 L586 343.3 Q583 342 580 343.5 C573 346 566 342 559 341.5Z',
    lower:'M558 341 Q576 347 585 342 Q581 355 565 349Z',
    shine:'M566 345l4 .3 2 1.4-4-.4ZM577 347l2-1 1 2Z',
    shadow:[563,353,20,9]
  },
  {
    opening:'M550 340 C560 340 567 338.4 573 339 Q577 340.5 581 340 Q585 340 589 344 L586 344 C582 350 576 351 568 348 Q561 345 555 342Z',
    lower:'M556 342 Q570 350 585 344 Q582 359 565 352Z',
    teeth:'M560 338 L584 339 L581 342.6 Q575 341.6 571 341.3 L564 341Z',
    tongue:'M562 347 Q569 344 575 347 Q579 347 580 351 L569 351Z',
    shine:'M566 349l5 .8 1 1-4-.2ZM577 351l2-1 .3 2Z',
    shadow:[563,357,20,9]
  },
  {
    opening:'M551 340 Q562 339 572 338.5 C577 338.7 580 341 582 340 Q586 340 589 344 L586 344 C584 351 581 355 574 355 C565 354 563 347 557 342Z',
    lower:'M555 341 Q575 351 586 343 Q580 369 562 355Z',
    teeth:'M558 337 L584 337 L582 342.6 Q577 342 575 341.4 Q568 340 562 341.4Z',
    tongue:'M562 351 Q565 347 571 349 C573 349 581 350 580 355 L575 357 567 356Z',
    shine:'M566 355l4 .8 2 1.3-4-.6ZM576 357l2-1 .5 2Z',
    shadow:[562,361,20,9]
  },
  {
    opening:'M562 341 Q568 339 573 339.6 C579 341 582 340 584 344 C583 350 580 352 575 352 C568 352 566 344 562 341Z',
    lower:'M560 341 Q576 348 584 343 Q581 363 567 353Z',
    tongue:'M566 350 Q570 346 575 348 Q579 349 579 353 L570 353Z',
    shine:'M569 352l4 1 .5 1-3-.6ZM577 354l2-1 .3 2Z',
    shadow:[565,358,17,9]
  }
];

export function roseInk(base:HTMLImageElement,id:number,area:{x:number;y:number;w:number;h:number}){
  const out=document.createElement('canvas');
  // Supersample the small curves, then soften the ink to match the plate.
  const scale=4;
  out.width=area.w*scale;out.height=area.h*scale;
  const c=out.getContext('2d')!;
  c.scale(scale,scale);
  c.translate(-area.x,-area.y);
  c.drawImage(base,0,0);
  if(!id)return out;

  const d=drawings[id-1];
  function paint(path:string,style:string|CanvasGradient){
    c.fillStyle=style;
    c.fill(new Path2D(path));
  }
  // A restricted skin matte preserves the headset, silhouette and nose.
  const skin=c.createLinearGradient(556,336,582,364);
  skin.addColorStop(0,'#fbd0bc');skin.addColorStop(1,'#facfba');
  paint('M547 337 L573 335 L592 337 L593 350 L583 360 L559 360 L547 344Z',skin);
  const shade=c.createLinearGradient(0,341,0,d.shadow[1]+1);
  shade.addColorStop(0,'#e88d8099');shade.addColorStop(1,'#ec948000');
  paint(d.lower,shade);
  if(id!==4)paint('M557 340 Q569 334 578 338 Q585 336 588 343Z','#db83756b');
  else paint('M563 341 Q572 336 577 339 Q582 338 583 344Z','#db83756b');

  const mouth=new Path2D(d.opening);
  const cavity=c.createLinearGradient(567,339,568,d.shadow[1]-5);
  cavity.addColorStop(0,'#47232a');cavity.addColorStop(1,'#974e50');
  c.fillStyle=cavity;c.fill(mouth);
  c.save();c.clip(mouth);
  if(d.teeth){
    const ivory=c.createLinearGradient(560,340,584,342);
    ivory.addColorStop(0,'#bc887c');ivory.addColorStop(.48,'#ffebda');ivory.addColorStop(1,'#d3a192');
    paint(d.teeth,ivory);
  }
  if(d.tongue)paint(d.tongue,'#bf706d');
  c.restore();
  c.lineJoin='round';c.lineWidth=.65;c.strokeStyle='#56272a';c.stroke(mouth);
  paint(d.shine,'#ffefe5');
  // Keep the original sublabial brushwork, registered separately for each
  // drawing. It is baked into the same precomposed cel as the lips.
  const [x,y,w,h]=d.shadow;
  c.drawImage(base,563,351,20,9,x,y,w,h);
  // A small, fixed kernel keeps the line soft at face size without introducing
  // diagonal stair steps in the magnifier. Run only while preparing the four cels.
  const pixels=c.getImageData(0,0,out.width,out.height);
  const src=pixels.data;
  const temp=new Uint8ClampedArray(src.length);
  for(const step of [4,out.width*4]){
    const from=step===4?src:temp,to=step===4?temp:src;
    to.set(from);
    for(let i=step*4;i<src.length-step*4;i++){
      if(step===4&&(i%(out.width*4)<16||i%(out.width*4)>=(out.width-4)*4))continue;
      to[i]=(from[i]*70+(from[i-step]+from[i+step])*56+
        (from[i-2*step]+from[i+2*step])*28+
        (from[i-3*step]+from[i+3*step])*8+from[i-4*step]+from[i+4*step])/256;
    }
  }
  // Feather only clean skin. The microphone and jaw use the untouched plate.
  for(let j=0;j<out.height;j++){
    const y=area.y+j/scale;
    const radius=27-Math.max(0,y-350)*.48;
    for(let i=0;i<out.width;i++){
      const x=area.x+i/scale;
      const edge=Math.min(radius-Math.abs(x-570),y-332,373-y);
      src[(j*out.width+i)*4+3]=255*Math.min(1,Math.max(0,edge/4));
    }
  }
  c.putImageData(pixels,0,0);
  return out;
}
