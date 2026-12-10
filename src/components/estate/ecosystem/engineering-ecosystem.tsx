"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Image from "next/image";
import { experienceLabels } from "@/data/technology-stack";
import { domains } from "./ecosystem-data";
import { createRadialLayout, type Metrics } from "./radial-layout-engine";
import {
  EcosystemRenderer,
  type HoverState,
  type RenderBindings,
} from "./ecosystem-renderer";

const textCache = new Map<string, number>();
function measure(
  context: CanvasRenderingContext2D,
  text: string,
  font: string,
) {
  const key = font + text;
  if (!textCache.has(key)) {
    context.font = font;
    textCache.set(key, context.measureText(text).width);
  }
  return textCache.get(key)!;
}
function measureTypography(width: number): Metrics {
  const context = document.createElement("canvas").getContext("2d")!;
  const fontSize = width < 720 ? 10 : Math.min(13, Math.max(10.5, width / 98));
  const font = `600 ${fontSize}px Arial`;
  const labels = Object.fromEntries(
    domains.map((domain) => [domain.id, measure(context, domain.label, font)]),
  );
  const names = Object.fromEntries(
    domains.flatMap((domain) =>
      domain.technologies.map((tech) => [
        tech.id,
        measure(context, tech.name, "500 11px Arial"),
      ]),
    ),
  );
  context.font = font;
  const bounds = context.measureText("OBSERVABILITY");
  return {
    labels,
    names,
    fontSize,
    ascent: bounds.actualBoundingBoxAscent,
    descent: bounds.actualBoundingBoxDescent,
  };
}

