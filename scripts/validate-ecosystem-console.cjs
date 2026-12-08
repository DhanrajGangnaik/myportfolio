const fs=require('node:fs'),assert=require('node:assert/strict');const {chromium,firefox,webkit}=require('/private/tmp/portfolio-qa/node_modules/playwright');
(async()=>{const report=[];for(const [name,type]of Object.entries({chromium,firefox,webkit})){
 const b=await type.launch(name==='chromium'?{channel:'chrome'}:{});
 for(const width of [1440,390]){
  const p=await b.newPage({viewport:{width,height:1000}}),errors=[],failed=[];
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)failed.push({url:r.url(),status:r.status()});});
  await p.goto('http://localhost:3001');await p.waitForFunction(()=>document.querySelector('.engineering-ecosystem')?.dataset.ready==='true');await p.locator('.engineering-ecosystem').scrollIntoViewIfNeeded();
  await p.locator('.eco-domain-control[data-domain=languages]').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('.engineering-ecosystem').dataset.state==='active');
  await p.waitForFunction(()=>[...document.querySelectorAll('.eco-technology img')].every(i=>i.complete&&i.naturalWidth>0));
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);report.push({browser:name,width,loadedLogos:await p.locator('.eco-technology img').count(),consoleErrors:errors,httpErrors:failed});await p.close();
 }
 await b.close();}
 fs.writeFileSync('artifacts/ecosystem/console.json',JSON.stringify(report,null,2));console.log('No console, runtime or HTTP errors; local logo images loaded in every engine');
})().catch(e=>{console.error(e);process.exit(1)});
