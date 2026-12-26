// Static scenery: merged batches (one mesh per material), box-section strands rebuilt along a path every frame
// (chains, rails), and the town on both banks: gabled houses with painted facades, church, mill + chimneys, quay,
// hills and CC0 Kenney props (trees, lanterns, stalls, hedges).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { D0 } from "./story";
import { brick, rng, ctex, rep, facadeHD, roofHD, stoneHD, grassHD, cobbleHD, planksHD, beamHD, plasterHD, leafHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- materials (shared, cached) ----------------
const mats = new Map<string, THREE.Material>();
/** materials whose Strands are built as real interlocking chain links (MAT pass) instead of a textured box tube */
const CHAIN_MATS = new WeakSet<THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    if (key === "chainHD") {
      // MAT pass: the chain material (world.ts) becomes slate blue-grey iron with a soft painted-metal highlight;
      // its Strands switch to link geometry, so links read in close-ups (bank f1780, overhead f1650)
      const c = twoTone(new THREE.MeshPhongMaterial({ color: "#7a8490", specular: "#6c727b", shininess: 30 }));
      CHAIN_MATS.add(c);
      m = c as unknown as THREE.MeshLambertMaterial;
    } else m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};
const lamOf = new Map<string, THREE.MeshLambertMaterial>();
// the nature kit ships a teal palette; our valley wants storybook greens and browns
const GREENS = ["#62ae4c", "#56a447", "#72b853"];
const RECOLOR: Record<string, string> = { grass: "#6aab4f", leafsDark: "#4a9142", woodBark: "#8a5a3c", woodInner: "#e8cfa4", wood: "#a8724a",
  woodDark: "#7a4f33", dirt: "#8a6a4a", stone: "#b7b4ad" };
/** Kenney GLB materials -> Lambert, so the whole world shares one lighting model */
const toLambert = (m: THREE.Material) => {
  let l = lamOf.get(m.uuid);
  if (!l) {
    const s = m as THREE.MeshStandardMaterial;
    const col = m.name === "leafsGreen" ? GREENS[lamOf.size % 3] : RECOLOR[m.name];
    l = twoTone(new THREE.MeshLambertMaterial({ color: col ? new THREE.Color(col) : s.color?.clone() ?? new THREE.Color("#ffffff"), map: s.map ?? null, side: s.side, alphaTest: s.alphaTest }));
    lamOf.set(m.uuid, l);
  }
  return l;
};

// ---------------- geometry pieces ----------------
const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};
/** quad a,b,c,d counter-clockwise seen from its front; uv (u0,v0) at a, (u1,v1) at c */
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};
export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};
/** axis box from min to max, texture tiled every `tile` metres (0 = one image per face) */
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

/** collects pieces by material and merges them into one static mesh per material */
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  addObject(o: THREE.Object3D, m: THREE.Matrix4) {
    o.updateMatrixWorld(true);
    o.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (!mesh.isMesh) return;
      this.add(mesh.geometry, toLambert(Array.isArray(mesh.material) ? mesh.material[0] : mesh.material), new THREE.Matrix4().multiplyMatrices(m, mesh.matrixWorld));
    });
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- strands: box-section tube along a path, rebuilt in place ----------------
// chain-link template (MAT pass): a stadium-shaped ring tube in link space (x along the chain, y in the ring plane,
// z across), NS centre-line samples x NR tube sides, smooth normals (clean ink silhouettes, no facet creases)
const LNS = 16, LNR = 6;
type LinkT = { p: Float32Array; n: Float32Array; idx: number[]; pitch: number };
const linkTemplate = (h: number): LinkT => {
  const ow = h * 0.85, rb = ow * 0.14, ol = ow * 1.62, rc = ow / 2 - rb, hl = ol / 2 - rb - rc;
  const p = new Float32Array(LNS * LNR * 3), n = new Float32Array(LNS * LNR * 3), idx: number[] = [];
  for (let j = 0; j < LNS; j++) {
    const th = (2 * Math.PI * (j + 0.5)) / LNS, nx = Math.cos(th), ny = Math.sin(th);
    const cx = rc * nx + Math.sign(nx) * hl, cy = rc * ny;
    for (let k = 0; k < LNR; k++) {
      const ph = (2 * Math.PI * k) / LNR, cp = Math.cos(ph), sp = Math.sin(ph), o = (j * LNR + k) * 3;
      p[o] = cx + rb * cp * nx; p[o + 1] = cy + rb * cp * ny; p[o + 2] = rb * sp;
      n[o] = cp * nx; n[o + 1] = cp * ny; n[o + 2] = sp;
      const a = j * LNR + k, b = j * LNR + ((k + 1) % LNR), c = ((j + 1) % LNS) * LNR + ((k + 1) % LNR), d = ((j + 1) % LNS) * LNR + k;
      idx.push(a, d, c, a, c, b); // outward winding
    }
  }
  return { p, n, idx, pitch: ol - 4 * rb };
};

export class Strand {
  mesh: THREE.Mesh;
  private pos: Float32Array; private nor: Float32Array; private uv: Float32Array;
  private lt: LinkT | null = null; private maxLinks = 0;
  constructor(public n: number, public w: number, public h: number, mat: THREE.Material, public tile = 1, cast = true) {
    const g = new THREE.BufferGeometry();
    if (CHAIN_MATS.has(mat)) {
      // link mode: up to maxLinks interlocking links laid along the path every frame (draw range = links used)
      const lt = (this.lt = linkTemplate(h)), nv = LNS * LNR;
      this.maxLinks = 440;
      this.pos = new Float32Array(this.maxLinks * nv * 3); this.nor = new Float32Array(this.maxLinks * nv * 3); this.uv = new Float32Array(this.maxLinks * nv * 2);
      const idx = new Uint32Array(this.maxLinks * lt.idx.length);
      for (let l = 0; l < this.maxLinks; l++) for (let i = 0; i < lt.idx.length; i++) idx[l * lt.idx.length + i] = lt.idx[i] + l * nv;
      g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3));
      g.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.setDrawRange(0, 0);
    } else {
      this.pos = new Float32Array(n * 12); this.nor = new Float32Array(n * 12); this.uv = new Float32Array(n * 8);
      g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3));
      g.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2));
      const idx: number[] = [];
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) {
        const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = (i + 1) * 4 + ((k + 1) % 4), d = (i + 1) * 4 + k;
        idx.push(a, b, c, a, c, d);
      }
      g.setIndex(idx);
    }
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false; this.mesh.castShadow = cast; this.mesh.receiveShadow = true;
  }
  private T = new THREE.Vector3(); private S = new THREE.Vector3(); private N = new THREE.Vector3();
  /** link mode: links every `pitch` along the polyline, centred, alternating ring plane (vertical / horizontal) */
  private setLinks(pts: THREE.Vector3[], lt: LinkT) {
    const { T, S, N } = this, nv = LNS * LNR;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const total = cum[cum.length - 1], count = Math.max(0, Math.min(this.maxLinks, Math.floor(total / lt.pitch)));
    const s0 = (total - (count - 1) * lt.pitch) / 2;
    let seg = 1;
    for (let l = 0; l < count; l++) {
      const s = s0 + l * lt.pitch;
      while (seg < pts.length - 1 && cum[seg] < s) seg++;
      const a = pts[seg - 1], b = pts[seg], u = (s - cum[seg - 1]) / Math.max(1e-6, cum[seg] - cum[seg - 1]);
      const px = a.x + (b.x - a.x) * u, py = a.y + (b.y - a.y) * u, pz = a.z + (b.z - a.z) * u;
      T.subVectors(b, a).normalize();
      S.set(-T.z, 0, T.x); // T x up
      if (S.lengthSq() < 1e-6) S.set(1, 0, 0);
      S.normalize(); N.crossVectors(S, T).normalize();
      const odd = l % 2 === 1;
      // ring plane: (T, N) for even links, (T, S) for odd links; z (thickness) across it
      const yx = odd ? S.x : N.x, yy = odd ? S.y : N.y, yz = odd ? S.z : N.z;
      const zx = odd ? -N.x : S.x, zy = odd ? -N.y : S.y, zz = odd ? -N.z : S.z;
      const base = l * nv * 3;
      for (let v = 0; v < nv * 3; v += 3) {
        const x = lt.p[v], y = lt.p[v + 1], z = lt.p[v + 2], o = base + v;
        this.pos[o] = px + T.x * x + yx * y + zx * z;
        this.pos[o + 1] = py + T.y * x + yy * y + zy * z;
        this.pos[o + 2] = pz + T.z * x + yz * y + zz * z;
        const nx = lt.n[v], ny = lt.n[v + 1], nz = lt.n[v + 2];
        this.nor[o] = T.x * nx + yx * ny + zx * nz;
        this.nor[o + 1] = T.y * nx + yy * ny + zy * nz;
        this.nor[o + 2] = T.z * nx + yz * ny + zz * nz;
      }
    }
    const g = this.mesh.geometry;
    g.setDrawRange(0, count * lt.idx.length);
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  }
  set(pts: THREE.Vector3[]) {
    if (this.lt) { this.setLinks(pts, this.lt); return; }
    const { T, S, N } = this;
    let len = 0;
    for (let i = 0; i < this.n; i++) {
      const p = pts[Math.min(i, pts.length - 1)];
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      T.subVectors(b, a).normalize();
      S.crossVectors(T, V(0, 1, 0));
      if (S.lengthSq() < 1e-6) S.set(1, 0, 0);
      S.normalize(); N.crossVectors(S, T).normalize();
      if (i) len += p.distanceTo(pts[Math.min(i - 1, pts.length - 1)]);
      for (let k = 0; k < 4; k++) {
        const sx = k === 0 || k === 3 ? -1 : 1, sy = k < 2 ? -1 : 1, j = (i * 4 + k) * 3;
        this.pos[j] = p.x + S.x * sx * this.w / 2 + N.x * sy * this.h / 2;
        this.pos[j + 1] = p.y + S.y * sx * this.w / 2 + N.y * sy * this.h / 2;
        this.pos[j + 2] = p.z + S.z * sx * this.w / 2 + N.z * sy * this.h / 2;
        const nx = S.x * sx + N.x * sy, ny = S.y * sx + N.y * sy, nz = S.z * sx + N.z * sy, nl = Math.hypot(nx, ny, nz);
        this.nor[j] = nx / nl; this.nor[j + 1] = ny / nl; this.nor[j + 2] = nz / nl;
        this.uv[(i * 4 + k) * 2] = k / 4; this.uv[(i * 4 + k) * 2 + 1] = len / this.tile;
      }
    }
    const g = this.mesh.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.attributes.uv.needsUpdate = true;
  }
}

// ---------------- set dressing around the lens ----------------
/** a sight line of the film: from the lens toward the shot's subject, `len` along d (d has unit forward component) */
export type Ray = { o: THREE.Vector3; d: THREE.Vector3; len: number; core: boolean };
let sight: Ray[] = [];
/** does any sight line pass through this box? (centre lines only for small props, so they can still frame a shot) */
const inTheWay = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, coreOnly = false) => {
  for (const { o, d, len, core } of sight) {
    if (coreOnly && !core) continue;
    let t0 = 0, t1 = len;
    for (const [oo, dd, a, b] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) {
      if (Math.abs(dd) < 1e-9) { if (oo < a || oo > b) t0 = Infinity; continue; }
      const ta = (a - oo) / dd, tb = (b - oo) / dd;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    }
    if (t0 <= t1) return true;
  }
  return false;
};

// ---------------- cartoon vegetation (MAT pass) ----------------
// Kenney's faceted low-poly trees and box hedges -> rounded storybook shapes: clustered smooth spheres for canopies
// (the two-tone sun term gives each lobe a lit cap and a cool belly), tapered trunks, rounded-box hedges. Smooth
// normals mean the world ink draws clean silhouettes and lobe-to-lobe folds instead of a crease on every facet.
type VegKind = "round" | "fat" | "tall" | "cone" | "bush" | "hedge";
const VEG: Record<string, VegKind> = {
  tree_oak: "round", tree_default: "round", tree_detailed: "round", tree_fat: "fat", "tree-high-round": "tall", tree: "tall",
  tree_cone: "cone", plant_bushLarge: "bush", plant_bushDetailed: "bush", plant_bush: "bush", hedge: "hedge",
};
const LEAF = ["#5aa83c", "#4c9a37", "#69b545", "#55a243", "#3f8f3c"];
/** canopy paint (equal px per metre on a unit sphere: 256 around x 128 pole to pole): light crown, darker belly,
 *  soft leaf-clump dabs (kept low contrast: the two-tone sun term does the main modelling) */
const leafTex = (i: number) => ctex("leafHD" + i, 256, 128, (g, r) => {
  const base = new THREE.Color(LEAF[i]), top = base.clone().offsetHSL(0.012, 0.03, 0.08), bot = base.clone().offsetHSL(-0.015, 0.0, -0.08);
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "#" + top.getHexString()); gr.addColorStop(0.42, "#" + base.getHexString()); gr.addColorStop(1, "#" + bot.getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 46; k++) {
    const x = r() * 256, y = 10 + r() * 108, rad = 5 + r() * 9, light = y < 64 ? r() < 0.7 : r() < 0.25;
    for (const ox of [-256, 0, 256]) {
      g.strokeStyle = light ? "rgba(225,255,170,0.22)" : "rgba(20,70,30,0.2)"; g.lineWidth = 2.5; g.lineCap = "round";
      g.beginPath(); g.arc(x + ox, y + rad * 0.6, rad, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    }
  }
});
const leafMat = (i: number) => lam("leafHD" + i, () => ({ map: leafTex(i) }));
const barkMat = () => lam("barkHD", () => ({ color: "#8f5d3b" }));
const vegGeo = new Map<string, THREE.BufferGeometry>();
const lobeGeo = (q: number) => {
  const k = "lobe" + q;
  let g = vegGeo.get(k);
  if (!g) { g = new THREE.SphereGeometry(1, [20, 14, 10][q], [14, 10, 7][q]); vegGeo.set(k, g); }
  return g;
};
const trunkGeo = () => {
  let g = vegGeo.get("trunk");
  if (!g) { g = new THREE.CylinderGeometry(0.6, 1, 1, 10, 1, true).translate(0, 0.5, 0); vegGeo.set("trunk", g); }
  return g;
};
/** rounded box (exact: inner box + radius), unit size along x, smooth normals; used for hedges */
const hedgeGeo = () => {
  let g = vegGeo.get("hedge");
  if (!g) {
    g = new THREE.BoxGeometry(1, 1, 1, 18, 10, 10);
    const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
    // per-axis rounding radii in unit space (~0.35 m at the ends, ~0.45 m on top / sides at 3.3 x 1.56 x 1.17 m);
    // flat bottom (it sits on the lawn)
    const R = [0.106, 0.29, 0.385], v = new THREE.Vector3(), e = new THREE.Vector3(), q = [0, 0, 0];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      for (let a = 0; a < 3; a++) {
        const c = v.getComponent(a), lim = a === 1 && c < 0 ? 0.5 : 0.5 - R[a];
        q[a] = THREE.MathUtils.clamp(c, -lim, lim); e.setComponent(a, (c - q[a]) / R[a]);
      }
      const L = e.length();
      if (L < 1e-6) continue;
      e.divideScalar(L);
      p.setXYZ(i, q[0] + e.x * R[0], q[1] + e.y * R[1], q[2] + e.z * R[2]);
      const nn = new THREE.Vector3(e.x / R[0], e.y / R[1], e.z / R[2]).normalize();
      n.setXYZ(i, nn.x, nn.y, nn.z);
    }
    g.translate(0, 0.5, 0);
    vegGeo.set("hedge", g);
  }
  return g;
};
const yawQ = (a: number) => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
/** half-width of a cartoon plant of kind k and height h (for the sight-line test) */
const vegRad = (k: VegKind, h: number) => (k === "hedge" ? 1.7 : k === "bush" ? 0.85 * h : k === "tall" ? 0.2 * h : k === "cone" ? 0.27 * h : k === "fat" ? 0.44 * h : 0.39 * h);
/** add one cartoon plant to a batch: base at (x, y, z), height h, q = lobe detail (0 near .. 2 far) */
const addVeg = (b: Batch, k: VegKind, x: number, y: number, z: number, h: number, seed: number, q = 0) => {
  const r = rng(Math.abs(Math.floor(seed)) % 200000 + 7), U = (a: number, c: number) => a + (c - a) * r();
  const leaf = leafMat(k === "cone" ? 4 : k === "hedge" ? 1 : Math.floor(r() * 4)), lobe = lobeGeo(q), yaw = r() * 6.28;
  const put = (px: number, py: number, pz: number, rad: number, sy = 0.9) =>
    b.add(lobe, leaf, new THREE.Matrix4().compose(V(x + px, y + py, z + pz), yawQ(r() * 6.28), V(rad, rad * sy, rad)));
  const trunk = (th: number, tr: number) =>
    b.add(trunkGeo(), barkMat(), new THREE.Matrix4().compose(V(x, y - 0.15, z), yawQ(yaw), V(tr, th + 0.15, tr)));
  const ring = (n: number, dist: number, r0: number, r1: number, cy: number, dy: number) => {
    const a0 = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i * 6.28) / n + U(-0.35, 0.35), dd = dist * U(0.85, 1.12);
      put(Math.cos(a) * dd, cy + U(-dy, dy), Math.sin(a) * dd, U(r0, r1));
    }
  };
  if (k === "round" || k === "fat") {
    const f = k === "fat";
    trunk((f ? 0.4 : 0.48) * h, 0.055 * h);
    const cy = (f ? 0.58 : 0.64) * h;
    put(0, cy, 0, (f ? 0.29 : 0.26) * h);
    ring(f ? 5 : 4, (f ? 0.22 : 0.18) * h, (f ? 0.19 : 0.17) * h, (f ? 0.23 : 0.21) * h, cy - 0.05 * h, 0.04 * h);
    put(U(-0.05, 0.05) * h, cy + (f ? 0.15 : 0.17) * h, U(-0.05, 0.05) * h, (f ? 0.19 : 0.17) * h);
  } else if (k === "tall") {
    trunk(0.34 * h, 0.045 * h);
    put(0, 0.47 * h, 0, 0.17 * h, 1.3);
    put(U(-0.03, 0.03) * h, 0.65 * h, U(-0.03, 0.03) * h, 0.15 * h, 1.3);
    put(0, 0.82 * h, 0, 0.11 * h, 1.25);
    ring(3, 0.1 * h, 0.1 * h, 0.12 * h, 0.55 * h, 0.06 * h);
  } else if (k === "cone") {
    trunk(0.2 * h, 0.05 * h);
    put(0, 0.3 * h, 0, 0.26 * h, 0.62);
    put(0, 0.5 * h, 0, 0.2 * h, 0.66);
    put(0, 0.68 * h, 0, 0.14 * h, 0.75);
    put(0, 0.84 * h, 0, 0.08 * h, 1.0);
  } else if (k === "bush") {
    put(0, 0.46 * h, 0, 0.5 * h);
    ring(3, 0.42 * h, 0.32 * h, 0.38 * h, 0.32 * h, 0.04 * h);
  } else { // hedge segment, 3.3 m along local x
    b.add(hedgeGeo(), leaf, new THREE.Matrix4().compose(V(x, y - 0.06, z), new THREE.Quaternion(), V(3.3, h + 0.06, Math.max(0.9, h * 0.78))));
  }
};

