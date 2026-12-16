// Action keys use the destination silhouette, like the battle transform control.
const glyphs={
 fighter:'M16 1 18 5 19 12 29 20 29 23 19 20 18 25 22 29 21 30 16 28 11 30 10 29 14 25 13 20 3 23 3 20 13 12 14 5Z M8 12H10V15L8 17Z M22 12H24V17L22 15Z',
 mech:'M4 4 13 10 16 7 19 10 28 4 23 12 22 18 19 21 13 21 10 18 9 12Z M3 20 9 18 14 24 18 24 23 18 29 20 31 27 25 27 23 30 9 30 7 27 1 27Z M11 13 12 16 16 17 20 16 21 13 16 14Z',
 lift:'M5 4H8V19H5Z M24 4H27V19H24Z M16 3 22 10H18V17H14V10H10Z M3 21H29V24H3Z M9 26H23L20 29H12Z'
};
export function dockKey(form:boolean){
 const button=document.createElement('button');
 button.type='button';button.className=form?'dock-preview dock-form':'dock-preview';
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('fill-rule','evenodd');svg.append(path);
 const action=document.createElement('small'),target=document.createElement('span');
 button.append(svg,action,target);
 return {button,set(caption:string,label:string,icon:keyof typeof glyphs){
  path.setAttribute('d',glyphs[icon]);action.textContent=caption;target.textContent=label;
  button.setAttribute('aria-label',caption+' '+label);
 }};
}
