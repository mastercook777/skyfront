(()=>{'use strict';
document.querySelector('#reset-pv')?.addEventListener('click',()=>{
 if(!confirm('仅重置本浏览器的 PV 联调进度、战报与整备，继续吗？'))return;
 const status=document.querySelector('#reset-pv-result');
 try{localStorage.removeItem('skyfront.campaign.lifeline-pv.v1');status.textContent='PV 联调档已重置，请重新打开联调入口。';}
 catch{status.textContent='浏览器存储不可用，未能重置。';}
});
document.querySelector('#reset-life')?.addEventListener('click',()=>{
 if(!confirm('仅删除本浏览器《生命线》候选的序章进度、战报、改装及编成。正式档、整备样本及 Free Play 均保留。确认删除？'))return;
 const status=document.querySelector('#reset-life-result');
 try{localStorage.removeItem('skyfront.campaign.lifeline-review.v1');status.textContent='已重置。请重新打开候选入口。';}
 catch{status.textContent='浏览器存储不可用，未能重置。';}
});
const cards=[...document.querySelectorAll('.tool')],groups=[...document.querySelectorAll('.group')],nav=[...document.querySelectorAll('[data-filter]')],search=document.querySelector('#search'),recent=document.querySelector('#recent'),recentLinks=document.querySelector('#recent-links'),result=document.querySelector('#result'),empty=document.querySelector('#empty'),showcase=document.querySelector('#showcase');
const key='skyfront.workspace.v1';let saved={favorites:[],recent:[]};
try{const raw=JSON.parse(localStorage.getItem(key)||'{}');for(const k of ['favorites','recent'])if(Array.isArray(raw[k]))saved[k]=[...new Set(raw[k].filter(id=>cards.some(c=>c.dataset.id===id)))];}catch{}
const persist=()=>{try{localStorage.setItem(key,JSON.stringify(saved));}catch{}};
let filter='all';const valid=new Set(nav.map(a=>a.dataset.filter));
function renderRecent(){recentLinks.replaceChildren();for(const id of saved.recent.slice(0,5)){const c=cards.find(x=>x.dataset.id===id);if(!c)continue;const a=c.querySelector('h3 a').cloneNode(true);a.addEventListener('click',()=>remember(id));recentLinks.append(a);}recent.hidden=!recentLinks.children.length||filter!=='all'||!!search.value.trim();}
function remember(id){saved.recent=[id,...saved.recent.filter(x=>x!==id)].slice(0,8);persist();renderRecent();}
function render(){const q=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let count=0;showcase.hidden=filter!=='all'||q.length>0;for(const c of cards){const id=c.dataset.id,star=c.querySelector('.star'),fav=saved.favorites.includes(id);star.setAttribute('aria-pressed',String(fav));star.textContent=fav?'★':'☆';const matches=(filter==='all'||filter===c.closest('.group').id||filter==='favorites'&&fav)&&q.every(term=>c.textContent.toLowerCase().includes(term));c.hidden=!matches;if(matches)count++;}for(const g of groups)g.hidden=![...g.querySelectorAll('.tool')].some(c=>!c.hidden);for(const a of nav){if(a.dataset.filter===filter)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}result.textContent='显示 '+count+' / '+cards.length+' 个入口';result.hidden=false;empty.hidden=count!==0;renderRecent();}
function fromHash(){const h=location.hash.slice(1);filter=valid.has(h)?h:'all';render();}
for(const c of cards){const id=c.dataset.id,star=c.querySelector('.star');star.hidden=false;star.addEventListener('click',()=>{saved.favorites=saved.favorites.includes(id)?saved.favorites.filter(x=>x!==id):[...saved.favorites,id];persist();render();});for(const a of c.querySelectorAll('a'))a.addEventListener('click',()=>remember(id));}
for(const a of showcase.querySelectorAll('[data-demo]'))a.addEventListener('click',()=>remember(a.dataset.demo));
for(const a of nav){a.hidden=false;a.addEventListener('click',e=>{e.preventDefault();const next=a.dataset.filter;if(location.hash!=='#'+next)history.pushState(null,'','#'+next);filter=next;render();});}search.closest('label').hidden=false;search.addEventListener('input',render);window.addEventListener('hashchange',fromHash);window.addEventListener('popstate',fromHash);fromHash();
fetch('./version.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(v&&typeof v.version==='string')document.querySelector('#release').textContent='v'+v.version;}).catch(()=>{});
})();