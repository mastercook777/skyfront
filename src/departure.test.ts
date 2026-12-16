import {launchDeck,trackStart} from './departure-deck';
import {describe,expect,it,vi} from 'vitest';
import {passageAt} from './departure-passage';
import {attackOffset,departureCues} from './departure-sound';
import {PerspectiveCamera,Scene,TextureLoader,Texture,Vector3} from 'three';
import {bayCamera} from './hangar-stage';
import {conversionPose,formDuration} from './hangar-transfer';
import {departureAt,rise} from './departure-time';
import {frameDeparture} from './departure-camera';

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
  const [alarm,rose,pilot,music]=departureCues(release,finish,lead);
  expect(lead).toBe(.307);
  expect(alarm.at+alarm.duration).toBeLessThan(rose.at);
  expect(rose.at+rose.duration).toBeLessThan(pilot.at);
  expect(pilot.at+pilot.duration).toBeLessThan(release);
  expect(music.at+lead).toBeCloseTo(release);
  expect(music.at+music.duration).toBeCloseTo(finish);
  expect(departureAt(lock+.66,flight).cut).toBe(!flight);
  expect(departureAt(release,flight).cut).toBe(false);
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
 it('keeps the camera inside the gantry during the orbit',()=>{
  const cam=new PerspectiveCamera(35,16/9);
  for(let t=lock-2.3;t<release;t+=.01){
   frameDeparture(cam,flight,t);
   expect(Math.abs(cam.position.x)).toBeLessThan(7);
   if(cam.position.z>trackStart-.1)expect(cam.position.y).toBeGreaterThan(rise);
  }
 });
});
