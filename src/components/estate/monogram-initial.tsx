// Both crops use the same coordinate system as the original DG artwork.
const initials = {
  D: {
    viewBox: "46 135 170 200",
    outline: "M46 135 L84 135 Q115 150 143 144 Q182 140 204 181 L214 205 Q203 236 211 259 Q202 283 166 302 L143 327 Q122 298 86 299 L79 333 L50 335 L50 296 L68 202 L46 202 Z",
  },
  G: {
    viewBox: "205 143 150 195",
    outline: "M279 147 Q226 186 231 232 Q233 252 246 271 L248 173 L291 143 L349 155 L349 202 L287 217 L356 207 L352 292 L333 306 L309 338 L284 338 L285 324 Q228 306 212 263 Q195 204 245 163 Z",
  },
};

export function MonogramInitial({ letter }: { letter: keyof typeof initials }) {
  const { viewBox, outline } = initials[letter];
  const clipId = `hero-initial-${letter}`;
  return (
    <span className="monogram-initial">
      {letter}
      <svg viewBox={viewBox} aria-hidden="true" focusable="false">
        <clipPath id={clipId}><path d={outline} /></clipPath>
        <image href="/artwork/dg-monogram.webp" width="410" height="450" clipPath={`url(#${clipId})`} />
      </svg>
    </span>
  );
}
