const fs = require("node:fs");
const {
  chromium,
} = require("/private/tmp/portfolio-qa/node_modules/playwright");
const base = process.env.QA_BASE_URL || "http://localhost:3001";
async function frames(page) {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const spans = [];
        let start = 0,
          last = 0;
        function tick(t) {
          if (!start) start = t;
          if (last) spans.push(t - last);
          last = t;
          if (t - start < 4200) requestAnimationFrame(tick);
          else {
            spans.sort((a, b) => a - b);
            const avg = spans.reduce((a, b) => a + b, 0) / spans.length;
            resolve({
              fps: 1000 / avg,
              meanFrameMs: avg,
              p95FrameMs: spans[Math.floor(spans.length * 0.95)],
              frames: spans.length,
            });
          }
        }
        requestAnimationFrame(tick);
      }),
  );
}
(async () => {
  const result = {
    environment: {
      browser: "Headless Google Chrome",
      desktopViewport: "1440×1000",
      mobileViewport: "390×844",
      physicalDevices: false,
      notes:
        "The host also caps a blank-page requestAnimationFrame loop at approximately 30Hz.",
    },
    baseline: null,
    profiles: [],
  };
  for (const mobile of [false, true]) {
    const browser = await chromium.launch({ channel: "chrome" }),
      context = await browser.newContext({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1440, height: 1000 },
        deviceScaleFactor: mobile ? 2 : 1,
        hasTouch: mobile,
      }),
      page = await context.newPage();
    if (!mobile) result.baseline = await frames(page);
    await page.goto(base);
    await page.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem")?.dataset.ready ===
        "true",
    );
    await page.locator(".engineering-ecosystem").scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      window.profileSamples = [];
      document
        .querySelector(".engineering-ecosystem")
        .addEventListener("ecosystem:performance", (e) =>
          profileSamples.push(e.detail),
        );
    });
    await page.waitForTimeout(1700);
    for (const state of ["idle", "selected"]) {
      if (state === "selected") {
        await page
          .locator(".eco-domain-control[data-domain=languages]")
          .focus();
        await page.keyboard.press("Enter");
        await page.waitForFunction(
          () =>
            document.querySelector(".engineering-ecosystem").dataset.state ===
            "active",
        );
      }
      await page.evaluate(() => (profileSamples = []));
      const timing = await frames(page),
        rendererSamples = await page.evaluate(() => profileSamples);
      result.profiles.push({ mobile, state, ...timing, rendererSamples });
      console.log(
        mobile ? "mobile" : "desktop",
        state,
        timing.fps.toFixed(1) + "fps",
      );
    }
    await browser.close();
  }
  fs.writeFileSync(
    "artifacts/ecosystem/performance.json",
    JSON.stringify(result, null, 2),
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
