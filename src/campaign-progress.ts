import {heroDeckForFrame,type UpgradeId,type HeroFrame} from './hero';

export const CAMPAIGN_SAVE_KEY='skyfront.campaign.v1';
export const CAMPAIGN_REVIEW_KEY='skyfront.campaign.prep-review.v1';
export const CAMPAIGN_REVIEW_LAUNCH='skyfront.campaign.prep-launch.v1';
export type Era='part-i'|'part-ii';
export type System='firecontrol'|'avionics'|'protection'|'special';
export type UnitId='infantry'|'tank'|'rocket'|'artillery'|'aa'|'repair'|'helicopter'|'heavyTank';
export const MODULES=[
 {id:'twin',system:'firecontrol',cost:1},{id:'pierce',system:'firecontrol',cost:1},
 {id:'engine',system:'avionics',cost:1},{id:'missileCycle',system:'avionics',cost:1},
 {id:'armor',system:'protection',cost:1},{id:'aura',system:'protection',cost:1},
 {id:'repair',system:'special',cost:2},{id:'reinforce',system:'special',cost:2},
] as const satisfies readonly {id:UpgradeId;system:System;cost:number}[];
export const SYSTEMS:readonly System[]=['firecontrol','avionics','protection','special'];
export const UNITS:readonly UnitId[]=['infantry','tank','rocket','artillery','aa','repair','helicopter','heavyTank'];
export type Profile={schema:1;era:Era;mission:string;completed:string[];rp:number;researched:UpgradeId[];available:UpgradeId[];frame:HeroFrame;equipped:Partial<Record<System,UpgradeId>>;qualifications:string[];roster:UnitId[];lineup:UnitId[]};
export function newCampaign():Profile{return {schema:1,era:'part-i',mission:'lifeline',completed:[],rp:0,researched:[],available:[],frame:'vanguard',equipped:{},qualifications:['ace'],roster:['infantry','tank'],lineup:['infantry','tank']};}
// Non-canon, non-rewarded review sample. Never persisted under the real profile key.
export function newReview():Profile{return {...newCampaign(),rp:3,available:MODULES.filter(m=>m.system!=='special').map(m=>m.id),roster:['infantry','tank','rocket','aa','repair','helicopter'],lineup:['infantry','tank','rocket','aa','repair']};}
const unique=<T>(list:readonly T[])=>[...new Set(list)];
const list=(v:unknown):string[]=>Array.isArray(v)?unique(v.filter((s):s is string=>typeof s==='string')):[];
const moduleIds=MODULES.map(m=>m.id) as readonly UpgradeId[];
const isModule=(s:string):s is UpgradeId=>moduleIds.includes(s as UpgradeId);
const isUnit=(s:string):s is UnitId=>UNITS.includes(s as UnitId);
const compatible=(frame:HeroFrame,id:UpgradeId)=>heroDeckForFrame(frame).some(m=>m.id===id);
export function validateProfile(input:unknown):Profile|null{
 if(!input||typeof input!=='object')return null;
 const p=input as Partial<Profile>;
 if(p.schema!==1||(p.era!=='part-i'&&p.era!=='part-ii')||!Number.isSafeInteger(p.rp)||(p.rp??-1)<0||typeof p.mission!=='string'||!p.mission||!['vanguard','bastion'].includes(p.frame??''))return null;
 const available=list(p.available).filter(isModule),researched=list(p.researched).filter(isModule).filter(m=>available.includes(m)),roster=list(p.roster).filter(isUnit);
 const lineup=list(p.lineup).filter(isUnit).filter(u=>roster.includes(u)).slice(0,5);
 if(!lineup.includes('infantry'))return null;
 const equipped:Profile['equipped']={};
 for(const s of SYSTEMS){const id=p.equipped?.[s];if(id&&researched.includes(id)&&MODULES.some(m=>m.id===id&&m.system===s)&&compatible(p.frame!,id))equipped[s]=id;}
 return {schema:1,era:p.era,mission:p.mission,completed:list(p.completed),rp:p.rp!,available,researched,frame:p.frame!,equipped,qualifications:list(p.qualifications),roster,lineup};
}
export function research(p:Profile,id:UpgradeId):Profile{
 const m=MODULES.find(m=>m.id===id);if(!m||!p.available.includes(id)||p.researched.includes(id)||!compatible(p.frame,id)||p.rp<m.cost)return p;
 return {...p,rp:p.rp-m.cost,researched:[...p.researched,id]};
}
export function equip(p:Profile,system:System,id:UpgradeId|null):Profile{
 if(id!==null&&(!p.researched.includes(id)||!compatible(p.frame,id)||!MODULES.some(m=>m.system===system&&m.id===id)))return p;
 const equipped={...p.equipped};if(id===null)delete equipped[system];else equipped[system]=id;
 return {...p,equipped};
}
export function setLineup(p:Profile,units:readonly UnitId[]):Profile{
 if(!units.length||units.length>5||unique(units).length!==units.length||!units.includes('infantry')||units.some(u=>!p.roster.includes(u)))return p;
 return {...p,lineup:[...units]};
}
export type MissionReward={mission:string;next:string;era:Era;rp:number;available?:UpgradeId[];qualifications?:string[];roster?:UnitId[]};
// Invoke only on authoritative, confirmed mission success; never on SIM or F0.
export function recordMissionResult(p:Profile,reward:MissionReward,outcome:'success'|'failure'|'abort'|'replay'):Profile{
 if(outcome!=='success'||p.mission!==reward.mission||p.completed.includes(reward.mission)||!Number.isSafeInteger(reward.rp)||reward.rp<0||p.era==='part-ii'&&reward.era==='part-i')return p;
 return {...p,mission:reward.next,era:reward.era,completed:[...p.completed,reward.mission],rp:p.rp+reward.rp,available:unique([...p.available,...reward.available??[]]),qualifications:unique([...p.qualifications,...reward.qualifications??[]]),roster:unique([...p.roster,...reward.roster??[]])};
}
type Store=Pick<Storage,'getItem'|'setItem'>;
export function loadProfile(store:Store|undefined,key:string,initial:()=>Profile):Profile{
 try{return validateProfile(JSON.parse(store?.getItem(key)??'null'))??initial();}catch{return initial();}
}
export function writeProfile(store:Store|undefined,key:string,p:Profile){try{if(!store)return false;store.setItem(key,JSON.stringify(p));return true;}catch{return false;}}
let reviewMemory:Profile|undefined;
export function readReview(){let store:Storage|undefined;try{store=localStorage;}catch{}return reviewMemory??loadProfile(store,CAMPAIGN_REVIEW_KEY,newReview);}
export function saveReview(p:Profile){reviewMemory=p;let store:Storage|undefined;try{store=localStorage;}catch{}return writeProfile(store,CAMPAIGN_REVIEW_KEY,p);}
export type SortieSnapshot={schema:1;era:Era;mission:string;frame:HeroFrame;modules:UpgradeId[];lineup:UnitId[]};
export function snapshot(p:Profile):SortieSnapshot{return {schema:1,era:p.era,mission:p.mission,frame:p.frame,modules:SYSTEMS.flatMap(s=>p.equipped[s]?[p.equipped[s]!]:[]),lineup:[...p.lineup]};}
let currentLaunch:SortieSnapshot|undefined;
export function prepareReviewLaunch(p:Profile){currentLaunch=snapshot(p);try{sessionStorage.setItem(CAMPAIGN_REVIEW_LAUNCH,JSON.stringify(currentLaunch));}catch{}return currentLaunch;}
export function readReviewLaunch():SortieSnapshot|null{
 if(currentLaunch)return currentLaunch;
 try{
  const s=JSON.parse(sessionStorage.getItem(CAMPAIGN_REVIEW_LAUNCH)??'null') as SortieSnapshot|null;
  if(!s||s.schema!==1||s.frame!=='vanguard'||s.era!=='part-i'||s.mission!=='lifeline'||!Array.isArray(s.modules)||!Array.isArray(s.lineup))return null;
  const allowed=s.modules.every(id=>MODULES.some(m=>m.id===id&&m.system!=='special')&&compatible(s.frame,id));
  const systems=s.modules.map(id=>MODULES.find(m=>m.id===id)?.system);
  if(!allowed||unique(systems).length!==systems.length||s.lineup.length!==5||unique(s.lineup).length!==5||!s.lineup.includes('infantry')||s.lineup.some(id=>!newReview().roster.includes(id)))return null;
  return s;
 }catch{return null;}
}
