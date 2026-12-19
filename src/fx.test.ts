import * as T from 'three';import {it,expect,vi} from 'vitest';import {BattleFX} from './fx';
it('renders a moving tracer, fires structural callback once at impact, and leaves smoke/scorch',()=>{const scene=new T.Scene(),fx=new BattleFX(scene),onImpact=vi.fn();fx.onStructureImpact=onImpact;fx.shot(new T.Vector3(21,1,4),new T.Vector3(31,1,4),false,'shell');fx.update(.06);expect(scene.getObjectByName('battle-tracer')?.visible).toBe(true);expect(onImpact).not.toHaveBeenCalled();fx.update(.5);expect(onImpact).toHaveBeenCalledTimes(1);expect(fx.counts.projectiles).toBe(0);expect(fx.counts.clouds).toBeGreaterThan(0);expect(fx.counts.scars).toBe(1);fx.clear();expect(fx.counts).toEqual({particles:0,projectiles:0,clouds:0,scars:0});expect(scene.children.length).toBe(0);});
it('makes both local barrels visible on the launch frame even in a full cosmetic pool',()=>{
 const scene=new T.Scene(), fx=new BattleFX(scene)
 const a=new T.Vector3(18,1,5), b=new T.Vector3(26,1,5)
 for(let i=0;i<96;i++)fx.shot(a,b,true,'bullet',undefined,'serviceRifle',true,false)
 expect(fx.counts.particles).toBe(180)
 for(const z of [4,6])fx.shot(new T.Vector3(-5,2,z),new T.Vector3(1,1,5),false,'bullet','gatling','bastionGatling',true,false,true)
 const local=(name:string)=>scene.children.filter(m=>m.name===name&&m.visible&&m.position.x<0)
 expect(local('muzzle-flash')).toHaveLength(2)
 expect(local('muzzle-hot-core')).toHaveLength(2)
 expect(local('battle-tracer')).toHaveLength(2)
 expect(fx.counts.projectiles).toBe(96)
 expect(fx.counts.particles).toBe(180)
 fx.update(.08)
 expect(local('battle-tracer')).toHaveLength(0)
 fx.clear()
})
it('caps dense battle effects and clears long-lived marks on reset',()=>{const fx=new BattleFX(new T.Scene());for(let i=0;i<100;i++)fx.burst(new T.Vector3(20+i*.1,0,5),true);expect(fx.counts.clouds).toBeLessThanOrEqual(72);expect(fx.counts.scars).toBe(48);expect(fx.counts.particles).toBeLessThanOrEqual(180);fx.update(60);expect(fx.counts.clouds).toBe(0);expect(fx.counts.scars).toBe(0);});

it('renders a full laser beam immediately, fades it and never damages structures in preview',()=>{const scene=new T.Scene(),fx=new BattleFX(scene);fx.onStructureImpact=vi.fn();fx.shot(new T.Vector3(0,1,0),new T.Vector3(12,1,0),false,'laser','pulseLaser','pulseLaser',true);expect(scene.getObjectByName('battle-beam')?.visible).toBe(true);expect(scene.getObjectByName('battle-beam-halo')).toBeDefined();expect(scene.getObjectByName('battle-projectile')?.visible).toBe(false);fx.update(.3);expect(scene.getObjectByName('battle-beam')).toBeUndefined();expect(fx.onStructureImpact).not.toHaveBeenCalled();fx.clear();expect(scene.children.length).toBe(0);});
it('lobbed projectile climbs and leaves smoke instead of a straight glowing trace',()=>{const scene=new T.Scene(),fx=new BattleFX(scene);fx.onStructureImpact=vi.fn();fx.shot(new T.Vector3(0,1,0),new T.Vector3(16,1,0),false,'artillery','artillery','howitzer',true);fx.update(.3);expect(scene.getObjectByName('battle-projectile')!.position.y).toBeGreaterThan(5);expect(scene.getObjectByName('battle-tracer')!.visible).toBe(false);expect(fx.counts.clouds).toBeGreaterThan(0);fx.update(1);expect(fx.onStructureImpact).not.toHaveBeenCalled();fx.clear();expect(scene.children.length).toBe(0);});

