import * as T from 'three';
import {apronZ} from './hangar-transfer';
import {rise} from './departure-time';

import {deckLight} from './departure-light';
import {launchPassage} from './departure-passage';
import {shipyard} from './departure-yard';
import {installElevator,gallery,trackStart} from './departure-gallery';
export {trackStart};
export function launchDeck(scene:T.Scene){
 const stage=new T.Group(),bed=new T.Group(),lane=new T.Group();
 const runway=new T.Group(),ceiling=new T.Group(),port=new T.Group();
 // The launch well has a permanent flush lift. Only the little pad moves.
 bed.name='departure-pad';runway.name='fixed-runway';
 lane.add(runway,port);stage.add(bed,lane,ceiling);scene.add(stage);
 const yard=shipyard(stage);
 lane.position.y=rise;
 const lockPad=installElevator(yard,bed,lane);
 const passage=launchPassage(yard,runway);
 const signal=gallery(yard,lane,port,ceiling);
 const glow=deckLight(stage,ceiling,runway);
 const lamps=scene.children.filter(o=>o instanceof T.PointLight);
 const saved=lamps.map(o=>({power:o.intensity,color:o.color.clone(),p:o.position.clone()}));
 const sky=scene.background,fog=scene.fog;
 const outside=new T.TextureLoader().load(import.meta.env.BASE_URL+'op/sortie/sky-hd.webp');
 outside.colorSpace=T.SRGBColorSpace;
 const blueLight=new T.Color(0x69d9ff);
 const haze=new T.Fog(0xd4eeff,30,108);
 const hot=new T.Color(0xff280e);
 // Observation camera looks through a section of the carrier. Restore only
 // the pieces behind the lens as it enters the well. The pad, far wall and
 // starboard gallery stay in shot throughout, including before SORTIE.
 function cutaway(eye?:T.Vector3,inside=false){
  ceiling.visible=!!eye&&(inside||eye.y<12);
  port.visible=!!eye&&(inside||eye.x>-7);
  runway.visible=!!eye&&(inside||eye.z<trackStart);
 }
 cutaway();
 return {
  update(t:number,height:number,distance:number,red:number,ignition:number,eye:T.Vector3,run=-1,sinceLock=-1){
   cutaway(eye,t>=3.2);
   signal(run);
   const door=passage(run,t,ignition>0);
   glow.update(eye,sinceLock,run,door.glare,door.open);
   bed.position.y=height;
   haze.far=119-door.open*40;
   scene.fog=distance>86?null:distance>0?haze:fog;
   scene.background=distance>0&&outside.image?outside:sky;
   lockPad(T.MathUtils.smootherstep(height,rise-.06,rise));
   lamps.forEach((o,i)=>{
    const a=saved[i];
    o.color.copy(a.color).lerp(hot,red*.98);
    o.intensity=a.power+red*89+ignition*55+door.glare*52;
    const u=T.MathUtils.smootherstep(t,.3,3.4);
    o.position.copy(a.p);o.position.y+=height;o.position.z+=u*(apronZ+2-a.p.z)+distance;
    if(i===0)o.position.x-=red*1.3;
    if(ignition>0)o.color.lerp(blueLight,ignition);
   });
  },
  reset(){
   signal(-2);glow.reset();passage(-1,0,false);lockPad(0);bed.position.y=0;cutaway();scene.background=sky;scene.fog=fog;
   lamps.forEach((o,i)=>{const a=saved[i];o.intensity=a.power;o.color.copy(a.color);o.position.copy(a.p);});
  },
  dispose(){
   glow.dispose();yard.dispose();outside.dispose();
  }
 };
}
