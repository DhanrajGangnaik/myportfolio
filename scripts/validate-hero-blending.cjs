const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, firefox, webkit } = require(
  path.join(
    process.env.QA_NODE_MODULES || "/private/tmp/portfolio-qa/node_modules",
    "playwright",
  ),
);
const sharpFolder = fs
  .readdirSync("node_modules/.pnpm")
  .find((name) => name.startsWith("sharp@"));
const sharp = require(
  path.resolve("node_modules/.pnpm", sharpFolder, "node_modules/sharp"),
);
const base = process.env.QA_BASE_URL || "http://localhost:3001";
(async () => {
  fs.mkdirSync("artifacts/blending", { recursive: true });
  const report = [];
  for (const [name, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch(
      name === "chromium" ? { channel: "chrome" } : {},
    );
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => {
        const v = document.querySelector(".original-media video");
        return (
          v?.readyState >= 2 && (!v.paused || v.dataset.playback === "blocked")
        );
      });
      if (
        await page
          .locator("video")
          .evaluate((v) => v.dataset.playback === "blocked")
      )
        await page.locator(".hero-stage").click({ position: { x: 20, y: 20 } });
      await page.waitForFunction(
        () => !document.querySelector(".original-media video").paused,
      );
      const style = await page
        .locator(".original-media video")
        .evaluate((v) => ({
          blend: getComputedStyle(v).mixBlendMode,
          parentZ: getComputedStyle(v.closest(".hero-instrument")).zIndex,
          isolation: getComputedStyle(v.closest(".hero-stage")).isolation,
          background: getComputedStyle(v.closest(".hero-stage"))
            .backgroundColor,
          filter: getComputedStyle(v).filter,
          opacity: getComputedStyle(v).opacity,
          contained:
            v.getBoundingClientRect().right <=
            v.closest(".hero-stage").getBoundingClientRect().right + 0.5,
        }));
      assert.equal(style.blend, "screen");
      assert.equal(style.parentZ, "auto");
      assert.equal(style.isolation, "isolate");
      assert.equal(style.background, "rgb(21, 22, 24)");
      assert.equal(style.filter, "none");
      assert.equal(style.opacity, "1");
      assert.equal(
        style.contained,
        true,
        "video must stay inside its blend backdrop",
      );
      for (const time of [0.5, 3.5, 7.5]) {
        const samples = await page
          .locator("video")
          .evaluate(async (v, time) => {
            v.pause();
            await new Promise((resolve) => {
              v.addEventListener("seeked", resolve, { once: true });
              v.currentTime = time;
            });
            const canvas = document.createElement("canvas");
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const context = canvas.getContext("2d");
            context.drawImage(v, 0, 0);
            const data = context.getImageData(
              0,
              0,
              canvas.width,
              canvas.height,
            ).data;
            const rect = v.getBoundingClientRect();
            const scale = Math.min(
              rect.width / canvas.width,
              rect.height / canvas.height,
            );
            const left = rect.x + (rect.width - canvas.width * scale) / 2;
            const top = rect.y + (rect.height - canvas.height * scale) / 2;
            const points = [];
            for (let y = 8; y < canvas.height - 8; y += 13)
              for (let x = 8; x < canvas.width - 8; x += 13) {
                const i = (y * canvas.width + x) * 4;
                if (data[i] <= 2 && data[i + 1] <= 2 && data[i + 2] <= 2) {
                  const px = Math.round(left + x * scale),
                    py = Math.round(top + y * scale);
                  if (px > 0 && px < innerWidth && py > 0 && py < innerHeight)
                    points.push([px, py]);
                }
              }
            return points;
          }, time);
        assert.ok(samples.length > 150, "enough original black-region samples");
        const filename = `artifacts/blending/${name}-${width}-frame-${time}.png`;
        const actual = await page.screenshot({ path: filename });
        await page.locator("video").evaluate((v) => {
          v.style.visibility = "hidden";
        });
        const background = await page.screenshot();
        await page.locator("video").evaluate((v) => {
          v.style.visibility = "";
        });
        const a = await sharp(actual)
          .raw()
          .toBuffer({ resolveWithObject: true });
        const b = await sharp(background)
          .raw()
          .toBuffer({ resolveWithObject: true });
        let total = 0,
          max = 0;
        for (const [x, y] of samples) {
          const i = (y * a.info.width + x) * a.info.channels;
          for (let c = 0; c < 3; c++) {
            const difference = Math.abs(a.data[i + c] - b.data[i + c]);
            total += difference;
            max = Math.max(max, difference);
          }
        }
        const mean = total / (samples.length * 3);
        assert.ok(
          mean < 2.5,
          `${name} ${width} ${time}: background/grid missing through black regions (${mean})`,
        );
        report.push({
          browser: name,
          width,
          time,
          style,
          blackRegionSamples: samples.length,
          meanBackdropDifference: mean,
          maxBackdropDifference: max,
          screenshot: filename,
        });
      }
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
    }
    assert.deepEqual(errors, []);
    await browser.close();
  }
  fs.writeFileSync(
    "artifacts/blending/report.json",
    JSON.stringify(report, null, 2),
  );
  console.log(
    JSON.stringify(
      report.map(({ browser, width, time, meanBackdropDifference }) => ({
        browser,
        width,
        time,
        meanBackdropDifference,
      })),
      null,
      2,
    ),
  );
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
