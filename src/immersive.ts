// Native browser presentation only: never fake landscape with a rotated canvas.
export type ImmersiveHost={standalone:()=>boolean;fullscreen:()=>boolean;requestFullscreen?:()=>Promise<void>|void;lockLandscape?:()=>Promise<void>|void};
export type ImmersiveResult={mode:'standalone'|'fullscreen'|'browser';locked:boolean};
export async function enterImmersive(host:ImmersiveHost,requestFull=true):Promise<ImmersiveResult>{
 if(requestFull&&!host.standalone()&&!host.fullscreen()&&host.requestFullscreen){try{await host.requestFullscreen();}catch{/* unsupported or user denied */}}
 let locked=false;
 if(host.lockLandscape){try{await host.lockLandscape();locked=true;}catch{/* actual viewport decides whether play is possible */}}
 return {mode:host.standalone()?'standalone':host.fullscreen()?'fullscreen':'browser',locked};
}
export function immersiveMessage(result:ImmersiveResult,landscape:boolean){
 if(!landscape)return result.locked?'等待屏幕旋转 / Rotating…':'请关闭竖排方向锁定后横握手机 / Rotate your phone with orientation lock off.';
 if(result.mode==='standalone')return 'Home-screen app · '+(result.locked?'Landscape locked':'Landscape active');
 if(result.mode==='fullscreen')return 'Fullscreen · '+(result.locked?'Landscape locked':'Landscape active');
 return 'Browser mode · Add to Home Screen for a toolbar-free game.';
}
