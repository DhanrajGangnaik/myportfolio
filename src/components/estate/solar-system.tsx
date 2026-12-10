import type { CSSProperties } from "react";

const planets = [
  { name: "Mercury", orbit: 49, size: 3, seconds: 9, angle: 152, color: "#c1abb1" },
  { name: "Venus", orbit: 78, size: 5, seconds: 14, angle: 294, color: "#ffd49e" },
  { name: "Earth", orbit: 108, size: 6, seconds: 20, angle: 67, color: "#7eafd0" },
  { name: "Mars", orbit: 142, size: 4.5, seconds: 27, angle: 209, color: "#ee885c" },
  { name: "Jupiter", orbit: 215, size: 17, seconds: 42, angle: 33, color: "#e8ad8a" },
  { name: "Saturn", orbit: 284, size: 12, seconds: 58, angle: 224, color: "#d9b4a3" },
  { name: "Uranus", orbit: 354, size: 8, seconds: 76, angle: 115, color: "#a6cbcf" },
  { name: "Neptune", orbit: 434, size: 8, seconds: 96, angle: 332, color: "#929aca" },
];

export function Orrery() {
  return (
    <svg className="orrery solar-system" viewBox="-460 -255 920 510" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="solar-corona">
          <stop stopColor="#fff2b4" stopOpacity=".92" />
          <stop offset=".18" stopColor="#ffae49" stopOpacity=".82" />
          <stop offset=".38" stopColor="#ed6213" stopOpacity=".28" />
          <stop offset=".68" stopColor="#e9361b" stopOpacity=".08" />
          <stop offset="1" stopColor="#e9361b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="solar-surface" cx=".35" cy=".32" r=".75">
          <stop stopColor="#fffadd" /><stop offset=".62" stopColor="#ffd585" /><stop offset="1" stopColor="#fa822e" />
        </radialGradient>
        <radialGradient id="planet-shading" cx=".28" cy=".23" r=".82">
          <stop stopColor="white" stopOpacity=".48" /><stop offset=".35" stopOpacity="0" />
          <stop offset=".85" stopColor="#151023" stopOpacity=".69" /><stop offset="1" stopColor="#171222" stopOpacity=".9" />
        </radialGradient>
        <clipPath id="jovian-disc"><circle r="17" /></clipPath>
      </defs>
      <g fill="#ebddeb">
        {Array.from({ length: 85 }, (_, i) => (
          <circle key={i} cx={(i * 223 + i * i * 3) % 919 - 460} cy={(i * 137 + i * i * 7) % 509 - 255}
            r={i % 9 === 0 ? 1.15 : .65} opacity={.2 + (i % 5) * .1} />
        ))}
      </g>
      <g transform="rotate(-20) scale(1 .5)">
        {planets.map(({ name, orbit }) => (
          <circle key={name} r={orbit} stroke="#c2a0b6" strokeOpacity=".33" strokeWidth=".85" vectorEffect="non-scaling-stroke" />
        ))}
        {Array.from({ length: 134 }, (_, i) => {
          const angle = i * 2.39996;
          const radius = 164 + ((i * 31) % 22);
          return <circle key={i} cx={Math.cos(angle) * radius} cy={Math.sin(angle) * radius}
            r={i % 4 === 0 ? 1.65 : .9} fill="#d3ac96" opacity={.22 + (i % 5) * .1} />;
        })}
      </g>
      <circle r="100" fill="url(#solar-corona)" />
      <circle r="18" fill="url(#solar-surface)" />
      <g transform="rotate(-20) scale(1 .5)">
        {planets.map(({ name, orbit, size, seconds, angle, color }) => (
          <g key={name} style={{ "--period": seconds + "s", "--phase": angle + "deg" } as CSSProperties}>
            <g className="solar-revolution">
              <g transform={`translate(${orbit} 0)`}>
                <g className="solar-counterturn">
                  <g transform="scale(1 2) rotate(20)">
                    {name === "Saturn" && <ellipse rx="22" ry="5" transform="rotate(-22)" stroke="#b89c94" strokeWidth="2.7" />}
                    <circle r={size} fill={color} />
                    {name === "Jupiter" && (
                      <g clipPath="url(#jovian-disc)" transform="rotate(8)">
                        <path d="M-19-9q17 4 38-1M-19 3q20 5 38-1M-19 11q20 3 38-1" stroke="#af7069" strokeWidth="3" />
                        <ellipse cx="7" cy="6" rx="3.7" ry="1.6" fill="#a25641" />
                      </g>
                    )}
                    <circle r={size} fill="url(#planet-shading)" />
                    {name === "Saturn" && <path d="M-22 0a22 5 0 0 0 44 0" transform="rotate(-22)" stroke="#e0c3af" strokeWidth="2.7" />}
                  </g>
                </g>
              </g>
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}
