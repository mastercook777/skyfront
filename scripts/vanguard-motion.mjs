import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out='output/playwright/r2-motion'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(process.env.LAB_URL||'http://127.0.0.1:5187/vanguard.html')
 await page.waitForSelector('main[data-frame]')
 const capture=name=>page.screenshot({path:out+'/'+name+'.png'})
 const seconds=async()=>Number(await page.locator('main').getAttribute('data-seconds'))
 for(const action of ['idle','walk','run','aim','slash','fold']){
  await page.selectOption('#pose',action)
  await page.tap('#play')
  const frames=action==='fold'?[.245,.93,1.57,2.22,2.77,3.34,3.84]:[.12,.47]
  let first
  for(const time of frames){
   await page.waitForFunction(x=>Number(document.querySelector('main').dataset.seconds)>=x,time)
   const png=await capture(action+time)
   if(!first)first=png
   else assert(!first.equals(png),action+' did not advance')
  }
  await page.tap('#play')
  const t=await seconds()
  await page.waitForTimeout(125)
  assert.equal(await seconds(),t)
  console.log(action,'played and paused at',t)
 }
 await page.selectOption('#pose','idle')
 await page.tap('#orbit')
 await page.waitForFunction(()=>Number(document.querySelector('main').dataset.seconds)>.7)
 await page.tap('#play')
 await page.tap('#reset')
 assert.equal(await seconds(),0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
