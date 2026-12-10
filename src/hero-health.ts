import * as T from 'three';
export function heroHealthState(hp:number,max:number){const fraction=T.MathUtils.clamp(hp/Math.max(1,max),0,1);return {fraction,low:fraction<=.25,alive:hp>0};}
const center=new T.Vector3(),top=new T.Vector3();
export function heroHealthPosition(camera:T.Camera,position:{x:number;y:number;z:number},form:number,w:number,h:number){
 // The flight silhouette extends along the ground plane; the landed silhouette is tall.
 // Use the actual altitude and blend both envelopes continuously across transformation.
 const t=T.MathUtils.clamp(form,0,1),height=T.MathUtils.lerp(1.18,5.35,t),radius=T.MathUtils.lerp(3.1,.85,t);
 center.set(position.x,position.y+height,position.z).project(camera);
 top.set(position.x,position.y+height,position.z-radius).project(camera);
 const x=(center.x*.5+.5)*w,y=(1-Math.max(center.y,top.y))*.5*h-5;
 return {x,y,visible:center.z>=-1&&center.z<=1&&x>=36&&x<=w-36&&y>=18&&y<=h-4};
}
export function createHeroHealth(node:HTMLElement,enemy=false){
 node.className='heroWorldHealth';node.dataset.team=enemy?'enemy':'player';node.hidden=true;
 node.innerHTML='<span class="heroHealthLevel"></span><span class="heroHealthTrack"><b class="heroHealthDamage"></b><i></i></span>';
 const badge=node.querySelector<HTMLElement>('.heroHealthLevel')!,track=node.querySelector<HTMLElement>('.heroHealthTrack')!,fill=track.querySelector<HTMLElement>('i')!;
 track.setAttribute('role','meter');track.setAttribute('aria-label',enemy?'Rival health':'Vanguard health');track.setAttribute('aria-valuemin','0');
 const chip=track.querySelector<HTMLElement>('.heroHealthDamage')!;let last='',lastFraction=1,lastMax=0,shown=false;
 return (camera:T.Camera,p:{x:number;y:number;z:number},form:number,w:number,h:number,hp:number,max:number,level:number,active:boolean)=>{
  const s=heroHealthState(hp,max),a=heroHealthPosition(camera,p,form,w,h);node.hidden=!active||!s.alive||!a.visible;if(node.hidden){shown=false;return;}
  if(!shown||max!==lastMax||s.fraction>lastFraction){chip.style.transition='none';chip.style.transform='scaleX('+s.fraction+')';}else if(s.fraction<lastFraction){chip.style.transition='none';chip.style.transform='scaleX('+lastFraction+')';void chip.offsetWidth;chip.style.transition='transform .30s ease-out .10s';chip.style.transform='scaleX('+s.fraction+')';}shown=true;lastMax=max;lastFraction=s.fraction;
  node.style.transform='translate3d('+a.x.toFixed(1)+'px,'+a.y.toFixed(1)+'px,0) translate(-50%,-100%)';
  fill.style.transform='scaleX('+s.fraction.toFixed(4)+')';node.dataset.low=String(s.low);
  const key=Math.ceil(hp)+'/'+max+'/'+level;if(key!==last){last=key;badge.textContent=String(level);track.setAttribute('aria-valuemax',String(max));track.setAttribute('aria-valuenow',String(Math.ceil(hp)));node.title=(enemy?'Rival':'Vanguard')+' · '+Math.ceil(hp)+' / '+max;}
 };
}
