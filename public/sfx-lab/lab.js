const $ = s => document.querySelector(s);
const groups = [['W','重量对照','VANGUARD'],['F','分层初版','R02'],['A','重型机械','齿轮 · 落锁'],['B','液压机械','泄压 · 回收'],['C','复古科幻','电机 · 棘轮'],['D','真实航空','收放 · 闭合']];
const key = 'skyfront.sfx.r1';
const buttons = new Map(), buffers = new Map();
const weightReview = ['F2','W1','W2'];
const valid = id => weightReview.includes(id) || id === 'M1' || /^[A-DF][1-3]$/.test(id);
const modes = {open:'战斗 · 展开',fold:'战斗 · 收拢',quick:'战斗 · 快速起飞',drive:'传动',joint:'关节',lock:'落锁'};
const variants = {F1:'连贯翻转',F2:'原版咬合',W1:'重载传动',W2:'机身共振',F3:'电子伺服'};
const folder = id => id==='M1'?'./reference/':id.startsWith('W')?'./r3/':variants[id]?'./r2/':'./r1/';
let selected = location.hash.slice(1), selectedPart = '', ctx, current, serial = 0, raf, timer, busy = false;
if (!valid(selected)) selected = 'W1';
let stars = new Set();
try { stars = new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch {}
function show(id, part='') {
  $('#combat').hidden = !id.startsWith('W');
  $('#layers').hidden = !variants[id];
  for (const b of document.querySelectorAll('[data-part]')) b.setAttribute('aria-pressed', b.dataset.part === part);
  if (!weightReview.includes(id) && id!=='M1') $('details').open = true;
  selected = id;
  selectedPart = part;
  history.replaceState(null, '', '#' + id);
  $('#take').textContent = id;
  $('#sequence').disabled = id === 'M1';
  $('#scene').href = '../hangar.html?departure=1&fold=' + id + '&rev=341';
  for (const [name, button] of buttons) button.setAttribute('aria-pressed', name === id);
  $('#time').textContent = '';
  $('svg').replaceChildren();
  $('#needle').style.left = '0';
}
function draw(buffer) {
  const samples = buffer.getChannelData(0);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  let d = '';
  for (let i=0; i<125; i++) {
    let peak = 0;
    for (let j=Math.floor(i*samples.length/125); j<Math.floor((i+1)*samples.length/125); j++)
      peak = Math.max(peak, Math.abs(samples[j]));
    const h = Math.max(.6, Math.sqrt(peak)*41);
    d += 'M'+(i*4+2)+' '+(42-h)+'v'+(h*2);
  }
  path.setAttribute('d',d);
  $('svg').replaceChildren(path);
  $('#time').textContent = buffer.duration.toFixed(2)+' s';
}
function stop() {
  busy = false;
  serial++;
  clearTimeout(timer);
  cancelAnimationFrame(raf);
  if(current){current.onended = null; current.stop(); current.disconnect(); current = null;}
  $('#play').textContent = '▶ 单听';
  $('#state').textContent = modes[selectedPart] || variants[selected] || '点编号试听';
  $('#needle').style.left = '0';
}
async function listen(id, queue = [], part='') {
  stop();
  show(id,part);
  busy = true;
  const token = serial;
  $('#play').textContent = '■ 停止';
  $('#state').textContent = '加载中…';
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    await ctx.resume();
    const clip = part ? id+'-'+part : id;
    if(!buffers.has(clip)){
      const res = await fetch(folder(id)+clip+'.wav');
      if(!res.ok)throw Error(res.status);
      buffers.set(clip,await ctx.decodeAudioData(await res.arrayBuffer()));
    }
    if(token !== serial)return;
    const buffer = buffers.get(clip);
    draw(buffer);
    const node = current = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(ctx.destination);
    node.onended = () => {
      if(token !== serial)return;
      node.disconnect();
      current = null;
      cancelAnimationFrame(raf);
      if(queue.length)timer = setTimeout(()=>listen(queue[0],queue.slice(1)),350);
      else stop();
    };
    $('#state').textContent = (modes[part]||variants[id]||id)+'　正在播放';
    const at = ctx.currentTime;
    node.start(at);
    function animate(){
      $('#needle').style.left = Math.min(100,(ctx.currentTime-at)*100/buffer.duration)+'%';
      raf = requestAnimationFrame(animate);
    }
    animate();
  } catch {
    if(token !== serial)return;
    stop();
    $('#state').textContent = '加载失败，点编号重试';
  }
}
groups.push(['M','素材对照','CC0 · 剪辑混音']);
for(const [group,name,note] of groups){
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = '<div class="label"><b>'+name+'</b><small>'+note+'</small></div>';
  if(group==='M'){
    const credits=document.createElement('a');
    credits.href='./reference/credits.json';
    credits.textContent='Mekaal × BMacZero ↗';
    row.append(credits);
  }
  const ids=group==='W'?weightReview:group==='F'?['F1','F3']:group==='M'?['M1']:[1,2,3].map(n=>group+n);
  for(const id of ids){
    const cell = document.createElement('div');
    cell.className = 'cell';
    const play = document.createElement('button'), star = document.createElement('button');
    play.textContent = id;
    if(variants[id]){
      const hint=document.createElement('small');
      hint.textContent=variants[id];
      cell.append(hint);
    }
    play.onclick = () => listen(id);
    buttons.set(id,play);
    star.className = 'fav';
    star.setAttribute('aria-label','收藏 '+id);
    function mark(){
      star.textContent = stars.has(id)?'★':'☆';
      star.setAttribute('aria-pressed',stars.has(id));
    }
    star.onclick = () => {
      if(stars.has(id)) stars.delete(id); else stars.add(id);
      mark();
      try{localStorage.setItem(key,JSON.stringify([...stars]));}catch{$('#state').textContent='收藏仅本次有效';}
    };
    mark();
    cell.append(play,star);
    row.append(cell);
  }
  $(group==='W'?'#round':group==='M'?'#compare':'#archive').append(row);
}
$('#play').onclick = () => busy ? stop() : listen(selected, [], selectedPart);
$('#sequence').onclick = () => {
  const [first,...rest]=weightReview.includes(selected)?weightReview:[1,2,3].map(n=>selected[0]+n);
  listen(first,rest);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
window.addEventListener('pagehide',stop);
for (const b of document.querySelectorAll('[data-part]')){
  b.onclick=()=>listen(selected,[],b.dataset.part);
}
show(selected);
$('#state').textContent = variants[selected] || '点编号试听';
const first = selected;
fetch(folder(first)+(first==='M1'?'credits.json':'manifest.json')).then(r=>r.json()).then(m=>{
  if(serial || selected !== first)return;
  const item = first==='M1'?m:m.items.find(x=>x.id===first);
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d', item.peaks.map((p,i)=>{
    const h = Math.max(.6, Math.sqrt(p/255)*41);
    return 'M'+(i*4+2)+' '+(42-h)+'v'+(h*2);
  }).join(''));
  $('svg').append(path);
  $('#time').textContent = item.duration.toFixed(2)+' s';
}).catch(()=>{});
