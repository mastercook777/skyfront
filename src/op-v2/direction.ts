import type {Reel} from './reel';
import * as T from 'three';
import type {SortieAnimatic} from '../sortie-animatic';
import {ease,clamp,sortieShot,isAnimaticShot,type AnimaticShot,RAID_ASCENT_START,RAID_GROUND_START,RAID_DROP_START,RAID_CLOUD_ACCENT,TITLE_ANCHOR,LAUNCH_END} from '../sortie-timeline';
import {raidCamera,raidPose,RAID_HIT} from '../sortie-raid';
import {SALVO_FIRE,SALVO_WIDE,SALVO_CHASE,SALVO_IMPACT,SALVO_RETURN} from '../sortie-salvo';
import {pilot,Portrait} from './cast';
import {optics,plate,sky} from './optics';

const mix=T.MathUtils.lerp;
const compact=matchMedia('(pointer:coarse)').matches;
type Raid=Parameters<typeof raidCamera>[0];

// A single moving dolly, keyed to song time through delivery, contact and
// recovery. Return exactly to the original spatial handoff inside the cloud.
export function tracking(id:Raid,p:number,t:number){
 const old=raidCamera(id,p),h=raidPose(id,p);
 const move=ease((t-20.32)/1.88)*(1-ease((t-RAID_ASCENT_START)/1.18));
 const drop=ease((t-RAID_DROP_START)/1.47),strike=ease((t-RAID_GROUND_START)/1.15);
 const lift=ease((t-RAID_ASCENT_START)/.76);
 const range=24-7*drop-3.9*strike+9*lift;
 const orbit=.43+.27*drop+.29*strike-.56*lift;
 const impact=Math.sin(Math.PI*clamp((t-RAID_HIT+.06)/.29));
 const y=h.y+11-5.7*drop-.26*strike+4*lift;
 return {
  x:mix(old.x,h.x-range*Math.cos(orbit),move),
  y:mix(old.y,y,move),z:mix(old.z,h.z-range*Math.sin(orbit),move),
  tx:mix(old.tx,h.x+1+strike*.85,move),ty:mix(old.ty,h.y-1.3+drop*3.15,move),
  tz:mix(old.tz,h.z,move),fov:mix(old.fov,43-4*strike+impact*2,move),
  fog:mix(old.fog,.021+.014*strike,move)
 };
}

