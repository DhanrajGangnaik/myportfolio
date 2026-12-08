const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {firefox}=require('/private/tmp/portfolio-qa/node_modules/playwright');
(async()=>{const browser=await firefox.launch(),page=await browser.newPage({viewport:{width:1040,height:1040}});
 const files=fs.readdirSync('artifacts/ecosystem').filter(f=>/^formation-\d\d-(engage|retract)\.png$/.test(f)).sort();assert.equal(files.length,20);
 const cards=files.map(file=>`<figure><img src="data:image/png;base64,${fs.readFileSync('artifacts/ecosystem/'+file).toString('base64')}"><figcaption>${file.replace('.png','')}</figcaption></figure>`).join('');
 await page.setContent(`<style>body{margin:0;background:#08090b;color:#a1a1aa;font:10px monospace}main{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}figure{margin:0;padding:5px}img{display:block;width:100%;aspect-ratio:1;object-fit:contain}figcaption{text-align:center;padding:5px}</style><main>${cards}</main>`);
 await page.screenshot({path:'artifacts/ecosystem/formation-study.png',fullPage:true});
 const metadata=[];
 for(const [file,width,height,times]of [['desktop-energy-cycle.webm',1280,1280,[3,7,11,14.5]],['mobile-energy-cycle.webm',390,844,[2,5,8,11]]]){
  await page.setViewportSize({width,height});await page.goto('file://'+path.resolve('artifacts/ecosystem/recordings/'+file));const video=page.locator('video');
  await video.evaluate(async v=>{v.muted=true;v.controls=false;v.pause();if(v.readyState<1)await new Promise(r=>v.addEventListener('loadedmetadata',r,{once:true}));});
  const m=await video.evaluate(v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight}));assert.ok(m.duration>5);metadata.push({file,...m});
  for(const time of times){await video.evaluate(async(v,t)=>{const done=new Promise(r=>v.addEventListener('seeked',r,{once:true}));v.currentTime=Math.min(t,v.duration-.2);await done;},time);await video.screenshot({path:`artifacts/ecosystem/${file.startsWith('desktop')?'desktop':'mobile'}-video-frame-${time}.png`});}
 }
 fs.writeFileSync('artifacts/ecosystem/media-validation.json',JSON.stringify({formationImages:files.length,recordings:metadata},null,2));await browser.close();console.log('20 formation images and both playable WebM clips verified; intermediate frames extracted');
})().catch(e=>{console.error(e);process.exit(1)});
