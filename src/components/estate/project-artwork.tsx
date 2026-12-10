"use client";

import Image from "next/image";

export function ProjectArtwork({ src, alt }: { src: string; alt: string }) {
  return (
    <div
      className="project-sculpture"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const stage = event.currentTarget;
        const bounds = stage.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        stage.style.setProperty("--tilt-x", `${-y * 17}deg`);
        stage.style.setProperty("--tilt-y", `${x * 23}deg`);
      }}
      onPointerLeave={(event) => {
        event.currentTarget.style.removeProperty("--tilt-x");
        event.currentTarget.style.removeProperty("--tilt-y");
      }}
    >
      <div className="project-relief">
        <Image src={src} alt={alt} width={1200} height={800}
          sizes="(max-width: 580px) 90vw, (max-width: 1800px) 40vw, 700px" />
      </div>
    </div>
  );
}
