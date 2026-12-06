import React, { useState } from "react";
import { Img, staticFile } from "remotion";
import { BRAND, CONFIG } from "./config";
import { fontFamily } from "./fonts";

// Logo is 2214x792 (aspect ~2.795). Drop a replacement at public/logo.png.
export const Logo: React.FC<{ width: number; style?: React.CSSProperties }> = ({ width, style }) => {
  const [missing, setMissing] = useState(false);
  const height = Math.round(width / (2214 / 792));
  if (missing) {
    // Placeholder shown only if /public/logo.png is absent.
    return (
      <div
        style={{
          width,
          height,
          border: `3px dashed ${BRAND.grey}`,
          color: BRAND.grey,
          fontFamily,
          fontWeight: 400,
          fontSize: Math.round(width / 12),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          ...style,
        }}
      >
        LOGO PLACEHOLDER
      </div>
    );
  }
  return <Img src={staticFile("logo.png")} width={width} height={height} onError={() => setMissing(true)} style={style} />;
};

// Small persistent logo, bottom-centre (the only element allowed in the bottom safe zone).
export const BottomLogo: React.FC = () => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 110,
      display: "flex",
      justifyContent: "center",
      opacity: 0.95,
    }}
  >
    <Logo width={270} />
  </div>
);

export const SAFE = { top: CONFIG.SAFE_TOP, bottom: CONFIG.SAFE_BOTTOM };
