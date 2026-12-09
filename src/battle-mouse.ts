// Mouse events (rather than pointerdown/up) intentionally handle button chords:
// a second mouse button can be pressed while the first is already down.
type Actions={enabled:()=>boolean;load:()=>void;release:()=>void;missile:()=>void};
export function bindBattleMouse(surface:EventTarget,host:EventTarget,actions:Actions){
 const down=(event:Event)=>{const e=event as MouseEvent;const caps=(e as MouseEvent & {sourceCapabilities?:{firesTouchEvents?:boolean}}).sourceCapabilities;
  if(!actions.enabled()||caps?.firesTouchEvents)return;
  if(e.button===0){e.preventDefault();actions.load();}
  else if(e.button===2){e.preventDefault();actions.missile();}
 };
 const up=(event:Event)=>{if((event as MouseEvent).button===0)actions.release();};
 const move=(event:Event)=>{if(!((event as MouseEvent).buttons&1))actions.release();};
 const menu=(event:Event)=>{if(actions.enabled())event.preventDefault();};
 surface.addEventListener('mousedown',down);surface.addEventListener('contextmenu',menu);
 host.addEventListener('mouseup',up);host.addEventListener('mousemove',move);host.addEventListener('blur',actions.release);
 return ()=>{surface.removeEventListener('mousedown',down);surface.removeEventListener('contextmenu',menu);host.removeEventListener('mouseup',up);host.removeEventListener('mousemove',move);host.removeEventListener('blur',actions.release);actions.release();};
}
