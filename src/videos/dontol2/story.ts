// Dontol2 (ending v2) Tahap 2-3: daftar still scene kunci Gate 3.
// Satu frame = satu still landscape 1280x720. Kondisi cahaya dinyatakan per still
// (skill Tahap 3a): day/golden preset CAS exact; interiorDay/interiorLamp/night
// turunan tertulis; interiorSenja = golden dominan dari bukaan terlihat.
// Animasi Tahap 5 nanti dibangun dari kode cast+world terkunci ini.
import { interpolate, useCurrentFrame } from "remotion";
import sceneSequenceJson from "./animation/scene-sequence.json";
import actionEventsJson from "./animation/action-events.json";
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

// ---------------------------------------------------------------------------
// Kontrak animasi fiksiGPT Tahap 5.0 (G/H): scene-sequence.json +
// action-events.json adalah input runtime, bukan laporan. Salinan di
// ./animation/ identik byte-for-byte dengan folder episode
// (animation/scene-sequence.json + animation/action-events.json) dan
// script_sha256 di dalamnya mengunci SCRIPT.md ending v2.
// - Scene aktif (per baris VISUAL) menentukan still/framing lewat
//   still_segments, yang diturunkan dari effectiveStillAt anim-v3
//   (frasa VO + override walk) sehingga perilaku frame-per-frame identik.
// - 22 aksi walk membawa motion_keyframes padat per frame (posisi/direction/
//   travelled/u tiap aktor dari koordinat from/via/to WALKS asli); translasi
//   tokoh di world.ts diambil dari keyframe ini, bukan WALKS hardcoded.
// - Aksi non-walk membawa pose/state start/contact/end dari
//   visual-execution-map; pose/state aksi aktif diteruskan ke world update
//   (poseByWho) dan menggerakkan lean/bob aktor yang bersangkutan.
// ---------------------------------------------------------------------------

export type ContractStillSegment = {
  start_frame: number; end_frame: number; still_id: number; still_scene: string;
};
export type ContractScene = {
  id: string; beat_id: string; sequence_index: number;
  start_frame: number; end_frame: number;
  visual_ids: string[]; source_visual_ids: string[];
  still_segments: ContractStillSegment[];
};
export type ContractWalkKeyframeActor = {
  actor_id: string; who: string; position: number[]; direction: number[];
  travelled: number; u: number;
};
export type ContractKeyframe = {
  frame: number;
  actor_transform: { position: number[]; pose: string };
  target_transform: { position: number[]; state: string };
  actors?: ContractWalkKeyframeActor[];
  contact_state?: string;
};
export type ContractWalkActor = {
  who: string; actor_id: string; from: number[]; via: number[][]; to: number[];
  delay: number; dur: number; pre_frame: number | null;
  items: string[]; items_from: string[]; hide_items: string[];
  item_anchors?: Record<string, [number, number, number]>;
  hand: string | null; ride: boolean;
};
/** Primitive gerak animatic v5 (data-driven dari action-events.json):
 * renderer menginterpretasikan prim ini per frame; motion_keyframes
 * mencatat pose/transform hasil interpretasi pada start/contact/end. */
