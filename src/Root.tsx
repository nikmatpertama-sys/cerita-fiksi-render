import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { WobbleShort, WOBBLE_FRAMES } from "./videos/wobble/Bridge";
import { BridgeShort as AntonShort, BRIDGE_FRAMES as ANTON_FRAMES } from "./videos/anton/Bridge";
import { AntonSheets } from "./videos/anton/Sheets";
import { DontolSheets } from "./videos/dontol/Sheets";
import { DontolBg, BG_FRAMES } from "./videos/dontol/Bg";
import { BridgeShort as DontolShort, BRIDGE_FRAMES as DONTOL_FRAMES } from "./videos/dontol/Bridge";
import { Dontol2Stills, STILL_FRAMES as DONTOL2_STILL_FRAMES } from "./videos/dontol2/Bridge";

export const Root: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WobbleShort" component={WobbleShort} durationInFrames={WOBBLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="AntonShort" component={AntonShort} durationInFrames={ANTON_FRAMES} fps={30} width={1280} height={720} />
    <Composition id="AntonSheets" component={AntonSheets} durationInFrames={10} fps={30} width={1600} height={1000} />
      <Composition id="DontolSheets" component={DontolSheets} durationInFrames={28} fps={30} width={1600} height={1000} />
      <Composition id="DontolBg" component={DontolBg} durationInFrames={BG_FRAMES} fps={30} width={1280} height={720} />
      <Composition id="DontolShort" component={DontolShort} durationInFrames={DONTOL_FRAMES} fps={30} width={1280} height={720} />
      <Composition id="Dontol2Stills" component={Dontol2Stills} durationInFrames={DONTOL2_STILL_FRAMES} fps={30} width={1280} height={720} />
  </>
);