// ---------------- painted cloth banner (MAT round 3) ----------------
// The Kenney banner is one flat face of the saturated colour atlas: in golden light it kept a uniform, hot red and
// read as pasted on. Ours is a hanging cloth with real folds (smooth normals, so the two-tone light rolls across
// them), a swallow-tail hem, a muted crimson (sat ~-25 %) with an ochre border and a diamond like the tower flags.
const BANNER_COL: Record<string, string> = { "banner-red": "#b8553a", "banner-green": "#4f8a5a" }; // warm red: no purple in shade
const FOLD = 0.27, CLOTH_W = 1.1, CLOTH_H = 2.6; // fold period across the cloth, cloth size (m)
const bannerTex = (col: string) => ctex("bannerHD" + col, 256, 700, (g) => {
  const W = 256, H = 700, base = new THREE.Color(col);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#" + base.clone().offsetHSL(0, 0, 0.04).getHexString()); gr.addColorStop(1, "#" + base.clone().offsetHSL(0, 0, -0.06).getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x++) { // painted fold shading, in phase with the geometry folds
    const s = Math.sin((x / W) * (CLOTH_W / FOLD) * Math.PI * 2);
    g.fillStyle = s > 0 ? `rgba(255,235,215,${0.1 * s})` : `rgba(60,15,15,${-0.12 * s})`; g.fillRect(x, 0, 1, H);
  }
  g.fillStyle = "#" + base.clone().offsetHSL(0, -0.05, -0.12).getHexString(); g.fillRect(0, 0, W, 54); // top hem
  g.strokeStyle = "#d1aa5c"; g.lineWidth = 9; g.strokeRect(20, 66, W - 40, H - 86);                 // ochre border
  g.strokeStyle = "rgba(60,30,20,0.45)"; g.lineWidth = 2; g.strokeRect(14, 60, W - 28, H - 74); g.strokeRect(26, 72, W - 52, H - 98);
  g.fillStyle = "#d1aa5c"; g.fillRect(0, 46, W, 8);
  const cx = W / 2, cy = 250; // emblem: diamond (the tower flags' motif) on a light disc
  g.fillStyle = "#efe2c2"; g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(60,30,20,0.55)"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#d1aa5c"; g.beginPath(); g.moveTo(cx, cy - 46); g.lineTo(cx + 34, cy); g.lineTo(cx, cy + 46); g.lineTo(cx - 34, cy); g.closePath(); g.fill();
  g.strokeStyle = "rgba(60,30,20,0.6)"; g.lineWidth = 2.5; g.stroke();
});
const bannerGeo = () => {
  let geo = vegGeo.get("banner");
  if (!geo) {
    const w = CLOTH_W, hh = CLOTH_H, notch = 0.42;
    geo = new THREE.PlaneGeometry(w, hh, 16, 20).translate(0, -hh / 2, 0); // top edge at y = 0
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), t = -y / hh; // 0 top .. 1 bottom
      p.setY(i, y + notch * (1 - Math.abs(x) / (w / 2)) * t * t);                              // swallow-tail hem
      p.setZ(i, (0.025 + 0.055 * t) * Math.sin((x / FOLD) * Math.PI * 2 + 0.6) + 0.04 * t * t); // folds deepen downwards
    }
    geo.computeVertexNormals();
    vegGeo.set("banner", geo);
  }
  return geo;
};
/** gonfalon on a pole where the Kenney banner plate stood: its plate hung 0.4 x scale beside the placement point,
 *  facing local +-x, so the pole goes there (same framing) and the cloth faces that way */
const bannerProp = (b: Batch, name: string, x0: number, y: number, z0: number, h: number, yaw0: number) => {
  const off = 0.4 * (h / 0.84), x = x0 + Math.cos(yaw0) * off, z = z0 - Math.sin(yaw0) * off, yaw = yaw0 + Math.PI / 2;
  if (inTheWay(x - 0.7, x + 0.7, y, y + h, z - 0.7, z + 0.7, true)) return;
  const col = BANNER_COL[name] ?? "#b4524b";
  const M = (px: number, py: number, pz: number) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z).multiply(new THREE.Matrix4().makeTranslation(px, py, pz));
  const pole = lam("bannerPole", () => ({ color: "#6e4b33" })), gold = lam("bannerGold", () => ({ color: "#c9a24e" }));
  b.add(new THREE.CylinderGeometry(0.045, 0.06, h, 10).translate(0, h / 2, 0), pole, M(0, 0, 0));
  b.add(new THREE.SphereGeometry(0.1, 14, 10), gold, M(0, h + 0.06, 0));
  b.add(new THREE.CylinderGeometry(0.03, 0.03, CLOTH_W + 0.2, 8).rotateZ(Math.PI / 2), pole, M(0, h - 0.18, 0.06));
  for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.045, 10, 8), gold, M(s * (CLOTH_W / 2 + 0.12), h - 0.18, 0.06));
  b.add(bannerGeo(), lam("bannerHD" + col, () => ({ map: bannerTex(col), side: THREE.DoubleSide })), M(0, h - 0.2, 0.1));
};

// ---------------- Kenney props ----------------
const boxes = new Map<THREE.Object3D, THREE.Box3>();
/** place a Kenney model with its base on y, scaled to height h (left out when it would stand in front of the lens).
 *  Trees, bushes and hedges are drawn as cartoon vegetation, banners as painted cloth instead (MAT pass). */
export const prop = (b: Batch, kit: Kit, name: string, x: number, y: number, z: number, h: number, yaw = 0) => {
  if (name.startsWith("banner")) { bannerProp(b, name, x, y, z, h, yaw); return; }
  const vk = VEG[name];
  if (vk) {
    const rad = vegRad(vk, h);
    if (inTheWay(x - rad, x + rad, y, y + h, z - rad, z + rad, true)) return;
    const d = Math.hypot(x, z);
    addVeg(b, vk, x, y, z, h, x * 92.7 + z * 31.3 + yaw * 1000, d > 200 ? 2 : Math.abs(z) > 45 && d > 60 ? 1 : 0);
    return;
  }
  const o = kit[name];
  if (!o) return;
  let box = boxes.get(o);
  if (!box) { box = new THREE.Box3().setFromObject(o); boxes.set(o, box); }
  const s = h / Math.max(0.01, box.max.y - box.min.y), r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * s * 0.5;
  if (inTheWay(x - r, x + r, y, y + h, z - r, z + r, true)) return;
  b.addObject(o, new THREE.Matrix4().compose(V(x, y - box.min.y * s, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(s, s, s)));
};

/** a Kenney model as its own object (two-tone materials), base at y = 0, scaled to height h (no sight-line test:
 *  used for the CAM agent's FOREGROUND framing objects, which are meant to stand in front of the lens) */
export const kitClone = (kit: Kit, name: string, h: number): THREE.Object3D | null => {
  const vk = VEG[name];
  if (vk) { // cartoon plant as its own object (MAT pass), base at y = 0
    const vb = new Batch(), grp = new THREE.Group();
    addVeg(vb, vk, 0, 0, 0, h, name.length * 977 + h * 131, 0);
    vb.build(grp, false);
    grp.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = true; } });
    return grp;
  }
  const o = kit[name];
  if (!o) return null;
  let box = boxes.get(o);
  if (!box) { box = new THREE.Box3().setFromObject(o); boxes.set(o, box); }
  const c = o.clone(true), s = h / Math.max(0.01, box.max.y - box.min.y);
  c.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.isMesh) { m.material = toLambert(Array.isArray(m.material) ? m.material[0] : m.material); m.castShadow = false; m.receiveShadow = true; }
  });
  const g = new THREE.Group();
  c.position.y = -box.min.y * s; c.scale.setScalar(s);
  g.add(c);
  return g;
};

// ---------------- houses ----------------
type Style = { wall: string; shutter: string; roof: string; timber?: boolean; brick?: boolean };
// MAT pass: warm ochre / cream / sandstone / salmon walls + one blue-grey (the old pinks, whites and grey-blues read
// lavender: the two-tone shade multiplies by a blue-violet, so a near-neutral albedo turns lilac on every shaded face)
// round 3: saturation -35 % on every wall (neutral warm grey / beige; the salmon became a warm greige)
// round 4: the pale greiges still read lavender-grey in shade -> a muted brick / cream / ochre / terracotta spread
const STYLES: Style[] = [
  { wall: "#ecdab2", shutter: "#3f6fb5", roof: "#d27a62" },              // cream
  { wall: "#d8a95f", shutter: "#2f6a43", roof: "#b8644f" },              // ochre
  { wall: "#c47a5c", shutter: "#2f5f6a", roof: "#8f97a8" },              // muted brick-red plaster
  { wall: "#efdcb8", shutter: "#2f5f6a", roof: "#c9775a", timber: true }, // cream timber frame
  { wall: "#ddbd78", shutter: "#5a3b2a", roof: "#d27a62" },              // straw ochre
  { wall: "#cc9a6c", shutter: "#3f6fb5", roof: "#8e7aa0" },              // terracotta sand
  { wall: "#e2c49a", shutter: "#8c3b4a", roof: "#c9775a" },              // warm sandstone
  { wall: "#e3d2b8", shutter: "#2f6a43", roof: "#8f97a8", brick: true },
];
const roofMat = (col: string) => lam("roof" + col, () => ({ map: roofHD(col, col === "#8f97a8"), side: THREE.DoubleSide }));

/** gabled house: front facade (local +z) at width w, depth d, wall height h, ridge along local x (left out if it blocks a shot) */
export const house = (b: Batch, x: number, z: number, yaw: number, w: number, d: number, h: number, si: number, y = D0) => {
  const across = Math.abs(Math.sin(yaw)) > 0.5, hx = (across ? d : w) / 2 + 0.6, hz = (across ? w : d) / 2 + 0.6;
  if (inTheWay(x - hx, x + hx, y, y + h + d * 0.42 + 1.2, z - hz, z + hz)) return;
  const st = STYLES[si % STYLES.length];
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  const front = lam(`hf${si}_${w}_${h}`, () => ({ map: facadeHD(`hf${si}_${w}_${h}`, w, h, { ...st, door: true }) }));
  const side = lam(`hs${si}_${h}`, () => ({ map: facadeHD(`hs${si}_${h}`, 8, h, st) }));
  const wall = lam("wall" + st.wall, () => ({ color: st.brick ? "#c8643f" : st.wall }));
  const hw = w / 2, hd = d / 2, rh = d * 0.42, o = 0.35;
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), front, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), side, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), side, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), side, m);
  b.add(tri(V(-hw, h, -hd), V(-hw, h, hd), V(-hw, h + rh, 0)), wall, m);
  b.add(tri(V(hw, h, hd), V(hw, h, -hd), V(hw, h + rh, 0)), wall, m);
  const ru = (w + 2 * o) / 4, rv = Math.hypot(hd + o, rh) / 4, rm = roofMat(st.roof);
  b.add(quad(V(-hw - o, h - 0.25, hd + o), V(hw + o, h - 0.25, hd + o), V(hw + o, h + rh, 0), V(-hw - o, h + rh, 0), ru, rv), rm, m);
  b.add(quad(V(hw + o, h - 0.25, -hd - o), V(-hw - o, h - 0.25, -hd - o), V(-hw - o, h + rh, 0), V(hw + o, h + rh, 0), ru, rv), rm, m);
  const cx = hw * 0.45 * (si % 2 ? 1 : -1);
  b.add(boxGeo(V(cx - 0.4, h + rh * 0.3, -hd * 0.35 - 0.4), V(cx + 0.4, h + rh + 1.1, -hd * 0.35 + 0.4), 2), lam("chim", () => ({ map: rep(brick(), 1, 1) })), m);
  houseDetail(b, m, w, d, h, rh, cx);
};

// round 4: real 3D relief on every house (was a flat window-textured box): stone plinth, cornice under the eaves,
// window sills + lintel hoods matching facadeHD's window layout, front door step + door hood, chimney cap and pot
const UB = new THREE.BoxGeometry(1, 1, 1);
const trimM = () => lam("trimStone", () => ({ color: "#efe3c8" }));
const capM = () => lam("chimCap", () => ({ color: "#9a8778" }));
const plinthM = () => lam("plinthHD", () => ({ map: stoneHD("copeHD") }));
const ub = (b: Batch, mat: THREE.Material, m: THREE.Matrix4, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  b.add(UB, mat, m.clone().multiply(new THREE.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), new THREE.Quaternion(), V(x1 - x0, y1 - y0, z1 - z0))));
const houseDetail = (b: Batch, m: THREE.Matrix4, w: number, d: number, h: number, rh: number, chx: number) => {
  const hw = w / 2, hd = d / 2, tm = trimM(), floors = Math.max(1, Math.floor(h / 2.8));
  b.add(boxGeo(V(-hw - 0.07, -0.05, -hd - 0.07), V(hw + 0.07, 0.45, hd + 0.07), 2), plinthM(), m);          // plinth
  ub(b, tm, m, -hw - 0.12, hw + 0.12, h - 0.52, h - 0.25, hd, hd + 0.17);                                   // cornice front
  ub(b, tm, m, -hw - 0.12, hw + 0.12, h - 0.52, h - 0.25, -hd - 0.17, -hd);                                 // cornice back
  for (const s of [-1, 1]) ub(b, tm, m, s < 0 ? -hw - 0.17 : hw, s < 0 ? -hw : hw + 0.17, h - 0.52, h - 0.25, -hd - 0.12, hd + 0.12);
  // windows: facadeHD puts nWin = floor(width / 2.2) per floor at (i + 0.5) / nWin, sill line fl * 2.8 + 0.9 m
  const wins = (len: number, door: boolean, at: (u: number) => [number, number], out: [number, number]) => {
    const n = Math.max(1, Math.floor(len / 2.2));
    for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) {
      const [px, pz] = at((i + 0.5) / n), yb = fl * 2.8 + 0.9;
      if (door && fl === 0 && i === Math.floor(n / 2)) {
        const along = (k: number) => [px + out[1] * k, pz - out[0] * k] as const; // along the wall (perpendicular to out)
        const [ax, az] = along(-0.82), [bx, bz] = along(0.82), [cx2, cz2] = along(-0.78), [dx2, dz2] = along(0.78);
        ub(b, plinthM(), m, Math.min(ax, bx, ax + out[0] * 0.5), Math.max(ax, bx, ax + out[0] * 0.5), 0, 0.2, Math.min(az, bz, az + out[1] * 0.5), Math.max(az, bz, az + out[1] * 0.5)); // step
        ub(b, tm, m, Math.min(cx2, dx2, cx2 + out[0] * 0.34), Math.max(cx2, dx2, cx2 + out[0] * 0.34), 2.3, 2.44, Math.min(cz2, dz2, cz2 + out[1] * 0.34), Math.max(cz2, dz2, cz2 + out[1] * 0.34)); // hood
        continue;
      }
      for (const [y0, y1, dep, half] of [[yb - 0.2, yb - 0.08, 0.14, 0.6], [yb + 1.33, yb + 1.43, 0.08, 0.55]] as const) {
        const ax = px - out[1] * half, az = pz + out[0] * half, bx = px + out[1] * half, bz = pz - out[0] * half;
        ub(b, tm, m, Math.min(ax, bx, ax + out[0] * dep), Math.max(ax, bx, ax + out[0] * dep), y0, y1, Math.min(az, bz, az + out[1] * dep), Math.max(az, bz, az + out[1] * dep));
      }
    }
  };
  wins(w, true, (u) => [-hw + u * w, hd], [0, 1]);            // front (+z), u from -x to +x
  wins(8, false, (u) => [hw - u * w, -hd], [0, -1]);          // back: side texture (8 m layout) stretched over w
  wins(8, false, (u) => [-hw, -hd + u * d], [-1, 0]);         // left side (-x): side texture is always the 8 m layout
  wins(8, false, (u) => [hw, hd - u * d], [1, 0]);            // right side (+x)
  // chimney cap + pot
  const cz = -hd * 0.35, top = h + rh + 1.1;
  ub(b, capM(), m, chx - 0.52, chx + 0.52, top, top + 0.16, cz - 0.52, cz + 0.52);
  b.add(new THREE.CylinderGeometry(0.13, 0.16, 0.42, 10).translate(0, 0.21, 0), lam("chimPot", () => ({ color: "#b8684a" })), m.clone().multiply(new THREE.Matrix4().makeTranslation(chx, top + 0.16, cz)));
};

// ---------------- painted extras ----------------
const chapelTex = () => ctex("chapel", 512, 512, (g) => {
  g.fillStyle = "#e9e0cc"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(0,0,0,.06)"; for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 512, 2);
  for (const cx of [128, 384]) {
    g.fillStyle = "#33406b"; g.strokeStyle = "rgba(40,30,40,.85)"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(cx - 40, 430); g.lineTo(cx - 40, 190); g.arc(cx, 190, 40, Math.PI, 0); g.lineTo(cx + 40, 430); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "rgba(160,200,255,.35)"; g.fillRect(cx - 30, 200, 16, 220);
    g.strokeStyle = "#d9c9a0"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 160); g.lineTo(cx, 430); g.moveTo(cx - 40, 300); g.lineTo(cx + 40, 300); g.stroke();
  }
});
const clockTex = () => ctex("clock", 256, 256, (g) => {
  g.fillStyle = "#f7f1e1"; g.strokeStyle = "#221f2e"; g.lineWidth = 12;
  g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.stroke();
  g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = 8; g.beginPath(); g.moveTo(128 + 80 * Math.cos(a), 128 + 80 * Math.sin(a)); g.lineTo(128 + 96 * Math.cos(a), 128 + 96 * Math.sin(a)); g.stroke(); }
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(178, 150); g.stroke();
});
/** round 4: St George's cross (England, 1831): white field, red cross (the old red + yellow diamond read as Vietnam's flag) */
export const flagTex = () => ctex("flagStGeorge", 256, 160, (g) => {
  g.fillStyle = "#f4f0e6"; g.fillRect(0, 0, 256, 160);
  g.fillStyle = "#c8323a"; g.fillRect(0, 62, 256, 36); g.fillRect(110, 0, 36, 160);
  g.fillStyle = "rgba(120,100,90,0.10)"; g.fillRect(0, 150, 256, 10); // soft hem shade
});

