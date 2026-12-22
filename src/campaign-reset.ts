import {chinese as zh} from './campaign-release';
import {requestCampaignReset,screening} from './lifeline-save';

export function mountCampaignReset(panel:HTMLDialogElement){
 if(screening)return;
 const status=panel.querySelector<HTMLElement>('#title-option-status')!;
 const body=panel.querySelector<HTMLElement>('.title-panel-body')!;
 const footer=panel.querySelector<HTMLElement>('.title-panel-footer')!;
 const row=document.createElement('div');
 row.className='title-option-row';
 row.innerHTML='<span>'+(zh?'战役存档':'CAMPAIGN SAVE')+'</span><button type="button" id="title-reset">'+(zh?'初始化存档':'RESET SAVE')+'</button>';
 status.before(row);
 const reset=row.querySelector('button')!;
 const confirm=document.createElement('section');
 confirm.id='title-reset-panel';confirm.hidden=true;
 confirm.innerHTML=`<h3>${zh?'初始化战役存档？':'Reset campaign save?'}</h3>
  <p id="title-reset-warning">${zh?'战役将从序章重新开始。本浏览器中的战役进度、战报、编队、研究点、已解锁科技和整备记录都将清除。此操作无法撤销。':'This erases campaign progress, reports, lineup, RP, research and equipment in this browser. You’ll restart at the prologue. This cannot be undone.'}</p>
  <p>${zh?'保留语言、音乐、显示设置和自由对战数据。':'Language, music, display settings and Free Play data stay intact.'}</p>
  <div><button id="title-reset-confirm" type="button" aria-describedby="title-reset-warning">${zh?'确认初始化':'ERASE SAVE'}</button>
  <button id="title-reset-cancel" data-back type="button" aria-describedby="title-reset-warning">${zh?'取消':'CANCEL'}</button></div>`;
 panel.append(confirm);
 const erase=confirm.querySelector<HTMLButtonElement>('#title-reset-confirm')!;
 const cancel=confirm.querySelector<HTMLButtonElement>('#title-reset-cancel')!;
 const messages={
  empty:zh?'当前没有需要初始化的战役进度。':'No campaign progress to reset.',
  incompatible:zh?'无法识别该存档，原记录已保留。':'Unrecognized save. Your data has been kept.',
  unavailable:zh?'无法访问存储，初始化失败。':'Storage unavailable. Could not reset the save.',
  changed:zh?'存档已发生变化，请重新确认。':'The save changed. Review it before trying again.',
  done:zh?'存档已初始化。下次选择「战役」将从序章开始。':'Save reset. Select Campaign to start at the prologue.'
 };
 function back(){
  erase.onclick=null;confirm.hidden=true;body.hidden=false;footer.hidden=false;
  if(panel.open)reset.focus();
 }
 reset.onclick=()=>{
  const request=requestCampaignReset();
  if(typeof request==='string'){status.textContent=messages[request];return}
  status.textContent='';body.hidden=true;footer.hidden=true;confirm.hidden=false;
  cancel.focus();
  erase.onclick=()=>{
   if(!panel.open||confirm.hidden)return;
   const result=request();
   back();status.textContent=messages[result];
   if(result==='done')document.getElementById('life-unsaved')?.remove();
  };
 };
 cancel.onclick=back;
 panel.addEventListener('cancel',event=>{if(!confirm.hidden){event.preventDefault();back()}});
 panel.addEventListener('close',()=>{if(!confirm.hidden)back()});
}
