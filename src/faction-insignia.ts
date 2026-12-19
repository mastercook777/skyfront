// Unit 072 (not a national faction mark). Shared geometry from the Pilot V2 helmet and
// Vanguard shoulder. Use a single ink with clear gaps between the feathers.
// Local coordinate system is Y-up, with a 0.38 x 0.282 bounding box.
export const flightInsignia:number[][][]=[
 [[0,.091],[.021,.059],[.015,-.082],[0,-.127],[-.015,-.082],[-.021,.059]],
 ...[-1,1].flatMap(side=>[
  [[.027,.077],[.19,.155],[.152,.097],[.029,.042]],
  [[.029,.028],[.14,.078],[.112,.035],[.028,-.007]],
  [[.027,-.02],[.087,.009],[.026,-.074]]
 ].map(path=>path.map(([x,y])=>[x*side,y])))
];

export function stampInsignia(c:CanvasRenderingContext2D,x:number,y:number,width:number,ink:string){
 c.save();c.translate(x,y);c.scale(width/.38,-width/.38);c.fillStyle=ink;
 for(const path of flightInsignia){
  c.beginPath();c.moveTo(path[0][0],path[0][1]-.014);
  for(const point of path.slice(1))c.lineTo(point[0],point[1]-.014);
  c.closePath();c.fill();
 }
 c.restore();
}
