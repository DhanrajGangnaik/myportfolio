import { ParticleCore, type ParticleFrame } from "./particle-core";
import { domains } from "./ecosystem-data";
import {
  CoreFormationGenerator,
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
  particles: HTMLCanvasElement | null;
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
  core: boolean;
  coreUntil: number;
  pointerX: number;
  pointerY: number;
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
  private points = new Float32Array(130);
  private conduit = new Float64Array(14);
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
  private quality = 28;
  private particles: ParticleCore | null = null;
  private coreHover = 0;
  private pointerX = 0;
  private pointerY = 0;
  private glitch = 0;
  private burstAt = -100;
  private burstFrom = 0;
  private interactionSeed = 0;
  private targetSeed = 0;
  private visibility = new Map<string, number>();
  private flowPhases = new Map<string, number>();
  private paths = new Map<string, Float32Array>();
  private pathHover: string | null = null;
  private leafEnergy: LeafEnergy = {front:0,power:0,strength:0,direction:1};
  private particleFrame: ParticleFrame = {time:0,hover:0,glitch:0,seed:0,pointerX:0,pointerY:0,influence:0,intensity:0,color:new Float64Array(3)};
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
    if (bindings.particles) this.particles = new ParticleCore(bindings.particles);
    root.dataset.coreRenderer = this.particles?.available ? "webgl" : "canvas-fallback";
    for (const domain of domains) for (const technology of domain.technologies) {
      this.paths.set(technology.id, new Float32Array(130));
      this.visibility.set(technology.id, 0);
    }
    this.center = { x: layout.cx, y: layout.cy };
    this.fromCenter = { ...this.center };
    this.setLayout(layout, true);
  }
  setLayout(layout: RadialLayout, initial = false) {
    this.painted.clear();
    this.coreTransform = "";
    this.fromCenter = { ...this.center };
    this.fromPositions = new Map(Array.from(this.positions, ([id, point]) => [id, { ...point }]));
    this.fromHeight = initial
      ? layout.height
      : this.displayHeight || layout.height;
    this.displayHeight = this.fromHeight;
    this.heightBudget = Math.max(this.fromHeight, layout.height);
    this.layout = layout;
    this.layoutChanged = this.propagation.time;
    this.quality = layout.mobile ? 20 : 28;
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
      this.fromPositions = new Map(Array.from(this.positions, ([id, point]) => [id, { ...point }]));
      this.layoutChanged = -100;
    }
  }
  private syncViewport(height: number) {
    const w = Math.round(this.layout.width * this.dpr),
      h = Math.round(height * this.dpr);
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.particles?.resize(this.layout.coreRadius, this.dpr, this.layout.mobile);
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
    this.burstFrom = this.glitch;
    this.burstAt = immediate ? -100 : this.propagation.time;
    this.targetSeed = Math.random() * 20;
    if (id && id === this.propagation.active) {
      this.core.react("engagement", this.propagation.time, this.colors.get(id)!);
      if (immediate) this.core.settle();
      return;
    }
    this.propagation.command(id, this.layout, immediate);
  }
  pointer(x: number, y: number, technology: string | null, touch = false) {
    this.hover.pointerX = (x - this.center.x) / this.layout.coreRadius;
    this.hover.pointerY = (y - this.center.y) / this.layout.coreRadius;
    this.hover.core = Math.hypot(this.hover.pointerX, this.hover.pointerY) < 1;
    if (touch && this.hover.core) this.hover.coreUntil = performance.now() + 600;
    this.pathHover = null;
    if (technology || this.hover.core || touch) return;
    let distance = 8;
    for (const leaf of this.layout.leaves) {
      const id = leaf.technology.id;
      if ((this.visibility.get(id) || 0) < .2) continue;
      const points = this.paths.get(id)!;
      for (let p = 1; p <= 64; p++) {
        const ax = points[(p-1)*2], ay = points[(p-1)*2+1];
        const dx = points[p*2]-ax, dy = points[p*2+1]-ay;
        const u = clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy || 1));
        const d = Math.hypot(x-ax-u*dx,y-ay-u*dy);
        if (d < distance) { distance=d; this.pathHover=id; }
      }
    }
  }
  leavePointer() { this.hover.core = false; this.pathHover = null; }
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
    const extension = (breath + power * 2 + hover * 3) * mix;
    point.x = lerp(previous.x, leaf.x, mix) + Math.cos(leaf.angle) * extension;
    point.y =
      lerp(previous.y, leaf.y, mix) +
      Math.sin(leaf.angle) * extension;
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
    const rawAngle = Math.atan2(end.y - this.center.y, end.x - this.center.x);
    const targetAngle = sector.angle + Math.atan2(Math.sin(rawAngle - sector.angle), Math.cos(rawAngle - sector.angle));
    const midAngle =
      layout.mobile && layout.focused === leaf.domainId
        ? lerp(sector.angle, targetAngle, ease(state.absorb))
        : lerp(sector.angle, targetAngle, 0.65);
    const middleR =
      (layout.radius + layout.thickness * 0.5) * (1 - state.absorb * 0.25) +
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
    this.conduit[0]=ox; this.conduit[1]=oy;
    this.conduit[2]=c1x; this.conduit[3]=c1y; this.conduit[4]=c2x; this.conduit[5]=c2y;
    this.conduit[6]=mx; this.conduit[7]=my; this.conduit[8]=c3x; this.conduit[9]=c3y;
    this.conduit[10]=c4x; this.conduit[11]=c4y; this.conduit[12]=end.x; this.conduit[13]=end.y;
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
    const channels = active ? 2 : 1;
    const samples = 64;
    const prefix = hexPrefixes[leaf.domainId];
    if (localHover > 0.1 && !this.pulseStarts.has(leaf.technology.id))
      this.pulseStarts.set(leaf.technology.id, t);
    if (localHover < 0.01) this.pulseStarts.delete(leaf.technology.id);
    for (let channel = 0; channel < channels; channel++) {
      this.sampleConduit(leaf, point, channel, samples);
      if (channel === 0) this.paths.get(leaf.technology.id)!.set(this.points);
      ctx.beginPath();
      const c = this.conduit;
      if (active) {
        ctx.moveTo(c[0], c[1]);
        ctx.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7]);
      } else ctx.moveTo(c[6], c[7]);
      ctx.bezierCurveTo(c[8], c[9], c[10], c[11], c[12], c[13]);
      ctx.lineWidth = active ? 0.9 : 0.85;
      ctx.strokeStyle = `rgba(${prefix},${(0.40 * emphasis + 0.16 * localHover) / (channel + 1)})`;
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
                      (this.flowPhases.get(leaf.technology.id) || 0) * (1 + channel * 0.17) +
                      leaf.phase +
                      channel * 1.3,
                  ),
              2,
            );
        // A long soft envelope, not a particle head or a bright convergence bead.
        const junctionFeather =
          1 - 0.82 * Math.exp(-Math.pow((u - 0.43) / 0.105, 2));
        const taper =
          (0.26 + 0.74 * Math.sin(Math.PI * clamp(u))) * junctionFeather;
        const alpha = Math.min(
          0.65,
          ((gate * energy.strength * wave * (0.65 + localHover * 0.65) +
            domainHover * 0.1) *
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
    const frame = this.particleFrame;
    frame.time = this.propagation.time;
    frame.hover = still ? 0 : this.coreHover;
    frame.glitch = still ? 0 : this.glitch;
    frame.seed = this.interactionSeed;
    frame.pointerX = this.pointerX;
    frame.pointerY = this.pointerY;
    frame.influence = still ? 0 : this.coreHover;
    frame.intensity = this.core.intensity;
    frame.color = this.core.color;
    const renderer = this.particles?.available ? "webgl" : "canvas-fallback";
    if (this.root.dataset.coreRenderer !== renderer) this.root.dataset.coreRenderer = renderer;
    if (this.particles?.available) {
      this.particles.render(frame, this.center.x, this.center.y);
      return;
    }
    // Same local fluid field and spectral offsets, at a smaller CPU budget.
    const ctx = this.ctx, r = this.layout.coreRadius, time = frame.time;
    const color = this.core.color;
    const primary = `rgb(${color[0]},${color[1]},${color[2]})`;
    const red = "#ff507b", blue = "#547dff";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i=0; i<1000; i++) {
      const z = 1 - 2*(i+.5)/1000, a = i*2.399963 + time*.08;
      const ring = Math.sqrt(1-z*z)*(.55+.30*Math.sin(i*1.73)**2);
      let x = Math.cos(a)*ring, y = Math.sin(a)*ring;
      const dx=x-frame.pointerX, dy=y-frame.pointerY;
      const field=Math.exp(-(dx*dx+dy*dy)/.13)*frame.influence;
      x += -dy*field*.085 + Math.sin(i+time)*frame.glitch*.035;
      y += dx*field*.085;
      const separation=.25+frame.hover*.8+frame.glitch*1.2;
      ctx.globalAlpha = (.22+.40*(z+1)/2)*(1+field*.5);
      ctx.fillStyle=primary;
      ctx.fillRect(this.center.x+x*r, this.center.y+y*r, 1.2, 1.2);
      if (i%3===0) {
        ctx.globalAlpha *= .18+frame.hover*.35+frame.glitch*.3;
        ctx.fillStyle=red; ctx.fillRect(this.center.x+x*r-separation,this.center.y+y*r,1,1);
        ctx.fillStyle=blue; ctx.fillRect(this.center.x+x*r+separation,this.center.y+y*r,1,1);
      }
    }
    ctx.restore();
  }

  render(dt: number, still = false) {
    const began = performance.now();
    dt = Math.min(Math.max(dt, 0), .05);
    if (!still) this.propagation.tick(dt);
    const age = this.propagation.time - this.burstAt;
    this.glitch = still ? 0 : age < .14
      ? lerp(this.burstFrom, 1, ease(age/.14))
      : 1-ease((age-.14)/.60);
    const coreTarget = this.hover.core || performance.now() < this.hover.coreUntil ? 1 : 0;
    this.coreHover = still ? 0 : lerp(this.coreHover, coreTarget, 1-Math.exp(-dt*(coreTarget ? 16 : 10)));
    this.pointerX = lerp(this.pointerX, this.hover.pointerX, 1-Math.exp(-dt*20));
    this.pointerY = lerp(this.pointerY, this.hover.pointerY, 1-Math.exp(-dt*20));
    this.interactionSeed = lerp(this.interactionSeed, this.targetSeed, 1-Math.exp(-dt*9));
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
            1 - Math.exp(-dt * (hoverTarget ? 17 : 10)),
          );
      this.domainHoverAmounts.set(domain.id, hover);
      if (group) {
        // Radial scaling preserves the angular gap throughout absorption.
        const inward = still ? 0 : -hover * 3;
        const transform = `translate(${(-Math.cos(sector.angle) * inward).toFixed(3)},${(-Math.sin(sector.angle) * inward).toFixed(3)}) scale(${(1 - state.absorb * 0.72).toFixed(4)})`;
        if (group.getAttribute("transform") !== transform)
          group.setAttribute("transform", transform);
        const opacity = String(+((1 - ease(state.absorb)) * intro).toFixed(3));
        if (group.style.opacity !== opacity) group.style.opacity = opacity;
        const prominence = (
          domain.id === this.propagation.active ? 1 : 1 - focus * 0.38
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
        group.style.setProperty("--domain-hover", hover.toFixed(3));
      }
    }
    const energy = this.leafEnergy;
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
      const desiredHover = this.hover.technology === id || this.pathHover === id ? 1 : 0;
      const previousHover = this.hoverAmounts.get(id) || 0;
      const hover = still
        ? desiredHover
        : lerp(previousHover, desiredHover, 1 - Math.exp(-dt * (desiredHover ? 16 : 10)));
      this.hoverAmounts.set(id, hover);
      const domainHover =
        (this.domainHoverAmounts.get(leaf.domainId) || 0) * 0.75;
      const emphasis =
        leaf.domainId === this.propagation.active || energy.strength > 0.03
          ? 1
          : 1 - focus * 0.35;
      const point = this.getPosition(leaf, time, mix, energy.power, hover);
      const selected = leaf.domainId === this.propagation.active;
      const domainState = this.propagation.states[this.propagation.index.get(id)!.domain];
      const reverse = !this.propagation.active && domainState.mode === "outgoing";
      const targetVisibility = selected ? ease(energy.strength) : reverse ? Math.min(this.visibility.get(id) || 0, energy.strength) : 0;
      const visibility = still ? targetVisibility : lerp(this.visibility.get(id) || 0, targetVisibility, 1-Math.exp(-dt*14));
      this.visibility.set(id, visibility);
      this.flowPhases.set(id, (this.flowPhases.get(id) || 0) + (still ? 0 : dt*(2.8 + hover*3.5)*energy.direction));
      if (visibility > .002) {
        ctx.globalAlpha = visibility;
        this.drawNetwork(leaf, point, energy, emphasis, hover, domainHover, still);
        ctx.globalAlpha = 1;
      }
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
            (1 + (still ? 0 : energy.power * 0.02 + hover * 0.15)) * (0.2 + retirement * 0.8);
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
            (1 * emphasis +
              energy.power * 0.4 +
              hover * 0.25 +
              domainHover * 0.12) *
              intro *
              entering *
              retirement * visibility,
          ).toFixed(3),
        );
        if (element.style.opacity !== opacity) element.style.opacity = opacity;
        const hit = element.parentElement!;
        hit.style.pointerEvents = selected && visibility > .15 ? "auto" : "none";
        hit.style.visibility = visibility > .002 ? "visible" : "hidden";
        hit.dataset.revealed = String(selected && visibility > .15);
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
              particles: this.particles?.particles || 1000,
              coreRenderer: this.particles?.available ? "webgl" : "canvas-fallback",
              frameP95Ms: [...this.frameIntervals].sort((a,b)=>a-b)[Math.floor(this.frameIntervals.length*.95)],
              frameMaxMs: Math.max(...this.frameIntervals),
              glitch: this.glitch,
              coreHover: this.coreHover,
              filaments: this.quality,
              dpr: this.dpr,
              mobile: layout.mobile,
            },
          }),
        );
        this.workSamples.length = 0;
        this.frameIntervals.length = 0;
        this.particles?.adapt(this.ema > 10);
        if (this.ema > 10 && this.quality > 18)
          this.quality = Math.max(18, this.quality - 6);
      }
    }
  }
  destroy() {
    this.particles?.destroy();
    this.ctx.clearRect(0, 0, this.layout.width, this.layout.height);
    this.positions.clear();
    this.painted.clear();
    this.fromPositions.clear();
    this.hoverAmounts.clear();
    this.domainHoverAmounts.clear();
    this.powered.clear();
  }
}
