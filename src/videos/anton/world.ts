// Anton episode world: kampung fish pond in the CAS painted 3D style. Sky/light/fog/water
// machinery and look values are the CAS template's (lights.ts LOOK/LIGHTS, shade.ts two-tone);
// only the set layout (build.ts buildPond), item posing and cast staging are episode-written.
// update(id, f, camera) is a pure function of shot id + frame.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, V, lam, buildPond, Kit, Ray, kitClone, POND, PondItems } from "./build";
import { ctex, waterNear, waterFar, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, FOREGROUND, ShotDef, V3, SEG, segAt, antonAt, glide, clamp01 } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree_cone", "tree-high-round", "tree", "plant_bushLarge", "plant_bushDetailed",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass", "lily_large", "lantern", "cart", "stall-red",
  "stall-green", "stall-bench", "banner-red", "banner-green", "windmill", "canoe"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

/** every lens position looking at its subject (landscape 16:9 frustum): houses/props there are culled */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a; f < s.b; f += 4) {
    const c = camAt(s.id, f), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length(); fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (16 / 9);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]] as const)
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 300);
  private WU: Record<string, THREE.IUniform>;
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private items: PondItems;
  private rain: THREE.LineSegments; private rainMat: THREE.LineBasicMaterial;
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    // kampung pond set + interactive items
    this.items = buildPond(R, kit, sightLines());
    // pond water: CAS river shader (depression gradient + painted marks), pond-sized
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "river1";
    const wg = new THREE.BufferGeometry();
    const { x0, x1, z0, z1 } = POND;
    wg.setAttribute("position", new THREE.Float32BufferAttribute([x0, 0, z1, x1, 0, z1, x1, 0, z0, x0, 0, z1, x1, 0, z0, x0, 0, z0], 3));
    wg.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
    wg.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    const wm = new THREE.Mesh(wg, waterM); wm.receiveShadow = true; R.add(wm);
    // rain streaks (variant hujan only): deterministic fall by frame, slanted, NOINK
    const N = 900, pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = -16 + ((i * 37.7) % 30), y = (i * 13.3) % 14, z = -10 + ((i * 53.1) % 22);
      pos.set([x, y, z, x + 0.14, y - 0.55, z], i * 6);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: "#dfeaf2", transparent: true, opacity: 0.55 });
    this.rain = new THREE.LineSegments(rg, this.rainMat);
    this.rain.frustumCulled = false; this.rain.layers.set(NOINK); this.rain.visible = false;
    R.add(this.rain);
    // foreground framing props (outside sight-line test)
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** pose interactive items per shot/frame (Tahap 5): counting device = kartu fan in ember
   *  grows 3->6->9 visible cards for 10->20->30 during seg06/09/12; rain tips ember, wet
   *  cards in selokan get picked/lost; envelope+shoes punched by camera at introduction. */
  private poseItems(id: number, f: number) {
    const it = this.items, bob = Math.sin(f / 9) * 0.02, seg = segAt(f);
    const [ax, ay, az] = antonAt(f);
    it.rakit.position.set(-0.9, 0.05 + bob, 3.0); it.rakit.rotation.z = Math.sin(f / 11) * 0.015; it.rakit.rotation.y = 0.18;
    it.kartuRakit.forEach((c, i) => (c.visible = id <= 6 || id === 10 ? i < (id === 4 ? 5 : id === 5 ? 4 : id === 6 ? 3 : 6) : false));
    it.kartuSelokan.forEach((c, i) => {
      c.visible = id === 7 && i >= Math.floor(clamp01((f - 1960) / 250) * 6); // picked one by one, rest lost
      if (id === 7) c.position.x = -1.6 + i * 0.55 + (i % 3) * 0.12 + clamp01((f - 1884) / 326) * 0.5; // drift downstream
    });
    it.amplop.visible = id === 8;
    it.sepatu.visible = id === 9;
    it.kartuTangan.visible = (id <= 6 || id === 10) && ay < 0 && ax < -1.4;
    if (it.kartuTangan.visible) {
      it.kartuTangan.position.set(ax + 0.82, ay + 1.18, az + 0.55);
      it.kartuTangan.rotation.set(-0.35, 0.45, 0.12);
    }
    const fan = (n: number) => it.kartuEmber.forEach((c, i) => { c.visible = i < n; c.scale.setScalar(1.3); });
    const grow = (segNo: number, from: number, to: number) =>
      Math.round(from + (to - from) * clamp01((f - SEG[segNo - 1]) / 80));
    if (id === 1 || id === 2) { it.ember.position.set(1.6, POND.bankY, 5.9); it.ember.rotation.set(0, 0.4, 0); fan(id === 1 ? 9 : grow(2, 3, 9)); }
    else if (id === 3) { it.ember.position.set(1.05, POND.bankY, 5.9); it.ember.rotation.set(0, 0.4, 0); fan(seg >= 5 ? 3 : 1); }
    else if (id === 4) { it.ember.position.set(1.6, POND.bankY, 5.9); it.ember.rotation.set(0, 0.4, 0); fan(grow(6, 0, 3)); }
    else if (id === 5) { it.ember.position.set(1.6, POND.bankY, 5.9); it.ember.rotation.set(0, 0.4, 0); fan(grow(9, 3, 6)); }
    else if (id === 6) { it.ember.position.set(1.6, POND.bankY, 5.9); it.ember.rotation.set(0, 0.4, 0); fan(grow(12, 6, 9)); }
    else if (id === 7) {
      const tip = glide((f - SEG[13]) / 24);
      it.ember.position.set(1.55, POND.bankY + 0.2 * tip, 6.25);
      it.ember.rotation.set(0, 0.3, (Math.PI / 2.15) * tip); fan(2);
    } else if (id === 8) {
      it.ember.position.set(ax + 0.65, POND.bankY + 0.42, az + 0.4); it.ember.rotation.set(0, 0.2, 0); fan(6);
      const u = glide((f - SEG[14]) / 110), px = 6.4 - 3.3 * u;
      it.amplop.position.set(px - 0.38, 1.28, 6.28); it.amplop.rotation.set(-0.12, 0.38, 0.06);
    } else if (id === 9) {
      const held = f < 2850;
      it.ember.position.set(held ? ax + 0.65 : 1.75, held ? POND.bankY + 0.42 : POND.bankY, 6.35);
      it.ember.rotation.set(0, 0.2, 0); fan(6);
      it.sepatu.position.set(0.22, POND.bankY, 6.5); it.sepatu.rotation.y = 0.5; it.sepatu.scale.setScalar(1.0);
    } else { it.ember.position.set(1.75, POND.bankY, 6.35); it.ember.rotation.set(0, 0.2, 0); fan(6); }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], rain = s.light === "rain";
    const baseLight = s.light === "rain" ? "day" as const : s.light;
    const L = LIGHTS[baseLight], K = LOOK[baseLight];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(rain ? "#b8c4d4" : L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = rain ? 0.75 : L.hemiI;
    this.sun.color.set(rain ? "#cfd8e2" : L.sunCol); this.sun.intensity = rain ? 1.1 : L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 14, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    const dim = rain ? 0.72 : 1;
    TONE.uLitCol.value.set(L.lit[0] * dim, L.lit[1] * dim, L.lit[2] * dim);
    TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = rain ? 0.72 : K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    const skyCols = rain ? ["#aebfd0", "#9fb2c6", "#8ba0b8", "#778fa9", "#647d99"] : K.sky.c;
    skyCols.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(rain ? "#aebfd0" : L.fog, this.fog.color);
    this.fog.near = rain ? 14 : L.fogNear; this.fog.far = rain ? 130 : L.fogFar;
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[baseLight][i % 4];
      mat.color.setScalar(rain ? 0.72 : 1.1);
    }
    const W = this.WU, wc = K.water;
    untone(rain ? "#2c5f74" : "#2e9e8f", W.wNearC.value); untone(rain ? "#274f66" : "#1f7f86", W.wMidC.value);
    untone(rain ? "#3d6478" : "#2a6f9e", W.wFarC.value); untone(wc.crest, W.wCrest.value);
    untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;
    this.rain.visible = rain;
    if (rain) this.rain.position.y = -((f * 0.55) % 14);
    this.poseItems(id, f);
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0; const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0; const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.35 * wTime, 0.0);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
export { Batch, lam };
