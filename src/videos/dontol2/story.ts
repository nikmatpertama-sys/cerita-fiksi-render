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
/** frame 0..75 = still Gate 3 v9 (fix GATE3-v8 FAIL 8 item; 70-75 bukti urutan close kontak baru). Riwayat v8: characters
 *  6->>=7, skor lain dipertahankan): handTo proyeksi exact (yaw billboard
 *  dihitung, clamp lengan wajar) + staging tokoh dekat itemnya, pulpen/pensil
 *  ukuran nyata, lightPatch meja dihapus (badan bawah transparan), apron meja
 *  menutup kaki duduk, flashback hitung menunjuk + meja kecil buku/pensil di
 *  depan + serah kontak pensil terjepit tegak, antrean agen angkat beras/
 *  paket + penanya di antrean + label diambil-ditempel tangan Dimas, pulpen
 *  Nadia di baris kode + Dontol menulis kontak halaman + buku agen di stand
 *  miring terbaca, ketuk pulpen Bu Sari ujung sentuh meja, piring+sendok Bu
 *  Lastri bebas bakul, laptop Raka kontak tangan + helm rendah di pinggang,
 *  rapat Raka dekat laptop/kursi kosong + extra duduk rapat akhir.
 *  Kamera buku/laptop/buku-agen/karung digeser frontal-jauh supaya kontak
 *  tangan tidak butuh lengan raksasa. Total tetap 70 frame. */