it('foot and landing dust disturb vegetation, avoid water and clear with reset',()=>{const scene=new T.Scene(),fx=new BattleFX(scene);fx.onGroundDisturbance=vi.fn();fx.footfall(new T.Vector3(20,0,12),0,.8);expect(fx.counts.clouds).toBe(3);expect(fx.onGroundDisturbance).toHaveBeenCalledTimes(1);fx.footfall(new T.Vector3(12,0,12),0,.8);expect(fx.counts.clouds).toBe(3);fx.landingDust(20,12);expect(fx.counts.clouds).toBe(11);fx.update(.1);const dust=scene.getObjectByName('battle-cloud')!;expect(dust.scale.y).toBeLessThan(dust.scale.x*.5);fx.clear();expect(scene.children.length).toBe(0);});
it('keeps at most 32 nonblocking vehicle wrecks and clears on reset',()=>{const scene=new T.Scene(),fx=new BattleFX(scene);fx.wreck(new T.Vector3(20,0,10),0,'infantry');expect(scene.getObjectByName('battle-wreck')).toBeUndefined();for(let i=0;i<45;i++)fx.wreck(new T.Vector3(20+i*.1,0,10),.2,'tank');expect(scene.children.filter(o=>o.name==='battle-wreck')).toHaveLength(32);fx.update(91);expect(scene.getObjectByName('battle-wreck')).toBeUndefined();fx.clear();expect(scene.children.length).toBe(0);});

it('uses persistent finned missile meshes and bounded smoke; damage timing and reset remain intact',()=>{const scene=new T.Scene(),fx=new BattleFX(scene),hit=vi.fn(),impact=vi.fn();fx.onStructureImpact=impact;
 const target={position:()=>new T.Vector3(30,6,0),alive:()=>true,hit};fx.salvo(new T.Vector3(0,6,0),Math.PI/2,[target],false,undefined,false,{targets:1,perTarget:2,damage:9});
 fx.update(.18);const missile=scene.getObjectByName('guided-missile')!;expect(missile.visible).toBe(true);expect(missile.getObjectByName('missile-exhaust')).toBeDefined();expect(hit).not.toHaveBeenCalled();fx.update(.15);expect(scene.getObjectByName('guided-missile')).toBe(missile);expect(scene.children.some(o=>o instanceof T.Line)).toBe(false);expect(fx.counts.clouds).toBeGreaterThan(0);expect(fx.counts.clouds).toBeLessThanOrEqual(72);
 for(let i=0;i<60;i++)fx.update(.04);expect(hit.mock.calls).toEqual([[9],[9]]);expect(impact).toHaveBeenCalledTimes(2);expect(fx.counts.scars).toBe(0);expect(scene.getObjectByName('guided-missile')).toBeUndefined();fx.clear();expect(scene.children.length).toBe(0);});
it('does not create ground scars or floor shockwaves for high aerial explosions',()=>{const scene=new T.Scene(),fx=new BattleFX(scene);fx.burst(new T.Vector3(20,8,10),true);expect(fx.counts.scars).toBe(0);expect(scene.children.filter(o=>o instanceof T.Mesh).every(o=>o.position.y>7)).toBe(true);fx.clear();expect(scene.children.length).toBe(0);});

