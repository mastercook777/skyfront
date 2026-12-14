// Shared source for Vanguard's approved flight wing markings. Coordinates are
// positive span and forward/aft in the flight wing's own frame; the mech's
// stowed wing maps these to span-down coordinates, dorsal face toward rear.
export type WingPoint=readonly [number,number];
export type WingMark={points:readonly WingPoint[];width:number;color:number};
export const mainWingSections:readonly (readonly [number,number,number,number,number])[]=[[0,.64,-1.13,.03,.19],[.54,.39,-1.42,.025,.17],[1.38,-.25,-1.66,0,.095],[2.22,-.91,-1.83,-.04,.043]];
export function wingMarkings(enemy=false):WingMark[]{
 const signal=enemy?0x81503b:0xc9323d;
 return [
  {points:[[.68,-.78],[.92,-.96],[1.08,-.96],[1.23,-1.10],[1.23,-1.44],[1.80,-1.59]],width:.018,color:0x8c9aa4},
  {points:[[1.30,-.40],[1.41,-.67],[1.65,-.79],[1.87,-1.21]],width:.017,color:0x8c9aa4},
  {points:[[1.23,-1.15],[1.69,-1.44]],width:.11,color:signal},
  {points:[[1.43,-1.12],[1.91,-1.47]],width:.10,color:signal},
  {points:[[.77,-1.20],[.98,-1.24]],width:.045,color:0xe5ad52}
 ];
}
export function wingUV(span:number,z:number):WingPoint{
 const rows=mainWingSections,last=rows[rows.length-1],x=Math.max(0,Math.min(last[0],span));
 let i=0;while(i<rows.length-2&&x>rows[i+1][0])i++;
 const [a,af,ar]=rows[i],[b,bf,br]=rows[i+1],t=(x-a)/(b-a),front=af+(bf-af)*t,rear=ar+(br-ar)*t;
 return [x/last[0],Math.max(0,Math.min(1,(front-z)/(front-rear)))];
}

export type AceStripeLayout='original'|'swept'|'edge-pair'|'single'|'nose'|'edge-flow';
// Lab-only candidate. Shared source coordinates keep both bars on the existing
// wing surface; preserve signal hue, widths, and all non-signal markings.
export function aceWingMarkings(layout:AceStripeLayout='original'):WingMark[]{
 const marks=wingMarkings();
 if(layout==='original')return marks;
 // A: paired, leading-edge-following marks with staggered lengths. B: one
 // dominant stripe and one short recognition tick. C: clean wing, nose accents.
 if(layout==='edge-pair')return marks.map((mark,i)=>i===2?{...mark,width:.095,points:[[1.13,-.39],[1.38,-.58],[1.89,-.98]]}:i===3?{...mark,width:.075,points:[[1.48,-.85],[2.00,-1.26]]}:mark);
 if(layout==='single')return marks.map((mark,i)=>i===2?{...mark,width:.125,points:[[1.17,-.65],[1.43,-.85],[1.94,-1.25]]}:i===3?{...mark,width:.055,points:[[1.91,-1.02],[2.10,-1.17]]}:mark);
 if(layout==='nose'||layout==='edge-flow')return marks.filter((_,i)=>i!==2&&i!==3);
 return marks.map((mark,i)=>i===2?{...mark,points:[[1.39,-1.12],[1.83,-1.45]]}:i===3?{...mark,points:[[1.64,-.96],[2.08,-1.29]]}:mark);
}

// A2: continuous two-tone leading-edge recognition band. Fraction is measured
// from the leading edge towards the trailing edge of the original wing chord.
// The inner red panel tapers to zero; navy carries the line to the outer wing.
export const aceEdgeFlow=[
 {span:.28,outer:.105,split:.17,inner:.265},
 {span:.54,outer:.105,split:.17,inner:.275},
 {span:1.08,outer:.105,split:.18,inner:.29},
 {span:1.38,outer:.105,split:.19,inner:.245},
 {span:1.58,outer:.105,split:.19,inner:.19},
 {span:2.02,outer:.105,split:.18,inner:.18},
 {span:2.15,outer:.14,split:.14,inner:.14}
] as const;
export function wingDepthAt(span:number,chord:number):number{
 const rows=mainWingSections;let i=0;while(i<rows.length-2&&span>rows[i+1][0])i++;
 const [a,af,ar]=rows[i],[b,bf,br]=rows[i+1],t=(span-a)/(b-a),front=af+(bf-af)*t,rear=ar+(br-ar)*t;
 return front+(rear-front)*chord;
}
