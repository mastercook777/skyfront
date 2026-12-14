// A browser-only module substitution. No editor or production route receives this code.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
const flight=process.argv.includes('--flight')
const out='output/playwright/'+(flight?'flight-match':'r2-match')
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
   const candidate=id==='B',advanced=flight||candidate
   if(!js.includes('const mech = createMech();')||!js.includes('poseMech(mech,'))throw Error('Unexpected game entry')
   const imports=advanced?"import {refine} from '/src/astra/refine.ts';import {poseStudy} from '/src/astra/balance.ts';":"import {refit} from '/src/astra/armor.ts';"
   let body=imports+'\n'+js.replace('const mech = createMech();','const mech = '+(advanced?'refine':'refit')+'(createMech(),false);')
    .replace('poseMech(mech,',advanced?'poseStudy(mech,':'poseMech(mech,')
   if(flight&&candidate){
    const bridge='const transformation = new TransformationRig(plane, mech, scene);'
    if(!body.includes(bridge)||!body.includes('const plane = aircraft();'))throw Error('Unexpected flight entry')
    body="import {flightStudy,matchShoulders,packNose} from '/src/astra/flight.ts';\n"+body
     .replace('const plane = aircraft();','const plane = flightStudy(false);')
     .replace(bridge,'matchShoulders(plane,mech);'+bridge+'packNose(transformation);')
   }
   await route.fulfill({response,body})
  })
  await page.goto('http://127.0.0.1:5187/game.html')
  await page.locator('#startBattle').click()
  await page.locator('#deckLaunch').click()
  await page.waitForSelector('#game[data-session="match"]')
  async function change(ground){
   await page.locator('#transform').click({timeout:20000})
   await page.waitForSelector('#transform[aria-pressed="'+ground+'"]')
  }
  if(flight){
   // The match session starts behind an opaque sortie movie.
   await page.locator('#transform[aria-pressed="false"]').click({trial:true,timeout:30000})
   await page.getByText('SKIP',{exact:true}).first().waitFor({state:'hidden'})
  }else await change(true)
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
  if(!study.some(s=>s.includes('armor.ts'))||study.some(s=>s.includes('refine.ts'))!==(flight||id==='B')||study.some(s=>s.includes('flight.ts'))!==(flight&&id==='B'))throw Error('Unexpected model loaded')
  if(flight){
   for(const ground of [true,false]){
    await change(ground)
    await page.waitForTimeout(2200)
    await page.screenshot({path:out+'/'+id+(ground?'-ground':'-return')+'.png'})
   }
  }
  if(errors.length||result.ground!==String(!flight))throw Error(JSON.stringify({errors,result}))
  console.log(id,result)
  data.push({id,...result})
  await page.close()
 }
 await writeFile(out+'/metrics.json',JSON.stringify(data,null,2))
}finally{await browser.close()}