// ---------------- town ----------------
const inPark = (x: number, z: number) => z < 0 && x > 46 && x < 96 && z > -100 && z < -49;
const inMill = (x: number, z: number) => z < 0 && x > -66 && x < -14 && z > -90 && z < -54;
const inChurch = (x: number, z: number) => (z > 0 && x > 10 && x < 38 && z > 46 && z < 84) || (z > 0 && x > 86 && x < 110 && z > 60 && z < 84);

export const buildTown = (root: THREE.Object3D, kit: Kit, rays: Ray[] = []) => {
  const b = new Batch(), r = rng(11);
  sight = rays;
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];
  for (const bank of [-1, 1]) {
    const away = bank > 0 ? Math.PI : 0; // fronts face the river
    // riverfront rows, fronts on the quay at |z| = 36.5
    for (const sx of [-1, 1]) {
      let x = 8.5;
      while (x < 134) {
        const w = pick([7, 9]), h = pick([7, 8.4, 9.8]), cx = sx * (x + w / 2), cz = bank * 40.5;
        house(b, cx, cz, away, w, 8, h, Math.floor(r() * 8));
        x += w + (r() < 0.25 ? 2.5 : 0.25);
      }
    }
    // main street, fronts on |x| = 6
    for (const sx of [-1, 1]) {
      let z = 46;
      while (z < 150) {
        const w = pick([7, 9]), h = pick([7, 8.4, 9.8]);
        if (!inChurch(sx * 10, bank * (z + w / 2))) house(b, sx * 10, bank * (z + w / 2), sx < 0 ? Math.PI / 2 : -Math.PI / 2, w, 8, h, Math.floor(r() * 8));
        z += w + (r() < 0.2 ? 3 : 0.3);
      }
    }
    // back rows
    for (const zf of [52, 66, 80, 96]) for (const sx of [-1, 1]) {
      let x = 17 + r() * 4;
      while (x < 124) {
        const w = pick([7, 9]), h = pick([7, 8.4, 9.8]), cx = sx * (x + w / 2), cz = bank * (zf + 4 + r() * 2);
        if (r() > 0.22 && !inPark(cx, cz) && !inMill(cx, cz) && !inChurch(cx, cz)) house(b, cx, cz, away, w, 8, h, Math.floor(r() * 8));
        x += w + 1 + r() * 4;
      }
    }
  }
  // church on the far bank: nave, tower, spire, clock
  const ch = lam("chapel", () => ({ map: chapelTex() })), st = lam("towerstone", () => ({ map: stoneHD("tstoneHD") })); // 2048 canvas at its own repeat 0.5 (paint.ts)
  b.add(boxGeo(V(18.5, D0, 57), V(29.5, D0 + 9, 80), 6), ch);
  const sl = roofMat("#8f97a8");
  b.add(quad(V(18.1, D0 + 8.8, 57), V(18.1, D0 + 8.8, 80.4), V(24, D0 + 13.5, 80.4), V(24, D0 + 13.5, 57), 6, 2), sl);
  b.add(quad(V(29.9, D0 + 8.8, 80.4), V(29.9, D0 + 8.8, 57), V(24, D0 + 13.5, 57), V(24, D0 + 13.5, 80.4), 6, 2), sl);
  b.add(tri(V(18.5, D0 + 9, 80), V(29.5, D0 + 9, 80), V(24, D0 + 13.5, 80)), st);
  b.add(boxGeo(V(21.4, D0, 51.6), V(26.6, D0 + 19, 57), 4), st);
  b.add(boxGeo(V(21.1, D0 + 18.6, 51.3), V(26.9, D0 + 19.4, 57.3), 4), st);
  const spire = new THREE.ConeGeometry(4.0, 13, 4, 1);
  spire.rotateY(Math.PI / 4);
  b.add(spire, sl, new THREE.Matrix4().makeTranslation(24, D0 + 19.4 + 6.5, 54.3));
  b.add(tri(V(29.5, D0 + 9, 57), V(18.5, D0 + 9, 57), V(24, D0 + 13.5, 57)), st);
  b.add(quad(V(25.1, D0 + 12.4, 51.55), V(22.9, D0 + 12.4, 51.55), V(22.9, D0 + 14.6, 51.55), V(25.1, D0 + 14.6, 51.55)), lam("clock", () => ({ map: clockTex(), alphaTest: 0.5 })));
  // mill (near bank) + chimneys with smoke handled in the world
  const mill = lam("mill", () => ({ map: facadeHD("mill", 30, 13, { wall: "#b5543c", shutter: "#3b3f52", brick: true }) }));
  const millS = lam("mills", () => ({ map: facadeHD("mills", 12, 13, { wall: "#b5543c", shutter: "#3b3f52", brick: true }) }));
  b.add(quad(V(-58, D0, -70), V(-28, D0, -70), V(-28, D0 + 13, -70), V(-58, D0 + 13, -70)), mill);
  b.add(quad(V(-28, D0, -82), V(-58, D0, -82), V(-58, D0 + 13, -82), V(-28, D0 + 13, -82)), mill);
  b.add(quad(V(-58, D0, -82), V(-58, D0, -70), V(-58, D0 + 13, -70), V(-58, D0 + 13, -82)), millS);
  b.add(quad(V(-28, D0, -70), V(-28, D0, -82), V(-28, D0 + 13, -82), V(-28, D0 + 13, -70)), millS);
  b.add(quad(V(-58.4, D0 + 12.8, -69.6), V(-27.6, D0 + 12.8, -69.6), V(-27.6, D0 + 16.5, -76), V(-58.4, D0 + 16.5, -76), 8, 2), sl);
  b.add(quad(V(-27.6, D0 + 12.8, -82.4), V(-58.4, D0 + 12.8, -82.4), V(-58.4, D0 + 16.5, -76), V(-27.6, D0 + 16.5, -76), 8, 2), sl);
  b.add(tri(V(-58, D0 + 13, -82), V(-58, D0 + 13, -70), V(-58, D0 + 16.5, -76)), millS);
  b.add(tri(V(-28, D0 + 13, -70), V(-28, D0 + 13, -82), V(-28, D0 + 16.5, -76)), millS);
  const chim = lam("chimney", () => ({ map: rep(brick(), 2, 8) })), soot = lam("soot", () => ({ color: "#4a3442" }));
  for (const [x, z, hh] of [[-22, -77, 30], [-80, 93, 24]] as const) {
    b.add(new THREE.CylinderGeometry(0.95, 1.35, hh, 14, 1, true), chim, new THREE.Matrix4().makeTranslation(x, D0 + hh / 2, z));
    b.add(new THREE.CylinderGeometry(1.15, 1.1, 1.3, 14), soot, new THREE.Matrix4().makeTranslation(x, D0 + hh + 0.3, z));
  }
  house(b, -80, 100, Math.PI, 16, 10, 9.8, 7);
  // hills around the valley
  const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const hm = [lam("hillA", () => ({ color: "#78b257" })), lam("hillB", () => ({ color: "#6aa24e" })), lam("hillC", () => ({ color: "#8bbf63" }))];
  ([[-360, 250, 190, 52, 120], [140, 380, 240, 64, 140], [430, 150, 170, 48, 130], [-440, -130, 190, 44, 150], [-90, -390, 250, 58, 140],
    [320, -330, 210, 54, 130], [520, -60, 160, 40, 120], [-560, 60, 200, 46, 140]] as const).forEach(([x, z, sx, sy, sz], i) =>
    b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(x, D0 - 2, z), new THREE.Quaternion(), V(sx, sy, sz))));
  // trees: quays, gardens, valley, hilltops
  const trees = ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree-high-round", "tree"];
  for (const bank of [-1, 1]) for (let x = -130; x <= 130; x += 22) if (Math.abs(x) > 12) prop(b, kit, pick(trees), x + r() * 4, D0, bank * 33.6, 7 + r() * 2.5, r() * 6);
  for (let i = 0; i < 140; i++) {
    const x = (r() - 0.5) * 520, z = (r() < 0.5 ? -1 : 1) * (48 + r() * 220);
    if (inPark(x, z) || inMill(x, z) || inChurch(x, z) || Math.abs(x) < 16) continue;
    prop(b, kit, pick(trees), x, D0, z, 7 + r() * 4, r() * 6);
  }
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2, d = 230 + r() * 160;
    prop(b, kit, pick(["tree_cone", "tree_default", "tree_oak"]), Math.cos(a) * d * 1.3, D0, Math.sin(a) * d, 12 + r() * 6, r() * 6);
  }
  // quay furniture
  for (const bank of [-1, 1]) {
    for (let x = -126; x <= 126; x += 12) if (Math.abs(x) > 5) prop(b, kit, "lantern", x, D0, bank * 31.0, 2.8);
    prop(b, kit, "banner-red", 5.4, D0, bank * 31.6, 3.6, bank > 0 ? Math.PI : 0);
  }
  prop(b, kit, "stall-red", -14, D0, -34, 3.2);
  prop(b, kit, "stall-green", -21.5, D0, -34.4, 3.2, 0.1);
  // round 4: this cart sat blurred in shot 11's bottom-left corner (lens at 14, 10.5, -47) as a grey "mushroom"
  // (bed + handle + wheel); moved 3.5 m along the quay, out of that frame, still dressing the market
  prop(b, kit, "cart", 17.0, D0, -34.0, 2.2, 1.2);
  prop(b, kit, "stall-bench", 20, D0, -32.2, 1.0);
  prop(b, kit, "stall-green", 16, D0, 34, 3.2, Math.PI);
  prop(b, kit, "stall-red", 23.5, D0, 34.3, 3.2, Math.PI);
  prop(b, kit, "cart", -15, D0, 33.6, 2.2, 2.4);
  prop(b, kit, "windmill", 98, D0, 72, 16, -0.6);
  prop(b, kit, "canoe", -19, 0.02, 27.6, 0.7, 1.5);
  prop(b, kit, "canoe", 31, 0.02, -28.2, 0.7, -1.4);
  for (let i = 0; i < 14; i++) prop(b, kit, "lily_large", (r() - 0.5) * 120, 0.03, (r() < 0.5 ? -1 : 1) * (27.2 + r() * 2.2), 0.08, r() * 6);
  // park around the swing (near bank, x 50..92, z -96..-56)
  for (const [n, x, z, h] of [["tree_oak", 58, -66, 9.5], ["tree_fat", 84, -64, 8], ["tree_detailed", 54, -84, 9], ["tree_default", 88, -86, 9],
    ["tree_oak", 79, -95, 10], ["tree-high-round", 61, -94, 9], ["tree_default", 92, -73, 8.5]] as const) prop(b, kit, n, x, D0, z, h, x);
  for (let x = 50; x < 92; x += 3.2) prop(b, kit, "hedge", x, D0, -57, 1.5);
  for (const [x, z] of [[62, -76], [77, -71], [66, -82], [75, -80], [57, -73]]) prop(b, kit, pick(["plant_bushLarge", "plant_bushDetailed", "plant_bush"]), x, D0, z, 1.3);
  // flowers only (inked grass tufts read as green boxes), and none inside the swing's 4 m circle
  for (let i = 0; i < 26; i++) {
    const f = pick(["flower_redA", "flower_yellowA", "flower_purpleA"]), x = 56 + r() * 30, z = -60 - r() * 32;
    if (Math.hypot(x - 70, z + 75) > 4) prop(b, kit, f, x, D0, z, 0.5);
  }
  prop(b, kit, "stall-bench", 76.5, D0, -79.5, 1.0, Math.PI);
  prop(b, kit, "lantern", 64.5, D0, -71, 2.8);
  b.build(root);
  sight = [];
};


// ---------------- Anton episode: kampung fish pond (Tahap 3) ----------------
// One set, CAS look values untouched: painted textures, two-tone lam(), Kenney props recoloured,
// houses with 3D relief. Every script item is its own named Group with state (interactive, not
// decoration): ember biru, kartu kata, rakit bambu, amplop, sepatu kerja baru.
export const POND = { x0: -13, x1: 5, z0: -7, z1: 5, waterY: 0, bankY: 0.55, ditchZ: 8.8 };
export type PondItems = {
  ember: THREE.Group; rakit: THREE.Group; amplop: THREE.Group; sepatu: THREE.Group;
  kartuRakit: THREE.Group[]; kartuEmber: THREE.Group[]; kartuSelokan: THREE.Group[]; kartuTangan: THREE.Group;
};
const M4 = (x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(sx, sy, sz));
const mesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};
const cardTex = (word: string, wet = false) => ctex("card" + word + (wet ? "wet" : ""), 256, 160, (g) => {
  g.fillStyle = wet ? "#e8e2d2" : "#fffdf4"; g.fillRect(0, 0, 256, 160);
  g.fillStyle = "#2e6fb5"; g.fillRect(0, 0, 256, 34);
  g.fillStyle = "#ffffff"; g.font = "700 19px sans-serif"; g.textAlign = "center"; g.fillText("ENGLISH", 128, 24);
  g.fillStyle = wet ? "#7a7466" : "#22304a"; g.font = "800 44px sans-serif"; g.fillText(word, 128, 96);
  g.strokeStyle = wet ? "#b9b2a0" : "#c9d4e2"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(38, 122); g.lineTo(218, 122); g.moveTo(58, 140); g.lineTo(198, 140); g.stroke();
  if (wet) { g.fillStyle = "rgba(120,130,140,0.35)"; g.beginPath(); g.ellipse(70, 120, 62, 30, 0.4, 0, 7); g.fill(); }
});
export const makeCard = (word: string, wet = false) => {
  const g = new THREE.Group(); g.name = "kartu-" + word;
  const face = new THREE.MeshBasicMaterial({ map: cardTex(word, wet) }); // unlit face: readable (CAS sign rule)
  const back = lam("cardBack", () => ({ color: "#f2ead8" }));
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.27, 0.012), [back, back, back, back, face, back]);
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  g.userData = { item: "kartu", word, wet };
  return g;
};
const makeEmber = () => {
  const g = new THREE.Group(); g.name = "ember-biru"; g.userData = { item: "ember", state: "tegak" };
  const blue = lam("emberBlue", () => ({ color: "#1f6fd6", side: THREE.DoubleSide }));
  const blueD = lam("emberBlueD", () => ({ color: "#1859ad", side: THREE.DoubleSide }));
  mesh(g, new THREE.CylinderGeometry(0.35, 0.26, 0.54, 22, 1, true), blue, 0, 0.27, 0);
  const bot = mesh(g, new THREE.CircleGeometry(0.26, 22), blueD, 0, 0.012, 0); bot.rotation.x = -Math.PI / 2;
  const rim = mesh(g, new THREE.TorusGeometry(0.35, 0.032, 10, 28), blueD, 0, 0.54, 0); rim.rotation.x = Math.PI / 2;
  const handle = mesh(g, new THREE.TorusGeometry(0.34, 0.022, 8, 24, Math.PI), lam("emberHandle", () => ({ color: "#d8dde2" })), 0, 0.54, 0);
  handle.rotation.z = 0; handle.rotation.y = 0.5;
  mesh(g, new THREE.CylinderGeometry(0.315, 0.29, 0.07, 22, 1, true), lam("emberStripe", () => ({ color: "#ffffff", side: THREE.DoubleSide })), 0, 0.34, 0);
  return g;
};
const makeRakit = () => {
  const g = new THREE.Group(); g.name = "rakit-bambu"; g.userData = { item: "rakit" };
  const bamboo = lam("bamboo", () => ({ color: "#c8a85e" })), bambooD = lam("bambooD", () => ({ color: "#a8873f" }));
  for (let i = 0; i < 7; i++) {
    const c = mesh(g, new THREE.CylinderGeometry(0.085, 0.085, 2.5, 12), i % 2 ? bambooD : bamboo, 0, 0, -0.54 + i * 0.18);
    c.rotation.z = Math.PI / 2;
    for (const x of [-0.8, 0, 0.8]) { const ring = mesh(g, new THREE.TorusGeometry(0.088, 0.016, 8, 16), bambooD, x, 0, -0.54 + i * 0.18); ring.rotation.y = Math.PI / 2; }
  }
  for (const x of [-0.95, 0.95]) { const tie = mesh(g, new THREE.BoxGeometry(0.09, 0.05, 1.3), lam("rope", () => ({ color: "#7a5a38" })), x, 0.1, 0); tie.castShadow = true; }
  return g;
};
const makeAmplop = () => {
  const g = new THREE.Group(); g.name = "amplop-hasil"; g.userData = { item: "amplop" };
  const face = new THREE.MeshBasicMaterial({ map: ctex("amplop", 512, 340, (c) => {
    c.fillStyle = "#fdf6e3"; c.fillRect(0, 0, 512, 340);
    c.strokeStyle = "#c9b98a"; c.lineWidth = 6; c.strokeRect(10, 10, 492, 320);
    c.beginPath(); c.moveTo(10, 10); c.lineTo(256, 180); c.lineTo(502, 10); c.stroke();
    c.fillStyle = "#22304a"; c.font = "800 52px sans-serif"; c.textAlign = "center"; c.fillText("HASIL TES", 256, 262);
    c.fillStyle = "#c0353a"; c.beginPath(); c.arc(448, 272, 34, 0, 7); c.fill();
    c.fillStyle = "#ffffff"; c.font = "800 30px sans-serif"; c.fillText("✓", 448, 284);
  }) });
  const back = lam("amplopBack", () => ({ color: "#f2e6c8" }));
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.025), [back, back, back, back, face, back]);
  m.castShadow = true; g.add(m);
  return g;
};
const makeSepatu = () => {
  const g = new THREE.Group(); g.name = "sepatu-kerja-baru"; g.userData = { item: "sepatu" };
  const leather = lam("shoeLeather", () => ({ color: "#4a3220" })), sole = lam("shoeSole", () => ({ color: "#2b2118" })),
    lace = lam("shoeLace", () => ({ color: "#f2ead8" }));
  for (const s of [-1, 1]) {
    const shoe = new THREE.Group(); shoe.position.set(s * 0.17, 0, s * 0.05); shoe.rotation.y = s * 0.16; g.add(shoe);
    mesh(shoe, new THREE.BoxGeometry(0.24, 0.07, 0.62), sole, 0, 0.035, 0);
    const toe = mesh(shoe, new THREE.SphereGeometry(0.13, 16, 12), leather, 0, 0.09, 0.22); toe.scale.set(0.9, 0.55, 1.35);
    mesh(shoe, new THREE.BoxGeometry(0.22, 0.2, 0.34), leather, 0, 0.14, -0.1);
    mesh(shoe, new THREE.BoxGeometry(0.2, 0.1, 0.12), leather, 0, 0.24, -0.22);
    const opening = mesh(shoe, new THREE.CircleGeometry(0.085, 16), lam("shoeOpening", () => ({ color: "#241a12" })), 0, 0.245, -0.13);
    opening.rotation.x = -Math.PI / 2; opening.scale.set(1, 1.5, 1);
    for (let i = 0; i < 3; i++) { const l = mesh(shoe, new THREE.BoxGeometry(0.16, 0.018, 0.035), lace, 0, 0.2 + i * 0.028, 0.02 + i * 0.07); l.rotation.x = -0.35; }
  }
  return g;
};

