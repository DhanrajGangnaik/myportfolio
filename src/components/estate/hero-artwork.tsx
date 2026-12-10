"use client";

import { useEffect, useRef } from "react";
import { HERO_MEDIA, type HeroMedia } from "./hero-media";

/** Native original-media playback, without filters, transforms or generated substitutes. */
export function HeroArtwork({ media = HERO_MEDIA }: { media?: HeroMedia }) {
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = player.current;
    if (!video || !media.mp4) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let disposed = false;
    const updatePlayback = () => {
      // Set autoplay only after reading the preference, so reduced-motion users see no initial playback.
      video.autoplay = visible && !document.hidden && !motion.matches;
      video.muted = true;
      if (!visible || document.hidden || motion.matches) {
        video.pause();
        video.dataset.playback = motion.matches ? "reduced-motion" : "paused";
        return;
      }
      const attempt = video.play();
      attempt?.catch((error: DOMException) => {
        if (!disposed && error.name !== "AbortError") {
          video.dataset.playback =
            error.name === "NotAllowedError" ? "blocked" : "unsupported";
        }
      });
    };
    const retryBlockedPlayback = () => {
      if (video.dataset.playback === "blocked") updatePlayback();
    };
    const playing = () => {
      video.dataset.playback = "playing";
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        updatePlayback();
      },
      { threshold: 0 },
    );
    observer.observe(video);
    video.addEventListener("playing", playing);
    video.addEventListener("loadeddata", updatePlayback);
    document.addEventListener("visibilitychange", updatePlayback);
    document.addEventListener("pointerdown", retryBlockedPlayback, {
      passive: true,
    });
    document.addEventListener("keydown", retryBlockedPlayback);
    motion.addEventListener("change", updatePlayback);
    updatePlayback();
    return () => {
      disposed = true;
      observer.disconnect();
      video.removeEventListener("playing", playing);
      video.removeEventListener("loadeddata", updatePlayback);
      document.removeEventListener("visibilitychange", updatePlayback);
      document.removeEventListener("pointerdown", retryBlockedPlayback);
      document.removeEventListener("keydown", retryBlockedPlayback);
      motion.removeEventListener("change", updatePlayback);
      video.pause();
    };
  }, [media.mp4, media.webm]);

  return (
    <div
      className="orrery original-media"
      data-status={media.mp4 ? "configured" : "awaiting-permission"}
      aria-hidden="true"
    >
      {media.mp4 && (
        <video
          ref={player}
          crossOrigin="anonymous"
          width={720}
          height={720}
          muted
          loop
          playsInline
          controls={false}
          preload="metadata"
          poster={media.poster}
          disablePictureInPicture
          disableRemotePlayback
        >
          {media.mobileMp4 && (
            <source
              media="(max-width: 580px)"
              src={media.mobileMp4}
              type="video/mp4"
            />
          )}
          {media.webm && <source src={media.webm} type="video/webm" />}
          <source src={media.mp4} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