export class OpeningV2{
 constructor(readonly transport:(playing:boolean,error:string,progress:string)=>void,readonly reel?:Reel){}
 readonly pilot:typeof pilot=(...args)=>this.reel?this.reel.link(args[0],args[5],args[6]):pilot(...args);
 readonly plate=plate;
 readonly tracking:typeof tracking=(id,p,t)=>this.reel?.track(id,p,t)??tracking(id,p,t);
 readonly optics=(c:CanvasRenderingContext2D,camera:T.PerspectiveCamera,ground:boolean,plane:T.Group,t:number,id:AnimaticShot,p:number,veil:number)=>optics(c,camera,ground,plane,t,id,p,veil,!!this.reel?.studio?.field);
 readonly sky=sky;
 cast(a:HTMLCanvasElement,b:HTMLCanvasElement){return this.reel?.cast(a,b)??[new Portrait(a,false),new Portrait(b,true)]}
 resolution(renderer:T.WebGLRenderer){
  const w=this.reel?(compact?1024:Math.max(innerWidth,innerHeight)>1650?1920:1600):compact?960:Math.max(screen.width,screen.height)>1500?1600:1280;
  renderer.setSize(w,w*9/16,false);
  renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=!compact;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
 }
 light(air:T.Scene,ground:T.Scene,hero:T.Group,plane:T.Group,escorts:T.Group[],cargo:T.Object3D[],troops:T.Object3D[]){
  for(const scene of [air,ground]){
   const sun=scene.children.find(o=>o instanceof T.DirectionalLight) as T.DirectionalLight;
   const ambient=scene.children.find(o=>o instanceof T.HemisphereLight) as T.HemisphereLight;
   ambient.color.setHex(0xc5deff);ambient.groundColor.setHex(0x685559);ambient.intensity=1.25;
   sun.color.setHex(0xffe1b8);sun.intensity=scene===ground?4.3:3.85;
   if(scene===ground){
    sun.position.set(63,36,-19);sun.target.position.set(34,0,12);scene.add(sun.target);
    sun.castShadow=!compact;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-24,right:24,bottom:-24,top:24,near:1,far:105});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.045;sun.shadow.bias=-.0004;
    scene.background=new T.Color(0xabc6d9);(scene.fog as T.FogExp2).color.setHex(0xa0bdcf);
    for(const actor of [hero,...cargo,...troops])actor.traverse(o=>{
     if(o instanceof T.Mesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}
    });
   }
  }
  if(this.reel){
   if(!this.reel.studio?.field)this.reel.detail(plane);
   // Preserve the dark blue panels in the high key sky and separate the hull from the clouds.
   for(const light of air.children)if(light instanceof T.DirectionalLight)light.intensity*=.64;
   (air.fog as T.FogExp2).density=.003;
  }
  if(this.reel?.studio?.field){
   const keys=air.children.filter(o=>o instanceof T.DirectionalLight);
   keys.forEach((key,i)=>{key.intensity=[1.95,.54,.81,.26][i]??key.intensity});
   keys[0].color.setHex(0xfff3e3);
   const fill=air.children.find(o=>o instanceof T.HemisphereLight) as T.HemisphereLight;
   fill.intensity=1.12;
   const enamel=new Map<T.MeshStandardMaterial,T.MeshStandardMaterial>();
   for(const craft of [plane,...escorts])craft.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||o.material.transparent||o.material.metalness>.35)return;
    const paint=o.material;
    if(!enamel.has(paint)){
     const satin=paint.clone();
     satin.roughness=Math.max(.54,paint.roughness);
     enamel.set(paint,satin);
    }
    o.material=enamel.get(paint);
   });
   // Keep the authored A2 panel lines and material response, especially on
   // the navy upper surfaces viewed at grazing angles.
   return;
  }
  // Only shade materials owned by this lab. Edge response follows surface normals
  // so the key light travels across the wing folds and armour during conversion.
  const coated=new Map<T.Material,T.Material>();
  for(const actor of [hero,plane,...escorts])actor.traverse(o=>{
   if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||o.material.transparent)return;
   const source=o.material;
   if(!coated.has(source)){
    const paint=source.clone();
    paint.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = pow(1. - clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      float side = smoothstep(-.55,.85,dot(normal,normalize(vec3(.72,.65,-.1))));
      outgoingLight += edge * mix(vec3(.035,.115,.24),vec3(.88,.65,.33),side);
      #include <opaque_fragment>`);
    };
    coated.set(source,paint);
   }
   o.material=coated.get(source);
  });
 }
 bank(camera:T.PerspectiveCamera,t:number){
  const curve=ease((t-19.5)/1.42)*(1-ease((t-21.2)/1.3));
  const turn=ease((t-22.36)/1.82)*(1-ease((t-24.45)/.61));
  camera.rotateZ(-.124*curve+.081*turn-.093*Math.sin(Math.PI*ease((t-25)/1.25)));
 }
 airCamera(camera:T.PerspectiveCamera,id:AnimaticShot,p:number,t:number){
  const establish=ease((t-LAUNCH_END)/1.25)*(1-ease((t-18.61)/.78));
  const regroup=ease((t-33.48)/1.04)*(1-ease((t-35.1)/1.98));
  const lock=ease((t-RAID_CLOUD_ACCENT)/1.36)*(1-ease((t-27.8)/.71));
  camera.fov-=establish*7.8+regroup*6.4+lock*3;
  let roll=.072*establish-.08*regroup;
  if(id==='descent')roll-=.22*ease(p/.48);
  if(id==='missiles'){
   if(this.reel?.studio?.field){
    // Rise around the lead, keeping its screen anchor under the cut-ins.
    const lift=ease((t-27.47)/.95)*(1-ease((t-28.83)/1.17));
    const orbit=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.16*lift);
    orbit.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(.58,0,-.815),.195*lift));
    camera.fov+=4.3*lift;
    camera.position.y-=5;
    camera.position.applyQuaternion(orbit);
    camera.position.y+=5;
    camera.quaternion.premultiply(orbit);
   }
   const chase=ease((t-SALVO_WIDE)/1.5)*(1-ease((t-SALVO_CHASE)/1.12));
   roll+=-.1*lock+.12*Math.sin(3*p)*ease((t-27.8)/1.2)-chase*.21;
   const recoil=ease((t-SALVO_FIRE+.04)/.08)*(1-ease((t-SALVO_FIRE)/.33));
   camera.fov+=recoil*3;
   if(t>=SALVO_IMPACT&&t<SALVO_RETURN)roll+=.074*Math.cos(7*(t-SALVO_IMPACT));
  }
  camera.rotateZ(roll);
 }
 async warm(scene:SortieAnimatic){
  // Exercise shaders and upload both sets of geometry behind the slate,
  // before starting the audio clock. Every seek restores the full pose.
  for(const t of [24.61,29.4,TITLE_ANCHOR]){
   const {shot,progress}=sortieShot(t);
   if(isAnimaticShot(shot.id))scene.render(shot.id,progress,t);
   await new Promise<void>(r=>requestAnimationFrame(()=>r()));
  }
 }
}
