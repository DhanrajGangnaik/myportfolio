const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require('/private/tmp/portfolio-qa/node_modules/playwright');
const registry = require('../src/data/technology-stack.json');
const mode = process.env.QA_MODE || 'interactions';
const dir = 'artifacts/ecosystem-rgb';
const base = process.env.QA_BASE_URL || 'http://localhost:3000';
const type = process.env.QA_BROWSER === 'firefox' ? firefox : process.env.QA_BROWSER === 'webkit' ? webkit : chromium;
const mobile = mode === 'mobile';
let requestedDomain = null;
async function ready(page) {
  await page.addInitScript(() => {
    window.gpuAudit = {buffers:0, uploads:0, programs:0, deletedBuffers:0, deletedPrograms:0, draws:0};
    for (const [name,key] of [['createBuffer','buffers'],['bufferData','uploads'],['createProgram','programs'],['deleteBuffer','deletedBuffers'],['deleteProgram','deletedPrograms'],['drawArrays','draws']]) {
      const original = WebGLRenderingContext.prototype[name];
      WebGLRenderingContext.prototype[name] = function(...args) { window.gpuAudit[key]++; return original.apply(this,args); };
    }
  });
  await page.goto(base);
  await page.locator('.engineering-ecosystem[data-ready=true]').waitFor();
  await page.locator('.engineering-ecosystem').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800);
  await page.addStyleTag({content:'.skip-link,.scroll-progress,nextjs-portal{visibility:hidden!important}'});
  await page.evaluate(() => {
    window.rgbReview = {metrics:[], reactions:[], rawFrames:[], running:true};
    const root=document.querySelector('.engineering-ecosystem');
    root.addEventListener('ecosystem:performance',e=>rgbReview.metrics.push(e.detail));
    root.addEventListener('ecosystem:reaction',e=>rgbReview.reactions.push(e.detail));
    let previous=performance.now();
    const frame=now=>{if(!rgbReview.running)return; rgbReview.rawFrames.push(now-previous); previous=now; requestAnimationFrame(frame);};
    requestAnimationFrame(frame);
  });
}
async function select(page,id) {
  requestedDomain = id;
  await page.locator(`.eco-domain-control[data-domain="${id}"]`).focus();
  await page.keyboard.press('Enter');
}
async function state(page, name) {
  await page.waitForFunction(({name,id})=>{
    const root=document.querySelector('.engineering-ecosystem');
    return root.dataset.state===name && (name!=='active' || root.dataset.active===id &&
      [...root.querySelectorAll('.eco-tech-hit[data-revealed=true]')].every(e=>e.dataset.domain===id));
  },{name,id:requestedDomain},{timeout:12000}).catch(async error=>{
    console.log('State failure',await page.locator('.engineering-ecosystem').evaluate(e=>({...e.dataset, technologies:[...e.querySelectorAll('.eco-tech-hit')].filter(x=>x.style.visibility==='visible').map(x=>x.dataset.technology)})));
    await page.screenshot({path:`${dir}/state-failure.png`});
    throw error;
  });
}
async function shot(page,name) {
  await page.locator('.engineering-ecosystem').scrollIntoViewIfNeeded();
  await page.screenshot({path:`${dir}/${name}.png`});
  await page.locator('.engineering-ecosystem').screenshot({path:`${dir}/${name}-diagram.png`});
}
async function uniform(page,name) {
  return page.locator('.eco-particles').evaluate((canvas,name)=>{
    const gl=canvas.getContext('webgl'), program=gl.getParameter(gl.CURRENT_PROGRAM);
    return gl.getUniform(program,gl.getUniformLocation(program,name));
  },name);
}
async function visible(page,id) {
  const elements=page.locator('.eco-tech-hit:visible');
  const ids=await elements.evaluateAll(es=>es.map(e=>e.dataset.technology).sort());
  const expected=id?registry.technologies.filter(t=>t.category===id).map(t=>t.id).sort():[];
  assert.deepEqual(ids,expected);
}
async function bounds(page) {
  const elements=await page.locator('.eco-tech-hit:visible .eco-technology').evaluateAll(es=>{
    const stage=document.querySelector('.eco-stage').getBoundingClientRect();
    return es.map(e=>{const b=e.getBoundingClientRect();return {id:e.parentElement.dataset.technology,x:b.x-stage.x,y:b.y-stage.y,w:b.width,h:b.height,stageW:stage.width,stageH:stage.height};});
  });
  for(const a of elements) {
    assert.ok(a.x>=0 && a.y>=0 && a.x+a.w<=a.stageW && a.y+a.h<=a.stageH,`clipped ${a.id}`);
    for(const b of elements) if(a.id!==b.id) assert.ok(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y,`overlap ${a.id}/${b.id}`);
  }
}
(async()=>{
  fs.mkdirSync(`${dir}/recordings`,{recursive:true});
  const browser=await type.launch(type===chromium?{channel:'chrome'}:{});
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,recordVideo:{dir:`${dir}/recordings`,size:mobile?{width:390,height:844}:{width:1440,height:900}}});
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await ready(page);
  const root=page.locator('.engineering-ecosystem');
  const renderer=await root.getAttribute('data-core-renderer');
  console.log(mode, process.env.QA_BROWSER || 'chromium', renderer);
  const report={mode,browser:process.env.QA_BROWSER||'chromium',renderer,errors};
  await visible(page,null); await shot(page,`${mode}-idle`);
  if(mode.startsWith('endurance')) {
    assert.equal(renderer,'webgl');
    if(mode==='endurance-active') {await select(page,'languages');await state(page,'active');await page.mouse.move(2,2);}
    const before=await page.evaluate(()=>({...gpuAudit}));
    const began=Date.now();
    for(let i=0;i<12;i++) {await page.waitForTimeout(5100); if(i%4===3)console.log(`${mode}: ${Math.round((Date.now()-began)/1000)}s`);}
    report.wallSeconds=(Date.now()-began)/1000;
    assert.ok(report.wallSeconds>=60);
    await visible(page,mode==='endurance-active'?'languages':null);
    const after=await page.evaluate(()=>({...gpuAudit}));
    assert.equal(after.uploads,before.uploads,'geometry uploaded during animation');
    assert.equal(after.programs,before.programs,'shader program reconstructed');
    assert.ok(after.draws-before.draws>2000,'core stopped evolving');
    report.gpuBefore=before;report.gpuAfter=after;
    await shot(page,`${mode}-complete`);
  } else if(mode==='chromatic') {
    assert.equal(renderer,'webgl');
    await select(page,'ai');await page.waitForTimeout(170);
    assert.ok(await uniform(page,'uGlitchIntensity')>.5);await shot(page,'engagement-burst');
    await state(page,'active');await page.waitForTimeout(250);await shot(page,'active-domain-palette');
    await select(page,'networking');await page.waitForTimeout(170);await shot(page,'switch-burst');
    await state(page,'active');await page.waitForTimeout(300);
    for(let i=0;i<10;i++) {
      await select(page,'networking');await page.waitForTimeout(120);
      const power=await page.locator('.eco-tech-hit[data-domain=networking] .eco-technology').evaluateAll(es=>es.map(e=>Number(e.style.getPropertyValue('--energy'))));
      assert.ok(power.every(p=>p>.99),'reselection restarted energy');await visible(page,'networking');
    }
    await shot(page,'reselection-burst');
    await page.locator('.eco-core-interaction').click();await page.waitForTimeout(170);await shot(page,'dissolution-burst');
    await state(page,'idle');await page.waitForTimeout(400);await visible(page,null);
    await select(page,'languages');await page.waitForTimeout(90);await page.locator('.eco-core-interaction').click();
    for(let i=0;i<8;i++) {await page.waitForTimeout(100);await visible(page,null);}
    report.reselections=10;report.cancelledActivation='never revealed technologies';
    assert.equal(await root.getByRole('button',{name:/pause|resume/i}).count(),0);
    const t=await uniform(page,'uTime');await page.waitForTimeout(250);assert.ok(await uniform(page,'uTime')>t);
    await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(800);await shot(page,'desktop-1920-idle');
  } else if(mobile) {
    await page.locator('.eco-core-interaction').tap({position:{x:55,y:60}});
    await page.waitForTimeout(180);
    if(renderer==='webgl') assert.ok(await uniform(page,'uHoverIntensity')>.2);
    await select(page,'languages');await state(page,'active');await page.waitForTimeout(800);
    await visible(page,'languages');await bounds(page);await shot(page,'mobile-focused');
    assert.equal(await root.getAttribute('data-focused'),'true');
    const python=page.locator('.eco-tech-hit[data-technology=python]');
    await python.tap();await page.waitForTimeout(160);
    assert.ok(Number(await python.locator('.eco-technology').evaluate(e=>e.style.getPropertyValue('--local-hover')))>.5);
    const name=await python.locator('.eco-technology').evaluate(e=>getComputedStyle(e,'::before').content);
    assert.equal(name,'"Python"');
    const b=await python.boundingBox();
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2+25);await page.waitForTimeout(120);
    await shot(page,'mobile-tech-touch');
    await select(page,'security');await state(page,'active');await page.waitForTimeout(800);await visible(page,'security');await bounds(page);
    await page.setViewportSize({width:844,height:390});await page.waitForTimeout(850);
    assert.equal(await root.getAttribute('data-focused'),'false');assert.equal(await root.getAttribute('data-mode'),'complete');
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(850);
    await root.scrollIntoViewIfNeeded();await page.locator('.eco-core-interaction').tap();await state(page,'idle');await page.waitForTimeout(850);
    await visible(page,null);await shot(page,'mobile-restored');
    const y=await page.evaluate(()=>scrollY);await page.mouse.wheel(0,250);await page.waitForTimeout(250);assert.ok(await page.evaluate(()=>scrollY)>y,'scroll intercepted');
  } else {
    if(renderer==='webgl') {
      for(let i=0;i<5;i++) {
        await page.locator('.eco-core-interaction').hover({position:{x:55+i*12,y:75}});await page.waitForTimeout(170);
        assert.ok(await uniform(page,'uHoverIntensity')>.6);
        await page.mouse.move(4,4);await page.waitForTimeout(300);
        assert.ok(await uniform(page,'uHoverIntensity')<.10);
      }
      await page.locator('.eco-core-interaction').hover({position:{x:110,y:75}});await page.waitForTimeout(180);await shot(page,'desktop-core-hover');await page.mouse.move(3,3);
    }
    for(const d of registry.categories) {await page.locator(`.eco-domain-control[data-domain="${d.id}"]`).hover();await page.waitForTimeout(40);await visible(page,null);}
    await shot(page,'desktop-domain-hover');
    const hovered=[];
    for(const domain of registry.categories) {
      await select(page,domain.id);await state(page,'active');await page.waitForTimeout(650);await visible(page,domain.id);
      for(const technology of registry.technologies.filter(t=>t.category===domain.id)) {
        const hit=page.locator(`.eco-tech-hit[data-technology="${technology.id}"]`);
        const before=await hit.boundingBox();await hit.hover();await page.waitForTimeout(170);
        const scale=await hit.locator('.eco-technology').evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).a);
        assert.ok(scale>1.10 && scale<1.21,`${technology.id} scale ${scale}`);
        assert.deepEqual(await hit.boundingBox(),before,'moving hit region');await bounds(page);
        hovered.push({id:technology.id,scale});
      }
      await shot(page,`selected-${domain.id}`);
      console.log(`Hovered ${domain.id}`);
    }
    report.hovered=hovered;assert.equal(hovered.length,69);
    await select(page,'languages');await state(page,'active');await page.waitForTimeout(500);await page.mouse.move(3,3);await page.waitForTimeout(500);
    // Find a visible exterior path by scanning between its domain and logo.
    const target=await page.locator('.eco-tech-hit[data-technology=python]').boundingBox();
    const core=await page.locator('.eco-core-interaction').boundingBox();
    const cx=core.x+core.width/2,cy=core.y+core.height/2;
    const tx=target.x+target.width/2,ty=target.y+target.height/2;
    let found=false;
    for(let u=.58;u<.94 && !found;u+=.03) for(const offset of [-10,-5,0,5,10]) {
      await page.mouse.move(cx+(tx-cx)*u+offset,cy+(ty-cy)*u);await page.waitForTimeout(40);
      const values=await page.locator('.eco-tech-hit:visible .eco-technology').evaluateAll(es=>es.map(e=>Number(e.style.getPropertyValue('--local-hover'))));
      if(values.some(v=>v>.25)){found=true;break;}
    }
    assert.ok(found,'direct pathway hover failed');report.pathwayHover=true;await shot(page,'desktop-path-hover');
    for(let i=0;i<20;i++) {const id=registry.categories[i%10].id;await select(page,id);await page.waitForTimeout(70);}
    await state(page,'active');await page.waitForTimeout(650);await visible(page,'systems');await shot(page,'desktop-rapid-switch');
    for(let i=0;i<3;i++){await page.locator('.eco-core-interaction').click();await state(page,'idle');await page.waitForTimeout(250);await visible(page,null);await select(page,'ai');await state(page,'active');}
    await page.locator('.eco-core-interaction').click();await state(page,'idle');await page.waitForTimeout(450);await visible(page,null);await shot(page,'desktop-restored');
    // Offscreen suspension stops GPU draw submission.
    await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(400);const offscreen=await page.evaluate(()=>gpuAudit.draws);await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>gpuAudit.draws),offscreen);
    await root.scrollIntoViewIfNeeded();await page.waitForTimeout(400);
    if(renderer==='webgl') {
      await page.locator('.eco-particles').evaluate(c=>{window.rgbLoseExtension=c.getContext('webgl').getExtension('WEBGL_lose_context');rgbLoseExtension.loseContext();});
      await page.waitForTimeout(250);assert.equal(await root.getAttribute('data-core-renderer'),'canvas-fallback');await shot(page,'context-loss-fallback');
      await page.evaluate(()=>rgbLoseExtension.restoreContext());
      await page.waitForTimeout(400);assert.equal(await root.getAttribute('data-core-renderer'),'webgl');
    }
    await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(200);
    await select(page,'languages');await visible(page,'languages');
    if(renderer==='webgl') {assert.equal(await uniform(page,'uGlitchIntensity'),0); const t=await uniform(page,'uTime');await page.waitForTimeout(300);assert.equal(await uniform(page,'uTime'),t);}
    await page.keyboard.press('Escape');await visible(page,null);await shot(page,'reduced-motion');
    await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(200);
    const before=await page.evaluate(()=>({...gpuAudit}));
    await page.locator('a[href="/blog"]').first().click();await page.waitForTimeout(500);
    const after=await page.evaluate(()=>({...gpuAudit}));
    if(renderer==='webgl') {assert.ok(after.deletedBuffers>before.deletedBuffers);assert.ok(after.deletedPrograms>before.deletedPrograms);}
    report.cleanup={before,after};
  }
  report.evidence=await page.evaluate(()=>{rgbReview.running=false;return {...rgbReview,gpu:gpuAudit};});
  assert.deepEqual(errors,[]);
  fs.writeFileSync(`${dir}/${mode}-${report.browser}.json`,JSON.stringify(report,null,2));
  const video=page.video();await context.close();fs.renameSync(await video.path(),`${dir}/recordings/${mode}-${report.browser}.webm`);
  await browser.close();console.log(`${mode}: passed`);
})().catch(e=>{console.error(e);process.exit(1)});