export type MotionPrim = {
  prim: string; hand?: "R" | "L" | "both"; dir?: [number, number]; abs?: boolean;
  dir2?: [number, number]; cycles?: number; expr?: string; exprFrom?: string;
  facing?: number; facingFrom?: number; look?: number; head?: number;
  headFrom?: number; lean?: number; mode?: "sit" | "stand"; body?: [number, number, number]; bodyFrom?: [number, number, number];
  prop?: string; prop2?: string; propTo?: [number, number, number];
  propFrom?: [number, number, number]; prop2From?: [number, number, number]; prop2To?: [number, number, number]; propRotZ?: number; propScale?: number;
  hideBefore?: boolean; hideAfter?: boolean; showAfter?: boolean; actorHideBefore?: boolean;
  swap?: string; hinge?: "laptop" | "book"; hingeFrom?: number; hingeTo?: number;
  cam?: number; camProp?: boolean; persist?: boolean; persistUntil?: number;
  stills?: number[]; fade?: number;
  /** animatic v6: jarak kamera director ke fokus aksi (m), tinggi fokus,
   *  urutan halaman buku yang ditukar bergantian selama jendela aksi,
   *  putaran badan/kursi, mode samping rig. */
  camDist?: number; camY?: number; pageSeq?: string[]; rotY?: number; swapOff?: [number, number, number];
  camFrom?: number; camTo?: number;
  sideMode?: string; camWho?: string; camPropName?: string;
  /** animatic v7: prop menempel titik tangan aktor (kontak terbaca),
   *  override per aktor, gaze dua fase, halaman laptop bergantian,
   *  fokus kamera aktor/prop kedua, ambang swap/show/hide aktor. */
  attachHand?: "R" | "L" | "both"; attachWho?: string; attachFrom?: number; attachUntil?: number;
  attachOff?: [number, number, number]; attachRotZ?: number; attachScale?: number;
  attach2Hand?: "R" | "L" | "both"; attachSwap?: boolean; attach2Off?: [number, number, number]; attach2RotZ?: number;
  swapAt?: number; swapScale?: number; showAt?: number; hideActorAfter?: number;
  pageSeq2?: string[]; camWho2?: string; camProp2?: string;
  /** animatic v8: prop pendahulu disembunyikan eksplisit saat state berganti
   *  (swap tidak meninggalkan duplikat), ambang attach prop kedua. */
  hideProps?: string[]; hideAt?: number;
  attach2From?: number; attach2Until?: number;
  perWho?: Record<string, Partial<MotionPrim>>;
  gazeSeq?: { facing: number; look: number; rotY?: number; head?: number };
  /** animatic v11: tangan kiri/kanan eksplisit terpisah, kamera bergantian
   *  per segmen frame (teks buku=laptop, dua aksi simultan), ambang halaman
   *  eksplisit, rentang hinge, tangan khusus prop swap. */
  dirL?: [number, number]; dirR?: [number, number];
  camOff?: [number, number, number];
  camAlt?: { from: number; to: number; dist: number; who?: string; who2?: string;
    prop?: string; prop2?: string; y?: number; off?: [number, number, number] }[];
  pageAt?: number[]; hingeSpan?: [number, number];
  swapHand?: "R" | "L" | "both";
  /** v14 batch2: dot tangan di permukaan prop/keyboard, ter-parent ke prop
   *  selama perpindahan (prop) atau titik dunia tetap (at); hanya aksi FAIL. */
  gripDots?: { who: string; prop?: string; off?: [number, number, number];
    at?: [number, number, number]; from?: number; until?: number; r?: number; bob?: number }[];
};
export type ContractAction = {
  id: string; source_visual_id: string; beat_id: string; scene_id: string;
  sequence_index: number; subsequence_index: number;
  actor: string; actor_id: string; actor_who: string[];
  verb: string; target: string; target_id: string | null;
  start_frame: number; contact_frame: number; requires_contact: boolean;
  release_frame: number | null; end_frame: number;
  simultaneous_group: string | null; implemented: boolean;
  start_state: string; ordered_steps: string; contact_description: string;
  end_state: string; continuity: string; voice_anchor: string;
  visible_result: string;
  motion_keyframes: ContractKeyframe[];
  walk?: {
    still_id: number; still_scene: string; hold_until_frame: number | null;
    actors: ContractWalkActor[];
  };
  motion?: MotionPrim;
};
type SceneSequenceFile = {
  schema_version: number; script_sha256: string; fps: number; total_frames: number;
  beats: { id: string; sequence_index: number; start_frame: number; end_frame: number }[];
  scenes: ContractScene[];
  visuals: { id: string; beat_id: string; scene_id: string; sequence_index: number;
    source_text: string; action_ids: string[]; start_frame: number; end_frame: number }[];
  holds: unknown[];
};
type ActionEventsFile = {
  schema_version: number; script_sha256: string; fps: number; total_frames: number;
  actions: ContractAction[];
};
export const sceneSequence = sceneSequenceJson as unknown as SceneSequenceFile;
export const actionEvents = actionEventsJson as unknown as ActionEventsFile;
/** Rentang scene per VISUAL + daftar aksi untuk lapisan gerak dinamis. */
export const SCENE_RANGE_BY_VISUAL: Record<string, [number, number]> = {};
for (const scene of sceneSequence.scenes) {
  for (const vid of scene.visual_ids) SCENE_RANGE_BY_VISUAL[vid] = [scene.start_frame, scene.end_frame];
}
export const CONTRACT_ACTIONS = actionEvents.actions;

