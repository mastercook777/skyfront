// Map-independent, conservative estimate; no gameplay damage or resource changes.
// Callers supply actual reachable attackers and local defensive pressure.
export type FinishForce={hp:number;dps:number;travel:number};
export type FinishInput={enemyHp:number;enemyMaxHp:number;homeHp:number;incomingHomeDps:number;defenseDps:number;forces:readonly FinishForce[];active:boolean;exposed:boolean};
export type FinishDecision={commit:boolean;reason:'finish'|'closed'|'weak'|'risk'|'defend';seconds:number};
export function finishingStrike(i:FinishInput):FinishDecision{
 const fail=(reason:FinishDecision['reason'],seconds=Infinity):FinishDecision=>({commit:false,reason,seconds});
 if(i.enemyHp<=0||!i.exposed||i.enemyHp>i.enemyMaxHp*(i.active?.55:.45))return fail('closed');
 const forces=i.forces.filter(u=>u.hp>0&&u.dps>0&&u.travel<=5);
 if(forces.length<(i.active?1:2))return fail('weak');
 const dps=forces.reduce((s,u)=>s+u.dps,0),hp=forces.reduce((s,u)=>s+u.hp,0);
 const travel=Math.max(...forces.map(u=>u.travel));
 // Budget an extra volley/flight margin and account for concentrated losses.
 const seconds=travel+i.enemyHp/dps+2;
 if(i.incomingHomeDps>0&&i.homeHp/i.incomingHomeDps<seconds+3)return fail('defend',seconds);
 if(seconds>(i.active?30:24))return fail('weak',seconds);
 if(i.defenseDps>0&&hp<i.defenseDps*seconds*(i.active?1.05:1.2))return fail('risk',seconds);
 return {commit:true,reason:'finish',seconds};
}
