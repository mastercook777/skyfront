// A browser-only module substitution. No editor or production route receives this code.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
const out='output/playwright/r2-match'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader']})
const data=[]
try{
 for(const id of ['A','B']){
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  await page.route(/\/src\/main\.ts(\?.*)?$/, async route=>{
   const response=await route.fetch()
   const js=await response.text()
   const candidate=id==='B'
   if(!js.includes('const mech = createMech();')||!js.includes('poseMech(mech,'))throw Error('Unexpected game entry')
   const imports=candidate?"import {refine} from '/src/astra/refine.ts';import {poseStudy} from '/src/astra/balance.ts';":"import {refit} from '/src/astra/armor.ts';"
   const body=imports+'\n'+js.replace('const mech = createMech();','const mech = '+(candidate?'refine':'refit')+'(createMech(),false);')
    .replace('poseMech(mech,',candidate?'poseStudy(mech,':'poseMech(mech,')
   await route.fulfill({response,body})
  })
  await page.goto('http://127.0.0.1:5187/game.html')
  await page.locator('#startBattle').click()
  await page.locator('#deckLaunch').click()
  await page.waitForSelector('#game[data-session="match"]')
  await page.locator('#transform').click({timeout:20000})
  await page.waitForSelector('#transform[aria-pressed="true"]')
  await page.waitForTimeout(2100)
  await page.screenshot({path:out+'/'+id+'.png'})
  const result=await page.evaluate(async()=>{
   const times=[]
   let prev=0
   for(let i=0;i<=120;i++){
    const now=await new Promise(resolve=>requestAnimationFrame(resolve))
    if(i)times.push(now-prev)
    prev=now
   }
   const canvas=document.querySelector('#viewport canvas')
   return {fps:120000/times.reduce((a,b)=>a+b),p95:times.sort((a,b)=>a-b)[113],canvas:[canvas?.width,canvas?.height],mode:document.querySelector('#game').dataset.session,ground:document.querySelector('#transform').ariaPressed}
  })
  const study=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name).filter(s=>s.includes('/astra/')))
  if(!study.some(s=>s.includes('armor.ts'))||study.some(s=>s.includes('refine.ts'))!==(id==='B'))throw Error('Unexpected model loaded')
  if(errors.length||result.ground!=='true')throw Error(JSON.stringify({errors,result}))
  console.log(id,result)
  data.push({id,...result})
  await page.close()
 }
 await writeFile(out+'/metrics.json',JSON.stringify(data,null,2))
}finally{await browser.close()}
