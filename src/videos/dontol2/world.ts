// Dontol2 world Gate 3 v3 (fix Gate3-v2 FAIL): 6 lokasi naskah code-drawn +
// bukti interaksi ambil->pakai->parkir berkontak tangan ink-dot + cek
// ekspresi/pose/view TIAP karakter penting + skala lawan pintu sebidang +
// lokasi yang hilang di v2 (perjalanan, masuk kantor, presentasi sebulan,
// keluar ruangan) + close-up teks data (layar/laptop/buku agen/ponsel).
// Ukuran properti wajar: buku kecil 0,17 m, laptop 0,38 m, ponsel 0,088x0,18 m,
// pulpen 0,14 m, pensil pendek 0,10 m, label 0,22 m, papan tarif 0,94 m.
// Keterbacaan teks data dibuktikan di frame close-up, bukan dengan
// membesarkan properti. Layar presentasi utuh di bawah plafon, lampu di sisi
// ruangan (tidak menutup judul/810). Nadia tidak ketutup laptop (laptop
// digeser ke sisi meja, wajah bebas). Laptop Nadia parkir Selasa pagi =
// TETAP TERBUKA di mejanya (skrip Beat 4), pulpen terparkir di sampingnya.
import * as THREE from "three";
import {
  d2Box, d2Cyl, d2Sph, d2Canvas, d2Face, d2Room, d2Window, d2Door, d2LampHang,
  d2Chair, d2Table, d2Bench, d2Plant, d2Tree, d2Screen, d2Laptop, d2Book, d2HeldBook, d2Pen, d2Pencil,
  d2Phone, d2House, d2Fence, d2Sack, d2Ground, d2PlateSet, d2FoodCenter, d2TeaGlass,
  d2Package, d2PackageShelf, d2LabelStack, d2SingleLabel, d2TariffBoard, d2ClothesPackage,
  d2ShelfBooks, d2Helmet, d2Motor,
} from "./build";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { placeChars, handWorld, scaleOf, SU, CharSpec } from "./cast";
import { STILLS, stillAt, LightCond, V3 } from "./story";
import { Expr } from "./toon";

type C3 = [number, number, number];
type Preset = {
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number; sat: number; bounce: C3;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; charGain: number;
  sky: string; fog: string; fogNear: number; fogFar: number;
  sunCol: string; sunI: number; sunPos: V3; hemiSky: string; hemiGround: string; hemiI: number;
  grade: "day" | "golden"; blobLight: "day" | "golden"; shadow: boolean;
  skyTop: string; skyMid: string; skyHor: string; sunDisc: boolean;
};
const fromCAS = (k: "day" | "golden", sunPos: V3): Preset => {
  const L = LIGHTS[k], look = LOOK[k];
  return {
    lit: L.lit, shade: L.shade, lift: L.lift, lambert: L.lambert, sideK: L.sideK, term: L.term,
    sat: look.sat, bounce: look.bounce,
    charTint: L.charTint, charShade: L.charShade, charGrad: L.charGrad, bodyGrad: L.bodyGrad,
    sideTint: L.sideTint, charGain: 1,
    sky: L.hor, fog: L.fog, fogNear: L.fogNear, fogFar: L.fogFar,
    sunCol: L.sunCol, sunI: L.sunI, sunPos, hemiSky: L.sky, hemiGround: L.ground, hemiI: L.hemiI,
    grade: k, blobLight: k, shadow: true,
    skyTop: look.sky.c[4], skyMid: look.sky.c[2], skyHor: look.sky.c[0], sunDisc: k === "golden",
  };
};
// Wajah interior/malam JELAS lebih redup dari siang (charGain turun bertahap:
// interiorDay 0,9 / senja 0,7 / lampu 0,62 / malam 0,48); golden backlit
// violet-blue, bukan cuci oranye merata.
export const PRESETS: Record<LightCond, Preset> = {
  day: fromCAS("day", [7, 10, 7]),
  golden: { ...fromCAS("golden", [-9, 3.5, 6]), charGain: 0.8, charTint: [1.0, 0.72, 0.5], sideTint: [0.78, 0.74, 0.98], charGrad: 0.13 },
  interiorSenja: { ...fromCAS("golden", [-8, 4, 7]), shadow: false, charGain: 0.7, charTint: [1.0, 0.74, 0.54], sideTint: [0.8, 0.76, 0.98] },
  interiorDay: {
    lit: [1.34, 1.36, 1.32], shade: [0.28, 0.28, 0.36], lift: [0.05, 0.06, 0.11],
    lambert: 0.35, sideK: 0.84, term: 0.2, sat: 1.06, bounce: [0, 0, 0],
    charTint: [0.96, 0.98, 1.0], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22,
    sideTint: [0.9, 0.91, 0.98], charGain: 0.9,
    sky: "#b8d0ec", fog: "#d8e2ee", fogNear: 18, fogFar: 60,
    sunCol: "#eaf2ff", sunI: 2.0, sunPos: [-7, 7, 5], hemiSky: "#dcecff", hemiGround: "#b49a78", hemiI: 0.48,
    grade: "day", blobLight: "day", shadow: false,
    skyTop: "#3373cc", skyMid: "#6a9fe0", skyHor: "#b8d0ec", sunDisc: false,
  },
  interiorLamp: {
    lit: [1.28, 0.88, 0.52], shade: [0.17, 0.16, 0.3], lift: [0.04, 0.035, 0.09],
    lambert: 0.35, sideK: 0.82, term: 0.07, sat: 1.06, bounce: [0.04, 0.02, 0],
    charTint: [1.0, 0.8, 0.6], charShade: 0.82, charGrad: 0.1, bodyGrad: 0.26,
    sideTint: [0.82, 0.8, 0.96], charGain: 0.62,
    sky: "#2a3560", fog: "#3a3560", fogNear: 14, fogFar: 48,
    sunCol: "#ffd9a0", sunI: 0.9, sunPos: [3, 6, 5], hemiSky: "#7a94c4", hemiGround: "#4a3e58", hemiI: 0.36,
    grade: "day", blobLight: "golden", shadow: false,
    skyTop: "#141e36", skyMid: "#2a3a66", skyHor: "#3a4a72", sunDisc: false,
  },
  night: {
    lit: [0.42, 0.5, 0.74], shade: [0.12, 0.14, 0.27], lift: [0.025, 0.035, 0.08],
    lambert: 0.35, sideK: 0.84, term: 0.2, sat: 1.0, bounce: [0, 0, 0],
    charTint: [0.8, 0.86, 1.0], charShade: 0.8, charGrad: 0.07, bodyGrad: 0.2,
    sideTint: [0.8, 0.82, 0.98], charGain: 0.48,
    sky: "#1e2a4a", fog: "#1e2a4a", fogNear: 16, fogFar: 70,
    sunCol: "#a8c4ee", sunI: 0.8, sunPos: [6, 9, 4], hemiSky: "#4a6496", hemiGround: "#242440", hemiI: 0.42,
    grade: "day", blobLight: "day", shadow: true,
    skyTop: "#0e1628", skyMid: "#1e2a4a", skyHor: "#3a4a72", sunDisc: false,
  },
};

const LAPTOP_NADIA = [
  "Agen Sukamaju - AGN-SKM-01|September-2 November: 430 paket",
  "Agen Sukamaju - AGN-SKM-02|3-30 November: 380 paket",
];
const PHONE_LINES = ["Raka:", "Tim, agen kampung", "siap-siap ditutup", "Jumat ini, ya.", "Dontol, data terakhir", "wilayahmu tolong", "dibereskan."];
const BOOK_SMALL = { w: 0.17, cover: "#8c5a2b", name: "buku-kecil-cokelat" };
const BOOK_AGEN = { w: 0.24, cover: "#2e6b9a", name: "buku-catatan-agen" };
type G = THREE.Group;
const chars = (r: G, cam: V3, light: LightCond, specs: CharSpec[]) =>
  placeChars(r, specs, new THREE.Vector3(...cam), PRESETS[light].blobLight);