export const STILLS: StillDef[] = [
  { id: 0, scene: "rapat-senin", light: "interiorDay", cam: [1.35, 1.78, 4.05], look: [-0.55, 1.16, -1.9], fov: 48 },
  { id: 1, scene: "rapat-rabu", light: "interiorDay", cam: [1.35, 1.78, 4.05], look: [-0.55, 1.16, -1.9], fov: 48 },
  { id: 2, scene: "halaman-flashback", light: "golden", cam: [0, 1.8, 4.7], look: [0, 0.95, -1.2], fov: 48 },
  { id: 3, scene: "meja-makan", light: "interiorLamp", cam: [0.1, 1.58, 2.9], look: [0, 1.0, -1.0], fov: 44 },
  { id: 4, scene: "meja-nadia", light: "interiorDay", cam: [0.45, 1.62, 0.92], look: [0.15, 1.05, -0.75], fov: 49 }, // Gate3-v19: framing rapat + fokus di Dontol/ponsel seperti 23 (layar ~153px, kepala Dontol utuh IN frame, teks terbaca)
  { id: 5, scene: "agen-sore", light: "interiorSenja", cam: [0.35, 1.82, 4.25], look: [0.32, 1.02, -1.6], fov: 43 }, // Gate3-v20: wide agen dirapatkan, teks buku/laptop terbaca, label+warga+papan tetap IN frame,
  { id: 6, scene: "teras-malam", light: "night", cam: [0.55, 1.58, 0.75], look: [0.55, 0.9, -2.5], fov: 47 },
  { id: 7, scene: "buku-ambil", light: "interiorDay", cam: [1.95, 1.98, 2.35], look: [0.05, 1.18, -1.9], fov: 52 },
  { id: 8, scene: "buku-pakai", light: "interiorDay", cam: [1.95, 1.98, 2.35], look: [0.05, 1.18, -1.9], fov: 52 },
  { id: 9, scene: "buku-parkir", light: "interiorDay", cam: [1.95, 1.98, 2.35], look: [0.05, 1.18, -1.9], fov: 52 },
  { id: 10, scene: "laptop-ambil", light: "interiorDay", cam: [-0.02, 1.62, 0.42], look: [-0.55, 0.95, -1.15], fov: 48 }, // Gate3-v17: kamera rapat, laptop skala wajar teks tetap terbaca, // Gate3-v15: telapak+kontak tanah terbukti,
  { id: 11, scene: "laptop-pakai", light: "interiorDay", cam: [-0.02, 1.62, 0.42], look: [-0.55, 0.95, -1.15], fov: 48 }, // Gate3-v17: kamera rapat, laptop skala wajar teks tetap terbaca, // Gate3-v15: telapak+kontak tanah terbukti,
  { id: 12, scene: "laptop-parkir", light: "interiorDay", cam: [-0.02, 1.62, 0.42], look: [-0.55, 0.95, -1.15], fov: 48 }, // Gate3-v17: kamera rapat, laptop skala wajar teks tetap terbaca, // Gate3-v15: telapak+kontak tanah terbukti,
  { id: 13, scene: "catatan-ambil", light: "interiorLamp", cam: [1.08, 1.62, 0.75], look: [0.85, 0.94, -1.12], fov: 46 },
  { id: 14, scene: "catatan-pakai", light: "interiorLamp", cam: [1.08, 1.62, 0.75], look: [0.85, 0.94, -1.12], fov: 46 },
  { id: 15, scene: "catatan-parkir", light: "interiorLamp", cam: [1.08, 1.62, 0.75], look: [0.85, 0.94, -1.12], fov: 46 },
  { id: 16, scene: "label-ambil", light: "interiorSenja", cam: [-0.05, 1.8, 2.45], look: [0.05, 1.0, -1.35], fov: 47 },
  { id: 17, scene: "label-pakai", light: "interiorSenja", cam: [-0.05, 1.8, 2.45], look: [0.05, 1.0, -1.35], fov: 47 },
  { id: 18, scene: "label-parkir", light: "interiorSenja", cam: [-0.05, 1.8, 2.45], look: [0.05, 1.0, -1.35], fov: 47 },
  { id: 19, scene: "motor-ambil", light: "golden", cam: [0.1, 1.55, 3.9], look: [-0.3, 0.92, -0.85], fov: 42 },
  { id: 20, scene: "motor-pakai", light: "golden", cam: [0.1, 1.55, 3.9], look: [-0.3, 0.92, -0.85], fov: 42 },
  { id: 21, scene: "motor-parkir", light: "golden", cam: [0.1, 1.55, 3.9], look: [-0.3, 0.92, -0.85], fov: 42 },
  { id: 22, scene: "serah-buku", light: "golden", cam: [0.22, 1.42, 1.18], look: [0.22, 0.8, -1.45], fov: 44 }, // Gate3-v19: kamera mundur, peci Pak Darma utuh IN frame (atas peci px y31)
  { id: 23, scene: "ponsel", light: "interiorDay", cam: [0.58, 1.62, 0.65], look: [-0.05, 0.97, -1.15], fov: 48 }, // Gate3-v17 audit: framing rapat layar ponsel ~138px teks terbaca, kepala Dontol IN frame,
  { id: 24, scene: "tepuk-bahu", light: "interiorDay", cam: [1.35, 1.78, 4.05], look: [-0.55, 1.16, -1.9], fov: 48 },
  { id: 25, scene: "teh-antar", light: "night", cam: [0.55, 1.58, 0.75], look: [0.55, 0.9, -2.5], fov: 47 },
  { id: 26, scene: "tarif-warga", light: "interiorSenja", cam: [0.75, 1.8, 2.6], look: [1.55, 1.05, -2.2], fov: 48 },
  { id: 27, scene: "ekspresi-Dontol", light: "interiorDay", cam: [0, 1.55, 3.55], look: [0, 1.0, -1.25], fov: 46 },
  { id: 28, scene: "ekspresi-Raka", light: "interiorDay", cam: [0, 1.55, 3.55], look: [0, 1.0, -1.25], fov: 46 },
  { id: 29, scene: "ekspresi-BuSari", light: "interiorDay", cam: [0, 1.55, 3.55], look: [0, 1.0, -1.25], fov: 46 },
  { id: 30, scene: "ekspresi-PakDarma", light: "interiorDay", cam: [0, 1.55, 3.55], look: [0, 1.0, -1.25], fov: 46 },
  { id: 31, scene: "ekspresi-BuLastri", light: "interiorDay", cam: [0, 1.55, 3.55], look: [0, 1.0, -1.25], fov: 46 },
  { id: 32, scene: "ekspresi-Dimas", light: "interiorDay", cam: [0, 1.55, 3.55], look: [0, 1.0, -1.25], fov: 46 },
  { id: 33, scene: "ekspresi-Nadia", light: "interiorDay", cam: [0, 1.55, 3.55], look: [0, 1.0, -1.25], fov: 46 },
  { id: 34, scene: "pose-Dontol", light: "golden", cam: [0, 1.62, 4.1], look: [0, 0.95, -1.5], fov: 46 },
  { id: 35, scene: "pose-Raka", light: "golden", cam: [0, 1.62, 4.1], look: [0, 0.95, -1.5], fov: 46 },
  { id: 36, scene: "pose-BuSari", light: "golden", cam: [0, 1.62, 4.1], look: [0, 0.95, -1.5], fov: 46 },
  { id: 37, scene: "pose-PakDarma", light: "golden", cam: [0, 1.62, 4.1], look: [0, 0.95, -1.5], fov: 46 },
  { id: 38, scene: "pose-BuLastri", light: "golden", cam: [0, 1.62, 4.1], look: [0, 0.95, -1.5], fov: 46 },
  { id: 39, scene: "pose-Dimas", light: "golden", cam: [0, 1.62, 4.1], look: [0, 0.95, -1.5], fov: 46 },
  { id: 40, scene: "pose-Nadia", light: "golden", cam: [0, 1.62, 4.1], look: [0, 0.95, -1.5], fov: 46 },
  { id: 41, scene: "skala-identitas", light: "golden", cam: [0.45, 1.42, 5.2], look: [0.45, 1.0, -1.75], fov: 44 },
  { id: 42, scene: "perjalanan-motor", light: "golden", cam: [0.1, 1.5, 3.2], look: [-0.25, 0.92, -0.95], fov: 44 },
  { id: 43, scene: "masuk-kantor", light: "interiorDay", cam: [0.72, 1.68, 2.45], look: [-0.32, 1.0, -1.25], fov: 48 }, // Gate3-v15: buku/laptop terbaca,
  { id: 44, scene: "presentasi-sebulan", light: "interiorDay", cam: [1.35, 1.78, 4.05], look: [-0.55, 1.16, -1.9], fov: 48 },
  { id: 45, scene: "keluar-ruangan", light: "interiorDay", cam: [1.35, 1.72, 3.7], look: [0.0, 1.08, -1.4], fov: 47 },
  { id: 46, scene: "ponsel-close", light: "interiorDay", cam: [0.88, 1.48, 0.22], look: [0.42, 1.02, -1.12], fov: 44 },
  { id: 47, scene: "layar-810-close", light: "interiorDay", cam: [0.35, 1.72, 1.15], look: [0.15, 1.45, -2.6], fov: 44 },
  { id: 48, scene: "pulpen-sari-ketuk", light: "interiorDay", cam: [-0.15, 1.92, 2.7], look: [-1.25, 1.12, -1.7], fov: 52 },
  { id: 49, scene: "laptop-raka-buka", light: "interiorDay", cam: [-0.4, 1.6, 1.2], look: [-1.15, 1.02, -1.1], fov: 42 },
  { id: 50, scene: "karung-hitung", light: "golden", cam: [-0.15, 1.55, 3.1], look: [-0.35, 0.85, -0.9], fov: 44 },
  { id: 51, scene: "agen-geser", light: "interiorSenja", cam: [0.35, 1.88, 4.45], look: [0.35, 1.0, -1.6], fov: 43 }, // Gate3-v20: wide agen dirapatkan sama frame 5
  { id: 52, scene: "buku-agen-close", light: "interiorSenja", cam: [0.0, 1.95, 1.6], look: [0.22, 1.12, -1.2], fov: 50 },
  { id: 53, scene: "layar-380-close", light: "interiorDay", cam: [-0.1, 1.85, 0.6], look: [-0.2, 1.78, -3.8], fov: 42 },
  { id: 54, scene: "ekspresi-DontolKid", light: "interiorDay", cam: [0, 1.35, 3.55], look: [0, 0.78, -1.25], fov: 46 },
  { id: 55, scene: "pose-DontolKid", light: "golden", cam: [0, 1.4, 4.1], look: [0, 0.72, -1.5], fov: 46 },
  { id: 56, scene: "referensi-day", light: "day", cam: [0.45, 1.42, 5.2], look: [0.45, 1.0, -1.75], fov: 44 },
  { id: 57, scene: "buku-saku", light: "interiorDay", cam: [0.95, 1.64, 0.95], look: [0.02, 0.94, -1.15], fov: 47 }, // Gate3-v15: telapak+kontak tanah terbukti,
  { id: 58, scene: "ponsel-saku", light: "interiorDay", cam: [0.95, 1.64, 0.95], look: [0.02, 0.94, -1.15], fov: 47 }, // Gate3-v15: telapak+kontak tanah terbukti,
  { id: 59, scene: "pensil-tulis", light: "golden", cam: [0.7, 1.28, 0.85], look: [0.65, 0.7, -1.8], fov: 44 },
  { id: 60, scene: "raka-laptop-ambil", light: "interiorDay", cam: [-0.5, 1.62, 1.2], look: [-1.5, 0.95, -1.0], fov: 44 },
  { id: 61, scene: "raka-laptop-tutup", light: "interiorDay", cam: [-0.5, 1.62, 1.2], look: [-1.5, 0.95, -1.0], fov: 44 },
  { id: 62, scene: "raka-laptop-parkir", light: "interiorDay", cam: [-0.5, 1.62, 1.2], look: [-1.5, 0.95, -1.0], fov: 44 },
  { id: 63, scene: "saku-sebelum", light: "interiorDay", cam: [0.95, 1.64, 0.95], look: [0.02, 0.94, -1.15], fov: 47 }, // Gate3-v15: telapak+kontak tanah terbukti,
  { id: 64, scene: "saku-masuk", light: "interiorDay", cam: [0.95, 1.64, 0.95], look: [0.02, 0.94, -1.15], fov: 47 }, // Gate3-v15: telapak+kontak tanah terbukti,
  { id: 65, scene: "saku-sesudah", light: "interiorDay", cam: [0.95, 1.64, 0.95], look: [0.02, 0.94, -1.15], fov: 47 }, // Gate3-v15: telapak+kontak tanah terbukti,
  { id: 66, scene: "sari-pulpen-ambil", light: "interiorDay", cam: [-0.15, 1.92, 2.7], look: [-1.25, 1.12, -1.7], fov: 52 },
  { id: 67, scene: "sari-pulpen-parkir", light: "interiorDay", cam: [-0.15, 1.92, 2.7], look: [-1.25, 1.12, -1.7], fov: 52 },
  { id: 68, scene: "catatan-halaman-02", light: "interiorLamp", cam: [1.08, 1.62, 0.75], look: [0.9, 0.94, -1.12], fov: 46 },
  { id: 69, scene: "buku-agen-halaman-01", light: "interiorSenja", cam: [0.0, 1.95, 1.6], look: [0.22, 1.12, -1.2], fov: 50 },
  // Gate3-v9 bukti urutan close kontak (GATE3-v8 fix 5): total 70 -> 76 frame
  { id: 70, scene: "teras-sebelum", light: "golden", cam: [0.55, 1.55, 2.35], look: [0.32, 0.85, -1.4], fov: 50 },
  { id: 71, scene: "serah-kontak", light: "golden", cam: [0.38, 1.42, 1.15], look: [0.35, 0.8, -1.35], fov: 46 },
  { id: 72, scene: "label-tempel-kontak", light: "interiorSenja", cam: [0.25, 1.78, 2.2], look: [0.15, 1.02, -1.25], fov: 47 },
  { id: 73, scene: "raka-pulpen-layar", light: "interiorDay", cam: [-0.55, 1.82, 1.0], look: [-0.9, 1.5, -2.9], fov: 44 },
  { id: 74, scene: "nadia-pulpen-laptop", light: "interiorDay", cam: [0.0, 1.58, 0.32], look: [-0.52, 0.98, -1.18], fov: 47 }, // Gate3-v17: kamera rapat kompensasi skala laptop,
  { id: 75, scene: "sari-ketuk-kontak", light: "interiorDay", cam: [-0.15, 1.92, 2.7], look: [-1.25, 1.12, -1.7], fov: 52 },
]
export const TOTAL = STILLS.length;
export const stillAt = (f: number): StillDef => STILLS[Math.min(TOTAL - 1, Math.max(0, Math.floor(f)))];
