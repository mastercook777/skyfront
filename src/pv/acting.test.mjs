import {Matrix4,Vector3} from 'three';
import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {frame,exposures,insert,salute,helmetBeat} from './acting';
import {platePath,reviewIDs} from './plate-ids';
import {curtain,impactAt} from './painted';
import {memoryDock} from './service';
import {air,Stage,passengerView,escortedFlight} from './stage';
import {streetPass} from './industry';
import {grasp,motion,gripTiming} from './grip';

const hashPlate=id=>createHash('sha256').update(readFileSync('public/pv-review/acting/'+id+'.webp')).digest('hex');
it('uses independent frames and retires the disconnected forearm on both sides of the cut',()=>{
 const manifest=JSON.parse(readFileSync('public/pv-review/acting/art.json','utf8'));
 expect(manifest).toHaveLength(13);
 for(const {id,reviewSha256,width,height,shot} of manifest){
  if(['mate','laugh'].includes(id)){
   expect(reviewIDs(24)).not.toContain(id);
   expect(hashPlate(id)).toEqual(reviewSha256);
   continue;
  }
  expect(reviewIDs(+shot)).toContain(id);
  const path=platePath(id);
  expect(path).toBe('./pv-review/acting/'+id+'.webp');
  expect(createHash('sha256').update(readFileSync('public/'+path)).digest('hex')).toEqual(reviewSha256);
  if(id in exposures)expect([width,height]).toEqual(id==='keys'?[1024,1535]:[1536,1024]);
 }
 expect(reviewIDs(25)).toEqual(['RoseConsole','keys','bridgeClean','turn']);
 for(const [key,track] of Object.entries(exposures)){
  expect(new Set(track.map(k=>k[1])).size).toBe(key==='keys'?4:6);
  for(const [t,i] of track.slice().reverse())expect(frame(key,t)).toBe(i);
 }
 expect(frame('keys',135.81)).toBe(1);
 expect(frame('turn',136.81)).toBe(2);
 expect(frame('turn',138)).toBe(5);
 expect(frame('lift',142.83)).toBe(3);
});
it('keeps the wrist fixed across the match cut, squeezes before lifting and recoils at the muzzle',()=>{
 const civil=motion(false,106),combat=motion(true,106);
 for(const key of ['near','x','y','z','roll','yaw','pitch','grip'])expect(civil[key]).toBeCloseTo(combat[key],6);
 expect(motion(false,gripTiming.debris).grip).toBe(1);
 expect(motion(false,gripTiming.raise).up).toBe(0);
 expect(motion(true,gripTiming.lock).grip).toBe(1);
 expect(motion(true,gripTiming.fire).recoil).toBe(0);
 expect(motion(true,gripTiming.fire+.08).recoil).toBeGreaterThan(.4);
 const s=grasp(true).bake();
 const sample=t=>{
  s.animate((t-106)/5);s.scene.updateMatrixWorld();s.eye.updateMatrixWorld();
  return s.scene.getObjectByName('muzzle').position.clone().setFromMatrixPosition(s.scene.getObjectByName('muzzle').matrixWorld).project(s.eye);
 };
 const a=sample(gripTiming.fire);
 expect(Math.abs(a.x)).toBeLessThan(.97);
 expect(Math.abs(a.y)).toBeLessThan(.97);
 // The muzzle exits left and the recoil travels back to camera right.
 expect(a.x).toBeLessThan(-.62);
 expect(sample(gripTiming.fire+.11).x).toBeGreaterThan(a.x);
 expect(sample(gripTiming.fire)).toEqual(a);
 s.dispose();
});