/** target tangan [dx,tinggi] supaya titik tangan di bidang kartu segaris ray
 *  kamera -> titik item: kontak nempel di ruang layar */
const handTo = (cam: V3, sp: CharSpec, target: [number, number, number]): [number, number] => {
  const hz = sp.z + 0.05, t = (cam[2] - hz) / Math.max(0.1, cam[2] - target[2]);
  const hx = cam[0] + t * (target[0] - cam[0]), hy = cam[1] + t * (target[1] - cam[1]);
  const sc = scaleOf(sp.who);
  return [(hx - sp.x) / (SU * sc), (hy - (sp.y ?? 0)) / (SU * sc)];
};
const HW = (sp: CharSpec, hd: [number, number]) => handWorld(sp.who, sp.x, sp.y ?? 0, sp.z, hd);
const labelPlaque = (r: G, text: string, x: number, z: number) => {
  const tex = d2Canvas(512, 128, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "#2a2438"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = "#2a2438"; g.font = "700 54px sans-serif"; g.textAlign = "center"; g.fillText(text, 256, 84);
  });
  d2Box(r, 0.66, 0.18, 0.05, x, 0.1, z, "#7a4f33");
  const f = d2Face(r, 0.62, 0.155, tex, x, 0.1, z + 0.03); f.rotation.x = -0.18;
};
/** buku kecil dipegang dua tangan: tangan di sudut bawah buku, buku di dada
 *  di bawah dagu (wajah tidak ketutup). centerH = tinggi pusat buku (satuan desain). */
const holdBook = (r: G, sp: CharSpec, centerH: number, title: string, lines: string[], open = true) => {
  const half = open ? 82 : 42, bot = centerH - 58;
  sp.handL = [-half, bot]; sp.handR = [half, bot];
  const [bx, by, bz] = HW(sp, [0, centerH]);
  return d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title, lines, open });
};
/** satu tangan memegang buku kecil tertutup/terbuka di sisi badan */
const holdBookOne = (r: G, sp: CharSpec, side: -1 | 1, centerH: number, title: string, lines: string[]) => {
  const hd: [number, number] = [side * 95, centerH - 58];
  if (side < 0) sp.handL = hd; else sp.handR = hd;
  const [bx, by, bz] = HW(sp, [side * 95, centerH]);
  return d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title, lines, open: false });
};
/** pulpen tergenggam di titik tangan, ujung menunjuk ke bawah-depan (ke halaman/meja/layar) */
const penAt = (r: G, at: [number, number, number], c = "#2a3a8c", name = "pulpen", rz = 0.75) => {
  const pen = d2Pen(r, at[0] - 0.025, at[1] + 0.035, at[2], 0.3, c, name);
  pen.rotation.z = rz;
  return pen;
};
const spoonAt = (r: G, at: [number, number, number]) => {
  const grp = new THREE.Group(); grp.position.set(at[0], at[1], at[2]); grp.rotation.z = 0.55; grp.name = "sendok-di-tangan"; r.add(grp);
  const hd = d2Cyl(grp, 0.011, 0.011, 0.19, 0, 0.07, 0, "#c9d4dc", 8);
  hd.rotation.z = 0.2;
  const bowl = d2Sph(grp, 0.042, -0.05, -0.045, 0, "#c9d4dc", 0.4); bowl.scale.x = 0.75;
  d2Sph(grp, 0.032, -0.05, -0.025, 0, "#fdfaf0", 0.5);
  return grp;
};
/** ponsel di tangan: tepi bawah ponsel nempel titik tangan */
const phoneAt = (r: G, at: [number, number, number]) =>
  d2Phone(r, at[0] + 0.01, at[1] + 0.1, at[2], -0.06, "Grup Kantor", PHONE_LINES);

// ---------- lokasi 1: ruang rapat ----------
const rapatShell = (r: G, screen: "380" | "810" | "blank") => {
  d2Room(r, "#f2e2c4", "#a8896a", 10, 8, 3.15, undefined, "#5a7a72");
  d2Window(r, -4.88, 2.0, -1.4, 2.6, 1.5, "#cfeaf8", Math.PI / 2);
  d2Window(r, 4.88, 2.0, -1.4, 2.6, 1.5, "#cfeaf8", -Math.PI / 2);
  d2Door(r, 4.88, 1.6, -Math.PI / 2, "#5a6b7a");
  d2Screen(r, screen, -0.2, 1.78, -3.82, 3.0); // utuh: atas 2,72 di bawah plafon 3,15
  d2LampHang(r, -3.1, 0.5, 3.15, "#2e6b7a", false); // lampu sisi, tidak menutup layar
  d2LampHang(r, 3.1, 0.5, 3.15, "#2e6b7a", false);
  d2ShelfBooks(r, -4.55, 0.9, Math.PI / 2, 1.9, 2.1);
  d2Plant(r, 4.2, -3.3, 1.0); d2Plant(r, -4.2, -3.3, 0.9);
  d2Table(r, 4.2, 1.1, 0, -0.7, "#8a5f3d");
  d2Chair(r, -2.6, -0.7, Math.PI / 2, "#7a2436");
  for (const cx of [-1.35, -0.45, 0.45, 1.35]) d2Chair(r, cx, -1.55, 0);
};
const setRapat = (r: G, cam: V3, mode: "senin" | "rabu") => {
  rapatShell(r, mode === "senin" ? "380" : "810");
  if (mode === "senin") {
    // Raka BERDIRI di sisi kiri layar, pulpen di tangan kanan menunjuk grafik
    d2Laptop(r, -1.35, 0.78, -0.78, 0, 1.85, ["Agen Sukamaju - AGN-SKM-02|September-November: 380 paket"], "laptop-raka");
    const raka: CharSpec = { who: "Raka", x: -2.15, z: -2.7, expr: "grin", facing: 1 };
    raka.handR = handTo(cam, raka, [-1.15, 1.85, -3.8]); // ujung pulpen ke batang 380
    penAt(r, HW(raka, raka.handR), "#2a2438", "pulpen-raka", 1.15);
    const sari: CharSpec = { who: "BuSari", x: -2.55, z: -0.7, mode: "sit", expr: "stern", facing: 1 };
    d2Pen(r, -2.28, 0.79, -0.62, 0.5, "#b03a2e", "pulpen-bu-sari"); // terparkir di meja depannya
    sari.handR = handTo(cam, sari, [-2.3, 0.8, -0.62]);
    const dontol: CharSpec = { who: "Dontol", x: 1.35, z: -1.48, mode: "sit", expr: "nervous", facing: -1, headTilt: 7 };
    d2Book(r, 1.28, 0.78, -0.82, -0.1, 2.72, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["cek lagi..."] });
    d2Pen(r, 1.42, 0.8, -0.8, 0.7, "#2a3a8c", "pulpen-dontol"); // tergeletak di atas buku
    dontol.handR = handTo(cam, dontol, [1.44, 0.82, -0.8]);
    dontol.handL = handTo(cam, dontol, [1.14, 0.8, -0.82]);
    chars(r, cam, "interiorDay", [
      sari, raka, dontol,
      { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "laugh", facing: 1 },
      { who: "extra:1", x: 0.45, z: -1.48, mode: "sit", expr: "laugh", facing: -1 },
    ]);
  } else {
    d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka"); // tertutup di depan Raka
    d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia"); // di sisi kiri Nadia
    const nadia: CharSpec = { who: "Nadia", x: 0.62, z: -1.48, mode: "sit", expr: "smile", facing: -1 };
    nadia.handL = handTo(cam, nadia, [0.2, 0.82, -0.72]); // tangan di keyboard, wajah bebas
    const dontol: CharSpec = { who: "Dontol", x: 1.75, z: -1.55, expr: "nervous", facing: -1, headTilt: 4 };
    holdBook(r, dontol, 448, "Catatan", ["810 paket"]);
    chars(r, cam, "interiorDay", [
      { who: "BuSari", x: -2.55, z: -0.7, mode: "sit", expr: "neutral", facing: 1 },
      { who: "Raka", x: -1.35, z: -1.48, mode: "sit", expr: "shock", facing: 1, handL: [62, 415], handR: [-62, 445] }, // melipat tangan
      { who: "extra:3", x: -0.45, z: -1.48, mode: "sit", expr: "shock", facing: 1 },
      nadia, dontol,
    ]);
  }
};