export const buildPond = (root: THREE.Object3D, kit: Kit, rays: Ray[] = []): PondItems => {
  const b = new Batch(), r = rng(23);
  sight = rays;
  const grassM = lam("grassHD", () => ({ map: grassHD() }));
  const earthM = lam("pematangEarth", () => ({ color: "#8a6a44" }));
  const earthTop = lam("pematangTop", () => ({ map: grassHD() }));
  const bedM = lam("pondBed", () => ({ color: "#3d5a48" }));
  const cobbleM = lam("cobbleHD", () => ({ map: cobbleHD() }));
  const concreteM = lam("selokanConcrete", () => ({ map: stoneHD("selokanHD", ["#cfc8b8", "#c2baa8", "#d8d0be"], "#a39a86") }));
  const ditchWater = lam("selokanWater", () => ({ color: "#2c5f74" }));
  const quadUp = (x0: number, x1: number, z0: number, z1: number, y: number, u = 20, v = 20) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
    return g;
  };
  // ground + pond bed/walls
  b.add(quadUp(-160, 160, -120, 120, -0.04, 80, 60), grassM);
  b.add(quadUp(POND.x0, POND.x1, POND.z0, POND.z1, -0.85, 6, 4), bedM);
  // pematang banks (earth sides, grass top): south/north/west/east around the pond
  const bank = (x0: number, x1: number, z0: number, z1: number) => {
    b.add(boxGeo(V(x0, -0.1, z0), V(x1, POND.bankY, z1), 2), earthM);
    b.add(quadUp(x0, x1, z0, z1, POND.bankY + 0.012, (x1 - x0) / 3, (z1 - z0) / 3), earthTop);
  };
  bank(POND.x0 - 1.8, POND.x1 + 1.8, POND.z1, POND.z1 + 1.8);       // south (warga/ember side)
  bank(POND.x0 - 1.8, POND.x1 + 1.8, POND.z0 - 1.8, POND.z0);       // north
  bank(POND.x0 - 1.8, POND.x0, POND.z0, POND.z1);                   // west
  bank(POND.x1, POND.x1 + 1.8, POND.z0, POND.z1);                   // east
  // path between south pematang and selokan, then the ditch itself
  b.add(quadUp(-16, 12, POND.z1 + 1.8, 8.2, 0.03, 14, 1), cobbleM);
  b.add(boxGeo(V(-16, -0.35, 8.2), V(12, 0.06, 8.45), 2), concreteM);
  b.add(boxGeo(V(-16, -0.35, 9.15), V(12, 0.06, 9.4), 2), concreteM);
  b.add(quadUp(-16, 12, 8.45, 9.15, -0.08, 14, 0.5), ditchWater);
  b.add(quadUp(-16, 12, 9.4, 11.2, 0.02, 14, 1), grassM);
  // kampung houses behind (Pak Haji largest, left), fronts facing the pond/camera
  house(b, -11, -15.5, 0.06, 9, 7, 5.6, 0, 0);
  house(b, -0.5, -17, -0.04, 7, 6.5, 5.6, 1, 0);
  house(b, 8.5, -16, 0.03, 7, 6.5, 5.6, 4, 0);
  house(b, -20.5, -13.5, 0.22, 7, 6.5, 5.6, 2, 0);
  house(b, 16.5, -11, -0.35, 7, 6.5, 5.6, 6, 0);
  house(b, -24, -4, 0.9, 7, 6.5, 5.6, 3, 0);
  // hills far behind
  const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const hm = [lam("hillA", () => ({ color: "#78b257" })), lam("hillB", () => ({ color: "#6aa24e" }))];
  ([[-120, -150, 150, 42, 90], [60, -170, 180, 52, 100], [190, -90, 130, 38, 90], [-210, -60, 140, 36, 90]] as const)
    .forEach(([x, z, sx, sy, sz], i) => b.add(hill, hm[i % 2], M4(x, -2, z, 0, sx, sy, sz)));
  // bamboo fence along the north bank + gate posts
  const bambooM = lam("bambooFence", () => ({ color: "#b99a58" }));
  for (let x = -14.5; x <= 6.5; x += 1.05) if (Math.abs(x + 4) > 0.8)
    b.add(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 8), bambooM, M4(x, POND.bankY + 0.57, POND.z0 - 1.55));
  for (const y of [0.45, 0.95]) {
    const rail = new THREE.CylinderGeometry(0.035, 0.035, 21, 8); rail.rotateZ(Math.PI / 2);
    b.add(rail, bambooM, M4(-4, POND.bankY + y, POND.z0 - 1.55));
  }
  // trees / bushes / flowers / lantern (Kenney, recoloured in build.ts prop path)
  const trees = ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree-high-round", "tree"];
  for (const [x, z, h] of [[-17, -9, 8.5], [11, -9.5, 8], [14, -3, 7.5], [-18, 2, 8], [12.5, -1, 7], [-15.5, -17, 9], [13, -18, 9], [-6, -21, 8.5], [4, -22, 9]] as const)
    prop(b, kit, trees[Math.abs(Math.round(x + z)) % trees.length], x, 0, z, h, x * 1.7);
  for (const [x, z] of [[-15, 6.2], [7.6, 6.4], [-14.6, -8.2], [7.4, -8], [10.5, 8.9], [-13, 10.2]] as const)
    prop(b, kit, "plant_bushLarge", x, 0.1, z, 1.35, x);
  for (let i = 0; i < 22; i++) {
    const x = -14 + r() * 21, z = r() < 0.5 ? POND.z1 + 0.4 + r() * 1.1 : POND.z0 - 1.5 + r() * 1.1;
    prop(b, kit, ["flower_redA", "flower_yellowA", "flower_purpleA"][i % 3], x, POND.bankY, z, 0.42, r() * 6);
  }
  prop(b, kit, "lantern", 9.2, 0.03, 9.9, 2.7);
  prop(b, kit, "hedge", -16.5, 0, -11, 1.5, 0.4);
  prop(b, kit, "hedge", 12.5, 0, -13.5, 1.5, -0.3);
  // lily pads + fish backs + ripple rings on the pond
  for (const [x, z] of [[-11, -5], [-9.5, 3.5], [3.5, -5.5], [2.8, 3.8], [-12, 0.5]] as const)
    prop(b, kit, "lily_large", x, 0.03, z, 0.09, x * 2);
  const fishM = lam("fishOrange", () => ({ color: "#e87a2e" }));
  for (const [x, z, a] of [[-6, -3, 0.6], [-3.5, 3.2, -0.4], [1.5, -2.5, 1.1], [-8.5, 1.5, 0.2], [3.2, 0.8, -0.9]] as const) {
    const f = new THREE.SphereGeometry(0.16, 12, 8);
    b.add(f, fishM, new THREE.Matrix4().compose(V(x, -0.03, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(1.9, 0.55, 0.8)));
    const ring = new THREE.TorusGeometry(0.42, 0.018, 6, 28); ring.rotateX(Math.PI / 2);
    b.add(ring, lam("ripple", () => ({ color: "#dff4f8" })), M4(x, 0.025, z));
  }
  for (const [x, z, sc] of [[-26, -34, 9], [-8, -40, 11], [14, -36, 10], [30, -30, 8], [-38, -26, 8]] as const)
    prop(b, kit, "tree_large", x, 1.5, z, sc);
  // teras rumah Pak Haji + jemuran (kampung dressing, relevant to the house)
  const terasM = lam("terasRoof", () => ({ map: roofHD("#b8644f") }));
  b.add(boxGeo(V(-15.6, 3.1, -12.6), V(-6.4, 3.28, -10.2), 2), terasM);
  for (const px of [-15.2, -11, -6.8]) b.add(new THREE.CylinderGeometry(0.09, 0.09, 3.1, 10), bambooM, M4(px, 1.55, -10.45));
  b.add(boxGeo(V(-15.6, 0, -12.6), V(-6.4, 0.22, -10.2), 2), concreteM);
  for (const px of [2.5, 6.5]) b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), bambooM, M4(px, 1.15, -11.5));
  const line = new THREE.CylinderGeometry(0.015, 0.015, 4, 6); line.rotateZ(Math.PI / 2);
  b.add(line, lam("jemuranLine", () => ({ color: "#3a3a42" })), M4(4.5, 2.28, -11.5));
  ["#e8e2d2", "#3f6fb5", "#c25a3a", "#2e8b74"].forEach((col, i) =>
    b.add(boxGeo(V(2.9 + i * 0.95, 1.55, -11.53), V(3.6 + i * 0.95, 2.26, -11.47), 0), lam("jemuran" + col, () => ({ color: col }))));
  // papan nama kolam (unlit face, readable) on the north fence
  const signFace = new THREE.MeshBasicMaterial({ map: ctex("kolamSign", 640, 220, (g) => {
    g.fillStyle = "#7a4a28"; g.fillRect(0, 0, 640, 220);
    g.strokeStyle = "#f2e3b3"; g.lineWidth = 10; g.strokeRect(14, 14, 612, 192);
    g.fillStyle = "#fdf6e3"; g.font = "800 60px sans-serif"; g.textAlign = "center";
    g.fillText("KOLAM PAK HAJI", 320, 138);
  }) });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.9, 0.08),
    [lam("signEdge", () => ({ color: "#5b3a20" })), lam("signEdge", () => ({ color: "#5b3a20" })),
     lam("signEdge", () => ({ color: "#5b3a20" })), lam("signEdge", () => ({ color: "#5b3a20" })), signFace,
     lam("signEdge", () => ({ color: "#5b3a20" }))]);
  sign.position.set(-4, POND.bankY + 1.25, POND.z0 - 1.45); sign.castShadow = true; root.add(sign);
  b.build(root);
  sight = [];

  // ---- interactive script items (separate groups, posed per variant in world.ts) ----
  const ember = makeEmber(); ember.position.set(1.6, POND.bankY, 5.9); root.add(ember);
  const rakit = makeRakit(); rakit.position.set(-0.7, 0.05, 2.5); rakit.rotation.y = 0.18; root.add(rakit);
  const words = ["SHIP", "WATER", "WORK", "SEA", "CAPTAIN", "ANCHOR", "ENGINE", "SAFETY", "MORNING"];
  const kartuRakit = words.slice(0, 6).map((w, i) => {
    const c = makeCard(w); c.position.set(-0.75 + (i % 3) * 0.62, 0.16, -0.28 + Math.floor(i / 3) * 0.5);
    c.rotation.set(-Math.PI / 2 + 0.22, 0, (i - 2) * 0.14); rakit.add(c); return c;
  });
  const kartuEmber = words.map((w, i) => {
    const c = makeCard(w); const a = (i / words.length) * Math.PI * 2;
    c.position.set(Math.cos(a) * 0.13, 0.62, Math.sin(a) * 0.13);
    c.rotation.set(-0.5, -a + Math.PI / 2, 0.15); ember.add(c); return c;
  });
  const kartuSelokan = words.map((w, i) => {
    const c = makeCard(w, true);
    c.position.set(-1.6 + i * 0.55 + (i % 3) * 0.12, -0.02, POND.ditchZ + (i % 2 ? 0.14 : -0.14));
    c.rotation.set(-Math.PI / 2 + 0.12, 0, i * 0.7); c.visible = false; root.add(c); return c;
  });
  const kartuTangan = makeCard("SHIP"); root.add(kartuTangan);
  const amplop = makeAmplop(); amplop.visible = false; root.add(amplop);
  const sepatu = makeSepatu(); sepatu.visible = false; root.add(sepatu);
  return { ember, rakit, amplop, sepatu, kartuRakit, kartuEmber, kartuSelokan, kartuTangan };
};

// ================= Dontol2 sets + item skrip (Tahap 3, code-drawn seluruhnya) =================
// Tiap item daftar properti = grup 3D terpisah grounded; item buka/tutup punya
// bagian bergerak terpisah berpivot di engsel sebenarnya (buku, laptop, pintu).
type G2 = THREE.Group;
export const d2Mat = (c: string, tex?: THREE.Texture) => lam("d2" + c + (tex ? tex.uuid : ""), () => {
  if (tex) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  // Gate3-v9: tekstur HD sudah berwarna; mengalikannya dengan warna solid
  // penuh membuat paving/atap/meja kuning-cokelat rata (GATE3-v8). Tint
  // dilonggarkan 72% ke putih: hue item tetap, gradasi painterly terbaca.
  const col = tex ? "#" + new THREE.Color(c).lerp(new THREE.Color("#ffffff"), 0.72).getHexString() : c;
  return { color: col, ...(tex ? { map: tex } : {}) };
});
/** teks muat lebar: kecilkan font sampai muat (tidak kepotong kanan) */
const fitFont = (g: CanvasRenderingContext2D, text: string, maxW: number, px: number, weight = 700) => {
  let size = px;
  g.font = `${weight} ${size}px sans-serif`;
  while (g.measureText(text).width > maxW && size > 18) { size -= 2; g.font = `${weight} ${size}px sans-serif`; }
  return size;
};
export const d2Mesh = (p: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
};
export const d2Box = (p: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, c: string, ry = 0, tex?: THREE.Texture) => {
  const m = d2Mesh(p, new THREE.BoxGeometry(w, h, d), d2Mat(c, tex), x, y, z); m.rotation.y = ry; return m;
};
export const d2Cyl = (p: THREE.Object3D, r0: number, r1: number, h: number, x: number, y: number, z: number, c: string, seg = 18) =>
  d2Mesh(p, new THREE.CylinderGeometry(r0, r1, h, seg), d2Mat(c), x, y, z);
export const d2Sph = (p: THREE.Object3D, r: number, x: number, y: number, z: number, c: string, sy = 1, tex?: THREE.Texture) => {
  const m = d2Mesh(p, new THREE.SphereGeometry(r, 20, 14), d2Mat(c, tex), x, y, z); m.scale.y = sy; return m;
};
/** bayangan kontak di permukaan penopang (grounding) */
export const d2Blob = (p: THREE.Object3D, x: number, y: number, z: number, w: number, d = w * 0.55) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24),
    new THREE.MeshBasicMaterial({ color: "#241c38", transparent: true, opacity: 0.26, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.012, z); m.scale.set(w, d, 1); m.layers.set(NOINK); p.add(m);
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24),
    new THREE.MeshBasicMaterial({ color: "#1c1530", transparent: true, opacity: 0.22, depthWrite: false }));
  core.rotation.x = -Math.PI / 2; core.position.set(x, y + 0.016, z); core.scale.set(w * 0.62, d * 0.62, 1); core.layers.set(NOINK); p.add(core);
};
export const d2Canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** muka bertuliskan terbaca (unlit, NOINK) di bidang XY menghadap +z */
export const d2Face = (p: THREE.Object3D, w: number, h: number, tex: THREE.Texture, x = 0, y = 0, z = 0, dim = 1) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(dim, dim, dim) }));
  m.position.set(x, y, z); m.layers.set(NOINK); p.add(m); return m;
};

/** karpet berpola: border + belah ketupat, bukan bidang polos raksasa */
export const d2RugTex = (base: string, accent: string) => d2Canvas(1024, 640, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = accent; g.lineWidth = 26; g.strokeRect(30, 30, 964, 580);
  g.lineWidth = 8; g.strokeRect(78, 78, 868, 484);
  g.fillStyle = accent;
  for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 6; rx++) {
    // Gate3-v9: ukuran/geser/alpha tiap belah ketupat bervariasi (hand-woven,
    // bukan repetisi mekanis persis sama)
    const jx = ((rx * 37 + ry * 53) % 17) - 8, jy = ((rx * 29 + ry * 41) % 13) - 6;
    const sc = 0.82 + ((rx * 7 + ry * 11) % 5) * 0.09;
    const cx = 150 + rx * 145 + jx, cy = 150 + ry * 170 + jy;
    g.beginPath(); g.moveTo(cx, cy - 52 * sc); g.lineTo(cx + 62 * sc, cy); g.lineTo(cx, cy + 52 * sc); g.lineTo(cx - 62 * sc, cy); g.closePath();
    g.globalAlpha = 0.34 + ((rx + ry * 2) % 4) * 0.09; g.fill(); g.globalAlpha = 1;
    g.beginPath(); g.arc(cx, cy, 10 + ((rx * 3 + ry) % 4) * 2, 0, 7); g.fill();
  }
  for (let i = 0; i < 22; i++) { // blotch aus memecah bidang karpet
    const x = (i * 197) % 1024, y = (i * 311) % 640, rad = 60 + (i % 5) * 34;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, i % 2 ? "rgba(255,246,220,0.10)" : "rgba(40,30,20,0.10)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"; g.fillRect((i * 173) % 1024, (i * 271) % 640, 7, 3); }
});
/** dekor dinding belakang: poster + jam + kalender. Gate3-v5: SATU jam + SATU
 *  kalender per ruangan (parts), kalender November hanya 1-30. */
