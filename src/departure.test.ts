import {launchDeck,trackStart} from './departure-deck';
import {describe,expect,it,vi} from 'vitest';
import {passageAt} from './departure-passage';
import {kickReview,deckCue,scheduleScore,foldPath,foldTakes,attackOffset,departureCues,warnings} from './departure-sound';
import {Color,Euler,InstancedMesh,Mesh,Box3,PerspectiveCamera,Scene,TextureLoader,Texture,Vector3} from 'three';
import {bayCamera} from './hangar-stage';
import {createVanguardMech} from './vanguard-production';
import {apronZ,conversionPose,formDuration} from './hangar-transfer';
import {departureAt,flyout,rise} from './departure-time';
import {frameDeparture} from './departure-camera';

it('limits launch comparisons to the two edits and the previous mix',()=>{
 for(const name of ['R4','K1','K2'])expect(kickReview(name)).toBe(name);
 for(const name of [null,'','K3','K1/../K2','k1','W2'])expect(kickReview(name)).toBeNull();
});

it('keeps each machine on its action clock in both departure paths',()=>{
 for(const flight of [false,true]){
  const at=departureAt(0,flight);
  expect(deckCue('trolley',at)?.at).toBe(flight?undefined:.62);
  expect(deckCue('lift',at)!.at).toBeCloseTo(at.lock-2.35);
  const spin=deckCue('spin',at)!;
  expect(spin.at+spin.duration).toBeCloseTo(at.release-.12);
  expect(deckCue('kick',at)!.at).toBe(at.release);
  expect(deckCue('tunnel',at)!.at).toBeCloseTo(at.release+.285);
  const tail=deckCue('sky',at)!;
  expect(tail.at+tail.duration).toBeCloseTo(at.finish);
 }
});
it('seeks inside the launch without firing old transients or playing radio in solo',async()=>{
 const start=vi.fn(),stop=vi.fn(),disconnect=vi.fn();
 const releaseGain=vi.fn();
 const ctx={currentTime:7,createBufferSource:()=>({connect:vi.fn(),start,stop,disconnect}),
  createGain:()=>({connect:vi.fn(),disconnect:releaseGain,gain:{setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn()}})
 } as unknown as BaseAudioContext;
 const clip=Promise.resolve({duration:4} as AudioBuffer);
 const clock=departureAt(0,false);
 const play=scheduleScore(ctx,new Map([['kick',clip],['operator',clip],['alarm',clip],['sky',clip],
  ['tunnel',clip],['pilot',clip],['music',clip]] as const),clock.release+1.5,clock,true);
 await play.scheduled;
 expect(start).toHaveBeenCalledTimes(2);
 expect(start.mock.calls.map(c=>+c[1].toFixed(3)).sort()).toEqual([.15,1.215]);
 play.stop();
 expect(disconnect).toHaveBeenCalledTimes(2);
 expect(releaseGain).toHaveBeenCalledTimes(2);
});

it('keeps fold previews opt-in and limited to published takes and the reference',()=>{
 expect(new Set(foldTakes).size).toBe(18);
 for(const id of ['W1','W2'])expect(foldPath(id)).toBe('sfx-lab/r3/'+id+'.wav');
 expect(foldPath('W3')).toBe('');
 for(const id of ['F1','F2','F3'])expect(foldPath(id)).toBe('sfx-lab/r2/'+id+'.wav');
 expect(foldPath('F1-gear')).toBe('');
 expect(foldPath('F4')).toBe('');
 expect(foldPath('M1')).toBe('sfx-lab/reference/M1.wav');
 for(const id of foldTakes.slice(0,12))expect(foldPath(id)).toBe('sfx-lab/r1/'+id+'.wav');
 expect(foldPath('1')).toBe('op/audio/fold-study-332.wav');
 for(const id of [null,'','0','a1','A4','D3/../file','https://example.org/'])expect(foldPath(id)).toBe('');
});

