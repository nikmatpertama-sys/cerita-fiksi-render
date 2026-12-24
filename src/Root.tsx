import React from "react";
import { Composition } from "remotion";
import { Dontol2Stills, STILL_FRAMES } from "./videos/dontol2/Bridge";
export const Root: React.FC = () => (
  <Composition id="Dontol2Stills" component={Dontol2Stills} durationInFrames={STILL_FRAMES} fps={30} width={1280} height={720} />
);