it('pivots into a vertical grip, locks the lower fingers, and pulls the trigger only at firing',()=>{
 const s=grasp(true).bake(),node=name=>s.scene.getObjectByName(name);
 const sample=t=>{
  s.animate((t-106)/5);
  s.scene.updateMatrixWorld();
  const world=name=>node(name).position.clone().setFromMatrixPosition(node(name).matrixWorld);
  const up=world('grip-top').sub(world('grip-base')).normalize();
  expect(up.y).toBeGreaterThan(.93);
  return node('trigger').rotation.z;
 };
 const rest=sample(106.5);
 expect(sample(109.24)).toBeCloseTo(rest);
 expect(sample(109.58)).toBeGreaterThan(rest+.21);
 expect(sample(110.7)).toBeCloseTo(rest);
 s.dispose();
});
it('connects the tower to Ash, cuts to the offered fist, then makes and releases contact',()=>{
 expect(reviewIDs(24)).toEqual(['rail','bayClean','CG13b','offer','arms']);
 expect(insert('witness',117.61)).toEqual(['witness',1]);
 expect(insert('witness',118.6)).toEqual(['witness',3]);
 const gap=t=>salute(t,true).x-salute(t,false).x;
 expect(gap(132.2)).toBeGreaterThan(90);
 expect(gap(132.5)).toBe(0);
 expect(gap(132.93)).toBeGreaterThan(200);
 expect(insert('helmet',144.49)).toEqual(['between',3]);
 expect(insert('helmet',144.79)).toEqual(['don',3]);
});

it('extends the arm and keeps the palm perpendicular to the barrel through recoil',()=>{
 const s=grasp(true).bake();
 const node=name=>s.scene.getObjectByName(name);
 try{
  for(const id of ['survey-lens','twin-worklights']){
   expect(node('sighting-head').getObjectByName(id)).toBeDefined();
  }
  for(const t of [107,109.33,109.68,110.9,109.33]){
   s.animate((t-106)/5);
   s.scene.updateMatrixWorld();
   const m=motion(true,t);
   expect(m.roll-m.barrel).toBeCloseTo(Math.PI/2);
   expect(node('right-shoulder').parent).toBe(node('recovery-chassis'));
   expect(node('sighting-head').matrixWorld.elements.every(Number.isFinite)).toBe(true);
  }
 }finally{s.dispose()}
});
it('covers the frame change between the landing and the broken terminal',()=>{
 expect(curtain(115)).toBe(0);
 for(const t of [116-1/24,116,116+1/30])expect(curtain(t)).toBe(1);
 expect(curtain(116.75)).toBe(0);
});

