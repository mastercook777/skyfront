import type {Role} from './dialogue-motion';
import {decodeAssetImage,releaseAssetImage} from './asset-network';

// Native 1774 x 887 coordinates. The lip line, highlights and transferred shadow are
// painted once per exposure. Even the wide Ash pose clears the visor guard.
const drawings={
  operator:[
    'M-39 2 Q-20 -1 -7 -1 L0 0 L8 -1 Q23 0 39 2 Q20 2 8 6 Q0 8 -9 6 Q-23 2 -39 2Z',
    'M-39 2 Q-20 -2 -8 -1 L0 0 L9 -1 Q24 0 39 2 C24 3 21 15 1 16 C-20 16 -24 4 -39 2Z',
    'M-40 2 Q-21 -2 -8 -1 Q0 1 8 -1 Q23 -2 40 2 C29 4 28 29 1 30 C-26 30 -27 5 -40 2Z',
    'M-22 4 Q-14 -1 -5 0 L0 1 L5 0 Q16 0 22 4 C17 15 13 23 0 23 Q-15 23 -22 4Z'
  ],
  pilot:[
    'M-50 1 L-12 -1 L0 0 L13 -1 L49 1 Q24 3 15 6 L-18 6Z',
    'M-50 1 L-13 -2 L1 0 L13 -1 L49 1 L26 14 Q7 19 -23 15Z',
    'M-51 1 Q-22 -3 -10 -2 L0 0 L11 -2 L50 1 C38 4 34 27 14 30 Q-2 33 -19 29 C-35 25 -38 7 -51 1Z',
    'M-27 2 Q-17 -2 0 0 Q18 -1 26 2 Q21 23 3 24 Q-18 24 -27 2Z'
  ]
};

