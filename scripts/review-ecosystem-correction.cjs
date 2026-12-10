// Browser evidence for the visual correction; uses the existing local QA install.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { firefox } = require('/private/tmp/portfolio-qa/node_modules/playwright');
const dir = 'artifacts/ecosystem-correction';
const base = process.env.QA_BASE_URL || 'http://localhost:3000';
const registry = require('../src/data/technology-stack.json');
async function ready(page) {
  await page.goto(base);
  await page.locator('.engineering-ecosystem[data-ready=true]').waitFor();
  await page.locator('.engineering-ecosystem').scrollIntoViewIfNeeded();
  await page.waitForTimeout(2000);
  await page.addStyleTag({content:'.skip-link,.scroll-progress,nextjs-portal{visibility:hidden!important}'});
  await page.evaluate(() => {
    window.ecoReview = { reactions: [], performance: [], activations: [] };
    const root = document.querySelector('.engineering-ecosystem');
    for (const [event, key] of [['reaction','reactions'],['performance','performance'],['activation','activations']])
      root.addEventListener(`ecosystem:${event}`, e => window.ecoReview[key].push(e.detail));
  });
}
async function select(page, id) {
  await page.locator(`.eco-domain-control[data-domain="${id}"]`).focus();
  await page.keyboard.press('Enter');
}
async function state(page, expected) {
  await page.waitForFunction(s => document.querySelector('.engineering-ecosystem').dataset.state === s, expected);
}
async function capture(page, name) {
  await page.locator('.engineering-ecosystem').scrollIntoViewIfNeeded();
  await page.screenshot({path:`${dir}/${name}.png`});
  await page.locator('.engineering-ecosystem').screenshot({path:`${dir}/${name}-diagram.png`});
}
async function bounds(page) {
  return page.locator('.eco-technology:not([data-compact=true])').evaluateAll(elements => {
    const stage = document.querySelector('.eco-stage').getBoundingClientRect();
    return elements.map(e => {const b=e.getBoundingClientRect(); return {id:e.parentElement.dataset.technology,x:b.x-stage.x,y:b.y-stage.y,w:b.width,h:b.height,stageW:stage.width,stageH:stage.height};});
  });
}
async function checkBounds(page) {
  const items = await bounds(page);
  for (const a of items) {
    assert.ok(a.x>=0 && a.y>=0 && a.x+a.w<=a.stageW && a.y+a.h<=a.stageH, `clipped ${a.id}`);
    for(const b of items) if(a.id!==b.id) assert.ok(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y, `overlap ${a.id}/${b.id}`);
  }
  return items.length;
}
(async () => {
  fs.mkdirSync(`${dir}/recordings`,{recursive:true});
  const browser=await firefox.launch();
  const report={desktop:[],mobile:[],errors:[]};
  for(const [w,h] of [[1440,900],[1920,1080],[390,844]].filter(([w])=>!process.env.QA_WIDTH || w===Number(process.env.QA_WIDTH))) {
    const mobile=w<720;
    const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:mobile,recordVideo:{dir:`${dir}/recordings`,size:{width:w,height:h}}});
    const page=await context.newPage();
    page.on('pageerror',e=>report.errors.push(e.message));
    await ready(page);
    await capture(page,`idle-${w}`);
    const count=await checkBounds(page);
    assert.equal(await page.locator('.eco-tech-hit').count(),69);
    assert.equal(await page.locator('.eco-domain-control').count(),10);
    await page.waitForTimeout(3500); // independent idle-core animation inspection
    assert.equal(await page.locator('.engineering-ecosystem').getAttribute('data-running'),'true');
    const initial=await page.locator('.eco-tech-hit').evaluateAll(es=>es.map(e=>[e.dataset.technology,e.style.left,e.style.top]));
    await select(page,'languages'); await state(page,'active');
    await page.waitForTimeout(800);
    await capture(page,`selected-${w}`);
    await checkBounds(page);
    if(!mobile) {
      assert.equal(await page.locator('.engineering-ecosystem').getAttribute('data-focused'),'false');
      assert.deepEqual(await page.locator('.eco-tech-hit').evaluateAll(es=>es.map(e=>[e.dataset.technology,e.style.left,e.style.top])),initial);
      await page.locator('.eco-tech-hit[data-technology=python]').hover();
      await page.waitForTimeout(300);
      await capture(page,`hover-${w}`);
    }
    for(const id of ['networking','web3','security','ai']) {await select(page,id);await page.waitForTimeout(120);}
    await state(page,'active'); await page.waitForTimeout(700);
    await capture(page,`switched-${w}`); await checkBounds(page);
    await page.locator('.eco-core-interaction').click(); await state(page,'idle'); await page.waitForTimeout(900);
    await capture(page,`restored-${w}`);
    assert.equal(await page.locator('.engineering-ecosystem').getAttribute('data-focused'),'false');
    const evidence=await page.evaluate(()=>window.ecoReview);
    assert.equal(new Set(evidence.reactions.map(r=>r.signature)).size,evidence.reactions.length);
    (mobile?report.mobile:report.desktop).push({width:w,height:h,visibleLogos:count,...evidence});
    const video=page.video(); await context.close(); fs.renameSync(await video.path(),`${dir}/recordings/${mobile?'mobile':'desktop'}-${w}.webm`);
    console.log(`Validated ${w}×${h}`);
  }
  const reduced=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await ready(reduced);
  for(const domain of registry.categories) {await select(reduced,domain.id);await checkBounds(reduced);}
  await reduced.keyboard.press('Escape');
  assert.equal(await reduced.locator('.engineering-ecosystem').getAttribute('data-active'),'');
  await reduced.close();
  assert.deepEqual(report.errors,[]);
  fs.writeFileSync(`${dir}/browser-review-${process.env.QA_WIDTH || "all"}.json`,JSON.stringify(report,null,2));
  await browser.close();
  console.log('Pause, selection, rapid switching, core reset, all mobile domains, reduced motion, bounds, registry and browser errors passed');
})().catch(e=>{console.error(e);process.exit(1)});