it('holds the shore camera until the blast arrives, then damps it on either seek direction',()=>{
 const hit=impactAt(93.54);
 for(const t of [90,91.41,93.49,93.51])expect(Math.abs(impactAt(t).dx)+Math.abs(impactAt(t).dy)+Math.abs(impactAt(t).roll)).toBe(0);
 expect(Math.abs(hit.dy)).toBeGreaterThan(10);
 expect(Math.abs(impactAt(94.92).dy)).toBeLessThan(.1);
 expect(impactAt(93.54)).toEqual(hit);
});
it('reserves lift travel, lock, conversion and ignition for the live deck',()=>{
 const done=memoryDock(1);
 expect(memoryDock(.42).form).toBe(0);
 expect(done.form).toBe(0);
 expect(done.cue.height).toBe(0);
 expect(done.cue.ignition).toBe(0);
});
it('holds the receiver on the anatomical right through the turn and recoil',()=>{
 const stage=grasp(true).bake();
 try{
  const node=name=>stage.world.getObjectByName(name);
  const hull=node('recovery-chassis');
  const local=name=>hull.worldToLocal(node(name).getWorldPosition(new Vector3()));
  let previous;
  for(let frame=0;frame<=150;frame++){
   stage.animate(frame/150);stage.scene.updateMatrixWorld();
   expect(local('right-elbow').distanceTo(local('fore-end'))).toBeLessThan(.0001);
   expect(stage.eye.position.z).toBeGreaterThan(0);
   if(previous)expect(stage.eye.position.distanceTo(previous)).toBeLessThan(.45);
   previous=stage.eye.position.clone();
   // Chassis looks down local +Z. Forward cross up points along -X.
   expect(local('right-shoulder').x).toBeLessThan(-3.5);
   expect(local('left-shoulder').x).toBeGreaterThan(3.5);
   expect(local('working-palm').x).toBeLessThan(0);
   expect(local('muzzle').z).toBeGreaterThan(local('grip-top').z);
  }
 }finally{stage.dispose()}
});
it('shares one four-engine rig and keeps the spar continuous across the cabin cut',()=>{
 const stages=[passengerView(3),passengerView(4),escortedFlight()];
 try{
  for(const s of stages){
   s.bake();
   const plane=s.world.getObjectByName('transport-shell');
   for(const side of ['port-wing','starboard-wing']){
    const spar=plane.getObjectByName(side);
    expect(spar.children.filter(o=>o.name==='transport-shell')).toHaveLength(2);
    expect(spar.getObjectByName('transport-wing')).toBeDefined();
   }
  }
  const roll=(i,p)=>{stages[i].animate(p);return stages[i].world.getObjectByName('port-wing').rotation.z};
  expect(roll(0,1)).toBeCloseTo(roll(1,0),8);
  const held=roll(1,.72);
  expect(Math.abs(held-roll(1,.46))).toBeGreaterThan(.001);
  expect(roll(1,.72)).toBe(held);
  expect(stages[1].eye.position.x).toBeLessThan(-1.47);
  expect(reviewIDs(3)).toEqual(['dawn']);expect(reviewIDs(4)).toEqual(['dawn']);
 }finally{stages.forEach(s=>s.dispose())}
});
it('tracks the nose from outside the gate and reproduces it on reverse seek',()=>{
 const s=passengerView(3,true).bake();
 try{
  const sample=p=>{
   s.animate(p);s.eye.updateMatrixWorld();
   return new Vector3(0,-.28,10.09).project(s.eye).x;
  };
  const xs=Array.from({length:121},(_,i)=>sample(i/120));
  expect(xs[0]).toBeLessThan(-1);
  expect(xs[120]).toBeGreaterThan(.6);
  for(let i=1;i<xs.length;i++){
   expect(xs[i]).toBeGreaterThan(xs[i-1]);
   expect(xs[i]-xs[i-1]).toBeLessThan(.028);
  }
  expect(sample(0)).toBeCloseTo(xs[0],8);
  expect(sample(.5)).toBeCloseTo(xs[60],8);
 }finally{s.dispose()}
});
it('shares the 43 s perspective and heading from the street to the map',()=>{
 const street=streetPass().bake(),chart=streetPass(true).bake();
 const project=(s,p)=>{
  s.animate(p);s.eye.updateMatrixWorld();
  const jet=s.world.getObjectByName('transport-shell');
  jet.updateMatrixWorld();
  return [[0,0,10],[0,0,-11],[-11.8,.68,-3.79],[11.8,.68,-3.79]]
   .map(v=>new Vector3(...v).applyMatrix4(jet.matrixWorld).project(s.eye));
 };
 try{
  const last=project(street,1),first=project(chart,0);
  for(const [i,v] of last.entries()){
   expect(v.distanceTo(first[i])).toBeLessThan(1e-6);
   expect(Math.abs(v.x)).toBeLessThan(.97);
   expect(Math.abs(v.y)).toBeLessThan(.97);
  }
  for(const [s,lo,hi] of [[street,.6,1],[chart,0,.73]]){
   for(let i=0;i<=30;i++){
    const [nose,tail]=project(s,lo+(hi-lo)*i/30);
    expect(nose.x).toBeGreaterThan(tail.x);
   }
  }
  expect(reviewIDs(9)).toContain('CG05');
 }finally{street.dispose();chart.dispose()}
});

