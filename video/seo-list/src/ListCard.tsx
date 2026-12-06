import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { BRAND, CONFIG, ITEMS } from "./config";
import { fontFamily } from "./fonts";

export const ListCard: React.FC<{ index: number }> = ({ index }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, CONFIG.SNAP_FRAMES], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const title = ITEMS[index];
  const longest = Math.max(...title.split(" ").map((w) => w.length));
  const fontSize = longest > 12 ? 128 : 150;

  return (
    <>
      {/* Progress bar: thin, just inside the top safe zone */}
      <div style={{ position: "absolute", top: CONFIG.SAFE_TOP + 10, left: 60, right: 60, height: 8, background: "rgba(255,255,255,0.14)", borderRadius: 4 }}>
        <div style={{ width: `${((index + 1) / ITEMS.length) * 100}%`, height: "100%", background: BRAND.red, borderRadius: 4 }} />
      </div>

      <div
        style={{
          position: "absolute",
          top: CONFIG.SAFE_TOP + 40,
          bottom: CONFIG.SAFE_BOTTOM,
          left: 70,
          right: 70,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          fontFamily,
          fontWeight: 400,
          textTransform: "uppercase",
          opacity: t,
          transform: `scale(${0.9 + 0.1 * t})`,
        }}
      >
        <div style={{ color: BRAND.red, fontWeight: 400, fontSize: 300, lineHeight: 1 }}>
          {String(index + 1).padStart(2, "0")}
        </div>
        <div style={{ color: BRAND.white, fontWeight: 400, fontSize, lineHeight: 1.08, marginTop: 30, letterSpacing: 2 }}>{title}</div>
        <div style={{ width: 140, height: 10, background: BRAND.red, borderRadius: 5, marginTop: 44 }} />
        <div style={{ color: BRAND.grey, fontWeight: 400, fontSize: 40, marginTop: 36, letterSpacing: 4 }}>
          {index + 1} / {ITEMS.length}
        </div>
      </div>
    </>
  );
};
