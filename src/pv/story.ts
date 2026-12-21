import {styleSkip} from '../sortie-skip';
import {campaignRelease,chinese} from '../campaign-release';
import {director,finalCut} from './director';
import {SceneScope} from '../scene-scope';
import {menuPad} from '../lifeline-pad';
import {holdRail} from './rail';
import {prewarmFlightDeck} from '../asset-network';
import {persist,screening,type Save} from '../lifeline-save';
import {PlateReview} from './plate-review';
import {once,byId,en,legacy,studioLines} from './edit';
import {Player} from './player';
export function intro(owner:SceneScope,root:HTMLElement,save:Save,launch:(cut:'deck'|'skip')=>void,fallback:()=>void){
 const scope=new SceneScope(true);owner.own(()=>scope.dispose());
 root.innerHTML='<canvas style="object-fit:contain;background:black"></canvas><button data-back style="top:5%;bottom:auto">SKIP ›</button>';
 const skip=root.querySelector('button')!,canvas=root.querySelector('canvas')!;
 styleSkip(skip,chinese,'Skip prologue');
 let settled=false;
 const painted=campaignRelease||!legacy&&new URL(location.href).searchParams.get('plates')==='1';
 const settle=(success:boolean,skipped=false)=>{
  if(settled||!scope.active)return;settled=true;
  skip.disabled=true;scope.dispose();
  if(success)launch(skipped?'skip':'deck');
  else{root.replaceChildren();fallback()}
 };
 const finish=once(()=>settle(true,true));
 skip.onclick=finish;skip.focus();menuPad(scope,root);
 scope.events(window).addEventListener('keydown',e=>{
  if(!e.repeat&&['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();finish()}
 });
 try{
  let last='',warming=false;
  const play=new Player(scope,canvas,s=>{
   if(!scope.active||last===s.id||canvas.dataset.shot!==s.id)return;
   if(painted&&!warming&&+s.id>=23){
    warming=true;
    prewarmFlightDeck();
   }
   last=s.id;persist({...save,pv:{version:1,shot:last}});
  },()=>{
   if(scope.active)owner.pvRail=holdRail(canvas,play.muted?undefined:play.mix?.launchAir);
   settle(true);
  },()=>settle(false));
  if(campaignRelease?!chinese:new URL(location.href).searchParams.get('lang')==='en')play.subtitles=en;
  if(painted){
   play.subtitles=studioLines(play.subtitles,director?7:0);
   play.picture.review=new PlateReview(id=>play.errors.push(id+' unavailable'));
  }
  if(!campaignRelease&&finalCut&&new URLSearchParams(location.search).get('lang')==='off')play.subtitles=[];
  play.seek(save.pv?.version===1?byId(save.pv.shot)?.start??0:screening?byId('26')!.start:0);
  play.play();
 }catch{settle(false)}
}
