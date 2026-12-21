import { ImageResponse } from "next/og";
import { BRAND as B } from "@/lib/brand";

export const alt = "Nestara · Find your people. Find your place.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Same geometry as <Logo variant="full">: the N is as tall as the wordmark's cap height.
const SCALE = B.capHeight / 272;

export default function OpengraphImage() {
  const markW = 450 * SCALE;
  const gap = 170;
  const W = markW + gap + B.wordmarkWidth;
  const k = 760 / W; // lockup is 760 px wide
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: B.navy }}>
        <svg width={760} height={790 * k} viewBox={`0 0 ${W} 790`}>
          <g transform={`translate(${-40 * SCALE} ${-120 * SCALE}) scale(${SCALE})`}>
            <path d={B.n} fill={B.lavender} stroke={B.lavender} strokeWidth="32" strokeLinejoin="round" />
            <path d={B.arc} fill={B.navy} stroke={B.navy} strokeWidth="16" strokeLinejoin="round" />
            <path d={B.arc} fill={B.violet} />
            <path d={B.stem} fill={B.lavender} stroke={B.lavender} strokeWidth="32" strokeLinejoin="round" />
            <path d={B.plane} fill={B.violet} transform={B.planeTransform} />
          </g>
          <path transform={`translate(${markW + gap} ${B.capHeight})`} d={B.wordmark} fill="#F5F3FF" />
        </svg>
        <div style={{ marginTop: 56, fontSize: 38, color: "#B8B6D9", letterSpacing: -0.5 }}>Find your people. Find your place.</div>
      </div>
    ),
    size
  );
}
