import type { Domain } from "./ecosystem-data";
import { CoreFormationGenerator, IDLE_CORE_COLOR } from "./core-formation-generator";
import {
  clamp,
  ease,
  lerp,
  type Leaf,
  type RadialLayout,
} from "./radial-layout-engine";
interface DomainEnergy {
  id: string;
  mode: "idle" | "incoming" | "outgoing";
  start: number;
  absorbDuration: number;
  retractDuration: number;
  absorb: number;
  fromAbsorb: number;
  fromFront: Float32Array;
  fromPower: Float32Array;
}
export interface LeafEnergy {
  front: number;
  power: number;
  direction: number;
  strength: number;
}
export class EnergyPropagationController {
  readonly states: DomainEnergy[];
  readonly index = new Map<string, { domain: number; technology: number }>();
  active: string | null = null;
  time = 0;
  private followup: {
    at: number;
    reason: "absorption" | "retraction";
    color: string;
  } | null = null;
  private scratch: LeafEnergy = {
    front: 0,
    power: 0,
    direction: 1,
    strength: 0,
  };
  constructor(
    readonly domains: Domain[],
    readonly core: CoreFormationGenerator,
  ) {
    this.states = domains.map((domain, d) => {
      domain.technologies.forEach((tech, i) =>
        this.index.set(tech.id, { domain: d, technology: i }),
      );
      return {
        id: domain.id,
        mode: "idle",
        start: 0,
        absorbDuration: 0.7,
        retractDuration: 1,
        absorb: 0,
        fromAbsorb: 0,
        fromFront: new Float32Array(domain.technologies.length),
        fromPower: new Float32Array(domain.technologies.length),
      };
    });
  }
  command(id: string | null, layout: RadialLayout, immediate = false) {
    const reason = id
      ? this.active
        ? "switch"
        : "engagement"
      : "disengagement";
    for (const state of this.states) {
      const domainIndex = this.states.indexOf(state);
      for (const [index, technology] of this.domains[
        domainIndex
      ].technologies.entries()) {
        const leaf = layout.leaves.find(
          (item) => item.technology.id === technology.id,
        );
        if (leaf) {
          const energy = this.energy(leaf, layout, this.scratch);
          state.fromFront[index] = energy.front;
          state.fromPower[index] = energy.power;
        }
      }
      state.fromAbsorb = state.absorb;
      if (state.id === id) {
        state.mode = "incoming";
        state.start = this.time;
        state.absorbDuration = 0.62 + Math.random() * 0.24;
      } else if (state.mode !== "idle") {
        state.mode = "outgoing";
        state.start = this.time;
        state.retractDuration = 0.86 + Math.random() * 0.38;
      }
    }
    this.active = id;
    const color = this.domains.find((d) => d.id === id)?.color || IDLE_CORE_COLOR;
    this.core.react(reason, this.time, color);
    this.followup = {
      at: this.time + 0.34 + Math.random() * 0.18,
      reason: id ? "absorption" : "retraction",
      color,
    };
    if (immediate) this.settle();
  }
  tick(dt: number) {
    this.time += Math.min(dt, 0.1);
    if (this.followup && this.time >= this.followup.at) {
      const event = this.followup;
      this.followup = null;
      this.core.react(event.reason, this.time, event.color);
    }
    for (const state of this.states) {
      if (state.mode === "incoming")
        state.absorb = lerp(
          state.fromAbsorb,
          1,
          ease((this.time - state.start) / state.absorbDuration),
        );
      if (state.mode === "outgoing") {
        const p = (this.time - state.start) / state.retractDuration;
        state.absorb = lerp(state.fromAbsorb, 0, ease((p - 0.22) / 0.78));
        if (p >= 1) {
          state.absorb = 0;
          state.mode = "idle";
        }
      }
    }
  }
  settle() {
    if (this.followup) {
      const event = this.followup;
      this.followup = null;
      this.core.react(event.reason, this.time, event.color);
    }
    for (const state of this.states) {
      state.mode = state.id === this.active ? "incoming" : "idle";
      state.absorb = state.id === this.active ? 1 : 0;
      state.start = this.time - 20;
    }
    this.core.settle();
  }
  focusStrength() {
    return this.active
      ? 1
      : Math.max(
          0,
          ...this.states.map((s) =>
            s.mode === "outgoing"
              ? 1 - ease((this.time - s.start) / s.retractDuration)
              : 0,
          ),
        );
  }
  energy(leaf: Leaf, layout: RadialLayout, output: LeafEnergy): LeafEnergy {
    const location = this.index.get(leaf.technology.id)!;
    const state = this.states[location.domain];
    output.front = 0;
    output.power = 0;
    output.direction = 1;
    output.strength = 0;
    if (state.mode === "incoming") {
      const length = Math.hypot(leaf.x - layout.cx, leaf.y - layout.cy);
      const travel =
        0.58 +
        Math.min(0.43, (length / Math.max(layout.width, layout.height)) * 0.9);
      const supplyAt =
        state.start +
        state.absorbDuration * 0.78 +
        0.32 +
        location.technology * 0.052;
      output.front = clamp((this.time - supplyAt) / travel);
      output.power = ease((this.time - supplyAt - travel) / 0.24);
      output.strength = ease((this.time - supplyAt) / 0.22);
    } else if (state.mode === "outgoing") {
      const progress = ease((this.time - state.start) / state.retractDuration);
      output.front = state.fromFront[location.technology] * (1 - progress);
      output.power =
        state.fromPower[location.technology] *
        (1 - ease((this.time - state.start) / 0.48));
      output.direction = -1;
      output.strength =
        (1 - progress) * Math.max(0.15, state.fromFront[location.technology]);
    }
    return output;
  }
}
