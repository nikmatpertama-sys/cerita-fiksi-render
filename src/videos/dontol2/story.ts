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
/** frame 0..24 = still Gate 3 (lihat world.ts buildStill) */
export const STILLS: StillDef[] = [
  { id: 0, scene: "rapat-senin", light: "interiorDay", cam: [0.4, 2.0, 6.4], look: [-0.2, 1.25, -1.2], fov: 42 },
  { id: 1, scene: "rapat-rabu", light: "interiorDay", cam: [0.4, 2.0, 6.4], look: [-0.2, 1.25, -1.2], fov: 42 },
  { id: 2, scene: "halaman-flashback", light: "golden", cam: [0.8, 2.3, 8.6], look: [-0.4, 1.1, -1.6], fov: 42 },
  { id: 3, scene: "meja-makan", light: "interiorLamp", cam: [0.3, 2.0, 5.6], look: [0, 1.05, -0.8], fov: 42 },
  { id: 4, scene: "meja-nadia", light: "interiorDay", cam: [0.5, 1.95, 5.2], look: [-0.3, 1.15, -1.0], fov: 42 },
  { id: 5, scene: "agen-sore", light: "interiorSenja", cam: [0.6, 2.15, 7.0], look: [-0.3, 1.15, -1.4], fov: 42 },
  { id: 6, scene: "teras-malam", light: "night", cam: [0.5, 1.9, 6.2], look: [-0.3, 1.05, -1.2], fov: 42 },
  { id: 7, scene: "buku-ambil", light: "interiorDay", cam: [1.9, 1.75, 3.4], look: [1.55, 1.0, -0.4], fov: 40 },
  { id: 8, scene: "buku-pakai", light: "interiorDay", cam: [1.9, 1.75, 3.4], look: [1.55, 1.0, -0.4], fov: 40 },
  { id: 9, scene: "buku-parkir", light: "interiorDay", cam: [1.9, 1.75, 3.4], look: [1.55, 1.0, -0.4], fov: 40 },
  { id: 10, scene: "laptop-ambil", light: "interiorDay", cam: [-0.7, 1.8, 3.6], look: [-0.95, 1.05, -0.6], fov: 40 },
  { id: 11, scene: "laptop-pakai", light: "interiorDay", cam: [-0.7, 1.8, 3.6], look: [-0.95, 1.05, -0.6], fov: 40 },
  { id: 12, scene: "laptop-parkir", light: "interiorDay", cam: [-0.7, 1.8, 3.6], look: [-0.95, 1.05, -0.6], fov: 40 },
  { id: 13, scene: "catatan-ambil", light: "interiorLamp", cam: [1.6, 1.8, 3.8], look: [1.25, 1.0, -0.5], fov: 40 },
  { id: 14, scene: "catatan-pakai", light: "interiorLamp", cam: [1.6, 1.8, 3.8], look: [1.25, 1.0, -0.5], fov: 40 },
  { id: 15, scene: "catatan-parkir", light: "interiorLamp", cam: [1.6, 1.8, 3.8], look: [1.25, 1.0, -0.5], fov: 40 },
  { id: 16, scene: "label-ambil", light: "interiorSenja", cam: [1.4, 1.9, 4.2], look: [0.9, 1.1, -0.8], fov: 40 },
  { id: 17, scene: "label-pakai", light: "interiorSenja", cam: [1.4, 1.9, 4.2], look: [0.9, 1.1, -0.8], fov: 40 },
  { id: 18, scene: "label-parkir", light: "interiorSenja", cam: [1.4, 1.9, 4.2], look: [0.9, 1.1, -0.8], fov: 40 },
  { id: 19, scene: "motor-ambil", light: "golden", cam: [0.6, 2.1, 7.4], look: [-0.6, 1.0, -1.0], fov: 42 },
  { id: 20, scene: "motor-pakai", light: "golden", cam: [0.6, 2.1, 7.4], look: [-0.6, 1.0, -1.0], fov: 42 },
  { id: 21, scene: "motor-parkir", light: "golden", cam: [0.6, 2.1, 7.4], look: [-0.6, 1.0, -1.0], fov: 42 },
  { id: 22, scene: "ekspresi", light: "interiorDay", cam: [0, 1.95, 7.6], look: [0, 1.15, -1.4], fov: 42 },
  { id: 23, scene: "pose-view", light: "golden", cam: [0, 2.05, 7.8], look: [0, 1.05, -1.2], fov: 42 },
  { id: 24, scene: "skala-identitas", light: "golden", cam: [0, 2.0, 8.4], look: [0, 1.1, -1.4], fov: 42 },
];
export const TOTAL = STILLS.length;
export const stillAt = (f: number): StillDef => STILLS[Math.min(TOTAL - 1, Math.max(0, Math.floor(f)))];
