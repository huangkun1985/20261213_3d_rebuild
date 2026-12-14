import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({viewport:{width:+process.env.W||1280,height:+process.env.H||800}})
p.on('pageerror',e=>console.log(e))
p.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,600))})
p.setDefaultTimeout(35000)
try{
await p.goto(new URL('../index.html',import.meta.url).href)
for (let step of process.argv.slice(2)){
 if(step.startsWith('+')){await p.waitForTimeout(360);await p.screenshot({path:'output/'+step.slice(1)+'.png'})}
 else if(step.startsWith('!'))await p.selectOption('#trace',step.slice(1))
 else await p.locator('[data-a="'+step+'"]').first().click()
}
}finally{await browser.close()}
