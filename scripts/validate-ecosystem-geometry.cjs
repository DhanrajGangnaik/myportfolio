const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  ts = require("typescript"),
  Module = require("node:module");
const {
  chromium,
} = require("/private/tmp/portfolio-qa/node_modules/playwright");
const registry = require("../src/data/technology-stack.json");
const domains = registry.categories.map((d) => ({
  ...d,
  label: d.name.toUpperCase(),
  technologies: registry.technologies.filter((t) => t.category === d.id),
}));
const source = fs.readFileSync(
  "src/components/estate/ecosystem/radial-layout-engine.ts",
  "utf8",
);
const code = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const m = new Module("radial-layout");
m._compile(code, "radial-layout.cjs");
const engine = m.exports;
(async () => {
  const b = await chromium.launch({ channel: "chrome" }),
    p = await b.newPage();
  const widths = [
    318, 358, 373, 388, 412, 428, 766, 940, 1176, 1320, 1760, 2340,
  ];
  const reports = [];
  for (const width of widths) {
    const metrics = await p.evaluate(
      ({ width, domains }) => {
        const c = document.createElement("canvas").getContext("2d"),
          fontSize =
            width < 720 ? 10 : Math.min(13, Math.max(10.5, width / 98));
        c.font = `600 ${fontSize}px Arial`;
        const labels = Object.fromEntries(
          domains.map((d) => [d.id, c.measureText(d.label).width]),
        );
        c.font = "500 11px Arial";
        return {
          labels,
          names: Object.fromEntries(
            domains.flatMap((d) =>
              d.technologies.map((t) => [t.id, c.measureText(t.name).width]),
            ),
          ),
          fontSize,
          ascent: 8,
          descent: 2,
        };
      },
      { width, domains },
    );
    for (const active of [
      null,
      ...(width < 720 ? domains.map((d) => d.id) : []),
    ]) {
      const l = engine.createRadialLayout(width, domains, metrics, active);
      assert.deepEqual(
        l.failures,
        [],
        `packing failures width ${width} ${active}`,
      );
      assert.equal(l.leaves.length, 69);
      assert.equal(l.sectors.length, 10);
      for (let i = 0; i < l.sectors.length; i++) {
        const s = l.sectors[i];
        assert.ok(
          s.arcLength > s.textWidth + 10,
          `${width} clipped domain ${s.id}`,
        );
        if (i > 0)
          assert.ok(
            s.start > l.sectors[i - 1].end,
            `${width} touching domains`,
          );
      }
      for (let i = 0; i < l.leaves.length; i++) {
        const a = l.leaves[i];
        assert.ok(
          a.x - a.reserveWidth / 2 >= -1 &&
            a.x + a.reserveWidth / 2 <= width + 1,
          `${width} x clipped ${a.technology.id}`,
        );
        assert.ok(
          a.y - a.reserveHeight / 2 >= 0 &&
            a.y + a.reserveHeight / 2 <= l.height,
          `${width} y clipped ${a.technology.id}`,
        );
        for (let j = 0; j < i; j++)
          assert.ok(
            !engine.boxesOverlap(a, l.leaves[j], 0),
            `${width} ${active}: ${a.technology.id}/${l.leaves[j].technology.id} overlap`,
          );
      }
      reports.push({
        width,
        active,
        mode: l.mobile ? "mobile" : "complete",
        height: l.height,
        iconSize: l.iconSize,
        technologyCount: l.leaves.length,
      });
    }
  }
  await b.close();
  fs.mkdirSync("artifacts/ecosystem", { recursive: true });
  fs.writeFileSync(
    "artifacts/ecosystem/geometry.json",
    JSON.stringify(reports, null, 2),
  );
  console.log(
    `${reports.length} layouts passed; ten separated domains, 69 elements, no collisions or clipping`,
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