import {circusPosition,spreadPhaseEnd,TRAIL_LIMIT,MissileTrail} from './missile-trail';
it('first fans out relative to the aircraft independently of target position, then converges',()=>{
 const a=new T.Vector3(0,6,0),c=new T.Vector3(17,2,0),other=new T.Vector3(-21,8,19);
 for(const heading of [0,Math.PI/2,Math.PI])for(const side of [-1,1]){
  const p=(t:number,end=c)=>circusPosition(a,heading,end,t,side,2);
  expect(p(0).distanceTo(a)).toBeLessThan(1e-6);expect(p(1).distanceTo(c)).toBeLessThan(1e-6);
  expect(p(.24).distanceTo(p(.24,other))).toBeLessThan(1e-6);
  const delta=p(.24).sub(a),right=new T.Vector3(Math.cos(heading)*side,0,-Math.sin(heading)*side);
  expect(delta.dot(right)).toBeGreaterThan(3.5);expect(delta.y).toBeGreaterThan(1);
  expect(p(.8).distanceTo(p(.8,other))).toBeGreaterThan(8);
 }
 expect(circusPosition(a,0,c,.35,1,0).distanceTo(circusPosition(a,0,c,.35,-1,1))).toBeGreaterThan(8);
});
it('turns continuously and accelerates into the closing leg with varied sibling timing',()=>{
 const a=new T.Vector3(0,6,0),end=new T.Vector3(0,2,19),eps=.0001;
 for(let lane=0;lane<12;lane++){
  const phase=spreadPhaseEnd(lane),p=(t:number)=>circusPosition(a,0,end,t,lane%2?1:-1,lane,4.8+Math.floor(lane/3)*1.6);
  const mid=p(phase),before=mid.clone().sub(p(phase-eps)).divideScalar(eps),after=p(phase+eps).sub(mid).divideScalar(eps);
  expect(before.distanceTo(after)).toBeLessThan(.15);
  expect(p(.98).distanceTo(p(.94))).toBeGreaterThan(p(phase+.04).distanceTo(mid)*1.6);
  expect(p(.99).distanceTo(end)).toBeLessThan(p(.90).distanceTo(end));
 }
 expect(spreadPhaseEnd(0)).not.toBe(spreadPhaseEnd(1));
});
it('launches from the current moving aircraft origin, keeps the fan fixed in world space, and hits on the original clock',()=>{
 const scene=new T.Scene(),fx=new BattleFX(scene),hit=vi.fn();let origin=new T.Vector3(0,6,0),end=new T.Vector3(0,2,18);
 const target={position:()=>end.clone(),alive:()=>true,hit};
 fx.salvo(origin.clone(),0,[target],false,()=>origin.clone(),false,{targets:1,perTarget:1,damage:9});
 fx.update(.12);origin.set(3,6,2);fx.update(.05);
 const missile=scene.getObjectByName('guided-missile')!;expect(missile.visible).toBe(true);expect(missile.position.x).toBeGreaterThan(0);
 const start=origin.clone().add(new T.Vector3(-1.15,.2,0)),life=.60+4.8*.045;
 expect(missile.position.distanceTo(circusPosition(start,0,end,.01/life,-1,0,4.8))).toBeLessThan(1e-6);
 origin.set(18,6,7);end.set(6,3,20);fx.update(.11);
 expect(missile.position.distanceTo(circusPosition(start,0,end,.12/life,-1,0,4.8))).toBeLessThan(1e-6);
 fx.update(.69);expect(hit).not.toHaveBeenCalled();fx.update(.01);expect(hit).toHaveBeenCalledExactlyOnceWith(9);
 expect(scene.getObjectByName('guided-missile')).toBeUndefined();fx.clear();expect(scene.children.length).toBe(0);
});
it('keeps continuous ribbon buffers through flight and impact, then reuses them',()=>{const scene=new T.Scene(),fx=new BattleFX(scene),hit=vi.fn(),target={position:()=>new T.Vector3(20,6,0),alive:()=>true,hit};const fire=()=>fx.salvo(new T.Vector3(0,6,0),Math.PI/2,[target],false,undefined,false,{targets:1,perTarget:1,damage:9});
 fire();fx.update(.25);const ribbon=scene.getObjectByName('missile-smoke-ribbon') as T.Mesh;expect(ribbon.visible).toBe(true);const geo=ribbon.geometry;expect(geo.drawRange.count).toBeGreaterThan(6);fx.update(.2);expect(ribbon.geometry).toBe(geo);for(let i=0;i<19;i++)fx.update(.04);expect(hit).toHaveBeenCalledExactlyOnceWith(9);expect(scene.getObjectByName('guided-missile')).toBeUndefined();expect(ribbon.visible).toBe(true);fx.update(1.3);expect(scene.getObjectByName('missile-smoke-ribbon')).toBeUndefined();fire();fx.update(.25);expect(scene.getObjectByName('missile-smoke-ribbon')).toBe(ribbon);fx.clear();expect(scene.children.length).toBe(0);});