it('starts a candidate on the fold and skips it for an already airborne frame',async()=>{
 const start=vi.fn(),stop=vi.fn(),disconnect=vi.fn();
 const ctx={
  currentTime:20,createBufferSource:()=>({connect:vi.fn(),start,stop,disconnect}),
  createGain:()=>({connect:vi.fn(),disconnect:vi.fn(),gain:{setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn()}})
 } as unknown as BaseAudioContext;
 const clip=Promise.resolve({duration:1.6} as AudioBuffer);
 const score=()=>new Map([['fold' as const,clip]]);
 const play=scheduleScore(ctx,score(),5.3,departureAt(5.3,false));
 await play.scheduled;
 expect(start).toHaveBeenCalledWith(20.45,0);
 play.stop();
 const flight=scheduleScore(ctx,score(),0,departureAt(0,true));
 await flight.scheduled;
 expect(start).toHaveBeenCalledTimes(1);
 const paused=scheduleScore(ctx,score(),0,departureAt(0,false));
 paused.stop();await paused.scheduled;
 expect(start).toHaveBeenCalledTimes(1);
 const late=scheduleScore(ctx,score(),6,departureAt(6,false));
 await late.scheduled;
 expect(start).toHaveBeenLastCalledWith(20,.25);
 late.stop();
});