export const d2WallDecor = (p: THREE.Object3D, x: number, y: number, z: number, accent = "#2e6b7a",
  parts: { poster?: boolean; clock?: boolean; cal?: boolean } = {}) => {
  const show = { poster: true, clock: true, cal: true, ...parts };
  const poster = d2Canvas(512, 640, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 640);
    g.fillStyle = accent; g.fillRect(0, 0, 512, 130);
    g.fillStyle = "#fff"; g.font = "700 62px sans-serif"; g.textAlign = "center"; g.fillText("INFO", 256, 88);
    g.fillStyle = "#3a8c5a"; g.fillRect(70, 430, 90, 140); g.fillStyle = "#2e6b9a"; g.fillRect(200, 350, 90, 220);
    g.fillStyle = "#e8a13a"; g.fillRect(330, 270, 90, 300);
    g.strokeStyle = "#2a2438"; g.lineWidth = 6; g.beginPath(); g.moveTo(50, 570); g.lineTo(462, 570); g.stroke();
  });
  if (show.poster) { d2Box(p, 0.72, 0.92, 0.05, x, y, z, "#7a4f33"); d2Face(p, 0.64, 0.84, poster, x, y, z + 0.03); }
  const clock = d2Canvas(256, 256, (g) => {
    g.fillStyle = "#fdfaf0"; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill();
    g.strokeStyle = "#2a2438"; g.lineWidth = 12; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = 7; g.beginPath();
      g.moveTo(128 + 88 * Math.cos(a), 128 + 88 * Math.sin(a)); g.lineTo(128 + 104 * Math.cos(a), 128 + 104 * Math.sin(a)); g.stroke(); }
    g.lineWidth = 11; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(178, 152); g.stroke();
  });
  if (show.clock) { const cm = d2Face(p, 0.52, 0.52, clock, x + 0.95, y + 0.22, z + 0.03); cm.material.transparent = true; }
  const cal = d2Canvas(384, 512, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 384, 512);
    g.fillStyle = "#b03a2e"; g.fillRect(0, 0, 384, 96);
    g.fillStyle = "#fff"; g.font = "700 54px sans-serif"; g.textAlign = "center"; g.fillText("NOVEMBER", 192, 66);
    g.fillStyle = "#2a2438"; g.font = "600 40px sans-serif";
    // November = 30 hari: sel sesudah 30 kosong (Gate3-v5: sampai 35)
    for (let d = 1; d <= 30; d++) { const i = d - 1; g.fillText(String(d), 42 + (i % 7) * 50, 168 + Math.floor(i / 7) * 68); }
    g.strokeStyle = "#d8cbb0"; g.lineWidth = 3;
    for (let r = 0; r < 5; r++) { g.beginPath(); g.moveTo(24, 188 + r * 68); g.lineTo(360, 188 + r * 68); g.stroke(); }
  });
  if (show.cal) { d2Box(p, 0.56, 0.74, 0.04, x - 0.85, y - 0.05, z, "#7a4f33"); d2Face(p, 0.5, 0.68, cal, x - 0.85, y - 0.05, z + 0.025); }
};
/** kolam cahaya lampu di lantai/meja: gradien hangat terbaca dari sumber terlihat */
export const d2LightPool = (p: THREE.Object3D, x: number, y: number, z: number, r = 1.5) => {
  const tex = d2Canvas(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,214,150,0.55)"); gr.addColorStop(0.55, "rgba(255,190,120,0.25)"); gr.addColorStop(1, "rgba(255,180,110,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.015, z); m.scale.y = 0.72; m.layers.set(NOINK); p.add(m);
  return m;
};
// ---- kulit ruang interior: lantai kontak, dinding belakang+samping, plafon, skirting, cornice ----
export const d2Room = (p: G2, wall: string, floor: string, w = 12, d = 9, h = 3.15, floorTex?: THREE.Texture, accent = "#7a8c62") => {
  const fl = d2Box(p, w, 0.12, d, 0, -0.06, 0, floor, 0, floorTex ?? rep(planksHD(), w / 2, d / 2)); fl.castShadow = false;
  const shadeC = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
  const back = d2Box(p, w, h, 0.18, 0, h / 2, -d / 2, "#ffffff", 0, rep(plasterHD(wall), w / 3.2, h / 3.2)); back.castShadow = false; // dinding plaster painterly gradasi (Gate3-v9)
  for (const sx of [-1, 1]) {
    const side = d2Box(p, 0.18, h, d, sx * w / 2, h / 2, 0, "#ffffff", 0, rep(plasterHD(shadeC(wall, 0.82)), d / 3.2, h / 3.2)); side.castShadow = false;
    // dinding samping terbaca sebagai bidang kedalaman: wainscot, rel, pilaster sudut + tengah
    d2Box(p, 0.1, 1.05, d, sx * (w / 2 - 0.14), 0.52, 0, shadeC(accent, 0.85));
    d2Box(p, 0.12, 0.1, d, sx * (w / 2 - 0.14), 1.1, 0, "#e8dcc2");
    d2Box(p, 0.12, 0.16, d, sx * (w / 2 - 0.14), h - 0.08, 0, "#e8dcc2"); // cornice samping
    for (const pz of [-d / 2 + 0.3, -d / 6, d / 3])
      d2Box(p, 0.3, h, 0.3, sx * (w / 2 - 0.18), h / 2, pz, shadeC(wall, 0.66)); // pilaster: sudut + ritme kedalaman
  }
  // karpet tengah: lapisan lantai yang memisahkan foreground dari dinding belakang
  const rug = d2Box(p, w * 0.46, 0.012, d * 0.38, 0, 0.006, -d * 0.06, "#ffffff", 0, d2RugTex(shadeC(accent, 1.05), "#e8dcc2")); rug.castShadow = false;
  d2Box(p, w, 1.05, 0.06, 0, 0.52, -d / 2 + 0.12, accent); // wainscot belakang
  d2Box(p, w, 0.09, 0.08, 0, 1.09, -d / 2 + 0.12, "#e8dcc2");
  for (const px of [-w / 2 + 0.35, -w / 4, w / 4, w / 2 - 0.35]) d2Box(p, 0.3, h, 0.24, px, h / 2, -d / 2 + 0.15, shadeC(wall, 0.8)); // pilaster sudut + ritme belakang
  d2Box(p, w, 0.22, 0.06, 0, 0.11, -d / 2 + 0.16, "#8a7a66");
  d2Box(p, w, 0.16, 0.24, 0, h - 0.08, -d / 2 + 0.1, "#e8dcc2");
  const ceil = d2Box(p, w, 0.14, d, 0, h + 0.07, 0, "#ffffff", 0, rep(plasterHD("#f2e4c8"), w / 3.2, d / 3.2)); ceil.castShadow = false;
  // balok plafon menempel dinding ke dinding + header depan (tidak melayang)
  for (const bz of [-d / 3, 0, d / 3]) { const bm = d2Box(p, w, 0.2, 0.22, 0, h - 0.1, bz, "#a8724a", 0, rep(beamHD(), w / 3, 0.35)); bm.castShadow = false; }
  const hdr = d2Box(p, w, 0.24, 0.22, 0, h - 0.12, d / 2 - 0.4, "#a8724a", 0, beamHD()); hdr.castShadow = false;
};
export const d2Window = (p: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, pane = "#bfe0f2", ry = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "jendela"; p.add(grp);
  const kind = pane === "#2a3a66" ? "night" : (pane === "#ffd9a0" || pane === "#ffc98a") ? "golden" : "day";
  const tex = d2Canvas(512, 384, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 384);
    if (kind === "night") { gr.addColorStop(0, "#1e2a4a"); gr.addColorStop(1, "#3a4a72"); }
    else if (kind === "golden") { gr.addColorStop(0, "#c4848e"); gr.addColorStop(0.55, "#f7ae78"); gr.addColorStop(1, "#ffd08a"); }
    else { gr.addColorStop(0, "#5a8fd0"); gr.addColorStop(0.6, "#93bede"); gr.addColorStop(1, "#bcd8ec"); }
    g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    if (kind === "golden") { const sg = g.createRadialGradient(150, 320, 8, 150, 320, 190);
      sg.addColorStop(0, "rgba(255,214,150,0.75)"); sg.addColorStop(1, "rgba(255,200,130,0)");
      g.fillStyle = sg; g.fillRect(0, 0, 512, 384); }
    if (kind === "night") { g.fillStyle = "#f2ead8"; for (let i = 0; i < 40; i++) g.fillRect((i * 137) % 512, (i * 89) % 240, 3, 3); }
    g.fillStyle = kind === "night" ? "#141e36" : kind === "golden" ? "#7a4a52" : "#7a9a72";
    g.beginPath(); g.moveTo(0, 384); g.lineTo(0, 320); g.lineTo(120, 285); g.lineTo(260, 325); g.lineTo(390, 290); g.lineTo(512, 330); g.lineTo(512, 384); g.fill();
  });
  // reveal: kusen dalam berketebalan, bukan bidang datar
  const frameC = kind === "night" ? "#3a4258" : "#d8cbb0", frameC2 = kind === "night" ? "#4a546e" : "#f2ead8";
  d2Box(grp, w + 0.24, h + 0.24, 0.22, 0, 0, -0.08, frameC);
  d2Box(grp, w + 0.1, h + 0.1, 0.1, 0, 0, 0.0, frameC2);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: kind === "golden" ? new THREE.Color(1.3, 1.12, 0.92) : new THREE.Color(1, 1, 1) })); // pane senja HDR: bloom sumber terlihat
  gl.position.z = 0.04; gl.layers.set(NOINK); grp.add(gl);
  d2Box(grp, 0.07, h, 0.07, 0, 0, 0.06, frameC2);
  d2Box(grp, w, 0.07, 0.07, 0, 0, 0.06, frameC2);
  d2Box(grp, w + 0.34, 0.09, 0.3, 0, -h / 2 - 0.12, 0.08, frameC); // sill relief
  d2Box(grp, w + 0.34, 0.12, 0.26, 0, h / 2 + 0.14, 0.06, frameC); // hood relief
  return grp;
};
/** pintu orang 2,1 m: kusen tetap + daun terpisah berpivot di engsel kiri, angle 0=tutup */
export const d2Door = (p: THREE.Object3D, x: number, z: number, ry: number, c = "#7a4f33", angle = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; grp.name = "pintu"; p.add(grp);
  d2Box(grp, 1.06, 2.1, 0.14, 0, 1.05, -0.04, "#e8dcc2"); // kusen/reveal setinggi daun: bbox pintu = 2,1 m persis
  const hinge = new THREE.Group(); hinge.position.set(-0.46, 0, 0.03); hinge.rotation.y = -angle; hinge.name = "daun-pintu"; grp.add(hinge);
  d2Box(hinge, 0.92, 2.1, 0.08, 0.46, 1.05, 0, c, 0, planksHD());
  d2Box(hinge, 0.62, 0.78, 0.04, 0.46, 1.52, 0.06, "#8a5f3d");
  d2Box(hinge, 0.62, 0.68, 0.04, 0.46, 0.55, 0.06, "#8a5f3d");
  d2Sph(hinge, 0.05, 0.82, 1.03, 0.1, "#e8c45a"); // gagang
  d2Box(grp, 1.2, 0.09, 0.34, 0, 0.045, 0.14, "#b8a888"); // step
  return grp;
};
export const d2LampHang = (p: THREE.Object3D, x: number, z: number, yTop = 3.15, c = "#2e6b7a", withLight = true, drop = 0.42) => {
  // drop = panjang kabel dari plafon; interior lampu/malam memakai drop
  // panjang supaya kap+bohlam MASUK frame sebagai sumber cahaya terlihat
  // (Gate3-v6 temuan 5: lampu lama di atas frame, cahaya tanpa sumber).
  const grp = new THREE.Group(); grp.name = "lampu-gantung"; p.add(grp);
  d2Cyl(grp, 0.015, 0.015, drop, x, yTop - drop / 2, z, "#2a2438", 6);
  const shadeM = d2Mesh(grp, new THREE.ConeGeometry(0.25, 0.23, 20, 1, true),
    lam("d2shade" + c, () => ({ color: c, side: THREE.DoubleSide })), x, yTop - drop - 0.11, z);
  shadeM.castShadow = false;
  const bulb = d2Sph(grp, 0.06, x, yTop - drop - 0.21, z, "#ffe9b0");
  bulb.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.35, 1.35) }); // HDR > threshold bloom 1,0 (Gate3-v9)
  bulb.layers.set(NOINK); bulb.castShadow = false;
  if (withLight) { const pt = new THREE.PointLight("#ffd9a0", 26, 11, 1.7); pt.position.set(x, yTop - drop - 0.26, z); grp.add(pt); }
  return grp;
};
export const d2Chair = (p: THREE.Object3D, x: number, z: number, ry: number, c = "#5a6f8c", y = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "kursi"; p.add(grp);
  d2Box(grp, 0.52, 0.07, 0.5, 0, 0.45, 0, c);
  d2Box(grp, 0.46, 0.05, 0.44, 0, 0.5, 0.01, "#e8dcc2"); // bantalan duduk
  for (const sx of [-0.23, 0.23]) d2Box(grp, 0.06, 0.62, 0.06, sx, 0.76, -0.24, c); // tiang sandaran
  d2Box(grp, 0.52, 0.14, 0.06, 0, 1.0, -0.24, c); // slat atas
  d2Box(grp, 0.52, 0.11, 0.06, 0, 0.78, -0.24, c); // slat tengah (celah terbaca)
  for (const sx of [-0.22, 0.22]) for (const sz of [-0.2, 0.2]) d2Cyl(grp, 0.025, 0.025, 0.45, sx, 0.225, sz, "#2a2a34", 8);
  d2Blob(p, x, y, z, 0.65);
  return grp;
};
export const d2Table = (p: THREE.Object3D, w: number, d: number, x: number, z: number, c = "#a8724a", h = 0.78) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.name = "meja"; p.add(grp);
  d2Box(grp, w, 0.08, d, 0, h - 0.04, 0, c, 0, rep(planksHD(), Math.max(0.4, w / 2), Math.max(0.3, d / 2)));
  d2Box(grp, w - 0.15, 0.1, d - 0.15, 0, h - 0.13, 0, "#7a4f33");
  // apron kayu depan/belakang (Gate3-v8 temuan 4): betis figur duduk di
  // belakang meja tidak lagi terbaca kaki hantu lurus menembus bidang meja;
  // torso + sandaran kursi yang terbaca = duduk. Meja kecil apron lebih pendek.
  const apronH = Math.min(0.16, h * 0.22);
  for (const sz of [-1, 1]) d2Box(grp, w - 0.18, apronH, 0.045, 0, h - 0.1 - apronH / 2, sz * (d / 2 - 0.1), "#7a4f33", 0, rep(planksHD(), Math.max(0.4, w / 2), 0.22));
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    d2Box(grp, 0.09, h - 0.08, 0.09, sx * (w / 2 - 0.12), (h - 0.08) / 2, sz * (d / 2 - 0.12), "#6b452a");
  d2Blob(p, x, 0, z, w * 1.05, d * 1.1);
  return grp;
};
export const d2Bench = (p: THREE.Object3D, x: number, z: number, ry = 0, w = 1.9, seatH = 0.45) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; grp.name = "bangku"; p.add(grp);
  d2Box(grp, w, 0.09, 0.48, 0, seatH, 0, "#8a5f3d", 0, rep(planksHD(), w / 2, 0.3));
  d2Box(grp, w, 0.42, 0.07, 0, seatH + 0.33, -0.22, "#7a4f33", 0, rep(planksHD(), w / 2, 0.25));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) d2Box(grp, 0.09, seatH + 0.01, 0.09, sx * (w / 2 - 0.14), (seatH + 0.01) / 2, sz * 0.17, "#6b452a"); // v16: 4 kaki tiang, betis+sepatu duduk terlihat di antara kaki bangku
  d2Box(grp, w - 0.28, 0.05, 0.06, 0, 0.16, -0.17, "#7a4f33"); // palang belakang saja, tidak menutup sepatu
  d2Blob(p, x, 0, z, w * 1.05, 0.7);
  return grp;
};
export const d2Plant = (p: THREE.Object3D, x: number, z: number, s = 1, y = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.scale.setScalar(s); p.add(grp);
  d2Cyl(grp, 0.24, 0.17, 0.36, 0, 0.18, 0, "#a8725a", 16);
  d2Cyl(grp, 0.26, 0.26, 0.07, 0, 0.38, 0, "#c06a44", 16);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, tilt = 0.55 + (i % 3) * 0.22;
    const leaf = d2Sph(grp, 0.3, Math.cos(a) * 0.26, 0.78 + (i % 3) * 0.12, Math.sin(a) * 0.26, i % 2 ? "#3f8f3c" : "#62ae4c", 1.55, leafHD());
    leaf.scale.x = 0.34; leaf.scale.z = 0.5;
    leaf.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    const stem = d2Cyl(grp, 0.014, 0.02, 0.5, Math.cos(a) * 0.13, 0.55, Math.sin(a) * 0.13, "#2e6b34", 6);
    stem.rotation.set(Math.sin(a) * tilt * 0.7, 0, -Math.cos(a) * tilt * 0.7);
  }
  d2Blob(p, x, y, z, 0.6 * s);
  return grp;
};
export const d2Tree = (p: THREE.Object3D, x: number, z: number, s = 1) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.scale.setScalar(s); p.add(grp);
  const trunk = d2Cyl(grp, 0.15, 0.26, 2.3, 0, 1.15, 0, "#7a4f33", 10); trunk.rotation.z = 0.04;
  for (const [bx, by, bz, rz] of [[-0.55, 2.35, 0.1, 0.7], [0.55, 2.45, -0.1, -0.65], [0.1, 2.6, 0.35, -0.3]] as const) {
    const br = d2Cyl(grp, 0.05, 0.09, 1.15, bx, by, bz, "#7a4f33", 8); br.rotation.z = rz;
  }
  const lobes: [number, number, number, number, string][] = [
    [0, 3.35, 0, 1.15, "#4a9142"], [-1.0, 2.8, 0.25, 0.82, "#62ae4c"], [1.0, 2.9, -0.2, 0.8, "#56a447"],
    [-0.55, 3.7, -0.3, 0.72, "#69b545"], [0.6, 3.75, 0.3, 0.7, "#3f8f3c"], [0, 2.65, 0.55, 0.66, "#55a243"],
    [-1.25, 3.3, -0.35, 0.58, "#4c9a37"], [1.3, 3.35, 0.3, 0.56, "#62ae4c"],
  ];
  for (const [lx, ly, lz, lr, lc] of lobes) { const m = d2Sph(grp, lr, lx, ly, lz, lc, 0.82, leafHD()); m.scale.x = 1.12; }
  // gumpalan daun kecil di permukaan kanopi: siluet tidak blob mulus (Gate3-v9)
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2, rr2 = 0.95 + (i % 3) * 0.28;
    const m = d2Sph(grp, 0.3 + (i % 4) * 0.07, Math.cos(a) * rr2, 3.05 + (i % 5) * 0.24, Math.sin(a) * rr2 * 0.7,
      i % 2 ? "#69b545" : "#478a38", 0.8, leafHD());
    m.scale.x = 1.15;
  }
  d2Blob(p, x, 0, z, 2.6 * s);
  return grp;
};

