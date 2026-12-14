export type HubMode='hangar'|'operation'|'simulator';
export type ProjectionMix={operation:number;simulator:number;glass:number};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
export const targetMix=(mode:HubMode):ProjectionMix=>({operation:mode==='operation'?1:0,simulator:mode==='simulator'?1:0,glass:mode==='hangar'?0:1});
export function blendProjection(from:ProjectionMix,mode:HubMode,ms:number,reduced=false):ProjectionMix{
 const to=targetMix(mode);if(reduced)return to;
 const mix=(a:number,b:number,d:number,delay=0)=>a+(b-a)*ease((ms-delay)/d);
 const delay=from.glass<.65?220:140;
 return {glass:mix(from.glass,to.glass,460,mode==='hangar'?160:0),
 operation:mix(from.operation,to.operation,to.operation?380:180,to.operation&&from.operation<.04?delay:0),
 simulator:mix(from.simulator,to.simulator,to.simulator?380:180,to.simulator&&from.simulator<.04?delay:0)};
}
export const hubBrief={
 hangar:{kicker:'ASSIGNED FRAME',title:'VANGUARD',copy:'Air superiority. Ground support. Tactical airlift.',detail:'DUAL FORM',value:'FIGHTER / MECH',system:'OBSERVATION DECK',action:'SORTIE',sub:'DEPLOY TO FRONTLINE',href:'./game.html?prepare=1'},
 operation:{kicker:'MISSION PREVIEW',title:'FRONTLINE SKIRMISH',copy:'Capture outposts. Destroy enemy HQ.',detail:'1 VS 1',value:'5 UNIT SLOTS',system:'TACTICAL PROJECTION',action:'SORTIE',sub:'DEPLOY TO FRONTLINE',href:'./game.html?prepare=1'},
 simulator:{kicker:'VIRTUAL TRAINING',title:'COMBAT SIMULATOR',copy:'Practice flight, transformation and weapons.',detail:'FREE PRACTICE',value:'VR TRAINING',system:'VR PROJECTION',action:'ENTER SIM',sub:'START FREE PRACTICE',href:'./game.html?sim=1'}
} as const;

// P24 electrochromic optical density leads the existing mode transition;
// keep its endpoints and timing intact, while the reflected warm room
// light recedes smoothly as the pane switches into projection mode.
export function glassAppearance(mix:number){
 const g=clamp(mix);
 return {shade:1-Math.pow(1-g,1.6),reflection:1-.78*g};
}
