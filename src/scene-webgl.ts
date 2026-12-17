import type {SceneScope} from './scene-scope';

type Scene='opening'|'hub'|'battle';

// Only the current page retains this short diagnostic history. Never record
// URLs, driver strings or events from a scene being intentionally disposed.
function record(scene:Scene,event:string){
 const data=document.documentElement.dataset;
 const history=(data.webglHistory||'').split(' ').filter(Boolean);
 history.push(scene+'/'+event);
 data.webglHistory=history.slice(-12).join(' ');
}

// Request the actual render canvas, not a probe. Three r174 uses alpha:true
// even for opaque scenes. Its normal constructor retrieves this same context
// and keeps its own clear-alpha semantics, event listeners and restore path.
export async function sceneCanvas(scope:SceneScope,scene:Scene,powerPreference:WebGLPowerPreference,canvas=document.createElement('canvas')){
 for(const [attempt,delay] of [0,200,600].entries()){
  if(delay)await new Promise<void>(resolve=>window.setTimeout(resolve,delay));
  if(!scope.active)return null;
  const light=attempt===2;
  const gl=canvas.getContext('webgl2',{
   alpha:true,depth:true,stencil:false,antialias:!light,premultipliedAlpha:true,
   preserveDrawingBuffer:false,powerPreference:light?'default':powerPreference,failIfMajorPerformanceCaveat:false
  });
  if(!gl||gl.isContextLost()){
   record(scene,light?'unavailable':'retry');
   continue;
  }
  canvas.dataset.webglMode=light?'compat':'normal';
  if(attempt)record(scene,light?'compat':'recovered');
  scope.events(canvas).addEventListener('webglcontextlost',()=>record(scene,'lost'));
  scope.events(canvas).addEventListener('webglcontextrestored',()=>record(scene,'restored'));
  return canvas;
 }
 throw new Error('WebGL 2 unavailable after scene startup retries');
}
