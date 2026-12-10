import type { Domain } from "./ecosystem-data";
import type { Technology } from "@/data/technology-stack";
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export interface Point {
  x: number;
  y: number;
}
export interface Metrics {
  labels: Record<string, number>;
  names: Record<string, number>;
  fontSize: number;
  ascent: number;
  descent: number;
}
export interface Sector {
  id: string;
  start: number;
  end: number;
  angle: number;
  path: string;
  textPath: string;
  hitPath: string;
  textWidth: number;
  arcLength: number;
}
export interface Leaf {
  technology: Technology;
  domainId: string;
  x: number;
  y: number;
  angle: number;
  radius: number;
  width: number;
  height: number;
  reserveWidth: number;
  reserveHeight: number;
  phase: number;
  amplitude: number;
  speed: number;
  curvature: number;
  compact: boolean;
}
export interface RadialLayout {
  width: number;
  height: number;
  cx: number;
  cy: number;
  radius: number;
  thickness: number;
  coreRadius: number;
  mobile: boolean;
  focused: string | null;
  sectors: Sector[];
  leaves: Leaf[];
  iconSize: number;
  fontSize: number;
  failures: string[];
}
export function seededRandom(seed: string) {
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++)
    value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function annularSector(
  inner: number,
  outer: number,
  start: number,
  end: number,
) {
  const p = (r: number, a: number) =>
    `${(Math.cos(a) * r).toFixed(3)},${(Math.sin(a) * r).toFixed(3)}`;
  const large = end - start > Math.PI ? 1 : 0;
  return `M${p(outer, start)} A${outer},${outer} 0 ${large} 1 ${p(outer, end)} L${p(inner, end)} A${inner},${inner} 0 ${large} 0 ${p(inner, start)} Z`;
}
export function labelArc(radius: number, start: number, end: number) {
  const mid = (start + end) / 2,
    flip = Math.sin(mid) > 0;
  const a = flip ? end : start,
    b = flip ? start : end;
  return `M${(Math.cos(a) * radius).toFixed(3)},${(Math.sin(a) * radius).toFixed(3)} A${radius},${radius} 0 ${end - start > Math.PI ? 1 : 0} ${flip ? 0 : 1} ${(Math.cos(b) * radius).toFixed(3)},${(Math.sin(b) * radius).toFixed(3)}`;
}
export function boxesOverlap(
  a: { x: number; y: number; reserveWidth: number; reserveHeight: number },
  b: { x: number; y: number; reserveWidth: number; reserveHeight: number },
  pad = 2,
) {
  return (
    Math.abs(a.x - b.x) < (a.reserveWidth + b.reserveWidth) / 2 + pad &&
    Math.abs(a.y - b.y) < (a.reserveHeight + b.reserveHeight) / 2 + pad
  );
}
function makeSectors(
  domains: Domain[],
  metrics: Metrics,
  radius: number,
  thickness: number,
  mobile: boolean,
): Sector[] {
  const gap = mobile ? 3.6 / radius : Math.PI / 120;
  const required = domains.map(
    (d) => Math.max(44, metrics.labels[d.id] + (mobile ? 12 : 18)) / radius,
  );
  const spare = Math.max(
    0,
    TAU - gap * domains.length - required.reduce((a, b) => a + b, 0),
  );
  const total = domains.reduce(
    (sum, d) => sum + Math.pow(d.technologies.length, 1.1),
    0,
  );
  let cursor = -Math.PI / 2;
  return domains.map((domain, index) => {
    const span =
      required[index] +
      (spare * Math.pow(domain.technologies.length, 1.1)) / total;
    const start = cursor + gap / 2,
      end = cursor + span - gap / 2 + gap;
    cursor += span + gap;
    return {
      id: domain.id,
      start,
      end,
      angle: (start + end) / 2,
      path: annularSector(
        radius - thickness / 2,
        radius + thickness / 2,
        start,
        end,
      ),
      hitPath: annularSector(radius - 22, radius + 22, start, end),
      textPath: labelArc(radius, start, end),
      textWidth: metrics.labels[domain.id],
      arcLength: (end - start) * radius,
    };
  });
}
function leafBase(
  technology: Technology,
  domainId: string,
  iconSize: number,
  metrics: Metrics,
  mobile: boolean,
): Leaf {
  const random = seededRandom(technology.id);
  const compact = mobile;
  const width = technology.logo ? iconSize : metrics.names[technology.id] + 8;
  const height = technology.logo ? iconSize : 18;
  const amplitude = mobile ? 0.45 : 1.2 + random() * 1.8;
  return {
    technology,
    domainId,
    x: 0,
    y: 0,
    angle: 0,
    radius: 0,
    width,
    height,
    reserveWidth: width * 1.12 + (mobile ? 18 : 6),
    reserveHeight: height * 1.12 + (mobile ? 18 : 6),
    phase: random() * TAU,
    amplitude,
    speed: 0.28 + random() * 0.38,
    curvature: (random() - 0.5) * 0.38,
    compact,
  };
}
function withinSector(leaf: Leaf, sector: Sector, cx: number, cy: number) {
  for (const dx of [-leaf.reserveWidth / 2, leaf.reserveWidth / 2])
    for (const dy of [-leaf.reserveHeight / 2, leaf.reserveHeight / 2]) {
      let a = Math.atan2(leaf.y + dy - cy, leaf.x + dx - cx);
      while (a - sector.angle > Math.PI) a -= TAU;
      while (a - sector.angle < -Math.PI) a += TAU;
      if (a < sector.start + 0.008 || a > sector.end - 0.008) return false;
    }
  return true;
}
export function DesktopRadialLayout(
  width: number,
  domains: Domain[],
  metrics: Metrics,
): RadialLayout {
  // One square envelope; never independently scale the horizontal axis.
  const height = Math.min(width, 880);
  const cx = width / 2, cy = height / 2;
  const radius = height * 0.32;
  const thickness = Math.min(radius * 0.21, 44);
  const labelScale = radius / 180;
  const scaledMetrics = { ...metrics,
    labels: Object.fromEntries(Object.entries(metrics.labels).map(([id, size]) => [id, size * labelScale])),
  };
  const sectors = makeSectors(domains, scaledMetrics, radius, thickness, false);
  let iconSize = height * 0.05;
  let leaves: Leaf[] = [],
    failures: string[] = [];
  for (; iconSize >= height * 0.027; iconSize -= 1) {
    leaves = [];
    failures = [];
    for (const domain of [...domains].sort(
      (a, b) => b.technologies.length - a.technologies.length,
    )) {
      const sector = sectors.find((s) => s.id === domain.id)!;
      for (const technology of [...domain.technologies].sort(
        (a, b) => Number(Boolean(a.logo)) - Number(Boolean(b.logo)),
      )) {
        const leaf = leafBase(technology, domain.id, iconSize, metrics, false);
        const random = seededRandom(`${domain.id}:${technology.id}:placement`);
        const diagonal = Math.hypot(leaf.reserveWidth, leaf.reserveHeight) / 2;
        // The selected sector opens, so its icons can occupy that angle of the ring.
        const minR = radius * 0.88 + diagonal;
        let best = -Infinity,
          bx = 0,
          by = 0,
          ba = 0,
          br = 0;
        for (let attempt = 0; attempt < 1400; attempt++) {
          const a = lerp(sector.start, sector.end, random());
          const maxR = Math.min(
            (cx - leaf.reserveWidth / 2 - 10) / Math.abs(Math.cos(a)),
            (cy - leaf.reserveHeight / 2 - 10) / Math.abs(Math.sin(a)),
            height * 0.55,
          );
          const r = lerp(minR, maxR, random());
          leaf.x = cx + Math.cos(a) * r;
          leaf.y = cy + Math.sin(a) * r;
          if (
            !withinSector(leaf, sector, cx, cy) ||
            leaves.some((other) => boxesOverlap(leaf, other, 1))
          )
            continue;
          let score = Infinity;
          for (const other of leaves) {
            const distance = Math.hypot(leaf.x - other.x, leaf.y - other.y);
            if (distance < score) score = distance;
          }
          // Bounded random depth is kept even when the most open location wins.
          score = Math.min(score, 48) + random() * 4;
          if (score > best) {
            best = score;
            bx = leaf.x;
            by = leaf.y;
            ba = a;
            br = r;
          }
          if (attempt > 120 && best > -Infinity) break;
        }
        if (best === -Infinity) {
          failures.push(technology.id);
          continue;
        }
        Object.assign(leaf, { x: bx, y: by, angle: ba, radius: br });
        leaves.push(leaf);
      }
    }
    if (!failures.length) break;
  }
  return {
    width,
    height,
    cx,
    cy,
    radius,
    thickness,
    coreRadius: radius * 0.50,
    mobile: false,
    focused: null,
    sectors,
    leaves,
    iconSize,
    fontSize: metrics.fontSize * labelScale,
    failures,
  };
}
export function MobileRadialLayout(
  width: number,
  domains: Domain[],
  metrics: Metrics,
): RadialLayout {
  const thickness = 44;
  const needed =
    (domains.reduce(
      (sum, d) => sum + Math.max(44, metrics.labels[d.id] + 12),
      0,
    ) +
      domains.length * 3.6) /
    TAU;
  const radius = Math.max(needed + 0.3, Math.min(width * 0.32, 142));
  const height = Math.max(width + 24, (radius + thickness / 2 + 18) * 2 + 16);
  const cx = width / 2,
    cy = height / 2;
  const sectors = makeSectors(domains, metrics, radius, thickness, true);
  const leaves: Leaf[] = [];
  for (const domain of domains) {
    const sector = sectors.find((s) => s.id === domain.id)!;
    domain.technologies.forEach((technology, index) => {
      const leaf = leafBase(technology, domain.id, 3, metrics, true),
        random = seededRandom(technology.id + ":overview");
      const angle = lerp(
        sector.start + 0.015,
        sector.end - 0.015,
        (index + 0.5) / domain.technologies.length,
      );
      const limit = Math.min(width / 2 - 4, height / 2 - 4);
      const distance = lerp(radius + thickness / 2 + 5, limit, random());
      Object.assign(leaf, {
        x: cx + Math.cos(angle) * distance,
        y: cy + Math.sin(angle) * distance,
        angle,
        radius: distance,
        width: 3,
        height: 3,
        reserveWidth: 4,
        reserveHeight: 4,
      });
      leaves.push(leaf);
    });
  }
  return {
    width,
    height,
    cx,
    cy,
    radius,
    thickness,
    coreRadius: radius * 0.53,
    mobile: true,
    focused: null,
    sectors,
    leaves,
    iconSize: 34,
    fontSize: metrics.fontSize,
    failures: [],
  };
}
export function FocusedMobileLayout(
  width: number,
  domains: Domain[],
  metrics: Metrics,
  active: string,
): RadialLayout {
  const base = MobileRadialLayout(width, domains, metrics);
  const selected = domains.find((d) => d.id === active)!;
  const outer = base.radius + base.thickness / 2;
  const fanBase = Math.max(outer + 30, width / 2 + 12);
  const upperCount = Math.ceil(selected.technologies.length / 2);
  const fanHeight = Math.max(
    110,
    Math.ceil(upperCount / Math.max(2, Math.floor((width - 24) / 66))) * 64 +
      24,
  );
  for (let extra = 0; extra <= 160; extra += 20) {
    const height = 2 * (fanBase + fanHeight + extra) + 16,
      cy = height / 2;
    const leaves = base.leaves.map((leaf) => ({
      ...leaf,
      y: leaf.y - base.cy + cy,
    }));
    const placed: Leaf[] = [];
    const failures: string[] = [];
    selected.technologies.forEach((technology, index) => {
      const leaf = leafBase(technology, active, 34, metrics, false),
        random = seededRandom(technology.id + ":focused");
      leaf.reserveWidth = Math.max(leaf.reserveWidth, metrics.names[technology.id] + 10);
      leaf.reserveHeight = 70;
      leaf.amplitude = 1.5;
      leaf.compact = false;
      const side = index % 2 ? -1 : 1;
      let found = false;
      for (let attempt = 0; attempt < 1800; attempt++) {
        leaf.x = lerp(
          leaf.reserveWidth / 2 + 10,
          width - leaf.reserveWidth / 2 - 10,
          random(),
        );
        const dy =
          fanBase +
          leaf.reserveHeight / 2 +
          random() * (fanHeight + extra - leaf.reserveHeight - 12);
        leaf.y = cy + dy * side;
        if (
          leaf.y - leaf.reserveHeight / 2 < 6 ||
          leaf.y + leaf.reserveHeight / 2 > height - 6 ||
          placed.some((other) => boxesOverlap(leaf, other, 5))
        )
          continue;
        leaf.angle = Math.atan2(leaf.y - cy, leaf.x - base.cx);
        leaf.radius = Math.hypot(leaf.x - base.cx, leaf.y - cy);
        found = true;
        break;
      }
      if (!found) failures.push(technology.id);
      placed.push(leaf);
    });
    if (failures.length && extra < 160) continue;
    return {
      ...base,
      height,
      cy,
      focused: active,
      leaves: leaves.filter((leaf) => leaf.domainId !== active).concat(placed),
      failures,
    };
  }
  return base;
}
export function createRadialLayout(
  width: number,
  domains: Domain[],
  metrics: Metrics,
  active: string | null,
) {
  return width >= 720
    ? DesktopRadialLayout(width, domains, metrics)
    : active
      ? FocusedMobileLayout(width, domains, metrics, active)
      : MobileRadialLayout(width, domains, metrics);
}
