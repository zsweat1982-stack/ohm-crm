import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { BRAND, CONFIG } from "./config";
import { fontFamily } from "./fonts";
import { Logo } from "./Logo";

export const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const pop = (delay: number) => {
    const t = interpolate(frame, [delay, delay + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
    return { opacity: t, transform: `translateY(${(1 - t) * 24}px) scale(${0.94 + 0.06 * t})` } as React.CSSProperties;
  };
  const s = CONFIG.CTA_STAGGER;
  return (
    <div
      style={{
        position: "absolute",
        top: CONFIG.SAFE_TOP,
        bottom: CONFIG.SAFE_BOTTOM,
        left: 60,
        right: 60,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontFamily,
      }}
    >
      <div style={pop(0)}>
        <Logo width={700} />
      </div>
      <div style={{ ...pop(s), color: BRAND.white, fontWeight: 800, fontSize: 72, lineHeight: 1.15, marginTop: 90 }}>
        Need help with this?
        <br />
        Let's talk.
      </div>
      <div
        style={{
          ...pop(s * 2),
          marginTop: 70,
          background: BRAND.red,
          color: BRAND.white,
          fontWeight: 800,
          fontSize: 46,
          padding: "30px 56px",
          borderRadius: 24,
        }}
      >
        openheartmediaco.com
      </div>
    </div>
  );
};
