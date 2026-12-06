import React from "react";
import { spring, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { BRAND, CONFIG } from "./config";
import { fontFamily } from "./fonts";

const LINES = [
  ["ok you can use", "claude for seo,"],
  ["but who's gonna", "teach you", "about..."],
];
const RED_WORDS = ["claude", "seo"];

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let idx = 0;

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
        justifyContent: "center",
        alignItems: "center",
        fontFamily,
        fontWeight: 400,
        textTransform: "uppercase" as const,
        letterSpacing: 2,
        textAlign: "center",
        gap: 70,
      }}
    >
      {LINES.map((sentenceLines, s) => (
        <div key={s} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {sentenceLines.map((line, l) => (
            <div key={l} style={{ display: "flex", justifyContent: "center", gap: "0.24em", fontSize: 132, lineHeight: 1.06 }}>
              {line.split(" ").map((word) => {
                const my = idx++;
                const start = CONFIG.HOOK_WORD_START + my * CONFIG.HOOK_WORD_STAGGER + (s > 0 ? CONFIG.HOOK_LINE_GAP_EXTRA : 0);
                const p = spring({ frame: frame - start, fps, config: { damping: 11, stiffness: 240, mass: 0.7 } });
                const opacity = interpolate(frame - start, [0, 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
                const m = word.match(/^(.*?)([,.…]*)$/)!;
                const red = RED_WORDS.includes(m[1].toLowerCase());
                return (
                  <span
                    key={my}
                    style={{
                      display: "inline-block",
                      opacity,
                      transform: `scale(${interpolate(p, [0, 1], [0.55, 1])}) translateY(${interpolate(p, [0, 1], [24, 0])}px)`,
                      color: BRAND.white,
                    }}
                  >
                    <span style={{ color: red ? BRAND.red : BRAND.white }}>{m[1]}</span>
                    {m[2]}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};
