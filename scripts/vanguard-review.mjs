import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
const out='output/playwright/'+(process.argv[2]||'review')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:process.env.COMPACT?{width:960,height:620}:{width:1440,height:884}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await page.goto(process.env.LAB_URL||'http://127.0.0.1:5187/vanguard.html')
 await page.waitForSelector('main[data-frame]')
 if(!process.env.COMPACT)console.log(await page.locator('body').ariaSnapshot())
 const views=process.argv.slice(3)
 for(const action of views.length?views:['studio','high','battle','bay','front','head','side','back','bench']){
  if(action==='sweep'){
   const size=page.viewportSize()
   await page.setViewportSize({width:844,height:390})
   await page.selectOption('#view','studio')
   await page.selectOption('#pose','fold')
   const phase=page.locator('#phase')
   for(const p of [0,18,40,60,74,90,100]){
    await phase.evaluate((el,v)=>{el.value=String(v*10);el.dispatchEvent(new Event('input'))},p)
    await page.getByText(p+'%',{exact:true}).waitFor()
    await page.screenshot({path:out+'/phase-'+p+'.png'})
   }
   await page.click('#play')
   await page.waitForFunction(()=>Number(document.querySelector('#phase').value)<850)
   await page.click('#play')
   const paused=await phase.inputValue()
   await page.waitForTimeout(150)
   if(paused!==await phase.inputValue())throw Error('Unexpected motion after pause')
   await page.click('#parts')
   await page.click('#clay')
   if(await page.locator('#parts').getAttribute('aria-pressed')!=='false')throw Error('Highlight mode stuck')
   await page.click('#clay')
   await page.setViewportSize(size)
   console.log('Flight scrub, playback and display modes OK')
   continue
  }
  if(action==='bench'){
   const data=await page.evaluate(()=>window.measureVanguard())
   console.log(data)
   await writeFile(out+'/metrics.json',JSON.stringify(data,null,2))
   continue
  }
  const [view,pose='idle',clay]=action.split('-')
  await page.selectOption('#view',view)
  await page.selectOption('#pose',pose)
  if(clay)await page.click('#'+clay)
  await page.waitForFunction(v=>document.querySelector('main').dataset.frame===v,view+'-'+pose)
  await page.screenshot({path:out+'/'+action+'.png',timeout:60000})
  console.log(action,await page.textContent('output'))
  if(clay)await page.click('#'+clay)
 }
 if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}