it('bounds trail count during repeated no-cooldown salvos without suppressing damage',()=>{const scene=new T.Scene(),fx=new BattleFX(scene),hit=vi.fn(),target={position:()=>new T.Vector3(20,6,0),alive:()=>true,hit};for(let i=0;i<12;i++)fx.salvo(new T.Vector3(0,6,0),0,[target],false,undefined,false,{targets:1,perTarget:5,damage:9});fx.update(.6);expect(scene.children.filter(o=>o.name==='missile-smoke-ribbon')).toHaveLength(TRAIL_LIMIT);for(let i=0;i<50;i++)fx.update(.05);expect(hit).toHaveBeenCalledTimes(60);fx.clear();expect(scene.children.length).toBe(0);});

import {createSearchRadar} from './lock-display';
it('uses a single transparent radar plane at the actual range, hidden until requested',()=>{const radar=createSearchRadar(18);expect(radar.visible).toBe(false);expect(radar.geometry.parameters.width).toBe(36);expect(radar.material.transparent).toBe(true);expect(radar.material.depthWrite).toBe(false);radar.geometry.dispose();radar.material.dispose();});
it('does not spawn persistent ground target rings on missile release',()=>{const scene=new T.Scene(),fx=new BattleFX(scene);fx.salvo(new T.Vector3(0,6,0),0,[{position:()=>new T.Vector3(10,1,0),alive:()=>true,hit:vi.fn()}]);expect(scene.children.every(o=>o.name==='guided-missile')).toBe(true);fx.clear();});

it('fires a bounded, directional two-layer muzzle flash with the sound on the same event',async()=>{const {battleAudio}=await import('./audio');const audio=vi.spyOn(battleAudio,'play').mockImplementation(()=>{});try{const scene=new T.Scene(),fx=new BattleFX(scene),a=new T.Vector3(20,2,0),b=new T.Vector3(30,2,0);fx.shot(a,b,false,'shell','shell','battleCannon');expect(audio).toHaveBeenCalledWith('shell',a);const flash=scene.getObjectByName('muzzle-flash') as T.Mesh;expect(flash.position.equals(a)).toBe(true);expect(new T.Vector3(0,1,0).applyQuaternion(flash.quaternion).x).toBeGreaterThan(.99);expect(scene.getObjectByName('muzzle-hot-core')).toBeDefined();expect(fx.counts.clouds).toBeGreaterThan(0);fx.update(.08);expect(scene.getObjectByName('muzzle-flash')).toBe(flash);fx.update(.2);expect(scene.getObjectByName('muzzle-flash')).toBeUndefined();fx.clear();expect(scene.children.length).toBe(0);
 fx.shot(a,b,false,'repair','repair','repairEmitter');expect(scene.getObjectByName('muzzle-flash')).toBeUndefined();fx.clear();for(let i=0;i<150;i++)fx.shot(a,b,false,'bullet');expect(fx.counts.particles).toBeLessThanOrEqual(180);fx.clear();expect(scene.children.length).toBe(0);}finally{audio.mockRestore();}});