// ---- layar presentasi: grafik terbaca persis naskah ----
export const d2ScreenTex = (mode: "380" | "810") => d2Canvas(1280, 800, (g) => {
  // Gate3-v5: jarak baris label batang >= 68px untuk font 54 (sebelumnya 32-48px
  // untuk font 58-62 = tumpang tindih); label batas dalam kotak utuh di ATAS
  // garis putus-putus, garis tidak menembus kotak/teks.
  g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 1280, 800);
  g.strokeStyle = "#2a2438"; g.lineWidth = 10; g.strokeRect(12, 12, 1256, 776);
  g.textAlign = "center"; g.fillStyle = "#2a2438";
  fitFont(g, "Agen Sukamaju", 1100, 98); g.fillText("Agen Sukamaju", 640, 112);
  g.font = "700 62px sans-serif"; g.fillText("September-November", 640, 188);
  const base = 730, scale = 0.52; // 850 paket = y288, 750 = y340, 430 = y506, 380 = y532
  const yOf = (v: number) => base - v * scale;
  const bx = 300, bw = 360, bcx = bx + bw / 2;
  g.strokeStyle = "#e2d6bc"; g.lineWidth = 3;
  for (const v of [250, 500]) { g.beginPath(); g.moveTo(140, yOf(v)); g.lineTo(1140, yOf(v)); g.stroke(); }
  const segLabel = (code: string, val: string, yTop: number, yBot: number) => {
    const cy = (yTop + yBot) / 2; // dua baris simetris di tengah segmen, jarak 68
    g.fillStyle = "#ffffff";
    fitFont(g, code, bw - 24, 66); g.fillText(code, bcx, cy - 16);
    fitFont(g, val, bw - 24, 72); g.fillText(val, bcx, cy + 62);
  };
  if (mode === "380") {
    g.fillStyle = "#3a8c5a"; g.fillRect(bx, yOf(380), bw, 380 * scale);
    segLabel("AGN-SKM-02", "380 paket", yOf(380), base);
  } else {
    // Gate3-v13: urutan naskah 01 lalu 02 = dua batang berdampingan
    // kiri->kanan (bukan tumpuk 02 di atas 01), total 810 di atasnya.
    const bw2 = 300, bx1 = 190, bx2 = 560;
    g.fillStyle = "#2e6b9a"; g.fillRect(bx1, yOf(430), bw2, 430 * scale);
    g.fillStyle = "#3a8c5a"; g.fillRect(bx2, yOf(380), bw2, 380 * scale);
    const seg2 = (code: string, val: string, cx: number, yTop: number) => {
      const cy = (yTop + base) / 2; g.fillStyle = "#ffffff";
      fitFont(g, code, bw2 - 18, 60); g.fillText(code, cx, cy - 14);
      fitFont(g, val, bw2 - 18, 66); g.fillText(val, cx, cy + 60);
    };
    seg2("AGN-SKM-01", "430 paket", bx1 + bw2 / 2, yOf(430));
    seg2("AGN-SKM-02", "380 paket", bx2 + bw2 / 2, yOf(380));
    g.fillStyle = "#2a2438"; g.font = "700 88px sans-serif";
    g.fillText("total 810 paket", 525, yOf(560)); // total di atas dua batang
    g.strokeStyle = "#2a2438"; g.lineWidth = 5; g.beginPath();
    g.moveTo(bx1 + bw2 / 2, yOf(430) - 18); g.lineTo(bx1 + bw2 / 2, yOf(545));
    g.lineTo(bx2 + bw2 / 2, yOf(545)); g.lineTo(bx2 + bw2 / 2, yOf(380) - 18); g.stroke(); // kurung penjumlahan
  }
  // garis batas: putus-putus berhenti sebelum kotak label; kotak utuh di atas garis
  const ly = yOf(750), boxX = 680, boxW = 500, boxH = 78, boxY = ly - boxH - 12;
  g.strokeStyle = "#b03a2e"; g.lineWidth = 8; g.setLineDash([26, 18]);
  g.beginPath(); g.moveTo(140, ly); g.lineTo(boxX - 14, ly); g.stroke();
  g.beginPath(); g.moveTo(boxX + boxW + 6, ly); g.lineTo(1200, ly); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#fdfaf0"; g.fillRect(boxX, boxY, boxW, boxH);
  g.strokeStyle = "#b03a2e"; g.lineWidth = 4; g.strokeRect(boxX, boxY, boxW, boxH);
  g.fillStyle = "#b03a2e"; fitFont(g, "batas sewa 750 paket", boxW - 28, 58);
  g.fillText("batas sewa 750 paket", boxX + boxW / 2, boxY + boxH / 2 + 21);
  g.strokeStyle = "#2a2438"; g.lineWidth = 6; g.beginPath(); g.moveTo(140, base); g.lineTo(1140, base); g.stroke();
});
export const d2Screen = (p: THREE.Object3D, mode: "380" | "810" | "blank", x: number, y: number, z: number, w = 3.0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.name = "layar-presentasi"; p.add(grp);
  d2Box(grp, w + 0.16, w * 0.625 + 0.16, 0.09, 0, 0, -0.05, "#2a2438");
  const muka = mode === "blank" ? d2Box(grp, w, w * 0.625, 0.02, 0, 0, 0.005, "#eef2f4") : d2Face(grp, w, w * 0.625, d2ScreenTex(mode), 0, 0, 0.005); muka.name = "layar-muka";
  d2Cyl(grp, 0.035, 0.035, 0.5, 0, -w * 0.3125 - 0.3, -0.05, "#2a2438", 8);
  return grp;
};

// ---- laptop artikulasi: alas+keyboard tetap, tutup/layar berpivot di engsel belakang ----
export const d2LaptopTex = (lines: string[]) => d2Canvas(1024, 640, (g) => {
  g.fillStyle = "#eef4fb"; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = "#2e6b9a"; g.fillRect(0, 0, 1024, 96);
  g.fillStyle = "#ffffff"; g.textAlign = "left";
  fitFont(g, "Data Pengiriman Agen", 950, 78); g.fillText("Data Pengiriman Agen", 36, 74);
  lines.forEach((l, i) => {
    const yy = 205 + i * 215;
    g.fillStyle = i % 2 ? "#dcebf7" : "#ffffff"; g.fillRect(24, yy - 82, 976, 192);
    g.strokeStyle = "#9ab8d4"; g.lineWidth = 4; g.strokeRect(24, yy - 82, 976, 192);
    const parts = l.split("|");
    g.fillStyle = "#2a2438"; fitFont(g, parts[0], 930, 116); g.fillText(parts[0], 48, yy);
    if (parts[1]) { g.fillStyle = "#b03a2e"; fitFont(g, parts[1], 930, 116); g.fillText(parts[1], 48, yy + 100); } // Gate3-v17: font layar naik, skala laptop turun
  });
});
export const d2Laptop = (p: THREE.Object3D, x: number, y: number, z: number, ry: number, lidAngle: number, lines: string[] | null, name = "laptop") => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = name; p.add(grp);
  d2Box(grp, 0.38, 0.04, 0.26, 0, 0.02, 0, "#3a3f4a"); d2Box(grp, 0.385, 0.012, 0.265, 0, 0.006, 0, "#596274"); // v16 alas bervolume + tepi terang
  d2Box(grp, 0.32, 0.008, 0.17, 0, 0.028, -0.02, "#2a2e38"); // keyboard
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++)
    d2Box(grp, 0.026, 0.006, 0.026, -0.105 + i * 0.03, 0.033, -0.07 + r * 0.045, "#5a6274");
  d2Box(grp, 0.1, 0.006, 0.06, 0, 0.027, 0.07, "#4a5164"); // trackpad
  const hinge = new THREE.Group(); hinge.position.set(0, 0.025, -0.125); hinge.rotation.x = Math.PI / 2 - lidAngle; hinge.name = "tutup-laptop"; grp.add(hinge); // 0=tutup, 1,85=terbuka
  d2Box(hinge, 0.38, 0.26, 0.034, 0, 0.13, -0.017, "#3a3f4a"); d2Cyl(hinge, 0.045, 0.045, 0.012, 0, 0.14, -0.038, "#c9d4dc", 20).rotation.x = Math.PI / 2; // logo tutup: laptop tertutup terbaca bervolume
  if (lines) d2Face(hinge, 0.345, 0.225, d2LaptopTex(lines), 0, 0.13, 0.002);
  else d2Box(hinge, 0.345, 0.225, 0.005, 0, 0.13, 0.002, "#1d2738");
  d2Blob(p, x, y, z, 0.42, 0.3);
  return grp;
};

// ---- buku artikulasi: sampul belakang tetap, sampul depan+halaman berpivot di punggung ----
export const d2BookTex = (title: string, lines: string[]) => d2Canvas(640, 800, (g) => {
  g.fillStyle = "#f0e2c4"; g.fillRect(0, 0, 640, 800);
  g.strokeStyle = "#b8a888"; g.lineWidth = 4;
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(48, 250 + i * 62); g.lineTo(592, 250 + i * 62); g.stroke(); }
  g.fillStyle = "#2a2438"; g.textAlign = "left";
  title.split("\n").forEach((l, i) => { fitFont(g, l, 515, 100); g.fillText(l, 44, 128 + i * 104); });
  g.fillStyle = "#b03a2e";
  lines.forEach((l, i) => { fitFont(g, l, 515, 94); g.fillText(l, 44, 360 + i * 108); }); // Gate3-v17: teks halaman bermargin kanan, tangan tepi tidak menutup kata
});
export const d2Book = (p: THREE.Object3D, x: number, y: number, z: number, ry: number, openAngle: number,
  o: { w?: number; cover?: string; title?: string; lines?: string[]; name?: string; leftTitle?: string; leftLines?: string[]; tilt?: number } = {}) => {
  const w = o.w ?? 0.17, h = w * 1.42, cover = o.cover ?? "#8c5a2b";
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = o.name ?? "buku"; p.add(grp);
  if (o.tilt) { // buku di stand miring menghadap kamera: halaman terbaca penuh, bukan foreshortened rata meja (Gate3-v8 temuan 3)
    grp.rotation.x = o.tilt;
    const stand = d2Box(p, w * 1.7, 0.03, h * 0.72, x, y - 0.015, z - 0.02, "#6b452a"); stand.rotation.x = o.tilt;
    for (const sx of [-1, 1]) d2Box(p, 0.035, Math.sin(o.tilt) * h * 0.4, 0.035, x + sx * w * 0.72, y + Math.sin(o.tilt) * h * 0.14, z - Math.cos(o.tilt) * h * 0.4, "#6b452a"); // tiang stand pendek di belakang halaman: ujungnya tidak menembus teks (Gate3-v12)
    // bibir penahan tepat di tepi BAWAH buku miring (Gate3-v10: dulu y+0,012
    // = batang cokelat melintang menutupi halaman di frame 52/69)
    d2Box(p, w * 1.7, 0.03, 0.035, x, y - Math.sin(o.tilt) * h * 0.5 + 0.008, z + Math.cos(o.tilt) * h * 0.52, "#6b452a");
  }
  if (openAngle >= 0.3) {
    // Gate3-v5: SATU buku terbuka — sampul bawah utuh membentang di bawah DUA
    // halaman + punggung tengah menyambung, bukan dua buku terpisah di meja.
    d2Box(grp, w * 2 + 0.03, 0.018, h + 0.02, 0, 0.009, 0, cover);
    d2Box(grp, w * 2 - 0.02, 0.026, h - 0.02, 0, 0.024, 0, "#e8d9b8"); // blok halaman menyambung
    d2Box(grp, 0.03, 0.04, h, 0, 0.03, 0, cover); // punggung tengah di antara halaman
  }
  d2Box(grp, w, 0.025, h, w / 2, 0.013, 0, cover); // sampul belakang + halaman kanan
  d2Box(grp, w - 0.03, 0.03, h - 0.03, w / 2, 0.028, 0, "#e8d9b8");
  if (o.title && openAngle >= 0.3) {
    const face = d2Face(grp, w - 0.04, h - 0.04, d2BookTex(o.title, o.lines ?? []), w / 2, 0.045, 0, 0.86);
    face.rotation.x = -Math.PI / 2;
  }
  const hinge = new THREE.Group(); hinge.position.set(0, 0.03, 0);
  // terbuka penuh: halaman kiri hampir rata sebidang halaman kanan (angkat 7° saja,
  // bukan 24° yang membuatnya terbaca buku kedua terpisah)
  hinge.rotation.z = openAngle >= 0.3 ? -0.12 : -(Math.PI - openAngle);
  hinge.name = "sampul-depan-buku"; grp.add(hinge); // 0=tertutup, 2,72=terbuka
  d2Box(hinge, w, 0.02, h, -w / 2, 0.01, 0, cover);
  d2Box(hinge, w - 0.03, 0.018, h - 0.03, -w / 2, 0.024, 0, "#e8d9b8");
  if (openAngle >= 0.3) { // halaman kiri selalu ada: isi bila diberi, bergaris kosong bila halaman fokus di kanan
    const lf = d2Face(hinge, w - 0.04, h - 0.04,
      d2BookTex(o.leftTitle ?? "", o.leftLines ?? []), -w / 2, 0.036, 0, 0.86);
    lf.rotation.x = -Math.PI / 2; // tegak sama arah halaman kanan (Gate3-v4: terbalik)
  }
  if (openAngle < 0.3 && o.title) { // tertutup: sampul + judul di muka atas buku (Gate3-v13: face engsel terbaca kosong di 13/15)
    const topTex = d2Canvas(512, 720, (g) => {
      g.fillStyle = cover; g.fillRect(0, 0, 512, 720);
      g.strokeStyle = "#f2e3b3"; g.lineWidth = 8; g.strokeRect(28, 28, 456, 664);
      g.fillStyle = "#fdfaf0"; g.textAlign = "center";
      o.title!.split("\n").forEach((l, i) => { fitFont(g, l, 420, 84); g.fillText(l, 256, 320 + i * 96); });
    });
    const tf = d2Face(grp, w - 0.02, h - 0.02, topTex, w / 2, 0.052, 0);
    tf.rotation.x = -Math.PI / 2;
    const covTex = d2Canvas(512, 720, (g) => {
      g.fillStyle = cover; g.fillRect(0, 0, 512, 720);
      g.strokeStyle = "#f2e3b3"; g.lineWidth = 8; g.strokeRect(28, 28, 456, 664);
      g.fillStyle = "#fdfaf0"; g.textAlign = "center";
      o.title!.split("\n").forEach((l, i) => { fitFont(g, l, 420, 84); g.fillText(l, 256, 320 + i * 96); });
    });
    const cf = d2Face(hinge, w - 0.02, h - 0.02, covTex, -w / 2, 0.036, 0);
    cf.rotation.x = -Math.PI / 2;
  }
  d2Box(grp, 0.035, 0.05, h, 0, 0.025, 0, cover); // punggung buku
  d2Blob(p, x + w / 3, y, z, w * 2.1, h * 1.1);
  return grp;
};
/** buku dipegang di dada menghadap kamera: terbuka = dua halaman terbaca, tertutup = sampul+judul.
 *  Pusat grup = pusat buku; tangan pemegang dipasang di sudut bawah kiri/kanan buku. */
export const d2HeldBook = (p: THREE.Object3D, x: number, y: number, z: number,
  o: { w?: number; cover?: string; title?: string; lines?: string[]; open?: boolean; name?: string; rightTitle?: string; rightLines?: string[] } = {}) => {
  const w = o.w ?? 0.17, h = w * 1.42, cover = o.cover ?? "#8c5a2b";
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.x = -0.14; grp.name = o.name ?? "buku-di-tangan"; p.add(grp);
  if (o.open === false) {
    d2Box(grp, w, h, 0.03, 0, 0, 0, cover);
    const tex = d2Canvas(512, 720, (g) => {
      g.fillStyle = cover; g.fillRect(0, 0, 512, 720);
      g.strokeStyle = "#f2e3b3"; g.lineWidth = 8; g.strokeRect(28, 28, 456, 664);
      g.fillStyle = "#fdfaf0"; g.textAlign = "center";
      (o.title ?? "Catatan").split("\n").forEach((l, i) => { fitFont(g, l, 380, 84); g.fillText(l, 256, 300 + i * 96); });
      g.fillStyle = "#f2e3b3"; (o.lines ?? []).forEach((l, i) => { fitFont(g, l, 355, 56); g.fillText(l, 256, 520 + i * 76); }); // Gate3-v17: kode sampul bermargin, tidak terbaca AGN-SKM-017 (74)
    });
    d2Face(grp, w - 0.012, h - 0.012, tex, 0, 0, 0.017, 0.9);
  } else {
    d2Box(grp, w * 2 + 0.02, h + 0.015, 0.018, 0, 0, -0.014, cover);
    const page = (side: number, title: string, lines: string[]) => {
      const pg = new THREE.Group(); pg.position.set(side * w / 2, 0, 0); pg.rotation.y = -side * 0.16; grp.add(pg);
      d2Box(pg, w, h, 0.012, 0, 0, 0, "#e8d9b8");
      d2Face(pg, w - 0.014, h - 0.014, d2BookTex(title, lines), 0, 0, 0.008, 0.86);
    };
    page(-1, o.title ?? "Catatan", o.lines ?? []);
    page(1, o.rightTitle ?? "", o.rightLines ?? []); // Gate3-v14: halaman kanan bergaris kosong bila tak diberi isi, bukan duplikat kiri
    d2Box(grp, 0.016, h, 0.03, 0, 0, -0.004, cover); // punggung tengah
  }
  return grp;
};
export const d2Pen = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0.6, c = "#2a3a8c", name = "pulpen", s = 1) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.scale.setScalar(s); grp.name = name; p.add(grp);
  const b = d2Cyl(grp, 0.0075, 0.0075, 0.11, 0, 0.014, 0, c, 10); b.rotation.z = Math.PI / 2; // Gate3-v13: pulpen ramping dia 0,015 m di tangan kartu, bukan bongkahan menutup teks
  const tip = d2Mesh(grp, new THREE.ConeGeometry(0.0075, 0.03, 10), d2Mat("#f2e3b3"), 0.068, 0.014, 0); tip.rotation.z = -Math.PI / 2; // ujung di x +0,083
  d2Box(grp, 0.04, 0.006, 0.012, -0.035, 0.024, 0, "#e8c45a"); // klip
  return grp;
};
export const d2Pencil = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0.6) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "pensil-pendek"; p.add(grp);
  const b = d2Cyl(grp, 0.011, 0.011, 0.115, 0, 0.016, 0, "#f2c230", 10); b.rotation.z = Math.PI / 2; d2Cyl(grp, 0.012, 0.012, 0.025, -0.068, 0.016, 0, "#e86a8a", 10).rotation.z = Math.PI / 2; // v16 pensil kuning tebal + penghapus pink terbaca di meja kecil
  const tip = d2Mesh(grp, new THREE.ConeGeometry(0.008, 0.022, 10), d2Mat("#e8cfa4"), 0.052, 0.01, 0); tip.rotation.z = -Math.PI / 2;
  const lead = d2Mesh(grp, new THREE.ConeGeometry(0.0035, 0.012, 8), d2Mat("#2a2438"), 0.066, 0.01, 0); lead.rotation.z = -Math.PI / 2; // ujung di x +0,072
  return grp;
};
/** ponsel tegak menghadap kamera, layar pesan terbaca */
export const d2Phone = (p: THREE.Object3D, x: number, y: number, z: number, ry: number, title: string, lines: string[]) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.set(-0.1, ry, 0); grp.name = "ponsel"; p.add(grp);
  d2Box(grp, 0.088, 0.18, 0.012, 0, 0, 0, "#1d1b26");
  const tex = d2Canvas(512, 1024, (g) => {
    g.fillStyle = "#e8f0e2"; g.fillRect(0, 0, 512, 1024);
    g.fillStyle = "#2e7a5a"; g.fillRect(0, 0, 512, 118);
    g.fillStyle = "#fff"; g.textAlign = "left"; fitFont(g, title, 440, 60); g.fillText(title, 36, 80);
    lines.forEach((l, i) => {
      const yy = 240 + i * 116;
      g.fillStyle = i === 0 ? "#d8ecd2" : "#ffffff"; g.beginPath(); g.roundRect(24, yy - 78, 464, 104, 22); g.fill();
      g.fillStyle = "#2a2438"; fitFont(g, l, 415, 92); g.fillText(l, 40, yy); // Gate3-v17: font pesan besar rapat, terbaca di wide 4/23
    });
    g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(24, 918, 464, 84, 40); g.fill();
    g.strokeStyle = "#9ab8a4"; g.lineWidth = 4; g.beginPath(); g.roundRect(24, 918, 464, 84, 40); g.stroke();
    g.fillStyle = "#5a6a72"; fitFont(g, "Ketik pesan...", 330, 54, 600); g.fillText("Ketik pesan...", 52, 976);
  });
  d2Face(grp, 0.08, 0.17, tex, 0, 0, 0.007);
  return grp;
};

