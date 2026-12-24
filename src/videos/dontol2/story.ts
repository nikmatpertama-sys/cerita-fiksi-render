// Dontol2 (ending v2) Tahap 2-3: daftar still scene kunci Gate 3.
// Satu frame = satu still landscape 1280x720. Kondisi cahaya dinyatakan per still
// (skill Tahap 3a): day/golden preset CAS exact; interiorDay/interiorLamp/night
// turunan tertulis; interiorSenja = golden dominan dari bukaan terlihat.
// Animasi Tahap 5 nanti dibangun dari kode cast+world terkunci ini.
export const FPS = 30;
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

export type LightCond = "day" | "golden" | "interiorDay" | "interiorLamp" | "interiorSenja" | "night";
export type StillDef = {
  id: number; scene: string; light: LightCond;
  cam: V3; look: V3; fov: number;
};
/** frame 0..41 = still Gate 3 v2 (lihat world.ts buildStill); kamera dekat, foreground kosong dihilangkan */
export const STILLS: StillDef[] = [
  { id: 0, scene: "rapat-senin", light: "interiorDay", cam: [0.2, 1.78, 4.7], look: [-0.25, 1.12, -1.3], fov: 44 },
  { id: 1, scene: "rapat-rabu", light: "interiorDay", cam: [0.2, 1.78, 4.7], look: [-0.25, 1.12, -1.3], fov: 44 },
  { id: 2, scene: "halaman-flashback", light: "golden", cam: [0.2, 1.95, 5.9], look: [-0.35, 1.0, -1.4], fov: 44 },
  { id: 3, scene: "meja-makan", light: "interiorLamp", cam: [0.15, 1.68, 4.0], look: [0, 1.0, -1.0], fov: 44 },
  { id: 4, scene: "meja-nadia", light: "interiorDay", cam: [0.35, 1.72, 3.7], look: [-0.45, 1.05, -1.15], fov: 44 },
  { id: 5, scene: "agen-sore", light: "interiorSenja", cam: [0.35, 1.88, 5.1], look: [-0.25, 1.08, -1.5], fov: 44 },
  { id: 6, scene: "teras-malam", light: "night", cam: [0.15, 1.62, 2.7], look: [-0.35, 0.95, -2.3], fov: 44 },
  { id: 7, scene: "buku-ambil", light: "interiorDay", cam: [1.75, 1.72, 2.5], look: [1.15, 0.95, -0.75], fov: 42 },
  { id: 8, scene: "buku-pakai", light: "interiorDay", cam: [1.75, 1.72, 2.5], look: [1.15, 0.95, -0.75], fov: 42 },
  { id: 9, scene: "buku-parkir", light: "interiorDay", cam: [1.75, 1.72, 2.5], look: [1.15, 0.95, -0.75], fov: 42 },
  { id: 10, scene: "laptop-ambil", light: "interiorDay", cam: [-0.15, 1.7, 2.6], look: [-0.95, 1.0, -1.0], fov: 42 },
  { id: 11, scene: "laptop-pakai", light: "interiorDay", cam: [-0.15, 1.7, 2.6], look: [-0.95, 1.0, -1.0], fov: 42 },
  { id: 12, scene: "laptop-parkir", light: "interiorDay", cam: [-0.15, 1.7, 2.6], look: [-0.95, 1.0, -1.0], fov: 42 },
  { id: 13, scene: "catatan-ambil", light: "interiorLamp", cam: [1.55, 1.7, 2.7], look: [0.85, 0.95, -0.95], fov: 42 },
  { id: 14, scene: "catatan-pakai", light: "interiorLamp", cam: [1.55, 1.7, 2.7], look: [0.85, 0.95, -0.95], fov: 42 },
  { id: 15, scene: "catatan-parkir", light: "interiorLamp", cam: [1.55, 1.7, 2.7], look: [0.85, 0.95, -0.95], fov: 42 },
  { id: 16, scene: "label-ambil", light: "interiorSenja", cam: [1.35, 1.82, 2.9], look: [0.65, 1.05, -1.2], fov: 42 },
  { id: 17, scene: "label-pakai", light: "interiorSenja", cam: [1.35, 1.82, 2.9], look: [0.65, 1.05, -1.2], fov: 42 },
  { id: 18, scene: "label-parkir", light: "interiorSenja", cam: [1.35, 1.82, 2.9], look: [0.65, 1.05, -1.2], fov: 42 },
  { id: 19, scene: "motor-ambil", light: "golden", cam: [0.25, 1.72, 4.7], look: [-0.45, 0.92, -0.85], fov: 44 },
  { id: 20, scene: "motor-pakai", light: "golden", cam: [0.25, 1.72, 4.7], look: [-0.45, 0.92, -0.85], fov: 44 },
  { id: 21, scene: "motor-parkir", light: "golden", cam: [0.25, 1.72, 4.7], look: [-0.45, 0.92, -0.85], fov: 44 },
  { id: 22, scene: "serah-buku", light: "golden", cam: [0.45, 1.75, 4.4], look: [0.1, 1.0, -1.5], fov: 44 },
  { id: 23, scene: "ponsel", light: "interiorDay", cam: [0.85, 1.72, 2.6], look: [0.35, 1.05, -1.0], fov: 42 },
  { id: 24, scene: "tepuk-bahu", light: "interiorDay", cam: [0.3, 1.75, 4.2], look: [0.1, 1.1, -1.5], fov: 44 },
  { id: 25, scene: "teh-antar", light: "night", cam: [0.2, 1.65, 2.9], look: [-0.3, 0.95, -2.2], fov: 44 },
  { id: 26, scene: "tarif-warga", light: "interiorSenja", cam: [1.9, 1.85, 3.4], look: [1.15, 1.15, -1.7], fov: 44 },
  { id: 27, scene: "ekspresi-Dontol", light: "interiorDay", cam: [0, 1.62, 4.3], look: [0, 1.02, -1.25], fov: 44 },
  { id: 28, scene: "ekspresi-Raka", light: "interiorDay", cam: [0, 1.62, 4.3], look: [0, 1.02, -1.25], fov: 44 },
  { id: 29, scene: "ekspresi-BuSari", light: "interiorDay", cam: [0, 1.62, 4.3], look: [0, 1.02, -1.25], fov: 44 },
  { id: 30, scene: "ekspresi-PakDarma", light: "interiorDay", cam: [0, 1.62, 4.3], look: [0, 1.02, -1.25], fov: 44 },
  { id: 31, scene: "ekspresi-BuLastri", light: "interiorDay", cam: [0, 1.62, 4.3], look: [0, 1.02, -1.25], fov: 44 },
  { id: 32, scene: "ekspresi-Dimas", light: "interiorDay", cam: [0, 1.62, 4.3], look: [0, 1.02, -1.25], fov: 44 },
  { id: 33, scene: "ekspresi-Nadia", light: "interiorDay", cam: [0, 1.62, 4.3], look: [0, 1.02, -1.25], fov: 44 },
  { id: 34, scene: "pose-Dontol", light: "golden", cam: [0, 1.78, 5.0], look: [0, 0.98, -1.5], fov: 44 },
  { id: 35, scene: "pose-Raka", light: "golden", cam: [0, 1.78, 5.0], look: [0, 0.98, -1.5], fov: 44 },
  { id: 36, scene: "pose-BuSari", light: "golden", cam: [0, 1.78, 5.0], look: [0, 0.98, -1.5], fov: 44 },
  { id: 37, scene: "pose-PakDarma", light: "golden", cam: [0, 1.78, 5.0], look: [0, 0.98, -1.5], fov: 44 },
  { id: 38, scene: "pose-BuLastri", light: "golden", cam: [0, 1.78, 5.0], look: [0, 0.98, -1.5], fov: 44 },
  { id: 39, scene: "pose-Dimas", light: "golden", cam: [0, 1.78, 5.0], look: [0, 0.98, -1.5], fov: 44 },
  { id: 40, scene: "pose-Nadia", light: "golden", cam: [0, 1.78, 5.0], look: [0, 0.98, -1.5], fov: 44 },
  { id: 41, scene: "skala-identitas", light: "golden", cam: [0.35, 1.72, 5.6], look: [0.35, 1.02, -1.75], fov: 44 },
]
export const TOTAL = STILLS.length;
export const stillAt = (f: number): StillDef => STILLS[Math.min(TOTAL - 1, Math.max(0, Math.floor(f)))];