// ---------- lokasi 2: halaman flashback ----------
const halamanShell = (r: G) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -4.6, { winPane: "#ffd9a0" });
  d2Tree(r, -6.4, -2.2, 1.05); d2Tree(r, 6.6, -1.7, 0.9);
  d2Fence(r, -7.5, 7.5, 2.2);
};
const setHalaman = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 6; i++) d2Sack(r, -3.1 + i * 0.8, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 2.85, -2.95, 0, 1.8).position.y = 0.14;
  const st = d2Table(r, 0.8, 0.55, 1.55, -2.9, "#8a5f3d", 0.55); st.position.y = 0.14;
  d2Book(r, 1.42, 0.7, -2.92, 0.15, 0.05, { ...BOOK_SMALL, title: "Catatan", lines: ["padi: 6"] });
  d2Pencil(r, 1.78, 0.71, -2.78, 0.7); // pensil pendek di meja kecil teras, terlihat
  const kid: CharSpec = { who: "DontolKid", x: -1.15, z: -0.05, expr: "pensive", facing: -1, headTilt: 6 };
  kid.handL = handTo(cam, kid, [-1.95, 0.62, -0.85]); // menunjuk karung yang dihitung
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: 0.85, z: -0.85, expr: "neutral", facing: -1, pose: "open" },
    { who: "BuLastri", x: 2.85, y: 0.14, z: -2.9, mode: "sit", expr: "smile", facing: -1 },
    { who: "extraKid:0", x: -2.7, z: 1.72, expr: "laugh", facing: 1 },
    { who: "extraKid:1", x: -2.05, z: 1.78, expr: "laugh", facing: 1, pose: "point" },
    { who: "extraKid:2", x: 2.45, z: 1.72, expr: "grin", facing: -1 },
  ]);
};

// ---------- lokasi 3: meja makan malam ----------
const setMejaMakan = (r: G, cam: V3) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 9, 7.5, 3.1, undefined, "#7a8c62");
  d2Window(r, -2.5, 1.95, -3.63, 2.2, 1.4, "#2a3a66"); // jendela malam biru gelap, tidak menyala
  d2Window(r, 2.6, 1.95, -3.63, 1.9, 1.35, "#2a3a66");
  d2Door(r, 4.38, 0.8, -Math.PI / 2, "#7a8c62");
  d2LampHang(r, 0, -0.55, 3.1, "#a8725a", true); // sumber cahaya terlihat
  d2Table(r, 3.4, 1.15, 0, -0.65, "#a8724a");
  const seats: [string, number][] = [["PakDarma", -1.25], ["BuLastri", -0.42], ["Dimas", 0.42], ["Dontol", 1.25]];
  for (const [, cx] of seats) { d2Chair(r, cx, -1.55, 0, "#7a8c62"); d2PlateSet(r, cx, 0.78, -0.92); }
  d2FoodCenter(r, -0.15, 0.78, -0.32);
  d2Book(r, 0.82, 0.78, -0.95, 0.1, 0.05, { ...BOOK_AGEN }); // di samping piring Dimas
  d2Plant(r, -3.9, -3.0, 1.0); d2Plant(r, 3.9, 1.6, 0.9);
  const dontol: CharSpec = { who: "Dontol", x: 1.25, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 7 };
  dontol.handR = handTo(cam, dontol, [1.32, 0.88, -0.92]);
  spoonAt(r, HW(dontol, dontol.handR));
  const dimas: CharSpec = { who: "Dimas", x: 0.42, z: -1.48, mode: "sit", expr: "nervous", facing: 1, headTilt: 6 };
  dimas.handR = handTo(cam, dimas, [0.92, 0.83, -0.95]); // tangan di buku samping piringnya
  chars(r, cam, "interiorLamp", [
    { who: "PakDarma", x: -1.25, z: -1.48, mode: "sit", expr: "neutral", facing: 1, handR: [70, 380] },
    { who: "BuLastri", x: -0.42, z: -1.48, mode: "sit", expr: "nervous", facing: 1, handL: [-70, 380] },
    dimas, dontol,
  ]);
};

