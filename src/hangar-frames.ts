import {SceneScope} from './scene-scope';
// P27: shared frame geometry in actual CSS pixels.
export type FrameRole='nav'|'action'|'brief'|'comms';
type P=readonly[number,number];
export function frameGeometry(role:FrameRole,w:number,h:number,cut:number,inset=0):P[]{
 const l=inset,r=w-inset,t=inset,b=h-inset,c=Math.max(1,Math.min(cut,h*.22,w*.12)-inset*.34);
 const lead=role==='action'?c*1.5:c,end=role==='action'||role==='nav'?c*1.5:c,low=role==='brief'||role==='comms'?c*.45:c*.65;
 return [[l+lead,t],[r-end,t],[r,t+end],[r,b-low],[r-low,b],[l+low,b],[l,b-low],[l,t+lead]];
}
export function frameMetrics(h:number){const cut=Math.max(4,Math.min(13,h*.018));return {cut,rim:Math.max(1.4,cut*.34)};}
const path=(p:P[])=>'M'+p.map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join('L')+'Z';
export function hubFrame(role:FrameRole,w:number,h:number,cut:number,rim:number,active=false,training=false){
 const warm=role==='action'&&!training,selected=active||role==='action';
 const edge=warm?'#f8bf72':selected?'#91dbf5':'#718b9d',light=warm?'#fff0ae':selected?'#d6f7ff':'#b5cad7';
 const top=warm?'#765034':selected?'#2c6684':'#304a5f',mid=warm?'#392b24':selected?'#17384d':'#142533';
 const outer=frameGeometry(role,w,h,cut,.65),bevel=frameGeometry(role,w,h,cut,1),inner=frameGeometry(role,w,h,cut,1+rim*.55);
 const y=1+rim*.55+1.4,x=inner[0][0]+2,xx=inner[1][0]-2;
 const marks=role==='nav'||role==='action'?'<path d="M'+(inner[4][0]-cut*2.8)+' '+(h-1-rim*.55-2)+'l'+cut*.6+' '+(-cut*.7)+'h'+cut*.35+'l'+(-cut*.6)+' '+cut*.7+'z m'+cut*.85+' 0l'+cut*.6+' '+(-cut*.7)+'h'+cut*.35+'l'+(-cut*.6)+' '+cut*.7+'z" fill="'+edge+'" opacity=".38"/>':'';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="r" x2=".7" y2="1"><stop stop-color="'+light+'"/><stop offset=".3" stop-color="'+edge+'"/><stop offset=".56" stop-color="#557a8c"/><stop offset=".82" stop-color="'+edge+'"/><stop offset="1" stop-color="#557184"/></linearGradient><linearGradient id="f" x2=".8" y2="1"><stop stop-color="'+top+'" stop-opacity=".91"/><stop offset=".38" stop-color="'+mid+'" stop-opacity=".86"/><stop offset="1" stop-color="#172c3a" stop-opacity=".90"/></linearGradient></defs><path d="'+path(outer)+'" fill="none" stroke="'+edge+'" stroke-opacity=".38" stroke-width=".65"/><path d="'+path(bevel)+'" fill="none" stroke="url(#r)" stroke-width="'+Math.max(1.2,rim*.65)+'"/><path d="'+path(inner)+'" fill="url(#f)" stroke="'+edge+'" stroke-opacity=".8" stroke-width="'+(selected?1.1:.75)+'"/><path d="M'+x+' '+y+'H'+xx+'" stroke="'+light+'" stroke-width="'+(selected?1.2:.85)+'" opacity=".8"/>'+marks+'</svg>';
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
export function installHubFrames(root:HTMLElement,scope=new SceneScope()){
 const items=[...Array.from(root.querySelectorAll<HTMLElement>('.hangar-button')).map(el=>({el,role:'nav' as const})),{el:root.querySelector<HTMLElement>('.sortie-button')!,role:'action' as const},{el:root.querySelector<HTMLElement>('.hangar-info')!,role:'brief' as const},{el:root.querySelector<HTMLElement>('.operator')!,role:'comms' as const}];
 let raf=0;const cache=new Map<HTMLElement,string>();
 function update(){raf=0;const {cut,rim}=frameMetrics(root.clientHeight);root.style.setProperty('--hub-footer-height',items[4].el.offsetHeight+'px');
  for(const {el,role} of items){const w=el.clientWidth,h=el.clientHeight;if(w<20||h<20)continue;const key=[w,h,cut,rim,role].join(':');if(cache.get(el)===key)continue;cache.set(el,key);
   if(role==='action'||(root.dataset.ui==='mr'&&role!=='comms'))continue;el.style.setProperty('--hub-skin',hubFrame(role,w,h,cut,rim));if(role==='nav')el.style.setProperty('--hub-skin-active',hubFrame(role,w,h,cut,rim,true));
  }root.dataset.frameSystem='p27-pixel-bevel';
 }
 const schedule=()=>{if(!raf)raf=scope.frame(update);};if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(schedule);observer.observe(root);for(const {el} of items)observer.observe(el);scope.own(()=>observer.disconnect());}else scope.events(window).addEventListener('resize',schedule);update();return schedule;
}