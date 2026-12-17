import type {Role} from './dialogue-motion';
import {decodeAssetImage,releaseAssetImage} from './asset-network';

// Native C01 coordinates. The lip line, highlights and transferred shadow are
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
const alarm=[
  'M-43 4 Q-21 -2 -7 -1 L0 0 L8 -1 Q27 0 43 4 Q23 3 9 7 Q0 8 -9 7 Q-23 4 -43 4Z',
  'M-42 6 Q-19 -4 0 0 Q22 -4 42 6 Q27 15 3 16 Q-24 16 -42 6Z',
  'M-41 8 Q-20 -5 -1 0 Q23 -4 41 8 C35 18 25 30 1 30 C-23 30 -33 19 -41 8Z',
  'M-23 6 Q-12 -2 0 0 Q14 -2 23 6 Q18 24 0 24 Q-15 24 -23 6Z'
];
const smirk=[
  'M-61 0 Q-36 4 0 0 Q54 -7 69 -21 Q36 6 -12 6 Q-45 6 -61 0Z',
  'M-61 0 Q-27 3 0 0 Q56 -8 69 -21 Q30 13 1 15 Q-19 18 -61 0Z',
  'M-61 0 Q-27 3 0 0 Q56 -8 69 -21 C39 5 35 27 2 30 Q-27 31 -61 0Z',
  'M-28 0 Q-5 1 28 -5 Q19 22 1 23 Q-16 24 -28 0Z'
];
const strain=[
  'M-54 7 Q-20 -3 0 0 Q25 -3 53 7 Q28 4 10 8 L-12 8 Q-27 5 -54 7Z',
  'M-54 7 Q-22 -3 0 0 Q26 -3 53 7 Q26 18 0 17 Q-24 18 -54 7Z',
  'M-54 7 Q-20 -4 0 0 Q28 -3 53 7 C36 12 33 32 0 32 Q-28 32 -54 7Z',
  'M-29 5 Q-12 -1 0 0 Q14 -1 28 5 Q22 25 0 24 Q-19 25 -29 5Z'
];
function speak(c:CanvasRenderingContext2D,art:HTMLImageElement,role:Role,id:number,mood:Mood){
  const ash=role==='pilot',win=mood==='win',hurt=mood==='danger';
  const x=ash?(win?1342:1336):(win?484:482);
  const y=ash?(win?537:542):(win?542:hurt?546:544);
  const depth=[0,7,16,30,23][id],round=id===4;
  c.save();c.translate(x,y);
  const matte=c.createRadialGradient(0,0,0,0,0,1);
  const skin=ash?'#eeb8a4':'#fac7b4';
  matte.addColorStop(.8,skin);matte.addColorStop(1,skin+'00');
  c.save();c.translate(0,win&&ash?5:12);c.scale(ash?(win?110:83):72,win&&ash?42:33);
  c.fillStyle=matte;c.fillRect(-1,-1,2,2);c.restore();
  function fill(path:string,color:string){
    c.fillStyle=color;c.fill(new Path2D(path));
  }
  if(!ash)fill(round?'M-23 4 Q-9 -10 0 -5 Q10 -10 23 4Z':'M-39 2 Q-7 -9 0 -5 Q9 -10 39 2Z','#d78476b5');
  const paths=hurt?(ash?strain:alarm):ash&&win?smirk:drawings[role];
  const mouth=new Path2D(paths[id-1]);
  const cavity=c.createLinearGradient(0,0,0,depth);
  cavity.addColorStop(0,'#3d1c24');cavity.addColorStop(1,ash?'#85433f':'#a85251');
  c.fillStyle=cavity;c.fill(mouth);
  c.save();c.clip(mouth);
  if(id>=2){
    if(!round)fill(win&&ash?'M-50 -3 L55 -15 L47 -5 Q4 8 -41 5Z':ash?'M-44 -3 H44 L35 4 Q5 7 -34 4Z':'M-33 -3 H32 L26 4 Q2 6 -24 4Z',ash?'#ecd0bd':'#ffe8d6');
    c.translate(0,depth);fill('M-26 1 Q-8 -13 11 -7 Q25 -4 29 2Z',ash?'#b66761':'#cd7571');
  }
  c.restore();c.lineJoin='round';c.strokeStyle=ash?'#391e22':'#59262a';c.lineWidth=ash?2.6:2;c.stroke(mouth);
  c.translate(0,depth);
  fill('M-20 2 Q-4 5 17 2 Q5 13 -20 2Z',ash?'#d4928155':'#ee9c8f99');
  if(!ash)fill('M-14 6 l9 1 2 2 -8 -1Z M8 7 l6 -1 -3 2Z','#fff0e6');
  const w=ash?44:34,sw=round?w*.8:w;
  c.drawImage(art,x-w/2,y+(win&&ash?15:17),w,15,-sw/2,ash?9:13,sw,15);
  c.restore();
}

export type RadioFrames=Record<Role,Record<Mood,HTMLCanvasElement[]>>;
export async function radioFrames():Promise<RadioFrames>{
 const frames:RadioFrames={operator:{focus:[],win:[],danger:[]},pilot:{focus:[],win:[],danger:[]}};
 await Promise.all((['focus','win','danger'] as const).map(async mood=>{
  const art=new Image();
  art.src=import.meta.env.BASE_URL+'comms/'+(mood==='focus'?'front':mood)+'-c01.webp';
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