// ---------- lokasi 4: meja Nadia ----------
const nadiaShell = (r: G) => {
  d2Room(r, "#e2e8dc", "#9a9484", 10, 8, 3.15, undefined, "#5a7a8c");
  d2Window(r, -2.9, 2.05, -3.88, 2.8, 1.55, "#cfeaf8");
  d2Window(r, 1.3, 2.05, -3.88, 2.8, 1.55, "#cfeaf8");
  d2Door(r, 4.88, 0.9, -Math.PI / 2, "#5a6b7a");
  d2LampHang(r, -2.9, 0.4, 3.15, "#2e6b7a", false);
  d2ShelfBooks(r, -4.55, -1.2, Math.PI / 2, 2.0, 2.2);
  d2Plant(r, 4.3, -3.3, 1.0);
  d2Table(r, 1.9, 0.95, -0.95, -0.92, "#8a5f3d");
  d2Chair(r, -0.68, -1.68, 0, "#7b5ac9");
  d2Table(r, 1.8, 0.9, 2.7, -2.3, "#7a6a58");
  d2Chair(r, 2.7, -3.0, 0);
  d2Laptop(r, 2.7, 0.78, -2.35, 0, 1.8, null, "laptop-extra");
};
const setMejaNadia = (r: G, cam: V3) => {
  nadiaShell(r);
  d2Laptop(r, -1.22, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia"); // kiri Nadia, wajah bebas
  const nadia: CharSpec = { who: "Nadia", x: -0.68, z: -1.6, mode: "sit", expr: "shock", facing: -1 };
  nadia.handL = handTo(cam, nadia, [-1.12, 0.98, -1.08]); // pulpen menunjuk baris layar
  penAt(r, HW(nadia, nadia.handL), "#7b5ac9", "pulpen-nadia", 1.25);
  const dontol: CharSpec = { who: "Dontol", x: 0.62, z: -1.15, expr: "nervous", facing: -1, headTilt: 4 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["AGN-SKM-01?"]);
  dontol.handR = [118, 452];
  phoneAt(r, HW(dontol, dontol.handR));
  chars(r, cam, "interiorDay", [
    nadia, dontol,
    { who: "extra:5", x: 2.7, z: -2.92, mode: "sit", expr: "neutral", facing: -1 },
  ]);
};

// ---------- lokasi 5: agen sore ----------
const agenShell = (r: G) => {
  d2Room(r, "#f2dfba", "#a89074", 10, 8, 3.15, undefined, "#2e7a6d");
  d2Window(r, -3.6, 2.05, -3.88, 2.2, 1.5, "#ffc98a"); // senja masuk dari jendela terlihat
  d2Door(r, -4.88, 1.2, Math.PI / 2, "#5e7a4a", 0.5);
  const signTex = d2Canvas(1024, 256, (g) => {
    g.fillStyle = "#b03a2e"; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#ffffff"; g.font = "700 104px sans-serif"; g.textAlign = "center";
    g.fillText("AGEN SUKAMAJU", 512, 165);
  });
  d2Box(r, 2.9, 0.72, 0.08, -0.6, 2.78, -3.86, "#7a4f33");
  d2Face(r, 2.8, 0.68, signTex, -0.6, 2.78, -3.81);
  d2LampHang(r, -0.6, -0.9, 3.15, "#a8725a", true);
  d2PackageShelf(r, -4.0, -3.25, 0.08, 2.2, 2.1);
  d2TariffBoard(r, 3.45, 1.78, -3.84, 0); // utuh, tidak ketutup tokoh
  d2Table(r, 4.4, 1.05, -0.2, -1.3, "#8a5f3d", 0.92);
  d2Plant(r, -4.5, 1.9, 0.95);
};
const setAgen = (r: G, cam: V3) => {
  agenShell(r);
  d2LabelStack(r, -1.95, 0.92, -1.2);
  d2Sack(r, -1.35, 0.92, -1.12, 0.62, "#e8dcc2", "karung-beras-warga");
  d2ClothesPackage(r, -0.35, 0.92, -1.18, 0.08);
  d2SingleLabel(r, -0.35, 1.36, -1.16, 0.08, -0.5); // label sudah tertempel di paket baju
  d2Book(r, 0.62, 0.92, -1.22, -0.06, 2.72, {
    ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["Sep-2 Nov", "total 430 paket", "Pindah 3 Nov"],
  });
  d2Laptop(r, 1.42, 0.92, -1.32, 0.12, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Package(r, 2.85, 0, -2.3, 0.15, 1.0);
  d2Package(r, 2.9, 0.36, -2.25, -0.1, 0.9);
  const dimas: CharSpec = { who: "Dimas", x: -0.85, z: -2.15, expr: "smile", facing: 1 };
  dimas.handR = handTo(cam, dimas, [-0.35, 1.34, -1.16]); // tangan menekan label
  const nadia: CharSpec = { who: "Nadia", x: 1.78, z: -2.15, expr: "smile", facing: -1 };
  nadia.handL = handTo(cam, nadia, [0.85, 1.0, -1.22]); // membalik halaman buku agen
  const dontol: CharSpec = { who: "Dontol", x: 2.55, z: -0.55, expr: "pensive", facing: -1, headTilt: 5 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [-48, 458];
  penAt(r, HW(dontol, dontol.handR));
  const wargaBeras: CharSpec = { who: "extra:1", x: -2.15, z: -0.35, expr: "neutral", facing: 1 };
  wargaBeras.handR = handTo(cam, wargaBeras, [-1.35, 1.3, -1.12]);
  const wargaBaju: CharSpec = { who: "extra:2", x: -0.95, z: -0.3, expr: "smile", facing: 1 };
  wargaBaju.handR = handTo(cam, wargaBaju, [-0.5, 1.28, -1.18]);
  const wargaTarif: CharSpec = { who: "extra:3", x: 2.55, z: -2.75, expr: "neutral", facing: 1 };
  wargaTarif.handR = handTo(cam, wargaTarif, [3.3, 2.15, -3.82]); // menunjuk papan, papan bebas
  chars(r, cam, "interiorSenja", [dimas, nadia, dontol, wargaBeras, wargaBaju, wargaTarif]);
};

// ---------- lokasi 6: teras malam ----------
const setTeras = (r: G, cam: V3, antar = false) => {
  d2Ground(r, "kampung");
  d2House(r, 0.6, -4.35, { winPane: "#ffd9a0" });
  d2Tree(r, -6.2, -2.0, 1.0); d2Tree(r, 6.4, -1.5, 0.88);
  const moon = d2Sph(r, 0.5, 6.5, 6.4, -14, "#e8e2d0"); moon.material = new THREE.MeshBasicMaterial({ color: "#e8e2d0" }); moon.layers.set(NOINK);
  d2Bench(r, -0.8, -2.5, 0, 2.0).position.y = 0.14;
  const st = d2Table(r, 0.8, 0.55, 0.5, -2.32, "#8a5f3d", 0.55); st.position.y = 0.14;
  d2LampHang(r, -0.3, -2.1, 2.9, "#a8725a", true); // lampu teras terlihat
  d2Fence(r, -8.5, -2.7, 1.9); d2Fence(r, 2.7, 8.5, 1.9);
  const dontol: CharSpec = { who: "Dontol", x: -1.25, y: 0.14, z: -2.42, mode: "sit", expr: "pensive", facing: 1, headTilt: 8 };
  holdBook(r, dontol, 425, "Catatan", ["besok bicara..."]);
  if (!antar) {
    d2TeaGlass(r, 0.42, 0.7, -2.3); // teh di meja kecil samping Dontol
    chars(r, cam, "night", [
      dontol,
      { who: "BuLastri", x: -0.3, y: 0.14, z: -2.42, mode: "sit", expr: "touched", facing: -1, handL: [-80, 400] },
    ]);
  } else {
    const lastri: CharSpec = { who: "BuLastri", x: 0.75, z: -1.6, expr: "smile", facing: -1, handL: [-95, 435], handR: [-35, 420] };
    const [tx, ty, tz] = HW(lastri, [-65, 435]);
    d2TeaGlass(r, tx - 0.05, ty - 0.01, tz); // tangan di bawah alas gelas
    chars(r, cam, "night", [dontol, lastri]);
  }
};

// ---------- bukti interaksi ----------
const setBukuStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  rapatShell(r, "380");
  const dontol: CharSpec = { who: "Dontol", x: 0.95, z: -1.48, mode: "sit", expr: step === 2 ? "smile" : "pensive", facing: -1, headTilt: step === 1 ? 9 : 5 };
  if (step === 0) { // ambil: tangan kontak pulpen di atas buku tertutup
    d2Book(r, 0.88, 0.78, -0.84, -0.1, 0.05, { ...BOOK_SMALL, title: "Catatan", lines: [] });
    dontol.handR = handTo(cam, dontol, [1.02, 0.84, -0.84]);
    penAt(r, HW(dontol, dontol.handR));
    dontol.handL = handTo(cam, dontol, [0.8, 0.8, -0.84]);
  } else if (step === 1) { // pakai: buku terbuka, pulpen menulis "Jumat ini" terbaca
    d2Book(r, 0.88, 0.78, -0.84, -0.1, 2.72, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["Jumat ini"] });
    dontol.handR = handTo(cam, dontol, [1.04, 0.84, -0.84]);
    penAt(r, HW(dontol, dontol.handR));
    dontol.handL = handTo(cam, dontol, [0.78, 0.8, -0.84]);
  } else { // parkir: buku tertutup, pulpen di samping buku, tangan lepas di meja
    d2Book(r, 0.88, 0.78, -0.84, -0.1, 0.04, { ...BOOK_SMALL, title: "Catatan", lines: [] });
    d2Pen(r, 1.18, 0.79, -0.72, 0.9, "#2a3a8c", "pulpen-dontol");
    dontol.handR = handTo(cam, dontol, [1.22, 0.8, -0.68]);
    dontol.handL = handTo(cam, dontol, [0.78, 0.8, -0.84]);
  }
  chars(r, cam, "interiorDay", [dontol]);
};
const setLaptopStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  nadiaShell(r);
  // parkir Selasa pagi: laptop TETAP TERBUKA di meja Nadia (skrip Beat 4)
  const lid = step === 0 ? 0.6 : 1.85;
  d2Laptop(r, -1.22, 0.78, -0.95, 0, lid, step === 0 ? null : LAPTOP_NADIA, "laptop-nadia");
  const nadia: CharSpec = { who: "Nadia", x: -0.68, z: -1.6, mode: "sit", expr: step === 1 ? "shock" : "neutral", facing: -1 };
  if (step === 0) { // ambil/buka: tangan di tepi tutup laptop, pulpen terparkir di meja
    nadia.handL = handTo(cam, nadia, [-1.3, 0.94, -0.88]);
    d2Pen(r, -0.82, 0.79, -0.78, 0.8, "#7b5ac9", "pulpen-nadia");
  } else if (step === 1) { // pakai: pulpen menunjuk baris AGN-SKM-02 di layar
    nadia.handL = handTo(cam, nadia, [-1.14, 0.96, -1.06]);
    penAt(r, HW(nadia, nadia.handL), "#7b5ac9", "pulpen-nadia", 1.25);
  } else { // parkir: pulpen kembali di meja, Nadia menghadap laptop terbuka, Dontol pergi
    d2Pen(r, -0.82, 0.79, -0.78, 0.8, "#7b5ac9", "pulpen-nadia");
    nadia.handL = handTo(cam, nadia, [-1.18, 0.81, -0.82]); // tangan di keyboard
    nadia.handR = handTo(cam, nadia, [-0.92, 0.81, -0.8]);
  }
  const dontol: CharSpec = { who: "Dontol", x: step === 2 ? 0.85 : 0.42, z: -1.2, expr: "pensive", facing: -1, headTilt: 5,
    ...(step === 2 ? { side: true, sideMode: "march" as const, phase: 0.22 } : {}) };
  if (step !== 2) holdBook(r, dontol, 448, "Catatan", ["430 + 380"]);
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setCatatanStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 9, 7.5, 3.1, undefined, "#7a8c62");
  d2Window(r, -2.5, 1.95, -3.63, 2.2, 1.4, "#2a3a66");
  d2LampHang(r, 0.4, -0.55, 3.1, "#a8725a", true);
  d2Table(r, 3.0, 1.15, 0.55, -0.65, "#a8724a");
  d2Chair(r, 0.35, -1.55, 0, "#7a8c62"); d2Chair(r, 1.25, -1.55, 0, "#7a8c62");
  d2PlateSet(r, 0.35, 0.78, -0.92); d2PlateSet(r, 1.25, 0.78, -0.92);
  d2FoodCenter(r, -0.35, 0.78, -0.32);
  const dimas: CharSpec = { who: "Dimas", x: 0.35, z: -1.48, mode: "sit", expr: step === 1 ? "smile" : "neutral", facing: 1 };
  if (step === 0) d2Book(r, 0.72, 0.78, -0.95, 0.1, 0.05, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] });
  else if (step === 1) d2Book(r, 0.72, 0.78, -0.95, 0.1, 2.72, { // isi terbaca: kode/tanggal/total
    ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-02", lines: ["3-30 November", "total 380 paket", "Pindah 3 Nov"],
  });
  else d2Book(r, 0.72, 0.78, -0.95, 0.1, 0.04, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] }); // kembali di samping piring
  if (step !== 2) dimas.handR = handTo(cam, dimas, [0.88, 0.84, -0.95]);
  else { dimas.handR = handTo(cam, dimas, [0.42, 0.88, -0.92]); spoonAt(r, HW(dimas, dimas.handR)); }
  const dontol: CharSpec = { who: "Dontol", x: 1.25, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 7, handL: [-70, 390] };
  chars(r, cam, "interiorLamp", [dimas, dontol]);
};
const setLabelStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  agenShell(r);
  d2LabelStack(r, -0.55, 0.92, -1.2);
  d2Sack(r, -1.25, 0.92, -1.12, 0.62, "#e8dcc2", "karung-beras-warga");
  const dimas: CharSpec = { who: "Dimas", x: 0.15, z: -2.15, expr: step === 2 ? "smile" : "neutral", facing: 1 };
  if (step === 0) { // ambil: label terangkat dari tumpukan, nempel tangan
    d2ClothesPackage(r, 0.85, 0.92, -1.18, 0.08);
    dimas.handR = handTo(cam, dimas, [-0.42, 1.06, -1.2]);
    const [lx, ly, lz] = HW(dimas, dimas.handR);
    d2SingleLabel(r, lx, ly - 0.03, lz, 0.2, -0.7);
  } else if (step === 1) { // pakai: label ditempel di paket baju, tangan menekan label
    d2ClothesPackage(r, 0.85, 0.92, -1.18, 0.08);
    d2SingleLabel(r, 0.85, 1.37, -1.16, 0.08, -0.5);
    dimas.handR = handTo(cam, dimas, [0.85, 1.4, -1.16]);
  } else { // parkir: paket berlabel di rak, paket baru di meja, tangan lepas
    d2Package(r, -3.6, 1.05, -3.1, 0.12, 0.95);
    d2ClothesPackage(r, 1.15, 0.92, -1.22, -0.1);
    d2SingleLabel(r, 1.15, 1.37, -1.2, -0.1, -0.5);
    dimas.handR = [85, 435];
  }
  chars(r, cam, "interiorSenja", [
    dimas,
    { who: "extra:2", x: 1.85, z: -0.55, expr: "smile", facing: -1, handL: [-85, 445] },
  ]);
};
const setMotorStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Ground(r, "kampung");
  d2House(r, 0.4, -4.8, { winPane: "#ffd9a0" });
  d2Tree(r, -6.2, -2.2, 1.0); d2Tree(r, 6.6, -1.7, 0.88);
  d2Fence(r, -8.5, -3.0, 2.1); d2Fence(r, 3.0, 8.5, 2.1);
  if (step === 0) { // ambil: helm di dua tangan di samping motor terparkir
    d2Motor(r, -0.95, -0.85, 0.25, { lean: 0.1 });
    const dontol: CharSpec = { who: "Dontol", x: 0.62, z: -0.95, expr: "neutral", facing: -1, handL: [-88, 430], handR: [28, 430] };
    const [hx, hy, hz] = HW(dontol, [-30, 452]);
    d2Helmet(r, hx, hy - 0.16, hz, 0.4);
    chars(r, cam, "golden", [dontol]);
  } else if (step === 1) { // pakai: naik motor, helm menutup kepala, kaki di dek, tangan di setang
    d2Motor(r, -0.5, -0.85, 0, { lean: 0 });
    const dontol: CharSpec = { who: "Dontol", x: -0.82, z: -0.92, expr: "smile", side: true, sideMode: "ride", hand: [452, 468] };
    d2Helmet(r, -0.76, 1.34, -0.88, Math.PI / 2);
    chars(r, cam, "golden", [dontol]);
  } else { // parkir: helm di spion, Dontol berdiri lega
    d2Motor(r, -0.95, -0.85, 0.25, { lean: 0.12, helmetAt: "spion" });
    chars(r, cam, "golden", [{ who: "Dontol", x: 0.75, z: -0.95, expr: "relief", facing: -1 }]);
  }
};

