import {deckLiftSound,deckScore} from './departure-sound';
import {liftRiseDuration} from './hangar-lift';
import {audioContext} from './runtime-audio';
import type {SceneScope} from './scene-scope';

const lockAt=-deckScore.lift.ms/1000;

export function prepareArrivalSound(scope:SceneScope,app:HTMLElement){
 const request=new AbortController();
 const clip=fetch(new URL(import.meta.env.BASE_URL+deckLiftSound,location.href),{signal:request.signal})
  .then(response=>response.arrayBuffer()).then(bytes=>request.signal.aborted?null:audioContext().decodeAudioData(bytes))
  .catch(()=>null);
 let source:AudioBufferSourceNode|null=null;
 function stop(){
  request.abort();
  source?.stop();
  source=null;
 }
 scope.own(stop);
 scope.onDeparture(stop);
 scope.events(app.querySelector('#hub-music')!).addEventListener('click',()=>{if(app.dataset.hubMusic==='muted')stop();});
 return {stop,play(startedAt:number){
  void clip.then(buffer=>{
   if(!buffer||request.signal.aborted||document.hidden||app.dataset.hubMusic==='muted')return;
   const ctx=audioContext(),age=(performance.now()-startedAt)/1000;
   if(ctx.state!=='running'||age>=liftRiseDuration)return;
   const node=source=ctx.createBufferSource(),gain=ctx.createGain();
   const offset=lockAt-liftRiseDuration+age;
   const length=Math.min(buffer.duration-offset,liftRiseDuration-age+.36);
   const now=ctx.currentTime;
   node.buffer=buffer;
   gain.gain.setValueAtTime(0,now);
   gain.gain.linearRampToValueAtTime(.23,now+.02);
   gain.gain.setValueAtTime(.23,now+length-.15);
   gain.gain.linearRampToValueAtTime(0,now+length);
   node.connect(gain).connect(ctx.destination);
   node.onended=()=>{if(source===node)source=null;node.disconnect();gain.disconnect();};
   node.start(now,offset,length);
  });
 }};
}
