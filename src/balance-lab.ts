// Isolated, fixed-step combat benchmark. No game state, storage, map AI or
// renderer is mounted; Combat, actual missile impact, melee and Hero upgrades
// are shared with the live game. The only synthetic state is fixed positions.
import * as T from 'three';
import {Combat,type Enemy} from './combat';
import {unitCatalog,type Card} from './army';
import {Hero,heroDeck,bastionHeroDeck,type UpgradeId,type HeroFrame} from './hero';
import {applyArmorUpgrade} from './match';
import {defaults,PILOT_TICK} from './sim';
import {navigator} from './map';
import {isAir} from './air';
import {FullSalvoWeapon} from './bastion/full-salvo';
import {LOCK_RANGE} from './special-weapon';

export type Frame=HeroFrame;
export type FireMode='normal'|'special'|'combined'|'idle';
export type CombatBuild={frame:Frame;upgrades:UpgradeId[];mode:FireMode};
export type BalanceScenario={left:CombatBuild;right:CombatBuild;target:'hero'|Card['id'];count:number;distance:number;seconds:number};
export type BalancePoint={t:number;left:number;right:number};
export type BalanceResult={scenario:BalanceScenario;seconds:number;winner:'left'|'right'|'draw'|'timeout';leftStart:number;rightStart:number;leftHP:number;rightHP:number;leftCasts:number;rightCasts:number;leftShots:number;rightShots:number;points:BalancePoint[];targets:{start:number;hp:number;fallen:number|null}[]};
export const frameName=(f:Frame)=>f==='bastion'?'Bastion':'Vanguard';
export const directUpgrades=new Set<UpgradeId>(['armor','twin','pierce','missiles','missileCycle','repair','gatlingBoost','gatlingSpinup','salvoReload']);
export const buildDeck=(f:Frame)=>f==='bastion'?bastionHeroDeck:heroDeck;
const fresh=(frame:Frame,mode:FireMode='normal',upgrades:UpgradeId[]=[]):CombatBuild=>({frame,mode,upgrades});
export function baseScenario():BalanceScenario{return {left:fresh('bastion'),right:fresh('vanguard'),target:'hero',count:1,distance:10,seconds:12};}
export function normalizeScenario(input:BalanceScenario):BalanceScenario{
 const build=(b:CombatBuild):CombatBuild=>{
  const frame=b.frame==='bastion'?'bastion':'vanguard';
  const allowed=buildDeck(frame).map(c=>c.id);
  // Only one active card may be in a production build.
  let active=false;const upgrades=[...new Set(b.upgrades)].filter(id=>{if(!allowed.includes(id))return false;const card=buildDeck(frame).find(c=>c.id===id)!;if(card.kind==='active'){if(active)return false;active=true}return true}).slice(0,5);
  return {frame,mode:(['normal','special','combined','idle'] as const).includes(b.mode)?b.mode:'normal',upgrades};
 };
 const bound=(x:number,lo:number,hi:number,fallback:number)=>Number.isFinite(x)?Math.max(lo,Math.min(hi,x)):fallback;
 const target=input.target==='hero'||unitCatalog.some(c=>c.id===input.target)?input.target:'hero';
 return {left:build(input.left),right:build(input.right),target,count:target==='hero'?1:Math.round(bound(input.count,1,8,1)),distance:bound(input.distance,2,30,10),seconds:bound(input.seconds,3,30,12)};
}
const getHP=(c:Combat)=>c.hp;
function targetHero(c:Combat,z:number):NonNullable<Combat['rival']>{
 const root=new T.Group();root.position.set(0,0,z);
 return {root,ground:true,form:1,hero:{},get hp(){return getHP(c)},set hp(h:number){c.hp=h}} as unknown as NonNullable<Combat['rival']>;
}
function dummy(card:Card,x:number,z:number):Enemy{
 const root=new T.Group();root.position.set(x,isAir(card.id)?5:0,z);
 // Real card, health, allegiance and target presence; no graphical unit asset.
 return {root,card,hp:card.hp,shield:0,fall:0,shieldTime:0,homeX:x,homeZ:z,phase:0,cd:0,lane:0,assault:false,bar:new T.Mesh(),heading:0,nav:navigator()};
}
type Side={c:Combat;hero:Hero;build:CombatBuild;pos:number;heading:number;full:FullSalvoWeapon;casts:number;shots:number;lastCast:number;start:number};
function side(build:CombatBuild,pos:number,heading:number):Side{
 const c=new Combat(new T.Scene(),undefined,build.frame),hero=new Hero(()=>0,buildDeck(build.frame));
 hero.chosen=buildDeck(build.frame).filter(u=>build.upgrades.includes(u.id));hero.active=hero.chosen.find(u=>u.kind==='active')??null;
 c.heroGatling=c.rangedOnly=build.frame==='bastion';
 if(hero.has('armor')){const h=applyArmorUpgrade(c.hp,c.maxHp);c.hp=h.hp;c.maxHp=h.maxHp}
 const full=new FullSalvoWeapon(()=>c.hp>0,()=>{},()=>hero.bastionAimScale);
 return {c,hero,build,pos,heading,full,casts:0,shots:0,lastCast:-Infinity,start:c.hp};
}
function candidates(s:Side){
 const {c,pos}=s;
 return [...c.enemies,...(c.rival?[c.rival]:[])].filter(e=>e.hp>0&&Math.hypot(e.root.position.x,e.root.position.z-pos)<LOCK_RANGE)
 .sort((a,b)=>Math.hypot(a.root.position.x,a.root.position.z-pos)-Math.hypot(b.root.position.x,b.root.position.z-pos));
}
function startCast(s:Side,t:number){
 if(s.c.hp<=0||s.build.mode==='normal'||s.build.mode==='idle'||s.build.mode==='special'&&s.casts>0)return;
 const bastion=s.build.frame==='bastion',cd=bastion?s.hero.bastionSalvoInterval:s.hero.missileInterval;
 if(t-s.lastCast+1e-8<cd)return;
 if(bastion){
  if(!s.full.press())return;s.full.aim(s.heading);s.full.release();s.c.beginBastionSalvo();
 }else{
  const targets=candidates(s).slice(0,s.hero.missileProfile.targets);if(!targets.length)return;
  const origin=()=>new T.Vector3(0,2,s.pos);
  s.c.salvo(origin(),s.heading,targets,origin,s.hero.missileProfile);
 }
 s.casts++;s.lastCast=t;
}
function attack(s:Side){
 const {c,hero,build,pos,full}=s,firing=full.active,evt=full.advance(PILOT_TICK);
 const regular=build.mode==='normal'||build.mode==='combined';
 c.bastionOverride=firing;
 if(regular)c.update(PILOT_TICK,0,pos,true,defaults.damage,defaults.range,[],hero.has('twin'),undefined,undefined,hero.has('pierce'),true,hero);
 else {c.heroShots=[];c.fx.update(PILOT_TICK)}
 s.shots+=c.heroShots.length;
 return (aliveAtSector:boolean)=>{
  // Like the live loop, regular fire and missile arrivals commit first, then
  // the braced sector tick and shoulder rack launches are applied.
  if(!firing||!aliveAtSector)return;
  c.bastionAreaDamage({x:0,z:pos},s.heading,evt.damageTicks,defaults.damage);
  for(const wave of evt.waves)c.bastionWave({x:0,z:pos},s.heading,wave,[new T.Vector3(-.6,2,pos),new T.Vector3(.6,2,pos)]);
 };
}
function repair(s:Side,t:number,last:number){
 // Explicit auto-cast policy matching the AI's self-repair threshold.
 if(s.build.mode!=='idle'&&s.hero.has('repair')&&s.c.hp>0&&s.c.hp<s.c.maxHp-25&&t-last>=20){
  s.c.hp=Math.min(s.c.maxHp,s.c.hp+30);return t;
 }
 return last;
}
const round=(n:number)=>+n.toFixed(4);
export function runBalance(input:BalanceScenario):BalanceResult{
 const scenario=normalizeScenario(input),{distance,count,seconds}=scenario,left=side(scenario.left,0,0),right=side(scenario.right,distance,Math.PI),isDuel=scenario.target==='hero';
 const targets:Enemy[]=[];
 if(isDuel){left.c.rival=targetHero(right.c,distance);right.c.rival=targetHero(left.c,0)}
 else{
  const card=unitCatalog.find(c=>c.id===scenario.target)!;
  // Equal radius fan across ±30°; each target has identical distance.
  for(let i=0;i<count;i++){const angle=count===1?0:(i/(count-1)-.5)*Math.PI/3;targets.push(dummy(card,Math.sin(angle)*distance,Math.cos(angle)*distance))}
  left.c.enemies=[...targets];
 }
 const targetHP=()=>isDuel?right.c.hp:targets.reduce((sum,e)=>sum+Math.max(0,e.hp),0);
 const leftStart=left.start,rightStart=targetHP(),points:BalancePoint[]=[{t:0,left:leftStart,right:rightStart}];
 const fallen:(number|null)[]=targets.map(()=>null);
 let end=0,lastL=-Infinity,lastR=-Infinity;
 try{
  for(let tick=1;tick<=Math.round(seconds/PILOT_TICK);tick++){
   const t=(tick-1)*PILOT_TICK;end=tick*PILOT_TICK;
   startCast(left,t);if(isDuel)startCast(right,t);
   left.c.beginExchange();if(isDuel)right.c.beginExchange();
   const applyLeft=attack(left),applyRight=isDuel?attack(right):(_alive:boolean)=>{};
   left.c.resolveExchange();if(isDuel)right.c.resolveExchange();
   const leftAlive=left.c.hp>0,rightAlive=right.c.hp>0;applyLeft(leftAlive);applyRight(rightAlive);
   lastL=repair(left,end,lastL);if(isDuel)lastR=repair(right,end,lastR);
   targets.forEach((e,i)=>{if(e.hp<=0&&fallen[i]===null)fallen[i]=round(end)});
   const dead=left.c.hp<=0||targetHP()<=0;
   if(dead||tick%6===0||tick===Math.round(seconds/PILOT_TICK))points.push({t:round(end),left:round(left.c.hp),right:round(targetHP())});
   if(dead)break;
  }
  const leftHP=round(left.c.hp),rightHP=round(targetHP());
  return {scenario,seconds:round(end),winner:leftHP<=0&&rightHP<=0?'draw':leftHP<=0?'right':rightHP<=0?'left':'timeout',leftStart,rightStart,leftHP,rightHP,leftCasts:left.casts,rightCasts:isDuel?right.casts:0,leftShots:left.shots,rightShots:isDuel?right.shots:0,points,targets:targets.map((e,i)=>({start:e.card.hp,hp:round(Math.max(0,e.hp)),fallen:fallen[i]}))};
 }finally{left.c.clear();right.c.clear()}
}
export const presets=[
 {label:'基础 · 10m 对射',scenario:()=>baseScenario()},
 {label:'近战 · 3m 对射',scenario:()=>({...baseScenario(),distance:3})},
 {label:'双方完整火力',scenario:()=>({...baseScenario(),left:fresh('bastion','combined'),right:fresh('vanguard','combined')})},
 {label:'全弹 vs 满血 Vanguard',scenario:()=>({...baseScenario(),seconds:4,left:fresh('bastion','special'),right:fresh('vanguard','idle')})},
 {label:'全弹 vs 6 队步兵',scenario:()=>({...baseScenario(),target:'infantry' as const,count:6,seconds:4,left:fresh('bastion','special')})},
 {label:'全弹 vs 6 辆坦克',scenario:()=>({...baseScenario(),target:'tank' as const,count:6,seconds:4,left:fresh('bastion','special')})},
 {label:'双炮 + 扩展导弹构筑',scenario:()=>({...baseScenario(),left:fresh('bastion','combined',['armor','repair']),right:fresh('vanguard','combined',['armor','twin','missiles','missileCycle','repair','gatlingBoost','gatlingSpinup','salvoReload'])})}
];
export function baselineMatrix(){
 return unitCatalog.map(card=>{
  const basic=(frame:Frame,mode:FireMode,count=1)=>runBalance({...baseScenario(),left:fresh(frame,mode),target:card.id,count,seconds:mode==='special'?4:12});
  return {card,vg:basic('vanguard','normal'),ba:basic('bastion','normal'),vgSkill:basic('vanguard','special',6),baSkill:basic('bastion','special',6)};
 });
}
