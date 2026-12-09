export type LayoutPreference='auto'|'desktop'|'touch';
export function parseLayout(value:string|null):LayoutPreference{return value==='desktop'||value==='touch'?value:'auto';}
export function resolveLayout(preference:LayoutPreference,input:{coarse:boolean;hover:boolean;fine:boolean;touchPoints:number;width:number;height:number}):'desktop'|'touch'{
 if(preference!=='auto')return preference;
 if(input.coarse&&!input.hover)return 'touch';
 if(!input.fine&&input.touchPoints>0&&Math.min(input.width,input.height)<900)return 'touch';
 return 'desktop';
}
