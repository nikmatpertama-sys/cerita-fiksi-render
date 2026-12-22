// Anton episode animation timeline (Tahap 5): VO Gemini 110.18s @30fps = 3306 frames.
// Shots = continuous interactions; xfade only at time/weather jumps (flashback, hari 1/2/3,
// hujan sore, reveal seminggu kemudian, resolusi). Camera grammar CAS: smootherstep glides,
// creeping holds (every key segment dollies), punch push-in to introduced items, roll 4-4.6deg,
// DOF per beat. Landscape 1280x720, pixel params scale height/1920 (fiksi prinsip 6).
export const FPS = 30;
export const TOTAL = 3306;
export const D0 = 0;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const lin = (pts: [number, number][], t: number) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) {
    const [t0, v0] = pts[i - 1], [t1, v1] = pts[i];
    return v0 + (v1 - v0) * ((t - t0) / Math.max(1e-6, t1 - t0));
  }
  return pts[pts.length - 1][1];
};
// VO segment start frames (TIMING-GEMINI.md x30): seg01..seg18
export const SEG = [0, 184, 754, 880, 1020, 1126, 1238, 1382, 1442, 1515, 1635, 1683, 1842, 1884, 2210, 2320, 2598, 2923];
export const segAt = (f: number) => { let s = 1; SEG.forEach((a, i) => { if (f >= a) s = i + 1; }); return s; };
export const segU = (f: number) => { const s = segAt(f), a = SEG[s - 1], b = SEG[s] ?? TOTAL; return clamp01((f - a) / Math.max(1, b - a)); };

export type Light = "day" | "golden" | "rain";
export type Variant = "hook" | "premis" | "asal" | "hari1" | "hari2" | "hari3" | "hujan" | "reveal" | "resolusi" | "moral";
export type ShotDef = { id: number; a: number; b: number; light: Light; variant: Variant; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 184, light: "day", variant: "hook" },        // seg01 warga hook
  { id: 2, a: 184, b: 754, light: "day", variant: "premis" },    // seg02 premis+rahasia
  { id: 3, a: 754, b: 1126, light: "day", variant: "asal" },     // seg03-05 asal-usul+ibu+ember ikut
  { id: 4, a: 1126, b: 1442, light: "day", variant: "hari1" },   // seg06-08 10 kartu
  { id: 5, a: 1442, b: 1683, light: "day", variant: "hari2" },   // seg09-11 20 kartu
  { id: 6, a: 1683, b: 1884, light: "day", variant: "hari3" },   // seg12-13 30 kartu
  { id: 7, a: 1884, b: 2210, light: "rain", variant: "hujan" },  // seg14 hujan, 9 kartu hilang
  { id: 8, a: 2210, b: 2598, light: "day", variant: "reveal" },  // seg15-16 petugas+reaksi
  { id: 9, a: 2598, b: 2923, light: "day", variant: "resolusi" },// seg17 sepatu, tetap kerja
  { id: 10, a: 2923, b: 3306, light: "day", variant: "moral" },  // seg18 moral+CTA, kontinu dari resolusi
];
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8 };
export const FLASH_AT = 99999;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const s = shotAt(f), x = XFADE[s.id] ?? 0;
  if (x && f < s.a + x && s.id > 1) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - s.a + 1) / x }];
  return [{ id: s.id, alpha: 1 }];
};

