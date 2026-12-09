import {describe,it,expect} from 'vitest';
import {weapons,selectWeapon,weaponPresentation} from './weapons';
import {soundDesign} from './audio';
import {deck} from './army';
import {Equipment} from './equipment';
import {Combat} from './combat';
import * as T from 'three';
describe('weapon-owned presentation',()=>{
 it('all equipment and army loadouts resolve real weapon profiles',()=>{for(const c of deck){const p=weaponPresentation(c.weapon);expect(p.previewOnly).toBeUndefined();expect(p.visual).toBeTruthy();expect(soundDesign[p.sound].length).toBeGreaterThan(0);}expect(new Equipment().rangedWeapon).toBe('heavyAutocannon');});
 it('re-equipping the same weapon resolves the same sound independent of platform',()=>{const e=new Equipment('battleCannon');expect(weaponPresentation(e.rangedWeapon)).toBe(weaponPresentation(deck[1].weapon));e.rangedWeapon='serviceRifle';expect(weaponPresentation(e.rangedWeapon).sound).toBe('bullet');});
 it('AP is a specific ballistic variant, never coerces an energy profile into a gun',()=>{expect(selectWeapon('heavyAutocannon',true)).toBe('armorPiercingAutocannon');expect(selectWeapon('pulseLaser',true)).toBe('pulseLaser');expect(weapons.pulseLaser.family).toBe('energy');expect(weapons.pulseLaser.visual).toBeNull();expect(weapons.pulseLaser.previewOnly).toBe(true);expect(soundDesign[weapons.pulseLaser.sound].every(l=>l.id==='pulse')).toBe(true);});
 it('actual fire dispatcher uses the weapon profile rather than shooter identity',()=>{const c=new Combat(new T.Scene());const calls:unknown[][]=[];c.fx.shot=(...args:Parameters<typeof c.fx.shot>)=>{calls.push(args);};const a=new T.Vector3(),b=new T.Vector3(3,0,0);c.fireWeapon(a,b,false,'battleCannon');c.fireWeapon(a,b,true,'battleCannon');expect(calls.map(x=>x.slice(3))).toEqual([['shell','shell'],['shell','shell']]);c.fireWeapon(a,b,false,'pulseLaser');expect(calls.length).toBe(2);});
});
