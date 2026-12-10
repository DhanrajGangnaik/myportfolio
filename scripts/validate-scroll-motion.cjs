const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium, firefox, webkit } = require(
  require("node:path").join(
    process.env.QA_NODE_MODULES || "/private/tmp/portfolio-qa/node_modules",
    "playwright",
  ),
);
const base = process.env.QA_BASE_URL || "http://localhost:3001";
(async () => {
  fs.mkdirSync("artifacts", { recursive: true });
  const results = [];
  for (const [name, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch(
      name === "chromium" ? { channel: "chrome" } : {},
    );
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base);
    await page.locator(".orrery.in-view").waitFor();
    const heading = page.locator("#projects .section-heading");
    // Revisit the same position from the other direction. The visual state
    // should depend only on where the reader is, including after a jump.
    const samples = [];
    for (const fraction of [0.9, 0.5, 0.9]) {
      await heading.evaluate((element, position) => {
        window.scrollTo({
          top: scrollY + element.getBoundingClientRect().top - innerHeight * position,
          behavior: "instant",
        });
      }, fraction);
      await page.waitForFunction((edge) => {
        const opacity = getComputedStyle(document.querySelector("#projects h2")).opacity;
        return edge ? Number(opacity) < 0.95 : opacity === "1";
      }, fraction > 0.5);
      samples.push(await heading.locator("h2").evaluate(el => getComputedStyle(el).translate));
    }
    assert.equal(samples[0], samples[2], name + " reversible scroll");
    assert.notEqual(samples[0], samples[1], name + " motion tracks scroll");
    await page.waitForFunction(() =>
      +document.querySelector(".scroll-progress").style.getPropertyValue("--reading-progress") > 0,
    );
    await page.locator(".exhibit-art").first().scrollIntoViewIfNeeded();
    await page.waitForFunction(() =>
      document.querySelector(".exhibit").style.getPropertyValue("--scene-shift") !== "",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(
      () =>
        document
          .querySelector(".exhibit")
          .style.getPropertyValue("--scene-shift") === "",
    );
    assert.equal(
      await page
        .locator(".project-relief")
        .first()
        .evaluate((el) => getComputedStyle(el).translate),
      "none",
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base);
      await page.locator(".orrery.in-view").waitFor();
      await page.evaluate(() =>
        window.scrollTo({
          top:
            document.querySelector("#projects").getBoundingClientRect().top +
            scrollY,
          behavior: "instant",
        }),
      );
      await page.waitForFunction(() =>
        document.querySelector("#projects .section-heading").style.getPropertyValue("--flow-opacity") !== "",
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        name + " " + width + " animated overflow",
      );
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base);
    await page.screenshot({
      path: `artifacts/${name}-scroll-mobile.png`,
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(base);
    await page.screenshot({
      path: `artifacts/${name}-scroll-desktop.png`,
      fullPage: true,
    });
    assert.deepEqual(errors, []);
    const nojs = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const fallback = await nojs.newPage();
    await fallback.goto(base);
    assert.equal(
      await fallback
        .locator(".exhibit-body")
        .first()
        .evaluate((el) => getComputedStyle(el).opacity),
      "1",
    );
    await nojs.close();
    results.push({
      browser: name,
      entrances: "passed",
      scrollDirection: "reversible",
      progress: "passed",
      parallax: "passed",
      reducedMotion: "passed",
      responsive: "320–1440 passed",
      noJavaScript: "visible",
      errors,
    });
    await browser.close();
  }
  fs.writeFileSync(
    "artifacts/scroll-motion-report.json",
    JSON.stringify(results, null, 2),
  );
  console.log(JSON.stringify(results, null, 2));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
