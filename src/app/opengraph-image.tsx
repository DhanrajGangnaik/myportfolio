import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const alt = "Dhanraj Gangnaik — Engineering / Exploration";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image() {
  const font = await readFile(
    join(process.cwd(), "public/fonts/ClashDisplay-Semibold.ttf"),
  );
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#02040C",
        color: "#FFF8F4",
        padding: 50,
        position: "relative",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 16,
          letterSpacing: 4,
          borderBottom: "1px solid #4A3168",
          paddingBottom: 20,
        }}
      >
        DG / ENGINEERING & EXPLORATION
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: 90,
          top: 100,
          width: 360,
          height: 360,
          borderRadius: "50%",
          border: "1px solid #4A3168",
          background:
            "linear-gradient(135deg,#ED6213,#E9361B 27%,#4C1021 52%,#5E2253 76%,#4A3168)",
          transform: "rotate(-28deg)",
        }}
      >
        <div
          style={{
            display: "flex",
            position: "absolute",
            top: 82,
            left: 82,
            width: 194,
            height: 194,
            borderRadius: "50%",
            background: "#02040C",
          }}
        />
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 116,
          fontFamily: "Clash",
          fontWeight: 600,
          letterSpacing: -7,
          lineHeight: 0.95,
        }}
      >
        <span>DHANRAJ</span>
        <span>GANGNAIK.</span>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 17,
          borderTop: "1px solid #4A3168",
          paddingTop: 20,
          color: "#CDBFC6",
        }}
      >
        <span>ENGINEER. BUILDER. EXPLORER.</span>
        <span>dhanrajgangnaik.dev ↗</span>
      </div>
    </div>,
    {
      ...size,
      fonts: [{ name: "Clash", data: font, weight: 600, style: "normal" }],
    },
  );
}