// Anton track: [frame,x,y,z] keyframes, smootherstep between; pond bob added when in water (y<0).
const ANTON_KEYS: [number, number, number, number][] = [
  [0, -2.7, -1.0, 3.1], [70, -2.7, -0.55, 3.1], [184, -2.7, -0.55, 3.1],
  [380, -2.4, -0.5, 2.6], [560, -1.2, -0.5, 3.4], [700, 0.0, -0.5, 4.1], [754, 0.0, -0.5, 4.1],
  [820, 0.2, 0.55, 5.9], [1020, 0.2, 0.55, 5.9], [1126, -2.4, -0.5, 2.6],
  [1200, 0.0, -0.5, 4.1], [1238, 0.0, -0.5, 4.1], [1382, -2.4, -0.5, 2.6], [1442, -2.4, -0.5, 2.6],
  [1490, 0.0, -0.5, 4.1], [1515, 0.0, -0.5, 4.1], [1635, -2.4, -0.5, 2.6], [1683, -2.4, -0.5, 2.6],
  [1750, 0.0, -0.5, 4.1], [1800, 0.0, -0.5, 4.1], [1842, -2.4, -0.5, 2.6], [1884, -2.4, -0.5, 2.6],
  [1960, -1.4, 0.03, 7.65], [2209, 2.1, 0.03, 7.65],
  [2210, 0.7, 0.55, 5.95], [2598, 0.7, 0.55, 5.95], [2660, 1.1, 0.55, 5.95],
  [2850, 1.1, 0.55, 5.95], [2923, -2.2, -0.5, 2.8], [3306, -2.2, -0.5, 2.8],
];
export const antonAt = (f: number): V3 => {
  let i = 0; while (i < ANTON_KEYS.length - 2 && f > ANTON_KEYS[i + 1][0]) i++;
  const a = ANTON_KEYS[i], b = ANTON_KEYS[i + 1], u = glide((f - a[0]) / Math.max(1, b[0] - a[0]));
  const y = a[2] + (b[2] - a[2]) * u;
  return [a[1] + (b[1] - a[1]) * u, y + (y < 0 ? Math.sin(f / 10) * 0.035 : 0), a[3] + (b[3] - a[3]) * u];
};
export const antonMoving = (f: number) => {
  const a = antonAt(Math.max(0, f - 3)), b = antonAt(f + 3);
  return Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.02;
};

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
// camera keys per shot: [u, pos, look, fov]; punch keys sit on item-introduction words
type CamKey = [number, V3, V3, number];
const CAMS: Record<number, CamKey[]> = {
  1: [[0, [7.6, 3.0, 13.0], [-1.2, 0.8, 2.6], 42], [0.55, [6.9, 2.8, 12.0], [-1.8, 0.8, 3.2], 41], [1, [6.5, 2.7, 11.5], [-2.2, 0.85, 3.4], 40]],
  2: [[0, [6.5, 2.7, 11.5], [-2.2, 0.85, 3.4], 40], [0.35, [3.4, 2.0, 9.2], [-1.6, 0.6, 2.6], 40],
      [0.68, [2.2, 1.8, 8.6], [-0.7, 0.5, 3.2], 39], [0.88, [3.6, 1.9, 9.6], [1.35, 0.85, 5.7], 38], [1, [3.9, 2.0, 10.0], [1.2, 0.9, 5.5], 39]],
  3: [[0, [4.6, 2.3, 11.4], [0.4, 1.0, 5.8], 40], [0.45, [3.6, 2.0, 10.2], [0.7, 1.05, 5.9], 39],
      [0.75, [3.9, 1.9, 10.0], [1.05, 0.8, 5.9], 38], [1, [5.2, 2.3, 11.4], [-1.2, 0.7, 3.6], 40]],
  4: [[0, [4.8, 2.2, 10.8], [0.2, 0.7, 4.6], 40], [0.3, [3.7, 1.9, 9.7], [1.35, 0.85, 5.7], 38],
      [0.62, [5.6, 2.4, 11.2], [2.6, 1.1, 5.9], 40], [1, [3.4, 2.0, 9.4], [-1.7, 0.7, 3.0], 39]],
  5: [[0, [4.8, 2.2, 10.8], [0.2, 0.7, 4.6], 40], [0.28, [3.7, 1.9, 9.7], [1.35, 0.85, 5.7], 38],
      [0.6, [5.6, 2.4, 11.2], [2.6, 1.1, 5.9], 40], [1, [3.4, 2.0, 9.4], [-1.7, 0.7, 3.0], 39]],
  6: [[0, [4.8, 2.2, 10.8], [0.2, 0.7, 4.6], 40], [0.32, [3.6, 1.85, 9.5], [1.35, 0.85, 5.7], 37],
      [0.66, [5.8, 2.5, 11.4], [2.8, 1.1, 5.9], 41], [1, [3.3, 1.95, 9.2], [-1.6, 0.7, 3.6], 39]],
  7: [[0, [5.4, 2.5, 12.6], [0.6, 0.5, 6.6], 42], [0.35, [3.2, 2.1, 12.2], [-0.8, 0.45, 7.4], 41],
      [0.75, [4.6, 2.2, 12.4], [1.2, 0.45, 7.4], 41], [1, [5.2, 2.4, 12.2], [1.8, 0.6, 7.2], 42]],
  8: [[0, [7.0, 2.8, 12.2], [1.2, 1.0, 5.8], 42], [0.3, [5.6, 2.4, 11.0], [2.7, 1.15, 5.9], 40],
      [0.58, [4.8, 2.2, 10.6], [0.6, 1.05, 5.9], 40], [1, [4.4, 2.1, 10.2], [-0.6, 1.0, 5.9], 40]],
  9: [[0, [5.2, 2.4, 11.2], [0.4, 0.95, 5.9], 40], [0.3, [3.9, 1.9, 10.0], [0.25, 0.7, 6.2], 38],
      [0.68, [4.6, 2.2, 10.8], [0.9, 1.0, 5.9], 40], [1, [5.6, 2.5, 11.6], [-1.2, 0.7, 3.8], 41]],
  10: [[0, [5.6, 2.5, 11.6], [-1.2, 0.7, 3.8], 41], [0.5, [6.4, 2.8, 12.4], [-0.8, 0.85, 4.4], 42],
       [1, [7.2, 3.1, 13.2], [-0.4, 0.9, 4.8], 43]],
};
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], keys = CAMS[id], u = clamp01((f - s.a) / Math.max(1, s.b - s.a - 1));
  let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], t = glide((u - a[0]) / Math.max(1e-6, b[0] - a[0]));
  // impact kick at ember tip (seg14 start) + reveal word: flip-sign, decays in 7 frames (CAS KICKS)
  const kick = [1884, 2210].reduce((k, at) => { const d = f - at; return d >= 0 && d < 7 ? k + (d % 2 ? -1 : 1) * 0.012 * (1 - d / 7) : k; }, 0);
  return {
    pos: lerp3(a[1], b[1], t), look: lerp3(a[2], b[2], t),
    fov: a[3] + (b[3] - a[3]) * t,
    roll: 0.072 * Math.sin(Math.PI * u) * (id % 2 ? 1 : -1) + kick,
  };
};
export const keyEnd = (id: number, f: number) => f >= SHOTS[id - 1].b - 1;

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const DOF: Record<number, { cInf: number; focus: V3 }> = {
  1: { cInf: 0, focus: [-2, 1, 3] }, 2: { cInf: 11, focus: [-1.4, 0.8, 3] },
  3: { cInf: 11, focus: [0.7, 1.1, 5.9] }, 4: { cInf: 11, focus: [0.4, 0.9, 5] },
  5: { cInf: 11, focus: [0.4, 0.9, 5] }, 6: { cInf: 12, focus: [0.4, 0.9, 5] },
  7: { cInf: 10, focus: [0.4, 0.7, 7.4] }, 8: { cInf: 10, focus: [1.2, 1.2, 5.9] },
  9: { cInf: 11, focus: [0.5, 1, 5.9] }, 10: { cInf: 5, focus: [-1.6, 0.9, 3.4] },
};
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  const d = DOF[shotAt(f).id];
  return { cInf: d.cInf, focus: () => d.focus };
};

export const FOREGROUND: { kit: string; pos: V3; s?: number; yaw?: number; a: number; b: number }[] = [
  { kit: "plant_bushLarge", pos: [8.8, 0.1, 12.6], s: 0.9, yaw: 0.6, a: 0, b: 754 },
  { kit: "grass_large", pos: [5.2, 0.2, 12.0], s: 0.9, yaw: 1.2, a: 1884, b: 2210 },
  { kit: "plant_bush", pos: [6.4, 0.1, 11.6], s: 1.0, yaw: -0.4, a: 2598, b: 3306 },
];