/** tangan 3D di titik kontak item (Gate3-v10 akar kontak hilang): ink-dot
 *  tangan di bidang kartu SELALU di belakang item 3D (item dipasang +5 cm ke
 *  kamera dari kartu), jadi genggaman/press tertutup itemnya sendiri.
 *  Dot kulit bertepi ink ini dipasang DI permukaan item, segaris ray kamera
 *  dengan ujung lengan kartu (handTo), sehingga kontak terbaca. */
export const d2HandDot = (p: THREE.Object3D, x: number, y: number, z: number, skin: string, ry = 0, r = 0.021) => { // Gate3-v17: genggaman kecil di tepi item, tidak menutup teks buku/layar
  // Gate3-v12: tangan menggenggam proporsional tangan kartu (dia ~0,048 m):
  // rim ink di belakang, telapak kulit menonjol, 3 jari melintasi muka
  // genggaman + ibu jari di sisi. Dulu bola kecil terpisah dari lengan.
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "tangan-kontak"; p.add(grp);
  const rim = d2Sph(grp, r, 0, 0, -0.006, "#241a2e"); rim.scale.z = 0.5;
  const palm = d2Sph(grp, r * 0.8, 0, 0, 0.006, skin); palm.scale.z = 0.55;
  for (let i = -1; i <= 1; i++) { // jari menggenggam melintasi item
    const f = d2Cyl(grp, r * 0.3, r * 0.3, r * 1.25, i * r * 0.52, -r * 0.1, r * 0.62, skin, 8);
    f.rotation.z = Math.PI / 2 - 0.35;
    const fr = d2Cyl(grp, r * 0.36, r * 0.36, r * 1.3, i * r * 0.52, -r * 0.1, r * 0.5, "#241a2e", 8);
    fr.rotation.z = Math.PI / 2 - 0.35;
  }
  const thumb = d2Sph(grp, r * 0.42, r * 0.78, r * 0.35, r * 0.45, skin); thumb.scale.z = 0.6;
  return grp;
};
/** satu segmen lengan kontak 3D setebal lengan kartu (ink dia 0,054 m,
 *  sleeve menonjol ke arah kamera supaya warna baju terbaca, bukan batang
 *  ink ungu-hitam): menipis ke pergelangan, cuff kulit di ujung. */
const armSegment = (grp: THREE.Group, a: THREE.Vector3, b: THREE.Vector3,
  sleeve: string, skin: string, camDir: THREE.Vector3, r0: number, r1: number, cuff = false) => {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const ink = d2Mesh(grp, new THREE.CylinderGeometry(r1, r0, len, 14), d2Mat("#241a2e"), mid.x, mid.y, mid.z);
  ink.quaternion.copy(q);
  const sl = d2Mesh(grp, new THREE.CylinderGeometry(r1 * 0.8, r0 * 0.8, len * 0.99, 14), d2Mat(sleeve),
    mid.x + camDir.x * r0 * 0.34, mid.y + camDir.y * r0 * 0.34, mid.z + camDir.z * r0 * 0.34);
  sl.quaternion.copy(q);
  if (cuff) { // pergelangan kulit 18% terakhir segmen bawah
    const w0 = a.clone().lerp(b, 0.82), wm = w0.clone().lerp(b, 0.5);
    const wc = d2Mesh(grp, new THREE.CylinderGeometry(r1 * 0.78, r1 * 0.86, len * 0.18, 12), d2Mat(skin),
      wm.x + camDir.x * r1 * 0.3, wm.y + camDir.y * r1 * 0.3, wm.z + camDir.z * r1 * 0.3);
    wc.quaternion.copy(q);
  }
};
/** lengan kontak DUA segmen bahu -> siku tekuk -> tangan menggenggam item
 *  (Gate3-v12 redesign sistemik): siku berdot sleeve, ketebalan sama lengan
 *  kartu, warna sleeve karakter, tangan berjari di titik kontak. */
export const d2ContactArm = (p: THREE.Object3D, shoulder: [number, number, number],
  elbow: [number, number, number], hand: [number, number, number],
  sleeve: string, skin: string, camPos: [number, number, number]) => {
  const S = new THREE.Vector3(...shoulder), E = new THREE.Vector3(...elbow), H = new THREE.Vector3(...hand);
  const camDir = new THREE.Vector3(...camPos).sub(H).normalize();
  const grp = new THREE.Group(); grp.name = "lengan-kontak"; p.add(grp);
  armSegment(grp, S, E, sleeve, skin, camDir, 0.03, 0.026); // lengan atas
  const er = d2Sph(grp, 0.028, E.x, E.y, E.z, "#241a2e"); er.scale.z = 0.7; // siku ink
  const es = d2Sph(grp, 0.022, E.x + camDir.x * 0.01, E.y + camDir.y * 0.01, E.z + camDir.z * 0.01, sleeve); es.scale.z = 0.7;
  armSegment(grp, E, H, sleeve, skin, camDir, 0.025, 0.02, true); // lengan bawah + pergelangan kulit
  d2HandDot(grp, H.x + camDir.x * 0.014, H.y + camDir.y * 0.014, H.z + camDir.z * 0.014, skin,
    Math.atan2(camDir.x, camDir.z));
  return grp;
};
/** kompat: satu segmen (dipakai bila bahu tidak diketahui) */
export const d2Forearm = (p: THREE.Object3D, from: [number, number, number], to: [number, number, number], sleeve: string, skin: string) =>
  d2ContactArm(p, from, [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 0.06, (from[2] + to[2]) / 2], to, sleeve, skin,
    [to[0], to[1] + 0.4, to[2] + 2]);

// ---- kampung: rumah+teras, pagar pembatas 1,08 m, karung padi ----
export const d2House = (p: THREE.Object3D, x: number, z: number, o: { wall?: string; roof?: string; doorAngle?: number; winPane?: string } = {}) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.name = "rumah"; p.add(grp);
  const wall = o.wall ?? "#f2dfba";
  d2Box(grp, 9, 3.3, 0.3, 0, 1.65, 0, "#ffffff", 0, rep(plasterHD(wall), 2.8, 1.05)); // fasad plaster painterly gradasi (Gate3-v9)
  d2Box(grp, 9, 0.5, 0.34, 0, 0.72, 0.02, "#c9a87a"); // band bawah fasad
  d2Box(grp, 9.4, 0.4, 0.6, 0, 0.2, 0.1, "#8a7a66"); // plinth
  const roof = d2Box(grp, 10, 0.16, 3.4, 0, 3.85, 0.7, o.roof ?? "#a85a4a", 0, roofHD(o.roof ?? "#a85a4a"));
  roof.rotation.x = 0.32;
  const roof2 = d2Box(grp, 10, 0.16, 2.6, 0, 4.15, -0.9, o.roof ?? "#a85a4a", 0, roofHD(o.roof ?? "#a85a4a"));
  roof2.rotation.x = -0.32;
  d2Box(grp, 9.6, 0.18, 0.4, 0, 3.32, 0.25, "#e8dcc2"); // cornice
  // teras: lantai + tiang + atap teras
  d2Box(grp, 9, 0.14, 2.2, 0, 0.07, 1.25, "#c9b896", 0, rep(stoneHD(), 2.2, 0.6));
  for (const px of [-4.2, -1.4, 1.4, 4.2]) { d2Cyl(grp, 0.09, 0.11, 2.7, px, 1.35, 2.2, "#7a4f33", 10); d2Blob(grp, px, 0.14, 2.2, 0.45); }
  const proof = d2Box(grp, 9.6, 0.12, 2.9, 0, 2.95, 1.35, o.roof ?? "#a85a4a", 0, rep(roofHD(o.roof ?? "#a85a4a"), 2.4, 0.8));
  proof.rotation.x = 0.18;
  d2Door(grp, -2.6, 0.18, 0, "#5e7a4a", o.doorAngle ?? 0);
  d2Window(grp, 0.6, 1.95, 0.18, 1.7, 1.3, o.winPane ?? "#ffd9a0");
  d2Window(grp, 3.2, 1.95, 0.18, 1.7, 1.3, o.winPane ?? "#ffd9a0");
  // Gate3-v13 day/depth: daun jendela + kotak bunga + dinding samping
  // kembali (volume rumah, bukan fasad blob datar)
  for (const wx of [0.6, 3.2]) {
    for (const sx of [-1, 1]) d2Box(grp, 0.34, 1.34, 0.06, wx + sx * 1.06, 1.95, 0.2, "#5e7a4a", 0, rep(planksHD(), 0.2, 0.7));
    d2Box(grp, 1.9, 0.2, 0.3, wx, 1.18, 0.32, "#a8725a");
    for (let i = 0; i < 5; i++) d2Sph(grp, 0.09, wx - 0.7 + i * 0.35, 1.34, 0.34, ["#e86a8a", "#f2c230", "#ffffff"][i % 3], 0.8);
  }
  const sideWall = d2Box(grp, 0.24, 3.3, 3.2, 4.55, 1.65, -1.5, "#ffffff", 0, rep(plasterHD(wall), 1.1, 1.05)); sideWall.castShadow = false;
  d2Plant(grp, -4.0, 1.9, 0.95, 0.14); d2Plant(grp, 4.05, 1.9, 0.85, 0.14);
  return grp;
};
/** pagar pembatas orang: rel atas 1,08 m, tiang 1,12 m (referensi skala Gate 3) */
export const d2Fence = (p: THREE.Object3D, x0: number, x1: number, z: number, gap?: [number, number]) => {
  const grp = new THREE.Group(); grp.name = "pagar"; p.add(grp);
  for (let x = x0; x <= x1; x += 0.55) {
    if (gap && x > gap[0] && x < gap[1]) continue;
    d2Cyl(grp, 0.04, 0.045, 1.12, x, 0.56, z, "#c8a85e", 8);
  }
  const rail = d2Cyl(grp, 0.035, 0.035, x1 - x0, (x0 + x1) / 2, 1.08, z, "#a8873f", 8); rail.rotation.z = Math.PI / 2;
  const rail2 = d2Cyl(grp, 0.03, 0.03, x1 - x0, (x0 + x1) / 2, 0.55, z, "#a8873f", 8); rail2.rotation.z = Math.PI / 2;
  return grp;
};
export const d2Sack = (p: THREE.Object3D, x: number, y: number, z: number, s = 1, c = "#d9c49a", name = "karung-padi") => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.scale.setScalar(s); grp.name = name; p.add(grp);
  // badan karung: pipih lebar, dasar rata, bahu menyempit ke ikatan (bukan vas)
  const body = d2Sph(grp, 0.36, 0, 0.32, 0, c, 1.02); body.scale.x = 1.18; body.scale.z = 0.72;
  d2Cyl(grp, 0.34, 0.38, 0.1, 0, 0.05, 0, c, 18).scale.z = 0.72; // dasar rata menempel tanah
  const neck = d2Cyl(grp, 0.1, 0.2, 0.18, 0, 0.68, 0, c, 14); neck.scale.z = 0.75;
  const fold = d2Sph(grp, 0.13, 0.05, 0.8, 0, c, 0.62); fold.scale.x = 1.25; fold.rotation.z = -0.35; // lipatan mulut karung
  const tie = d2Mesh(grp, new THREE.TorusGeometry(0.12, 0.028, 8, 18), d2Mat("#8c5a2b"), 0, 0.63, 0);
  tie.rotation.x = Math.PI / 2; tie.scale.y = 0.78;
  for (const sx of [-0.33, 0.33]) { // Gate3-v20: jahitan di luar muka stempel (x+-0,28) di permukaan badan; x+-0,2 lama memotong huruf B/S BERAS (5/17/18/51/72)
    const seam = d2Box(grp, 0.025, 0.52, 0.02, sx, 0.34, 0.17, "#a8875e"); seam.rotation.z = sx > 0 ? -0.1 : 0.1;
  }
  const tex = d2Canvas(512, 256, (g) => {
    g.fillStyle = c; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#b03a2e"; g.lineWidth = 10; g.strokeRect(26, 26, 460, 204);
    g.fillStyle = "#b03a2e"; g.font = "700 104px sans-serif"; g.textAlign = "center"; // Gate3-v17: BERAS/PADI bermargin stempel
    g.fillText(name.includes("beras") ? "BERAS" : "PADI", 256, 140);
    g.font = "700 52px sans-serif"; g.fillText(name.includes("beras") ? "5 kg" : "panen", 256, 198);
  });
  const stamp = d2Face(grp, 0.56, 0.28, tex, 0, 0.36, 0.27); stamp.rotation.x = -0.06;
  d2Blob(p, x, y, z, 0.85 * s);
  return grp;
};
export const d2Ground = (p: THREE.Object3D, kind: "kampung" | "halaman") => {
  // cobble tile = 8 m: repeat per meter nyata, sett kecil, tiling jauh berkurang
  const g1 = d2Box(p, 30, 0.12, 20, 0, -0.06, 2, kind === "kampung" ? "#d8cbb2" : "#d3c6ac", 0, rep(cobbleHD(), 30 / 8, 20 / 8));
  g1.castShadow = false;
  const g2 = d2Box(p, 30, 0.1, 7, 0, -0.04, 10.5, "#7ab648", 0, rep(grassHD(), 8, 2)); g2.castShadow = false;
  const g3 = d2Box(p, 30, 0.1, 6, 0, -0.04, -8, "#6aab4f", 0, rep(grassHD(), 8, 1.6)); g3.castShadow = false;
  // jalur tanah tengah memecah bidang cobble + lapisan foreground
  const path = d2Box(p, 2.2, 0.024, 13, 0.4, -0.002, 0.5, "#c2a87e", 0, rep(stoneHD(), 0.6, 3.2)); path.castShadow = false;
  // Gate3-v9: petak tanah/rumput tidak beraturan di atas paving memecah
  // repetisi cobble + lapisan nilai foreground-tengah (depth)
  const patches: [number, number, number, number, string][] = [
    [-3.4, 1.8, 2.6, 1.5, "#8fae56"], [3.6, 0.6, 2.2, 1.3, "#a8b06a"], [-2.2, -2.6, 1.9, 1.1, "#b49a72"],
    [2.8, -3.1, 2.4, 1.2, "#93a95c"], [-4.6, -0.8, 1.7, 2.2, "#9db464"], [4.9, 2.4, 1.8, 1.4, "#bfa87c"],
  ];
  for (const [px, pz, pw, pd, pc] of patches) {
    const m = d2Sph(p, 0.5, px, -0.015, pz, pc, 0.05, grassHD());
    m.scale.x = pw; m.scale.z = pd; m.castShadow = false;
  }
};

// ---- meja makan: piring+sendok per orang, nasi+lauk tengah ----
export const d2PlateSet = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0, withSpoon = true) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "piring-sendok"; p.add(grp);
  d2Cyl(grp, 0.17, 0.12, 0.035, 0, 0.018, 0, "#e8f0f2", 22);
  d2Cyl(grp, 0.115, 0.115, 0.012, 0, 0.038, 0, "#ffffff", 22);
  d2Sph(grp, 0.08, -0.03, 0.055, 0, "#fdfaf0", 0.55); // nasi gunung di piring
  const ayam = d2Sph(grp, 0.055, 0.085, 0.055, 0.045, "#a85a2e", 0.7); ayam.scale.x = 1.35; // potong ayam
  d2Cyl(grp, 0.012, 0.012, 0.07, 0.15, 0.06, 0.045, "#f2ead8", 8).rotation.z = 1.2; // tulang ayam
  d2Box(grp, 0.07, 0.03, 0.05, 0.05, 0.05, -0.085, "#d9a441"); // tempe
  d2Sph(grp, 0.032, -0.1, 0.045, 0.075, "#c0392b", 0.55); // sambal
  // sendok TERGELETAK rata menyamping di kiri piring (Gate3-v12: sumbu-z
  // lama terproyeksi tegak melayang di samping piring/under buku)
  const spoon = new THREE.Group(); spoon.position.set(-0.26, 0.014, 0.07); spoon.rotation.y = 1.32; spoon.name = "sendok-di-samping-piring"; if (withSpoon) grp.add(spoon);
  const hd = d2Cyl(spoon, 0.011, 0.011, 0.19, 0, 0, 0.045, "#c9d4dc", 8); hd.rotation.x = Math.PI / 2;
  const bowl = d2Sph(spoon, 0.042, 0, 0.008, -0.075, "#c9d4dc", 0.35); bowl.scale.x = 0.75;
  d2Blob(p, x, y, z, 0.5, 0.42);
  return grp;
};
export const d2FoodCenter = (p: THREE.Object3D, x: number, y: number, z: number) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.name = "nasi-lauk-tengah"; p.add(grp);
  d2Cyl(grp, 0.26, 0.19, 0.14, -0.3, 0.07, 0, "#2e6b9a", 22); // bakul nasi
  d2Sph(grp, 0.23, -0.3, 0.155, 0, "#fdfaf0", 0.55);
  d2Cyl(grp, 0.3, 0.2, 0.07, 0.38, 0.035, 0.1, "#e8f0f2", 22); // piring lauk
  for (const [ax, az] of [[0.26, 0.02], [0.42, 0.16], [0.52, 0.0]] as const) {
    const a = d2Sph(grp, 0.085, ax, 0.1, az, "#a85a2e", 0.7); a.scale.x = 1.35; // potong ayam
    d2Cyl(grp, 0.014, 0.014, 0.09, ax + 0.1, 0.11, az, "#f2ead8", 8).rotation.z = 1.2;
  }
  for (const [tx, tz] of [[0.3, 0.22], [0.48, 0.24]] as const) d2Box(grp, 0.1, 0.04, 0.07, tx, 0.09, tz, "#d9a441"); // tempe
  d2Cyl(grp, 0.09, 0.07, 0.05, 0.62, 0.025, 0.28, "#e8f0f2", 18);
  d2Sph(grp, 0.07, 0.62, 0.055, 0.28, "#c0392b", 0.5); // mangkuk sambal
  d2Cyl(grp, 0.2, 0.14, 0.12, 0.05, 0.06, -0.38, "#c0392b", 20); // mangkuk sayur
  d2Cyl(grp, 0.17, 0.17, 0.02, 0.05, 0.12, -0.38, "#7ab648", 20);
  d2Blob(p, x, y, z, 1.5, 0.9);
  return grp;
};
export const d2TeaGlass = (p: THREE.Object3D, x: number, y: number, z: number) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.name = "gelas-teh"; p.add(grp);
  const glass = d2Cyl(grp, 0.062, 0.05, 0.16, 0, 0.08, 0, "#cfe3f2", 20);
  glass.material = lam("d2glass", () => ({ color: "#cfe3f2", transparent: true, opacity: 0.45 }));
  d2Cyl(grp, 0.057, 0.047, 0.12, 0, 0.065, 0, "#a85a1e", 20); // teh amber terbaca
  d2Cyl(grp, 0.06, 0.06, 0.014, 0, 0.128, 0, "#d98a3a", 20); // permukaan teh
  const rim = d2Mesh(grp, new THREE.TorusGeometry(0.062, 0.008, 8, 24), d2Mat("#e8f4fa"), 0, 0.16, 0);
  rim.rotation.x = Math.PI / 2;
  d2Cyl(grp, 0.1, 0.078, 0.016, 0, 0.008, 0, "#e8f0f2", 22); // alas
  const spoon = d2Cyl(grp, 0.009, 0.009, 0.15, 0.04, 0.12, 0.02, "#c9d4dc", 8); spoon.rotation.z = 0.5;
  d2Blob(p, x, y, z, 0.3);
  return grp;
};

