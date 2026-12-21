import './sortie-skip.css';
import {chinese} from './campaign-release';

export function styleSkip(button:HTMLButtonElement,zh:boolean,label:string){
 button.dataset.skip='true';button.classList.add('live-sortie-skip');
 button.style.removeProperty('top');button.style.removeProperty('bottom');
 button.innerHTML='<svg class="skip-skin" viewBox="0 0 104 32" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M10 1H96L103 8V24L95 31H1V10Z" fill="#0b1622" fill-opacity=".78" stroke="#647f93" stroke-width="1"/><path d="M11 3H94L100 9V23L94 28H4V11Z" fill="#1e3448" fill-opacity=".75"/><path d="M11 2H34L30 4H8Z" fill="#b0c4d4"/><path d="M6 27H92L98 22" stroke="#63839c" stroke-opacity=".7" fill="none"/></svg><span>SKIP</span><svg class="skip-glyph" viewBox="0 0 28 20" aria-hidden="true" focusable="false"><path d="M2 3L13 10L2 17ZM13 3L24 10L13 17Z" fill="currentColor"/><path d="M26 3V17" stroke="currentColor" stroke-width="2"/></svg>';
 button.querySelector('span')!.textContent=zh?'跳过':'SKIP';
 button.setAttribute('aria-label',zh?'跳过':label);
}
export function sortieSkip(){
 const button=document.createElement('button');button.type='button';
 styleSkip(button,chinese,'Skip sortie to battle');
 return button;
}
