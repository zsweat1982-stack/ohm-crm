import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { BRAND, CONFIG, itemDurations, TOTAL_ITEM_FRAMES } from "./config";
import { Hook } from "./Hook";
import { ListCard } from "./ListCard";
import { Recap } from "./Recap";
import { Cta } from "./Cta";
import { BottomLogo } from "./Logo";

export const SeoList: React.FC = () => {
  const durs = itemDurations();
  const listStart = CONFIG.HOOK_FRAMES;
  const recapStart = listStart + TOTAL_ITEM_FRAMES();
  const ctaStart = recapStart + CONFIG.RECAP_FRAMES;
  let acc = listStart;

  return (
    <AbsoluteFill style={{ background: BRAND.navy }}>
      <Sequence from={0} durationInFrames={CONFIG.HOOK_FRAMES}>
        <Hook />
      </Sequence>

      {durs.map((d, i) => {
        const from = acc;
        acc += d;
        return (
          <Sequence key={i} from={from} durationInFrames={d} name={`Item ${i + 1}`}>
            <ListCard index={i} />
          </Sequence>
        );
      })}

      <Sequence from={recapStart} durationInFrames={CONFIG.RECAP_FRAMES} name="Recap">
        <Recap />
      </Sequence>

      <Sequence from={ctaStart} durationInFrames={CONFIG.CTA_FRAMES} name="CTA">
        <Cta />
      </Sequence>

      {/* Small logo throughout — the CTA shows the large one instead */}
      <Sequence from={0} durationInFrames={ctaStart}>
        <BottomLogo />
      </Sequence>
    </AbsoluteFill>
  );
};
