// Weapon identity owns sound, trajectory and visual presentation, independent of platform.
// All trajectory values are stylized game-space art parameters, not physical ballistics.
import type {Sound} from './audio';
export type Weapon='bullet'|'shell'|'artillery'|'repair'|'pierce'|'aa'|'laser';
export type WeaponId='serviceRifle'|'heavyAutocannon'|'armorPiercingAutocannon'|'battleCannon'|'howitzer'|'rapidAACannon'|'repairEmitter'|'pulseLaser';
export type Trajectory={motion:'direct'|'shallow'|'lob'|'beam'|'link';body:'tracer'|'slug'|'shell'|'orb'|'none';pace:number;minTime:number;lift:number;maxLift:number;trail:'streak'|'short'|'smoke'|'beam'|'link';trailTime:number;trailWidth:number;size:number;glow:number};
type WeaponProfile={family:'ballistic'|'energy'|'utility';visual:Weapon;sound:Sound;label:string;trajectory:Trajectory;previewOnly?:boolean};
export const weapons:Record<WeaponId,WeaponProfile>={
 serviceRifle:{family:'ballistic',visual:'bullet',sound:'bullet',label:'Service rifle',trajectory:{motion:'direct',body:'tracer',pace:90,minTime:.08,lift:0,maxLift:0,trail:'streak',trailTime:.028,trailWidth:.055,size:.68,glow:0xffe6a4}},
 heavyAutocannon:{family:'ballistic',visual:'bullet',sound:'heavyAutocannon',label:'Heavy autocannon',trajectory:{motion:'direct',body:'slug',pace:64,minTime:.15,lift:0,maxLift:0,trail:'short',trailTime:.047,trailWidth:.15,size:1.3,glow:0xffd08b}},
 armorPiercingAutocannon:{family:'ballistic',visual:'pierce',sound:'armorPiercingAutocannon',label:'AP autocannon',trajectory:{motion:'direct',body:'slug',pace:96,minTime:.095,lift:0,maxLift:0,trail:'short',trailTime:.038,trailWidth:.11,size:1.05,glow:0xfff1c5}},
 battleCannon:{family:'ballistic',visual:'shell',sound:'shell',label:'Battle cannon',trajectory:{motion:'shallow',body:'shell',pace:42,minTime:.21,lift:.035,maxLift:.72,trail:'short',trailTime:.045,trailWidth:.16,size:1.5,glow:0xffa45c}},
 howitzer:{family:'ballistic',visual:'artillery',sound:'artillery',label:'Howitzer',trajectory:{motion:'lob',body:'shell',pace:24,minTime:.64,lift:.48,maxLift:10,trail:'smoke',trailTime:0,trailWidth:0,size:1.4,glow:0xffce8f}},
 rapidAACannon:{family:'ballistic',visual:'aa',sound:'aa',label:'Rapid AA cannon',trajectory:{motion:'direct',body:'tracer',pace:92,minTime:.12,lift:0,maxLift:0,trail:'streak',trailTime:.025,trailWidth:.075,size:.8,glow:0xffe9b0}},
 repairEmitter:{family:'utility',visual:'repair',sound:'repair',label:'Repair emitter',trajectory:{motion:'link',body:'orb',pace:24,minTime:.26,lift:0,maxLift:0,trail:'link',trailTime:.15,trailWidth:.12,size:.75,glow:0x8decc3}},
 // Preview only until a real energy weapon loadout and mechanics are designed.
 pulseLaser:{family:'energy',visual:'laser',sound:'pulseLaser',label:'Pulse laser (LAB only)',previewOnly:true,trajectory:{motion:'beam',body:'none',pace:0,minTime:.23,lift:0,maxLift:0,trail:'beam',trailTime:0,trailWidth:.26,size:1,glow:0x82e8ff}}
};
export const guidedMissile={motion:'guided',trail:'smoke',sound:'missile',body:'rocket',glow:0xffe5b7} as const;
export const legacyWeapon:Record<Weapon,WeaponId>={bullet:'serviceRifle',pierce:'armorPiercingAutocannon',shell:'battleCannon',artillery:'howitzer',aa:'rapidAACannon',repair:'repairEmitter',laser:'pulseLaser'};
export function selectWeapon(id:WeaponId,armorPiercing=false):WeaponId{
 return id==='heavyAutocannon'&&armorPiercing?'armorPiercingAutocannon':id;
}
export function weaponPresentation(id:WeaponId){return weapons[id];}
export function flightTime(p:Trajectory,distance:number){return p.motion==='beam'?p.minTime:Math.max(p.minTime,distance/p.pace);}
export function pathLift(p:Trajectory,distance:number,t:number){const u=Math.max(0,Math.min(1,t));return Math.min(p.maxLift,distance*p.lift)*4*u*(1-u);}
