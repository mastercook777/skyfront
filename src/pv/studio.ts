import {director,extended,breathing,finalCut} from './director';
import {baseScore,groundedLab,ashReview,selectedScore,type Score} from './stems';
import {PlateReview} from './plate-review';
import {mountArt} from './art';
import {SceneScope} from '../scene-scope';
import {legacy,acts,at,byId,clock,end,en,shots,studioLines,validate,zh,type Shot} from './edit';
import {buses,type Bus} from './mix';
import {setup} from './registry';
import {Player} from './player';
import './studio.css';
declare const __SKYFRONT_VERSION__:string;
const build=__SKYFRONT_VERSION__;
const owner=new SceneScope(),root=document.getElementById('studio')!;
const el=<T extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as T;
const url=new URL(location.href),first=byId((url.searchParams.get('shot')??'01').padStart(2,'0'))??shots[0];
const motion=!legacy&&url.searchParams.get('plates')==='1';
const lab=!legacy&&groundedLab(url);
const b3=selectedScore(url)==='b3';
const review=ashReview(url),horizon=review>=4,airway=review===5,fullCast=review===7;
const english=studioLines(en,review),chinese=studioLines(zh,review);
const voiceLabel=fullCast?'七幕':airway?'前五幕':horizon?'前四幕':'前三幕';
const names=['旁白','无线电','音乐','环境','特效'];
root.innerHTML=`
<header><b>◢ &nbsp; SKYFRONT <i>/</i> PV STUDIO</b><small>${legacy?"R1 · 165 s":finalCut?"P16 · 导演剪辑 · 187 s":breathing?"P15 · 导演剪辑 · 187 s":extended?"P14 · 导演剪辑 · 182 s":director?"P13 · 导演剪辑 · 175 s":fullCast?(url.searchParams.get('acting')==='p11'?'P11 对照 · 七幕配音 · 175 s':'P12 · 七幕配音 · 175 s'):airway?"P12 · 第五幕旁白 R16":horizon?"P12 · 第四幕旁白 R14":motion?"P12 人物演出 · 175 s":"R2 剪辑 · 175 s"}　·　v${build}</small><nav><a href="./campaign-pv.html">制作记录 ↗</a><a id="link-life" href="./?preview=lifeline-pv">联调 Lifeline ↗</a></nav></header>
<div class="workspace"><section>
<div id="screen"><canvas aria-label="我们曾共享的天空"></canvas><button id="poster"><span>SKYFRONT　 /　 CAMPAIGN PROLOGUE</span><strong>我们曾共享的天空</strong><span>THE SKY WE SHARED</span><b>▶　${director?'播放导演剪辑':b3?'从头试映 B3':fullCast?'七幕联排':airway?'第四幕末句 → 第五幕':horizon?'第三幕末句 → 第四幕':'开始试映'}</b></button></div>
<div class="transport"><button id="prev" title="上一镜">|◀</button><button id="back" title="退一帧">−1f</button><button id="play">播放</button><button id="step" title="进一帧">+1f</button><button id="next" title="下一镜">▶|</button><output id="tc"></output><button id="loop">单镜循环</button><button id="mute">静音</button><button id="full">全屏</button></div>
<input id="scrub" type="range" aria-label="时间轴" min="0" max="${end}" step=".001" value="0">
<div id="cuts">${shots.map(s=>`<button data-id="${s.id}" style="flex-grow:${s.end-s.start}" title="${s.name}">${s.id}</button>`).join('')}</div>
<div class="caption"><strong id="shot"></strong><small id="range"></small><button id="restart">从头连播</button><select id="sub" aria-label="字幕"><option>中文母稿</option><option>关闭字幕</option><option>English</option></select></div>
<p id="note" role="status">${legacy?'R1 · 初版对照':director?'《我们曾共享的天空》 · 英文配音　/　导演剪辑':fullCast?'七幕联排 · 回忆旁白与两路无线电独立播放':b3?'B3 试装 · 15.8 秒渐入，第七幕保留现场声':airway?'第五幕 · R16 旁白试映　/　106 秒从救援切至武器':horizon?'第四幕 · R14 旁白试映　/　93.51 秒爆声抵岸':'前三幕 · Ash 英文旁白　/　第四幕起为配乐与拟音'}</p>
</section>
<aside><div id="editions"><a id="compare"></a>${legacy?'':'<a id="mp3">无旁白音轨 ↗</a>'}</div>
${legacy?'':'<div id="scores" role="group" aria-label="配乐版本"><button data-score="r4">R4 战时 · 占位</button><button data-score="r3">R3 管弦</button><button data-score="r2">R2 初稿</button></div><div id="mixes"><button data-listen="all" aria-pressed="true">全混</button><button data-listen="voice">旁白</button><button data-listen="music">配乐</button><button data-listen="foley">拟音</button><button data-listen="scene" title="旁白、无线电和拟音">无配乐</button></div>'}
${legacy?'':'<a id="plate-switch"></a><button id="art-open">原画对照　·　自由港与机场 ↗</button>'}<h3>分幕 <em>01 — 07</em></h3><div id="acts">${acts.map(a=>`<button data-act="${a.id}">${a.title}</button>`).join('')}</div>
<h3>镜头资产 <em>${legacy?"PV-R1":"PV-R2"}</em></h3><p id="axis"></p><div id="assets"></div>
<h3>试听 <em>独立分轨</em></h3>
${buses.map((id,i)=>`<label>${names[i]}<input aria-label="${names[i]}" type="range" data-bus="${id}" min="0" max="1" step=".01" value="1"><span>${i===0&&!legacy?voiceLabel:i===1&&fullCast?'第七幕':i<2?'待录':legacy?(i===2?'待作':'R1'):'试混'}</span></label>`).join('')}
<details><summary>本地试换素材</summary><p>仅当前页面有效。透明图按当前镜头叠加，音频从全片零点对齐。字幕 JSON 使用 start、end（秒）、text、track（0/1/2）。</p>
<select id="kind"><option value="image">本镜图片</option><option value="sub">字幕 JSON</option>${buses.map((v,i)=>`<option value="${v}">${names[i]}</option>`).join('')}</select>
<input id="file" type="file" accept="image/png,image/webp,image/jpeg,application/json,audio/*"><button id="clear">还原原版</button></details>
<button id="report">导出试映报告 ↓</button></aside></div>`;
const canvas=root.querySelector('canvas')!,slider=el<HTMLInputElement>('scrub'),sub=el<HTMLSelectElement>('sub');
const note=(s:string)=>el('note').textContent=s;
if(motion&&!lab){
 const cast=document.createElement('a');
 cast.id='cast-switch';
 const target=new URL(url);
 if(extended)target.searchParams.set('edition',finalCut?'p15':breathing?'p14':'p13');
 else if(director)target.searchParams.delete('edition');
 else target.searchParams.set('ash',fullCast?'r16':'r23');
 target.searchParams.set('shot',first.id);
 cast.href=target.href;
 cast.textContent=finalCut?'对照 P15 同一镜头 ↗':breathing?'对照 P14 同一镜头 ↗':extended?'对照 P13 同一镜头 ↗':director?'对照 P12 同一镜头 ↗':fullCast?'对照前五幕试录 ↗':'七幕英文配音联排 ↗';
 el('editions').after(cast);
 const group=el<HTMLDivElement>('scores');
 group.insertAdjacentHTML('afterbegin','<button data-score="b3" title="15.8 秒起，第七幕无音乐">'+(director?'导演混音':'B3 试装')+'</button>');
 group.insertAdjacentHTML('afterend',`<details id="b3-credit"><summary>${director?'音乐署名与授权':'B3 · 试装曲目与授权'}</summary>
 <p>Scott Buckley · <a href="https://www.scottbuckley.com.au/library/signal-to-noise/">Signal to Noise</a> / <a href="https://www.scottbuckley.com.au/library/juggernaut/">Juggernaut</a><br>
 PeriTune · <a href="https://peritune.com/blog/2024/01/20/zephyr_fields/">Zephyr Fields</a><br>
 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · 片段剪辑、淡入淡出及音量调整</p></details>`);
}
if(lab){
 const group=el<HTMLDivElement>('scores');
 group.insertAdjacentHTML('afterend','<button id="replay-cue">重听 14–16 镜　·　75–90 秒</button>');
 group.querySelector('[data-score="r4"]')!.remove();
 group.querySelector('[data-score="r2"]')!.remove();
 group.insertAdjacentHTML('beforeend','<button data-score="ace-a">ACE A</button><button data-score="ace-b">ACE B</button>');
}
const film=director&&url.searchParams.get('view')==='film';
if(film){
 root.classList.add('film');
 const review=document.createElement('a');
 review.id='review';review.textContent='逐镜审阅 ↗';
 root.querySelector('nav')!.prepend(review);
 root.querySelector('header b')!.textContent='SKYFRONT';
 root.querySelector('section')!.append(el('b3-credit'));
}
const links=()=>{
 if(film){
  const review=new URL(url);review.searchParams.delete('view');
  el<HTMLAnchorElement>('review').href=review.href;
 }
 const compare=el<HTMLAnchorElement>('compare'),other=new URL(url);other.searchParams.delete('art');
 other.searchParams.set('cut',legacy?'175':'165');other.searchParams.delete('listen');other.searchParams.delete('ash');
 if(other.searchParams.get('score')==='b3')other.searchParams.delete('score');
 compare.href=other.href;compare.textContent=legacy?'切换 175 秒新版 ↗':'对照 165 秒原版 ↗';
 const life=new URL('./?preview=lifeline-pv',url);
 if(!legacy){
  const target=new URL(url);target.searchParams.delete('art');target.searchParams.delete('ash');
  if(target.searchParams.get('score')==='b3')target.searchParams.delete('score');
  if(motion)target.searchParams.delete('plates');
  else {
   target.searchParams.set('plates','1');
   if(last==='01')target.searchParams.set('shot','04');
  }
  const anchor=el<HTMLAnchorElement>('plate-switch');
  anchor.href=target.href;
  anchor.textContent=motion?'查看原剪辑 ↗':'P12 人物演出与 P10 拟音 ↗';
 }
 if(motion)life.searchParams.set('plates','1');
 if(legacy)life.searchParams.set('cut','165');
 else {
  const version=selectedScore();
  life.searchParams.set('score',director?version:baseScore(version));
  if(director){
   life.searchParams.set('edition',finalCut?'p16':breathing?'p15':extended?'p14':'p13');life.searchParams.set('ash','r23');
  }
  if(motion&&!lab){
   el('b3-credit').hidden=version!=='b3';
   const cast=new URL(url);
   if(extended)cast.searchParams.set('edition',finalCut?'p15':breathing?'p14':'p13');
   else if(director)cast.searchParams.delete('edition');
   else cast.searchParams.set('ash',fullCast?'r16':'r23');
   el<HTMLAnchorElement>('cast-switch').href=cast.href;
  }
  const mp3=el<HTMLAnchorElement>('mp3');
  mp3.href='./pv-review/'+version+(lab?'/grounded.mp3':'/preview.mp3');
  if(lab)mp3.textContent='独听 15 秒 ↗';
  else if(motion){
   mp3.href='./campaign-pv-studio.html?plates=1&lang=en&archive=p10&listen=foley';
   mp3.textContent='P10 实时拟音 ↗';
   if(director){mp3.href=finalCut?'./pv-review/p16/':breathing?'./pv-review/p15/':extended?'./pv-review/p14/':'./pv-review/p13/';mp3.textContent='从头观看 ↗'}
  }
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-score]'))b.ariaPressed=String(b.dataset.score===version);
 }
 if(url.searchParams.get('lang')==='en')life.searchParams.set('lang','en');
 if(finalCut&&url.searchParams.get('lang')==='off')life.searchParams.set('lang','off');
 el<HTMLAnchorElement>('link-life').href=life.href;
};
let last='',trial=zh;
const poster=el('poster');
poster.hidden=first.id!=='01';
function show(s:Shot){
 // Keep hidden controls out of the fullscreen paint loop. Publish their
 // current state on pause, a cut, or the first inline frame after exit.
 const screen=el('screen');
 const covered=finalCut&&(screen.classList.contains('expanded')||document.fullscreenElement===screen);
 if(covered&&player.playing&&last===s.id&&!screen.classList.contains('paused'))return;
 el('tc').textContent=clock(player.time)+' / '+clock(end);slider.value=String(player.time);
 el('play').textContent=player.playing?'暂停':player.time>=end?'重播':'播放';
 el('screen').classList.toggle('paused',!player.playing);
 if(film)el('screen').classList.toggle('finished',player.time>=end&&!player.playing);
 el('mute').ariaPressed=String(player.muted);
 if(last===s.id)return;
 last=s.id;url.searchParams.set('shot',last);history.replaceState(null,'',url);links();
 for(const b of root.querySelectorAll<HTMLButtonElement>('[data-id],[data-act]'))b.ariaPressed=String(b.dataset.id===last||b.dataset.act===s.act);
 el('shot').textContent=s.id+'　'+s.name;
 el('range').textContent=clock(s.start)+' – '+clock(s.end);
 const a=setup(s,motion);
 el('axis').textContent=a.axis+'。'+a.light+'光，出血 '+a.bleed;
 el('assets').replaceChildren(...a.assets.map(item=>{
  const b=document.createElement('div');b.textContent=item.id+'　'+item.source;b.title='镜 '+item.shots.join(' / ');return b;
 }));
}
const player=new Player(owner,canvas,show,()=>note('试映结束 · 可从头连播或选择任意镜头'),err=>note('载入失败，请刷新或改看其他镜头 · '+err),!legacy);
player.subtitles=chinese;
if(url.searchParams.get('lang')==='en'){player.subtitles=english;sub.selectedIndex=2}
if(finalCut&&url.searchParams.get('lang')==='off'){player.subtitles=[];sub.selectedIndex=1}
if(motion){
 player.picture.review=new PlateReview(id=>{
  player.errors.push(id+' unavailable');
  note(id+' 未载入，已切回该镜原剪辑');
 });
}
// Play the preceding thought unless the viewer chose a specific shot.
player.seek(!fullCast&&!b3&&horizon&&!url.searchParams.has('shot')?(airway?87.60:67.20):first.start);
if(!legacy){mountArt(()=>{if(player.playing)player.pause()});url.searchParams.delete('art')}
function toggle(){poster.hidden=true;if(player.playing)player.pause();else player.play()}
function jump(t:number){poster.hidden=true;player.seek(t)}
if(lab)el('replay-cue').onclick=()=>{
 player.loop=false;el('loop').ariaPressed='false';
 jump(byId('14')!.start);if(!player.playing)player.play();
};
poster.onclick=el('play').onclick=canvas.onclick=toggle;
el('restart').onclick=()=>{player.loop=false;el('loop').ariaPressed='false';jump(0);player.play()};
el('prev').onclick=()=>jump(shots[Math.max(0,+at(player.time).id-2)].start);
el('next').onclick=()=>jump(shots[Math.min(27,+at(player.time).id)].start);
function step(d:number){player.pause();jump((Math.round(player.time*24)+d)/24)}
el('step').onclick=()=>step(1);el('back').onclick=()=>step(-1);
el('loop').onclick=()=>{player.loop=!player.loop;el('loop').ariaPressed=String(player.loop)};
el('mute').onclick=()=>{player.muted=!player.muted;player.sound()?.mute(player.muted);show(at(player.time))};
const leave=document.createElement('button');
leave.id='leave';leave.textContent='退出全屏';
leave.onclick=()=>{
 if(document.fullscreenElement)void document.exitFullscreen();
 el('screen').classList.remove('expanded');
};
el('screen').append(leave);
el('full').onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen();
 else if(el('screen').requestFullscreen)await el('screen').requestFullscreen().catch(()=>el('screen').classList.toggle('expanded'));
 else el('screen').classList.toggle('expanded');
};
for(const b of root.querySelectorAll<HTMLButtonElement>('[data-id],[data-act]'))b.onclick=()=>jump((byId(b.dataset.id??'')??shots.find(s=>s.act===b.dataset.act)!).start);
let dragging=false;
slider.oninput=()=>{const target=slider.valueAsNumber;dragging||=player.playing;player.pause();jump(target)};
const endDrag=()=>{if(dragging)player.play();dragging=false};
slider.onchange=endDrag;slider.onpointercancel=endDrag;
el('screen').addEventListener('dblclick',()=>{if(el('screen').classList.contains('expanded'))el('screen').classList.remove('expanded')});
sub.onchange=()=>{player.subtitles=sub.selectedIndex===0?chinese:sub.selectedIndex===1?[]:sub.selectedIndex===2?english:trial;url.searchParams.set('lang',sub.selectedIndex===2?'en':finalCut&&sub.selectedIndex===1?'off':'zh');
 history.replaceState(null,'',url);links();
 // The next paint picks up the language. Re-seeking restarts all audio.
 if(!player.playing)player.seek(player.time)};
