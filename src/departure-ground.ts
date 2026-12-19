import type {SceneScope} from './scene-scope';

export type GroundPixels={field:Uint8Array;horizon:Uint8Array};
export function prepareGround(scope:SceneScope){
 let job:Worker|undefined,pixels:GroundPixels|undefined;
 function stop(){job?.terminate();job=undefined;}
 try{
  job=new Worker(new URL('./departure-ground.worker.ts',import.meta.url),{type:'module'});
  job.onmessage=({data}:MessageEvent<GroundPixels>)=>{
   if(scope.active&&job&&data.field.length===1024*704*4&&data.horizon.length===768*650*4)pixels=data;
   stop();
  };
  job.onerror=e=>{e.preventDefault();stop();};
  scope.own(stop);
 }catch{/* CSP, legacy browsers and interrupted downloads use world()'s synchronous path. */}
 return ()=>{stop();const result=pixels;pixels=undefined;return result;};
}
