(()=>{
 const $=id=>document.getElementById(id);
 const node=(tag,txt,cls)=>{const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e};
 function link(text,hash,cls){const a=node('a',text,cls);a.href='#'+hash;return a}
 const current=(el,on)=>{if(on)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')};
 const clock=s=>[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':');
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('prompt').textContent);$('copied').textContent='已复制，可粘贴至 Codex。'}
  catch{const range=document.createRange();range.selectNodeContents($('prompt'));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);$('copied').textContent='请长按选中的指令复制。'}
 };
 let data,idx=0;
 const requested=new URLSearchParams(location.search).get('lang');
 let lang=['en','both'].includes(requested)?requested:'zh';
 $('languages').onclick=e=>{
  const choice=e.target.dataset.lang;
  if(!choice||!data)return;
  lang=choice;
  const url=new URL(location.href);
  url.searchParams.set('lang',lang);history.replaceState(null,'',url);
  scene(data.acts[idx]);
 };
 function init({acts,assets,duration}){
  const shots=acts.flatMap(a=>a.shots);
  $('summary').textContent=acts.length+' 幕 · '+shots.length+' 镜 · 预排 '+clock(duration);
  acts.forEach((act,i)=>{
   const a=link('','act-'+(i+1));a.append(node('small',act.title.slice(0,2)+'  '+act.shots[0].tc.slice(0,5)),node('span',act.title.slice(5)));
   $('chapters').append(a);
  });
  for(const a of assets){
   const row=node('article','');row.id='asset-'+a.id;
   const h=node('h3',a.id+'　'+a.name);h.append(node('span',a.type));row.append(h,node('p',a.detail));
   shots.filter(s=>s.ids.includes(a.id)).forEach(s=>row.append(link('镜 '+s.id,'shot-'+s.id,'jump')));
   $('inventory').append(row);
  }
  $('prev').onclick=()=>{location.hash='act-'+idx};$('next').onclick=()=>{location.hash='act-'+(idx+2)};
 }
 function scene(act){
  const left=node('div','','script'),right=node('div','');
  for(const b of $('languages').children)b.setAttribute('aria-pressed',String(lang===b.dataset.lang));
  const en=act.english;
  const heading=lang==='en'?en:act;
  left.append(node('h3',heading.title),node('p',heading.note,'note'));
  if(lang==='both')left.append(node('h4',en.title.slice(5),'enTitle'),node('p',en.note,'note'));
  function speech(v,locale){
   const part=node('div','','speech');part.lang=locale;
   part.append(node('div',v.speaker,'speaker'),node('p',v.lines.join('\n'),'lines'));left.append(part);
  }
  act.voice.forEach((v,i)=>{
   if(lang!=='en')speech(v,'zh-CN');
   if(lang!=='zh')speech(en.voice[i],'en');
  });
  for(const s of act.shots){
   const e=node('div','','shot');e.id='shot-'+s.id;
   e.append(node('div','镜 '+s.id+'　'+s.tc+'　'+s.mode,'stamp'),node('h3',s.name),node('p',s.view),node('p','声音　'+s.sound,'sound'));
   s.ids.forEach(id=>e.append(link(id,'asset-'+id,'jump')));right.append(e);
  }
  $('scene').replaceChildren(left,right);
  Array.from($('chapters').children).forEach((e,i)=>current(e,idx===i));
  $('prev').disabled=idx===0;$('next').disabled=idx===data.acts.length-1;
  $('top').onclick=e=>{e.preventDefault();$('chapters').scrollIntoView()};
 }
 function render(initial){
  const hash=location.hash.slice(1);
  const section=['codex','record','assets','replay'].includes(hash)?hash:hash.startsWith('asset-')?'assets':'board';
  document.querySelectorAll('.pane').forEach(e=>e.hidden=e.id!==section||(!data&&['board','assets'].includes(section)));
  document.querySelectorAll('nav a').forEach(e=>current(e,e.hash==='#'+section));
  document.querySelector('.selected')?.classList.remove('selected');
  if(data&&section==='board'){
   idx=data.acts.findIndex((a,i)=>hash==='act-'+(i+1)||a.shots.some(s=>hash==='shot-'+s.id));
   if(idx<0)idx=0;
   scene(data.acts[idx]);
  }
  const target=/^(asset|shot)-/.test(hash)?$(hash):null;
  if(target)target.classList.add('selected');
  if(!initial||hash)(target||document.querySelector('nav')).scrollIntoView({block:'start'});
 }
 addEventListener('hashchange',()=>render(false));
 fetch('./campaign-pv-data.json?v=en1').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{
  data=d;init(d);$('load').hidden=true;render(true);
 }).catch(()=>{$('load').textContent='分镜数据加载失败，请刷新或打开 ';const a=node('a','仓库母稿 ↗');a.href='https://github.com/mastercook777/skyfront/blob/main/docs/narrative/PV.md';$('load').append(a);render(true)});
})();
