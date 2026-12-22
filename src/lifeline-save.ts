import {campaignRelease} from './campaign-release';
import {newCampaign,recordMissionResult,snapshot,validateProfile,type Profile} from './campaign-progress';

export const LIFE_KEY='skyfront.campaign.lifeline-review.v1';
export const VALLEY_KEY='skyfront.campaign.lifeline-valley.v2';
export const valleyReview=campaignRelease||typeof location!=='undefined'&&new URL(location.href).searchParams.get('preview')==='lifeline-valley';
export const valleyChinese=valleyReview&&new URL(location.href).searchParams.get('lang')==='zh';
// A fresh director's cut can be played from Title without replacing the earlier review.
const cut=campaignRelease?'clite':valleyReview?new URL(location.href).searchParams.get('cut'):null;
export const radioCut=cut==='clite'||cut==='yard'||cut==='harbor'||cut==='watch'||cut==='radio'||cut==='relay';
const journalSuffix=cut==='clite'?'.clite':cut==='yard'?'.yard':cut==='harbor'?'.harbor':cut==='watch'?'.watch':cut==='relay'?'.relay':radioCut?'.radio':cut==='signal'?'.signal':cut==='bearing'?'.bearing':cut==='dispatch'?'.dispatch':cut==='rescue'?'.rescue':'';
export const PV_KEY='skyfront.campaign.lifeline-pv.v1';
// The runtime preserves the outer URL across story, battle, replay, Hub and SIM.
export const pvReview=campaignRelease||typeof location!=='undefined'&&new URL(location.href).searchParams.get('preview')==='lifeline-pv';
export const TITLE='./sortie.html?mode=game&preview=title&campaignPreview=1';
export const HUB='./hangar.html?campaignPrep=1&life=1&view=operation';
export const FIELD='./game.html?life=1';
export const phases=['arrival','intervention','airlift','hold'] as const;
export type Phase=typeof phases[number];
export type Stats={delivered:number;seconds:number;losses:number;kills:number};
export const emptyStats=():Stats=>({delivered:0,seconds:0,losses:0,kills:0});
export const checkpoint=(phase:Phase='arrival',stats=emptyStats())=>({
 map:1,seed:72011,kit:snapshot(newCampaign()),phase,stats
});
export type Save={version:1;profile:Profile;step:'intro'|'launch'|'field'|'report'|'home';beat:number;pv?:{version:1;shot:string};safe:ReturnType<typeof checkpoint>;report?:Stats};
export const fresh=():Save=>({version:1,profile:newCampaign(),step:'intro',beat:0,safe:checkpoint()});
const natural=(v:number)=>Number.isSafeInteger(v)&&v>=0;
const statsOK=(s:Stats)=>s&&natural(s.delivered)&&natural(s.losses)&&natural(s.kills)&&Number.isFinite(s.seconds)&&s.seconds>=0;
export function decode(raw:string|null):Save|null{
 if(raw===null)return fresh();
 try{
  const s=JSON.parse(raw) as Save,p=validateProfile(s.profile);
  if(s.version!==1||!p||!['intro','launch','field','report','home'].includes(s.step)||!natural(s.beat))return null;
  const cleared=p.completed.includes('lifeline');
  if(cleared!==(s.step==='report'||s.step==='home')||cleared&&(!statsOK(s.report!)||!s.report!.delivered))return null;
  if(!cleared&&JSON.stringify(p)!==JSON.stringify(validateProfile(newCampaign())))return null;
  if(cleared&&(p.rp+p.researched.length!==1||p.frame!=='vanguard'||p.mission!=='wayfarer'))return null;
  const c=s.safe;
  if(c?.map!==1||c.seed!==72011||!phases.includes(c.phase)||!statsOK(c.stats)||c.phase==='hold'&&!c.stats.delivered||
    JSON.stringify(c.kit)!==JSON.stringify(checkpoint().kit))s.safe=checkpoint();
  return {...s,profile:p};
 }catch{return null;}
}
export function victory(save:Save,result:Stats):Save{
 if(save.step!=='field'||save.safe.phase!=='hold'||!statsOK(result)||result.delivered<1)return save;
 const profile=recordMissionResult(save.profile,{mission:'lifeline',next:'wayfarer',era:'part-i',rp:1,
  available:['armor','missileCycle','twin','pierce','engine','aura'],roster:['rocket','aa','repair','helicopter'],qualifications:['field-command']},'success');
 return profile===save.profile?save:{...save,profile,step:'report',report:{...result}};
}
// One document owns unsaved changes until a write succeeds. Never replace an
// unknown version, a reset from another window, or a newer command-room edit.
type Store=Pick<Storage,'getItem'|'setItem'>;
export class Journal{
 private previous:string|null|undefined;
 private pending?:Save;
 constructor(private store:()=>Store=()=>localStorage,private key=LIFE_KEY){}
 read(){
  if(this.pending)return this.pending;
  try{this.previous=this.store().getItem(this.key);return decode(this.previous);}
  catch{return null;}
 }
 write(next:Save){
  this.pending=next;
  return this.retry();
 }
 // Snapshot both the stored and any unsaved state before asking the player.
 // A failed reset must never queue a later destructive retry.
 requestReset(){
  try{
   const db=this.store(),before=db.getItem(this.key),pending=this.pending;
   if(!decode(before))return 'incompatible' as const;
   const initial=JSON.stringify(fresh());
   if(!pending&&(before===null||before===initial))return 'empty' as const;
   return ()=>{
    try{
     if(this.pending!==pending||db.getItem(this.key)!==before)return 'changed' as const;
     db.setItem(this.key,initial);
     this.previous=initial;this.pending=undefined;
     return 'done' as const;
    }catch{return 'unavailable' as const}
   };
  }catch{return 'unavailable' as const}
 }
 retry(){
  if(!this.pending)return true;
  try{
   const db=this.store();
   if(this.previous===undefined||db.getItem(this.key)!==this.previous||!decode(this.previous))return false;
   const raw=JSON.stringify(this.pending);
   db.setItem(this.key,raw);this.previous=raw;this.pending=undefined;return true;
  }catch{return false;}
 }
}
// A separate last-three-shot screening uses the exact release assets and
// a tab-local journal. Neither review mode may change a player's career.
const reprise=campaignRelease&&new URL(location.href).searchParams.get('preview')==='title'&&
 new URL(location.href).searchParams.get('reel')==='lifeline';
