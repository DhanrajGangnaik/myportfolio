import { useId, type ReactNode } from "react";
import { HeroArtwork } from "./hero-artwork";

export function Seal({ small = false }: { small?: boolean }) {
  return (
    <svg
      className={small ? "seal seal-small" : "seal"}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <path
        d="M5 5h90v90H5zM15 15h30l12 12v46L45 85H15zM27 28v44h12l6-6V34zM62 15h23v13H66v44h7V55h-5V43h17v42H60L50 75"
        fillRule="evenodd"
      />
      <path
        d="M0 50h100M50 0v100"
        fill="none"
        stroke="currentColor"
        opacity=".25"
      />
    </svg>
  );
}
export function SectionHeading({
  number,
  label,
  title,
  children,
}: {
  number: string;
  label: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="section-heading">
      <div className="eyebrow">
        <span>{number}</span>
        {label}
      </div>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </header>
  );
}
export function Engraving({ kind = 0 }: { kind?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={`engraving geometry-${kind}`}
      viewBox="0 0 240 180"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#0738B8" />
          <stop offset=".4" stopColor="#00D9FF" />
          <stop offset=".62" stopColor="#7900CF" />
          <stop offset=".83" stopColor="#E6009D" />
          <stop offset="1" stopColor="#FF7618" />
        </linearGradient>
      </defs>
      <g stroke="currentColor" opacity=".22">
        <path d="M0 30h240M0 90h240M0 150h240M30 0v180M120 0v180M210 0v180" />
        <circle cx="120" cy="90" r="75" strokeDasharray="2 6" />
      </g>
      <g stroke={`url(#${id})`} strokeWidth="1.5">
        {kind === 0 ? (
          Array.from({ length: 5 }, (_, i) => (
            <g key={i} transform={`translate(0 ${i * 23})`}>
              <path
                d="m55 27 68-24 65 24-68 25zM55 27v16l65 25 68-25V27M120 52v16"
                fill={`url(#${id})`}
                fillOpacity=".13"
              />
              <path d="m65 37 37 14m36-1 36-13" />
            </g>
          ))
        ) : kind === 1 ? (
          Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 30} 120 90)`}>
              <path
                d="M120 20h18v42h24v18h-42z"
                fill={`url(#${id})`}
                fillOpacity=".12"
              />
              <circle cx="120" cy="35" r="5" />
            </g>
          ))
        ) : kind === 2 ? (
          <>
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse
                key={i}
                cx="120"
                cy="90"
                rx={20 + i * 7}
                ry="65"
                transform={`rotate(${i * 20} 120 90)`}
              />
            ))}
            <path d="m50 100 40-63 65 102 35-65M50 100l105 39-65-102 100 37" />
            {[
              [50, 100],
              [90, 37],
              [155, 139],
              [190, 74],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="5" fill="#00D9FF" />
            ))}
          </>
        ) : kind === 3 ? (
          Array.from({ length: 7 }, (_, i) => (
            <path
              key={i}
              d={`M120 ${12 + i * 7} ${190 - i * 7} ${40 + i * 4}v${52 - i * 4}q-5 ${40 - i * 4}-${70 - i * 7} ${66 - i * 8}Q${55 + i * 7} 133 ${50 + i * 7} ${92 - i * 3}V${40 + i * 4}Z`}
              fill={`url(#${id})`}
              fillOpacity=".045"
            />
          ))
        ) : kind === 4 ? (
          <>
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 60} 120 90)`}>
                <path d="M120 90v-60l52 30-52 30 52 30v-60" />
                <circle cx="120" cy="30" r="9" fill="#151618" />
              </g>
            ))}
            <circle cx="120" cy="90" r="25" />
          </>
        ) : kind === 5 ? (
          <>
            {[0, 1, 2].map((i) => (
              <g
                key={i}
                transform={`translate(${i * 38 - 38} ${(i % 2) * 32})`}
              >
                <path
                  d="m80 30 40-23 40 23v48l-40 23-40-23zM80 30l40 23 40-23M120 53v48"
                  fill={`url(#${id})`}
                  fillOpacity=".17"
                />
              </g>
            ))}
          </>
        ) : (
          <>
            <path d="M45 160h150M80 155l15-45 30 5 30 40M110 110 70 65l20-17 49 54M90 48l65-26 10 20-63 30M165 28l30 22-5 20-19 4M190 50l25-5 8 22-15 14" />
            {[
              [110, 110, 21],
              [82, 58, 17],
              [160, 32, 12],
            ].map(([x, y, r]) => (
              <g key={x}>
                <circle
                  cx={x}
                  cy={y}
                  r={r}
                  fill={`url(#${id})`}
                  fillOpacity=".25"
                />
                <circle cx={x} cy={y} r={r / 2} />
              </g>
            ))}
          </>
        )}
      </g>
    </svg>
  );
}

// Preserve the homepage component interface while replacing the old procedural mesh.
export function Orrery() {
  return <HeroArtwork />;
}
