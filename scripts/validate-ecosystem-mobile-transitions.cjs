const assert = require("node:assert/strict"),
  fs = require("node:fs");
const {
  chromium,
  firefox,
  webkit,
} = require("/private/tmp/portfolio-qa/node_modules/playwright");
(async () => {
  const report = [];
  for (const [name, type] of Object.entries({ firefox, webkit, chromium })) {
    const b = await type.launch(
        name === "chromium" ? { channel: "chrome" } : {},
      ),
      p = await b.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://localhost:3001");
    await p.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem")?.dataset.ready ===
        "true",
    );
    const root = p.locator(".engineering-ecosystem");
    await root.scrollIntoViewIfNeeded();
    const height = () =>
      root
        .locator(".eco-stage")
        .evaluate((e) => e.getBoundingClientRect().height);
    const select = async (id) => {
      await p.locator(`.eco-domain-control[data-domain=${id}]`).focus();
      await p.keyboard.press("Enter");
    };
    const active = () =>
      p.waitForFunction(
        () =>
          document.querySelector(".engineering-ecosystem").dataset.state ===
          "active",
      );
    const overview = await height();
    await select("languages");
    await active();
    await p.waitForTimeout(700);
    const focused = await height();
    assert.ok(focused > overview + 150);
    await p.getByRole("button", { name: /Disengage Programming/ }).tap();
    await p.waitForTimeout(250);
    assert.ok(
      (await height()) > focused - 2,
      "focused canvas collapsed before reverse energy completed",
    );
    assert.equal(await root.getAttribute("data-focused"), "true");
    await root.screenshot({
      path: `artifacts/ecosystem/${name}-mobile-reverse-intermediate.png`,
      style: ".skip-link,.scroll-progress{visibility:hidden!important}",
    });
    await p.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.state ===
        "idle",
    );
    await p.waitForTimeout(800);
    assert.ok(
      Math.abs((await height()) - overview) < 1,
      "overview height was not restored",
    );
    assert.equal(await root.getAttribute("data-focused"), "false");
    await root.screenshot({
      path: `artifacts/ecosystem/${name}-mobile-restored.png`,
      style: ".skip-link,.scroll-progress{visibility:hidden!important}",
    });
    await select("web3");
    await active();
    await select("security");
    await p.waitForTimeout(180);
    assert.equal(
      await root.locator(".eco-technology[data-compact=false]").count(),
      3,
      "outgoing fan removed before fading",
    );
    await active();
    await p.waitForTimeout(700);
    assert.equal(
      await root.locator(".eco-technology[data-compact=false]").count(),
      7,
    );
    // Resize and orientation changes preserve the active domain and choose mode
    // from the available container width, never a user-agent string.
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForTimeout(800);
    assert.equal(await root.getAttribute("data-active"), "security");
    assert.equal(await root.getAttribute("data-mode"), "complete");
    assert.equal(await root.getAttribute("data-focused"), "false");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(800);
    assert.equal(await root.getAttribute("data-active"), "security");
    assert.equal(await root.getAttribute("data-focused"), "true");
    assert.equal(
      await root.locator(".eco-technology[data-compact=false]").count(),
      7,
    );
    await root.scrollIntoViewIfNeeded();
    await p.locator('.eco-domain-control[data-domain="security"]').focus();
    await p.keyboard.press("Escape");
    await p.waitForTimeout(500);
    await root.scrollIntoViewIfNeeded();
    await p.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem").dataset.state ===
        "idle",
      undefined,
      { timeout: 6000 },
    );
    await p.waitForTimeout(800);
    assert.deepEqual(errors, []);
    report.push({
      browser: name,
      focusedHeight: focused,
      overviewHeight: overview,
      retraction: "focus retained until energy returns",
      switch: "outgoing fan fades before incoming fan",
      orientation: "active security state retained",
      errors,
    });
    await b.close();
    console.log(name + " mobile choreography passed");
  }
  fs.writeFileSync(
    "artifacts/ecosystem/mobile-transitions.json",
    JSON.stringify(report, null, 2),
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
