export {};
// The archive never enters the game or the current Studio's module graph.
const query=new URLSearchParams(location.search);
const archive=query.get('archive');
if(archive&&/^p(?:[1-9]|10)$/.test(archive)&&query.get('plates')==='1'&&query.get('cut')!=='165'){
 const path=new URL('./pv-archive/'+archive,location.href).href;
 const style=document.createElement('link');
 style.rel='stylesheet';style.href=path+'.css';document.head.append(style);
 import(/* @vite-ignore */ path+'.js').catch(error=>{
  console.error(error);
  const link=document.createElement('a');
  query.delete('archive');link.href='?'+query;
  link.textContent='此构建未包含历史演出，打开当前 Studio';
  document.getElementById('studio')!.replaceChildren(link);
 });
}else void import('./studio');
