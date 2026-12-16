import {startLab} from './transport';
import {Reel} from './reel';
import {Take} from './take-base';
import {WindCast} from './wind-cast';
import {PortraitCast} from './portrait-cast';
import {U4} from './current';
const cut=new URLSearchParams(location.search).get('cut');
const legacy=cut==='u1'||cut==='u2';
const latest=!legacy&&cut!=='u3';
const focus=latest&&cut!=='u4';
const badge=document.querySelector('#slate small');
if(badge&&!focus)badge.textContent=badge.textContent!.replace('U4.1',cut!.toUpperCase());
class EarlierBreeze extends Take{
 override readonly castId=legacy?'v2-breeze':'v2-breeze-u3';
 override cast(a:HTMLCanvasElement,b:HTMLCanvasElement){
  if(legacy)return [new WindCast(a,false,cut==='u1'),new WindCast(b,true,cut==='u1')];
  return [new PortraitCast(a,false,false),new PortraitCast(b,true,false)]
 }
}
startLab(new Reel(latest?new U4(focus):new EarlierBreeze()));