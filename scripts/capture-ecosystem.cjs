const fs = require("fs");
const assert = require("assert/strict");
const {
  firefox,
} = require("/private/tmp/portfolio-qa/node_modules/playwright");
const dir = "artifacts/ecosystem";
const base = "http://localhost:3001";
const fixed = ".skip-link,.scroll-progress{visibility:hidden!important}";
async function ready(p) {
  await p.goto(base);
  await p.waitForFunction(
    () =>
      document.querySelector(".engineering-ecosystem")?.dataset.ready ===
      "true",
  );
  await p.addStyleTag({ content: fixed });
  await p.locator(".engineering-ecosystem").scrollIntoViewIfNeeded();
}
async function choose(p, id) {
  const e = p.locator(`.eco-domain-control[data-domain=${id}]`);
  await e.scrollIntoViewIfNeeded();
  const q = await e.evaluate((e) => {
    const t = e.parentElement.querySelector("text"),
      b = t.getExtentOfChar(Math.floor(t.textContent.length / 2));
    const p = new DOMPoint(
      b.x + b.width / 2,
      b.y + b.height / 2,
    ).matrixTransform(t.getScreenCTM());
    return { x: p.x, y: p.y };
  });
  await p.mouse.click(q.x, q.y);
  await p.waitForFunction(
    (id) =>
      document.querySelector(".engineering-ecosystem").dataset.active === id,
    id,
  );
}
async function active(p) {
  await p.waitForFunction(
    () =>
      document.querySelector(".engineering-ecosystem").dataset.state ===
      "active",
  );
}
async function idle(p) {
  await p.waitForFunction(
    () =>
      document.querySelector(".engineering-ecosystem").dataset.state === "idle",
  );
}
async function desktopClip() {
  const b = await firefox.launch(),
    c = await b.newContext({
      viewport: { width: 1280, height: 1280 },
      recordVideo: {
        dir: `${dir}/recordings`,
        size: { width: 1280, height: 1280 },
      },
    }),
    p = await c.newPage();
  await ready(p);
  await p.waitForTimeout(1700);
  await p.locator(".eco-domain-control[data-domain=networking]").hover();
  await p.waitForTimeout(350);
  await choose(p, "languages");
  await active(p);
  await p.locator(".eco-tech-hit[data-technology=python]").hover();
  await p.waitForTimeout(500);
  await choose(p, "networking");
  await active(p);
  await p.getByRole("button", { name: /Disengage Networking/ }).click();
  await idle(p);
  await p.waitForTimeout(300);
  const video = p.video();
  await c.close();
  fs.renameSync(
    await video.path(),
    `${dir}/recordings/desktop-energy-cycle.webm`,
  );
  await b.close();
  console.log("desktop video saved");
}
async function repetitionStudy() {
  const b = await firefox.launch(),
    p = await b.newPage({ viewport: { width: 1280, height: 1280 } });
  await ready(p);
  await p.waitForTimeout(1800);
  const root = p.locator(".engineering-ecosystem");
  await root.screenshot({ path: `${dir}/complete-desktop.png`, style: fixed });
  await p.locator(".eco-domain-control[data-domain=networking]").hover();
  await p.waitForTimeout(300);
  await root.screenshot({
    path: `${dir}/desktop-domain-hover.png`,
    style: fixed,
  });
  await p.mouse.move(2, 2);
  await p.evaluate(() => {
    window.reactions = [];
    document
      .querySelector(".engineering-ecosystem")
      .addEventListener("ecosystem:reaction", (e) => reactions.push(e.detail));
  });
  for (let i = 0; i < 10; i++) {
    await choose(p, "languages");
    if (i === 0) {
      for (const [ms, file] of [
        [300, "absorption-frame"],
        [650, "buildup-frame"],
        [600, "transmission-frame"],
      ]) {
        await p.waitForTimeout(ms);
        await root.screenshot({ path: `${dir}/${file}.png`, style: fixed });
      }
    }
    await active(p);
    if (i === 0)
      await root.screenshot({
        path: `${dir}/selected-desktop.png`,
        style: fixed,
      });
    let r = await p.locator(".eco-core-interaction").boundingBox();
    await p.screenshot({
      path: `${dir}/formation-${String(i).padStart(2, "0")}-engage.png`,
      clip: {
        x: r.x - 12,
        y: r.y - 12,
        width: r.width + 24,
        height: r.height + 24,
      },
    });
    if (i === 0) {
      await p.locator(".eco-tech-hit[data-technology=python]").hover();
      await p.waitForTimeout(350);
      await root.screenshot({
        path: `${dir}/desktop-tech-hover.png`,
        style: fixed,
      });
    }
    await p.getByRole("button", { name: /Disengage Programming/ }).click();
    if (i === 0) {
      await p.waitForTimeout(400);
      await root.screenshot({
        path: `${dir}/retraction-frame.png`,
        style: fixed,
      });
      await p.waitForTimeout(600);
    } else await p.waitForTimeout(1000);
    r = await p.locator(".eco-core-interaction").boundingBox();
    await p.screenshot({
      path: `${dir}/formation-${String(i).padStart(2, "0")}-retract.png`,
      clip: {
        x: r.x - 12,
        y: r.y - 12,
        width: r.width + 24,
        height: r.height + 24,
      },
    });
    await idle(p);
    console.log("cycle", i + 1);
  }
  const reactions = await p.evaluate(() => reactions);
  assert.equal(
    new Set(reactions.map((r) => r.signature)).size,
    reactions.length,
  );
  assert.ok(
    reactions.every((r, i) => !i || r.family !== reactions[i - 1].family),
  );
  fs.writeFileSync(
    `${dir}/recorded-reactions.json`,
    JSON.stringify({ cycles: 10, reactions }, null, 2),
  );
  await b.close();
}
async function mobileClip() {
  const b = await firefox.launch(),
    c = await b.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      recordVideo: {
        dir: `${dir}/recordings`,
        size: { width: 390, height: 844 },
      },
    }),
    p = await c.newPage();
  await ready(p);
  await p.waitForTimeout(1400);
  await choose(p, "languages");
  await active(p);
  await p.waitForTimeout(600);
  await choose(p, "security");
  await active(p);
  await p.waitForTimeout(700);
  await p.getByRole("button", { name: /Disengage Security/ }).tap();
  await idle(p);
  await p.waitForTimeout(900);
  const video = p.video();
  await c.close();
  fs.renameSync(
    await video.path(),
    `${dir}/recordings/mobile-energy-cycle.webm`,
  );
  await b.close();
  console.log("mobile video saved");
}
async function mobileScreenshots() {
  const b = await firefox.launch(),
    p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
  await ready(p);
  await p.waitForTimeout(1700);
  const root = p.locator(".engineering-ecosystem");
  await root.screenshot({ path: `${dir}/mobile-overview.png`, style: fixed });
  await choose(p, "languages");
  await p.waitForTimeout(450);
  await root.screenshot({
    path: `${dir}/mobile-focus-intermediate.png`,
    style: fixed,
  });
  await active(p);
  await root.screenshot({ path: `${dir}/mobile-focused.png`, style: fixed });
  await choose(p, "security");
  await active(p);
  await root.screenshot({ path: `${dir}/mobile-security.png`, style: fixed });
  await p.getByRole("button", { name: /Disengage Security/ }).tap();
  await p.waitForTimeout(400);
  await root.screenshot({ path: `${dir}/mobile-retraction.png`, style: fixed });
  await idle(p);
  await p.waitForTimeout(800);
  await root.screenshot({ path: `${dir}/mobile-restored.png`, style: fixed });
  await b.close();
  console.log("mobile screenshots saved");
}
(async () => {
  if (!process.env.ECO_MOBILE_ONLY) {
    await desktopClip();
    await repetitionStudy();
  }
  await mobileClip();
  await mobileScreenshots();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
