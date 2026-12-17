import './balance-lab.css';
import {baseScenario,runBalance,baselineMatrix,normalizeScenario,presets,buildDeck,directUpgrades,frameName,type BalanceScenario,type BalanceResult,type CombatBuild,type FireMode,type Frame} from './balance-lab';
import {unitCatalog} from './army';
import type {UpgradeId} from './hero';
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const select=(id:string)=>el<HTMLSelectElement>(id);
const zh:Record<string,string>={infantry:'步兵',tank:'坦克',artillery:'火炮',aa:'防空车',repair:'维修 / 纳米维修',helicopter:'直升机',rocket:'火箭兵',heavyTank:'重坦',twin:'双重射击',armor:'重装甲',pierce:'穿甲弹',missiles:'扩展导弹舱',missileCycle:'快速装填',gatlingBoost:'高输出加特林',gatlingSpinup:'快速预转',salvoReload:'全弹快速补给',salvoMobility:'稳定行进',engine:'引擎强化',cargo:'扩展货舱',takeoff:'快速起飞',shield:'空投护盾',aura:'指挥光环',shock:'震荡着陆',reinforce:'紧急增援'};
const unitLabel=(id:string)=>id==='repair'?'维修车':zh[id]??id;
const modes:Record<FireMode,string>={normal:'仅普通攻击',special:'一次技能（无普攻）',combined:'普攻 + 技能循环',idle:'不攻击（测试承伤）'};
let scenario=baseScenario(),result:BalanceResult|undefined,matrix:ReturnType<typeof baselineMatrix>=[],busy=false;
const modeOptions=(mode:FireMode)=>Object.entries(modes).map(([id,name])=>`<option value="${id}" ${mode===id?'selected':''}>${name}</option>`).join('');
function sideConfig(side:'left'|'right',b:CombatBuild){
 const node=el(side+'-config'),active=buildDeck(b.frame).find(c=>c.kind==='active'&&b.upgrades.includes(c.id));
 node.innerHTML=`<div class="side side-${side==='left'?'a':'b'}"><div class="side-head"><span>${side==='left'?'A · 攻击方':'B · 对手'}</span><span class="level">LV ${b.upgrades.length+1} / 6</span></div><div class="pair"><label>机体<select id="${side}-frame"><option value="bastion" ${b.frame==='bastion'?'selected':''}>Bastion</option><option value="vanguard" ${b.frame==='vanguard'?'selected':''}>Vanguard</option></select></label><label>攻击方式<select id="${side}-mode">${modeOptions(b.mode)}</select></label></div><details ${b.upgrades.length?'open':''}><summary>构筑 / 已选 ${b.upgrades.length} 项</summary><div class="checks">${buildDeck(b.frame).map(c=>{const checked=b.upgrades.includes(c.id),disabled=!checked&&(b.upgrades.length>=5||c.kind==='active'&&!!active);return `<label><input type="checkbox" data-upgrade="${c.id}" ${checked?'checked':''} ${disabled?'disabled':''}><span>${c.id==='repair'?'纳米维修':zh[c.id]??c.name}<small>${directUpgrades.has(c.id)?(c.id==='repair'?'自动施放':c.id==='pierce'?'仅装甲靶':'当前有效'):'静态测试不生效'}</small></span></label>`}).join('')}</div></details></div>`;
 select(side+'-frame').onchange=()=>{scenario[side].frame=select(side+'-frame').value as Frame;scenario=normalizeScenario(scenario);sideConfig(side,scenario[side]);custom()};
 select(side+'-mode').onchange=()=>{scenario[side].mode=select(side+'-mode').value as FireMode;custom()};
 for(const input of node.querySelectorAll<HTMLInputElement>('input[data-upgrade]'))input.onchange=()=>{const id=input.dataset.upgrade as UpgradeId;scenario[side].upgrades=input.checked?[...scenario[side].upgrades,id]:scenario[side].upgrades.filter(x=>x!==id);scenario=normalizeScenario(scenario);sideConfig(side,scenario[side]);custom()};
}
function custom(){select('preset').value='';el('status').textContent='参数已修改，点击运行测试。'}
function renderControls(){
 select('target').value=scenario.target;select('count').value=String(scenario.count);el('count-label').hidden=scenario.target==='hero';el('right-config').hidden=scenario.target!=='hero';
 select('seconds').value=String(scenario.seconds);el<HTMLInputElement>('distance').value=String(scenario.distance);el('distance-label').textContent=scenario.distance+' m';
 sideConfig('left',scenario.left);sideConfig('right',scenario.right);
}
const n=(v:number)=>Number.isInteger(v)?String(v):v.toFixed(1);
function labelRight(r:BalanceResult){return r.scenario.target==='hero'?frameName(r.scenario.right.frame):unitLabel(r.scenario.target)+' × '+r.scenario.count}
function stat(label:string,value:string,sub:string,side=''){return `<div class="stat ${side}"><small>${label}</small><strong>${value}</strong><span class="sub">${sub}</span></div>`}
function drawChart(){
 if(!result)return;const r=result,canvas=el<HTMLCanvasElement>('chart'),w=canvas.clientWidth,h=canvas.clientHeight;if(w<2||h<2)return;
 const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);
 const l=42,t=17,rr=14,b=29,pw=w-l-rr,ph=h-t-b,end=Math.max(1,r.seconds);
 ctx.font='11px system-ui';ctx.lineWidth=1;ctx.fillStyle='#9cabb9';ctx.textAlign='right';ctx.textBaseline='middle';
 for(let i=0;i<=4;i++){const y=t+ph*i/4;ctx.strokeStyle='#2b3d50';ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(w-rr,y);ctx.stroke();ctx.fillText((100-25*i)+'%',l-6,y)}
 const count=w<360?3:5;ctx.textAlign='center';ctx.textBaseline='top';
 for(let i=0;i<=count;i++){const x=l+pw*i/count;ctx.fillText((end*i/count).toFixed(end<=10?1:0)+'s',x,t+ph+8)}
 const series=(key:'left'|'right',start:number,color:string)=>{ctx.strokeStyle=color;ctx.lineWidth=2.6;ctx.lineJoin='round';ctx.beginPath();r.points.forEach((p,i)=>{const x=l+pw*p.t/end,y=t+ph*(1-Math.min(1,Math.max(0,p[key]/start)));if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.stroke()};
 series('left',r.leftStart,'#9ac16e');series('right',r.rightStart,'#61a7e9');
 canvas.setAttribute('aria-label',`${frameName(r.scenario.left.frame)} 生命值 ${n(r.leftHP)} / ${r.leftStart}，${labelRight(r)} 生命值 ${n(r.rightHP)} / ${r.rightStart}，测试耗时 ${r.seconds.toFixed(2)} 秒`);
}
function renderResult(r:BalanceResult){
 const right=labelRight(r),left=frameName(r.scenario.left.frame);
 el('verdict').textContent=r.winner==='timeout'?'到达时间上限':r.winner==='draw'?'同时击破':r.winner==='left'?(r.scenario.target==='hero'?left+' 获胜':'靶标全部击破'):right+' 获胜';
 el('summary').innerHTML=stat(r.winner==='timeout'?'测试时长':'击破时间',r.seconds.toFixed(2)+'s',r.scenario.distance+'m / '+(r.scenario.target==='hero'?'对射':'定点靶'))+stat(left+' 剩余HP',n(r.leftHP),`初始 ${r.leftStart} · 技能 ${r.leftCasts} 次`,'left')+stat(right+' 剩余HP',n(r.rightHP),`初始 ${r.rightStart} · ${r.scenario.target==='hero'?'技能 '+r.rightCasts+' 次':'击破 '+r.targets.filter(t=>t.hp===0).length+'/'+r.targets.length}`,'right');
 el('left-legend').textContent=left;el('right-legend').textContent=right;el('target-results').hidden=!r.targets.length;
 if(r.targets.length)el('target-results').innerHTML='<h3>靶标明细</h3><div class="target-grid">'+r.targets.map((u,i)=>`<div class="target-tile"><b>靶标 ${i+1}</b><div class="bar"><i style="width:${100*u.hp/u.start}%"></i></div>${n(u.hp)} / ${u.start} HP<span>${u.fallen===null?'存活':u.fallen.toFixed(2)+'s 击破'}</span></div>`).join('')+'</div>';
 drawChart();
}
function run(){
 if(busy)return;busy=true;const button=el<HTMLButtonElement>('run');button.disabled=true;el('status').textContent='运行固定步长模拟…';
 // Let the status paint before the synchronous, bounded benchmark.
 requestAnimationFrame(()=>setTimeout(()=>{try{result=runBalance(scenario);renderResult(result);el('status').textContent='测试完成 · '+result.points.length+' 个采样点';}catch(e){el('status').textContent='测试失败：'+String(e)}finally{busy=false;button.disabled=false}},0));
}
function renderMatrix(){
 const button=el<HTMLButtonElement>('matrix-run');button.disabled=true;
 requestAnimationFrame(()=>setTimeout(()=>{try{matrix=baselineMatrix();const ttk=(r:BalanceResult)=>r.winner==='left'?r.seconds.toFixed(2)+'s':'—',kills=(r:BalanceResult)=>r.targets.filter(t=>t.hp===0).length;
  el('matrix-body').innerHTML=matrix.map(x=>`<tr><td>${unitLabel(x.card.id)}</td><td>${x.card.hp}</td><td>${ttk(x.vg)}</td><td>${ttk(x.ba)}</td><td>${kills(x.vgSkill)}/6</td><td class="${kills(x.baSkill)===6?'critical':''}">${kills(x.baSkill)}/6</td></tr>`).join('');
 }catch(e){el('matrix-body').textContent='矩阵计算失败：'+String(e)}finally{button.disabled=false}},0));
}
select('target').insertAdjacentHTML('beforeend',unitCatalog.map(c=>`<option value="${c.id}">${unitLabel(c.id)} (${c.hp} HP)</option>`).join(''));
select('count').innerHTML=Array.from({length:8},(_,i)=>`<option value="${i+1}">${i+1} 个</option>`).join('');
select('preset').insertAdjacentHTML('beforeend',presets.map((p,i)=>`<option value="${i}">${p.label}</option>`).join(''));
select('preset').onchange=()=>{if(select('preset').value==='')return;scenario=presets[Number(select('preset').value)].scenario();renderControls();run()};
select('target').onchange=()=>{scenario.target=select('target').value as BalanceScenario['target'];if(scenario.target==='hero')scenario.count=1;renderControls();custom()};
select('count').onchange=()=>{scenario.count=Number(select('count').value);custom()};
select('seconds').onchange=()=>{scenario.seconds=Number(select('seconds').value);custom()};
el<HTMLInputElement>('distance').oninput=()=>{scenario.distance=Number(el<HTMLInputElement>('distance').value);el('distance-label').textContent=scenario.distance+' m';custom()};
el('run').onclick=run;el('matrix-run').onclick=renderMatrix;
el('export').onclick=()=>{if(!result)return;const payload={version:el('version').textContent,result,matrix:matrix.map(x=>({unit:x.card.id,hp:x.card.hp,vg:x.vg,ba:x.ba,vgSkill:x.vgSkill,baSkill:x.baSkill}))};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='skyfront-balance-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
new ResizeObserver(drawChart).observe(el('chart'));
renderControls();select('preset').value='0';run();renderMatrix();
