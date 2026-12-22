import React from "react";
import { Composition } from "remotion";
import { BridgeShort as AntonShort, BRIDGE_FRAMES as ANTON_FRAMES } from "./videos/anton/Bridge";
import { AntonSheets } from "./videos/anton/Sheets";
import { DontolSheets } from "./videos/dontol/Sheets";

export const Root: React.FC = () => (
  <>
    <Composition id="AntonShort" component={AntonShort} durationInFrames={ANTON_FRAMES} fps={30} width={1280} height={720} />
    <Composition id="AntonSheets" component={AntonSheets} durationInFrames={10} fps={30} width={1600} height={1000} />
      <Composition id="DontolSheets" component={DontolSheets} durationInFrames={28} fps={30} width={1600} height={1000} />
  </>
);