export const screening=reprise||!campaignRelease&&pvReview&&new URL(location.href).searchParams.get('cut')==='handoff';
export const CAMPAIGN_JOURNAL='skyfront.campaign.wayfarer.v1';
const journal=reprise?new Journal(()=>sessionStorage,CAMPAIGN_JOURNAL+'.reel'):campaignRelease?new Journal(undefined,CAMPAIGN_JOURNAL):screening?new Journal(()=>sessionStorage,PV_KEY+'.handoff'):
 new Journal(undefined,valleyReview?VALLEY_KEY+journalSuffix:pvReview?PV_KEY:LIFE_KEY);
export const current=()=>journal.read();
export const requestCampaignReset=()=>campaignRelease&&!screening?journal.requestReset():'unavailable' as const;
export function persist(s:Save){
 if(journal.write(s)){document.getElementById('life-unsaved')?.remove();return true;}
 let warning=document.getElementById('life-unsaved');
 if(!warning){
  const button=document.createElement('button');button.id='life-unsaved';
  button.style.cssText='position:fixed;bottom:3%;left:22%;width:56%;z-index:2147483646;background:#70361d;color:white;border:1px solid #ffaf67;padding:10px';
  button.textContent=valleyChinese?'未存档 · 存储不可用或记录已改变，请保留此页。重试':'NOT SAVED · Storage unavailable or changed. Keep this tab open. RETRY';
  button.onclick=()=>{if(journal.retry())button.remove();};
  document.documentElement.append(button);
 }
 return false;
}
