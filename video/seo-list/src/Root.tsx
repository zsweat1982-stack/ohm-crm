import React from "react";
import { Composition } from "remotion";
import { CONFIG, TOTAL_FRAMES } from "./config";
import { SeoList } from "./Video";

export const Root: React.FC = () => (
  <Composition id="SeoList" component={SeoList} durationInFrames={TOTAL_FRAMES()} fps={CONFIG.FPS} width={CONFIG.WIDTH} height={CONFIG.HEIGHT} />
);
