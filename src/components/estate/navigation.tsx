"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatedMonogram } from "./animated-monogram";
const links = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/#projects" },
  { label: "Tech Stack", href: "/#laboratory" },
  { label: "Contact", href: "/#contact" },
];
export function Navigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  return (
    <header className="masthead">
      <Link href="/" className="wordmark" aria-label="Dhanraj Gangnaik — Home">
        <AnimatedMonogram />
      </Link>
      <button
        ref={toggle}
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="main-navigation"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close ×" : "Menu ☰"}
      </button>
      <nav
        id="main-navigation"
        aria-label="Main navigation"
        className={open ? "navigation is-open" : "navigation"}
      >
        {links.map(({ label, href }) => (
          <Link
            key={label}
            href={href}
            onClick={() => setOpen(false)}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
export function MotionBoundary() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((entry) =>
        entry.target.classList.toggle("in-view", entry.isIntersecting),
      ),
    );
    document
      .querySelectorAll(".orrery")
      .forEach((element) => observer.observe(element));
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Measure stationary containers and move their children so the effect never
    // changes its own scroll coordinates.
    const groups = document.querySelectorAll<HTMLElement>(
      ".hero-grid, .hero-bottom, .section-heading, .exhibit, .contact-panel, .contact-directory",
    );
    const visible = new Set<HTMLElement>();
    const groupObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const group = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(group);
        else visible.delete(group);
      }
      scheduleScroll();
    }, { rootMargin: "64px 0px" });
    groups.forEach((group) => groupObserver.observe(group));
    const progress = document.querySelector<HTMLElement>(".scroll-progress");
    let frame = 0;
    const updateScroll = () => {
      frame = 0;
      const distance = document.documentElement.scrollHeight - innerHeight;
      const fraction =
        distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
      progress?.style.setProperty("--reading-progress", String(fraction));
      if (media.matches) return;
      const viewport = innerHeight;
      const travel = innerWidth < 600 ? 12 : 22;
      for (const group of visible) {
        const bounds = group.getBoundingClientRect();
        // Ease through the outer third of the viewport, with a quiet reading area.
        const edge = Math.max(-1, Math.min(1,
          Math.max(0, (bounds.top / viewport - 0.64) / 0.36) -
          Math.max(0, (0.36 - bounds.bottom / viewport) / 0.36),
        ));
        const t = Math.abs(edge);
        const eased = t * t * (3 - 2 * t);
        group.style.setProperty("--flow-shift", `${Math.sign(edge) * eased * travel}px`);
        group.style.setProperty("--flow-opacity", String(1 - eased * 0.18));

        if (group.classList.contains("exhibit")) {
          const position = Math.min(1, Math.max(0,
            (viewport - bounds.top) / (viewport + bounds.height),
          )) - 0.5;
          group.style.setProperty("--scene-shift", `${position * travel}px`);
          group.style.setProperty("--scene-angle", `${position * 6}deg`);
        }
      }
    };
    function scheduleScroll() {
      if (!frame) frame = requestAnimationFrame(updateScroll);
    }
    const clearMotion = () => {
      groups.forEach((group) => {
        for (const property of ["--flow-shift", "--flow-opacity", "--scene-shift", "--scene-angle"])
          group.style.removeProperty(property);
      });
    };
    const handleMotionPreference = () => {
      if (media.matches) clearMotion();
      scheduleScroll();
    };
    window.addEventListener("scroll", scheduleScroll, { passive: true });
    window.addEventListener("resize", scheduleScroll);
    media.addEventListener("change", handleMotionPreference);
    scheduleScroll();
    return () => {
      observer.disconnect();
      groupObserver.disconnect();
      cancelAnimationFrame(frame);
      clearMotion();
      window.removeEventListener("scroll", scheduleScroll);
      window.removeEventListener("resize", scheduleScroll);
      media.removeEventListener("change", handleMotionPreference);
    };
  }, []);
  return <div className="scroll-progress" aria-hidden="true" />;
}