// ---------- scene kunci tambahan ----------
const setSerahBuku = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 5; i++) d2Sack(r, -3.4 + i * 0.8, 0, -1.1, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 2.85, -2.95, 0, 1.8).position.y = 0.14;
  const st = d2Table(r, 0.8, 0.55, 1.55, -2.9, "#8a5f3d", 0.55); st.position.y = 0.14;
  const darma: CharSpec = { who: "PakDarma", x: -0.25, z: -1.55, expr: "smile", facing: 1, handR: [120, 445], handL: [55, 420] };
  const kid: CharSpec = { who: "DontolKid", x: 0.72, z: -1.5, expr: "shock", facing: -1 };
  const [hx, hy, hz] = HW(darma, [88, 452]);
  const bk = d2HeldBook(r, hx, hy, hz, { ...BOOK_SMALL, title: "Catatan", lines: [], open: false });
  bk.rotation.z = -0.12;
  const pencil = d2Pencil(r, hx, hy + 0.14, hz + 0.03, 0.35); pencil.rotation.z = 0.25; // pensil terjepit di atas sampul
  kid.handL = handTo(cam, kid, [hx + 0.07, hy - 0.08, hz]); // menerima dua tangan
  kid.handR = handTo(cam, kid, [hx + 0.16, hy - 0.02, hz]);
  chars(r, cam, "golden", [
    darma, kid,
    { who: "BuLastri", x: 2.85, y: 0.14, z: -2.9, mode: "sit", expr: "smile", facing: -1 },
    { who: "extraKid:0", x: -2.6, z: 1.72, expr: "laugh", facing: 1 },
    { who: "extraKid:2", x: 2.45, z: 1.72, expr: "grin", facing: -1 },
  ]);
};
const setPonsel = (r: G, cam: V3, close = false) => {
  nadiaShell(r);
  d2Laptop(r, -1.22, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const dontol: CharSpec = { who: "Dontol", x: 0.42, z: -1.15, expr: "shock", facing: -1 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [118, 452];
  phoneAt(r, HW(dontol, dontol.handR)); // ponsel ukuran wajar di tangan, teks utuh
  const nadia: CharSpec = { who: "Nadia", x: -0.68, z: -1.6, mode: "sit", expr: "neutral", facing: 1, tilt: close ? 6 : 3, handR: [80, 385] };
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setTepukBahu = (r: G, cam: V3) => {
  rapatShell(r, "810");
  d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka");
  d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const raka: CharSpec = { who: "Raka", x: 0.95, z: -1.7, expr: "smile", facing: 1 };
  raka.handR = handTo(cam, raka, [1.58, 1.38, -1.68]); // tepuk bahu Dontol, bukan wajah
  const dontol: CharSpec = { who: "Dontol", x: 1.78, z: -1.68, expr: "touched", facing: -1 };
  holdBook(r, dontol, 448, "Catatan", ["810 paket"]);
  chars(r, cam, "interiorDay", [
    { who: "BuSari", x: -2.55, z: -0.7, mode: "sit", expr: "smile", facing: 1 },
    { who: "Nadia", x: 0.62, z: -1.48, mode: "sit", expr: "smile", facing: 1, handL: [-70, 390] },
    raka, dontol,
  ]);
};
const setTarifWarga = (r: G, cam: V3) => {
  agenShell(r);
  d2Sack(r, -0.85, 0.92, -1.12, 0.62, "#e8dcc2", "karung-beras-warga");
  d2ClothesPackage(r, 0.35, 0.92, -1.18, 0.08);
  d2LabelStack(r, -1.7, 0.92, -1.2);
  const warga: CharSpec = { who: "extra:3", x: 2.5, z: -2.6, expr: "neutral", facing: 1 };
  warga.handR = handTo(cam, warga, [3.28, 2.12, -3.82]); // menunjuk tarif, papan utuh bebas
  chars(r, cam, "interiorSenja", [
    { who: "Dimas", x: -0.35, z: -2.15, expr: "smile", facing: 1, handR: [90, 445] },
    { who: "extra:1", x: -1.85, z: -0.4, expr: "neutral", facing: 1, handR: [88, 450] },
    warga,
  ]);
};
// lokasi yang hilang di v2
const setPerjalanan = (r: G, cam: V3) => {
  d2Ground(r, "kampung");
  d2House(r, -4.6, -4.9, { winPane: "#ffd9a0" });
  d2House(r, 4.8, -5.2, { winPane: "#ffd9a0" });
  d2Tree(r, -2.6, -2.6, 1.05); d2Tree(r, 2.9, -2.3, 0.95); d2Tree(r, -6.6, -1.6, 0.9);
  d2Fence(r, -8.5, -3.2, 2.0); d2Fence(r, 3.2, 8.5, 2.0);
  d2Motor(r, -0.5, -0.95, 0, { lean: 0 });
  const dontol: CharSpec = { who: "Dontol", x: -0.82, z: -1.02, expr: "smile", side: true, sideMode: "ride", hand: [452, 468] };
  d2Helmet(r, -0.76, 1.34, -0.98, Math.PI / 2);
  chars(r, cam, "golden", [dontol]);
};
const setMasukKantor = (r: G, cam: V3) => {
  nadiaShell(r);
  d2Table(r, 1.8, 0.9, -3.1, -0.4, "#7a6a58");
  d2Chair(r, -3.1, -1.15, 0);
  d2Laptop(r, -1.22, 0.78, -0.95, 0, 0.7, null, "laptop-nadia"); // Nadia sedang membuka laptop
  d2Pen(r, -0.82, 0.79, -0.78, 0.8, "#7b5ac9", "pulpen-nadia");
  const nadia: CharSpec = { who: "Nadia", x: -0.68, z: -1.6, mode: "sit", expr: "smile", facing: 1 };
  nadia.handL = handTo(cam, nadia, [-1.3, 0.96, -0.9]);
  const dontol: CharSpec = { who: "Dontol", x: 0.95, z: -0.75, expr: "neutral", facing: -1, mode: "stroll", phase: 0.22 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["cek data"]);
  chars(r, cam, "interiorDay", [
    nadia, dontol,
    { who: "extra:5", x: 2.7, z: -2.92, mode: "sit", expr: "neutral", facing: -1 },
    { who: "extra:0", x: -3.1, z: -1.08, mode: "sit", expr: "neutral", facing: 1 },
  ]);
};
const setPresentasiSebulan = (r: G, cam: V3) => {
  rapatShell(r, "blank");
  d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka");
  d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const dontol: CharSpec = { who: "Dontol", x: -0.2, z: -2.75, expr: "smile", facing: 0 };
  holdBook(r, dontol, 448, "Catatan", ["sebulan kemudian"]);
  chars(r, cam, "interiorDay", [
    { who: "BuSari", x: -2.55, z: -0.7, mode: "sit", expr: "smile", facing: 1 },
    { who: "Raka", x: -1.35, z: -1.48, mode: "sit", expr: "neutral", facing: 1, handL: [62, 415], handR: [-62, 445] },
    { who: "Nadia", x: 0.62, z: -1.48, mode: "sit", expr: "smile", facing: -1, handL: [-70, 390] },
    { who: "extra:1", x: 1.35, z: -1.48, mode: "sit", expr: "neutral", facing: -1 },
    dontol,
  ]);
};
const setKeluarRuangan = (r: G, cam: V3) => {
  rapatShell(r, "blank");
  const dontol: CharSpec = { who: "Dontol", x: 0.55, z: -0.9, expr: "smile", facing: 1, side: true, sideMode: "march", phase: 0.22 };
  const raka: CharSpec = { who: "Raka", x: -0.25, z: -0.95, expr: "smile", facing: 1 };
  raka.handR = handTo(cam, raka, [0.42, 1.36, -0.92]); // tepuk bahu sambil berjalan keluar
  const nadia: CharSpec = { who: "Nadia", x: 1.55, z: -1.05, expr: "smile", facing: -1, handL: [-95, 390] };
  const [lx, ly, lz] = HW(nadia, [-95, 448]);
  const lap = d2Laptop(r, lx, ly - 0.12, lz, 0, 0.02, null, "laptop-nadia"); // laptop tertutup dibawa keluar
  lap.rotation.z = 1.35;
  chars(r, cam, "interiorDay", [
    raka, dontol, nadia,
    { who: "BuSari", x: -2.55, z: -0.7, mode: "sit", expr: "smile", facing: 1 },
    { who: "extra:3", x: -1.6, z: -1.7, expr: "neutral", facing: 1, side: true, sideMode: "march", phase: 0.6 },
  ]);
};
const setLayarClose = (mode: "380" | "810") => (r: G, cam: V3) => {
  rapatShell(r, mode);
  const raka: CharSpec = { who: "Raka", x: -2.15, z: -2.7, expr: "grin", facing: 1 };
  raka.handR = handTo(cam, raka, [-1.15, mode === "380" ? 1.85 : 2.25, -3.8]);
  penAt(r, HW(raka, raka.handR), "#2a2438", "pulpen-raka", 1.15);
  chars(r, cam, "interiorDay", [raka]);
};
const setPulpenSari = (r: G, cam: V3) => {
  rapatShell(r, "380");
  const sari: CharSpec = { who: "BuSari", x: -2.55, z: -0.7, mode: "sit", expr: "stern", facing: 1 };
  sari.handR = handTo(cam, sari, [-2.18, 0.84, -0.62]); // mengetuk meja dengan ujung pulpen
  penAt(r, HW(sari, sari.handR), "#b03a2e", "pulpen-bu-sari", 0.35);
  chars(r, cam, "interiorDay", [
    sari,
    { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "shock", facing: 1 },
  ]);
};
const setLaptopRakaBuka = (r: G, cam: V3) => {
  rapatShell(r, "810");
  d2Laptop(r, -1.35, 0.78, -0.78, 0, 1.1, ["Agen Sukamaju - AGN-SKM-02|September-November: 380 paket"], "laptop-raka");
  const raka: CharSpec = { who: "Raka", x: -1.35, z: -1.48, mode: "sit", expr: "nervous", facing: -1 };
  raka.handR = handTo(cam, raka, [-1.22, 0.94, -0.86]); // membuka laptop sebentar (Beat 6)
  chars(r, cam, "interiorDay", [raka]);
};
const setKarungHitung = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 6; i++) d2Sack(r, -3.1 + i * 0.8, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  const kid: CharSpec = { who: "DontolKid", x: -0.55, z: -0.1, expr: "pensive", facing: -1, headTilt: 6 };
  kid.handL = handTo(cam, kid, [-1.15, 0.66, -0.85]); // menunjuk karung terakhir yang dihitung
  kid.handR = handTo(cam, kid, [-0.35, 0.6, -0.85]); // tepuk karung terakhir
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: 0.85, z: -0.85, expr: "smile", facing: -1, pose: "open" },
  ]);
};
const setAgenGeser = (r: G, cam: V3) => {
  agenShell(r);
  d2LabelStack(r, -1.95, 0.92, -1.2);
  d2Sack(r, -2.35, 0.92, -1.55, 0.62, "#e8dcc2", "karung-beras-warga"); // sudah digeser ke sisi rak
  d2ClothesPackage(r, -0.9, 0.92, -1.18, 0.08);
  d2SingleLabel(r, -0.9, 1.36, -1.16, 0.08, -0.5);
  d2Book(r, 0.55, 0.92, -1.22, -0.06, 2.72, { // digeser ke tengah meja menghadap Nadia/Dontol
    ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["Sep-2 Nov", "total 430 paket", "Pindah 3 Nov"],
  });
  d2Laptop(r, 1.42, 0.92, -1.32, 0.12, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const dimas: CharSpec = { who: "Dimas", x: -0.35, z: -2.15, expr: "smile", facing: 1 };
  dimas.handR = handTo(cam, dimas, [0.35, 0.98, -1.22]); // tangan menggeser buku ke tengah
  dimas.handL = handTo(cam, dimas, [-1.6, 1.15, -1.4]); // tangan lain di karung beras yang digeser
  const nadia: CharSpec = { who: "Nadia", x: 1.78, z: -2.15, expr: "smile", facing: -1, handL: [-80, 460] };
  chars(r, cam, "interiorSenja", [dimas, nadia]);
};
const setBukuAgenClose = (r: G, cam: V3) => {
  agenShell(r);
  d2Book(r, 0.55, 0.92, -1.22, -0.06, 2.72, {
    ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-02", lines: ["3-30 November", "total 380 paket", "Pindah 3 Nov"],
  });
  d2Laptop(r, 1.42, 0.92, -1.32, 0.12, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const nadia: CharSpec = { who: "Nadia", x: 1.78, z: -2.15, expr: "smile", facing: -1 };
  nadia.handL = handTo(cam, nadia, [0.78, 1.0, -1.22]); // menunjuk baris buku agen
  const dontol: CharSpec = { who: "Dontol", x: 0.05, z: -0.55, expr: "pensive", facing: 1, headTilt: 5 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [-48, 458];
  penAt(r, HW(dontol, dontol.handR));
  chars(r, cam, "interiorSenja", [nadia, dontol]);
};

// ---------- cek ekspresi / pose-view tiap karakter + skala ----------
const EXPRS: Expr[] = ["neutral", "smile", "sad", "nervous", "shock", "angry", "touched", "pensive"];
const setEkspresi = (who: string) => (r: G, cam: V3) => {
  d2Room(r, "#f2e2c4", "#a8896a", 10, 8, 3.15, undefined, "#5a7a72");
  d2Window(r, -4.88, 2.0, -1.4, 2.6, 1.5, "#cfeaf8", Math.PI / 2);
  d2Window(r, 4.88, 2.0, -1.4, 2.6, 1.5, "#cfeaf8", -Math.PI / 2);
  const specs: CharSpec[] = EXPRS.map((e, i) => ({
    who, x: -2.73 + i * 0.78, z: -1.25, expr: e, facing: 0,
    look: e === "pensive" ? -0.9 : e === "sad" ? 0.3 : 0,
    headTilt: e === "pensive" ? 9 : e === "sad" ? 6 : e === "touched" ? -4 : 0,
  }));
  chars(r, cam, "interiorDay", specs);
  EXPRS.forEach((e, i) => labelPlaque(r, e, -2.73 + i * 0.78, -0.42));
};
const setPose = (who: string) => (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -5.0, { winPane: "#ffd9a0" });
  d2Tree(r, -6.6, -2.4, 1.0); d2Tree(r, 6.8, -2.0, 0.88);
  d2Bench(r, -0.9, -1.72, 0, 1.5);
  d2Sack(r, 2.22, 0, -1.35, 0.95); // target menunjuk, nempel ujung tangan
  const xs = [-2.6, -1.75, -0.9, -0.05, 0.8, 1.65, 2.78];
  const pointer: CharSpec = { who, x: xs[5], z: -1.5, expr: "neutral", facing: 1 };
  pointer.handR = handTo(cam, pointer, [2.18, 0.72, -1.35]); // lengan lurus ke karung
  chars(r, cam, "golden", [
    { who, x: xs[0], z: -1.5, expr: "neutral" },
    { who, x: xs[1], z: -1.5, expr: "smile", side: true, sideMode: "march", phase: 0.22 },
    { who, x: xs[2], z: -1.62, mode: "sit", expr: "smile" },
    { who, x: xs[3], z: -1.5, mode: "crouch", expr: "pensive", headTilt: 6, handR: [95, 300], handL: [-95, 300] },
    { who, x: xs[4], z: -1.5, expr: "neutral", facing: 1, pose: "dekap" },
    pointer,
    { who, x: xs[6], z: -1.5, expr: "smile", side: true, sideMode: "stand" },
  ]);
  ["berdiri", "jalan", "duduk", "jongkok", "dekap", "menunjuk", "samping"]
    .forEach((t, i) => labelPlaque(r, t, xs[i], -0.58));
};
const setSkala = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, -1.6, -5.6, { winPane: "#ffd9a0" });
  d2Tree(r, -7.2, -2.6, 1.0); d2Tree(r, 7.4, -2.2, 0.88);
  d2Fence(r, -4.6, 3.4, -2.3); // rel 1,08 m sebidang di belakang barisan
  // pintu 2,1 m SEBIDANG kedalaman barisan (z sama), utuh dalam frame
  d2Box(r, 1.5, 2.6, 0.22, 4.25, 1.3, -1.92, "#f2dfba");
  d2Door(r, 4.25, -1.78, 0, "#5e7a4a");
  const row: [string, string][] = [
    ["Dontol", "Dontol"], ["DontolKid", "Dontol kecil"], ["Raka", "Raka"], ["BuSari", "Bu Sari"],
    ["PakDarma", "Pak Darma"], ["BuLastri", "Bu Lastri"], ["Dimas", "Dimas"], ["Nadia", "Nadia"],
  ];
  chars(r, cam, "golden", row.map(([who], i) => ({ who, x: -3.55 + i * 0.94, z: -1.75, expr: "neutral" as Expr })));
  row.forEach(([, label], i) => labelPlaque(r, label, -3.55 + i * 0.94, -0.82));
  labelPlaque(r, "pintu 2,1 m", 4.25, -0.82);
};

