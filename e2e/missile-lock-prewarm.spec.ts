import {test,expect} from '@playwright/test';

for(const mode of ['sim','battle'] as const)test('cold missile lock prewarm: '+mode,async({page})=>{
 test.setTimeout(150000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const w=window as typeof window&{radarShaderSubmissions:number};w.radarShaderSubmissions=0;
  const prototypes=[window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype].filter(Boolean);
  for(const p of new Set(prototypes)){
   const original=p.shaderSource;
   p.shaderSource=function(shader:WebGLShader,source:string){
    if(source.includes('float sweep=(1.-smoothstep(0.,1.12,d))'))w.radarShaderSubmissions++;
    return original.call(this,shader,source);
   };
  }
 });
 if(mode==='sim'){
  await page.goto('/game.html?sim=1&course=weapons');
  await expect(page.locator('#game')).toHaveAttribute('data-sim-build','ready',{timeout:40000});
 }else{
  await page.goto('/?preview=title');
  await page.locator('#title-start').click({timeout:45000});
  await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:35000});
  await page.locator('#mission').click();await page.locator('#sortie').click();
  await page.locator('.live-sortie-skip').click({timeout:35000});
  await expect(page.locator('#game')).toHaveAttribute('data-sortie-phase','playing',{timeout:25000});
 }
 const overlay=page.locator('#lockOverlay'),reticles=overlay.locator('.missileLockReticle');
 await expect(overlay).toHaveAttribute('data-warm','ready');await expect(overlay).toHaveAttribute('data-searching','false');
 await expect(reticles).toHaveCount(4);await expect(overlay.locator('.missileLockReticle:not([hidden])')).toHaveCount(0);
 const shaderCount=await page.evaluate(()=> (window as any).radarShaderSubmissions as number);
 expect(shaderCount).toBeGreaterThan(0);
 // Cancel instead of firing, so the second press tests exactly the same lock path.
 for(let i=0;i<2;i++){
  await page.keyboard.down('f');
  try{
   await expect(overlay).toHaveAttribute('data-searching','true');
   if(mode==='sim')await expect(overlay.locator('.missileLockReticle[data-locked=true]').first()).toBeVisible({timeout:10000});
   await expect(reticles).toHaveCount(4);
   expect(await page.evaluate(()=> (window as any).radarShaderSubmissions)).toBe(shaderCount);
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
   await expect(overlay).toHaveAttribute('data-searching','false');
   await expect(overlay.locator('.missileLockReticle:not([hidden])')).toHaveCount(0);
  }finally{await page.keyboard.up('f');}
 }
 expect(errors).toEqual([]);
});