it('sweeps the transport fin aft in fuselage coordinates',()=>{
 const stage=new Stage(),jet=air(stage);stage.bake();
 try{
  jet.updateMatrixWorld(true);
  const node=jet.getObjectByName('transport-fin');
  const verts=node.children[0].geometry.getAttribute('position');
  const z=[];
  for(let i=0;i<verts.count;i++){
   const v=jet.position.clone().fromBufferAttribute(verts,i).applyMatrix4(node.matrixWorld);
   if(v.y>4.5)z.push(v.z);
  }
  expect(z.length).toBeGreaterThan(5);
  expect(Math.max(...z)).toBeLessThan(-9);
 }finally{stage.dispose()}
});

it('releases the beam on the palm side and raises it beyond the fingertips before the wrist rolls',()=>{
 const stage=grasp(false).bake();
 try{
  const palm=stage.world.getObjectByName('working-palm'),beam=stage.world.getObjectByName('rescue-steel');
  const inv=new Matrix4(),matrix=new Matrix4(),point=new Vector3();
  let clearance=Infinity;
  for(let j=0;j<=180;j++){
   const t=100+j/30;
   stage.animate(j/180);stage.scene.updateMatrixWorld(true);
   const local=palm.worldToLocal(beam.position.clone());
   // Project each phalanx and pad into the three solid sections of the
   // I-beam, including the thumb as it clears the bottom flange.
   if(t<104.4){
    inv.copy(beam.matrixWorld).invert();
    for(let k=0;k<5;k++)palm.getObjectByName('digit-'+k).traverse(o=>{
     if(!o.isInstancedMesh)return;
     const vertices=o.geometry.attributes.position;
     for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld).premultiply(inv);
      for(let n=0;n<vertices.count;n++){
       point.fromBufferAttribute(vertices,n).applyMatrix4(matrix);
       const y=Math.abs(point.y),z=Math.abs(point.z);
       clearance=Math.min(clearance,Math.max(y-.295,z-.07),Math.max(Math.abs(y-.303)-.0435,z-.34));
      }
     }
    });
   }
   if(t<=103.26){
    expect(local.y).toBeCloseTo(.206,5);
    expect(local.z).toBeCloseTo(.852,5);
   }
   if(t<=103.68)expect(local.z).toBeGreaterThan(.85);
   if(t>=103.68&&t<104.27)expect(local.z>1.9||local.y>4).toBe(true);
   if(t>=104.27)expect(beam.position.y-palm.position.y).toBeGreaterThan(9);
  }
  expect(clearance).toBeGreaterThan(0);
  expect(clearance).toBeLessThan(.04);
 }finally{stage.dispose()}
});
it('conceals the change from hangar to cockpit on the visor at 24 fps',()=>{
 const beats=new Map();
 for(let frame=140*24;frame<145.46*24;frame++){
  const beat=helmetBeat(frame/24);
  beats.set(beat,(beats.get(beat)??0)+1);
 }
 expect([...beats.keys()]).toEqual(['hold','resolve','glass','seal','ready']);
 expect(Math.min(...beats.values())).toBeGreaterThanOrEqual(16);
 expect(helmetBeat(143.75)).toBe('glass');
 expect(helmetBeat(143.92)).toBe('seal');
 expect(helmetBeat(144.54)).toBe('ready');
});
it('plays exactly the nine approved preferred files in order',async()=>{
 const {stemPaths}=await import('./stems');
 const source=JSON.parse(readFileSync('docs/briefs/campaign-pv-voice-handoff.json','utf8'));
 const preferred=source.acts.flatMap(a=>a.tracks.map(t=>t.files[t.preferred].sha256));
 expect(preferred).toHaveLength(9);
 const actual=source.acts.flatMap((_,i)=>stemPaths(i,'b3',true,'p10',7))
  .filter(p=>p.bus==='voice'||p.bus==='radio')
  .map(p=>createHash('sha256').update(readFileSync('public/'+p.path)).digest('hex'));
 expect(actual).toEqual(preferred);
});