// ---- agen pengiriman: rak paket, paket berlabel, label, papan tarif ----
export const d2Package = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1, label: string | null = "SUKAMAJU", variant = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.scale.setScalar(s); grp.name = "paket"; p.add(grp);
  const card = ["#c49a68", "#b8895a", "#d4ae7e", "#a87f52"][variant % 4];
  const tape = ["#e8dcc2", "#b03a2e", "#2e6b9a", "#3a8c5a"][variant % 4];
  d2Box(grp, 0.44, 0.32, 0.34, 0, 0.16, 0, card, 0, rep(planksHD(), 0.25, 0.2));
  d2Box(grp, 0.46, 0.045, 0.36, 0, 0.335, 0, "#a87f52"); // tutup atas
  d2Box(grp, 0.07, 0.34, 0.36, 0, 0.17, 0, tape); // lakban tengah beda warna per paket
  if (label) {
    const tex = d2Canvas(512, 320, (g) => {
      g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 320);
      g.strokeStyle = "#b03a2e"; g.lineWidth = 10; g.strokeRect(12, 12, 488, 296);
      g.fillStyle = "#b03a2e"; g.font = "700 64px sans-serif"; g.textAlign = "center";
      g.fillText(label, 256, 120);
      g.fillStyle = "#2a2438"; g.font = "600 44px sans-serif";
      g.fillText("AGN-SKM-02", 256, 205);
      for (let i = 0; i < 14; i++) g.fillRect(70 + i * 27, 240, i % 3 ? 10 : 18, 52); // barcode
    });
    d2Face(grp, 0.3, 0.19, tex, 0, 0.17, 0.175);
  }
  d2Blob(p, x, y, z, 0.65 * s, 0.5 * s);
  return grp;
};
export const d2PackageShelf = (p: THREE.Object3D, x: number, z: number, ry: number, w = 2.6, h = 2.2) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; grp.name = "rak-paket"; p.add(grp);
  for (const sx of [-1, 1]) d2Box(grp, 0.09, h, 0.55, sx * (w / 2 - 0.05), h / 2, 0, "#5a6b7a");
  d2Box(grp, w, h, 0.06, 0, h / 2, -0.26, "#8a94a4");
  for (let r = 0; r < 3; r++) {
    const y = 0.14 + r * (h - 0.3) / 2;
    d2Box(grp, w, 0.07, 0.55, 0, y, 0, "#5a6b7a");
    const n = 3 + (r % 2);
    for (let i = 0; i < n; i++)
      d2Package(grp, -w / 2 + 0.42 + i * (w - 0.8) / Math.max(1, n - 1), y + 0.04, 0.02, (i % 3 - 1) * 0.12,
        0.74 + ((i + r) % 3) * 0.09, ["SUKAMAJU", "PAKET", null, "SUKAMAJU"][(i + r) % 4], i + r * 2);
  }
  d2Blob(p, x, 0, z, w * 1.05, 0.8);
  return grp;
};
export const d2LabelStack = (p: THREE.Object3D, x: number, y: number, z: number) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.name = "tumpukan-label"; p.add(grp);
  for (let i = 0; i < 7; i++) d2Box(grp, 0.27, 0.007, 0.18, (i % 3 - 1) * 0.02, 0.006 + i * 0.008, (i % 2) * 0.018, i % 2 ? "#f2e8d8" : "#fdfaf0", (i % 3 - 1) * 0.16);
  const tex = d2Canvas(512, 320, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = "#b03a2e"; g.lineWidth = 10; g.strokeRect(12, 12, 488, 296);
    g.fillStyle = "#b03a2e"; g.font = "700 88px sans-serif"; g.textAlign = "center"; g.fillText("LABEL", 256, 156);
    g.fillStyle = "#2a2438"; g.font = "700 58px sans-serif"; g.fillText("AGN-SKM-02", 256, 248); // margin tepi kartu utuh
  });
  d2Box(grp, 0.34, 0.24, 0.015, 0, 0.17, -0.13, "#fdfaf0"); const upright = d2Face(grp, 0.33, 0.23, tex, 0, 0.17, -0.092); upright.rotation.x = -0.12; // Gate3-v17: muka label di depan box penopang, LABEL utuh tidak kepotong (5/16/17/18/51/72) // label tegak terbaca di wide, bukan buku (Gate3-v9)
  d2Blob(p, x, y, z, 0.45, 0.32);
  return grp;
};
export const d2SingleLabel = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0, rx = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.set(rx, ry, 0); grp.name = "label"; p.add(grp);
  d2Box(grp, 0.31, 0.014, 0.21, 0, 0, 0, "#fdfaf0");
  const tex = d2Canvas(512, 320, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = "#b03a2e"; g.lineWidth = 10; g.strokeRect(12, 12, 488, 296);
    g.fillStyle = "#b03a2e"; g.font = "700 68px sans-serif"; g.textAlign = "center"; g.fillText("SUKAMAJU", 256, 136);
    g.fillStyle = "#2a2438"; g.font = "700 54px sans-serif"; g.fillText("AGN-SKM-02", 256, 234); // Gate3-v17: kode label kecil utuh bermargin
  });
  const face = d2Face(grp, 0.30, 0.20, tex, 0, 0.01, 0); face.rotation.x = -Math.PI / 2;
  return grp;
};
export const d2TariffBoard = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "papan-tarif-ongkir"; p.add(grp);
  d2Box(grp, 1.02, 1.32, 0.06, 0, 0, -0.035, "#7a4f33", 0, rep(planksHD(), 0.55, 0.7));
  const tex = d2Canvas(768, 960, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 768, 960);
    g.fillStyle = "#b03a2e"; g.fillRect(0, 0, 768, 150);
    g.fillStyle = "#ffffff"; g.textAlign = "center"; fitFont(g, "TARIF ONGKIR", 700, 84); g.fillText("TARIF ONGKIR", 384, 104);
    g.fillStyle = "#2a2438"; g.font = "700 62px sans-serif"; g.textAlign = "left";
    const rows = [["Sukamaju", "Rp8.000"], ["Kecamatan", "Rp12.000"], ["Kota", "Rp18.000"], ["Luar kota", "Rp25.000"]];
    rows.forEach((r, i) => {
      const yy = 300 + i * 165;
      g.fillText(r[0], 56, yy);
      g.textAlign = "right"; g.fillText(r[1], 712, yy); g.textAlign = "left";
      g.strokeStyle = "#d8cbb0"; g.lineWidth = 4;
      g.beginPath(); g.moveTo(48, yy + 34); g.lineTo(720, yy + 34); g.stroke();
    });
  });
  d2Face(grp, 0.94, 1.24, tex, 0, 0, 0.005);
  for (const sx of [-0.4, 0.4]) for (const sy of [-0.48, 0.48])
    d2Box(grp, 0.06, 0.06, 0.3, sx, sy, -0.2, "#5a3d28"); // bracket ke dinding: papan di depan pilaster, teks utuh (Gate3-v11)
  return grp;
};
/** paket baju belum ditutup: kotak terbuka + baju anak terlipat di atasnya */
export const d2ClothesPackage = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "paket-baju"; p.add(grp);
  d2Box(grp, 0.48, 0.3, 0.38, 0, 0.15, 0, "#c49a68", 0, rep(planksHD(), 0.28, 0.2));
  const flapL = d2Box(grp, 0.42, 0.025, 0.18, 0, 0.32, -0.22, "#a87f52"); flapL.rotation.x = -0.7;
  const flapR = d2Box(grp, 0.42, 0.025, 0.18, 0, 0.32, 0.22, "#a87f52"); flapR.rotation.x = 0.7;
  // baju anak terlipat di atas paket: tumpukan tinggi kontras (Gate3-v5: nyaris
  // tidak terbaca) — baju biru + lapisan pink + kerah putih + lengan terlipat
  d2Box(grp, 0.42, 0.13, 0.32, 0, 0.365, 0, "#4a9ad4");
  d2Box(grp, 0.42, 0.05, 0.32, 0, 0.315, 0, "#f2c8d8"); // lapisan baju pink di bawah
  d2Box(grp, 0.4, 0.06, 0.15, 0, 0.455, -0.06, "#f2c8d8"); // lipatan atas pink
  d2Box(grp, 0.15, 0.05, 0.17, 0, 0.465, -0.07, "#ffffff"); // kerah baju anak
  d2Box(grp, 0.11, 0.09, 0.26, -0.2, 0.36, 0, "#4a9ad4"); // lengan terlipat kiri
  d2Box(grp, 0.11, 0.09, 0.26, 0.2, 0.36, 0, "#4a9ad4"); // lengan terlipat kanan
  d2Box(grp, 0.42, 0.035, 0.05, 0, 0.4, 0.15, "#ffffff"); // garis dada putih
  // Gate3-v14: muka baju anak terlipat (kaos biru, kerah putih, lengan lipat)
  // di sisi depan paket belum ditutup, terbaca di wide agen.
  const teeTex = d2Canvas(512, 320, (g) => {
    g.fillStyle = "#4a9ad4"; g.fillRect(0, 0, 512, 320);
    g.fillStyle = "#f2c8d8"; g.fillRect(0, 252, 512, 68);
    g.strokeStyle = "#2e6b9a"; g.lineWidth = 10;
    g.beginPath(); g.moveTo(70, 0); g.lineTo(70, 252); g.moveTo(442, 0); g.lineTo(442, 252); g.stroke();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(256, 6, 74, 0, Math.PI); g.fill();
    g.strokeStyle = "#2e6b9a"; g.beginPath(); g.arc(256, 6, 74, 0, Math.PI); g.stroke();
    g.fillStyle = "#ffffff"; g.fillRect(70, 150, 372, 26);
  });
  d2Face(grp, 0.4, 0.25, teeTex, 0, 0.38, 0.165);
  d2Blob(p, x, y, z, 0.72, 0.58);
  return grp;
};
export const d2ShelfBooks = (p: THREE.Object3D, x: number, z: number, ry: number, w = 1.9, h = 2.1) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; grp.name = "rak-arsip"; p.add(grp);
  for (const sx of [-1, 1]) d2Box(grp, 0.08, h, 0.42, sx * (w / 2 - 0.04), h / 2, 0, "#6b7a8c");
  const cols = ["#c0392b", "#2e6b9a", "#e8a13a", "#3a8c5a", "#7a4a9a", "#d96a4a"];
  for (let r = 0; r < 4; r++) {
    const y = 0.12 + r * (h - 0.2) / 3;
    d2Box(grp, w, 0.06, 0.42, 0, y, 0, "#6b7a8c");
    if (r < 3) for (let i = 0; i < 7; i++)
      d2Box(grp, 0.09 + (i % 3) * 0.03, 0.34 + (i % 4) * 0.05, 0.3, -w / 2 + 0.22 + i * (w - 0.4) / 6, y + 0.22, 0, cols[(i + r * 2) % 6]);
  }
  d2Blob(p, x, 0, z, w * 1.05, 0.7);
  return grp;
};

// ---- motor + helm (diambil-dikendarai-diparkir) ----
export const d2Helmet = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "helm"; p.add(grp);
  // kubah terbuka di bawah garis mata: wajah tidak tertelan (origin = rim bawah)
  const shell = d2Mesh(grp, new THREE.SphereGeometry(0.215, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), d2Mat("#2456a8"), 0, 0.1, 0);
  shell.scale.set(0.95, 1.05, 1.08); shell.material = lam("d2helm", () => ({ color: "#2456a8", side: THREE.DoubleSide }));
  const inner = d2Mesh(grp, new THREE.CircleGeometry(0.19, 24), d2Mat("#1d2738"), 0, 0.035, 0);
  inner.rotation.x = Math.PI / 2; inner.scale.set(0.95, 1.08, 1); // lubang helm gelap terbaca saat dipegang
  const rim = d2Mesh(grp, new THREE.TorusGeometry(0.2, 0.024, 8, 28), d2Mat("#f2ead8"), 0, 0.045, 0);
  rim.rotation.x = Math.PI / 2; rim.scale.set(0.95, 1.08, 1);
  const visor = d2Box(grp, 0.3, 0.09, 0.03, 0, 0.13, 0.21, "#2a2438"); visor.rotation.x = 0.25; // visor depan saja
  d2Box(grp, 0.08, 0.025, 0.38, 0, 0.315, 0, "#f2ead8"); // stripe tengah putih simetris
  d2Box(grp, 0.34, 0.045, 0.02, 0, 0.2, 0.185, "#b03a2e"); // band merah depan: helm terbaca, bukan gumpalan
  for (const sx of [-1, 1]) { const strap = d2Box(grp, 0.035, 0.17, 0.05, sx * 0.19, -0.04, 0, "#24365e"); strap.rotation.z = sx * 0.12; } // tali dagu samping
  return grp;
};
export const d2Motor = (p: THREE.Object3D, x: number, z: number, ry: number, o: { lean?: number; helmetAt?: "spion" | "jok" | "none"; standUp?: boolean } = {}) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; grp.name = "motor"; p.add(grp);
  const body = new THREE.Group(); body.rotation.z = o.lean ?? 0.06; grp.add(body);
  for (const sx of [-0.58, 0.58]) {
    const w = d2Mesh(body, new THREE.TorusGeometry(0.3, 0.085, 10, 24), d2Mat("#22222c"), sx, 0.3, 0);
    w.castShadow = true;
    const hub = d2Cyl(body, 0.09, 0.09, 0.07, sx, 0.3, 0, "#c9d4dc", 14); hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const sp = d2Box(body, 0.5, 0.035, 0.03, sx, 0.3, 0, "#9ab4c4"); sp.rotation.z = i * Math.PI / 3; }
  }
  const tank = d2Sph(body, 0.34, -0.02, 0.66, 0, "#2e7a6b", 0.72); tank.scale.x = 1.7; tank.scale.z = 0.52; // tangki membulat
  d2Box(body, 0.7, 0.22, 0.3, -0.12, 0.45, 0, "#3a3f4a"); // mesin
  const dada = d2Sph(body, 0.3, 0.48, 0.74, 0, "#2e7a6b", 1.05); dada.scale.x = 0.72; dada.scale.z = 0.55; // dada membulat
  for (const sx of [-0.58, 0.58]) { const fen = d2Mesh(body, new THREE.TorusGeometry(0.38, 0.045, 8, 20, Math.PI * 0.85), d2Mat("#2e7a6b"), sx, 0.32, 0); fen.rotation.z = Math.PI * 0.08; } // spakbor
  const jok = d2Sph(body, 0.3, -0.18, 0.72, 0, "#2a2438", 0.32); jok.scale.x = 1.25; jok.scale.z = 0.55; // jok membulat terisi rider
  d2Box(body, 0.34, 0.06, 0.34, -0.72, 0.82, 0, "#5a6274"); // rak belakang
  const fork = d2Cyl(body, 0.03, 0.03, 0.75, 0.48, 0.6, 0, "#c9d4dc", 8); fork.rotation.z = 0.35;
  const bar = d2Cyl(body, 0.028, 0.028, 0.62, 0.36, 1.0, 0, "#2a2438", 8); bar.rotation.x = Math.PI / 2;
  for (const sz of [-0.34, 0.34]) { // spion berpasangan
    const stalk = d2Cyl(body, 0.014, 0.014, 0.24, 0.36, 1.12, sz * 0.8, "#2a2438", 6); stalk.rotation.x = sz > 0 ? 0.5 : -0.5;
    d2Sph(body, 0.065, 0.36, 1.24, sz, "#c9d4dc", 0.8);
  }
  const lamp = d2Sph(body, 0.11, 0.72, 0.8, 0, "#ffe9b0", 0.9);
  lamp.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.85, 0.78, 0.6) }); lamp.layers.set(NOINK);
  d2Box(body, 0.4, 0.05, 0.36, 0.05, 0.42, 0, "#3a3f4a"); // dek kaki
  for (const sz of [-0.24, 0.24]) { const peg = d2Cyl(body, 0.028, 0.028, 0.16, 0.02, 0.44, sz, "#2a2438", 8); peg.rotation.x = Math.PI / 2; } // pijakan kaki
  for (const sz of [-0.3, 0.3]) { const grip = d2Cyl(body, 0.04, 0.04, 0.13, 0.36, 1.0, sz, "#2a2438", 10); grip.rotation.x = Math.PI / 2; } // grip stang
  if (o.standUp) { // standar NAIK terlipat di bawah mesin saat jalan
    const stand = d2Cyl(body, 0.02, 0.02, 0.42, -0.28, 0.34, 0.2, "#5a6274", 8); stand.rotation.z = 1.45;
  } else {
    const stand = d2Cyl(body, 0.02, 0.02, 0.45, -0.15, 0.22, 0.18, "#5a6274", 8); stand.rotation.x = 0.5; // standar turun parkir
  }
  if (o.helmetAt === "jok") d2Helmet(body, -0.2, 0.8, 0, 0.4); // helm bertumpu di jok, grounded
  if (o.helmetAt === "spion") d2Helmet(body, 0.36, 1.0, 0.36, 0.4);
  d2Blob(p, x, 0, z, 1.9, 0.75);
  return grp;
};
