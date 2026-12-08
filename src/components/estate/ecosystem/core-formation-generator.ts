import { clamp, ease, lerp, TAU } from "./radial-layout-engine";
export const CORE_SAMPLES = 64,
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
  const p = filament * 2.399963229728653,
    a = u * TAU,
    time = t * config.speed;
  const wave = Math.sin(a * config.frequency + p * 0.23 + time * 0.71),
    fine = Math.sin(a * config.secondary - time * 0.43 + p * 0.61);
  const radius = 0.54 + config.amplitude * 0.19 * wave + 0.12 * fine;
  const bend = config.curvature * Math.sin(a * 2 + p * 0.15 + time * 0.37);
  let x = 0,
    y = 0;
  switch (config.family) {
    case 0: {
      const twist = a + config.twist * Math.sin(a * 3 + time + p * 0.07);
      x = Math.cos(twist) * radius;
      y = Math.sin(a + bend) * radius;
      break;
    }
    case 1:
      x = Math.sin(a + bend) * (0.58 + 0.18 * Math.sin(p + time * 0.3));
      y = Math.sin(a * 2 + p * 0.08 + time * 0.19) * 0.44 + Math.cos(a) * 0.13;
      break;
    case 2: {
      const r = radius * (0.76 + 0.26 * Math.sin(a * 3 + time * 0.4 + p * 0.1));
      x = Math.cos(a + bend) * r;
      y = Math.sin(a - bend) * r;
      break;
    }
    case 3:
      x = Math.cos(a) * radius * (0.7 + 0.2 * Math.cos(a * 5 - time));
      y =
        Math.sin(a + config.twist * 0.4) * radius +
        Math.sin(a * 3 + p * 0.14) * 0.12;
      break;
    case 4:
      x = Math.sin(a + Math.cos(a * 3 + time * 0.25) * 0.3) * radius;
      y = Math.cos(a * 2 + p * 0.09) * radius * 0.74;
      break;
    case 5:
      x =
        Math.sin(a * 2 + bend + p * 0.06) * 0.48 +
        Math.sin(a * 5 - time * 0.4) * 0.12;
      y = Math.cos(a * 3 + p * 0.04 + time * 0.13) * 0.45;
      break;
    case 6: {
      const warp = a + radius * config.twist + time * 0.14;
      x = Math.cos(warp) * radius;
      y = Math.sin(warp) * radius * (0.75 + 0.2 * Math.cos(a * 2 + p));
      break;
    }
    case 7:
      x =
        Math.sin(a + bend) * 0.58 +
        Math.sin(a * 3 - time * 0.36 + p * 0.12) * 0.13;
      y = Math.cos(a * 2 + time * 0.15 + p * 0.09) * 0.43 + Math.sin(a) * 0.15;
      break;
    case 8: {
      const r = radius * (0.7 + 0.22 * Math.sin(a * 2 + p * 0.2));
      x = Math.cos(a + wave * 0.22) * r;
      y = Math.sin(a) * r + Math.cos(a * 4 - time * 0.3 + p * 0.08) * 0.12;
      break;
    }
    default:
      x = Math.cos(a + bend) * radius + Math.sin(a * 4 + time * 0.2) * 0.11;
      y = Math.sin(a + fine * 0.15) * radius * 0.84;
  }
  const slow = time * 0.055 * config.spin,
    cs = Math.cos(slow),
    sn = Math.sin(slow);
  buffer[index] = (x * cs - y * sn) * config.scale * config.elongation;
  buffer[index + 1] = ((x * sn + y * cs) * config.scale) / config.elongation;
}
export class CoreFormationGenerator {
  readonly points = new Float32Array(MAX_FILAMENTS * CORE_SAMPLES * 2);
  private frozen = new Float32Array(this.points.length);
  private scratch = new Float32Array(2);
  private colorFrom = rgb("#00CDE8");
  private colorTo = rgb("#00CDE8");
  readonly color = new Float64Array(this.colorFrom);
  private changedAt = -10;
  private previousDensity = 48;
  private previousIntensity = 0.65;
  private lastFamily = -1;
  private serial = 0;
  configuration: Formation;
  density = 48;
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
      frequency: 2 + Math.random() * 3.6,
      secondary: 5 + Math.random() * 4.8,
      amplitude: 0.55 + Math.random() * 0.85,
      curvature: 0.12 + Math.random() * 0.5,
      twist: 0.3 + Math.random() * 1.5,
      spin: Math.random() < 0.5 ? -1 : 1,
      speed: 0.24 + Math.random() * 0.38,
      elongation: 0.9 + Math.random() * 0.2,
      density: 36 + Math.floor(Math.random() * 28),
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
