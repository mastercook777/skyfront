export type ActionState='ready'|'cooling'|'blocked'|'active';
export function cooldownHUD(remaining:number,total:number,blocked=false,active=false){
 const ratio=total>0?Math.max(0,Math.min(1,remaining/total)):0;
 return {state:blocked?'blocked':active?'active':remaining>0?'cooling':'ready',progress:ratio,text:blocked?'UNAVAILABLE':active?'ACTIVE':remaining>0?remaining.toFixed(1)+'s':'READY'} as const;
}
export function shiftHUD(ground:boolean,form:number,alive:boolean,landingAllowed:boolean){
 const shifting=form>.025&&form<.975;
 return {state:!alive?'blocked':shifting?'active':!ground&&!landingAllowed?'blocked':'ready',progress:shifting?(ground?1-form:form):0,text:!alive?'DISABLED':shifting?'SHIFTING':!ground&&!landingAllowed?'NO LAND':'READY'} as const;
}
export function cargoHUD(count:number,capacity:number,loading:boolean,loadBlocked:boolean,dropBlocked:boolean){
 const cargo=count+'/'+capacity;
 return {load:{state:loading?'active':loadBlocked?'blocked':'ready',text:(loading?'LOADING ':count>=capacity?'FULL ':'')+cargo},drop:{state:dropBlocked?'blocked':'ready',text:count===0?'EMPTY':dropBlocked?'NO DROP · '+cargo:'READY · '+cargo}} as const;
}