// Standard Gamepad API positions, not printed Xbox letters. Nintendo/Thor V1.
export const padKeys={load:0,confirm:1,production:2,upgrade:3,transform:4,missile:7,pause:9,up:12,down:13,left:14,right:15} as const;
export const padLabels={load:'B',drop:'A',production:'Y',upgrade:'X',transform:'LB',missile:'RT',pause:'START'} as const;
export function padStick(x:number,y:number,dead=.18){
 if(!Number.isFinite(x)||!Number.isFinite(y))return {x:0,z:0};
 const length=Math.hypot(x,y);if(length<=dead)return {x:0,z:0};
 const scale=(Math.min(1,length)-dead)/(1-dead)/length;return {x:x*scale,z:y*scale};
}
type Pad=Pick<Gamepad,'index'|'mapping'|'axes'|'buttons'|'connected'>;
export class PadInput{
 private index=-1;private previous:boolean[]=[];private armed=false;
 reset(){this.armed=false;this.previous=[];}
 read(pad:Pad|null|undefined,enabled=true){
  const valid=!!pad&&pad.connected&&pad.mapping==='standard';
  const stick=valid?padStick(pad!.axes[0]??0,pad!.axes[1]??0):{x:0,z:0};
  const buttons=valid?Array.from(pad!.buttons,b=>b.pressed||b.value>.5):[];
  const changed=this.index!==(valid?pad!.index:-1);
  if(changed){this.index=valid?pad!.index:-1;this.reset();}
  const idle=!buttons.some(Boolean)&&!stick.x&&!stick.z;
  if(!enabled||!valid)this.reset();
  else if(!this.armed&&idle)this.armed=true;
  const ready=valid&&enabled&&this.armed;
  const old=this.previous;this.previous=ready?buttons:[];
  return {connected:valid,changed,ready,x:ready?stick.x:0,z:ready?stick.z:0,
   active:ready&&(!idle),pressed:(n:number)=>ready&&!!buttons[n]&&!old[n],
   released:(n:number)=>ready&&!buttons[n]&&!!old[n]};
 }
}
export function connectedPad(){try{return Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard');}catch{return undefined;}}
export function padFocus(root:HTMLElement,delta:number,selector='button:not(:disabled),a[href],summary'){
 const nodes=Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(n=>!n.closest('[hidden],[inert],[aria-hidden="true"]')&&n.getClientRects().length>0&&getComputedStyle(n).visibility==='visible');
 const index=nodes.indexOf(document.activeElement as HTMLElement);
 const next=nodes[index<0?(delta<0?nodes.length-1:0):(index+delta+nodes.length)%nodes.length];
 next?.focus({preventScroll:true});return next;
}
export function padConfirm(root:HTMLElement){const node=document.activeElement;if(node instanceof HTMLElement&&root.contains(node)&&!node.closest('[hidden],[inert]')&&!node.matches(':disabled')&&node.matches('button,a[href],summary'))node.click();}
