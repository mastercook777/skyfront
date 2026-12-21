import {BattlePreviewAudio} from './battle-sortie-audio';
import {attackOffset} from './departure-sound';
import {flightCloudSheet} from './sortie-flight';
import {ease} from './departure-time';
import {audioContext} from './runtime-audio';

// One owner at a time. The Hub passes this object to the battle scope
// before disposal, so the launcher and descent never compete for the song.
export class DepartureLink{
 private audio:BattlePreviewAudio;
 private bank?:HTMLCanvasElement;
 // A single windward cloud sheet, carried across the two cameras. Leave
 // clear sky above the bank. Never flash a full-screen white layer.
 drawCloud(canvas:HTMLCanvasElement,dt:number){
  const show=dt>-.58&&dt<1.06&&!this.skipped;
  canvas.hidden=!show;
  if(!show)return;
  const c=canvas.getContext('2d');if(!c)return;
  const bank=this.bank??=flightCloudSheet(83,384,128);
  c.save();c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
  c.clearRect(0,0,1280,720);
  const a=ease(dt,-.58,-.06)*(1-ease(dt,.18,1.06));
  const rise=330*ease(dt,-.56,.46);
  for(const side of [-1,1]){
   c.save();c.translate(640,0);c.scale(side,1);
   c.globalAlpha=a*.75;
   c.drawImage(bank,-206+290*dt,388-rise+side*68,1210,504);
   c.globalAlpha=a*.56;
   c.drawImage(bank,-565+420*dt,562-1.54*rise-side*38,1560,680);
   c.restore();
  }
  c.restore();
 }
 // Seed three depths from the same bank as the last real flight frame.
 // Only transform and opacity animate while the scene thread is busy.
 passage(still:HTMLCanvasElement){
  const stage=document.createElement('div');
  stage.className='sky-passage';stage.append(still);
  const bank=this.bank??=flightCloudSheet(83,384,128);
  for(let i=0;i<3;i++){
   const layer=document.createElement('canvas');layer.width=896;layer.height=448;
   const c=layer.getContext('2d');if(!c)continue;
   if(i%2)c.setTransform(-1,0,0,1,896,0);
   c.drawImage(bank,-270+i*64,-116+i*33,1330,676);
   c.globalAlpha=.76;c.drawImage(bank,72-i*110,-40,1250,539);
   // The moving banks enter from below. Feather the cropped edges
   // before transfer so the compositor only needs transforms and opacity.
   c.resetTransform();c.globalAlpha=1;c.globalCompositeOperation='destination-in';
   for(const g of [c.createLinearGradient(0,0,0,448),c.createLinearGradient(0,0,896,0)]){
    g.addColorStop(0,'transparent');g.addColorStop(.14,'black');
    g.addColorStop(.86,'black');g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(0,0,896,448);
   }
   stage.append(layer);
  }
  return stage;
 }
 visibility(visible:boolean){void this.audio.visibility(visible);}
 private buffer:AudioBuffer|null=null;
 private zero=0;
 private lead=0;
 private armed=false;
 private closed=false;
 harborMusic?:import('./breakwater/music').HarborMusic;
 launchHarbor(music:import('./breakwater/music').HarborMusic){
  this.harborMusic=music;
  music.launch(this.zero+this.release);
 }
 ground?:import('./departure-ground').GroundPixels;
 skipped=false;
 constructor(private release:number,track:Promise<AudioBuffer|null>|undefined,muted:boolean,readonly frame:'vanguard'|'bastion'='vanguard',inPoint=0){
  this.audio=new BattlePreviewAudio(release+180,release);
  this.audio.setMix(0,muted?0:.64);
  try{this.zero=audioContext().currentTime-inPoint;}catch{return;}
  void track?.then(b=>{
   if(!b||this.closed)return;
   this.buffer=b;this.lead=attackOffset(b.getChannelData(0),b.sampleRate);
   this.cue();
  });
 }
 cue(){
  if(!this.buffer||this.armed||this.closed)return;
  const elapsed=audioContext().currentTime-this.zero;
  // Schedule just ahead of the attack. Early skips need no pending loop.
  if(!this.skipped&&elapsed<this.release-.75)return;
  this.audio.use(this.buffer);
  const t=elapsed+this.lead;
  this.audio.playAt(this.skipped?Math.max(this.release,t):t,true);
  this.armed=true;
 }
 skip(){
  if(this.skipped)return;
  this.skipped=true;
  this.harborMusic?.skip();
  // A source already audible at release keeps its exact sample position.
  if(this.armed&&this.audio.time<this.release)this.armed=false;
  this.cue();
 }
 mix(level:number){this.audio.setMix(0,level);}
 fade(){
  if(this.closed)return;
  this.harborMusic?.close();this.harborMusic=undefined;
  this.closed=true;this.bank=undefined;this.audio.retire();this.audio.dispose();this.buffer=null;
 }
 dispose(){
  if(this.closed)return;
  this.harborMusic?.close();this.harborMusic=undefined;
  this.closed=true;this.bank=undefined;this.audio.dispose();this.buffer=null;
 }
}
