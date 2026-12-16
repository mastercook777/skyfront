import {decodeAssetImage} from './asset-network';
import type {SceneScope} from './scene-scope';
import stationArt from './hangar-station.svg?raw';
import './hangar-officer.css';

// C2 review only. Reparent the existing mirrored cast including its still.
// No duplicate renderer, second portrait download or independent clock.
export async function installBridgeOfficer(root:HTMLElement,scope:SceneScope,portraitReady:Promise<void>){
 const seat=scope.image(new Image());
 seat.src=import.meta.env.BASE_URL+'hub/seat-c2.webp';
 seat.alt='';
 const uniform=scope.image(new Image());
 uniform.src=import.meta.env.BASE_URL+'hub/operator-duty-c2.webp';
 uniform.className='duty-uniform';
 uniform.alt='';
 try{
  await Promise.all([decodeAssetImage(seat),decodeAssetImage(uniform),portraitReady]);
 }catch{
  if(scope.active)root.dataset.station='fallback';
  return; // The P33 panel remains usable even if the seat is unavailable.
 }
 if(!scope.active)return;
 const panel=root.querySelector<HTMLElement>('.operator')!;
 const portrait=panel.querySelector<HTMLElement>('.op-portrait')!;
 const slot=portrait.parentElement!;
 const station=document.createElement('aside');
 station.className='bridge-officer';
 station.setAttribute('aria-label','Bridge communications officer');
 station.innerHTML=stationArt;
 const armrest=seat.cloneNode() as HTMLImageElement;
 armrest.className='near-armrest';
 portrait.append(uniform);
 station.prepend(seat,portrait,armrest);
 panel.after(station);
 root.dataset.station='c2';
 scope.own(()=>{
  uniform.remove();
  slot.prepend(portrait);
  armrest.removeAttribute('src');
  station.remove();
  delete root.dataset.station;
 });
}
