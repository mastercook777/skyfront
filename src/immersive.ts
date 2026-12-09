// Native fullscreen when available, plus an independent virtual landscape surface.
export type ImmersiveHost={standalone:()=>boolean;fullscreen:()=>boolean;requestFullscreen?:()=>Promise<void>|void;lockLandscape?:()=>Promise<void>|void};
export type ImmersiveResult={mode:'standalone'|'fullscreen'|'browser';locked:boolean};
export async function enterImmersive(host:ImmersiveHost,requestFull=true):Promise<ImmersiveResult>{
 if(requestFull&&!host.standalone()&&!host.fullscreen()&&host.requestFullscreen){try{await host.requestFullscreen();}catch{/* unsupported or user denied */}}
 let locked=false;
 if(host.lockLandscape){try{await host.lockLandscape();locked=true;}catch{/* actual viewport decides whether play is possible */}}
 return {mode:host.standalone()?'standalone':host.fullscreen()?'fullscreen':'browser',locked};
}
export function immersiveMessage(result:ImmersiveResult,landscape:boolean){
 if(!landscape)return 'Virtual landscape · keep your system orientation lock on.';
 if(result.mode==='standalone')return 'Home-screen app · '+(result.locked?'Landscape locked':'Landscape active');
 if(result.mode==='fullscreen')return 'Fullscreen · '+(result.locked?'Landscape locked':'Landscape active');
 return 'Browser mode · Add to Home Screen for a toolbar-free game.';
}

// A clockwise quarter-turn maps logical (u,v) to physical (-v,u).
// The entire app rotates, so native hit testing handles buttons; joystick deltas
// and custom scrolling must be mapped back to the logical game axes.
export function landscapeSurface(width:number,height:number,touch:boolean){
 const rotated=touch&&height>width;
 return {rotated,width:rotated?height:width,height:rotated?width:height};
}
export function logicalDelta(x:number,y:number,rotated:boolean){return rotated?{x:y,y:-x}:{x,y};}
export function stickVector(dx:number,dy:number,width:number,height:number,rotated:boolean){
 const d=logicalDelta(dx,dy,rotated),x=d.x/Math.max(1,width*.34),z=d.y/Math.max(1,height*.34),mag=Math.max(1,Math.hypot(x,z));
 return {x:x/mag,z:z/mag};
}

// Never apply the legacy iOS status-bar guard to native landscape or browser tabs.
export function usesStandaloneEdge(rotated:boolean,installed:boolean,appleMobile:boolean){return rotated&&installed&&appleMobile;}
