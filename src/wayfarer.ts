import {chinese} from './campaign-release';
import {current,persist,FIELD,TITLE} from './lifeline-save';
import {MODULES,equip,research,setLineup,type UnitId,type Profile} from './campaign-progress';
import {heroDeckForFrame,type UpgradeId} from './hero';
import {unitCatalog} from './army';
import type {HubMode} from './hangar-modes';
import type {SceneScope} from './scene-scope';
import {transitionTo} from './scene-transit';
import './wayfarer.css';

const t=(en:string,zh:string)=>chinese?zh:en;
const systems={
 protection:t('Protection','防护'),firecontrol:t('Fire control','火控'),avionics:t('Avionics','航电'),special:''
};
const label:Partial<Record<UpgradeId,[string,string,string]>>={
 armor:['重型装甲','最大耐久 +25，恢复 25 耐久',t('Chest plating','胸甲')],
 aura:['指挥链路','12 米内友军攻击速度 +15%',t('Head sensors','头部传感器')],
 engine:['超频引擎','飞行速度 +20%',t('Wing assembly','翼组')],
 missileCycle:['快速装填','导弹装填时间从 6 秒缩短至 4 秒',t('Shoulder racks','肩部挂架')],
 twin:['双联机炮','追加一发伤害为 60% 的炮弹',t('Weapon mount','武器挂架')],
 pierce:['穿甲弹','对敌方坦克伤害 +30%',t('Rifle','步枪')]
};
const card=(id:UpgradeId)=>heroDeckForFrame('vanguard').find(c=>c.id===id)!;
const name=(id:UpgradeId)=>chinese?label[id]![0]:card(id).name;
const effect=(id:UpgradeId)=>chinese?label[id]![1]:card(id).desc;
const units:Record<UnitId,string>={infantry:'步兵',tank:'坦克',repair:'维修车',aa:'防空车',rocket:'火箭兵',helicopter:'直升机',artillery:'火炮',heavyTank:'重型坦克'};
const unit=(id:UnitId)=>chinese?units[id]:unitCatalog.find(u=>u.id===id)!.name;
const icon=(id:UnitId)=>`<img src="./ui/clite/${id}.webp" alt="">`;
export function wayfarer(root:HTMLElement,scope:SceneScope){
 const saved=current();
 if(saved?.step!=='home'||!saved.report)throw Error('Mission return pending');
 let profile=saved.profile,mode:HubMode='operation',stored=true;
 const $=(id:string)=>root.querySelector<HTMLElement>('#'+id)!;
 const launch=$('sortie') as HTMLAnchorElement;
 root.dataset.campaignPrep='lifeline';root.dataset.wayfarer='true';
 const board=document.createElement('section'),panel=document.createElement('section'),entry=document.createElement('button');
 board.id='wayfarer';panel.id='hub-deck';panel.hidden=true;panel.className='cl-scope';
 entry.id='hub-deck-edit';entry.setAttribute('aria-controls',panel.id);
 entry.innerHTML=`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8l13-5 13 5-13 6zM3 15l13 6 13-6M3 22l13 6 13-6"/></svg><span><b></b><small></small></span>`;
 root.append(board,panel,entry);
 if(chinese)root.lang='zh';
 panel.setAttribute('role','dialog');panel.setAttribute('aria-label',t('Preparation','整备'));
 const back=root.querySelector<HTMLAnchorElement>('.back')!;back.href=TITLE;
 const {delivered,kills,seconds}=saved.report;
 board.innerHTML=`<header><b>01　/　${t('RED SPAN','红桥河谷')}</b><span>✓　${t('ROUTE OPEN','补给线恢复')}</span></header>
 <button id="life-replay">↻　${t('Replay 01 · Standard kit','重玩 01 · 标准配置')}</button>`;
 $('life-replay').onclick=()=>transitionTo(FIELD+'&replay=1');
 const modules=MODULES.filter(m=>profile.available.includes(m.id)&&label[m.id]);
 let selected=modules.find(m=>profile.equipped[m.system]===m.id)??modules.find(m=>m.id==='armor')??modules[0];
 let confirm=false,message='';
 function sync(){
  const op=mode==='operation';
  if(mode==='simulator')return;
  $('hub-system').textContent=t('WAYFARER  /  FIELD COMMAND','远行者号  /  战地指挥');
  $('info-kicker').textContent=op?t('PART I / MISSION 01','第一章 / 任务 01'):'AF-01  /  ASH';
  $('info-title').textContent=op?t('LIFELINE','生命线'):'VANGUARD';
  $('info-copy').textContent=op?t('Mission complete','任务完成'):t('Assigned frame','当前机体');
  const fitted=Object.values(profile.equipped);
  $('info-detail').innerHTML=op?
   `<strong>${delivered} ${t('rescued','人获救')}　 ${kills} ${t('kills','击破')}</strong><span>${t('Field time','战斗时间')}　${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}</span>`:
   `<strong>${fitted.map(name).join(' / ')||t('Standard kit','标准配置')}</strong><span>${profile.researched.length} / ${modules.length}　${t('researched','已研究')}</span>`;
  entry.querySelector('b')!.textContent=t('LINEUP','部队编成');
  entry.querySelector('small')!.textContent=profile.lineup.length+' / 5';
  $('hub-action').textContent=t('REFIT','机体整备');
  $('hub-action-sub').textContent=profile.rp?t('RESEARCH  ·  ','研究点  ·  ')+profile.rp+' RP':t('EQUIPMENT  /  SIM','装备与试装');
  launch.href='./hangar.html?campaignPrep=1&life=1&view=hangar&loadout=1';
 }
 function commit(p:Profile){
  stored=persist({...saved!,profile:p});profile=p;sync();
 }
 function close(focus=false){
  delete root.dataset.inspect;root.dataset.deck='closed';panel.hidden=true;panel.replaceChildren();
  launch.inert=false;entry.setAttribute('aria-expanded','false');confirm=false;message='';
  root.dispatchEvent(new Event('inspection'));if(focus)(panel.dataset.page==='lineup'?entry:launch).focus({preventScroll:true});
 }
 const closeButton=`<button id="hub-deck-cancel" aria-label="${t('Back','返回')}">×</button>`;
 function render(kind:string){
  panel.dataset.page=kind;
  if(kind==='bench'){
   const {system,id,cost}=selected,own=profile.researched.includes(id),old=profile.equipped[system],on=old===id;
   root.dataset.inspect=id;
   if(!panel.querySelector('#inspection'))panel.innerHTML=`<div id="inspection"></div><header>AF-01　 /　 VANGUARD ${closeButton}</header><nav></nav><aside></aside><footer></footer>`;
   panel.querySelector('nav')!.innerHTML=Object.entries(systems).map(([s,title])=>{
    const list=modules.filter(m=>m.system===s);
    return list.length?`<small>${title}</small>`+list.map(m=>`<button data-module="${m.id}" aria-pressed="${id===m.id}">${name(m.id)}<i>${profile.equipped[m.system]===m.id?'◆':profile.researched.includes(m.id)?'✓':''}</i></button>`).join(''):'';
   }).join('');
   panel.querySelector('aside')!.innerHTML=`<div class="points">${t('Research','研究点')} <b>${profile.rp} RP</b></div>
   <small>${label[id]![2]}</small>
   <h2>${name(id)}</h2><p>${effect(id)}</p>
   <div class="fitted">${t('Fitted','已装')}　<b>${old?name(old):t('Standard kit','标准配置')}</b></div>
   <button data-mod="${own?'equip':'research'}" ${!own&&profile.rp<cost?'disabled':''}>${own?(on?t('Remove','卸下'):t('Equip','装备')):confirm?t('Confirm research','确认研究')+' −'+cost+' RP':t('Research','研究')+' · '+cost+' RP'}</button>
   <span role="status">${!stored?t('Not saved','尚未保存'):confirm?t('Remaining','剩余')+' '+(profile.rp-cost)+' RP':message||(own?t('Researched · free to swap','已研究 · 自由装卸'):profile.rp<cost?t('Insufficient RP','研究点不足'):'')}</span>`;
   panel.querySelector('footer')!.innerHTML=`<small>072　//　${t('SERVICE BAY','整备机库')}</small><button data-confirm>${t('Test in SIM','模拟试装')}　›</button>`;
   root.dispatchEvent(new Event('inspection'));return;
  }
  if(kind!=='confirm')delete root.dataset.inspect;
  const test=kind==='confirm',equipped=Object.values(profile.equipped);
  panel.innerHTML=`<header>${test?t('SIM  /  Confirm loadout','模拟试装 / 确认配置'):t('Field command  /  Lineup','战地指挥 / 编成')} ${closeButton}</header>
  <div class="manifest"><small>AF-01　/　VANGUARD　 ·　 ${profile.rp} RP</small>
  <h2>${test?equipped.length?equipped.map(name).join('  /  '):t('Standard kit','标准配置'):t('Support units','支援部队')}</h2>
  <p>${test?t('Practice only. No rewards or story changes.','仅供试装，不发放奖励，不改变战役进度。'):t('Assign up to five units. Infantry stays on duty.','最多编入五种单位，步兵常驻。')}　 ${profile.lineup.length} / 5</p>
  <div>${(test?profile.lineup:profile.roster).map(u=>`<button data-unit="${u}" aria-pressed="${profile.lineup.includes(u)}" ${test||u==='infantry'||profile.lineup.length===5&&!profile.lineup.includes(u)?'disabled':''}>${icon(u)}${unit(u)}</button>`).join('')}</div></div>
  <footer><small>${stored?t('WAYFARER','远行者号'):t('Not saved','尚未保存')}</small><button ${test?'data-launch':'data-done'}>${test?t('Start SIM','开始模拟'):t('Done','完成')}　›</button></footer>`;
  root.dispatchEvent(new Event('inspection'));
 }
 function open(kind:string){
  panel.hidden=false;root.dataset.deck='open';entry.setAttribute('aria-expanded',String(kind==='lineup'));launch.inert=true;
  render(kind);$('hub-deck-cancel').focus({preventScroll:true});
 }
 const prepare=()=>open('bench');
 entry.onclick=()=>open('lineup');
 scope.events(root).addEventListener('click',e=>{
  if(!(e.target instanceof Element)||!e.target.closest('#sortie'))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!panel.hidden)return;
  if(mode!=='simulator'){
   if(mode==='operation')$('unit').click();
   prepare();
  }
  else{const url=new URL(launch.href);url.searchParams.set('campaignPrep','1');url.searchParams.set('returnView','simulator');transitionTo(url.href)}
 },true);

 function cancel(){if(panel.dataset.page==='confirm'){open('bench')}else close(true)}
 scope.events(panel).addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();cancel()}});
 panel.onclick=e=>{
  const b=(e.target as Element).closest('button');if(!b)return;
  if(b.id==='hub-deck-cancel'){cancel();return}
  if(b.hasAttribute('data-done')){close(true);return}
  if(b.hasAttribute('data-confirm')){confirm=false;open('confirm');return}
  if(b.hasAttribute('data-launch')){transitionTo('./game.html?sim=1&campaignPrep=1&returnView=hangar');return}
  const u=b.dataset.unit as UnitId;
  if(u){const row=profile.lineup;commit(setLineup(profile,row.includes(u)?row.filter(v=>v!==u):[...row,u]));render('lineup');return}
  message='';
  if(b.dataset.module){selected=modules.find(m=>m.id===b.dataset.module)!;confirm=false}
  else if(b.dataset.mod==='research'){
   if(confirm){commit(research(profile,selected.id));message=t('Research complete','研究完成')}
   confirm=!confirm;
  }else if(b.dataset.mod==='equip'){
   const {id,system}=selected,on=profile.equipped[system]===id;
   commit(equip(profile,system,on?null:id));message=on?t('Standard restored','已恢复标准配置'):t('Equipped','已装备');
  }else return;
  render('bench');
  panel.querySelector<HTMLElement>(b.dataset.module?'[aria-pressed=true]':'[data-mod]')?.focus({preventScroll:true});
 };
 return {open:prepare,updateHref:sync,mode(next:HubMode){
  close();mode=next;entry.hidden=mode==='simulator';board.hidden=mode!=='operation';
  if(chinese){back.textContent='标题';$('mission').querySelector('span')!.innerHTML='战况<small>生命线</small>';$('unit').querySelector('span')!.innerHTML='机库<small>整备</small>';$('training').querySelector('span')!.innerHTML='模拟器<small>训练</small>'}
  else{
   $('mission').querySelector('span')!.innerHTML='OPERATION<small>Lifeline</small>';
   $('unit').querySelector('span')!.innerHTML='HANGAR<small>Mech refit</small>';
  }
  sync();
 }};
}
