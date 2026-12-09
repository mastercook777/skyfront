// Weapon identity owns presentation. Unit/hero identity never chooses a sound.
import type {Sound} from './audio';
import type {Weapon} from './fx';
export type WeaponId='serviceRifle'|'heavyAutocannon'|'armorPiercingAutocannon'|'battleCannon'|'howitzer'|'rapidAACannon'|'repairEmitter'|'pulseLaser';
type WeaponProfile={family:'ballistic'|'energy'|'utility';visual:Weapon|null;sound:Sound;label:string;previewOnly?:boolean};
export const weapons:Record<WeaponId,WeaponProfile>={
 serviceRifle:{family:'ballistic',visual:'bullet',sound:'bullet',label:'Service rifle'},
 heavyAutocannon:{family:'ballistic',visual:'bullet',sound:'heavyAutocannon',label:'Heavy autocannon'},
 armorPiercingAutocannon:{family:'ballistic',visual:'pierce',sound:'armorPiercingAutocannon',label:'AP autocannon'},
 battleCannon:{family:'ballistic',visual:'shell',sound:'shell',label:'Battle cannon'},
 howitzer:{family:'ballistic',visual:'artillery',sound:'artillery',label:'Howitzer'},
 rapidAACannon:{family:'ballistic',visual:'aa',sound:'aa',label:'Rapid AA cannon'},
 repairEmitter:{family:'utility',visual:'repair',sound:'repair',label:'Repair emitter'},
 // Audio audition only: laser gameplay/beam VFX not yet implemented.
 pulseLaser:{family:'energy',visual:null,sound:'pulseLaser',label:'Pulse laser (audio preview)',previewOnly:true}
};
export function selectWeapon(id:WeaponId,armorPiercing=false):WeaponId{
 return id==='heavyAutocannon'&&armorPiercing?'armorPiercingAutocannon':id;
}
export function weaponPresentation(id:WeaponId){return weapons[id];}