export function EngineeringEcosystem() {
  const root = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<(SVGPathElement | null)[]>([]);
  const model = useRef<EcosystemRenderer | null>(null);
  const bindings = useRef<RenderBindings>({
    stage: null,
    particles: null,
    viewport: null,
    domainVisuals: new Map(),
    technologyVisuals: new Map(),
    coreButton: null,
    roots: null,
  });
  const hover = useRef<HoverState>({
    domain: null,
    technology: null,
    until: 0,
    core: false,
    coreUntil: 0,
    pointerX: 0,
    pointerY: 0,
  });
  const [measurement, setMeasurement] = useState<{
    width: number;
    metrics: Metrics;
  } | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [retainedFocus, setRetainedFocus] = useState<string | null>(null);
  const requested = useRef<string | null>(null);
  const focusedId = useRef<string | null>(null);
  const [reduced, setReduced] = useState(false),
    [visible, setVisible] = useState(false),
    [tabVisible, setTabVisible] = useState(true);
  const id = useId().replaceAll(":", "");
  const focus = measurement && measurement.width < 720 ? retainedFocus : null;
  const layout = useMemo(
    () =>
      measurement
        ? createRadialLayout(
            measurement.width,
            domains,
            measurement.metrics,
            focus,
          )
        : null,
    [measurement, focus],
  );
  const running = visible && tabVisible && !reduced;

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let alive = true,
      lastWidth = 0;
    const update = () => {
      const width = element.getBoundingClientRect().width;
      if (Math.abs(lastWidth - width) < 0.5) return;
      lastWidth = width;
      void document.fonts.ready.then(() => {
        if (alive) setMeasurement({ width, metrics: measureTypography(width) });
      });
    };
    const resize = new ResizeObserver(update);
    resize.observe(element);
    update();
    const intersection = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    if (stage.current) intersection.observe(stage.current);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReduced(media.matches),
      syncTab = () => setTabVisible(document.visibilityState === "visible");
    syncMotion();
    syncTab();
    const finishRetraction = (event: Event) => {
      if (
        (event as CustomEvent).detail.state === "idle" &&
        !requested.current
      ) {
        focusedId.current = null;
        setRetainedFocus(null);
      }
    };
    const beginAbsorption = (event: Event) => {
      if (
        (event as CustomEvent).detail.reason === "absorption" &&
        requested.current
      ) {
        focusedId.current = requested.current;
        setRetainedFocus(requested.current);
      }
    };
    element.addEventListener("ecosystem:state", finishRetraction);
    element.addEventListener("ecosystem:reaction", beginAbsorption);
    media.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncTab);
    return () => {
      alive = false;
      resize.disconnect();
      intersection.disconnect();
      media.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncTab);
      element.removeEventListener("ecosystem:state", finishRetraction);
      element.removeEventListener("ecosystem:reaction", beginAbsorption);
    };
  }, []);

  useLayoutEffect(() => {
    if (!layout || !canvas.current || !root.current) return;
    if (!model.current)
      model.current = new EcosystemRenderer(
        canvas.current,
        layout,
        bindings.current,
        hover.current,
        root.current,
      );
    else if (model.current.layout !== layout) model.current.setLayout(layout);
    if (reduced) model.current.propagation.settle();
    const renderer = model.current;
    let frame = 0,
      last = performance.now(),
      cancelled = false;
    const draw = (now: number) => {
      if (cancelled) return;
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      renderer.render(dt, reduced);
      if (running) frame = requestAnimationFrame(draw);
    };
    renderer.render(0, reduced);
    if (running) frame = requestAnimationFrame(draw);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [layout, running, reduced]);

  useEffect(
    () => () => {
      model.current?.destroy();
      model.current = null;
    },
    [],
  );

  const select = useCallback(
    (domainId: string | null) => {
      if (!model.current) return;
      hover.current.domain = null;
      hover.current.technology = null;
      requested.current = domainId;
      model.current.command(domainId, reduced);
      setActive(domainId);
      if ((domainId && !focusedId.current) || reduced) {
        focusedId.current = domainId;
        setRetainedFocus(domainId);
      }
      if (reduced) model.current.render(0, true);
    },
    [reduced],
  );
  const activeDomain = domains.find((domain) => domain.id === active);
  return (
    <div
      className="lab-diagram engineering-ecosystem"
      ref={root}
      role="region"
      aria-label="Engineering Ecosystem"
      data-mode={layout?.mobile ? "mobile" : "complete"}
      data-active={active || ""}
      data-focused={Boolean(layout?.focused)}
      data-running={running}
      data-ready={Boolean(layout)}
      style={layout && !layout.mobile ? {
        "--eco-idle-inset": `${Math.max(0, layout.cy - layout.radius - 22 - 28)}px`,
      } as CSSProperties : undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          select(null);
          bindings.current.coreButton?.focus({ preventScroll: true });
        }
        const current = controls.current.indexOf(
          document.activeElement as unknown as SVGPathElement,
        );
        if (current < 0) return;
        let next = current;
        if (event.key === "ArrowRight" || event.key === "ArrowDown")
          next = (current + 1) % domains.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
          next = (current + domains.length - 1) % domains.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = domains.length - 1;
        else return;
        event.preventDefault();
        controls.current[next]?.focus();
      }}
    >
      <div
        className="eco-stage"
        ref={(element) => {
          stage.current = element;
          bindings.current.stage = element;
        }}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const technology = (event.target as Element).closest<HTMLElement>(".eco-tech-hit")?.dataset.technology || null;
          model.current?.pointer(event.clientX - rect.left, event.clientY - rect.top, technology, event.pointerType !== "mouse");
          if (reduced) model.current?.render(0, true);
        }}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") return;
          const rect = event.currentTarget.getBoundingClientRect();
          model.current?.pointer(event.clientX - rect.left, event.clientY - rect.top, null, true);
        }}
        onPointerLeave={() => model.current?.leavePointer()}
        style={layout ? { height: layout.height } : undefined}
      >
        <canvas ref={canvas} className="eco-field" aria-hidden="true" />
        <canvas ref={(element) => { bindings.current.particles = element; }} className="eco-particles" aria-hidden="true" />
        {layout && (
          <>
            <svg
              className="eco-roots"
              ref={(element) => {
                bindings.current.viewport = element;
              }}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              role="group"
              aria-label="Engineering domains"
            >
              <defs>
                {layout.sectors.map((sector) => (
                  <path
                    key={sector.id}
                    id={`${id}-${sector.id}-arc`}
                    d={sector.textPath}
                  />
                ))}
              </defs>
              <g
                ref={(element) => {
                  bindings.current.roots = element;
                }}
                transform={`translate(${layout.cx},${layout.cy})`}
              >
                {layout.sectors.map((sector, index) => {
                  const domain = domains[index];
                  return (
                    <g
                      key={domain.id}
                      style={
                        { "--domain-color": domain.color } as CSSProperties
                      }
                    >
                      <g
                        className="eco-domain-visual"
                        aria-hidden="true"
                        ref={(element) => {
                          if (element)
                            bindings.current.domainVisuals.set(
                              domain.id,
                              element,
                            );
                          else bindings.current.domainVisuals.delete(domain.id);
                        }}
                      >
                        <path d={sector.path} className="eco-root-sector" />
                        <text
                          className="eco-domain-label"
                          fontSize={layout.fontSize}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          dy=".04em"
                        >
                          <textPath
                            href={`#${id}-${domain.id}-arc`}
                            startOffset="50%"
                          >
                            {domain.label}
                          </textPath>
                        </text>
                      </g>
                      <path
                        className="eco-domain-control"
                        d={sector.hitPath}
                        role="button"
                        tabIndex={0}
                        aria-label={domain.name}
                        aria-pressed={active === domain.id}
                        aria-controls={`${id}-information`}
                        data-domain={domain.id}
                        ref={(element) => {
                          controls.current[index] = element;
                        }}
                        onClick={() => select(domain.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            select(domain.id);
                          }
                        }}
                        onPointerEnter={() => {
                          hover.current.domain = domain.id;
                        }}
                        onPointerLeave={() => { hover.current.domain = null; }}
                        onFocus={() => { hover.current.domain = domain.id; }}
                        onBlur={() => { hover.current.domain = null; }}
                        onPointerDown={() => { hover.current.domain = domain.id; }}
                      />
                    </g>
                  );
                })}
              </g>
            </svg>
            <div className="eco-technologies" aria-hidden="true">
              {layout.leaves.map((leaf) => (
                <div
                  className="eco-tech-hit"
                  key={leaf.technology.id}
                  data-technology={leaf.technology.id}
                  data-revealed="false"
                  data-domain={leaf.domainId}
                  style={{
                    visibility: "hidden",
                    pointerEvents: "none",
                    left: leaf.x,
                    top: leaf.y,
                    width: leaf.compact ? 4 : leaf.reserveWidth,
                    height: leaf.compact ? 4 : leaf.reserveHeight,
                    marginLeft: leaf.compact ? -2 : -leaf.reserveWidth / 2,
                    marginTop: leaf.compact ? -2 : -leaf.reserveHeight / 2,
                  }}
                  onPointerEnter={() => {
                    hover.current.technology = leaf.technology.id;
                    hover.current.until = 0;
                  }}
                  onPointerLeave={(event) => {
                    if (
                      event.pointerType === "mouse" &&
                      hover.current.technology === leaf.technology.id
                    )
                      hover.current.technology = null;
                  }}
                  onPointerDown={(event) => {
                    if (event.pointerType !== "mouse") {
                      hover.current.technology = leaf.technology.id;
                      hover.current.until = performance.now() + 700;
                    }
                  }}
                >
                  <div
                    className="eco-technology"
                    data-compact={leaf.compact}
                    data-label={leaf.technology.name}
                    style={
                      {
                        width: leaf.width,
                        height: leaf.height,
                        left: "50%",
                        top: "50%",
                        "--domain-color": domains.find(
                          (d) => d.id === leaf.domainId,
                        )!.color,
                      } as CSSProperties
                    }
                    ref={(element) => {
                      if (element)
                        bindings.current.technologyVisuals.set(
                          leaf.technology.id,
                          element,
                        );
                      else
                        bindings.current.technologyVisuals.delete(
                          leaf.technology.id,
                        );
                    }}
                  >
                    {leaf.technology.logo ? (
                      <Image
                        src={leaf.technology.logo}
                        width={40}
                        height={40}
                        alt={leaf.technology.alt}
                        unoptimized
                        draggable={false}
                        loading={
                          layout.focused === leaf.domainId ? "eager" : "lazy"
                        }
                      />
                    ) : (
                      <span>{leaf.technology.name}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="eco-core-interaction"
              aria-label={
                activeDomain
                  ? `Disengage ${activeDomain.name} and return energy to the core`
                  : "Living energy core"
              }
              aria-controls={`${id}-information`}
              onFocus={() => { hover.current.core = true; }}
              onBlur={() => { hover.current.core = false; }}
              onClick={() => select(null)}
              ref={(element) => {
                bindings.current.coreButton = element;
              }}
              style={{
                width: layout.coreRadius * 2,
                height: layout.coreRadius * 2,
                transform: `translate(${layout.cx - layout.coreRadius}px,${layout.cy - layout.coreRadius}px)`,
              }}
            />
          </>
        )}
      </div>
      <div className="sr-only" id={`${id}-information`}>
        <p aria-live="polite" aria-atomic="true">
          {activeDomain
            ? `${activeDomain.name} selected. ${activeDomain.technologies.length} technologies. Activate the energy core or press Escape to disengage.`
            : "Ten engineering domains. Technology records distinguish documented work, confirmed laboratory use, current development and exploration."}
        </p>
        {domains.map((domain) => (
          <div key={domain.id}>
            <h3>{domain.name}</h3>
            <p>{domain.description}</p>
            <ul>
              {domain.technologies.map((tech) => (
                <li key={tech.id}>
                  {tech.name}: {experienceLabels[tech.status]}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
