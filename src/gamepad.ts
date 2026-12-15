// Standard positions, with provisional positional fallback for raw Android pads.
export const padKeys={load:0,confirm:1,production:2,upgrade:3,transform:4,missile:7,pause:9,up:12,down:13,left:14,right:15} as const;
export const padLabels={load:'B',drop:'A',production:'Y',upgrade:'X',transform:'LB',missile:'RT',pause:'START'} as const;
export function padStick(x:number,y:number,dead=.18){
 if(!Number.isFinite(x)||!Number.isFinite(y))return {x:0,z:0};
 const length=Math.hypot(x,y);if(length<=dead)return {x:0,z:0};
 const scale=(Math.min(1,length)-dead)/(1-dead)/length;return {x:x*scale,z:y*scale};
}
type Pad=Pick<Gamepad,'index'|'mapping'|'axes'|'buttons'|'connected'>;
export function usablePad(pad:Pad|null|undefined):pad is Pad{return !!pad&&pad.connected&&(pad.axes.length>=2||pad.buttons.length>0);}
const usedButtons=Object.values(padKeys);
export class PadInput{
 private index=-1;private previous:boolean[]=[];private armed=false;
 reset(){this.armed=false;this.previous=[];}
 read(pad:Pad|null|undefined,enabled=true){
  const valid=usablePad(pad);
  const stick=valid?padStick(pad!.axes[0]??0,pad!.axes[1]??0):{x:0,z:0};
  const buttons=valid?Array.from(pad!.buttons,b=>b.pressed||b.value>.5):[];
  const changed=this.index!==(valid?pad!.index:-1);
  if(changed){this.index=valid?pad!.index:-1;this.reset();}
  const idle=!usedButtons.some(i=>buttons[i])&&!stick.x&&!stick.z;
  if(!enabled||!valid)this.reset();
  else if(!this.armed&&idle)this.armed=true;
  const ready=valid&&enabled&&this.armed;
  const old=this.previous;this.previous=ready?buttons:[];
  return {connected:valid,changed,ready,x:ready?stick.x:0,z:ready?stick.z:0,
   active:ready&&(!idle),pressed:(n:number)=>ready&&!!buttons[n]&&!old[n],
   released:(n:number)=>ready&&!buttons[n]&&!!old[n]};
 }
}
export function connectedPad(){try{const pads=Array.from(navigator.getGamepads?.()??[]).filter((p):p is Gamepad=>usablePad(p));return pads.find(p=>p.mapping==='standard')??pads[0];}catch{return undefined;}}
export function padStatus(pad:Pad|null|undefined,ready:boolean,enabled:boolean){
 if(!navigator.getGamepads)return 'Gamepad API unavailable · try Chrome in a normal browser tab';
 if(!pad)return 'No controller exposed · tap game, then press and release a controller button';
 return (pad.mapping==='standard'?'Standard':'Raw / provisional')+' · '+pad.buttons.length+' buttons / '+pad.axes.length+' axes · '+(!enabled?'Inactive':ready?'Ready':'Release buttons and center left stick');
}
export function padFocus(root:HTMLElement,delta:number,selector='button:not(:disabled),a[href],summary'){
 const nodes=Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(n=>!n.closest('[hidden],[inert],[aria-hidden="true"]')&&n.getClientRects().length>0&&getComputedStyle(n).visibility==='visible');
 const index=nodes.indexOf(document.activeElement as HTMLElement);
 const next=nodes[index<0?(delta<0?nodes.length-1:0):(index+delta+nodes.length)%nodes.length];
 next?.focus({preventScroll:true});return next;
}
export function padConfirm(root:HTMLElement,selector='button:not(:disabled),a[href],summary'){const node=document.activeElement;if(node instanceof HTMLElement&&root.contains(node)&&!node.closest('[hidden],[inert]')&&!node.matches(':disabled')&&node.matches(selector)){node.click();return true;}padFocus(root,0,selector);return false;}
