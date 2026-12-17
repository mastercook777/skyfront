import type {SceneScope} from './scene-scope';
// A short-lived, isolated still of the *actual* outgoing Hub. No second WebGL context,
// no invented runway hold plate. Freeze the rendered canvases before scope disposal.
export function captureHub(owner:SceneScope,styles:HTMLElement[]){
 const source=document.getElementById('hangar');if(!source)return null;
 owner.refreshSnapshot();
 if(owner.departureLink){
  // Copy only the last submitted deck frame and any visible cut-in.
  // No cloned menus, review controls or concurrent WebGL renderer.
  const frame=source.querySelector<HTMLCanvasElement>('#hangar-scene canvas');
  const layers=source.querySelectorAll<HTMLCanvasElement>('.dep-board:not([hidden])');
  if(frame?.width){
   const cover=document.createElement('div'),still=document.createElement('canvas');
   cover.id='runtime-departure';cover.dataset.source=owner.departureLink.skipped?'skip':'sky';
   cover.setAttribute('aria-hidden','true');
   still.width=frame.width;still.height=frame.height;
   const pen=still.getContext('2d');
   if(pen){
    pen.drawImage(frame,0,0);
    for(const layer of layers)pen.drawImage(layer,0,0,still.width,still.height);
    cover.append(owner.departureLink.skipped?still:owner.departureLink.passage(still));return cover;
   }
  }
 }
 const cover=document.createElement('div');cover.id='runtime-departure';cover.dataset.source='hub-frame';cover.setAttribute('aria-hidden','true');
 const shadow=cover.attachShadow({mode:'closed'}),sheet=document.createElement('style');
 sheet.textContent=styles.map(node=>{
  const css=(node as HTMLStyleElement|HTMLLinkElement).sheet;
  try{return Array.from(css?.cssRules??[]).map(rule=>rule.cssText).join('\n').replace(/url\((["']?)([^)"']+)\1\)/g,(match,_quote,url:string)=>{if(url.startsWith('#')||url.startsWith('data:')||url.startsWith('blob:'))return match;try{return 'url("'+new URL(url,css?.href??location.href).href+'")';}catch{return match;}});}
  catch{return node.textContent??'';}
 }).join('\n').replace(/:root\b/g,':host');
 const clone=source.cloneNode(true) as HTMLElement;
 const originalCanvases=source.querySelectorAll('canvas'),copiedCanvases=clone.querySelectorAll('canvas');
 originalCanvases.forEach((canvas,i)=>{const copy=copiedCanvases[i];if(!copy||!canvas.width||!canvas.height||!canvas.getClientRects().length)return;copy.width=canvas.width;copy.height=canvas.height;try{copy.getContext('2d')?.drawImage(canvas,0,0);}catch{/* underlying approved art remains */}});
 // Decoded blob images are owned by the old scene; copy their pixels rather
 // than relying on a revoked URL or another async image load after teardown.
 const originalImages=source.querySelectorAll('img'),copiedImages=clone.querySelectorAll('img');
 originalImages.forEach((image,i)=>{
  const copy=copiedImages[i];if(!copy||!image.complete||!image.naturalWidth||!image.getClientRects().length||!image.src.startsWith('blob:'))return;
  const canvas=document.createElement('canvas'),ratio=Math.min(1,1440/image.naturalWidth);
  canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
  try{canvas.getContext('2d')?.drawImage(image,0,0,canvas.width,canvas.height);const style=getComputedStyle(image);for(let k=0;k<style.length;k++){const prop=style.item(k);canvas.style.setProperty(prop,style.getPropertyValue(prop));}canvas.id=copy.id;canvas.className=copy.className;copy.replaceWith(canvas);}catch{/* retain cached image */}
 });
 const inherited=getComputedStyle(source);cover.style.fontFamily=inherited.fontFamily;cover.style.color=inherited.color;
 clone.inert=true;shadow.append(sheet,clone);return cover;
}
