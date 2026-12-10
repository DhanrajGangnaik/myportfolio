const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  ts = require("typescript");
require.extensions[".ts"] = (module, file) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText,
    file,
  );
const {
  CoreFormationGenerator, CORE_SAMPLES,
} = require("../src/components/estate/ecosystem/core-formation-generator.ts");
const {
  EnergyPropagationController,
} = require("../src/components/estate/ecosystem/energy-propagation-controller.ts");
const {
  createRadialLayout,
} = require("../src/components/estate/ecosystem/radial-layout-engine.ts");
const registry = require("../src/data/technology-stack.json");
const domains = registry.categories.map((d) => ({
  ...d,
  label: d.name.toUpperCase(),
  technologies: registry.technologies.filter((t) => t.category === d.id),
}));
const metrics = {
  labels: Object.fromEntries(domains.map((d) => [d.id, d.name.length * 7])),
  names: Object.fromEntries(
    registry.technologies.map((t) => [t.id, t.name.length * 6]),
  ),
  fontSize: 12,
  ascent: 9,
  descent: 2,
};
const layout = createRadialLayout(1320, domains, metrics, null),
  reactions = [];
const core = new CoreFormationGenerator((e) => reactions.push(e));
const engine = new EnergyPropagationController(domains, core);
const step = (seconds) => {
  for (let f = 0; f < seconds * 60; f++) {
    engine.tick(1 / 60);
    core.sample(engine.time, 28);
  }
};
for (let cycle = 0; cycle < 10; cycle++) {
  const before = core.points.slice();
  engine.command("languages", layout);
  core.sample(engine.time, 28);
  assert.ok(
    core.points
      .slice(0, 28 * CORE_SAMPLES * 2)
      .every((v, i) => Math.abs(v - before[i]) < 1e-5),
    "discontinuous formation handoff",
  );
  const arrivals = [];
  const seen = new Set();
  for (let frame = 0; frame < 240; frame++) {
    engine.tick(1 / 60);
    core.sample(engine.time, 28);
    for (const leaf of layout.leaves.filter(
      (l) => l.domainId === "languages",
    )) {
      const energy = engine.energy(leaf, layout, {});
      assert.ok(
        energy.front === 1 || energy.power === 0,
        "technology activated before energy arrival",
      );
      if (energy.power > 0.02 && !seen.has(leaf.technology.id)) {
        seen.add(leaf.technology.id);
        arrivals.push({
          id: leaf.technology.id,
          time: engine.time,
          front: energy.front,
        });
      }
    }
  }
  assert.equal(seen.size, 13);
  assert.ok(
    arrivals.at(-1).time - arrivals[0].time > 0.25,
    "all technologies activated simultaneously",
  );
  assert.equal(engine.states.filter((s) => s.absorb > 0.99).length, 1);
  engine.command(null, layout);
  const retiring = layout.leaves.find((l) => l.domainId === "languages");
  assert.equal(engine.energy(retiring, layout, {}).direction, -1);
  step(1.6);
  assert.equal(engine.states.filter((s) => s.mode !== "idle").length, 0);
  assert.equal(engine.states.filter((s) => s.absorb > 0.001).length, 0);
}
assert.equal(new Set(reactions.map((r) => r.signature)).size, reactions.length);
for (let i = 1; i < reactions.length; i++)
  assert.notEqual(
    reactions[i].family,
    reactions[i - 1].family,
    "immediate formation repetition",
  );
for (const domain of domains) {
  engine.command(domain.id, layout);
  step(0.13);
}
step(4);
assert.equal(engine.active, "systems");
assert.equal(engine.states.filter((s) => s.absorb > 0.99).length, 1);
engine.command(null, layout, true);
assert.equal(engine.active, null);
assert.equal(engine.states.filter((s) => s.absorb > 0.001).length, 0);
fs.mkdirSync("artifacts/ecosystem", { recursive: true });
fs.writeFileSync(
  "artifacts/ecosystem/animation-unit.json",
  JSON.stringify(
    {
      cycles: 10,
      reactions: reactions.length,
      uniqueSignatures: new Set(reactions.map((r) => r.signature)).size,
      families: [...new Set(reactions.map((r) => r.family))],
      activation: "synchronized to front arrival",
      interruptions: "passed",
      formationHandoffs: "continuous",
    },
    null,
    2,
  ),
);
console.log(
  `10 engagement/retraction cycles; ${reactions.length} unique procedural reactions; correct propagation and interrupted switching`,
);
// A transmission source must sit on an actually rendered, open core filament,
// including after many minutes of source motion (never on a closing seam).
const attachment = new Float64Array(4);
for (let n = 0; n < 512; n++) {
  const filament = n % 28;
  core.anchor(attachment, filament, n * 0.137);
  let nearest = Infinity;
  for (let p = 0; p < CORE_SAMPLES - 1; p++) {
    const i = (filament * CORE_SAMPLES + p) * 2,
      j = i + 2;
    const ax = core.points[i],
      ay = core.points[i + 1],
      dx = core.points[j] - ax,
      dy = core.points[j + 1] - ay;
    const t = Math.max(
      0,
      Math.min(
        1,
        ((attachment[0] - ax) * dx + (attachment[1] - ay) * dy) /
          (dx * dx + dy * dy || 1),
      ),
    );
    nearest = Math.min(
      nearest,
      Math.hypot(attachment[0] - (ax + t * dx), attachment[1] - (ay + t * dy)),
    );
  }
  assert.ok(nearest < 1e-6, "detached transmission source");
}
console.log(
  "512 long-running source attachments lie on visible core filaments",
);
const checked=JSON.parse(fs.readFileSync('artifacts/ecosystem/animation-unit.json','utf8'));
checked.visibleSourceAttachments=512;
fs.writeFileSync('artifacts/ecosystem/animation-unit.json',JSON.stringify(checked,null,2));