const BUILDERS: Record<string, (r: G, cam: V3) => void> = {
  "rapat-senin": (r, c) => setRapat(r, c, "senin"),
  "rapat-rabu": (r, c) => setRapat(r, c, "rabu"),
  "halaman-flashback": setHalaman,
  "meja-makan": setMejaMakan,
  "meja-nadia": setMejaNadia,
  "agen-sore": setAgen,
  "teras-malam": (r, c) => setTeras(r, c, false),
  "buku-ambil": (r, c) => setBukuStep(r, c, 0),
  "buku-pakai": (r, c) => setBukuStep(r, c, 1),
  "buku-parkir": (r, c) => setBukuStep(r, c, 2),
  "laptop-ambil": (r, c) => setLaptopStep(r, c, 0),
  "laptop-pakai": (r, c) => setLaptopStep(r, c, 1),
  "laptop-parkir": (r, c) => setLaptopStep(r, c, 2),
  "catatan-ambil": (r, c) => setCatatanStep(r, c, 0),
  "catatan-pakai": (r, c) => setCatatanStep(r, c, 1),
  "catatan-parkir": (r, c) => setCatatanStep(r, c, 2),
  "label-ambil": (r, c) => setLabelStep(r, c, 0),
  "label-pakai": (r, c) => setLabelStep(r, c, 1),
  "label-parkir": (r, c) => setLabelStep(r, c, 2),
  "motor-ambil": (r, c) => setMotorStep(r, c, 0),
  "motor-pakai": (r, c) => setMotorStep(r, c, 1),
  "motor-parkir": (r, c) => setMotorStep(r, c, 2),
  "serah-buku": setSerahBuku,
  "ponsel": (r, c) => setPonsel(r, c, false),
  "tepuk-bahu": setTepukBahu,
  "teh-antar": (r, c) => setTeras(r, c, true),
  "tarif-warga": setTarifWarga,
  "skala-identitas": setSkala,
  "perjalanan-motor": setPerjalanan,
  "masuk-kantor": setMasukKantor,
  "presentasi-sebulan": setPresentasiSebulan,
  "keluar-ruangan": setKeluarRuangan,
  "ponsel-close": (r, c) => setPonsel(r, c, true),
  "layar-810-close": setLayarClose("810"),
  "layar-380-close": setLayarClose("380"),
  "pulpen-sari-ketuk": setPulpenSari,
  "laptop-raka-buka": setLaptopRakaBuka,
  "karung-hitung": setKarungHitung,
  "agen-geser": setAgenGeser,
  "buku-agen-close": setBukuAgenClose,
};
for (const who of ["Dontol", "Raka", "BuSari", "PakDarma", "BuLastri", "Dimas", "Nadia"]) {
  BUILDERS[`ekspresi-${who}`] = setEkspresi(who);
  BUILDERS[`pose-${who}`] = setPose(who);
}