for(const input of root.querySelectorAll<HTMLInputElement>('[data-bus]'))input.oninput=()=>{
 player.sound()?.set(input.dataset.bus as Bus,+input.value,!player.playing);
 for(const b of mixes)b.ariaPressed='false';
 url.searchParams.delete('listen');history.replaceState(null,'',url);
};
const scores=root.querySelectorAll<HTMLButtonElement>('[data-score]');
for(const b of scores)b.onclick=()=>{
 const version=b.dataset.score as Score;
 if(!poster.hidden)poster.querySelector('b')!.textContent=version==='b3'?'▶　从头试映 B3':'▶　开始试映';
 url.searchParams.set('score',version);history.replaceState(null,'',url);links();
 player.mix?.select(version,at(player.time));
 note(b.textContent+' · '+(lab?'仅对比 14–16 镜配乐':'保留当前时间与分轨音量'));
};
const mixes=[...root.querySelectorAll<HTMLButtonElement>('[data-listen]')];
if(fullCast)mixes.find(b=>b.dataset.listen==='voice')!.textContent='对白';
function listen(mode:string){
 const enabled=mode==='voice'?(fullCast?['voice','radio']:['voice']):mode==='music'?['music']:mode==='foley'?['air','fx']:mode==='scene'?buses.filter(b=>b!=='music'):buses;
 for(const b of mixes)b.ariaPressed=String(b.dataset.listen===mode);
 for(const input of root.querySelectorAll<HTMLInputElement>('[data-bus]')){
  input.value=enabled.includes(input.dataset.bus as Bus)?'1':'0';
  player.sound()?.set(input.dataset.bus as Bus,+input.value,!player.playing);
 }
 url.searchParams.set('listen',mode);history.replaceState(null,'',url);links();
 note(mode==='voice'?fullCast?'七幕对白 · 含两路无线电':airway?'旁白独听 · 第五幕 95.14 秒起':horizon?'旁白独听 · 第四幕 75.24 秒，末三句 88.20 秒':'旁白独听 · 第一幕 4.08 秒，第二幕 18.08 秒，第三幕 48.36 秒':mode==='music'?selectedScore()==='b3'?'B3 独听 · 15.8 秒渐入，153 秒起无配乐':'配乐独听 · 05 镜轮轨后进入，战争纪年和通讯留白':mode==='foley'?'拟音独听 · 环境与动作':mode==='scene'?'无配乐 · '+voiceLabel+' Ash 旁白与全片拟音':'全混 · '+voiceLabel+' Ash 英文旁白'+(fullCast?' · Rose 与年轻 Ash 无线电':''));
}
for(const b of mixes)b.onclick=()=>listen(b.dataset.listen!);
const initial=url.searchParams.get('listen');
if(!legacy&&(initial==='music'||initial==='scene'||initial==='foley'||initial==='voice'))listen(initial);
else if(motion&&!fullCast)note('P12 · 选「拟音」独听环境与动作，选「无配乐」保留旁白');
owner.events(window).addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.key==='Escape')el('screen').classList.remove('expanded');
 if(e.target instanceof HTMLElement&&e.target.matches('input,button,select,summary'))return;
 if(e.key===' '){e.preventDefault();toggle()}
 if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);
});
const file=el<HTMLInputElement>('file'),trials:string[]=[];
file.onchange=async()=>{
 const f=file.files?.[0],kind=el<HTMLSelectElement>('kind').value,id=+last;
 if(!f)return;
 player.pause();
 try{
  if(kind==='image'){
   const im=await createImageBitmap(f);if(!owner.active){im.close();return}
   player.picture.trials.get(id)?.close();player.picture.trials.set(id,im);
  }else if(kind==='sub'){
   trial=validate(JSON.parse(await f.text()));if(sub.length===3)sub.add(new Option('本地字幕'));sub.selectedIndex=3;player.subtitles=trial;
  }else{
   const mix=player.sound();if(!mix)throw Error('音频不可用');await mix.swap(kind as Bus,f);
   if(kind==='music')for(const b of scores)b.disabled=true;
   root.querySelector('[data-bus="'+kind+'"]')!.nextElementSibling!.textContent='本地';
  }
  if(!owner.active)return;
  trials.push(kind==='image'?kind+' @ '+id:kind);note('已试换，仅在本页生效');player.seek(player.time);
 }catch(e){note('素材未载入 · '+e)}
 file.value='';
};
el('clear').onclick=()=>location.reload();
el('report').onclick=()=>{
 const report={build,director,narration:trials.includes('voice')?'local':legacy?undefined:['ash.r6.wonder','ash.memory.act2','ash.visions.act3',...(horizon?['ash.horizon.act4']:[]),...(fullCast?['ash.nowclean.b','ash.everyone.act6','pv.lifeline.narrator.r23','pv.lifeline.rose','pv.lifeline.youngash']:airway?['ash.runway.act5']:[])],plates:motion,edition:finalCut?"P16":breathing?"P15":extended?"P14":director?"P13":legacy?"R1":"R2",score:legacy?undefined:trials.includes('music')?'local':selectedScore(),duration:end,shot:last,time:player.time,tc:clock(player.time),assets:shots.map(s=>setup(s,motion)),trials,track:sub.value,muted:player.muted,...player.stats()};
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 a.download='PV-'+build+'-'+last+'.json';a.click();const revoke=()=>URL.revokeObjectURL(a.href);owner.own(revoke);owner.later(revoke,1200);
};
window.addEventListener('pagehide',e=>{if(!e.persisted)owner.dispose()});
