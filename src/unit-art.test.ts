import * as T from 'three';import {describe,it,expect} from 'vitest';import {createBattleUnitModel as createUnitModel,createUnitModel as cinematicModel,disposeUnit,unitMuzzle,unitBarHeight,updateUnitVisual,type UnitKind} from './unit-art';
const kinds:UnitKind[]=['infantry','tank','artillery','aa','repair','rocket','heavyTank','helicopter'];
describe('procedural army',()=>{
 it('keeps battle paint, pivot batches and shared geometry independent of the opening',()=>{
  for(const k of kinds)for(const enemy of [false,true]){
   const field=createUnitModel(k,enemy),clone=createUnitModel(k,enemy),film=cinematicModel(k,enemy);
   const meshes=(g:T.Group)=>{const all:T.Mesh[]=[];g.traverse(o=>{if(o instanceof T.Mesh)all.push(o);});return all;};
   const live=meshes(field),original=meshes(film);
   expect(live.length).toBeLessThan(original.length);
   expect(live.length).toBeLessThanOrEqual(30);
   expect(original.some(m=>m.geometry.attributes.color)).toBe(false);
   const rgb=new T.Color(enemy?0xd65b27:0x2265bf);
   let painted=0;
   for(const m of live){
    const c=m.geometry.attributes.color;
    if(!c)continue;
    expect(c.count).toBe(m.geometry.attributes.position.count);
    for(let i=0;i<c.count;i++)if(Math.abs(c.getX(i)-rgb.r)+Math.abs(c.getY(i)-rgb.g)+Math.abs(c.getZ(i)-rgb.b)<.001)painted++;
   }
   expect(painted).toBeGreaterThan(48);
   expect(meshes(clone)[0].geometry).toBe(live[0].geometry);
   for(const name of ['aim0','aim1','muzzle0','muzzle1','heavy-aa-muzzle','rotor','tailRotor']){
    const anchor=film.getObjectByName(name);if(!anchor)continue;
    expect(field.getObjectByName(name)!.getWorldPosition(new T.Vector3()).distanceTo(anchor.getWorldPosition(new T.Vector3()))).toBeLessThan(.0001);
   }
  }
 });

 it('builds original roles with valid shared meshes and named muzzle mounts for both sides',()=>{for(const k of kinds)for(const enemy of [false,true]){const a=createUnitModel(k,enemy),b=createUnitModel(k,enemy);let n=0;a.traverse(o=>{if(o instanceof T.Mesh){n++;expect(o.geometry.attributes.position.count).toBeGreaterThan(0);expect(o.geometry.userData.sharedArmy).toBe(true);}});expect(n).toBeLessThan(100);expect(a.getObjectByName('muzzle0')).toBeDefined();const origin=unitMuzzle(a,new T.Vector3(5,2,7));expect(origin.length()).toBeGreaterThan(.6);expect(Number.isFinite(origin.x+origin.y+origin.z)).toBe(true);expect(unitBarHeight(k)).toBeGreaterThan(1);let disposed=false;b.traverse(o=>{if(o instanceof T.Mesh)o.geometry.addEventListener('dispose',()=>{disposed=true;});});disposeUnit(a);expect(disposed).toBe(false);}});
 it('animates locomotion only from actual displacement and keeps infantry planted when idle',()=>{const a=createUnitModel('infantry');updateUnitVisual(a,.1);const leg=a.getObjectByName('leg00')!;expect(leg.rotation.x).toBe(0);a.position.z+=.24;updateUnitVisual(a,.1);expect(Math.abs(leg.rotation.x)).toBeGreaterThan(.05);for(let i=0;i<30;i++)updateUnitVisual(a,.1);expect(Math.abs(leg.rotation.x)).toBeLessThan(.001);});
 it('aims and recoils a real cannon, alternates AA launch points, leaves damage rules outside the art layer',()=>{const tank=createUnitModel('tank');const target=new T.Vector3(8,1,0);unitMuzzle(tank,target);expect(tank.getObjectByName('aim0')!.rotation.y).toBeCloseTo(Math.atan2(8,.12));updateUnitVisual(tank,.025);const aa=createUnitModel('aa');const a=unitMuzzle(aa,new T.Vector3(0,5,9)),b=unitMuzzle(aa,new T.Vector3(0,5,9));expect(a.distanceTo(b)).toBeGreaterThan(.6);});
});
it('recoils only the firing mount, recovers exactly, and never displaces the unit root',()=>{const target=new T.Vector3(0,3,10),aa=createUnitModel('aa'),a=aa.getObjectByName('weapon0')!,b=aa.getObjectByName('weapon1')!,az=a.position.z,bz=b.position.z;unitMuzzle(aa,target,'rapidAACannon');updateUnitVisual(aa,.016);expect(a.position.z).toBeLessThan(az);expect(b.position.z).toBe(bz);unitMuzzle(aa,target,'rapidAACannon');updateUnitVisual(aa,.016);expect(b.position.z).toBeLessThan(bz);updateUnitVisual(aa,.5);expect(a.position.z).toBe(az);expect(b.position.z).toBe(bz);expect(aa.position.length()).toBe(0);
 const tank=createUnitModel('tank'),art=createUnitModel('artillery'),repair=createUnitModel('repair'),models=[tank,art,repair];const before=models.map(r=>r.getObjectByName('weapon0')!.position.z);for(const r of models){unitMuzzle(r,target);updateUnitVisual(r,.016);}const amounts=models.map((r,i)=>before[i]-r.getObjectByName('weapon0')!.position.z);expect(amounts[1]).toBeGreaterThan(amounts[0]);expect(amounts[0]).toBeGreaterThan(.2);expect(amounts[2]).toBe(0);for(const r of models)updateUnitVisual(r,.6);expect(models.map(r=>r.getObjectByName('weapon0')!.position.z)).toEqual(before);});

it('heavy tank has two separated firing barrels and a dedicated AA pod independent of turret aim',()=>{const a=createUnitModel('heavyTank'),t=new T.Vector3(5,1,8);expect(a.getObjectByName('heavy-aa-muzzle')).toBeDefined();const aa=a.getObjectByName('heavy-aa-muzzle')!.getWorldPosition(new T.Vector3());const m1=unitMuzzle(a,t),m2=unitMuzzle(a,t);expect(m1.distanceTo(m2)).toBeGreaterThan(.7);unitMuzzle(a,new T.Vector3(-5,0,-8));expect(a.getObjectByName('heavy-aa-muzzle')!.getWorldPosition(new T.Vector3()).distanceTo(aa)).toBeLessThan(.001);});

it('new silhouettes are not a scaled common chassis; all health anchors clear idle geometry and launch mounts remain usable',()=>{const size=(k:UnitKind)=>new T.Box3().setFromObject(createUnitModel(k)).getSize(new T.Vector3());const tank=size('tank'),heavy=size('heavyTank'),art=size('artillery'),heli=size('helicopter');expect(heavy.x).toBeGreaterThan(tank.x*1.15);expect(art.z).toBeGreaterThan(tank.z);expect(heli.x).toBeGreaterThan(heavy.x);for(const k of kinds){const a=createUnitModel(k),b=new T.Box3().setFromObject(a);expect(unitBarHeight(k)+.16).toBeGreaterThan(b.max.y-.02);let tris=0;a.traverse(o=>{if(o instanceof T.Mesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});expect(tris).toBeLessThan(12000);}});
