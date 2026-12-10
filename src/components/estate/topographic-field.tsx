"use client";

import { useEffect, useRef } from "react";

export function TopographicField() {
  const field = useRef<HTMLDivElement>(null);
  const ripple = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const surface = field.current;
    const wave = ripple.current;
    const stage = surface?.closest<HTMLElement>(".hero-stage");
    if (!surface || !wave || !stage) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pulse: Animation | undefined;
    function track(event: PointerEvent) {
      if (!event.isPrimary || reducedMotion.matches || !surface) return;
      const bounds = surface.getBoundingClientRect();
      surface.style.setProperty("--probe-x", `${event.clientX - bounds.left}px`);
      surface.style.setProperty("--probe-y", `${event.clientY - bounds.top}px`);
      surface.dataset.tracking = "true";
    }
    function release() {
      surface?.removeAttribute("data-tracking");
    }
    function touchEnd(event: PointerEvent) {
      if (event.pointerType !== "mouse") release();
    }
    function sendRipple(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || reducedMotion.matches || !surface || !wave) return;
      track(event);
      wave.style.left = surface.style.getPropertyValue("--probe-x");
      wave.style.top = surface.style.getPropertyValue("--probe-y");
      pulse?.cancel();
      pulse = wave.animate([
        { transform: "translate(-50%, -50%) scale(.06)", opacity: 1 },
        { transform: "translate(-50%, -50%) scale(1)", opacity: 0 },
      ], { duration: 1450, easing: "cubic-bezier(.18,.55,.35,1)" });
    }
    function reset() {
      release();
      pulse?.cancel();
    }
    stage.addEventListener("pointermove", track, { passive: true });
    stage.addEventListener("pointerdown", sendRipple, { passive: true });
    stage.addEventListener("pointerleave", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("pointerup", touchEnd);
    reducedMotion.addEventListener("change", reset);
    return () => {
      reset();
      stage.removeEventListener("pointermove", track);
      stage.removeEventListener("pointerdown", sendRipple);
      stage.removeEventListener("pointerleave", release);
      stage.removeEventListener("pointercancel", release);
      stage.removeEventListener("pointerup", touchEnd);
      reducedMotion.removeEventListener("change", reset);
    };
  }, []);

  return (
    <div className="hero-instrument" aria-hidden="true">
      <div ref={field} className="orrery topographic-field">
        <div className="terrain-ridges">
          <span ref={ripple} className="terrain-ripple" />
        </div>
      </div>
    </div>
  );
}
