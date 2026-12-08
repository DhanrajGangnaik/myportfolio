"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Seal } from "./ornaments";
const links = [
  "Home",
  "About",
  "Disciplines",
  "Projects",
  "Laboratory",
  "Journal",
  "Contact",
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
        <Seal small />
        <span>
          DHANRAJ GANGNAIK<small>ENGINEERING / EXPLORATION</small>
        </span>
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
        {links.map((label) => (
          <Link
            key={label}
            href={label === "Home" ? "/" : `/#${label.toLowerCase()}`}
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
    const entrances = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".section-heading, .bio-aside, .bio-copy > p, .education, .discipline, .exhibit-art, .exhibit-body, .lab-diagram, .lab-records article, .journal-entry, .curiosities > div, .robot-arm, .correspondence > :not(.seal)",
      ),
    );
    const animations = new Set<Animation>();
    const revealed = new Set<Element>();
    const entranceObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const element = entry.target as HTMLElement;
          entranceObserver.unobserve(element);
          revealed.add(element);
          element.classList.add("has-entered");
          if (media.matches) return;
          const isArt = element.matches(".exhibit-art, .robot-arm");
          const stagger = element.matches(".discipline")
            ? (Array.from(element.parentElement!.children).indexOf(element) %
                (innerWidth > 800 ? 3 : innerWidth > 580 ? 2 : 1)) *
              90
            : 0;
          const animation = element.animate(
            [
              {
                opacity: 0.12,
                transform: `translate3d(0, ${isArt ? 38 : 24}px, 0)`,
              },
              { opacity: 1, transform: "translate3d(0, 0, 0)" },
            ],
            {
              duration: isArt ? 900 : 680,
              delay: stagger,
              easing: "cubic-bezier(.2,.7,.2,1)",
              fill: "backwards",
            },
          );
          animations.add(animation);
          animation.onfinish = () => animations.delete(animation);
        });
      },
      { threshold: 0, rootMargin: "0px 0px -6% 0px" },
    );
    entrances.forEach((element) => entranceObserver.observe(element));

    const scenes = Array.from(
      document.querySelectorAll<HTMLElement>(".exhibit-art, .robot-arm"),
    );
    const visibleScenes = new Set<HTMLElement>();
    const sceneObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting)
          visibleScenes.add(entry.target as HTMLElement);
        else visibleScenes.delete(entry.target as HTMLElement);
      });
      scheduleScroll();
    });
    scenes.forEach((element) => sceneObserver.observe(element));
    const progress = document.querySelector<HTMLElement>(".scroll-progress");
    let frame = 0;
    const updateScroll = () => {
      frame = 0;
      const distance = document.documentElement.scrollHeight - innerHeight;
      const fraction =
        distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
      progress?.style.setProperty("--reading-progress", String(fraction));
      if (media.matches) return;
      visibleScenes.forEach((element) => {
        const bounds = element.getBoundingClientRect();
        const position = Math.min(
          1,
          Math.max(
            0,
            (innerHeight - bounds.top) / (innerHeight + bounds.height),
          ),
        );
        element.style.setProperty(
          "--scene-shift",
          `${(position - 0.5) * (innerWidth < 600 ? 14 : 30)}px`,
        );
        element.style.setProperty(
          "--scene-angle",
          `${(position - 0.5) * 6}deg`,
        );
      });
    };
    function scheduleScroll() {
      if (!frame) frame = requestAnimationFrame(updateScroll);
    }
    const handleMotionPreference = () => {
      if (media.matches) {
        animations.forEach((animation) => animation.cancel());
        animations.clear();
        scenes.forEach((element) => {
          element.style.removeProperty("--scene-shift");
          element.style.removeProperty("--scene-angle");
        });
      }
      scheduleScroll();
    };
    const revealFocused = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      const container = entrances.find((element) => element.contains(target));
      if (container) {
        entranceObserver.unobserve(container);
        container.classList.add("has-entered");
        container.getAnimations().forEach((animation) => animation.finish());
      }
    };
    window.addEventListener("scroll", scheduleScroll, { passive: true });
    window.addEventListener("resize", scheduleScroll);
    media.addEventListener("change", handleMotionPreference);
    document.addEventListener("focusin", revealFocused);
    scheduleScroll();
    return () => {
      observer.disconnect();
      entranceObserver.disconnect();
      sceneObserver.disconnect();
      cancelAnimationFrame(frame);
      animations.forEach((animation) => animation.cancel());
      revealed.forEach((element) => element.classList.remove("has-entered"));
      scenes.forEach((element) => {
        element.style.removeProperty("--scene-shift");
        element.style.removeProperty("--scene-angle");
      });
      window.removeEventListener("scroll", scheduleScroll);
      window.removeEventListener("resize", scheduleScroll);
      media.removeEventListener("change", handleMotionPreference);
      document.removeEventListener("focusin", revealFocused);
    };
  }, []);
  return <div className="scroll-progress" aria-hidden="true" />;
}