describe.each([false,true])('departure from flight=%s',flight=>{
 const {lock,release,finish}=departureAt(0,flight);
 it('matches the still Hub lens at handoff',()=>{
  for(const aspect of [16/9,844/390,4/3]){
   const frame=bayCamera(aspect,true,conversionPose(flight?formDuration:0));
   const cam=new PerspectiveCamera(35,aspect,.1,100);
   frameDeparture(cam,flight,0);
   expect(cam.position.distanceTo(frame.position)).toBeLessThan(1e-8);
   expect(cam.quaternion.angleTo(frame.quaternion)).toBeLessThan(1e-6);
   expect(cam.projectionMatrix.elements).toEqual(frame.projectionMatrix.elements);
  }
 });
 it('aligns the sled before raising and completes conversion before release',()=>{
  for(let t=0;t<=finish;t+=.02){
   const {height,form,distance}=departureAt(t,flight);
   const {slide,deploy}=conversionPose(form);
   if(height>0)expect(slide).toBe(1);
   if(flight||distance>0)expect(deploy).toBe(1);
   if(!flight&&t<lock)expect(deploy).toBe(0);
   if(t<release)expect(distance).toBe(0);
  }
  expect(departureAt(lock,flight).height).toBeCloseTo(rise);
  expect(departureAt(finish,flight).distance).toBeGreaterThan(78);
 });
 it('lines up the alarm, voice clearance and first audible beat',()=>{
  const samples=new Float32Array(1000);samples[307]=.08;
  const lead=attackOffset(samples,1000);
  const [rose,pilot,music]=departureCues(release,finish,lead);
  expect(lead).toBe(.307);
  const calls=warnings(release);
  expect(calls).toHaveLength(flight?5:7);
  const last=calls[calls.length-1];
  expect(last.at+last.duration).toBeCloseTo(release-.12);
  expect(last.level).toBeLessThan(calls[0].level);
  for(const [i,call] of calls.entries()){
   if(i)expect(call.at-calls[i-1].at).toBeGreaterThan(call.duration);
   if(call.at+call.duration>=rose.at)expect(call.level).toBeLessThan(.2);
  }
  expect(rose.at+rose.duration).toBeLessThan(pilot.at);
  expect(pilot.at+pilot.duration).toBeLessThan(release);
  expect(music.at+lead).toBeCloseTo(release);
  expect(music.at+music.duration).toBeCloseTo(finish);
  expect(departureAt(lock+.66,flight).cut).toBe(!flight);
  expect(departureAt(release,flight).cut).toBe(false);
 });
 it('holds the shot then ties grip, signal, thrust and recoil to release',()=>{
  const before=departureAt(release-.32,flight);
  expect(before.ignition).toBe(0);
  expect(before.distance).toBe(0);
  expect(before.throttle).toBe(0);
  const cam=new PerspectiveCamera(35,844/390),end=cam.clone();
  frameDeparture(cam,flight,release-.32);frameDeparture(end,flight,release-.001);
  expect(cam.position.distanceTo(end.position)).toBeLessThan(.0001);
  expect(cam.fov).toBeCloseTo(end.fov);
  const fired=departureAt(release,flight);
  expect(fired.ignition).toBe(1);
  expect(fired.hit).toBe(1);
  expect(fired.throttle).toBeGreaterThan(.72);
  expect(flyout(.15).distance).toBeGreaterThan(1.33);
  expect(flyout(1.5).distance).toBeCloseTo(74.25);
  expect((flyout(1.501).distance-flyout(1.499).distance)/.002).toBeCloseTo(99,1);
 });
 it('crosses release and the former 320ms edit without a cut or lens step',()=>{
  for(const aspect of [844/390,4/3]){
   const cam=new PerspectiveCamera(35,aspect,.1,100);
   frameDeparture(cam,flight,release-.001);
   const resting=cam.clone();
   frameDeparture(cam,flight,release);
   expect(cam.position.distanceTo(resting.position)).toBeLessThan(.0001);
   expect(cam.fov).toBeCloseTo(resting.fov,5);
   const previous=cam.clone();
   for(let i=1;i<=240;i++){
    const t=i/240;
    frameDeparture(cam,flight,release+t);
    expect(cam.position.distanceTo(previous.position)).toBeLessThan(.49);
    expect(cam.quaternion.angleTo(previous.quaternion)).toBeLessThan(.04);
    expect(Math.abs(cam.fov-previous.fov)).toBeLessThan(.65);
    expect(Math.abs(cam.position.x)).toBeLessThan(6.38);
    const center=new Vector3(0,rise+1.45,apronZ+flyout(t).distance).project(cam);
    expect(Math.max(Math.abs(center.x),Math.abs(center.y))).toBeLessThan(.3);
    previous.copy(cam);
   }
   frameDeparture(cam,flight,release+.026);
   expect(Math.abs(cam.position.y-resting.position.y)).toBeGreaterThan(.1);
   frameDeparture(cam,flight,release+.085);
   expect(cam.position.y).toBeLessThan(resting.position.y);
   const replay=cam.clone();
   frameDeparture(cam,flight,release+.83);
   expect(cam.position.z).toBeLessThan(apronZ+flyout(.83).distance);
   frameDeparture(cam,flight,release+.085);
   expect(cam.position.equals(replay.position)).toBe(true);
   expect(cam.quaternion.equals(replay.quaternion)).toBe(true);
  }
 });
 it('switches the whole bore on clearance and restores red on seek and reset',()=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture());
  const scene=new Scene(),deck=launchDeck(scene);
  try{
   const lamps=scene.getObjectByName('bore-clearance')!.children[0] as InstancedMesh;
   const glow=scene.getObjectByName('bore-reflections') as InstancedMesh;
   expect(lamps.count).toBe(24);
   const color=new Color();
   function checkLights(go:boolean){
    for(let i=0;i<lamps.count;i++){
     lamps.getColorAt(i,color);
     expect(color.g>color.r).toBe(go);
     glow.getColorAt(5*i+3,color);
     expect(color.g>color.r).toBe(go);
    }
   }
   for(const run of [-.13,-.001,0,.5,-.4,0]){
    deck.update(release+run,rise,0,0,1,new Vector3(0,7,18),run,release+run-lock);
    checkLights(run>=0);
   }
   deck.reset();checkLights(false);
  }finally{deck.dispose();loader.mockRestore();}
 });
 it('keeps a compact pad present before release and the runway at flight level',()=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture());
  const scene=new Scene(),deck=launchDeck(scene);
  try{
   const pad=scene.getObjectByName('departure-pad')!,rail=scene.getObjectByName('fixed-runway')!;
   expect(pad.visible).toBe(true);
   for(const t of [lock-2.4,lock-1.9,lock-1,lock,release,lock-2.4]){
    const {height}=departureAt(t,flight);
    deck.update(t,height,0,0,0,new Vector3(0,2,12));
    expect(pad.visible&&pad.parent?.visible).toBe(true);
    expect(rail.visible&&rail.parent?.visible).toBe(true);
    expect(pad.getWorldPosition(new Vector3()).y).toBeCloseTo(height);
    expect(rail.getWorldPosition(new Vector3()).y).toBeCloseTo(rise);
   }
   const leaves=scene.getObjectsByProperty('name','exit-leaf');
   const shoes=scene.getObjectsByProperty('name','elevator-shoe');
   expect(leaves).toHaveLength(2);expect(shoes).toHaveLength(2);
   const bounds=shoes.map(o=>Math.abs(o.position.x));
   deck.update(lock,rise,0,0,0,new Vector3(0,6,12),lock-release,0);
   shoes.forEach((o,i)=>expect(Math.abs(o.position.x)).toBeLessThan(bounds[i]));
   for(const run of [0,.45,1.2,.66,0]){
    deck.update(release+run,rise,33*run*run,0,1,new Vector3(0,7,18),run,release+run-lock);
    expect(leaves[0].position.x).toBeCloseTo(-passageAt(run).split);
    expect(leaves[1].position.x).toBeCloseTo(passageAt(run).split);
   }
   expect(passageAt(0).open).toBe(0);
   expect(passageAt(1.2).split).toBeGreaterThan(8.5);
   deck.reset();
   expect(pad.position.y).toBe(0);
  }finally{deck.dispose();loader.mockRestore();}
 });
 it('climbs in the direction of travel with a single bank and level horizon',()=>{
  const cam=new PerspectiveCamera(35,844/390,.1,100);
  let y=-1;
  const at=(t:number)=>{
   const f=flyout(t);
   return new Vector3(f.lateral,rise+1.54+f.altitude,apronZ+f.distance);
  };
  for(let t=1.5;t<=4.17;t+=.02){
   const {pitch,yaw,roll}=flyout(t);
   const forward=new Vector3(0,0,1).applyEuler(new Euler(-pitch,yaw,roll,'YXZ'));
   const tangent=at(t+.001).sub(at(t-.001)).normalize();
   expect(forward.angleTo(tangent)).toBeLessThan(.00001);
   expect(roll).toBeGreaterThan(-.18);
   expect(roll).toBeLessThanOrEqual(0);
   frameDeparture(cam,flight,t+release);
   const screen=at(t).project(cam);
   expect(screen.y).toBeGreaterThanOrEqual(y-.0001);
   expect(Math.abs(screen.x)).toBeLessThan(.6);
   y=screen.y;
  }
  expect(y).toBeGreaterThan(.3);
  expect(flyout(4.17).roll).toBeCloseTo(0);
 });
 it('keeps the camera inside the gantry during the orbit',()=>{
  const cam=new PerspectiveCamera(35,16/9);
  for(let t=lock-2.3;t<release;t+=.01){
   frameDeparture(cam,flight,t);
   expect(Math.abs(cam.position.x)).toBeLessThan(7);
   if(cam.position.z>trackStart-.1)expect(cam.position.y).toBeGreaterThan(rise);
  }
 });
});