export class World {
  root = new THREE.Group();
  private cache = new Map<string, G>();
  private hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
  private sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  private skyMat: THREE.ShaderMaterial;
  private sunDisc: THREE.Mesh;
  constructor() {
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.camera.left = -11; this.sun.shadow.camera.right = 11;
    this.sun.shadow.camera.top = 11; this.sun.shadow.camera.bottom = -11;
    this.sun.shadow.camera.far = 50; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 6;
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color("#8a6f8a") }, uMid: { value: new THREE.Color("#e8967c") },
        uHor: { value: new THREE.Color("#ffd08a") }, uSunDir: { value: new THREE.Vector3(-0.45, 0.1, -1).normalize() },
        uSunCol: { value: new THREE.Color(1.6, 1.05, 0.55) }, uSunK: { value: 1 },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vDir; uniform vec3 uTop, uMid, uHor, uSunCol; uniform vec3 uSunDir; uniform float uSunK;
        void main(){ float h = clamp(vDir.y, -0.08, 1.0);
          vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.22, h));
          c = mix(c, uTop, smoothstep(0.18, 0.65, h));
          float s = max(dot(normalize(vDir), uSunDir), 0.0);
          c += uSunCol * uSunK * (pow(s, 90.0) * 0.85 + pow(s, 8.0) * 0.22);
          gl_FragColor = vec4(c, 1.0); }`,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), this.skyMat);
    sky.layers.set(NOINK); sky.renderOrder = -10; sky.frustumCulled = false;
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.8, 1.05), fog: false }));
    this.sunDisc.position.set(-16, 4.2, -42); this.sunDisc.layers.set(NOINK);
    this.root.add(this.hemi, this.sun, this.sun.target, sky, this.sunDisc);
  }
  update(f: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const still = stillAt(f);
    const P = PRESETS[still.light];
    scene.background = new THREE.Color(P.sky);
    scene.fog = new THREE.Fog(P.fog, P.fogNear, P.fogFar);
    TONE.uLitCol.value.set(...P.lit); TONE.uShadeCol.value.set(...P.shade);
    TONE.uShadeLift.value.set(...P.lift); TONE.uLambert.value = P.lambert;
    TONE.uSideK.value = P.sideK; TONE.uTerm.value = P.term; TONE.uSat.value = P.sat;
    TONE.uBounce.value.set(...P.bounce);
    CHAR.uCharTint.value.set(...P.charTint); CHAR.uCharShade.value = P.charShade;
    CHAR.uGrad.value = P.charGrad; CHAR.uBodyGrad.value = P.bodyGrad;
    CHAR.uSideTint.value.set(...P.sideTint);
    CARD_K.uGain.value = 1.03 * P.charGain;
    this.hemi.color.set(P.hemiSky); this.hemi.groundColor.set(P.hemiGround); this.hemi.intensity = P.hemiI;
    this.sun.color.set(P.sunCol); this.sun.intensity = P.sunI;
    this.sun.castShadow = P.shadow;
    this.sun.position.set(...P.sunPos); this.sun.target.position.set(0, 0.8, -1.2);
    (this.skyMat.uniforms.uTop.value as THREE.Color).set(P.skyTop);
    (this.skyMat.uniforms.uMid.value as THREE.Color).set(P.skyMid);
    (this.skyMat.uniforms.uHor.value as THREE.Color).set(P.skyHor);
    this.skyMat.uniforms.uSunK.value = P.sunDisc ? 1 : 0;
    this.sunDisc.visible = P.sunDisc;
    let grp = this.cache.get(still.scene);
    if (!grp) {
      grp = new THREE.Group(); grp.name = still.scene;
      BUILDERS[still.scene](grp, still.cam);
      this.cache.set(still.scene, grp);
      this.root.add(grp);
    }
    for (const [k, g] of this.cache) g.visible = k === still.scene;
    camera.position.set(...still.cam);
    camera.lookAt(...still.look);
    camera.fov = still.fov; camera.updateProjectionMatrix();
    return new THREE.Vector3(...still.look);
  }
}
export { STILLS };
