import type {Card} from './army';
import {newAIStats} from './ground-command';
export type Side='blue'|'orange';
export type Role=Card['id'];
export type RoleStats={built:number;dispatch:number;freshDrop:number;transfer:number;loaded:number;lost:number;cargoLost:number;support:number;damage:number;airDamage:number;hq:number;kills:number;healing:number;captures:number;repairCaptures:number};
const roles:Role[]=['infantry','tank','artillery','aa','repair','helicopter','rocket','heavyTank'];
const empty=():RoleStats=>({built:0,dispatch:0,freshDrop:0,transfer:0,loaded:0,lost:0,cargoLost:0,support:0,damage:0,airDamage:0,hq:0,kills:0,healing:0,captures:0,repairCaptures:0});
const ledger=()=>Object.fromEntries(roles.map(r=>[r,empty()])) as Record<Role,RoleStats>;
type Sample={t:number;blue:number;orange:number;posts:('blue'|'orange'|'neutral')[]};
export class BattleReport{
 sides={blue:ledger(),orange:ledger()};ai={blue:newAIStats(),orange:newAIStats()};timeline:Sample[]=[];private next=0;
 reset(){this.sides={blue:ledger(),orange:ledger()};this.ai={blue:newAIStats(),orange:newAIStats()};this.timeline=[];this.next=0;}
 add(side:Side,role:Role,key:keyof RoleStats,n=1){if(Number.isFinite(n)&&n>0)this.sides[side][role][key]+=n;}
 hit(side:Side,role:Role|undefined,before:number,after:number,shieldBefore=0,shieldAfter=0,air=false,unit=true){
  if(!role)return;const actual=Math.max(0,before-Math.max(0,after))+Math.max(0,shieldBefore-shieldAfter);
  this.add(side,role,'damage',actual);if(air)this.add(side,role,'airDamage',actual);if(unit&&before>0&&after<=0)this.add(side,role,'kills');
 }
 sample(t:number,blue:number,orange:number,posts:Sample['posts'],final=false){
  if(!final&&t+1e-6<this.next)return;
  const point={t,blue,orange,posts:[...posts]};if(this.timeline.at(-1)?.t===t)this.timeline[this.timeline.length-1]=point;else this.timeline.push(point);
  this.next=(Math.floor((t+1e-6)/15)+1)*15;
 }
 snapshot(){return {sides:structuredClone(this.sides),ai:structuredClone(this.ai),timeline:this.timeline.map(s=>({...s,posts:[...s.posts]}))};}
}
const labels:Record<Role,string>={infantry:'INF',tank:'TNK',artillery:'ART',aa:'AA',repair:'REP',helicopter:'HEL',rocket:'RKT',heavyTank:'HTK'};
const num=(n:number)=>Math.round(n);
export function reportMarkup(report:BattleReport,blue:readonly Card[],orange:readonly Card[]){
 const rows=(side:Side,cards:readonly Card[])=>cards.map(c=>{const s=report.sides[side][c.id];return '<tr><th scope="row">'+labels[c.id]+'</th><td>'+s.built+'</td><td>'+s.dispatch+'</td><td>'+s.freshDrop+'+'+s.transfer+'</td><td>'+s.support+'</td><td>'+num(s.damage)+'</td><td>'+num(s.airDamage)+'</td><td>'+num(s.hq)+'</td><td>'+s.kills+'</td><td>'+num(s.healing)+'</td><td>'+s.lost+'+'+s.cargoLost+'</td></tr>';}).join('');
 const samples=report.timeline,end=Math.max(1,samples.at(-1)?.t??0),x=(t:number)=>32+272*t/end,y=(hp:number)=>12+80*(1-Math.max(0,Math.min(800,hp))/800);
 const line=(side:Side)=>samples.map(s=>x(s.t).toFixed(2)+','+y(s[side]).toFixed(2)).join(' ');
 const colors={blue:'#54b9f4',orange:'#f3a04b',neutral:'#65727e'};
 const bands=samples.slice(0,-1).map((s,i)=>s.posts.map((p,j)=>'<rect x="'+x(s.t)+'" y="'+(111+j*10)+'" width="'+Math.max(0,x(samples[i+1].t)-x(s.t))+'" height="7" fill="'+colors[p]+'"/>').join('')).join('');
 const chart='<svg viewBox="0 0 320 154" role="img" aria-label="HQ health and A B C ownership, sampled every 15 seconds"><g fill="#c0ccd5" font-size="8"><text x="3" y="15">800</text><text x="14" y="94">0</text><text x="18" y="117">A</text><text x="18" y="127">B</text><text x="18" y="137">C</text><text x="32" y="151">0:00</text><text x="304" y="151" text-anchor="end">'+Math.floor(end/60)+':'+String(Math.floor(end%60)).padStart(2,'0')+'</text></g><path d="M32 12H304M32 52H304M32 92H304" stroke="#596674" stroke-width=".6" fill="none"/><polyline points="'+line('blue')+'" fill="none" stroke="'+colors.blue+'" stroke-width="2"/><polyline points="'+line('orange')+'" fill="none" stroke="'+colors.orange+'" stroke-width="2"/>'+bands+'</svg>';
 const table=(side:Side,cards:readonly Card[])=>'<section class="report-team" data-side="'+side+'"><h4>'+(side==='blue'?'YOUR ARMY':'RIVAL ARMY')+' · INF / RKT CAPTURES '+report.sides[side].infantry.captures+' / '+report.sides[side].rocket.captures+'</h4><div class="report-scroll"><table><thead><tr><th>ROLE</th><th>BUILT</th><th>GROUND*</th><th>DROP F+T</th><th>SUPPORT</th><th>DMG</th><th>AA DMG</th><th>HQ</th><th>KO</th><th>HEAL</th><th>LOSS F+C</th></tr></thead><tbody>'+rows(side,cards)+'</tbody></table></div></section>';
 return '<section class="report-trend"><h4>BATTLE FLOW · HQ / OUTPOSTS</h4><div class="report-legend"><span>BLUE</span><span>ORANGE</span><small>15s samples · gray = neutral</small></div>'+chart+'</section>'+table('blue',blue)+table('orange',orange)+'<p class="report-note">*GROUND = automatic dispatch, including helicopters. DROP = fresh + transferred; SUPPORT = dispatches assigned to airlift plan (not confirmed arrivals). DMG = effective HP + shield damage, AA subset; HQ separate. KO = unit kills, not heroes; HEAL = actual repair vehicle HP restored. LOSS = field + cargo.</p>';
}
