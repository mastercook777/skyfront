import type {Stats} from './lifeline-save';
import {icon} from './red-span/insignia';

const support=[
 ['rocket','Rocket INF','火箭兵'],['aa','Anti-air','防空车'],
 ['repair','Repair','维修车'],['helicopter','Helicopter','直升机']
] as const;

export function flightReport(stats:Stats,replay:boolean,zh:boolean){
 const tr=(en:string,cn:string)=>zh?cn:en;
 const time=Math.floor(stats.seconds/60)+':'+String(Math.floor(stats.seconds%60)).padStart(2,'0');
 const roster=support.map(([id,en,cn])=>`<li><img alt="" src="./ui/clite/${id}.webp">${tr(en,cn)}</li>`).join('');
 return `<article id="life-report" aria-labelledby="flight-result">
  <div class="sortie-art" aria-hidden="true"><div class="pilot-id"><b>ASH</b><span>AF-01 &nbsp; / &nbsp; VANGUARD</span></div></div>
  <div class="flight-summary">
   <div class="op-number"><span>${tr('MISSION 01','任务 01')}</span> ${tr('LIFELINE','生命线')} <i>072 &nbsp; // &nbsp; WAYFARER</i></div>
   <h1 id="flight-result">${tr('Route restored','生命线恢复')}</h1>
   <p>${tr('The first convoy is across Red Span.','第一支补给车队已通过红桥。')}</p>
   <dl>
    <div><dt>${icon('person')}${tr('Rescued','救援人数')}</dt><dd>${stats.delivered}</dd></div>
    <div><dt>${icon('attack')}${tr('Kills','击破数')}</dt><dd>${stats.kills}</dd></div>
    <div><dt><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><path d="M12 5v7l5 3"/></svg>${tr('Field time','战斗时间')}</dt><dd>${time}</dd></div>
   </dl>
   ${replay?`<div class="replay-record">${tr('Mission replay','任务回放')}<p>${tr('Equipment and research points unchanged.','现有装备和研究点数保持不变。')}</p></div>`:
   `<div class="support-head">${tr('Field command unlocked','战地指挥已解锁')}<b>${tr('First clear','首次通关')} &nbsp;+1 RP</b></div>
    <ul>${roster}</ul>`}
   <button class="mission-action" data-back>${tr('Return to Wayfarer','返回远行者号')}</button>
  </div>
 </article>`;
}
