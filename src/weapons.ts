// Weapon identity owns sound, trajectory and visual presentation, independent of platform.
// All trajectory values are stylized game-space art parameters, not physical ballistics.
import type {Sound} from './audio';
export type Weapon='bullet'|'shell'|'artillery'|'repair'|'pierce'|'aa'|'laser';
export type WeaponId='serviceRifle'|'heavyAutocannon'|'armorPiercingAutocannon'|'battleCannon'|'howitzer'|'rapidAACannon'|'repairEmitter'|'pulseLaser'|'aircraftCannon'|'infantryRocket'|'bastionGatling'|'bastionSalvo';
export type Trajectory={motion:'direct'|'shallow'|'lob'|'beam'|'link';body:'tracer'|'traceOnly'|'slug'|'shell'|'orb'|'none';pace:number;minTime:number;lift:number;maxLift:number;trail:'streak'|'short'|'smoke'|'beam'|'link';trailTime:number;trailWidth:number;size:number;glow:number};
type WeaponProfile={family:'ballistic'|'energy'|'utility';visual:Weapon;sound:Sound;label:string;trajectory:Trajectory;previewOnly?:boolean};
export const weapons:Record<WeaponId,WeaponProfile>={
 serviceRifle:{family:'ballistic',visual:'bullet',sound:'bullet',label:'Service rifle',trajectory:{motion:'direct',body:'tracer',pace:90,minTime:.08,lift:0,maxLift:0,trail:'streak',trailTime:.044,trailWidth:.079,size:.68,glow:0xffe6a4}},
 bastionSalvo:{family:'ballistic',visual:'bullet',sound:'salvoGatling',label:'VF-02 Full Salvo',trajectory:{motion:'direct',body:'traceOnly',pace:135,minTime:.055,lift:0,maxLift:0,trail:'streak',trailTime:.066,trailWidth:.18,size:1.15,glow:0xffc866}},
 bastionGatling:{family:'ballistic',visual:'bullet',sound:'gatling',label:'VF-02 Gatling',trajectory:{motion:'direct',body:'traceOnly',pace:112,minTime:.055,lift:0,maxLift:0,trail:'streak',trailTime:.041,trailWidth:.108,size:.85,glow:0xffd99b}},
 heavyAutocannon:{family:'ballistic',visual:'bullet',sound:'heavyAutocannon',label:'Heavy autocannon',trajectory:{motion:'direct',body:'traceOnly',pace:64,minTime:.15,lift:0,maxLift:0,trail:'short',trailTime:.038,trailWidth:.105,size:1.08,glow:0xffce82}},
 aircraftCannon:{family:'ballistic',visual:'bullet',sound:'aa',label:'Aircraft cannon',trajectory:{motion:'direct',body:'traceOnly',pace:65,minTime:.22,lift:0,maxLift:0,trail:'streak',trailTime:.10,trailWidth:.19,size:1,glow:0xffe1a0}},
 armorPiercingAutocannon:{family:'ballistic',visual:'pierce',sound:'armorPiercingAutocannon',label:'AP autocannon',trajectory:{motion:'direct',body:'traceOnly',pace:96,minTime:.095,lift:0,maxLift:0,trail:'short',trailTime:.029,trailWidth:.083,size:.95,glow:0xffdc9a}},
 infantryRocket:{family:'ballistic',visual:'shell',sound:'missile',label:'Infantry rocket',trajectory:{motion:'shallow',body:'slug',pace:34,minTime:.26,lift:.04,maxLift:.6,trail:'smoke',trailTime:0,trailWidth:0,size:.82,glow:0xffd49b}},
 battleCannon:{family:'ballistic',visual:'shell',sound:'shell',label:'Battle cannon',trajectory:{motion:'shallow',body:'shell',pace:42,minTime:.21,lift:.035,maxLift:.72,trail:'short',trailTime:.066,trailWidth:.19,size:1.5,glow:0xffa45c}},
 howitzer:{family:'ballistic',visual:'artillery',sound:'artillery',label:'Howitzer',trajectory:{motion:'lob',body:'shell',pace:24,minTime:.64,lift:.48,maxLift:10,trail:'smoke',trailTime:0,trailWidth:0,size:1.4,glow:0xffce8f}},
 rapidAACannon:{family:'ballistic',visual:'aa',sound:'aa',label:'Rapid AA cannon',trajectory:{motion:'direct',body:'tracer',pace:92,minTime:.12,lift:0,maxLift:0,trail:'streak',trailTime:.040,trailWidth:.10,size:.8,glow:0xffe9b0}},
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

// Presentation-only firing signatures. Units share these with FX; no damage or
// interval values here. Recoil travels along the local barrel axis, not the unit root.
export type FireSignature={flash:number;length:number;life:number;smoke:number;kick:number;recover:number;pitch:number};
export const fireSignatures:Record<WeaponId,FireSignature>={
 serviceRifle:{flash:.27,length:1.1,life:.065,smoke:0,kick:.045,recover:.115,pitch:.035},
 bastionSalvo:{flash:.88,length:2.1,life:.064,smoke:.20,kick:.09,recover:.065,pitch:.035},
 bastionGatling:{flash:.62,length:1.68,life:.052,smoke:0,kick:.06,recover:.065,pitch:.025},
 heavyAutocannon:{flash:.49,length:1.18,life:.065,smoke:.48,kick:.14,recover:.19,pitch:.08},
 aircraftCannon:{flash:.76,length:1.6,life:.115,smoke:.12,kick:.06,recover:.16,pitch:0},
 armorPiercingAutocannon:{flash:.43,length:1.32,life:.060,smoke:.36,kick:.14,recover:.19,pitch:.08},
 infantryRocket:{flash:.47,length:1.65,life:.09,smoke:.42,kick:.055,recover:.18,pitch:.02},
 battleCannon:{flash:.89,length:1.4,life:.13,smoke:.85,kick:.29,recover:.32,pitch:0},
 howitzer:{flash:1.1,length:1.65,life:.16,smoke:1.12,kick:.43,recover:.46,pitch:0},
 rapidAACannon:{flash:.37,length:1.45,life:.075,smoke:.18,kick:.09,recover:.14,pitch:0},
 repairEmitter:{flash:0,length:0,life:0,smoke:0,kick:0,recover:.10,pitch:0},
 pulseLaser:{flash:0,length:0,life:0,smoke:0,kick:0,recover:.10,pitch:0}
};
export function recoilAmount(profile:FireSignature,age:number){const t=Math.max(0,Math.min(1,age/profile.recover));return profile.kick*(1-t)*(1-t);}
