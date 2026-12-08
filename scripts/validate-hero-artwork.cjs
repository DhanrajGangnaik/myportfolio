// Checks the authorized original clip in the actual production homepage.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, firefox, webkit } = require(
  path.join(
    process.env.QA_NODE_MODULES || "/private/tmp/portfolio-qa/node_modules",
    "playwright",
  ),
);
const base = process.env.QA_BASE_URL || "http://localhost:3001";
(async () => {
  const results = [];
  fs.mkdirSync("artifacts", { recursive: true });
  for (const [name, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch(
      name === "chromium" ? { channel: "chrome" } : {},
    );
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base);
    await page.waitForLoadState("networkidle");
    // Also capture whether the production site has its authorized media configured.
    const status = await page
      .locator(".original-media")
      .getAttribute("data-status");
    assert.equal(status, "configured");
    const ensurePlayback = async () => {
      await page.waitForFunction(() => {
        const v = document.querySelector(".original-media video");
        return (
          v &&
          v.readyState >= 2 &&
          (!v.paused || v.dataset.playback === "blocked")
        );
      });
      const blocked = await page
        .locator("video")
        .evaluate((v) => v.dataset.playback === "blocked");
      if (blocked)
        await page.locator(".hero-stage").click({ position: { x: 20, y: 20 } });
      await page.waitForFunction(() => {
        const v = document.querySelector(".original-media video");
        return !v.paused && v.currentTime > 0.1;
      });
      return blocked;
    };
    const policyBlocked = await ensurePlayback();
    const video = page.locator(".original-media video");
    const attributes = await video.evaluate((v) => ({
      duration: v.duration,
      width: v.videoWidth,
      height: v.videoHeight,
      muted: v.muted,
      loop: v.loop,
      inline: v.hasAttribute("playsinline"),
      controls: v.controls,
      fit: getComputedStyle(v).objectFit,
      filter: getComputedStyle(v).filter,
      transform: getComputedStyle(v).transform,
    }));
    assert.equal(attributes.muted, true);
    assert.equal(attributes.loop, true);
    assert.equal(attributes.inline, true);
    assert.equal(attributes.controls, false);
    assert.equal(attributes.fit, "contain");
    assert.equal(attributes.filter, "none");
    assert.equal(attributes.transform, "none");
    await video.evaluate((v) => {
      v.currentTime = v.duration - 0.25;
    });
    await page.waitForFunction(() => {
      const v = document.querySelector("video");
      return !v.paused && v.currentTime < 1;
    });
    await page.screenshot({
      path: `artifacts/original-video-${name}-desktop.png`,
    });
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelector(".original-media video").paused,
    );
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction(
      () => !document.querySelector(".original-media video").paused,
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(
      () => document.querySelector(".original-media video").paused,
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(
      () => !document.querySelector(".original-media video").paused,
    );
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert.equal(await video.evaluate((v) => v.paused), true);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => false,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(
      () => !document.querySelector(".original-media video").paused,
    );
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base);
      await page.waitForLoadState("networkidle");
      await ensurePlayback();
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForFunction(
        () => !document.querySelector(".original-media video").paused,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      if (width === 390)
        await page.screenshot({
          path: `artifacts/original-video-${name}-mobile.png`,
        });
    }
    assert.deepEqual(errors, [], name + " browser errors");
    results.push({
      browser: name,
      websiteMediaStatus: status,
      media: attributes,
      playback: "passed",
      autoplay: policyBlocked
        ? "Browser policy blocked autoplay; first-interaction retry passed"
        : "Muted autoplay passed",
      loop: "passed",
      mobilePlayback: "passed",
      offscreenPause: "passed",
      reducedMotion: "passed",
      visibility: "simulated event passed",
      widths: [320, 390, 768, 1440],
      errors,
    });
    await browser.close();
  }
  fs.mkdirSync("artifacts", { recursive: true });
  fs.writeFileSync(
    "artifacts/original-video-report.json",
    JSON.stringify(
      {
        permission:
          "User confirmed rights-holder permission in this conversation.",
        results,
      },
      null,
      2,
    ),
  );
  console.log(JSON.stringify(results, null, 2));
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
