const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const qa =
  process.env.QA_NODE_MODULES || "/private/tmp/portfolio-qa/node_modules";
const { chromium, firefox, webkit } = require(path.join(qa, "playwright"));
const AxeBuilder = require(path.join(qa, "@axe-core/playwright")).default;
const registry = require("../src/data/technology-stack.json");
const base = process.env.QA_BASE_URL || "http://localhost:3001";
const widths = [
  320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440, 1920, 2560,
];
const hideFixed = ".scroll-progress,.skip-link{visibility:hidden!important}";
async function ready(page) {
  await page.waitForFunction(
    () =>
      document.querySelector(".engineering-ecosystem")?.dataset.ready ===
      "true",
  );
  await page.evaluate(() => document.fonts.ready);
}
async function choose(page, id) {
  const button = page.locator(`.eco-domain-control[data-domain="${id}"]`);
  await button.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    (id) =>
      document.querySelector(".engineering-ecosystem").dataset.active === id,
    id,
  );
}
async function geometry(page) {
  return page.locator(".engineering-ecosystem").evaluate((root) => {
    const stage = root.querySelector(".eco-stage").getBoundingClientRect();
    const leaves = [...root.querySelectorAll(".eco-tech-hit")].map((e) => {
      const b = e.getBoundingClientRect();
      return {
        id: e.dataset.technology,
        compact: e.querySelector(".eco-technology").dataset.compact === "true",
        x: b.x,
        y: b.y,
        right: b.right,
        bottom: b.bottom,
        w: b.width,
        h: b.height,
      };
    });
    const problems = [];
    for (let i = 0; i < leaves.length; i++) {
      const a = leaves[i];
      if (
        a.x < stage.x - 1 ||
        a.right > stage.right + 1 ||
        a.y < stage.y - 1 ||
        a.bottom > stage.bottom + 1
      )
        problems.push(["boundary", a.id]);
      for (let j = 0; j < i; j++) {
        const b = leaves[j];
        if (
          Math.min(a.right, b.right) - Math.max(a.x, b.x) > 0.7 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 0.7
        )
          problems.push(["overlap", a.id, b.id]);
      }
    }
    const labels = [...root.querySelectorAll(".eco-domain-label")].map((e) => ({
      text: e.textContent,
      length: e.getComputedTextLength(),
      font: parseFloat(getComputedStyle(e).fontSize),
    }));
    return {
      problems,
      leaves: leaves.length,
      labels,
      controls: [...root.querySelectorAll(".eco-domain-control")].map((e) => ({
        name: e.getAttribute("aria-label"),
        ...e.getBoundingClientRect().toJSON(),
      })),
    };
  });
}
(async () => {
  fs.mkdirSync("artifacts/ecosystem", { recursive: true });
  const report = [];
  for (const [name, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch(
      name === "chromium" ? { channel: "chrome" } : {},
    );
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1100 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base);
    await ready(page);
    const root = page.locator(".engineering-ecosystem");
    await root.scrollIntoViewIfNeeded();
    const checks = [];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      await page.waitForTimeout(100);
      await page
        .getByRole("button", { name: /Disengage|Living energy core/ })
        .focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(30);
      const layout = await geometry(page);
      assert.deepEqual(layout.problems, [], `${name} ${width} default`);
      assert.equal(layout.leaves, registry.technologies.length);
      assert.equal(layout.controls.length, 10);
      assert.ok(
        layout.controls.every((c) => c.width >= 43 && c.height >= 43),
        `${name} ${width} small domain hit area`,
      );
      assert.ok(layout.labels.every((l) => l.font >= 10));
      assert.equal(
        await root.getAttribute("data-mode"),
        width >= 768 ? "complete" : "mobile",
      );
      assert.equal(
        await root
          .locator('[data-domain="robotics"],[data-domain="development"]')
          .count(),
        0,
      );
      assert.equal(
        await root
          .locator(".eco-tech-hit a,.eco-tech-hit button,[role=tooltip]")
          .count(),
        0,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        `${name} ${width} page overflow`,
      );
      if ([390, 768, 1440].includes(width))
        await root.screenshot({
          path: `artifacts/ecosystem/${name}-${width}-overview.png`,
          style: hideFixed,
        });
      for (const domain of registry.categories) {
        const before = await root
          .locator(".eco-tech-hit")
          .evaluateAll((nodes) =>
            Object.fromEntries(
              nodes.map((e) => [
                e.dataset.technology,
                { x: parseFloat(e.style.left), y: parseFloat(e.style.top) },
              ]),
            ),
          );
        await choose(page, domain.id);
        await page.waitForTimeout(40);
        assert.equal(
          await root.locator("[aria-pressed=true].eco-domain-control").count(),
          1,
        );
        assert.deepEqual(
          (await geometry(page)).problems,
          [],
          `${name} ${width} ${domain.id}`,
        );
        assert.equal(
          await root.getAttribute("data-focused"),
          width >= 768 ? "false" : "true",
        );
        if (width >= 768) {
          const after = await root
            .locator(".eco-tech-hit")
            .evaluateAll((nodes) =>
              Object.fromEntries(
                nodes.map((e) => [
                  e.dataset.technology,
                  { x: parseFloat(e.style.left), y: parseFloat(e.style.top) },
                ]),
              ),
            );
          assert.deepEqual(after, before, "desktop redistributed technologies");
          assert.equal(
            await root.locator(".eco-technology[data-compact=false]").count(),
            registry.technologies.length,
          );
        } else {
          const expected = registry.technologies.filter(
            (t) => t.category === domain.id,
          ).length;
          assert.equal(
            await root.locator(".eco-technology[data-compact=false]").count(),
            expected,
          );
        }
        if (
          [390, 1440].includes(width) &&
          ["languages", "security", "systems"].includes(domain.id)
        )
          await root.screenshot({
            path: `artifacts/ecosystem/${name}-${width}-${domain.id}-selected.png`,
            style: hideFixed,
          });
      }
      const axe = await new AxeBuilder({ page })
        .include(".engineering-ecosystem")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      assert.deepEqual(
        axe.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
        [],
      );
      checks.push({
        width,
        mode: width >= 768 ? "complete" : "mobile",
        domains: 10,
        technologies: registry.technologies.length,
        collisions: 0,
        accessibility: 0,
      });
    }
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(100);
    assert.equal(await root.getAttribute("data-mode"), "complete");
    await page.keyboard.press("Escape");
    assert.equal(await root.getAttribute("data-active"), "");
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await root.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      window.ecoReactions = [];
      window.ecoActivations = [];
      window.ecoPerformance = [];
      const root = document.querySelector(".engineering-ecosystem");
      root.addEventListener("ecosystem:reaction", (e) =>
        window.ecoReactions.push(e.detail),
      );
      root.addEventListener("ecosystem:activation", (e) =>
        window.ecoActivations.push(e.detail),
      );
      root.addEventListener("ecosystem:performance", (e) =>
        window.ecoPerformance.push(e.detail),
      );
    });
    const canvas = root.locator("canvas");
    const first = await canvas.evaluate((c) => c.toDataURL());
    await page.waitForTimeout(350);
    assert.notEqual(
      await canvas.evaluate((c) => c.toDataURL()),
      first,
      "idle core is static",
    );
    await choose(page, "languages");
    await page.waitForTimeout(400);
    await root.screenshot({
      path: `artifacts/ecosystem/${name}-absorption-intermediate.png`,
      style: hideFixed,
    });
    await page.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.state ===
        "active",
    );
    const activation = await page.evaluate(() => window.ecoActivations);
    assert.ok(activation.length >= 13);
    assert.ok(
      activation.every((a) => a.front === 1),
      "early activation",
    );
    const stable = await page.evaluate(() => window.ecoReactions.length);
    await root.locator('[data-technology="python"]').hover();
    await page.waitForTimeout(320);
    assert.equal(
      await page.evaluate(() => window.ecoReactions.length),
      stable,
      "hover regenerated core",
    );
    await root.screenshot({
      path: `artifacts/ecosystem/${name}-technology-hover.png`,
      style: hideFixed,
    });
    await root
      .getByRole("button", { name: "Pause ecosystem animation", exact: true })
      .click();
    await page.waitForTimeout(80);
    const paused = await canvas.evaluate((c) => c.toDataURL());
    await page.waitForTimeout(220);
    assert.equal(
      await canvas.evaluate((c) => c.toDataURL()),
      paused,
      "pause did not freeze field",
    );
    await root
      .getByRole("button", { name: "Resume ecosystem animation", exact: true })
      .click();
    await page.waitForTimeout(120);
    assert.notEqual(
      await canvas.evaluate((c) => c.toDataURL()),
      paused,
      "resume failed",
    );
    // Rapid native keyboard activation interrupts both incoming and outgoing flow.
    for (const domain of registry.categories.slice(0, 8)) {
      await page
        .locator(`.eco-domain-control[data-domain="${domain.id}"]`)
        .focus();
      await page.keyboard.press("Space");
      await page.waitForTimeout(50);
    }
    await page.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.state ===
        "active",
    );
    assert.equal(await root.getAttribute("data-active"), "web3");
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.state ===
        "idle",
    );
    assert.equal(
      await root.locator(".eco-domain-control[aria-pressed=true]").count(),
      0,
    );
    const reaction = await page.evaluate(() => window.ecoReactions);
    assert.equal(
      new Set(reaction.map((r) => r.signature)).size,
      reaction.length,
    );
    assert.ok(
      reaction.every((r, i) => i === 0 || r.family !== reaction[i - 1].family),
    );
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.running ===
        "false",
    );
    const offscreen = await canvas.evaluate((c) => c.toDataURL());
    await page.waitForTimeout(150);
    assert.equal(await canvas.evaluate((c) => c.toDataURL()), offscreen);
    await root.scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.running ===
        "true",
    );
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => "hidden",
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.running ===
        "false",
    );
    await page.evaluate(() => {
      delete document.visibilityState;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.running ===
        "true",
    );
    const touch = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        reducedMotion: "no-preference",
      }),
      tp = await touch.newPage();
    await tp.goto(base);
    await ready(tp);
    await tp.locator(".engineering-ecosystem").scrollIntoViewIfNeeded();
    // SVG sector centres are computed from the actual text paths, not fixed coordinates.
    const hit = tp.locator(".eco-domain-control[data-domain=security]");
    await hit.focus();
    await tp.keyboard.press("Enter");
    await tp.waitForFunction(() => document.querySelector(".engineering-ecosystem").dataset.state === "active");
    assert.equal(
      await tp.locator(".engineering-ecosystem").getAttribute("data-focused"),
      "true",
    );
    const logo = await tp
      .locator(".eco-tech-hit[data-domain=security]")
      .first()
      .boundingBox();
    const before = tp.url();
    await tp.touchscreen.tap(logo.x + logo.width / 2, logo.y + logo.height / 2);
    assert.equal(tp.url(), before);
    await tp.waitForTimeout(200);
    const feedback = await tp.locator('.eco-tech-hit[data-domain=security] .eco-technology').first().evaluate(e => parseFloat(e.style.getPropertyValue('--local-hover')));
    assert.ok(feedback > .1, 'touch feedback vanished immediately after release');
    await tp.getByRole("button", { name: /Disengage Security/ }).tap();
    assert.equal(
      await tp.locator(".engineering-ecosystem").getAttribute("data-active"),
      "",
    );
    await touch.close();
    assert.deepEqual(errors, []);
    report.push({
      browser: name,
      checks,
      keyboard: "passed",
      touch: "emulated",
      continuousField: true,
      propagation: "activation follows arrival",
      pauseResume: "passed",
      rapidSwitch: "passed",
      suspension: "offscreen and visibilitychange handler passed",
      errors,
    });
    await browser.close();
    console.log(name + " passed");
  }
  fs.writeFileSync(
    "artifacts/ecosystem/browser-report.json",
    JSON.stringify(report, null, 2),
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
