const fs = require("node:fs"),
  assert = require("node:assert/strict");
const {
  chromium,
  firefox,
  webkit,
} = require("/private/tmp/portfolio-qa/node_modules/playwright");
(async () => {
  const results = [];
  for (const [name, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch(
      name === "chromium" ? { channel: "chrome" } : {},
    );
    const p = await browser.newPage({ reducedMotion: "reduce" });
    await p.goto(process.env.QA_BASE_URL || "http://localhost:3001");
    await p.waitForFunction(
      () =>
        document.querySelector(".engineering-ecosystem")?.dataset.ready ===
        "true",
    );
    for (const width of [320, 390, 768, 1440]) {
      await p.setViewportSize({ width, height: 1000 });
      await p.waitForTimeout(120);
      const labels = await p.locator(".eco-domain-label").evaluateAll((texts) =>
        texts.map((text) => {
          const sector = text.parentElement.querySelector(".eco-root-sector");
          const radii = [
            ...sector.getAttribute("d").matchAll(/A([\d.]+),/g),
          ].map((m) => Number(m[1]));
          let min = Infinity,
            max = 0;
          for (let i = 0; i < text.getNumberOfChars(); i++) {
            const b = text.getExtentOfChar(i);
            for (const x of [b.x, b.x + b.width])
              for (const y of [b.y, b.y + b.height]) {
                const r = Math.hypot(x, y);
                min = Math.min(min, r);
                max = Math.max(max, r);
              }
          }
          return {
            text: text.textContent,
            min,
            max,
            inner: Math.min(...radii),
            outer: Math.max(...radii),
            computedLength: text.getComputedTextLength(),
          };
        }),
      );
      for (const l of labels)
        assert.ok(
          l.min >= l.inner - 1 && l.max <= l.outer + 1,
          `${name} ${width} clipped glyph: ${JSON.stringify(l)}`,
        );
      results.push({
        browser: name,
        width,
        labels: labels.length,
        glyphs: "all inside their annular segment",
      });
    }
    await browser.close();
  }
  fs.writeFileSync(
    "artifacts/ecosystem/typography.json",
    JSON.stringify(results, null, 2),
  );
  console.log("Curved glyph bounds passed in Chromium, Firefox and WebKit");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
