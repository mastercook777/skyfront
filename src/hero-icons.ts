import type {UpgradeId} from './hero';
const icons:Record<UpgradeId,{value:string;label:string;shape:string}>={
 gatlingBoost:{value:'+10%',label:'Gatling damage',shape:'<path d="M12 15h13v40H12zM47 15h13v40H47zM18 7v8m36-8v8M18 55v10m36-10v10M29 35h14m-7-7v14"/>'},
 gatlingSpinup:{value:'0.08s',label:'Gatling spin-up',shape:'<circle cx="36" cy="36" r="21"/><path d="m36 15 7 15-7 6-15-3m15 3 13 14m-13-14-6 18M9 21l7-9m40 0 7 9"/>'},
 salvoReload:{value:'10s',label:'Full Salvo reload',shape:'<path d="M10 36a26 26 0 1 1 8 19m-8-19V18m0 18h18M36 18v18l12 7"/>'},
 salvoMobility:{value:'70%',label:'Aim movement speed',shape:'<circle cx="36" cy="36" r="15"/><path d="M36 10v13m0 26v13M10 36h13m26 0h13M11 18l-7 18 7 18m50-36 7 18-7 18"/>'},
 twin:{value:'+60%',label:'Second shot',shape:'<path d="M13 43 40 16 47 23 20 50ZM25 55 52 28 59 35 32 62Z"/><path d="m44 12 5-5m7 17 5-5M8 47l-5 5m17 7-5 5"/>'},
 armor:{value:'+25',label:'Max HP',shape:'<path d="M36 8 59 18v17c0 15-12 24-23 30C25 59 13 50 13 35V18Z"/><path d="M36 22v26M23 35h26"/>'},
 pierce:{value:'+30%',label:'Tank damage',shape:'<path d="M11 51 38 24l14 14-27 27Z M40 21l19-9-9 19"/><path d="m14 18 9 9m-5-15 9 9M48 47l9 9"/>'},
 missileCycle:{value:'4s',label:'Missile reload',shape:'<circle cx="36" cy="36" r="24"/><path d="M36 16v20l15 8M8 36h9"/>'},
 missiles:{value:'4 × 3',label:'Locks × missiles',shape:'<path d="m12 53 7-18 10 10ZM27 38l7-18 10 10ZM42 23l7-18 10 10Z"/><path d="m10 61 8-8m7-7 8-8m7-7 8-8"/>'},
 engine:{value:'+20%',label:'Flight speed',shape:'<path d="M14 28h32l15 8-15 8H14l8-8Z"/><path d="M6 20h22M3 36h15M6 52h22"/>'},
 cargo:{value:'+1',label:'Cargo slot',shape:'<path d="m12 27 24-12 24 12v26L36 65 12 53Z M12 27l24 13 24-13M36 40v25"/><path d="M36 4v16M28 12h16"/>'},
 takeoff:{value:'0.4s',label:'Takeoff time',shape:'<path d="M36 8 48 28 59 46 36 40 13 46 24 28Z"/><path d="M25 51v12m11-15v17m11-14v12"/>'},
 shield:{value:'+25',label:'Drop shield',shape:'<path d="M36 9 60 19v18c0 12-11 22-24 28C23 59 12 49 12 37V19Z"/><path d="M36 20v27m-10-9 10 10 10-10"/>'},
 aura:{value:'+15%',label:'Ally attack speed',shape:'<circle cx="36" cy="36" r="9"/><path d="M21 19a22 22 0 0 0 0 34m30-34a22 22 0 0 1 0 34M12 10a35 35 0 0 0 0 52m48-52a35 35 0 0 1 0 52"/>'},
 shock:{value:'18',label:'Landing damage',shape:'<path d="M36 5v30m-10-10 10 10 10-10M12 51l12-7 12 7 12-7 12 7M6 60l15-5 15 5 15-5 15 5"/>'},
 repair:{value:'+30 HP',label:'Self / allies +25',shape:'<path d="M27 13h18v14h14v18H45v14H27V45H13V27h14Z"/><path d="M6 36a30 30 0 0 1 30-30m30 30a30 30 0 0 1-30 30"/>'},
 reinforce:{value:'+1',label:'Free infantry',shape:'<circle cx="23" cy="21" r="7"/><circle cx="49" cy="21" r="7"/><path d="M11 49V37l12-7 12 7v12M37 49V37l12-7 12 7v12M36 48v17m-8-8h16"/>'}
};
export function cardArt(id:UpgradeId){const a=icons[id];return '<div class="abilityArt"><svg viewBox="0 0 72 72" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'+a.shape+'</svg><b>'+a.value+'</b></div><span class="abilityLabel">'+a.label+'</span>';}
