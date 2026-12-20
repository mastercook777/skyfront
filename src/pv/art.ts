// Concept plates are deliberately opt-in. They never replace a frame of the playable cut.
export function mountArt(pause:()=>void){
 const panel=document.createElement('dialog');
 panel.id='pv-art';
 panel.innerHTML=`<div class="art-nav"><strong>场景原画候选</strong><button data-case="07">07 自由港</button><button data-case="14">14 / 22 机场</button><button id="close-art" aria-label="关闭">✕</button></div>
 <div class="proof"><img alt="场景原画"><img alt="战后机场" id="ruins"><span></span></div>
 <div id="wipe"><b>14　停航</b><input type="range" aria-label="比较机场战前战后" value="50" min="0" max="100"><b>22　战后</b></div>
 <small></small>`;
 document.body.append(panel);
 const base=panel.querySelector('img')!,after=panel.querySelector<HTMLImageElement>('#ruins')!;
 const slider=panel.querySelector('input')!;
 slider.oninput=()=>{panel.style.setProperty('--split',(100-Number(slider.value))+'%')};
 const show=(id:string)=>{
  pause();
  const port=id==='07';
  panel.classList.toggle('harbor',port);
  base.src='./pv-review/r2/'+(port?'CG04':'CG08')+'.webp';
  base.alt=port?'内海自由港':'停航的机场';
  if(!port)after.src='./pv-review/r2/CG12.webp';
  panel.querySelector('small')!.textContent=port?'CG04　/　吊机、航道与远城　·　构图候选，待拆层':'CG08 × CG12　/　拖动滑杆对照窗格与塔台　·　候选，未换入正片';
  for(const b of panel.querySelectorAll<HTMLButtonElement>('[data-case]'))b.ariaPressed=String((b.dataset.case==='07')===port);
  if(!panel.open)panel.showModal();
 };
 for(const b of panel.querySelectorAll<HTMLButtonElement>('[data-case]'))b.onclick=()=>show(b.dataset.case!);
 panel.querySelector<HTMLButtonElement>('#close-art')!.onclick=()=>panel.close();
 panel.onclose=()=>{const link=new URL(location.href);link.searchParams.delete('art');history.replaceState(null,'',link)};
 document.getElementById('art-open')!.onclick=()=>show(document.querySelector('canvas')?.dataset.shot==='07'?'07':'14');
 const deep=new URL(location.href).searchParams.get('art');
 if(deep==='07'||deep==='14')show(deep);
 return panel;
}