type Mood='focus'|'win'|'danger';
// A level upper lip and a smaller jaw excursion keep Rose collected.
const command=[
  'M-35 2 Q-18 -1 -7 -1 L0 1 L8 -1 Q22 0 35 2 Q15 3 8 5 Q0 7 -10 5 Q-22 3 -35 2Z',
  'M-36 3 Q-21 -2 -8 -1 Q0 1 8 -1 Q23 -1 36 3 C23 7 18 13 0 13 C-16 13 -23 7 -36 3Z',
  'M-37 4 Q-21 -2 -8 -1 Q0 1 8 -1 Q24 -1 37 4 C25 10 24 23 0 24 C-25 24 -25 10 -37 4Z',
  'M-22 4 Q-8 -1 0 1 Q13 -1 22 4 C17 11 15 19 0 19 Q-15 19 -22 4Z'
];
// The resting plate carries the hint of a smile. On vowels both corners
// settle together. Keep the rounded pose centered under the nose.
const confident=[
  'M-50 -1 Q-36 1 -12 -1 L1 0 L12 -1 Q36 1 50 -1 C31 2 24 6 0 6 C-25 6 -32 2 -50 -1Z',
  'M-48 0 Q-32 1 -10 -1 L0 0 L12 -1 Q32 1 48 0 C34 3 25 15 0 15 C-25 15 -33 4 -48 0Z',
  'M-46 1 Q-31 1 -12 -1 L1 0 L11 -1 Q36 1 46 1 C32 6 29 27 0 27 C-30 27 -32 6 -46 1Z',
  'M-31 3 Q-19 -1 -6 0 L1 1 L9 0 Q24 0 31 3 C22 12 19 22 0 22 C-19 22 -22 12 -31 3Z'
];
const strain=[
  'M-54 7 Q-20 -3 0 0 Q25 -3 53 7 Q28 4 10 8 L-12 8 Q-27 5 -54 7Z',
  'M-54 7 Q-22 -3 0 0 Q26 -3 53 7 Q26 18 0 17 Q-24 18 -54 7Z',
  'M-54 7 Q-20 -4 0 0 Q28 -3 53 7 C36 12 33 32 0 32 Q-28 32 -54 7Z',
  'M-29 5 Q-12 -1 0 0 Q14 -1 28 5 Q22 25 0 24 Q-19 25 -29 5Z'
];
export function speak(c:CanvasRenderingContext2D,art:HTMLImageElement,role:Role,id:number,mood:Mood){
  const ash=role==='pilot',win=mood==='win',hurt=mood==='danger';
  const ace=ash&&win,alert=!ash&&hurt;
  const x=ash?(ace?1337:1336):(win||alert?484:482);
  const y=ash?(ace?541:542):(win?542:alert?545:544);
  const depth=(ace?[0,6,15,27,22]:alert?[0,6,13,24,19]:[0,7,16,30,23])[id],round=id===4;
  c.save();c.translate(x,y);
  const matte=c.createRadialGradient(0,0,0,0,0,1);
  const skin=ace?'#f2bbac':alert?'#f9c5b5':ash?'#eeb8a4':'#fac7b4';
  matte.addColorStop(.8,skin);matte.addColorStop(1,skin+'00');
  c.save();c.translate(0,12);c.scale(ash?83:72,33);
  c.fillStyle=matte;c.fillRect(-1,-1,2,2);c.restore();
  function fill(path:string,color:string){
    c.fillStyle=color;c.fill(new Path2D(path));
  }
  if(!ash)fill(round?'M-23 4 Q-9 -10 0 -5 Q10 -10 23 4Z':'M-39 2 Q-7 -9 0 -5 Q9 -10 39 2Z','#d78476b5');
  const paths=alert?command:ace?confident:hurt?strain:drawings[role];
  const mouth=new Path2D(paths[id-1]);
  const cavity=c.createLinearGradient(0,0,0,depth);
  cavity.addColorStop(0,'#3d1c24');cavity.addColorStop(1,ash?'#85433f':'#a85251');
  c.fillStyle=cavity;c.fill(mouth);
  c.save();c.clip(mouth);
  if(id>=2){
    if(!round)fill(ace?'M-38 -3 H38 L31 4 Q0 5 -31 4Z':ash?'M-44 -3 H44 L35 4 Q5 7 -34 4Z':'M-33 -3 H32 L26 4 Q2 6 -24 4Z',ash?'#ecd0bd':'#ffe8d6');
    c.translate(0,depth);fill('M-26 1 Q-8 -13 11 -7 Q25 -4 29 2Z',ash?'#b66761':'#cd7571');
  }
  c.restore();c.lineJoin='round';c.strokeStyle=ash?'#391e22':'#59262a';c.lineWidth=ash?2.6:2;c.stroke(mouth);
  c.translate(0,depth);
  fill('M-20 2 Q-4 5 17 2 Q5 13 -20 2Z',ash?'#d4928155':'#ee9c8f99');
  if(!ash)fill('M-14 6 l9 1 2 2 -8 -1Z M8 7 l6 -1 -3 2Z','#fff0e6');
  const w=ash?44:34,sw=round?w*.8:w;
  c.drawImage(art,x-w/2,y+(ace?15:alert?14:17),w,15,-sw/2,ace?12:alert?11:ash?9:13,sw,15);
  c.restore();
}

export type RadioFrames=Record<Role,Record<Mood,HTMLCanvasElement[]>>;
export async function radioFrames():Promise<RadioFrames>{
 const frames:RadioFrames={operator:{focus:[],win:[],danger:[]},pilot:{focus:[],win:[],danger:[]}};
 await Promise.all((['focus','win','danger'] as const).map(async mood=>{
  const art=new Image();
  art.src=import.meta.env.BASE_URL+'comms/'+(mood==='focus'?'front-c01':mood+'-c02')+'.webp';
  try{
    await decodeAssetImage(art);
    for(const role of ['operator','pilot'] as const){
      const x=role==='operator'?482:1336;
      for(let id=0;id<5;id++){
        const face=document.createElement('canvas');
        face.width=480;face.height=288;
        const c=face.getContext('2d')!;
        c.imageSmoothingQuality='high';
        c.scale(2/3,2/3);c.translate(360-x,-230);
        c.drawImage(art,0,0);
        if(id)speak(c,art,role,id,mood);
        frames[role][mood].push(face);
      }
    }

  }finally{releaseAssetImage(art);}
 }));
 return frames;
}
