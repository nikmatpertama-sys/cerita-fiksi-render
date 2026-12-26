// Dontol2 stills Gate 3: satu frame = satu still landscape 1280x720.
// Post chain CAS persis: ink -> lens pre -> lens main -> bloom -> NEUTRAL tone -> grade, MSAA 4.
// Set + item code-drawn seluruhnya (tanpa Kenney/GLB), jadi tidak ada kit yang dimuat.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, PRESETS } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { TOTAL, stillAt, useAnimationContract } from "./story";
import { ANIM_FRAMES } from "./anim";
export { ANIM_FRAMES };

export const STILL_FRAMES = TOTAL;
export const BRIDGE_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  // registry landscape: mip chain mulai 640x360 (setengah frame), e-fold glow +-11,3 px_L
  mip.setSize = (w: number, h: number) => setSize(Math.min(640, Math.round(w / 2)), Math.min(360, Math.round(h / 2)));
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{anim?: boolean}> = ({anim}) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  // Kontrak animasi fiksiGPT: scene aktif menentukan still/framing, aksi
  // walk + pose/state aksi aktif dievaluasi dari JSON di story.ts.
  const contract = useAnimationContract();
  const target = anim ? world.updateAnim(f, cam, scene, contract) : world.update(f, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  // DOF per jenis shot, nilai CAS 1080x1920 (shader menskalakan x720/1920):
  // v8 cInf 2,6 = 0,98 px_L untuk semua shot = DOF nyaris tidak ada (GATE3-v8).
  // Registry: CU 12-14 (4,5-5,3 px_L), MS 10-12 (3,8-4,5), menengah-jauh 7
  // (2,6), golden wide 5 (1,9). Fokus = titik look (mata/item scene kunci).
  const eff = anim ? contract.stillId : f;
  const sc = stillAt(eff).scene;
  fx.lens.cInf = /close|buku-|laptop-|catatan-|label-|ponsel|serah|pensil|saku|pulpen|layar|ketuk|tempel|teras-sebelum/.test(sc) ? (anim ? 16 : 13)
    : /ekspresi|pose-|skala|referensi/.test(sc) ? 7
    : stillAt(eff).light === "golden" || stillAt(eff).light === "day" ? (anim ? 8 : 5) : (anim ? 15 : 11);
  gradeFor(fx.grade, PRESETS[stillAt(eff).light].grade);
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const Dontol2Stills: React.FC = () => (
  <AbsoluteFill style={{ background: "#b8d0ec" }}>
    <ThreeCanvas width={1280} height={720} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 42, near: 0.2, far: 300 }}>
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);
export const BridgeShort = Dontol2Stills;

export const Dontol2Anim: React.FC = () => (
  <AbsoluteFill style={{ background: "#b8d0ec" }}>
    <ThreeCanvas width={1280} height={720} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 42, near: 0.2, far: 300 }}>
      <Inner anim />
    </ThreeCanvas>
  </AbsoluteFill>
);
