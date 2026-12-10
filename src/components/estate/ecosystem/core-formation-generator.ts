import { clamp, ease, lerp, TAU } from "./radial-layout-engine";
export const IDLE_CORE_COLOR = "#ED6213";
export const CORE_SAMPLES = 192,
  MAX_FILAMENTS = 64;
export type ReactionReason =
  | "idle"
  | "engagement"
  | "absorption"
  | "switch"
  | "disengagement"
  | "retraction";
export interface Formation {
  family: number;
  phase: number;
  frequency: number;
  secondary: number;
  amplitude: number;
  curvature: number;
  twist: number;
  spin: number;
  speed: number;
  elongation: number;
  density: number;
  scale: number;
  intensity: number;
  duration: number;
  signature: string;
}
export const rgb = (hex: string) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
/** A bounded procedural surface, sampled as interwoven open filaments. No sphere
 * mesh, perimeter, central disc or artificial containment is drawn. */
function writeFormation(
  buffer: Float32Array,
  index: number,
  config: Formation,
  t: number,
  u: number,
  filament: number,
) {
  // Periodic toroidal / harmonic ribbons share one continuous surface.
  // Filaments differ in phase, rather than receiving independent vertex noise.
  const phase = filament * TAU / 36;
  const a = u * TAU;
  const time = t * config.speed;
  const lobes = 2 + config.family % 3;
  const warp = a + 0.13 * config.twist * Math.sin(2 * a + time * 0.23);
  const v = lobes * a + phase + time * 0.3;
  const radius = 0.66 + 0.16 * Math.cos(v) +
    0.055 * config.amplitude * Math.sin(3 * a + time * 0.17);
  let x = radius * Math.cos(warp);
  let y = radius * Math.sin(warp) * (0.68 + config.family % 3 * 0.09) +
    0.16 * Math.sin(v);
  if (config.family >= 5) {
    x = 0.66 * Math.sin(a + 0.18 * Math.sin(v)) + 0.15 * Math.cos(v);
    y = 0.50 * Math.sin(2 * a + time * 0.12) + 0.17 * Math.sin(v + phase * 0.1);
  }
  const slow = time * 0.055 * config.spin;
  const cs = Math.cos(slow), sn = Math.sin(slow);
  buffer[index] = (x * cs - y * sn) * config.scale * config.elongation;
  buffer[index + 1] = (x * sn + y * cs) * config.scale / config.elongation;

}
export class CoreFormationGenerator {
  readonly points = new Float32Array(MAX_FILAMENTS * CORE_SAMPLES * 2);
  private frozen = new Float32Array(this.points.length);
  private scratch = new Float32Array(2);
  private colorFrom = rgb(IDLE_CORE_COLOR);
  private colorTo = rgb(IDLE_CORE_COLOR);
  readonly color = new Float64Array(this.colorFrom);
  private changedAt = -10;
  private previousDensity = 32;
  private previousIntensity = 0.65;
  private lastFamily = -1;
  private serial = 0;
  configuration: Formation;
  density = 32;
  intensity = 0.65;
  constructor(
    private notify: (
      detail: Formation & { reason: ReactionReason },
    ) => void = () => {},
  ) {
    this.configuration = this.randomFormation("idle");
    this.sample(0);
    this.frozen.set(this.points);
  }
  private randomFormation(reason: ReactionReason): Formation {
    const family = (this.lastFamily + 1 + Math.floor(Math.random() * 9)) % 10;
    this.lastFamily = family;
    const contraction = reason === "disengagement";
    return {
      family,
      phase: Math.random() * TAU,
      frequency: 2 + Math.floor(Math.random() * 3),
      secondary: 3 + Math.floor(Math.random() * 3),
      amplitude: 0.55 + Math.random() * 0.85,
      curvature: 0.12 + Math.random() * 0.5,
      twist: 0.3 + Math.random() * 1.5,
      spin: Math.random() < 0.5 ? -1 : 1,
      speed: 0.24 + Math.random() * 0.38,
      elongation: 0.9 + Math.random() * 0.2,
      density: 28 + Math.floor(Math.random() * 9),
      scale: contraction
        ? 0.67 + Math.random() * 0.16
        : 0.9 + Math.random() * 0.22,
      intensity: reason === "idle" ? 0.65 : 1 + Math.random() * 0.4,
      duration: 0.75 + Math.random() * 0.6,
      signature: `${Date.now().toString(36)}-${(++this.serial).toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
    };
  }
  react(reason: ReactionReason, time: number, color: string) {
    this.frozen.set(this.points);
    this.previousDensity = this.density;
    this.previousIntensity = this.intensity;
    this.colorFrom = Array.from(this.color);
    this.colorTo = rgb(color);
    this.configuration = this.randomFormation(reason);
    this.changedAt = time;
    this.notify({ ...this.configuration, reason });
  }
  sample(time: number, count = MAX_FILAMENTS) {
    const mix = ease((time - this.changedAt) / this.configuration.duration);
    for (let c = 0; c < 3; c++)
      this.color[c] = lerp(this.colorFrom[c], this.colorTo[c], mix);
    this.density = lerp(this.previousDensity, this.configuration.density, mix);
    this.intensity = lerp(
      this.previousIntensity,
      this.configuration.intensity,
      mix,
    );
    for (let f = 0; f < count; f++)
      for (let p = 0; p < CORE_SAMPLES; p++) {
        const offset = (f * CORE_SAMPLES + p) * 2;
        writeFormation(
          this.scratch,
          0,
          this.configuration,
          time + this.configuration.phase,
          p / CORE_SAMPLES,
          f,
        );
        this.points[offset] = lerp(this.frozen[offset], this.scratch[0], mix);
        this.points[offset + 1] = lerp(
          this.frozen[offset + 1],
          this.scratch[1],
          mix,
        );
      }
  }
  /** Exactly the same sampled curves feed the visible field and its conduits. */
  anchor(output: Float64Array, filament: number, u: number) {
    const f = Math.abs(filament) % MAX_FILAMENTS,
      p = (0.5 + 0.5 * Math.sin(u * TAU)) * (CORE_SAMPLES - 1);
    // Reverse smoothly at an open filament's ends rather than connecting its
    // unrendered closing seam. Conduits always attach to a visible segment.
    const a = Math.min(CORE_SAMPLES - 2, Math.floor(p)),
      b = a + 1,
      t = p - a;
    const i = (f * CORE_SAMPLES + a) * 2,
      j = (f * CORE_SAMPLES + b) * 2;
    output[0] = lerp(this.points[i], this.points[j], t);
    output[1] = lerp(this.points[i + 1], this.points[j + 1], t);
    const dx = this.points[j] - this.points[i],
      dy = this.points[j + 1] - this.points[i + 1],
      length = Math.hypot(dx, dy) || 1;
    output[2] = dx / length;
    output[3] = dy / length;
  }
  settle() {
    this.changedAt = -100;
  }
}
