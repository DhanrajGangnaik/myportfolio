// Run with QA_NODE_MODULES pointing to a temporary install of playwright and @axe-core/playwright.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const modules =
  process.env.QA_NODE_MODULES || "/private/tmp/portfolio-qa/node_modules";
const { chromium, firefox, webkit } = require(path.join(modules, "playwright"));
const AxeBuilder = require(path.join(modules, "@axe-core/playwright")).default;
const base = process.env.QA_BASE_URL || "http://localhost:3001";
const widths = [320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920, 2560];
(async () => {
  fs.mkdirSync("artifacts", { recursive: true });
  const report = { browsers: [], routes: [], errors: [], accessibility: [] };
  for (const [name, type] of Object.entries({ chromium, firefox, webkit })) {
    let browser;
    try {
      browser = await type.launch(
        name === "chromium" ? { channel: "chrome" } : {},
      );
    } catch (e) {
      report.browsers.push({ name, unavailable: e.message });
      continue;
    }
    const context = await browser.newContext({ reducedMotion: "reduce" });
    let page = await context.newPage();
    page.on("pageerror", (err) =>
      report.errors.push({ browser: name, error: err.message }),
    );
    const checks = [];
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
      await page.goto(base);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      assert.equal(overflow, false, `${name} overflow at ${width}`);
      checks.push({ width, overflow });
      if ([390, 768, 1440].includes(width))
        await page.screenshot({
          path: `artifacts/${name}-${width}.png`,
          fullPage: true,
        });
      if (width === 390) {
        await page.getByRole("button", { name: "Menu" }).click();
        assert.equal(
          await page
            .getByRole("button", { name: "Close" })
            .getAttribute("aria-expanded"),
          "true",
        );
        await page.keyboard.press("Escape");
        assert.equal(
          await page
            .getByRole("button", { name: "Menu" })
            .getAttribute("aria-expanded"),
          "false",
        );
        await page.getByRole("button", { name: "Menu" }).click();
        await page
          .getByRole("navigation")
          .getByRole("link", { name: "Laboratory" })
          .click();
        assert.equal(
          await page
            .getByRole("button", { name: "Menu" })
            .getAttribute("aria-expanded"),
          "false",
        );
        await page
          .getByRole("button", {
            name: "Networking",
            exact: true,
          })
          .click();
        await page.waitForFunction(
          () =>
            document.querySelector(".engineering-ecosystem")?.dataset.active ===
            "networking",
        );
        assert.equal(
          await page.locator(".eco-domain-control[aria-pressed=true]").count(),
          1,
        );
        await page.locator("summary").first().click();
        assert.equal(
          await page.locator("details").first().getAttribute("open"),
          "",
        );
        const projectNode = page
          .locator(".project-nodes")
          .first()
          .getByRole("button")
          .nth(1);
        await projectNode.click();
        assert.equal(await projectNode.getAttribute("aria-pressed"), "true");
        assert.match(
          await page.locator(".project-node-note").first().innerText(),
          /Data services/,
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          ),
          false,
        );
        await page
          .locator(".exhibit")
          .first()
          .screenshot({ path: `artifacts/${name}-project-record.png` });
        const video = page.locator(".original-media video");
        if (await video.count()) {
          assert.equal(await video.evaluate((element) => element.paused), true);
        } else {
          assert.equal(
            await page.locator(".original-media").getAttribute("data-status"),
            "awaiting-permission",
          );
        }
      }
      // Let route prefetches settle before destroying the document in WebKit.
      await page.waitForLoadState("networkidle");
    }
    await page.close();
    page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base);
    await page.keyboard.press(name === "webkit" ? "Alt+Tab" : "Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      "Skip to content",
    );
    await page.keyboard.press("Enter");
    assert.match(page.url(), /#main$/);
    await page.setViewportSize({ width: 844, height: 390 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    for (const route of [
      "/",
      "/blog",
      "/blog/self-hosted-data-platform",
      "/sitemap.xml",
      "/robots.txt",
      "/icon.svg",
      "/opengraph-image",
      "/blog/opengraph-image",
      "/blog/self-hosted-data-platform/opengraph-image",
      "/blog/cicd-pipeline",
      "/blog/kubernetes-ha-cluster",
      "/missing-page",
    ]) {
      const response = await page.goto(base + route);
      const status = response.status();
      assert.equal(
        status === 304 ? 200 : status,
        route.includes("cicd-pipeline") ||
          route.includes("kubernetes-ha-cluster") ||
          route === "/missing-page"
          ? 404
          : 200,
        route,
      );
      if (name === "chromium") report.routes.push({ route, status });
      if (["/", "/blog", "/blog/self-hosted-data-platform"].includes(route)) {
        const result = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        report.accessibility.push({
          browser: name,
          route,
          violations: result.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.map((n) => n.target),
          })),
        });
        await page.evaluate(() => {
          document
            .querySelectorAll('script[type="application/ld+json"]')
            .forEach((el) => JSON.parse(el.textContent));
        });
        if (route !== "/")
          await page.screenshot({
            path: `artifacts/${name}-${route.includes("self-hosted") ? "article" : "journal"}.png`,
            fullPage: true,
          });
      }
    }
    await page.goto(base);
    const hrefs = await page
      .locator("a")
      .evaluateAll((anchors) => anchors.map((a) => a.getAttribute("href")));
    for (const href of hrefs.filter((h) => h?.startsWith("#")))
      assert.equal(await page.locator(href).count(), 1, href);
    report.browsers.push({
      name,
      checks,
      interactions: "passed",
      landscape: "passed",
      keyboard: "passed",
      reducedMotion: "passed",
    });
    await browser.close();
  }
  fs.writeFileSync(
    "artifacts/browser-report.json",
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report, null, 2));
  assert.equal(report.errors.length, 0, "browser errors");
  assert.equal(
    report.accessibility.flatMap((a) => a.violations).length,
    0,
    "accessibility violations",
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
