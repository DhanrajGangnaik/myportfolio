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
    await page.evaluate(() =>
      window.scrollTo({
        top:
          document.querySelector("#disciplines").getBoundingClientRect().top +
          scrollY,
        behavior: "instant",
      }),
    );
    await page.waitForFunction(() =>
      document.querySelector(".discipline").classList.contains("has-entered"),
    );
    const running = await page
      .locator(".discipline")
      .first()
      .evaluate((el) =>
        el.getAnimations().some((a) => a.playState === "running"),
      );
    assert.equal(running, true, name + " entrance animation");
    const delays = await page
      .locator(".discipline")
      .evaluateAll((elements) =>
        elements
          .slice(0, 3)
          .map((el) => el.getAnimations()[0]?.effect.getTiming().delay),
      );
    assert.deepEqual(delays, [0, 90, 180], name + " stagger timing");
    await page.waitForFunction(
      () =>
        +document
          .querySelector(".scroll-progress")
          .style.getPropertyValue("--reading-progress") > 0,
    );
    await page.waitForFunction(
      () => !document.querySelector(".discipline").getAnimations().length,
    );
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.evaluate(() =>
      window.scrollTo({
        top:
          document.querySelector("#disciplines").getBoundingClientRect().top +
          scrollY,
        behavior: "instant",
      }),
    );
    assert.equal(
      await page
        .locator(".discipline")
        .first()
        .evaluate((el) => el.getAnimations().length),
      0,
      name + " reveals once",
    );
    await page.locator(".exhibit-art").first().scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () =>
        document
          .querySelector(".exhibit-art")
          .style.getPropertyValue("--scene-shift") !== "",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(
      () =>
        document
          .querySelector(".exhibit-art")
          .style.getPropertyValue("--scene-shift") === "",
    );
    assert.equal(
      await page
        .locator(".exhibit-art .engraving")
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
        document
          .querySelector(".exhibit-art")
          .classList.contains("has-entered"),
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
        .locator(".discipline")
        .first()
        .evaluate((el) => getComputedStyle(el).opacity),
      "1",
    );
    await nojs.close();
    results.push({
      browser: name,
      entrances: "passed",
      stagger: "passed",
      replay: "once",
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
