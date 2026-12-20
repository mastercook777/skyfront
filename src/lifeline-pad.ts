import {PadInput,connectedPad,padKeys as k,padFocus,padConfirm} from './gamepad';
import type {SceneScope} from './scene-scope';
export function menuPad(scope:SceneScope,root:HTMLElement){
 const pad=new PadInput();
 function tick(){
  const p=pad.read(connectedPad(),!document.hidden&&root.isConnected&&!root.closest('[hidden],[inert]'));
  if(p.active){
   if(p.pressed(k.up)||p.pressed(k.left)||p.navStep<0)padFocus(root,-1);
   else if(p.pressed(k.down)||p.pressed(k.right)||p.navStep>0)padFocus(root,1);
   else if(p.pressed(k.confirm)){padFocus(root,0);padConfirm(root);}
   else if(p.pressed(k.load))root.querySelector<HTMLElement>('[data-back]')?.click();
  }
  scope.frame(tick);
 }
 scope.frame(tick);
}