it('uses moving tapered amber tracers only for both autocannons, not a visible slug or full beam',()=>{for(const id of ['heavyAutocannon','armorPiercingAutocannon'] as const){const scene=new T.Scene(),fx=new BattleFX(scene);fx.shot(new T.Vector3(0,2,0),new T.Vector3(12,2,0),false,id==='heavyAutocannon'?'bullet':'pierce',id,id);const body=scene.getObjectByName('battle-projectile')!;expect(body.visible).toBe(false);fx.update(.06);const trace=scene.getObjectByName('battle-tracer') as T.Mesh<T.CylinderGeometry,T.MeshBasicMaterial>;expect(trace.visible).toBe(true);expect(trace.geometry.parameters.radiusBottom).toBeLessThan(trace.geometry.parameters.radiusTop);expect(trace.material.blending).toBe(T.NormalBlending);expect(trace.scale.y).toBeLessThan(3);const x=trace.position.x;fx.update(.025);expect(trace.position.x).toBeGreaterThan(x);expect(body.visible).toBe(false);expect(scene.getObjectByName('battle-beam')).toBeUndefined();fx.update(.5);expect(scene.getObjectByName('battle-tracer')).toBeUndefined();fx.clear();expect(scene.children.length).toBe(0);}});
it('only creates localized energy contact effects on a hit, not a detached circular swing overlay',()=>{const scene=new T.Scene(),fx=new BattleFX(scene);fx.slash(0,0,0,false,false);expect(scene.children.length).toBe(0);fx.saberHit(3,0);expect(scene.getObjectByName('saber-contact')?.position.x).toBe(3);expect(scene.children.some(o=>o instanceof T.Mesh&&o.geometry instanceof T.RingGeometry)).toBe(false);fx.update(.5);fx.update(.5);fx.clear();expect(scene.children.length).toBe(0);});
it('plays a spatial mech step at existing foot contacts even when dust is capped, but not in water',async()=>{const {battleAudio}=await import('./audio');const audio=vi.spyOn(battleAudio,'play').mockImplementation(()=>{});try{const fx=new BattleFX(new T.Scene());for(let i=0;i<80;i++)fx.burst(new T.Vector3(20,0,12),true);audio.mockClear();const pos=new T.Vector3(20,0,12);fx.footfall(pos,0,.8);expect(audio).toHaveBeenCalledTimes(1);expect(audio.mock.calls[0][0]).toMatch(/^mechStep/);expect(audio.mock.calls[0][1]).toBe(pos);fx.footfall(new T.Vector3(12,0,12),0,.8);expect(audio).toHaveBeenCalledTimes(1);fx.clear();}finally{audio.mockRestore();}});

import {microSalvoPosition} from './missile-trail';
it('fans compact VF-02 rockets away from both shoulders then closes on the ground aim point',()=>{
 const start=new T.Vector3(0,5,0),end=new T.Vector3(0,.4,20);
 for(const side of [-1,1])for(let lane=0;lane<24;lane++){
  expect(microSalvoPosition(start,0,end,0,side,lane).distanceTo(start)).toBeLessThan(1e-8);
  expect(side*microSalvoPosition(start,0,end,.32,side,lane).x).toBeGreaterThan(3);
  expect(microSalvoPosition(start,0,end,1,side,lane).distanceTo(end)).toBeLessThan(1e-8);
 }
 const scene=new T.Scene(),fx=new BattleFX(scene);let damage=0;
 fx.microSalvo(start,0,-1,0,{position:()=>end,alive:()=>true,hit:n=>damage+=n},4);
 const rocket=scene.getObjectByName('bastion-micro-missile')!;expect(rocket.scale.x).toBeCloseTo(.48);
 for(let i=0;i<80;i++)fx.update(.016);expect(damage).toBe(4);expect(scene.getObjectByName('bastion-micro-missile')).toBeUndefined();
});

it('empty-area salvo leaves persistent ground craters even after the scorch pool is full, never for airborne hits',()=>{
 const scene=new T.Scene(),fx=new BattleFX(scene);
 for(let i=0;i<50;i++)fx.burst(new T.Vector3(20+i*.1,0,12),true);
 const hit=vi.fn(),end=new T.Vector3(-25,.4,10);
 fx.microSalvo(new T.Vector3(-26,5,0),0,1,0,{position:()=>end,alive:()=>false,hit},4);
 for(let i=0;i<60;i++)fx.update(.016);
 const crater=scene.getObjectByName('bastion-impact-crater');expect(crater).toBeDefined();expect(crater!.position.x).toBeCloseTo(end.x);expect(hit).not.toHaveBeenCalled();
 fx.shot(new T.Vector3(-20,4,0),new T.Vector3(-21,.3,11),false,'bullet','salvoGatling','bastionSalvo',true);
 fx.update(.5);
 const marks=scene.children.filter(o=>o.name==='bastion-impact-crater') as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[];
 expect(marks).toHaveLength(2);
 expect(marks[0].material.map).not.toBe(marks[1].material.map);
 expect(marks[0].scale.x).toBeGreaterThan(marks[1].scale.x*1.7);
 // Rocket crater cores should stay visibly charred without darkening Gatling marks.
 const rocketPixels=(marks[0].material.map as T.DataTexture).image.data as Uint8Array;
 const gatlingPixels=(marks[1].material.map as T.DataTexture).image.data as Uint8Array;
 const center=(32*64+32)*4;
 expect(rocketPixels[center]).toBeLessThan(40);
 expect(rocketPixels[center+3]).toBeGreaterThan(gatlingPixels[center+3]);
 expect(gatlingPixels[center]).toBeGreaterThanOrEqual(43);
 fx.microSalvo(new T.Vector3(-20,5,0),0,1,1,{position:()=>new T.Vector3(-22,7,11),alive:()=>true,hit},4,true);
 for(let i=0;i<60;i++)fx.update(.016);
 expect(scene.children.filter(o=>o.name==='bastion-impact-crater')).toHaveLength(2);expect(hit).toHaveBeenCalledWith(4);expect(fx.counts.scars).toBeLessThanOrEqual(48);
 fx.clear();expect(scene.getObjectByName('bastion-impact-crater')).toBeUndefined();
});

