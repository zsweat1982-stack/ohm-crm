import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { BRAND, CONFIG, ITEMS } from "./config";
import { fontFamily } from "./fonts";

const ROWS = Math.ceil(ITEMS.length / 2);

export const Recap: React.FC = () => {
  const frame = useCurrentFrame();
  const head = interpolate(frame, [0, CONFIG.RECAP_HEADER_FRAMES], [0, 1], { extrapolateRight: "clamp" });

  const cell = (i: number) => {
    const start = CONFIG.RECAP_START + i * CONFIG.RECAP_STAGGER;
    const o = interpolate(frame, [start, start + CONFIG.RECAP_FADE], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <div key={i} style={{ height: 84, display: "flex", alignItems: "center", gap: 18, opacity: o, transform: `translateY(${(1 - o) * 12}px)` }}>
        <div style={{ color: BRAND.red, fontWeight: 400, fontSize: 46, width: 62, flexShrink: 0 }}>{String(i + 1).padStart(2, "0")}</div>
        <div style={{ color: BRAND.white, fontWeight: 400, fontSize: 42, lineHeight: 1.08, letterSpacing: 1 }}>{ITEMS[i]}</div>
      </div>
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        top: CONFIG.SAFE_TOP,
        bottom: CONFIG.SAFE_BOTTOM,
        left: 60,
        right: 60,
        fontFamily,
        fontWeight: 400,
        textTransform: "uppercase",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ textAlign: "center", opacity: head, marginBottom: 44 }}>
        <div style={{ color: BRAND.white, fontWeight: 400, fontSize: 94, lineHeight: 1.05, letterSpacing: 2 }}>26 SEO terms to know</div>
        <div style={{ width: 140, height: 8, background: BRAND.red, borderRadius: 4, margin: "22px auto 0" }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 36, width: "100%" }}>
        {/* column-major: 1–13 left, 14–26 right */}
        <div>{Array.from({ length: ROWS }, (_, r) => cell(r))}</div>
        <div>{Array.from({ length: ITEMS.length - ROWS }, (_, r) => cell(ROWS + r))}</div>
      </div>
    </div>
  );
};
