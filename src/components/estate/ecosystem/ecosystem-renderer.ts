import { domains } from "./ecosystem-data";
import {
  CoreFormationGenerator,
  CORE_SAMPLES,
  rgb,
} from "./core-formation-generator";
import {
  EnergyPropagationController,
  type LeafEnergy,
} from "./energy-propagation-controller";
import {
  clamp,
  ease,
  lerp,
  type Leaf,
  type Point,
  type RadialLayout,
} from "./radial-layout-engine";
export interface RenderBindings {
  stage: HTMLDivElement | null;
  viewport: SVGSVGElement | null;
  domainVisuals: Map<string, SVGGElement>;
  technologyVisuals: Map<string, HTMLDivElement>;
  coreButton: HTMLButtonElement | null;
  roots: SVGGElement | null;
}
export interface HoverState {
  domain: string | null;
  technology: string | null;
  until: number;
}
const hexPrefixes = Object.fromEntries(
  domains.map((d) => [d.id, rgb(d.color).join(",")]),
);
export class EcosystemRenderer {
  readonly core: CoreFormationGenerator;
  readonly propagation: EnergyPropagationController;
  private ctx: CanvasRenderingContext2D;
  private anchors = new Float64Array(4);
  private positions = new Map<string, Point>();
  private painted = new Map<string, { x: number; y: number; scale: number }>();
  private coreTransform = "";
  private fromPositions = new Map<string, Point>();
  private points = new Float32Array(64);
  private colors = new Map(domains.map((d) => [d.id, d.color]));
  private hoverAmounts = new Map<string, number>();
  private domainHoverAmounts = new Map<string, number>();
  private powered = new Set<string>();
  private pulseStarts = new Map<string, number>();
  private layoutChanged = 0;
  private fromHeight = 0;
  private displayHeight = 0;
  private heightBudget = 0;
  private fromCenter: Point = { x: 0, y: 0 };
  private center: Point = { x: 0, y: 0 };
  private state = "";
  private workSamples: number[] = [];
  private frameIntervals: number[] = [];
  private count = 0;
  private quality = 56;
  private ema = 3;
  private dpr = 1;
  layout: RadialLayout;
  constructor(
    private canvas: HTMLCanvasElement,
    layout: RadialLayout,
    private bindings: RenderBindings,
    private hover: HoverState,
    private root: HTMLElement,
  ) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Canvas 2D unavailable");
    this.ctx = ctx;
    this.layout = layout;
    this.core = new CoreFormationGenerator((detail) =>
      root.dispatchEvent(new CustomEvent("ecosystem:reaction", { detail })),
    );
    this.propagation = new EnergyPropagationController(domains, this.core);
    this.center = { x: layout.cx, y: layout.cy };
    this.fromCenter = { ...this.center };
    this.setLayout(layout, true);
  }
  setLayout(layout: RadialLayout, initial = false) {
    this.painted.clear();
    this.coreTransform = "";
    this.fromCenter = { ...this.center };
    this.fromPositions = new Map(this.positions);
    this.fromHeight = initial
      ? layout.height
      : this.displayHeight || layout.height;
    this.displayHeight = this.fromHeight;
    this.heightBudget = Math.max(this.fromHeight, layout.height);
    this.layout = layout;
    this.layoutChanged = this.propagation.time;
    this.quality = layout.mobile ? 28 : 56;
    this.dpr = Math.min(
      window.devicePixelRatio || 1,
      layout.mobile ? 1.5 : 1.75,
    );
    this.syncViewport(this.heightBudget);
    if (this.bindings.stage)
      this.bindings.stage.style.height = `${this.displayHeight}px`;
    if (initial) {
      for (const leaf of layout.leaves)
        this.positions.set(leaf.technology.id, { x: leaf.x, y: leaf.y });
      this.fromPositions = new Map(this.positions);
      this.layoutChanged = -100;
    }
  }
  private syncViewport(height: number) {
    const w = Math.round(this.layout.width * this.dpr),
      h = Math.round(height * this.dpr);
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.canvas.style.height = `${height}px`;
    if (this.bindings.viewport) {
      this.bindings.viewport.style.height = `${height}px`;
      this.bindings.viewport.setAttribute(
        "viewBox",
        `0 0 ${this.layout.width} ${height}`,
      );
    }
  }
  command(id: string | null, immediate = false) {
    this.propagation.command(id, this.layout, immediate);
  }
  private getPosition(
    leaf: Leaf,
    t: number,
    mix: number,
    power: number,
    hover: number,
  ): Point {
    let point = this.positions.get(leaf.technology.id);
    if (!point) {
      point = { x: leaf.x, y: leaf.y };
      this.positions.set(leaf.technology.id, point);
    }
    const previous = this.fromPositions.get(leaf.technology.id) || leaf;
    const breath =
      Math.sin(t * leaf.speed + leaf.phase) * leaf.amplitude +
      Math.sin(t * leaf.speed * 0.381 + leaf.phase * 1.7) *
        leaf.amplitude *
        0.25;
    const extension = (breath + power * 3) * mix;
    point.x = lerp(previous.x, leaf.x, mix) + Math.cos(leaf.angle) * extension;
    point.y =
      lerp(previous.y, leaf.y, mix) +
      Math.sin(leaf.angle) * extension -
      hover * 1.5;
    return point;
  }
  private sampleConduit(
    leaf: Leaf,
    end: Point,
    channel: number,
    samples: number,
  ) {
    const layout = this.layout,
      time = this.propagation.time;
    const sector = layout.sectors.find((s) => s.id === leaf.domainId)!;
    this.core.anchor(
      this.anchors,
      (channel * 13 +
        this.propagation.index.get(leaf.technology.id)!.technology * 3) %
        Math.min(this.quality, 48),
      0.13 + channel * 0.21 + time * 0.008,
    );
    const ox = this.center.x + this.anchors[0] * layout.coreRadius,
      oy = this.center.y + this.anchors[1] * layout.coreRadius;
    const tx = this.anchors[2],
      ty = this.anchors[3];
    const state = this.propagation.states.find((s) => s.id === leaf.domainId)!;
    const targetAngle = Math.atan2(
      end.y - this.center.y,
      end.x - this.center.x,
    );
    const midAngle =
      layout.mobile && layout.focused === leaf.domainId
        ? lerp(sector.angle, targetAngle, ease(state.absorb))
        : sector.angle + leaf.curvature * 0.3;
    const middleR =
      (layout.radius + layout.thickness * 0.3) * (1 - state.absorb * 0.25) +
      Math.sin(leaf.phase) * (3 + state.absorb * 7);
    const mx = this.center.x + Math.cos(midAngle) * middleR,
      my = this.center.y + Math.sin(midAngle) * middleR;
    const tangent = layout.radius * 0.23,
      ux = Math.cos(midAngle),
      uy = Math.sin(midAngle);
    const wiggle = Math.sin(time * 0.45 + leaf.phase + channel) * 2.4;
    const c1x = ox + tx * layout.coreRadius * 0.48,
      c1y = oy + ty * layout.coreRadius * 0.48;
    const c2x = mx - ux * tangent - wiggle * uy,
      c2y = my - uy * tangent + wiggle * ux;
    const c3x = mx + ux * tangent + wiggle * uy,
      c3y = my + uy * tangent - wiggle * ux;
    const c4x =
        end.x -
        Math.cos(targetAngle) * Math.hypot(end.x - mx, end.y - my) * 0.48 +
        leaf.curvature * 24,
      c4y =
        end.y -
        Math.sin(targetAngle) * Math.hypot(end.x - mx, end.y - my) * 0.48;
    for (let p = 0; p <= samples; p++) {
      const u = p / samples,
        first = u < 0.43,
        s = first ? u / 0.43 : (u - 0.43) / 0.57,
        v = 1 - s;
      const ax = first ? ox : mx,
        ay = first ? oy : my,
        bx = first ? c1x : c3x,
        by = first ? c1y : c3y,
        cx = first ? c2x : c4x,
        cy = first ? c2y : c4y,
        dx = first ? mx : end.x,
        dy = first ? my : end.y;
      this.points[p * 2] =
        v * v * v * ax +
        3 * v * v * s * bx +
        3 * v * s * s * cx +
        s * s * s * dx;
      this.points[p * 2 + 1] =
        v * v * v * ay +
        3 * v * v * s * by +
        3 * v * s * s * cy +
        s * s * s * dy;
    }
  }
  private drawNetwork(
    leaf: Leaf,
    point: Point,
    energy: LeafEnergy,
    emphasis: number,
    localHover: number,
    domainHover: number,
    still: boolean,
  ) {
    const ctx = this.ctx,
      t = this.propagation.time,
      layout = this.layout;
    const active = energy.strength > 0.005;
    const channels = active ? (layout.mobile ? 2 : 3) : 1;
    const samples = active ? (layout.mobile ? 18 : 24) : 14;
    const prefix = hexPrefixes[leaf.domainId];
    if (localHover > 0.1 && !this.pulseStarts.has(leaf.technology.id))
      this.pulseStarts.set(leaf.technology.id, t);
    if (localHover < 0.01) this.pulseStarts.delete(leaf.technology.id);
    for (let channel = 0; channel < channels; channel++) {
      this.sampleConduit(leaf, point, channel, samples);
      ctx.beginPath();
      ctx.moveTo(this.points[0], this.points[1]);
      for (let p = 1; p <= samples; p++)
        ctx.lineTo(this.points[p * 2], this.points[p * 2 + 1]);
      ctx.lineWidth = active ? 0.6 : 0.55;
      ctx.strokeStyle = `rgba(${prefix},${(0.1 * emphasis + 0.13 * domainHover + 0.16 * localHover) / (channel + 1)})`;
      ctx.stroke();
      if (!active && localHover < 0.01 && domainHover < 0.01) continue;
      for (let p = 1; p <= samples; p++) {
        const u = (p - 0.5) / samples;
        const gate = active ? ease((energy.front - u) * 9) : 0;
        const wave =
          0.3 +
          0.7 *
            Math.pow(
              0.5 +
                0.5 *
                  Math.sin(
                    u * 15 -
                      t * (2.8 + channel * 0.7) * energy.direction +
                      leaf.phase +
                      channel * 1.3,
                  ),
              2,
            );
        const pulse =
          localHover *
          Math.exp(
            -Math.pow(
              (u -
                (((t - (this.pulseStarts.get(leaf.technology.id) || t)) * 0.8) %
                  1.6)) /
                0.22,
              2,
            ),
          );
        // A long soft envelope, not a particle head or a bright convergence bead.
        const junctionFeather =
          1 - 0.82 * Math.exp(-Math.pow((u - 0.43) / 0.105, 2));
        const taper =
          (0.26 + 0.74 * Math.sin(Math.PI * clamp(u))) * junctionFeather;
        const alpha = Math.min(
          0.65,
          ((gate * energy.strength * wave * 0.6 +
            domainHover * 0.1 +
            pulse * 0.3) *
            taper) /
            channels,
        );
        if (alpha < 0.008) continue;
        ctx.beginPath();
        ctx.moveTo(this.points[(p - 1) * 2], this.points[(p - 1) * 2 + 1]);
        ctx.lineTo(this.points[p * 2], this.points[p * 2 + 1]);
        ctx.strokeStyle = `rgba(${prefix},${alpha})`;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    }
  }
  private drawCore(still: boolean) {
    const ctx = this.ctx,
      layout = this.layout,
      core = this.core;
    const color = `${Math.round(core.color[0])},${Math.round(core.color[1])},${Math.round(core.color[2])}`;
    const r = layout.coreRadius;
    const glow = ctx.createRadialGradient(
      this.center.x,
      this.center.y,
      0,
      this.center.x,
      this.center.y,
      r * 1.35,
    );
    glow.addColorStop(0, `rgba(${color},.065)`);
    glow.addColorStop(0.55, `rgba(${color},.022)`);
    glow.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(
      this.center.x - r * 1.35,
      this.center.y - r * 1.35,
      r * 2.7,
      r * 2.7,
    );
    ctx.save();
    ctx.translate(this.center.x, this.center.y);
    ctx.globalCompositeOperation = "lighter";
    const count = Math.min(this.quality, Math.ceil(core.density) + 5);
    for (let f = 0; f < count; f++) {
      const fade = clamp((core.density - f) / 6 + 0.3);
      const alpha =
        (0.1 +
          0.19 *
            (0.5 + 0.5 * Math.sin(f * 1.7 + this.propagation.time * 0.38))) *
        fade *
        (0.8 + core.intensity * 0.4);
      ctx.beginPath();
      for (let p = 0; p < CORE_SAMPLES; p++) {
        const index = (f * CORE_SAMPLES + p) * 2,
          x = core.points[index] * r,
          y = core.points[index + 1] * r;
        if (p === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${color},${alpha})`;
      ctx.lineWidth = f % 5 === 0 ? 0.85 : 0.48;
      ctx.stroke();
    }
    // Restrained motes belong to the evolving field, never the root junctions.
    for (let i = 0; i < Math.min(this.quality, layout.mobile ? 16 : 32); i++) {
      core.anchor(
        this.anchors,
        i,
        0.3 + this.propagation.time * 0.018 + i * 0.013,
      );
      ctx.fillStyle = `rgba(${color},${0.12 + 0.18 * (0.5 + 0.5 * Math.sin(i + this.propagation.time))})`;
      ctx.fillRect(this.anchors[0] * r, this.anchors[1] * r, 0.8, 0.8);
    }
    ctx.restore();
  }
  render(dt: number, still = false) {
    const began = performance.now();
    if (!still) this.propagation.tick(dt);
    const time = this.propagation.time,
      layout = this.layout;
    const mix = still ? 1 : ease((time - this.layoutChanged) / 0.65);
    this.displayHeight = lerp(this.fromHeight, layout.height, mix);
    const stageHeight = `${Number(this.displayHeight.toFixed(3))}px`;
    if (this.bindings.stage && this.bindings.stage.style.height !== stageHeight)
      this.bindings.stage.style.height = stageHeight;
    if (mix === 1 && this.heightBudget !== layout.height) {
      this.heightBudget = layout.height;
      this.syncViewport(this.heightBudget);
    }
    this.center.x = lerp(this.fromCenter.x, layout.cx, mix);
    this.center.y = lerp(this.fromCenter.y, layout.cy, mix);
    const ctx = this.ctx;
    ctx.clearRect(0, 0, layout.width, this.heightBudget);
    const rootTransform = `translate(${this.center.x.toFixed(3)},${this.center.y.toFixed(3)})`;
    if (this.bindings.roots?.getAttribute("transform") !== rootTransform)
      this.bindings.roots?.setAttribute("transform", rootTransform);
    if (this.bindings.coreButton) {
      const transform = `translate3d(${this.center.x - layout.coreRadius}px,${this.center.y - layout.coreRadius}px,0)`;
      if (this.coreTransform !== transform) {
        this.bindings.coreButton.style.transform = transform;
        this.coreTransform = transform;
      }
    }
    const focus = this.propagation.focusStrength();
    const intro = still ? 1 : ease(time / 1.65);
    for (const domain of domains) {
      const state = this.propagation.states.find((s) => s.id === domain.id)!;
      const sector = layout.sectors.find((s) => s.id === domain.id)!;
      const group = this.bindings.domainVisuals.get(domain.id);
      const hoverTarget = this.hover.domain === domain.id ? 1 : 0;
      const hover = still
        ? hoverTarget
        : lerp(
            this.domainHoverAmounts.get(domain.id) || 0,
            hoverTarget,
            1 - Math.exp(-dt * 11),
          );
      this.domainHoverAmounts.set(domain.id, hover);
      if (group) {
        // Radial scaling preserves the angular gap throughout absorption.
        const inward = -hover * 2;
        const transform = `translate(${(-Math.cos(sector.angle) * inward).toFixed(3)},${(-Math.sin(sector.angle) * inward).toFixed(3)}) scale(${(1 - state.absorb * 0.72).toFixed(4)})`;
        if (group.getAttribute("transform") !== transform)
          group.setAttribute("transform", transform);
        const opacity = String(+((1 - ease(state.absorb)) * intro).toFixed(3));
        if (group.style.opacity !== opacity) group.style.opacity = opacity;
        const prominence = (
          domain.id === this.propagation.active ? 1 : 1 - focus * 0.6
        ).toFixed(3);
        if (group.style.getPropertyValue("--domain-emphasis") !== prominence)
          group.style.setProperty("--domain-emphasis", prominence);
        const anticipation =
          state.mode === "incoming" && state.absorb < 0.75 ? 0.2 : 0;
        const filter =
          hover > 0.002 || anticipation
            ? `brightness(${(1 + hover * 0.3 + anticipation).toFixed(3)})`
            : "none";
        if (group.style.filter !== filter) group.style.filter = filter;
      }
    }
    const energy: LeafEnergy = {
      front: 0,
      power: 0,
      strength: 0,
      direction: 1,
    };
    let allPowered = true;
    if (this.hover.until && performance.now() > this.hover.until) {
      this.hover.technology = null;
      this.hover.until = 0;
    }
    // Sample before the conduits so every source sits on this exact core frame.
    this.core.sample(time, this.quality);
    for (const leaf of layout.leaves) {
      const id = leaf.technology.id;
      this.propagation.energy(leaf, layout, energy);
      if (leaf.domainId === this.propagation.active && energy.power < 0.99)
        allPowered = false;
      const desiredHover = this.hover.technology === id ? 1 : 0;
      const previousHover = this.hoverAmounts.get(id) || 0;
      const hover = still
        ? desiredHover
        : lerp(previousHover, desiredHover, 1 - Math.exp(-dt * 9));
      this.hoverAmounts.set(id, hover);
      const domainHover =
        (this.domainHoverAmounts.get(leaf.domainId) || 0) * 0.75;
      const emphasis =
        leaf.domainId === this.propagation.active || energy.strength > 0.03
          ? 1
          : 1 - focus * 0.55;
      const point = this.getPosition(leaf, time, mix, energy.power, hover);
      this.drawNetwork(
        leaf,
        point,
        energy,
        emphasis,
        hover,
        domainHover,
        still,
      );
      const element = this.bindings.technologyVisuals.get(id);
      if (element) {
        const domainState =
          this.propagation.states[this.propagation.index.get(id)!.domain];
        const retiring =
          layout.mobile &&
          layout.focused === leaf.domainId &&
          this.propagation.active !== leaf.domainId;
        const retirement = retiring
          ? domainState.mode === "outgoing"
            ? 1 -
              ease(
                (time - domainState.start) /
                  (this.propagation.active
                    ? 0.32
                    : domainState.retractDuration),
              )
            : 0
          : 1;
        const x = point.x - leaf.x - leaf.width / 2,
          y = point.y - leaf.y - leaf.height / 2,
          scale =
            (1 + energy.power * 0.07 + hover * 0.05) * (0.2 + retirement * 0.8);
        let painted = this.painted.get(id);
        if (!painted) {
          painted = { x: Infinity, y: Infinity, scale: 0 };
          this.painted.set(id, painted);
        }
        if (
          Math.abs(painted.x - x) > 0.04 ||
          Math.abs(painted.y - y) > 0.04 ||
          Math.abs(painted.scale - scale) > 0.0005
        ) {
          element.style.transform = `translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,0) scale(${scale.toFixed(4)})`;
          painted.x = x;
          painted.y = y;
          painted.scale = scale;
        }
        const entering =
          layout.focused === leaf.domainId && mix < 1
            ? ease((mix - 0.72) / 0.28)
            : 1;
        const opacity = String(
          +clamp(
            (0.6 * emphasis +
              energy.power * 0.4 +
              hover * 0.25 +
              domainHover * 0.12) *
              intro *
              entering *
              retirement,
          ).toFixed(3),
        );
        if (element.style.opacity !== opacity) element.style.opacity = opacity;
        const power = energy.power.toFixed(3),
          local = hover.toFixed(3);
        if (element.style.getPropertyValue("--energy") !== power)
          element.style.setProperty("--energy", power);
        if (element.style.getPropertyValue("--local-hover") !== local)
          element.style.setProperty("--local-hover", local);
      }
      if (energy.power > 0.02 && !this.powered.has(id)) {
        this.powered.add(id);
        this.root.dispatchEvent(
          new CustomEvent("ecosystem:activation", {
            detail: { id, time, front: energy.front, power: energy.power },
          }),
        );
      }
      if (energy.power < 0.001) this.powered.delete(id);
    }
    this.drawCore(still);
    const retracting = this.propagation.states.some(
      (state) => state.mode === "outgoing",
    );
    const next = this.propagation.active
      ? allPowered
        ? "active"
        : "energizing"
      : retracting
        ? "retracting"
        : "idle";
    if (next !== this.state) {
      this.state = next;
      this.root.dataset.state = next;
      this.root.dispatchEvent(
        new CustomEvent("ecosystem:state", {
          detail: { state: next, active: this.propagation.active },
        }),
      );
    }
    const work = performance.now() - began;
    this.ema = this.ema * 0.97 + work * 0.03;
    if (!still) {
      this.workSamples.push(work);
      this.frameIntervals.push(dt * 1000);
      this.count++;
      if (this.count % 120 === 0) {
        const sorted = [...this.workSamples].sort((a, b) => a - b);
        const avg =
          this.workSamples.reduce((a, b) => a + b, 0) / this.workSamples.length;
        const frame =
          this.frameIntervals.reduce((a, b) => a + b, 0) /
          this.frameIntervals.length;
        this.root.dispatchEvent(
          new CustomEvent("ecosystem:performance", {
            detail: {
              workMs: avg,
              p95Ms: sorted[Math.floor(sorted.length * 0.95)],
              frameMs: frame,
              fps: 1000 / frame,
              filaments: this.quality,
              dpr: this.dpr,
              mobile: layout.mobile,
            },
          }),
        );
        this.workSamples.length = 0;
        this.frameIntervals.length = 0;
        if (this.ema > 10 && this.quality > 18)
          this.quality = Math.max(18, this.quality - 6);
      }
    }
  }
  destroy() {
    this.ctx.clearRect(0, 0, this.layout.width, this.layout.height);
    this.positions.clear();
    this.painted.clear();
    this.fromPositions.clear();
    this.hoverAmounts.clear();
    this.domainHoverAmounts.clear();
    this.powered.clear();
  }
}
