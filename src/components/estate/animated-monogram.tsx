"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./animated-monogram.module.css";

type Strip = { top: number; height: number; shift: number };

export function AnimatedMonogram() {
  const artRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const art = artRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const mark = art?.parentElement;
    if (!art || !canvas || !ctx || !mark) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let channels: HTMLCanvasElement[] = [];
    let width = 0, height = 0, margin = 0;
    let strips: Strip[] = [];
    let visible = false, hovered = false;
    let intensity = 0, burst = 0, time = 0, next = 0.15, touchUntil = 0;
    let frame = 0, last = 0;

    function trigger() {
      burst = 0.72 + Math.random() * 0.28;
      const count = Math.round(7 + Math.random() * 4 + intensity * 6);
      strips = Array.from({ length: count }, () => ({
        top: 0.05 + Math.random() * 0.88,
        height: 0.006 + Math.random() * 0.045,
        shift: (Math.random() - 0.5) * 0.18,
      }));
      next = time + 0.48 - intensity * 0.24 + Math.random() * 0.34;
    }

    // Cache channel images at the actual display resolution, as in the demo.
    function prepare() {
      if (!art || !canvas || !art.naturalWidth || motion.matches) return;
      const dpr = Math.min(devicePixelRatio || 1, 3);
      const w = Math.round(art.clientWidth * dpr);
      const h = Math.round(art.clientHeight * dpr);
      if (!w || !h || (width === w && height === h)) return;
      width = w;
      height = h;
      margin = Math.round(w * 0.12);
      canvas.width = w + 2 * margin;
      canvas.height = h;
      channels = [0, 1, 2].map((channel) => {
        const layer = document.createElement("canvas");
        layer.width = w;
        layer.height = h;
        const brush = layer.getContext("2d")!;
        brush.drawImage(art, 0, 0, w, h);
        const pixels = brush.getImageData(0, 0, w, h);
        for (let i = 0; i < pixels.data.length; i += 4) {
          pixels.data[i + (channel + 1) % 3] = 0;
          pixels.data[i + (channel + 2) % 3] = 0;
        }
        brush.putImageData(pixels, 0, 0);
        return layer;
      });
    }

    function draw(now: number) {
      if (!ctx || !canvas || !art) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      const target = hovered || time < touchUntil ? 1 : 0;
      intensity += (target - intensity) * (1 - Math.exp(-dt * (target ? 14 : 8)));
      burst *= Math.exp(-dt * 2.4);
      if (time >= next) trigger();
      const strength = 0.22 + burst * (0.58 + 0.2 * intensity);
      const split = width * strength * (0.016 + 0.026 * intensity) * (1 + 0.25 * Math.sin(time * 12));
      ctx.clearRect(0, 0, canvas.width, height);
      ctx.globalCompositeOperation = "screen";
      channels.forEach((channel, i) => ctx.drawImage(channel, margin + (i - 1) * split, 0));
      ctx.globalCompositeOperation = "source-over";
      for (const strip of strips) {
        const y = Math.floor(strip.top * height);
        const h = Math.ceil(strip.height * height);
        const offset = strip.shift * width * strength * (0.8 + 0.2 * Math.sin(time * 17 + strip.top * 30));
        // Only shift the artwork in this band. Keep the surrounding canvas clear.
        ctx.clearRect(0, y, canvas.width, h);
        ctx.drawImage(art, 0, y / height * art.naturalHeight, art.naturalWidth,
          h / height * art.naturalHeight, margin + offset, y, width, h);
      }
      canvas.dataset.active = "true";
      frame = requestAnimationFrame(draw);
    }

    function sync() {
      if (!canvas) return;
      if (visible && !document.hidden && !motion.matches) {
        prepare();
        if (channels.length && !frame) frame = requestAnimationFrame(draw);
      } else {
        cancelAnimationFrame(frame);
        frame = last = 0;
        delete canvas.dataset.active;
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(sync);
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "touch") { hovered = true; trigger(); }
    };
    const leave = () => { hovered = false; };
    const touch = (event: PointerEvent) => {
      if (event.pointerType === "touch") { touchUntil = time + 0.42; trigger(); }
    };
    observer.observe(mark);
    resize.observe(art);
    art.addEventListener("load", sync);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    mark.addEventListener("pointerenter", enter);
    mark.addEventListener("pointerleave", leave);
    mark.addEventListener("pointerdown", touch, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      art.removeEventListener("load", sync);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      mark.removeEventListener("pointerenter", enter);
      mark.removeEventListener("pointerleave", leave);
      mark.removeEventListener("pointerdown", touch);
      delete canvas.dataset.active;
    };
  }, []);

  return (
    <span className={styles.mark} aria-hidden="true">
      <Image ref={artRef} src="/artwork/dg-monogram.webp" alt="" width={735} height={807}
        unoptimized loading="eager" />
      <canvas ref={canvasRef} />
    </span>
  );
}
