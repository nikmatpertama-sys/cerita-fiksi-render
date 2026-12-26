// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  // fiksi episode identity (original per character, inside CAS construction)
  lower?: "shorts" | "sarung" | "long" | "skirt" | "threequarter"; lowerCol?: string; lowerCol2?: string;
  glasses?: boolean; beard?: string; idCard?: string; stripe?: string;
  hairStyle?: "short" | "curly" | "bun" | "long" | "buzz"; pin?: string; tie?: string;
  mark?: "id" | "tie" | "pin" | "moustache" | "brooch" | "stripe2" | "glasses"; lowerPattern?: "hem" | "dots" | "plaid" | "stripe";
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

// ---- Dontol2 cast (ending v2): 7 karakter penting, identitas orisinal baru ----
// Cek berpasangan 4 sumbu: rambut/penutup, baju, warna kulit, tanda khas SIMETRIS
// semuanya beda tiap pasangan. Dontol kid = Dontol yang sama versi flashback
// (build kid, dipasang scale 0.72 di cast.ts; dewasa adult scale 1).
// Gate3 v2: tangga warna kulit beda terbaca tiap pasangan (terang->gelap:
// Raka, Bu Sari, Nadia, Dontol, Bu Lastri, Pak Darma, Dimas), tanda khas
// SIMETRIS di tengah badan tiap karakter (mark), hijau Dontol vs Bu Lastri
// dipisah (Bu Lastri plum), pola rok/sarung beda (hem/dots/plaid).
export const DONTOL2: Outfit = { jacket:"#1f7a6d", pants:"#2c3a5e", boots:"#26262c", hat:"hair", hairStyle:"short", hair:"#17120e", skin:"#ad6a36", lower:"long", lowerCol:"#2c3a5e", stripe:"#e8c45a", idCard:"#f2f0e6", buttons:"#f2f0e6", mark:"id" };
export const DONTOL2_KID: Outfit = { jacket:"#1f7a6d", pants:"#6b4a2c", boots:"#f4f1ea", hat:"hair", hairStyle:"short", hair:"#17120e", skin:"#ad6a36", lower:"shorts", lowerCol:"#6b4a2c", stripe:"#e8c45a", build:"kid", mark:"id" };
export const RAKA2: Outfit = { jacket:"#7a2436", pants:"#23242e", boots:"#17171e", hat:"hair", hairStyle:"curly", hair:"#3a2415", skin:"#eecfa8", lower:"long", lowerCol:"#23242e", tie:"#e8a13a", buttons:"#e8c45a", mark:"tie" };
export const BU_SARI: Outfit = { jacket:"#24365e", pants:"#24365e", boots:"#1d1b22", hat:"hair", hairStyle:"bun", hair:"#4a4038", skin:"#eec39a", lower:"skirt", lowerCol:"#24365e", lowerCol2:"#c9a44a", lowerPattern:"hem", pin:"#e8c45a", buttons:"#d9dde0", mark:"pin" };
export const PAK_DARMA: Outfit = { jacket:"#6b4a2c", pants:"#4a3a2c", boots:"#3a2c1e", hat:"peci", cap:"#f7f2e4", hair:"#9a958c", skin:"#7a4526", lower:"sarung", lowerCol:"#4a5e4a", lowerCol2:"#e8dcc2", lowerPattern:"plaid", moustache:"#b8a888", build:"stout", buttons:"#e8dcc2", mark:"moustache" };
export const BU_LASTRI: Outfit = { jacket:"#7a3b4f", pants:"#5e4a3a", boots:"#4a3426", hat:"hijab", cap:"#e8b4c4", hair:"#2a1a12", skin:"#8a4f2c", lower:"skirt", lowerCol:"#8c5a2b", lowerCol2:"#f2e3b3", lowerPattern:"dots", build:"stout", buttons:"#f2e3b3", mark:"brooch" };
export const DIMAS2: Outfit = { jacket:"#e2703a", pants:"#2b2f36", boots:"#26262c", hat:"cap", cap:"#b03a2e", hair:"#17120e", skin:"#6b3a20", lower:"threequarter", lowerCol:"#2b2f36", stripe:"#f2f0e6", buttons:"#f2f0e6", mark:"stripe2" };
export const NADIA2: Outfit = { jacket:"#7b5ac9", pants:"#3b3f52", boots:"#2a2438", hat:"hair", hairStyle:"long", hair:"#241a12", skin:"#c47a45", lower:"long", lowerCol:"#3b3f52", glasses:true, buttons:"#e8d5f2", mark:"glasses" };
export type CastEntry = { name: string; o: Outfit; seed: number; scale: number };
// skala dikalibrasi ke kunci Tahap 2a lawan pintu 2,1 m: adult 1,68 m
// (rasio 0,80), stout 1,66 m (0,79), kid 0,96 m (0,46) — label skala wajib
// persis angka kunci ini (Gate3-v6 temuan 7: label 1,60-1,70/0,94 menyimpang).
// Scale = target / (tinggi desain sole->crown per seed x SU), terhitung persis.
export const DONTOL2_CAST: CastEntry[] = [
  { name:"Dontol", o:DONTOL2, seed:61, scale:1.0258 },   // 758u -> adult 1,68 m
  { name:"DontolKid", o:DONTOL2_KID, seed:61, scale:0.7491 }, // 593u -> kid 0,96 m
  { name:"Raka", o:RAKA2, seed:67, scale:1.0289 },       // 756u -> adult 1,68 m
  { name:"BuSari", o:BU_SARI, seed:71, scale:1.0309 },   // 754u -> adult 1,68 m
  { name:"PakDarma", o:PAK_DARMA, seed:73, scale:1.0712 }, // 717u -> stout 1,66 m
  { name:"BuLastri", o:BU_LASTRI, seed:79, scale:1.0015 }, // 767u -> stout 1,66 m
  { name:"Dimas", o:DIMAS2, seed:83, scale:0.9971 },     // 780u -> adult 1,68 m
  { name:"Nadia", o:NADIA2, seed:89, scale:1.0960 },     // 710u -> adult 1,68 m
];
/** extra kelompok generik: tanpa identitas individu, konstruksi CAS sama */
export const EXTRA2 = (v = 0): Outfit => {
  const skins = ["#d9a06b", "#c99067", "#e8b98a", "#b57a4e"];
  // Gate3-v9 kontinuitas: extra KANTOR (v<20) blazer polos + hijab krem/olive;
  // extra DESA/agen (v>=20) baju motif warna kampung + hijab biru-abu/ungu —
  // tidak ada lagi warga hijab biru-abu yang sama tampil di kantor dan agen.
  if (v >= 20) {
    const w = v - 20, coats = ["#a85a6b", "#5a7a9a", "#7a9a4a", "#b47a3a"];
    return w % 2
      ? { jacket: coats[w % 4], pants:"#4a3a2c", boots:"#2a2a34", hat:"hijab", cap:["#9ab4c4","#8a7ab4","#c48a9a"][w % 3], skin: skins[w % 4], lower:"skirt", lowerCol:"#6b4a5a", lowerCol2:"#e8dcc2", lowerPattern:"dots" }
      : { jacket: coats[w % 4], pants:"#3a3428", boots:"#26262c", hat:"hair", hairStyle:"buzz", hair:["#17120e","#2b1c14"][w % 2], skin: skins[w % 4], lower:"threequarter", lowerCol:"#3a3428" };
  }
  const coats = ["#8a6a72", "#6b7a5a", "#8c7a5a", "#7a5a6b", "#5a6b4a", "#9a7a4a"]; // Gate3-v13: extra kantor tidak biru/teal mirip Dontol/Nadia
  return v % 2
    ? { jacket: coats[v % 6], pants:"#3b3f52", boots:"#2a2a34", hat:"hijab", cap:"#7a8c5a" /* Gate3-v17: satu warna hijab extra kantor antar-frame */, skin: skins[v % 4], lower:"skirt", lowerCol:"#3b3f52", lowerCol2:"#9aa4b4", lowerPattern:"plaid" }
    : { jacket: coats[v % 6], pants:"#33363f", boots:"#26262c", hat:"hair", hairStyle:"buzz", hair:["#17120e","#2b1c14","#3a2c1e"][v % 3], skin: skins[v % 4], lower:"long", lowerCol:"#33363f" };
};
export const EXTRA2_KID = (v = 0): Outfit => ({ ...EXTRA2(v), build:"kid", lower:"shorts", lowerCol:"#3b5b9a", hat:"hair", hairStyle:"short", hair:"#17120e" });

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
    // Gate3-v9 sapuan kuas hand-painted di pakaian: pita nada miring halus
    // terklip bentuk, deterministik dari centroid (bukan flat solid).
    const seedB = Math.abs(Math.sin(cx * 12.9898 + cy * 78.233)) * 100;
    this.clip(pts, () => {
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5) / 9, px = cx + (t - 0.5) * (hi - lo) * 0.9, py = cy + ((seedB + i * 37) % 41 - 20);
        const [qx, qy] = this.P(px, py);
        g.strokeStyle = i % 2 ? "rgba(255,250,238,0.10)" : "rgba(24,18,36,0.10)";
        g.lineWidth = 7 + (i % 3) * 3; g.lineCap = "round";
        g.beginPath(); g.moveTo(qx - 34, qy + 12); g.quadraticCurveTo(qx, qy - 4, qx + 38, qy - 14); g.stroke();
      }
    });
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "sad" | "touched" | "pensive" | "angry";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "frownSmall" | "smirk" | "smile" | "smileSmall" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["dot", "dot"], brow: [0, 0], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-8, -4], mouth: "wave" }, // Gate3-v9: alis NAIK dua-duanya + mata kecil melirik + keringat (beda dari sad)
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [-2, -2], mouth: "smile" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  sad: { eye: ["lid", "lid"], brow: [-9, 6], mouth: "frown" }, // Gate3-v9: alis dalam naik tajam, luar turun, mata sayu + air mata
  touched: { eye: ["happy", "happy"], brow: [-9, 3], mouth: "smileSmall" }, // Gate3-v9: mata pejam lengkung + air mata haru (beda dari smile mata titik)
  pensive: { eye: ["slit", "slit"], brow: [4, 4], mouth: "dash" },
  angry: { eye: ["slit", "slit"], brow: [5, -3], mouth: "teeth" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 11 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 2.6 * u, 3.6 * u, INK, 0); p.arc(x, ey - 7 * u, 8 * u, 4 * u, 200, 340, 2.6 * u); break; // kelopak atas terangkat: mata nervous membelalak kecil
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3.5 * u, 9 * u, 7 * u, 195, 345, lw * 1.15); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 7.5 * u * k, my + 1.5 * u], [mx + 7.5 * u * k, my + 1.5 * u]], mw); break;
    case "frown": p.arc(mx, my + 4 * u, 9 * u * k, 5 * u, 195, 345, mw * 1.15); break;
    case "frownSmall": p.arc(mx, my + 2.5 * u, 4.5 * u * k, 2.6 * u, 205, 335, mw); break;
    case "smileSmall": p.arc(mx, my - 3 * u, 7.5 * u * k, 4.4 * u, 20, 160, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 4 * u, 10.5 * u * k, 6 * u, 15, 165, mw * 1.15); break; // v10 senyum terbaca
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 11 * u * k + i * 1.83 * u * k, my + 2.6 * u * Math.sin(i * 1.3)]); p.stroke(s, 3.6 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false, seed = 1, mouthOpen = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 24 * u * facing; // v8: geser fitur wajah ke sisi hadap lebih besar, menoleh terbaca 640x360
  const ex = ((F.eye[0] === "shock" ? 12 : 11.5 + 3 * rnd(seed, 31))) * u, ey = cy + (rnd(seed, 32) - 0.5) * 4 * u;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI0, dO0] = F.brow, dI = Math.max(-6, dI0 + (rnd(seed, 43) - 0.5) * 2), dO = Math.max(-6, dO0 + (rnd(seed, 44) - 0.5) * 2), by = ey - (brim ? 12 : 14) * u; // Gate3-v17: alis sad/nervous/touched tetap di wajah, tidak naik ke peci (30)
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * (7 + 3 * rnd(seed, 33)) * u, by + dI * u], [x + side * (7 + 3 * rnd(seed, 33)) * u, by + dO * u], (3.5 + 3 * rnd(seed, 34)) * u, 2.5 * u);
  }
  const mx = cx + 25 * u * facing, my = cy + 20 * u;
  mouth(p, mouthOpen ? "grin" : F.mouth, mx, my, u, 1.15);
  // v8: nose tick sisi hadap (seperti faceSide) supaya arah menoleh terbaca
  // di 640x360, bukan wajah frontal simetris.
  if (facing) p.stroke([[fx + facing * 15 * u, ey + 7 * u], [fx + facing * 21 * u, ey + 13 * u], [fx + facing * 14 * u, ey + 15 * u]], 3.2 * u);
  // Gate3-v9 penanda ekspresi terbaca di wide: sad = air mata mengalir dua
  // pipi; touched = satu air mata haru + senyum; nervous = tetes keringat
  // di pelipis. Smile polos tidak punya penanda ini.
  if (expr === "sad" || expr === "touched") {
    const sides = expr === "sad" ? [-1, 1] : [1];
    for (const sd of sides) {
      const tx = fx + sd * (ex + 2 * u), ty = ey + 9 * u;
      p.stroke([[tx, ty], [tx + sd * 1.5 * u, ty + 13 * u]], 3 * u, "#7ab4d4");
      p.ell(tx + sd * 1.5 * u, ty + 16 * u, 3.4 * u, 4.6 * u, "#a8d4ec", 1.8 * u);
    }
  }
  if (expr === "nervous") {
    const tx = fx + ex + 16 * u, ty = ey - 11 * u; // Gate3-v17: tetes di pelipis samping mata, bukan di peci/rambut atas
    p.poly([[tx, ty - 9 * u], [tx + 5 * u, ty + 3 * u], [tx - 5 * u, ty + 3 * u]], "#a8d4ec", 1.8 * u);
    p.ell(tx, ty + 4 * u, 5 * u, 4 * u, "#a8d4ec", 1.8 * u);
  }
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 10 * u], [mx + s * (stout ? 17 : 14) * u, cy + (stout ? 8 : 12) * u], stout ? 3.6 * u : 3.2 * u, 1.2 * u, moustache);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false, mouthOpen = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, mouthOpen ? "grin" : F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  // Gate3-v15: efek emosi samping menempel wajah karakter yang beremosi itu
  if (expr === "sad" || expr === "touched") {
    p.stroke([[ex + 2 * u, ey + 9 * u], [ex + 3.5 * u, ey + 22 * u]], 3 * u, "#7ab4d4");
    p.ell(ex + 3.5 * u, ey + 25 * u, 3.4 * u, 4.6 * u, "#a8d4ec", 1.8 * u);
  }
  if (expr === "nervous") {
    const tx = ex + 13 * u, ty = ey - 19 * u;
    p.poly([[tx, ty - 9 * u], [tx + 5 * u, ty + 3 * u], [tx - 5 * u, ty + 3 * u]], "#a8d4ec", 1.8 * u);
    p.ell(tx, ty + 4 * u, 5 * u, 4 * u, "#a8d4ec", 1.8 * u);
  }
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat === "hair" && o.hairStyle === "long") {
    const col = o.hair ?? "#241a12", u = H.a / 50;
    for (const sd of side ? [-1] : [-1, 1]) {
      const pts: P2[] = [[cx + sd * 34 * u, hc - 30 * u], [cx + sd * 52 * u, hc - 6 * u], [cx + sd * 50 * u, hc + 62 * u], [cx + sd * 34 * u, hc + 70 * u]];
      p.shadedFill(pts, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(pts, null, ow * 0.85);
    }
    return;
  }
  if (o.hat === "hijab") {
    const col = o.cap ?? "#d98bb0";
    const bb = blobPts(cx - (side ? 10 : 0) * (H.a / 50), hc + 0.12 * 2 * H.b, { ...H, a: H.a * 1.16, b: H.b * 1.26, asym: 0, egg: 0.02, seed: H.seed + 5 });
    p.shadedFill(bb, col, mul(col, SH_CLOTH), light, H.a * 1.16);
    p.inkRing(bb, ow * 0.85, thick);
    return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : o.hairStyle === "buzz" ? 0.22 : 0.34) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair" && o.hairStyle === "bun") { // sanggul tengah atas (simetris)
      p.ell(cx, crown + 2 * u, 17 * u, 14 * u, col, ow * 0.85);
      p.arc(cx, crown + 2 * u, 10 * u, 8 * u, 200, 340, 1.6 * u, shade(col, 1.35));
    }
    if (o.hat === "hair" && o.hairStyle === "curly") // ikal: bump simetris sepanjang garis rambut
      for (const dx of [-36, -18, 0, 18, 36]) p.ell(cx + dx * u, cut - 16 * u - (18 - Math.abs(dx) / 2) * u, 12 * u, 11 * u, col, ow * 0.7);
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "peci") {
    const col = o.cap ?? "#f7f2e4", yb = crown + 0.21 * HH, ht = 0.40 * HH, wb = 0.44 * W, wt = 0.40 * W; // Gate3-v17: tepi bawah peci di atas garis alis
    const top: P2[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; top.push([cx + wt * (2 * t - 1), yb - ht + 6 * u * (2 * t - 1) ** 2]); }
    const body = R([...sag(yb, wb), ...top.reverse()]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.poly(body, null, ow);
  } else if (o.hat === "hijab") {
    const col = o.cap ?? "#d98bb0";
    const fx = cx + (side ? 8 * u : 0);
    p.arc(fx, hc + 2 * u, 0.47 * W, 0.46 * HH, 185, 355, 13 * u, col);
    p.arc(fx, hc + 2 * u, 0.47 * W, 0.46 * HH, 185, 355, 1.4 * u);
    p.arc(fx, hc + 0.34 * HH, 0.38 * W, 0.26 * HH, 30, 150, 8 * u, col);
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number];

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.28, legs: 1.08, tw: 0.84 },
  stout: { a: 118, torso: 1.32, legs: 1.02, tw: 0.96 },
  kid: { a: 112, torso: 0.95, legs: 0.82, tw: 0.76 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall" | "crouch"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number; back?: boolean; pose?: "point" | "dekap" | "open" | "hold";
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** target tangan ink-dot [dx, tinggi di atas sole] satuan desain: item di dunia
   *  dipasang tepat di titik ini (kontak ambil/pakai terbaca) */
  handR?: [number, number]; handL?: [number, number];
  /** lengan kartu disembunyikan: segmen 3D bahu-siku-tangan menggantikannya
   *  (Gate3-v12: dua lengan sejajar kartu+3D terbaca batang ganda) */
  hideArmR?: boolean; hideArmL?: boolean;
  /** Tahap 5: mulut terbuka sinkron kata (mata/alis ekspresi tetap) */
  mouthOpen?: boolean;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a * (0.99 + 0.02 * rnd(seed, 41)), facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  // Gate3-v15: duduk torsoBot 0,72HH di atas sole (kepala jelas di bawah
  // berdiri, pantat di dudukan), jongkok 0,52HH (pinggul dekat tumit tapi
  // torso tidak menelan paha/betis). v14 sit 0,98HH = setinggi berdiri.
  const torsoBot = mode === "sit" ? sole - 0.72 * HH : mode === "crouch" ? sole - 0.42 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, mode === "sit" || mode === "crouch" ? 0.18 : 0.45), armCol = mix(o.jacket, INK, 0.16), footCol = o.boots; // Gate3-v12: sleeve digelapkan 50% = batang hitam/ungu tak terbaca warna baju
  const legW = 7.6 * u, footW = 8.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "crouch" || mode === "sit") {
    // kaki duduk/jongkok digambar SETELAH torso (lihat drawSeatLegs di bawah):
    // dulu sebelum torso+rok, lutut 104u=245 satuan (campur satuan u vs desain)
    // = kaki split selebar kartu tertutup tetangga/bangku (Gate3-v11 temuan 9-13).
    p.ell(300, sole - 2 * u, 96 * u, 9 * u, "rgba(30,24,48,0.30)", 0); // bayangan kontak telapak napak
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const strideX = mode === "stand" ? 0 : Math.cos(two * (phase + ph)) * 11 * u; // kaki stance meluncur balik, swing maju (anti-selip front)
      const hx = 300 + side * 15 * u, fx = 300 + side * (mode === "stand" ? 30 : 22) * u + strideX, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      if (mode === "stand") { // Gate3-v15: sepatu elips + sol terang, dua telapak napak terbaca
        p.ell(fx + side * 5, sole - 11, 27, 12, footCol, 4.2 * u);
        p.stroke([[fx - 19, sole - 4], [fx + side * 5 + 22, sole - 4]], 3.2 * u, "#e8dcc2");
      } else footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway + (mode === "crouch" ? 4 : 0); // Gate3-v17: jongkok tegak condong 4°, bukan badan miring bersandar 13° (34-40/55)
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06 * (0.88 + 0.28 * rnd(seed, 45)), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean; palm?: boolean };
  const arms: Arm[] = [];
  if (mode === "crouch") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * 1.62 * T.a, sh(side)[1] + 0.55 * HH], [300 + side * 150, sole - 0.74 * HH + 12]], front: true }); // Gate3-v17: tangan bertumpu di atas lutut jongkok lebar
  else if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * 1.3 * T.a, sh(side)[1] + 0.52 * HH], [300 + side * 72, hipY + 22]], front: true, palm: true }); // Gate3-v21: telapak RATA di atas paha (x72 segaris paha hip30->lutut122, y hipY+22, bawah telapak hipY+37 bebas pita hem hipY+49) — dot genggam v19 di x55/hipY+11 tetap terbaca menggenggam rok (22/70/71)
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else if (opts.pose === "point") { const S = sh(1); arms.push({ pts: [S, [tcx + 1.72 * T.a, S[1] + 0.16 * HH], [tcx + 2.6 * T.a, S[1] - 0.04 * HH]], front: true }); } // siku tekuk turun, forearm naik menunjuk
    else if (opts.pose === "dekap") { const S = sh(1); arms.push({ pts: [S, [tcx + 1.42 * T.a, S[1] + 0.62 * HH], [tcx - 0.68 * T.a, S[1] + 0.42 * HH]], front: true }); arms[0] = { pts: [sh(-1), [tcx - 1.42 * T.a, sh(-1)[1] + 0.52 * HH], [tcx + 0.68 * T.a, sh(-1)[1] + 0.78 * HH]], front: true }; }
    else if (opts.pose === "hold") { const S = sh(1); arms.push({ pts: [S, [tcx + 1.05 * T.a, S[1] + 0.52 * HH], [tcx + 0.34 * T.a, S[1] + 0.78 * HH]], front: true }); arms[0] = { pts: [sh(-1), [tcx - 1.05 * T.a, sh(-1)[1] + 0.52 * HH], [tcx - 0.34 * T.a, sh(-1)[1] + 0.78 * HH]], front: true }; }
    else if (opts.pose === "open") { const S = sh(1); arms.push({ pts: [S, [tcx + 1.3 * T.a, S[1] + 0.3 * HH], [tcx + 1.55 * T.a, S[1] + 0.55 * HH]], front: true }); }
    else arms.push({ pts: hang(1, sw), front: false });
  }
  // target tangan eksplisit menang atas pose: lengan selalu tergambar ke item.
  // Gate3-v12 IK siku: segmen atas 0,55HH + bawah 0,50HH, siku SELALU tekuk
  // keluar-bawah terlihat (dulu curve() menghaluskan siku + target jauh =
  // batang diagonal lurus tanpa siku di semua frame kontak).
  const handArm = (side: number, hd: [number, number]): Arm => {
    const S = sh(side), H: P2 = [300 + hd[0], sole - hd[1]];
    const dx = H[0] - S[0], dy = H[1] - S[1], d = Math.hypot(dx, dy) || 1;
    const L1 = 0.62 * HH, L2 = 0.58 * HH;
    const a = Math.min(L1, Math.max(-L1, (L1 * L1 - L2 * L2 + d * d) / (2 * d)));
    // Gate3-v13: siku SELALU tekuk jelas keluar-bawah (h>=58) walau target
    // jauh: lengan kartu dua segmen terbaca, bukan batang diagonal lurus.
    const h = Math.max(58, d >= L1 + L2 ? 58 : Math.sqrt(Math.max(58 * 58, L1 * L1 - a * a)));
    // arah tekuk: tegak lurus bahu->tangan, dipilih keluar badan + ke bawah
    let px = -dy / d, py = dx / d;
    if (px * side < 0.25) { px = -px; py = -py; }
    if (py < -0.35) { px = side * 0.85; py = 0.53; }
    const E: P2 = [Math.max(34, Math.min(566, S[0] + (dx / d) * a + px * h)),
                   Math.max(chin - 0.1 * HH, Math.min(sole - 30, S[1] + (dy / d) * a + py * h))];
    return { pts: [S, E, H], front: true };
  };
  if (opts.handL) arms[0] = handArm(-1, opts.handL);
  if (opts.handR) arms[1] = handArm(1, opts.handR);
  if (opts.hideArmL) arms[0] = { pts: [sh(-1), sh(-1), sh(-1)], front: false };
  if (opts.hideArmR) arms[1] = { pts: [sh(1), sh(1), sh(1)], front: false };
  // lengan dua segmen tegas: atas tebal sleeve, siku berdot, bawah menipis,
  // pergelangan kulit, tangan proporsional menggenggam (ink + kulit + garis jari)
  const drawArm = (a: Arm) => {
    const [S, E, H] = a.pts;
    if (Math.hypot(H[0] - S[0], H[1] - S[1]) < 4) return; // lengan disembunyikan (kontak 3D)
    p.stroke([S, E], 13 * u, INK); p.stroke([S, E], 9 * u, armCol);
    p.dot(E[0], E[1], 7.2 * u, INK); p.dot(E[0], E[1], 4.8 * u, armCol); // siku terlihat
    const W: P2 = [E[0] + (H[0] - E[0]) * 0.82, E[1] + (H[1] - E[1]) * 0.82];
    p.stroke([E, W], 10.5 * u, INK); p.stroke([E, W], 6.8 * u, armCol); // forearm menipis, tidak sosis
    p.stroke([W, H], 9 * u, INK); p.stroke([W, H], 5.8 * u, skin); // pergelangan kulit
    if (a.palm) { // Gate3-v21: telapak rata pangkuan — elips mendatar + garis jari ke bawah, bukan dot genggam di hem rok
      p.ell(H[0], H[1], 15 * u, 6.5 * u, skin, 3.4 * u);
      for (const dx of [-7, 0, 7]) p.stroke([[H[0] + dx * u, H[1] + 1.5 * u], [H[0] + dx * u, H[1] + 5 * u]], 1.7 * u);
      return;
    }
    p.dot(H[0], H[1], 7.6 * u, INK); p.dot(H[0], H[1], 5.0 * u, skin); // Gate3-v17: genggaman ramping, tidak menutup teks item
    const fx = H[0] - W[0], fy = H[1] - W[1], fl = Math.hypot(fx, fy) || 1;
    for (const t of [-0.38, 0.05]) // garis jari melintasi genggaman
      p.stroke([[H[0] - (fy / fl) * 5.4 * u + (fx / fl) * t * 12 * u, H[1] + (fx / fl) * 5.4 * u + (fy / fl) * t * 12 * u],
                [H[0] + (fy / fl) * 5.4 * u + (fx / fl) * t * 12 * u, H[1] - (fx / fl) * 5.4 * u + (fy / fl) * t * 12 * u]], 1.9 * u);
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      for (let i = 0; i < (opts.back ? 0 : 4); i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.stripe && !opts.back) p.clip(tp, () => p.band([[tcx - 1.3 * T.a, chin + 0.34 * HH], [tcx + 1.3 * T.a, chin + 0.34 * HH]], o.stripe!, 0.09 * HH, 1.2 * u));
    if (o.tie && !opts.back) { p.poly([[tcx - 0.13 * T.a, chin + 0.04 * HH], [tcx + 0.13 * T.a, chin + 0.04 * HH], [tcx + 0.09 * T.a, chin + 0.55 * HH], [tcx, chin + 0.78 * HH], [tcx - 0.09 * T.a, chin + 0.55 * HH]], o.tie, 1.8 * u); }
    if (o.pin && !opts.back) { p.ell(tcx, chin + 0.3 * HH, 0.2 * T.a, 0.16 * T.a, o.pin, 2 * u); p.dot(tcx, chin + 0.3 * HH, 0.08 * T.a, "#b03a2e"); }
    if (o.idCard && !opts.back) { p.stroke([[tcx - 0.16 * T.a, chin + 0.05 * HH], [tcx, chin + 0.4 * HH], [tcx + 0.16 * T.a, chin + 0.05 * HH]], 2 * u); p.poly([[tcx - 0.17 * T.a, chin + 0.4 * HH], [tcx + 0.17 * T.a, chin + 0.4 * HH], [tcx + 0.17 * T.a, chin + 0.66 * HH], [tcx - 0.17 * T.a, chin + 0.66 * HH]], o.idCard, 1.8 * u); }
    if (o.mark === "stripe2" && !opts.back) p.clip(tp, () => {
      for (const dy of [0.3, 0.52]) p.band([[tcx - 1.3 * T.a, chin + dy * HH], [tcx + 1.3 * T.a, chin + dy * HH]], "#f2f0e6", 0.07 * HH, 1.2 * u);
    });
    if (o.mark === "brooch" && !opts.back) {
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.ell(tcx + Math.cos(a) * 0.11 * T.a, chin + 0.34 * HH + Math.sin(a) * 0.11 * T.a, 0.09 * T.a, 0.09 * T.a, "#f2c8d8", 1.6 * u); }
      p.dot(tcx, chin + 0.34 * HH, 0.07 * T.a, "#e8c45a");
    }
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  // Gate3-v15 kaki duduk/jongkok/berdiri-rok: paha tebal mendatar (duduk)
  // atau naik ke lutut lebar-tinggi (jongkok), betis keluar dari hem,
  // dua telapak sepatu elips + sol terang rata di lantai. Digambar sesudah
  // torso; rok/sarung menutup paha, betis+sepatu digambar ulang di depan hem.
  const shinCol = o.lower === "skirt" || o.lower === "sarung" || o.lower === "shorts" ? skin : legCol;
  const thighCol = o.lower ? (o.lowerCol ?? legCol) : legCol;
  const shoe = (ax: number, side: number) => { // v16: sepatu besar berujung + sol terang tebal rata tanah, terbaca di wide
    p.ell(ax + side * 10, sole - 14, 44, 18, footCol, 5 * u);
    p.stroke([[ax - 30, sole - 4], [ax + side * 10 + 40, sole - 4]], 7 * u, "#f2e3b3"); // sol terang tebal
    p.arc(ax + side * 12, sole - 17, 26, 11, 200, 340, 3 * u, shade(footCol === INK ? "#5a6274" : footCol, 1.6)); // garis jari sepatu
  };
  const seatLeg = (side: number, front: boolean) => {
    const hip: P2 = [300 + side * 30, hipY + 18];
    const knee: P2 = mode === "sit" ? [300 + side * 122, hipY + 55] : [300 + side * 150, sole - 0.74 * HH]; // Gate3-v17: lutut jongkok lebar setinggi pinggul, paha miring turun ke pinggul rendah
    const ank: P2 = [300 + side * (mode === "sit" ? 120 : 136), sole - 24]; // telapak jongkok lebar rata tanah
    if (!front) {
      p.stroke([hip, knee], legW * 2.5, INK); p.stroke([hip, knee], legW * 2.05, thighCol); // paha tebal terbaca
      p.dot(knee[0], knee[1], 15 * u, INK); p.dot(knee[0], knee[1], 10.5 * u, shinCol === skin ? skin : thighCol); // lutut besar terbaca jongkok/duduk
    }
    const top: P2 = front && (o.lower === "skirt" || o.lower === "sarung")
      ? [knee[0] + (ank[0] - knee[0]) * (mode === "sit" ? 0.05 : 0.38), knee[1] + (ank[1] - knee[1]) * (mode === "sit" ? 0.05 : 0.38)]
      : knee;
    p.stroke([top, ank], legW * 2.25, INK); p.stroke([top, ank], legW * 1.8, shinCol); // betis tebal v16
    if (o.lower === "threequarter") { const cuff: P2 = [top[0] + (ank[0] - top[0]) * 0.45, top[1] + (ank[1] - top[1]) * 0.45];
      p.stroke([top, cuff], legW * 1.9, INK); p.stroke([top, cuff], legW * 1.5, thighCol); }
    shoe(ank[0], side);
  };
  if (mode === "sit" || mode === "crouch") {
    const keepRot = p.rot; p.rot = null;
    for (const side of [-1, 1]) seatLeg(side, false);
    p.rot = keepRot;
  }
  // lower garment (fiksi): hem over upper legs, stick legs below
  const keepRotSkirt = p.rot; if (mode === "crouch") p.rot = null; // Gate3-v17: rok/sarung jongkok jatuh tegak, tidak ikut miring badan
  if (o.lower && mode !== "fall" && !dress) {
    const lc = o.lowerCol ?? o.pants, lc2 = o.lowerCol2 ?? shade(lc, 0.75);
    if (o.lower === "sarung" || o.lower === "skirt") {
      // Gate3-v15: hem duduk tepat di atas lutut (betis kulit keluar di
      // bawahnya), jongkok hem di tengah betis tapi betis di sisi luar rok,
      // berdiri hem 0,42HH dengan betis+sepatu digambar ulang di bawahnya.
      const hemY = mode === "sit" ? sole - 0.55 * HH : mode === "crouch" ? sole - 0.34 * HH : sole - 0.42 * HH;
      const topY = mode === "sit" ? torsoBot - 0.30 * HH : mode === "crouch" ? torsoBot - 0.18 * HH : torsoBot - 0.16 * HH;
      const hw = mode === "sit" ? 1.02 : mode === "crouch" ? 1.12 : 1.0; // Gate3-v17: rok/sarung jongkok jatuh lebar di antara lutut, lutut di luar hem
      const midY = topY + (hemY - topY) * 0.55;
      const pts: P2[] = [[tcx - 0.9 * T.a, topY], [tcx + 0.9 * T.a, topY],
        [tcx + hw * T.a, midY], [tcx + (hw - 0.08) * T.a, hemY],
        [tcx - (hw - 0.08) * T.a, hemY], [tcx - hw * T.a, midY]];
      p.gradFill(pts, lc, mul(lc, SH_CLOTH), light);
      p.clip(pts, () => {
        const pat = o.lowerPattern ?? "stripe";
        if (pat === "stripe" || pat === "plaid") for (let i = -2; i <= 2; i++) p.band([[tcx + i * 0.42 * T.a, topY - 4 * u], [tcx + i * 0.5 * T.a, hemY + 4 * u]], lc2, 3.2 * u, 0.8 * u);
        if (pat === "plaid") for (let i = 0; i < 3; i++) p.band([[tcx - 1.2 * T.a, topY + (0.18 + i * 0.22) * HH], [tcx + 1.2 * T.a, topY + (0.18 + i * 0.22) * HH]], lc2, 3 * u, 0.8 * u);
        if (pat === "dots") for (let ry = 0; ry < 3; ry++) for (let rx = -2; rx <= 2; rx++)
          p.dot(tcx + rx * 0.42 * T.a + (ry % 2) * 0.2 * T.a, topY + (0.16 + ry * 0.2) * HH, 3.6 * u, lc2);
        p.band([[tcx - 1.2 * T.a, hemY - 0.07 * HH], [tcx + 1.2 * T.a, hemY - 0.07 * HH]], lc2, pat === "hem" ? 7 * u : 4 * u, 0.8 * u);
      });
      p.poly(pts, null, ow * 0.9);
    } else if ((o.lower === "shorts" || o.lower === "threequarter") && mode !== "sit" && mode !== "crouch") {
      // duduk/jongkok: paha tebal berwarna celana itu sendiri (seatLeg),
      // bukan persegi panjang tegak yang menelan lutut.
      const hemY = o.lower === "shorts" ? torsoBot + 0.34 * HH : sole - 0.34 * HH, topY = torsoBot - 0.16 * HH;
      for (const side of [-1, 1]) {
        const pts: P2[] = [[tcx + side * 0.06 * T.a, topY], [tcx + side * 0.94 * T.a, topY], [tcx + side * 0.98 * T.a, hemY], [tcx + side * 0.12 * T.a, hemY]];
        p.gradFill(pts, lc, mul(lc, SH_CLOTH), light); p.poly(pts, null, ow * 0.85);
      }
      p.band([[tcx - 0.95 * T.a, topY + 2 * u], [tcx + 0.95 * T.a, topY + 2 * u]], shade(lc, 0.8), 5 * u, 1 * u);
    }
  }
  p.rot = keepRotSkirt;
  if (mode === "sit" || mode === "crouch") {
    const keepRot2 = p.rot; p.rot = null;
    for (const side of [-1, 1]) seatLeg(side, true); // betis+telapak di depan hem, dua kaki selalu terbaca
    p.rot = keepRot2;
  } else if ((o.lower === "skirt" || o.lower === "sarung") && mode !== "fall" && !dress) {
    // Gate3-v15 berdiri rok/sarung: dua betis kulit keluar hem + sepatu
    // elips napak lantai (Bu Lastri/Pak Darma/warga tidak lagi tanpa kaki).
    const keepRot3 = p.rot; p.rot = null;
    const hemY = sole - 0.42 * HH;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      // anim-v3: betis rok/sarung ikut walk cycle (angkat bergantian + stride)
      const up = mode === "stroll" || mode === "march" ? Math.max(0, Math.sin(two * (phase + ph))) * 30 : 0;
      const sx = mode === "stroll" || mode === "march" ? Math.cos(two * (phase + ph)) * 13 : 0;
      const top: P2 = [300 + side * 40 + sx * 0.4, hemY - 8], ank: P2 = [300 + side * 52 + sx, sole - 24 - up];
      p.stroke([top, ank], legW * 1.7, INK); p.stroke([top, ank], legW * 1.32, skin);
      if (up > 2) footStroke(p, [ank[0] - 16, ank[1] + 16], [ank[0] + 26, ank[1] + 18], footW, footCol);
      else shoe(ank[0], side);
    }
    p.rot = keepRot3;
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front) {
    drawArm(a); if (opts.pose) {
      if (opts.pose === "point" && a.pts[2][0] > 300) p.stroke([[a.pts[2][0] + 6 * u, a.pts[2][1] - 2 * u], [a.pts[2][0] + 24 * u, a.pts[2][1] - 4 * u]], 4.5 * u); }
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "peci" && o.hat !== "hijab";
  if (opts.back) {
    // back of head: hair / hijab / peci covers, no face
    const bc = o.hat === "hijab" ? o.cap! : o.hat === "peci" ? skin : (o.hair ?? "#2a201a");
    if (o.hat !== "peci") { const bp = blobPts(300, hc, { ...H, a: H.a * 1.01, b: H.b * 1.01 }); p.shadedFill(bp, bc, mul(bc, SH_CLOTH), light, H.a); p.inkRing(bp, ow, thick); hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
      if (o.hat === "hair") { const u3 = W / 100; for (const dx of [-24, 0, 24]) p.arc(300 + dx * u3, hc + 6 * u3, 20 * u3, 34 * u3, 200, 340, 2.2 * u3, "#4a3826"); } }
  } else {
    faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", seed, opts.mouthOpen ?? false);
    const u2 = W / 100, fx2 = 300 + 7 * u2 * facing;
    if (o.beard) { p.arc(fx2, hc + 26 * u2, 26 * u2, 20 * u2, 15, 165, 7 * u2, o.beard); p.arc(fx2, hc + 30 * u2, 20 * u2, 15 * u2, 20, 160, 5 * u2, o.beard); }
    if (o.glasses) { for (const sd of [-1, 1]) { p.ell(fx2 + sd * 14 * u2, hc, 15 * u2, 13 * u2, null, 3.6 * u2); p.stroke([[fx2 + sd * 29 * u2, hc - 3 * u2], [fx2 + sd * 46 * u2, hc - 6 * u2]], 3 * u2); } p.stroke([[fx2 - 3 * u2, hc - 4 * u2], [fx2 + 3 * u2, hc - 4 * u2]], 3.4 * u2); }
  }
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push" | "ride"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
  mouthOpen?: boolean;
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a * (0.99 + 0.02 * rnd(seed, 41)), 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "ride") {
    hipY = sole - 335; // jok motor ~0,74 m; kepala tidak lebih tinggi dari berdiri
    legs.push({ ank: [300 + 44 * u, sole - 208], pitch: 0, near: false }, { ank: [300 + 54 * u, sole - 200], pitch: 0, near: true }); // pergelangan di pijakan motor (Gate3-v11)
    lean = 9;
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - (mode === "ride" ? 1.08 : Bd.torso) * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "ride" ? ([300 + (L.near ? 62 : 52) * u, hipY + 58] as P2) // lutut tekuk di depan pinggul, betis tegak ke pijakan: bukan kaki diagonal melintasi badan motor (Gate3-v11)
      : mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], (mode === "ride" ? 11 : 7.6) * u, L.near ? nearCol : farCol); // kaki ride tebal terbaca di pijakan
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      (mode === "ride" ? 10 : 7.5) * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.16), farArm = mix(o.jacket, INK, 0.42);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push" || mode === "ride") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  const drawSideArm = (a: [P2, P2, P2], col: string) => {
    p.stroke([a[0], a[1]], 13.5 * u, INK); p.stroke([a[0], a[1]], 9.4 * u, col);
    p.dot(a[1][0], a[1][1], 7.2 * u, INK); p.dot(a[1][0], a[1][1], 4.9 * u, col);
    const W: P2 = [a[1][0] + (a[2][0] - a[1][0]) * 0.82, a[1][1] + (a[2][1] - a[1][1]) * 0.82];
    p.stroke([a[1], W], 11.5 * u, INK); p.stroke([a[1], W], 7.8 * u, col);
    p.stroke([W, a[2]], 10 * u, INK); p.stroke([W, a[2]], 6.6 * u, skin);
    p.dot(a[2][0], a[2][1], 9.6 * u, INK); p.dot(a[2][0], a[2][1], 6.4 * u, skin);
  };
  if (far) drawSideArm(far, farArm);
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (o.lower === "sarung" || o.lower === "skirt") {
    const lc = o.lowerCol ?? o.pants, hemY = sole - 0.42 * HH, topY = torsoBot - 0.16 * HH;
    const pts: P2[] = [[tcx - 0.95 * T.a, topY], [tcx + 0.95 * T.a, topY], [tcx + 1.05 * T.a, hemY], [tcx - 1.05 * T.a, hemY]];
    p.gradFill(pts, lc, mul(lc, SH_CLOTH), light);
    p.clip(pts, () => {
      const lc2 = o.lowerCol2 ?? shade(lc, 0.75), pat = o.lowerPattern ?? "stripe";
      if (pat === "plaid") { for (const dx of [-0.5, 0, 0.5]) p.band([[tcx + dx * T.a, topY - 4 * u], [tcx + dx * T.a, hemY + 4 * u]], lc2, 3.2 * u, 0.8 * u);
        for (let i = 0; i < 3; i++) p.band([[tcx - 1.2 * T.a, topY + (0.18 + i * 0.22) * HH], [tcx + 1.2 * T.a, topY + (0.18 + i * 0.22) * HH]], lc2, 3 * u, 0.8 * u); }
      if (pat === "dots") for (let ry = 0; ry < 3; ry++) for (const dx of [-0.55, 0, 0.55])
        p.dot(tcx + dx * T.a + (ry % 2) * 0.18 * T.a, topY + (0.16 + ry * 0.2) * HH, 3.6 * u, lc2);
      p.band([[tcx - 1.1 * T.a, hemY - 0.07 * HH], [tcx + 1.1 * T.a, hemY - 0.07 * HH]], lc2, pat === "hem" ? 7 * u : 4 * u, 0.8 * u);
    });
    p.poly(pts, null, ow * 0.9);
    // Gate3-v15 samping rok/sarung: dua betis kulit keluar hem (dekat+ jauh
    // terpisah) + sepatu elips napak, tidak berhenti di hem.
    if (mode === "stand" || mode === "march") for (const [dx, col, ph] of [[-20, shade(skin, 0.82), 0.5], [24, skin, 0]] as const) {
      const mUp = mode === "march" ? Math.max(0, Math.sin(two * (phase + ph))) * 34 : 0;
      const mSx = mode === "march" ? Math.cos(two * (phase + ph)) * 46 : 0;
      const top: P2 = [300 + dx + mSx * 0.35, hemY - 6], ank: P2 = [300 + dx + (mode === "march" ? dx * 0.9 : 4) + mSx, sole - 22 - mUp];
      p.stroke([top, ank], 12.5 * u, INK); p.stroke([top, ank], 9.5 * u, col);
      p.ell(ank[0] + 10, ank[1] + 10, 30, 13, footCol, 4.2 * u);
      p.stroke([[ank[0] - 16, ank[1] + 18], [ank[0] + 36, ank[1] + 18]], 3.4 * u, "#e8dcc2");
    }
  } else if (o.lower === "shorts" || o.lower === "threequarter") {
    const lc = o.lowerCol ?? o.pants, hemY = o.lower === "shorts" ? torsoBot + 0.34 * HH : sole - 0.34 * HH, topY = torsoBot - 0.16 * HH;
    const pts: P2[] = [[tcx - 0.9 * T.a, topY], [tcx + 0.9 * T.a, topY], [tcx + 0.95 * T.a, hemY], [tcx - 0.95 * T.a, hemY]];
    p.gradFill(pts, lc, mul(lc, SH_CLOTH), light); p.poly(pts, null, ow * 0.85);
    if (mode === "stand") for (const dx of [-18, 22]) { // betis+sepatu samping terbaca di bawah hem
      p.stroke([[300 + dx, hemY - 4], [300 + dx + 3, sole - 22]], 12 * u, INK);
      p.stroke([[300 + dx, hemY - 4], [300 + dx + 3, sole - 22]], 9 * u, o.lower === "shorts" ? skin : nearCol);
      p.ell(300 + dx + 13, sole - 12, 29, 13, footCol, 4.2 * u);
      p.stroke([[300 + dx - 13, sole - 4], [300 + dx + 39, sole - 4]], 3.4 * u, "#e8dcc2");
    }
  }
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  drawSideArm(near, armCol);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "peci" && o.hat !== "hijab";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout", opts.mouthOpen ?? false);
  if (o.beard) p.arc(hx + 24 * u, hc + 28 * u, 20 * u, 16 * u, 10, 160, 6 * u, o.beard);
  if (o.glasses) { p.ell(hx + 27 * u, hc, 15 * u, 13 * u, null, 3.6 * u); p.stroke([[hx + 12 * u, hc - 4 * u], [hx - 30 * u, hc - 7 * u]], 3 * u); }
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
