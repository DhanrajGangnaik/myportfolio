export type HeroMedia = {
  mp4?: string;
  webm?: string;
  mobileMp4?: string;
  poster?: string;
};

// The user confirmed rights-holder permission for this exact cached clip in this session.
// The MP4 is byte-for-byte identical to the source; no filters or appearance changes.
export const HERO_MEDIA: HeroMedia = {
  mp4: "/artwork/hero-original.mp4",
  mobileMp4: "/artwork/hero-original-mobile.mp4",
  poster: "/artwork/hero-original-poster.jpg",
};