/** Scene aktif frame ini: scene terakhir (urutan naskah) yang rentangnya
 *  memuat frame; rentang scene diperluas menutup gap VO antar-VISUAL. */
export const contractSceneAt = (frame: number): ContractScene => {
  const active = sceneSequence.scenes.filter(
    (scene) => frame >= scene.start_frame && frame <= scene.end_frame);
  if (active.length) return active[active.length - 1];
  const before = sceneSequence.scenes.filter((scene) => scene.start_frame <= frame);
  return before.length ? before[before.length - 1] : sceneSequence.scenes[0];
};

/** Still/framing yang dirender frame ini, ditentukan scene aktif. */
export const contractStillAt = (frame: number): number => {
  const scene = contractSceneAt(frame);
  const seg = scene.still_segments.find(
    (s) => frame >= s.start_frame && frame <= s.end_frame);
  return seg ? seg.still_id : scene.still_segments[scene.still_segments.length - 1].still_id;
};

const bracket = (keyframes: ContractKeyframe[], frame: number) => {
  if (frame <= keyframes[0].frame) return { a: keyframes[0], b: keyframes[0] };
  for (let i = 1; i < keyframes.length; i++) {
    if (frame <= keyframes[i].frame) return { a: keyframes[i - 1], b: keyframes[i] };
  }
  const last = keyframes[keyframes.length - 1];
  return { a: last, b: last };
};

/** Evaluasi transform keyframe di frame absolut: posisi numerik
 *  diinterpolasi deterministik, pose/state kategorikal diskret. */
export const evaluateMotionKeyframes = (
  keyframes: ContractKeyframe[], frame: number,
  key: "actor_transform" | "target_transform",
): { position: [number, number, number]; pose: string; state: string } => {
  const { a, b } = bracket(keyframes, frame);
  const pos = [0, 1, 2].map((axis) => (a.frame === b.frame
    ? a[key].position[axis]
    : interpolate(frame, [a.frame, b.frame],
        [a[key].position[axis], b[key].position[axis]],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))) as [number, number, number];
  const cur = frame >= b.frame ? b : a;
  return {
    position: pos,
    pose: cur.actor_transform.pose,
    state: cur.target_transform.state,
  };
};

export type EvaluatedContractAction = {
  action: ContractAction;
  sourceVisualId: string; actorId: string; targetId: string | null;
  progress: number;
  actorTransform: { position: [number, number, number]; pose: string; state: string };
  targetTransform: { position: [number, number, number]; pose: string; state: string };
};
export type ContractWalkState = {
  actionId: string; who: string;
  position: [number, number, number]; direction: [number, number, number];
  travelled: number; u: number; active: boolean;
};
export type ContractPoseState = {
  actionId: string; sourceVisualId: string; actorId: string;
  targetId: string | null; pose: string; targetState: string; progress: number;
};
export type AnimationContractEvaluation = {
  frame: number;
  scene: ContractScene;
  stillId: number;
  activeActions: EvaluatedContractAction[];
  walkActors: Record<string, ContractWalkState>;
  poseByWho: Record<string, ContractPoseState>;
};

