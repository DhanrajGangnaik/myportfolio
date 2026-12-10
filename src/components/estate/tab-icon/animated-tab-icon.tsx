"use client";

import { useEffect, useState } from "react";
import still from "./still.png";
import burst from "./burst.png";
import split from "./split.png";
import settle from "./settle.png";

const frames = [
  { image: still, duration: 520 },
  { image: burst, duration: 140 },
  { image: split, duration: 160 },
  { image: settle, duration: 180 },
];

export function AnimatedTabIcon() {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;

    function sync() {
      window.clearTimeout(timer);
      let index = 0;
      setFrame(index);
      if (reducedMotion.matches || document.hidden) return;

      function advance() {
        index = (index + 1) % frames.length;
        setFrame(index);
        timer = window.setTimeout(advance, frames[index].duration);
      }
      timer = window.setTimeout(advance, frames[index].duration);
    }

    sync();
    reducedMotion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      reducedMotion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return <link rel="icon" type="image/png" sizes="64x64" href={frames[frame].image.src} />;
}