it('refines both close-up legs without changing ground contact or mesh counts',()=>{
 const base=createVanguardMech(),preview=createVanguardMech(true);
 for(const i of [0,1]){
  const vertices=(k:Mesh)=>k.geometry.attributes.position.count;
  const shell=(leg:typeof base)=>vertices(leg.knees[i].getObjectByName('r43-calf-shell') as Mesh);
  expect(shell(preview)).toBeGreaterThan(shell(base));
  const foot=preview.feet[i],original=base.feet[i];
  expect(foot.children.length).toBe(original.children.length);
  const floor=(part:typeof foot)=>new Box3().setFromObject(part,true).min.y;
  expect(floor(foot)).toBeCloseTo(floor(original),5);
 }
});

it('keeps the two harbor flights separated and returns to the original cloud cut',async()=>{
 const {diveAt,diveCamera,wingDiveAt,framePair,skyCut,cloudEntry}=await import('./departure-dive')
 for(const aspect of [4/3,16/9,844/390,2.4]){
  const camera=new PerspectiveCamera(42,aspect,.1,700)
  const screen=(f:ReturnType<typeof diveAt>)=>new Vector3(f.lateral,rise+1.45+f.altitude,apronZ+f.distance).project(camera)
  for(let i=0;i<=125;i++){
   const t=skyCut+(cloudEntry-skyCut)*i/125
   const lead=diveAt(t),wing=wingDiveAt(t)
   expect(wing.lateral-lead.lateral).toBeGreaterThan(10)
   diveCamera(camera,t)
   framePair(camera,t)
   const a=screen(lead),b=screen(wing)
   if(t>=2.4){
    expect(a.x-b.x).toBeGreaterThan(.2)
    expect(Math.abs(b.x)).toBeLessThan(.88)
    expect(Math.abs(b.y)).toBeLessThan(.88)
   }
  }
  diveCamera(camera,4.17)
  const end=camera.matrixWorld.clone()
  framePair(camera,4.17)
  expect(camera.matrixWorld.equals(end)).toBe(true)
 }
})