it('protects Breakwater Full Salvo launch flashes and ribbons when both FX pools are full',()=>{
 const scene=new T.Scene(),fx=new BattleFX(scene),hit=vi.fn()
 const origin=new T.Vector3(0,5,0),target={position:()=>new T.Vector3(0,2,24),alive:()=>true,hit}
 const ribbons=()=>scene.children.filter((o):o is T.Mesh=>o instanceof T.Mesh&&o.name==='missile-smoke-ribbon')
 for(let i=0;i<TRAIL_LIMIT;i++)fx.salvo(origin,0,[target],false,undefined,false,{targets:1,perTarget:1,damage:9})
 fx.update(.3)
 expect(ribbons()).toHaveLength(TRAIL_LIMIT)
 for(let i=0;i<32;i++)fx.pulse(origin)
 expect(fx.counts.particles).toBe(180)
 for(let lane=0;lane<2;lane++)fx.microSalvo(new T.Vector3(60,4,0),0,lane?1:-1,lane,target,0,false,.68,true)
 fx.update(.016)
 expect.soft(scene.children.filter(o=>o.name==='bastion-port-flare')).toHaveLength(2)
 expect.soft(ribbons().filter(o=>o.visible&&o.geometry.attributes.position.getX(0)>50)).toHaveLength(2)
 expect(ribbons()).toHaveLength(TRAIL_LIMIT)
 expect(fx.counts.particles).toBeLessThanOrEqual(180)
 for(let i=0;i<55;i++)fx.update(.05)
 expect(hit).toHaveBeenCalledTimes(TRAIL_LIMIT)
 expect(ribbons()).toHaveLength(0)
 fx.clear()
 expect(scene.children).toHaveLength(0)
})

it('separates VF-02 muzzle light from pooled ordinary fire and clears the brace and port effects',()=>{
 const scene=new T.Scene(),fx=new BattleFX(scene)
 const a=new T.Vector3(-21,3,0),b=new T.Vector3(-21,1,10)
 fx.shot(a,b,false,'bullet','gatling','bastionGatling')
 const flash=scene.getObjectByName('muzzle-flash') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
 expect(flash.material.vertexColors).toBe(true)
 expect(flash.geometry.getAttribute('color').itemSize).toBe(4)
 fx.bastionBrace(a,0);expect(fx.counts.clouds).toBe(2)
 fx.microSalvo(a,0,1,0,{position:()=>b,alive:()=>false,hit:()=>{}},3)
 fx.update(.016);expect(scene.getObjectByName('bastion-port-flare')).toBeDefined()
 fx.clear();expect(scene.children).toHaveLength(0)
 for(let i=0;i<6;i++)fx.shot(a,b,false,'bullet','bullet','serviceRifle')
 for(const obj of scene.children)if(obj instanceof T.Mesh&&obj.name.startsWith('muzzle-')){
  expect(obj.material.vertexColors).toBe(false)
  expect(obj.material.blending).toBe(T.NormalBlending)
  expect(obj.renderOrder).toBe(0)
 }
 fx.clear()
})
