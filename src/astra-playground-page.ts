import {mountBattle} from './main';
import {SceneScope} from './scene-scope';
import {createMech} from './mech';
import {createAircraft} from './vehicle';
import {refine} from './astra/refine';
import {poseStudy} from './astra/balance';

// Dedicated development entry. Neither the production scene nor game.html imports this adapter.
const route=new URL(location.href);
const legacy=route.searchParams.get('model')==='legacy';
const flightAstra=!legacy&&route.searchParams.get('airframe')==='astra';
// Prevent the review URL from becoming a Hub launch; a full test match can still be started in the Lab.
for(const key of ['deploy','prepare','army','rival','sim','course'])route.searchParams.delete(key);
mountBattle(new SceneScope(),route,legacy?undefined:{create:()=>refine(createMech(),false),pose:poseStudy,aircraft:flightAstra?()=>createAircraft(false,'astra'):undefined});
const game=document.querySelector<HTMLElement>('#game')!;
game.dataset.vanguardModel=legacy?'legacy':'astra-06.1';
game.dataset.airframe=flightAstra?'astra':'legacy';
const title=document.querySelector<HTMLElement>('#panelTitle')!;
title.textContent=legacy?'Vanguard Lab · Legacy':'Vanguard Lab · Astra 06.1';
const panel=document.querySelector<HTMLElement>('#panel')!;
const section=document.createElement('section');
section.className='labQuick';
const h=document.createElement('h3');
h.textContent=legacy?'MODEL: PRODUCTION BASELINE':'MODEL: ASTRA 06.1';
const switcher=document.createElement('button');
switcher.type='button';switcher.id='vanguardModelSwitch';
switcher.textContent=legacy?'Switch to Astra 06.1 (reset)':'Switch to legacy Vanguard (reset)';
switcher.onclick=()=>{const next=new URL(location.href);if(legacy)next.searchParams.delete('model');else next.searchParams.set('model','legacy');location.assign(next.href);};
section.append(h,switcher);
if(!legacy){const flight=document.createElement('button');flight.type='button';flight.id='airframeSwitch';flight.textContent=flightAstra?'Flight: ASTRA R1 · switch to legacy (reset)':'Flight: LEGACY · switch to ASTRA R1 (reset)';flight.onclick=()=>{const next=new URL(location.href);if(flightAstra)next.searchParams.delete('airframe');else next.searchParams.set('airframe','astra');location.assign(next.href);};section.append(flight);}
panel.querySelector('.panelHead')?.insertAdjacentElement('afterend',section);