export const evaluateAnimationContract = (frame: number): AnimationContractEvaluation => {
  const scene = contractSceneAt(frame);
  const stillId = contractStillAt(frame);
  const activeActions = actionEvents.actions
    .filter((action) => frame >= action.start_frame && frame <= action.end_frame)
    .map((action): EvaluatedContractAction => ({
      action,
      sourceVisualId: action.source_visual_id,
      actorId: action.actor_id,
      targetId: action.target_id,
      progress: interpolate(frame, [action.start_frame, action.end_frame], [0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
      actorTransform: evaluateMotionKeyframes(action.motion_keyframes, frame, "actor_transform"),
      targetTransform: evaluateMotionKeyframes(action.motion_keyframes, frame, "target_transform"),
    }));
  // Translasi walk dari motion_keyframes JSON (padat per frame; frame
  // pre/hold di luar start..end memakai keyframe pertama/terakhir, sama
  // seperti clamp u di world anim-v3). Aksi walk yang lebih belakangan
  // menimpa aktor yang sama, sama seperti urutan loop WALKS lama.
  const walkActors: Record<string, ContractWalkState> = {};
  for (const action of actionEvents.actions) {
    if (!action.walk || action.walk.still_id !== stillId) continue;
    const pre = Math.min(action.start_frame,
      ...action.walk.actors.map((wa) => wa.pre_frame ?? action.start_frame));
    const holdUntil = action.walk.hold_until_frame ?? action.end_frame;
    if (frame < pre || frame > holdUntil) continue;
    const clamped = Math.max(action.start_frame, Math.min(action.end_frame, frame));
    const { a, b } = bracket(action.motion_keyframes, clamped);
    for (let i = 0; i < action.walk.actors.length; i++) {
      const wa = action.walk.actors[i];
      const ka = a.actors?.[i], kb = b.actors?.[i];
      if (!ka || !kb) continue;
      const lerp3 = (va: number[], vb: number[]) => [0, 1, 2].map((axis) =>
        (a.frame === b.frame ? va[axis]
          : interpolate(clamped, [a.frame, b.frame], [va[axis], vb[axis]],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))) as [number, number, number];
      const u = a.frame === b.frame ? ka.u
        : interpolate(clamped, [a.frame, b.frame], [ka.u, kb.u],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      walkActors[wa.who] = {
        actionId: action.id, who: wa.who,
        position: lerp3(ka.position, kb.position),
        direction: lerp3(ka.direction, kb.direction),
        travelled: a.frame === b.frame ? ka.travelled
          : interpolate(clamped, [a.frame, b.frame], [ka.travelled, kb.travelled],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        u, active: u > 0 && u < 1,
      };
    }
  }
  const poseByWho: Record<string, ContractPoseState> = {};
  for (const ev of activeActions) {
    for (const who of ev.action.actor_who) {
      poseByWho[who] = {
        actionId: ev.action.id, sourceVisualId: ev.sourceVisualId,
        actorId: ev.actorId, targetId: ev.targetId,
        pose: ev.actorTransform.pose, targetState: ev.targetTransform.state,
        progress: ev.progress,
      };
    }
  }
  return { frame, scene, stillId, activeActions, walkActors, poseByWho };
};

/** Hook runtime: frame absolut komposisi -> evaluasi kontrak frame ini. */
export const useAnimationContract = (): AnimationContractEvaluation => {
  const frame = useCurrentFrame();
  return evaluateAnimationContract(frame);
};

/** Daftar walk renderer diturunkan dari action-events.json (menggantikan
 *  WALKS hardcoded lama di anim.ts; nilai from/via/to/still/hold/items
 *  persis sama, sekarang bersumber dari JSON kontrak). */
export const CONTRACT_WALKS = actionEvents.actions
  .filter((action) => action.walk && action.motion_keyframes.length >= 3)
  .map((action) => ({
    id: action.id,
    start: action.start_frame,
    end: action.end_frame,
    still: action.walk!.still_id,
    holdUntil: action.walk!.hold_until_frame ?? undefined,
    actors: action.walk!.actors.map((wa) => ({
      who: wa.who,
      from: wa.from as [number, number, number],
      via: wa.via as [number, number, number][],
      to: wa.to as [number, number, number],
      delay: wa.delay, dur: wa.dur,
      pre: wa.pre_frame ?? undefined,
      items: wa.items, itemsFrom: wa.items_from, hideItems: wa.hide_items,
      itemAnchors: wa.item_anchors,
      hand: (wa.hand ?? undefined) as "keep" | "down" | "keepL" | "keepR" | undefined,
      ride: wa.ride,
    })),
  }));
