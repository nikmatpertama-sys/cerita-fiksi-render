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
  d2ShelfBooks, d2Helmet, d2Motor, d2WallDecor, d2LightPool,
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
// Wajah interior/malam lebih redup dari siang tapi masuk rentang Tahap 3a
// (charGain: interiorDay 0,93 / senja 0,72 / lampu 0,72 / malam 0,60,
// diekstrapolasi dari luma terukur Gate3-v3); golden backlit
// violet-blue, bukan cuci oranye merata.
export const PRESETS: Record<LightCond, Preset> = {
  day: fromCAS("day", [7, 10, 7]),
  golden: { ...fromCAS("golden", [-9, 3.5, 6]), charGain: 0.72, charTint: [1.0, 0.72, 0.5], sideTint: [0.78, 0.74, 0.98], charGrad: 0.13 },
  interiorSenja: { ...fromCAS("golden", [-8, 4, 7]), shadow: false, charGain: 0.72, charTint: [1.0, 0.78, 0.6], sideTint: [0.8, 0.76, 0.98] },
  interiorDay: {
    lit: [1.34, 1.36, 1.32], shade: [0.28, 0.28, 0.36], lift: [0.05, 0.06, 0.11],
    lambert: 0.35, sideK: 0.84, term: 0.2, sat: 1.06, bounce: [0, 0, 0],
    charTint: [0.96, 0.98, 1.0], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22,
    sideTint: [0.9, 0.91, 0.98], charGain: 0.93,
    sky: "#b8d0ec", fog: "#d8e2ee", fogNear: 18, fogFar: 60,
    sunCol: "#eaf2ff", sunI: 2.0, sunPos: [-7, 7, 5], hemiSky: "#dcecff", hemiGround: "#b49a78", hemiI: 0.48,
    grade: "day", blobLight: "day", shadow: false,
    skyTop: "#3373cc", skyMid: "#6a9fe0", skyHor: "#b8d0ec", sunDisc: false,
  },
  interiorLamp: {
    lit: [1.28, 0.88, 0.52], shade: [0.17, 0.16, 0.3], lift: [0.04, 0.035, 0.09],
    lambert: 0.35, sideK: 0.82, term: 0.07, sat: 1.06, bounce: [0.04, 0.02, 0],
    charTint: [1.0, 0.84, 0.68], charShade: 0.85, charGrad: 0.1, bodyGrad: 0.26,
    sideTint: [0.82, 0.8, 0.96], charGain: 0.72,
    sky: "#2a3560", fog: "#3a3560", fogNear: 14, fogFar: 48,
    sunCol: "#ffd9a0", sunI: 0.9, sunPos: [3, 6, 5], hemiSky: "#7a94c4", hemiGround: "#4a3e58", hemiI: 0.36,
    grade: "day", blobLight: "golden", shadow: false,
    skyTop: "#141e36", skyMid: "#2a3a66", skyHor: "#3a4a72", sunDisc: false,
  },
  night: {
    lit: [0.42, 0.5, 0.74], shade: [0.12, 0.14, 0.27], lift: [0.025, 0.035, 0.08],
    lambert: 0.35, sideK: 0.84, term: 0.2, sat: 1.0, bounce: [0, 0, 0],
    charTint: [0.88, 0.92, 1.0], charShade: 0.84, charGrad: 0.07, bodyGrad: 0.2,
    sideTint: [0.8, 0.82, 0.98], charGain: 0.6,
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
  const dx = Math.max(-280, Math.min(280, (hx - sp.x) / (SU * sc)));
  const hh = Math.max(170, Math.min(770, (hy - (sp.y ?? 0)) / (SU * sc)));
  return [dx, hh];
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
  const pen = d2Pen(r, at[0] - 0.04, at[1] + 0.05, at[2] + 0.04, 0.3, c, name);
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
  d2Screen(r, screen, -0.55, 2.08, -3.82, 2.7); // bawah 1,24 di atas kepala duduk, atas 2,92 < plafon
  d2WallDecor(r, 2.9, 2.05, -3.9, "#2e6b7a");
  d2LampHang(r, -3.1, 0.5, 3.15, "#2e6b7a", true); // lampu sisi, tidak menutup layar
  d2LampHang(r, 3.1, 0.5, 3.15, "#2e6b7a", false);
  d2LightPool(r, -0.4, 0.01, -0.7, 2.2);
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
    const raka: CharSpec = { who: "Raka", x: -2.05, z: -3.05, expr: "grin", facing: 1 };
    raka.handR = [230, 710]; // pulpen tangan kanan menunjuk batang 380 di layar
    penAt(r, HW(raka, raka.handR), "#b03a2e", "pulpen-raka", 0.9);
    const sari: CharSpec = { who: "BuSari", x: -2.45, z: -0.95, mode: "sit", expr: "stern", facing: 1 };
    d2Pen(r, -2.12, 0.8, -0.72, 0.5, "#b03a2e", "pulpen-bu-sari"); // terparkir di meja depannya
    sari.handR = [150, 405]; // tangan di meja dekat pulpen parkir
    const dontol: CharSpec = { who: "Dontol", x: 1.35, z: -1.48, mode: "sit", expr: "nervous", facing: -1, headTilt: 7 };
    d2Book(r, 1.22, 0.78, -1.08, -0.1, 2.72, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["cek lagi..."], leftTitle: "Senin", leftLines: ["380?"] });
    dontol.handR = [60, 425]; // pulpen di tangan menulis di halaman kanan
    penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", 0.8);
    dontol.handL = [-80, 410]; // tangan lain menahan halaman kiri
    chars(r, cam, "interiorDay", [
      sari, raka, dontol,
      { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "laugh", facing: 1 },
      { who: "extra:1", x: 0.45, z: -1.48, mode: "sit", expr: "laugh", facing: -1 },
    ]);
  } else {
    d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka"); // tertutup di depan Raka
    d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia"); // di sisi kiri Nadia
    const nadia: CharSpec = { who: "Nadia", x: 0.62, z: -1.48, mode: "sit", expr: "smile", facing: -1 };
    nadia.handL = [-150, 415]; nadia.handR = [-60, 405]; // dua tangan di keyboard laptopnya
    d2Pen(r, 0.42, 0.8, -0.66, 0.8, "#7b5ac9", "pulpen-nadia"); // pulpen parkir di meja, tidak hilang
    const dontol: CharSpec = { who: "Dontol", x: 1.75, z: -1.55, expr: "nervous", facing: -1, headTilt: 4 };
    holdBook(r, dontol, 448, "Catatan", ["810 paket"]);
    penAt(r, [-1.35 + 95 * SU * scaleOf("Raka"), 440 * SU * scaleOf("Raka"), -1.4], "#b03a2e", "pulpen-raka", 0.9);
    d2Pen(r, -2.12, 0.8, -0.72, 0.5, "#b03a2e", "pulpen-bu-sari");
    chars(r, cam, "interiorDay", [
      { who: "BuSari", x: -2.45, z: -0.95, mode: "sit", expr: "neutral", facing: 1, handR: [150, 405] },
      { who: "Raka", x: -1.35, z: -1.48, mode: "sit", expr: "shock", facing: 1, handL: [-70, 410], handR: [95, 440] }, // pulpen tetap tergenggam
      { who: "extra:3", x: -0.45, z: -1.48, mode: "sit", expr: "nervous", facing: 1 },
      nadia, dontol,
    ]);
  }
};

// ---------- lokasi 2: halaman flashback ----------
const halamanShell = (r: G) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -4.6, { winPane: "#ffd9a0" });
  d2Tree(r, -6.4, -2.2, 1.05); d2Tree(r, 6.6, -1.7, 0.9);
  d2Fence(r, -8.5, -3.6, 1.9); d2Fence(r, 3.6, 8.5, 1.9); // pagar sisi, subjek tidak tertutup
};
const setHalaman = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 6; i++) d2Sack(r, -3.1 + i * 0.8, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 2.85, -3.05, 0, 1.8).position.y = 0.14;
  const st = d2Table(r, 0.85, 0.6, 1.7, -2.45, "#8a5f3d", 0.55); st.position.y = 0.14; // meja kecil teras di depan bangku
  d2Book(r, 1.52, 0.7, -2.48, 0.15, 0.05, { ...BOOK_SMALL, title: "Catatan", lines: [] });
  d2Pencil(r, 1.92, 0.71, -2.34, 0.7); // pensil pendek kuning di meja kecil, terlihat
  const kid: CharSpec = { who: "DontolKid", x: -1.0, z: -0.15, expr: "pensive", facing: -1, headTilt: 6 };
  kid.handL = [-200, 470]; // menunjuk karung yang dihitung, lengan proporsional
  kid.handR = [90, 300];
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: 0.85, z: -0.85, expr: "neutral", facing: -1, handR: [150, 380] }, // tangan di karung terakhir
    { who: "BuLastri", x: 2.85, y: 0.14, z: -2.78, mode: "sit", expr: "smile", facing: -1 },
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
  d2LightPool(r, 0, 0.79, -0.65, 1.7); d2WallDecor(r, 3.4, 2.0, -3.68, "#7a8c62");
  d2Table(r, 3.4, 1.15, 0, -0.65, "#a8724a");
  const seats: [string, number][] = [["PakDarma", -1.25], ["BuLastri", -0.42], ["Dimas", 0.42], ["Dontol", 1.25]];
  for (const [, cx] of seats) { d2Chair(r, cx, -1.55, 0, "#7a8c62"); d2PlateSet(r, cx, 0.78, -0.92); }
  d2FoodCenter(r, -0.35, 0.78, -0.28);
  d2Book(r, 0.78, 0.78, -1.14, 0.1, 0.05, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] }); // samping piring Dimas, tidak menimpa
  d2Plant(r, -3.9, -3.0, 1.0); d2Plant(r, 3.9, 1.6, 0.9);
  const dontol: CharSpec = { who: "Dontol", x: 1.25, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 7 };
  dontol.handR = [65, 445]; // sendok berhenti di atas piringnya
  spoonAt(r, HW(dontol, dontol.handR));
  const dimas: CharSpec = { who: "Dimas", x: 0.42, z: -1.48, mode: "sit", expr: "nervous", facing: 1, headTilt: 6 };
  dimas.handR = [150, 415]; // tangan di sampul buku samping piringnya
  const darma: CharSpec = { who: "PakDarma", x: -1.25, z: -1.48, mode: "sit", expr: "neutral", facing: 1, handR: [80, 435] };
  spoonAt(r, HW(darma, darma.handR!)); // makan dengan sendok
  const lastri: CharSpec = { who: "BuLastri", x: -0.42, z: -1.48, mode: "sit", expr: "nervous", facing: 1, handR: [95, 400], handL: [-80, 395] };
  // sendok Bu Lastri terparkir di piringnya (d2PlateSet), tangan lepas di meja
  chars(r, cam, "interiorLamp", [darma, lastri, dimas, dontol]);
};

// ---------- lokasi 4: meja Nadia ----------
const nadiaShell = (r: G) => {
  d2Room(r, "#e2e8dc", "#9a9484", 10, 8, 3.15, undefined, "#5a7a8c");
  d2Window(r, -2.9, 2.05, -3.88, 2.8, 1.55, "#cfeaf8");
  d2Window(r, 1.3, 2.05, -3.88, 2.8, 1.55, "#cfeaf8");
  d2Door(r, 4.88, 0.9, -Math.PI / 2, "#5a6b7a");
  d2LampHang(r, -2.9, 0.4, 3.15, "#2e6b7a", true); d2LightPool(r, -0.9, 0.79, -0.95, 1.1);
  d2WallDecor(r, 3.6, 2.05, -3.9, "#5a7a8c");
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
  d2Laptop(r, -1.08, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia"); // kiri Nadia, wajah bebas
  const nadia: CharSpec = { who: "Nadia", x: -0.55, z: -1.6, mode: "sit", expr: "shock", facing: -1 };
  nadia.handL = [-185, 500]; // pulpen menunjuk dua baris kode di layar
  penAt(r, HW(nadia, nadia.handL), "#7b5ac9", "pulpen-nadia", 1.1);
  nadia.handR = [-40, 410];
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
  d2LightPool(r, -0.4, 0.93, -1.3, 2.0); d2WallDecor(r, 2.2, 2.15, -3.9, "#b03a2e");
  d2PackageShelf(r, -4.0, -3.25, 0.08, 2.2, 2.1);
  d2PackageShelf(r, 4.45, -2.6, -Math.PI / 2, 1.9, 2.0); // rak samping: sudut ruang terbaca
  d2TariffBoard(r, 3.85, 1.82, -3.84, 0); // utuh, tidak ketutup tokoh
  d2Table(r, 4.4, 1.05, -0.2, -1.3, "#8a5f3d", 0.92);
  d2Plant(r, -4.5, 1.9, 0.95);
};
const setAgen = (r: G, cam: V3) => {
  agenShell(r);
  d2LabelStack(r, -1.95, 0.92, -1.2);
  d2Sack(r, -1.4, 0.92, -1.18, 0.45, "#e8dcc2", "karung-beras-warga"); // karung beras kecil 5 kg
  d2ClothesPackage(r, -0.45, 0.92, -1.18, 0.08);
  d2SingleLabel(r, -0.45, 1.13, -0.96, 0.08, -1.25); // label tertempel di muka paket baju, terbaca
  d2Book(r, 0.8, 0.92, -1.22, -0.06, 2.72, {
    ...BOOK_AGEN, title: "AGN-SKM-02", lines: ["3-30 November", "total 380 paket"],
    leftTitle: "AGN-SKM-01", leftLines: ["Sep-2 November", "total 430 paket", "Pindah 3 Nov"],
  });
  d2Laptop(r, 1.42, 0.92, -1.32, 0.12, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Package(r, 2.85, 0, -2.3, 0.15, 1.0);
  d2Package(r, 2.9, 0.36, -2.25, -0.1, 0.9);
  const dimas: CharSpec = { who: "Dimas", x: -0.75, z: -1.95, expr: "smile", facing: 1 };
  dimas.handR = [140, 560]; // tangan menekan label di paket baju
  dimas.handL = [-120, 470];
  const nadia: CharSpec = { who: "Nadia", x: 1.6, z: -2.0, expr: "smile", facing: -1 };
  nadia.handL = [-175, 475]; // tangan di halaman buku agen
  const dontol: CharSpec = { who: "Dontol", x: 2.55, z: -0.55, expr: "pensive", facing: -1, headTilt: 5 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [-48, 458];
  penAt(r, HW(dontol, dontol.handR));
  const wargaBeras: CharSpec = { who: "extra:1", x: -2.05, z: -0.45, expr: "neutral", facing: 1 };
  wargaBeras.handR = [190, 520]; // tangan ke karung beras kecilnya di counter
  const wargaBaju: CharSpec = { who: "extra:2", x: -0.95, z: -0.4, expr: "smile", facing: 1 };
  wargaBaju.handR = [150, 500]; // tangan ke paket bajunya
  const wargaTarif: CharSpec = { who: "extra:3", x: 3.0, z: -3.0, expr: "neutral", facing: 1 };
  wargaTarif.handR = [175, 640]; // menunjuk tepi papan tarif, teks bebas
  chars(r, cam, "interiorSenja", [dimas, nadia, dontol, wargaBeras, wargaBaju, wargaTarif]);
};

// ---------- lokasi 6: teras malam ----------
const setTeras = (r: G, cam: V3, antar = false) => {
  d2Ground(r, "kampung");
  d2House(r, 0.6, -4.35, { winPane: "#ffd9a0" });
  d2Tree(r, -6.2, -2.0, 1.0); d2Tree(r, 6.4, -1.5, 0.88);
  const moon = d2Sph(r, 0.5, 6.5, 6.4, -14, "#e8e2d0"); moon.material = new THREE.MeshBasicMaterial({ color: "#e8e2d0" }); moon.layers.set(NOINK);
  d2Bench(r, 0.85, -2.62, 0, 2.0).position.y = 0.14; // di antara pilar -0,8 dan 2,0: wajah bebas
  const st = d2Table(r, 0.8, 0.55, -0.28, -2.4, "#8a5f3d", 0.55); st.position.y = 0.14; // meja kecil di samping Dontol
  d2LampHang(r, 0.55, -2.05, 2.9, "#a8725a", true); // lampu teras terlihat di atas mereka
  d2LightPool(r, 0.55, 0.15, -2.35, 1.6);
  d2Fence(r, -8.5, -2.7, 1.9); d2Fence(r, 2.7, 8.5, 1.9);
  const dontol: CharSpec = { who: "Dontol", x: 0.42, y: 0.14, z: -2.5, mode: "sit", expr: "pensive", facing: 1, headTilt: 8 };
  holdBook(r, dontol, 425, "Catatan", ["besok bicara..."]);
  if (!antar) {
    d2TeaGlass(r, -0.32, 0.7, -2.38); // teh terparkir di meja kecil samping Dontol
    chars(r, cam, "night", [
      dontol,
      { who: "BuLastri", x: 1.32, y: 0.14, z: -2.5, mode: "sit", expr: "touched", facing: -1, handL: [-80, 400] },
    ]);
  } else {
    const lastri: CharSpec = { who: "BuLastri", x: 1.65, z: -1.7, expr: "smile", facing: -1, handL: [-95, 435], handR: [-35, 420] };
    const [tx, ty, tz] = HW(lastri, [-65, 435]);
    d2TeaGlass(r, tx - 0.05, ty - 0.01, tz); // tangan di bawah alas gelas
    chars(r, cam, "night", [dontol, lastri]);
  }
};

// ---------- bukti interaksi ----------
const setBukuStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  rapatShell(r, "380");
  const dontol: CharSpec = { who: "Dontol", x: 0.95, z: -1.48, mode: "sit", expr: step === 2 ? "smile" : "pensive", facing: -1, headTilt: step === 1 ? 9 : 5 };
  if (step === 0) { // ambil: tangan mengambil pulpen di atas buku tertutup sampul cokelat
    d2Book(r, 0.85, 0.78, -1.08, -0.1, 0.05, { ...BOOK_SMALL, title: "Catatan", lines: [] });
    dontol.handR = [55, 425];
    penAt(r, HW(dontol, dontol.handR));
    dontol.handL = [-75, 410]; // tangan lain di sampul buku
  } else if (step === 1) { // pakai: buku terbuka, pulpen menulis "Jumat ini" terbaca
    d2Book(r, 0.85, 0.78, -1.08, -0.1, 2.72, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["Jumat ini"], leftTitle: "Senin", leftLines: ["380?"] });
    dontol.handR = [65, 430];
    penAt(r, HW(dontol, dontol.handR));
    dontol.handL = [-85, 410];
  } else { // parkir: buku tertutup, pulpen di atas sampul, tangan lepas di meja
    d2Book(r, 0.85, 0.78, -1.08, -0.1, 0.04, { ...BOOK_SMALL, title: "Catatan", lines: [] });
    d2Pen(r, 0.98, 0.83, -1.02, 0.9, "#2a3a8c", "pulpen-dontol"); // pulpen parkir di atas buku
    dontol.handR = [120, 400];
    dontol.handL = [-80, 405];
  }
  chars(r, cam, "interiorDay", [dontol]);
};
const setLaptopStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  nadiaShell(r);
  // parkir Selasa pagi: laptop TETAP TERBUKA di meja Nadia (skrip Beat 4)
  const lid = step === 0 ? 0.75 : 1.85;
  d2Laptop(r, -1.08, 0.78, -0.95, 0, lid, LAPTOP_NADIA, "laptop-nadia");
  const nadia: CharSpec = { who: "Nadia", x: -0.55, z: -1.6, mode: "sit", expr: step === 1 ? "shock" : "neutral", facing: -1 };
  if (step === 0) { // ambil/buka: tangan di tepi atas tutup laptop, pulpen terparkir di meja
    nadia.handL = [-190, 520];
    nadia.handR = [-50, 410];
    d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
  } else if (step === 1) { // pakai: pulpen menunjuk baris AGN-SKM-02, pulpen tidak hilang
    nadia.handL = [-185, 500];
    penAt(r, HW(nadia, nadia.handL), "#7b5ac9", "pulpen-nadia", 1.1);
    nadia.handR = [-40, 410];
  } else { // parkir: laptop tetap terbuka, pulpen kembali di meja, tangan di keyboard
    d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
    nadia.handL = [-140, 415];
    nadia.handR = [-50, 405];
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
  d2PlateSet(r, 0.35, 0.78, -0.88); d2PlateSet(r, 1.3, 0.78, -0.88);
  d2FoodCenter(r, -0.45, 0.78, -0.28); d2LightPool(r, 0.6, 0.79, -0.8, 1.3);
  const dimas: CharSpec = { who: "Dimas", x: 0.35, z: -1.48, mode: "sit", expr: step === 1 ? "smile" : "neutral", facing: 1 };
  if (step === 0) d2Book(r, 0.72, 0.78, -1.14, 0.1, 0.05, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] });
  else if (step === 1) d2Book(r, 0.72, 0.78, -1.14, 0.1, 2.72, { // dua halaman terbaca: 01 kiri, 02 kanan
    ...BOOK_AGEN, title: "AGN-SKM-02", lines: ["3-30 November", "total 380 paket"],
    leftTitle: "AGN-SKM-01", leftLines: ["Sep-2 November", "total 430 paket", "Pindah 3 Nov"],
  });
  else d2Book(r, 0.72, 0.78, -1.14, 0.1, 0.04, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] }); // kembali di samping piring
  if (step === 0) { dimas.handR = [155, 420]; dimas.handL = [60, 405]; } // dua tangan mengambil buku
  else if (step === 1) { dimas.handR = [175, 430]; dimas.handL = [55, 410]; } // tangan menahan halaman kanan/kiri
  else { dimas.handR = [70, 445]; spoonAt(r, HW(dimas, dimas.handR)); dimas.handL = [-70, 400]; } // kembali makan
  const dontol: CharSpec = { who: "Dontol", x: 1.3, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 7, handL: [-110, 420], handR: [60, 440] };
  spoonAt(r, HW(dontol, dontol.handR!)); // sendok Dontol berhenti di atas piring
  chars(r, cam, "interiorLamp", [dimas, dontol]);
};
const setLabelStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  agenShell(r);
  d2LabelStack(r, -0.35, 0.92, -1.25);
  d2Sack(r, -1.15, 0.92, -1.18, 0.45, "#e8dcc2", "karung-beras-warga"); // karung beras kecil
  const dimas: CharSpec = { who: "Dimas", x: 0.2, z: -1.95, expr: step === 2 ? "smile" : "neutral", facing: 1 };
  if (step === 0) { // ambil: label terangkat dari tumpukan, nempel tangan kiri
    d2ClothesPackage(r, 0.85, 0.92, -1.18, 0.08);
    dimas.handL = [-190, 500];
    const [lx, ly, lz] = HW(dimas, dimas.handL);
    d2SingleLabel(r, lx, ly - 0.05, lz + 0.06, 0.15, -1.1); // label tegak di tangan, terbaca
    dimas.handR = [120, 460];
  } else if (step === 1) { // pakai: label ditempel di muka paket baju, tangan menekan label
    d2ClothesPackage(r, 0.85, 0.92, -1.18, 0.08);
    d2SingleLabel(r, 0.85, 1.14, -0.96, 0.08, -1.25);
    dimas.handR = [215, 540]; // tangan menekan label di paket
    dimas.handL = [-90, 460];
  } else { // parkir: paket berlabel digeser ke sisi rak, karung ke sisi rak, tangan lepas
    d2Package(r, -3.6, 1.05, -3.1, 0.12, 0.95);
    d2ClothesPackage(r, 1.15, 0.92, -1.22, -0.1);
    d2SingleLabel(r, 1.15, 1.14, -1.0, -0.1, -1.25);
    dimas.handR = [150, 500]; dimas.handL = [-160, 480]; // tangan menggeser paket/karung ke rak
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
    const dontol: CharSpec = { who: "Dontol", x: 0.62, z: -0.95, expr: "neutral", facing: -1, handL: [-95, 445], handR: [95, 445] };
    const [hx, hy, hz] = HW(dontol, [0, 455]);
    d2Helmet(r, hx, hy - 0.02, hz + 0.05, 0.4); // rim helm di dua tangan
    chars(r, cam, "golden", [dontol]);
  } else if (step === 1) { // pakai: duduk di jok terisi, kaki di dek, tangan di setang, helm di kepala wajah bebas
    d2Motor(r, -0.5, -0.85, 0, { lean: 0 });
    const dontol: CharSpec = { who: "Dontol", x: -0.68, z: -0.78, expr: "smile", side: true, sideMode: "ride", sidePose: 1, hand: [545, 505] };
    d2Helmet(r, -0.6, 1.42, -0.76, Math.PI / 2); // rim di garis mata, kubah di atas kepala
    chars(r, cam, "golden", [dontol]);
  } else { // parkir: helm bertumpu di jok, Dontol berdiri lega
    d2Motor(r, -0.95, -0.85, 0.25, { lean: 0.12, helmetAt: "jok" });
    chars(r, cam, "golden", [{ who: "Dontol", x: 0.75, z: -0.95, expr: "relief", facing: -1 }]);
  }
};

// ---------- scene kunci tambahan ----------
const setSerahBuku = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 5; i++) d2Sack(r, -3.4 + i * 0.8, 0, -1.1, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 2.85, -3.05, 0, 1.8).position.y = 0.14;
  const st = d2Table(r, 0.85, 0.6, 1.7, -2.45, "#8a5f3d", 0.55); st.position.y = 0.14; // meja kecil teras asal buku
  const darma: CharSpec = { who: "PakDarma", x: -0.42, z: -1.55, expr: "smile", facing: 1, handR: [140, 430], handL: [75, 405] };
  const kid: CharSpec = { who: "DontolKid", x: 0.38, z: -1.5, expr: "shock", facing: -1, handL: [-140, 520], handR: [-70, 490] };
  const bk = d2HeldBook(r, 0.02, 0.92, -1.42, { ...BOOK_SMALL, title: "Catatan", lines: [], open: false });
  bk.rotation.z = -0.12;
  const pencil = d2Pencil(r, 0.02, 1.07, -1.38, 0.35); pencil.rotation.z = 0.25; // pensil terjepit di atas sampul
  chars(r, cam, "golden", [
    darma, kid,
    { who: "BuLastri", x: 2.85, y: 0.14, z: -2.78, mode: "sit", expr: "smile", facing: -1 },
    { who: "extraKid:0", x: -2.6, z: 1.72, expr: "laugh", facing: 1 },
    { who: "extraKid:2", x: 2.45, z: 1.72, expr: "grin", facing: -1 },
  ]);
};
const setPonsel = (r: G, cam: V3, close = false) => {
  nadiaShell(r);
  d2Laptop(r, -1.08, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const dontol: CharSpec = { who: "Dontol", x: 0.42, z: -1.15, expr: "shock", facing: -1 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [118, 452];
  phoneAt(r, HW(dontol, dontol.handR)); // ponsel ukuran wajar di tangan, teks utuh
  d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia"); // pulpen parkir, kontinuitas
  const nadia: CharSpec = { who: "Nadia", x: -0.55, z: -1.6, mode: "sit", expr: "neutral", facing: 1, tilt: close ? 8 : 6, handR: [110, 420], handL: [-120, 410] }; // condong ikut membaca
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setTepukBahu = (r: G, cam: V3) => {
  rapatShell(r, "810");
  d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka");
  d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const raka: CharSpec = { who: "Raka", x: 1.12, z: -1.7, expr: "smile", facing: 1 };
  raka.handR = [195, 525]; // tangan tepat di bahu kiri Dontol (y~1,19 m), bukan wajah
  raka.handL = [-80, 420];
  penAt(r, HW(raka, raka.handL), "#b03a2e", "pulpen-raka", 0.9);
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
  d2Sack(r, -0.85, 0.92, -1.12, 0.45, "#e8dcc2", "karung-beras-warga");
  d2ClothesPackage(r, 0.35, 0.92, -1.18, 0.08);
  d2LabelStack(r, -1.7, 0.92, -1.2);
  const warga: CharSpec = { who: "extra:3", x: 3.0, z: -3.0, expr: "neutral", facing: 1 };
  warga.handR = [175, 640]; // menunjuk tepi papan tarif, lengan proporsional, teks bebas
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
  d2Tree(r, -4.8, -3.4, 0.95); d2Tree(r, 4.9, -3.2, 0.88); d2Tree(r, -7.2, -1.8, 0.9); // pohon latar, tidak menutup motor
  d2Fence(r, -8.5, -3.2, 2.0); d2Fence(r, 3.2, 8.5, 2.0);
  d2Motor(r, -0.5, -0.95, 0, { lean: 0 });
  const dontol: CharSpec = { who: "Dontol", x: -0.68, z: -0.88, expr: "smile", side: true, sideMode: "ride", sidePose: 1, hand: [545, 505] };
  d2Helmet(r, -0.6, 1.42, -0.86, Math.PI / 2);
  chars(r, cam, "golden", [dontol]);
};
const setMasukKantor = (r: G, cam: V3) => {
  nadiaShell(r);
  d2Table(r, 1.8, 0.9, -3.1, -0.4, "#7a6a58");
  d2Chair(r, -3.1, -1.15, 0);
  d2Laptop(r, -1.08, 0.78, -0.95, 0, 0.75, LAPTOP_NADIA, "laptop-nadia"); // Nadia sedang membuka laptop
  d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
  const nadia: CharSpec = { who: "Nadia", x: -0.55, z: -1.6, mode: "sit", expr: "smile", facing: 1 };
  nadia.handL = [-190, 520]; nadia.handR = [-50, 410]; // tangan di tepi tutup laptop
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
  const raka: CharSpec = { who: "Raka", x: -0.02, z: -0.95, expr: "smile", facing: 1 };
  raka.handR = [200, 525]; // tepuk bahu Dontol sambil berjalan keluar (y~1,19 m)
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
  const raka: CharSpec = { who: "Raka", x: -2.05, z: -3.05, expr: "grin", facing: 1 };
  raka.handR = [230, mode === "380" ? 710 : 790]; // pulpen merah menunjuk batang, tidak menyilang teks
  penAt(r, HW(raka, raka.handR), "#b03a2e", "pulpen-raka", 0.9);
  chars(r, cam, "interiorDay", [raka]);
};
const setPulpenSari = (r: G, cam: V3) => {
  rapatShell(r, "380");
  const sari: CharSpec = { who: "BuSari", x: -2.45, z: -0.95, mode: "sit", expr: "stern", facing: 1 };
  sari.handR = [155, 415]; // ujung pulpen kontak permukaan meja (ketuk)
  penAt(r, HW(sari, sari.handR), "#b03a2e", "pulpen-bu-sari", 0.35);
  sari.handL = [-70, 400];
  chars(r, cam, "interiorDay", [
    sari,
    { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "nervous", facing: 1 },
  ]);
};
const setLaptopRakaBuka = (r: G, cam: V3) => {
  rapatShell(r, "810");
  d2Laptop(r, -1.25, 0.78, -0.85, 0, 1.1, ["Agen Sukamaju - AGN-SKM-02|September-November: 380 paket"], "laptop-raka");
  const raka: CharSpec = { who: "Raka", x: -1.35, z: -1.48, mode: "sit", expr: "nervous", facing: -1 };
  raka.handR = [110, 500]; // tangan di tepi tutup laptop yang dibuka sebentar (Beat 6)
  raka.handL = [-95, 440];
  penAt(r, HW(raka, raka.handL), "#b03a2e", "pulpen-raka", 0.9);
  chars(r, cam, "interiorDay", [raka]);
};
const setKarungHitung = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 6; i++) d2Sack(r, -3.1 + i * 0.8, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  const kid: CharSpec = { who: "DontolKid", x: -0.25, z: -0.25, expr: "pensive", facing: -1, headTilt: 6 };
  kid.handL = [-200, 470]; // menunjuk karung yang dihitung, tidak menyentuh
  kid.handR = [130, 350]; // tangan di karung terakhir
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: 0.95, z: -0.7, expr: "smile", facing: -1, handR: [155, 385] }, // tepuk karung terakhir
  ]);
};
const setAgenGeser = (r: G, cam: V3) => {
  agenShell(r);
  d2LabelStack(r, -1.95, 0.92, -1.2);
  d2Sack(r, -2.35, 0.92, -1.55, 0.45, "#e8dcc2", "karung-beras-warga"); // karung kecil sudah digeser ke sisi rak
  d2ClothesPackage(r, -0.9, 0.92, -1.18, 0.08);
  d2SingleLabel(r, -0.9, 1.14, -0.96, 0.08, -1.25);
  d2Book(r, 0.8, 0.92, -1.22, -0.06, 2.72, { // digeser ke tengah meja, dua halaman terbaca
    ...BOOK_AGEN, title: "AGN-SKM-02", lines: ["3-30 November", "total 380 paket"],
    leftTitle: "AGN-SKM-01", leftLines: ["Sep-2 November", "total 430 paket", "Pindah 3 Nov"],
  });
  d2Laptop(r, 1.42, 0.92, -1.32, 0.12, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const dimas: CharSpec = { who: "Dimas", x: -0.1, z: -1.95, expr: "smile", facing: 1 };
  dimas.handR = [215, 470]; // tangan menggeser buku ke tengah meja
  dimas.handL = [-225, 500]; // tangan lain di paket baju berlabel
  const nadia: CharSpec = { who: "Nadia", x: 1.6, z: -2.0, expr: "smile", facing: -1, handL: [-175, 475] };
  chars(r, cam, "interiorSenja", [dimas, nadia]);
};
const setBukuAgenClose = (r: G, cam: V3) => {
  agenShell(r);
  d2Book(r, 0.8, 0.92, -1.22, -0.06, 2.72, { // halaman 01 (430) kiri + 02 (380) kanan terbaca
    ...BOOK_AGEN, title: "AGN-SKM-02", lines: ["3-30 November", "total 380 paket"],
    leftTitle: "AGN-SKM-01", leftLines: ["Sep-2 November", "total 430 paket", "Pindah 3 Nov"],
  });
  d2Laptop(r, 1.42, 0.92, -1.32, 0.12, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const nadia: CharSpec = { who: "Nadia", x: 1.6, z: -2.0, expr: "smile", facing: -1 };
  nadia.handL = [-185, 490]; // pulpen menunjuk baris total 430 di halaman kiri
  penAt(r, HW(nadia, nadia.handL), "#7b5ac9", "pulpen-nadia", 1.1);
  const dontol: CharSpec = { who: "Dontol", x: 0.05, z: -0.55, expr: "pensive", facing: 1, headTilt: 5 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]); // mencatat di buku kecil di samping Nadia
  dontol.handR = [-45, 475];
  penAt(r, HW(dontol, dontol.handR));
  chars(r, cam, "interiorSenja", [nadia, dontol]);
};

// ---------- cek ekspresi / pose-view tiap karakter + skala ----------
const EXPRS: Expr[] = ["neutral", "smile", "sad", "nervous", "shock", "angry", "touched", "pensive"];
const setEkspresi = (who: string) => (r: G, cam: V3) => {
  d2Room(r, "#f2e2c4", "#a8896a", 10, 8, 3.15, undefined, "#5a7a72");
  d2Window(r, -4.88, 2.0, -1.4, 2.6, 1.5, "#cfeaf8", Math.PI / 2);
  d2Window(r, 4.88, 2.0, -1.4, 2.6, 1.5, "#cfeaf8", -Math.PI / 2);
  d2WallDecor(r, 0, 2.45, -3.9, "#5a7a72"); d2LampHang(r, 0, 0.4, 3.15, "#2e6b7a", true); d2LightPool(r, 0, 0.01, -1.1, 2.4);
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
  d2Bench(r, -0.9, -1.88, 0, 1.5);
  d2Sack(r, 2.45, 0, -1.5, 0.95); // target menunjuk di tanah, tangan jauh di atasnya (tidak menyentuh)
  const xs = [-2.6, -1.75, -0.9, -0.05, 0.8, 1.65, 2.78];
  const pointer: CharSpec = { who, x: xs[5], z: -1.5, expr: "neutral", facing: 1, pose: "point" }; // lengan lurus + jari
  chars(r, cam, "golden", [
    { who, x: xs[0], z: -1.5, expr: "neutral" },
    { who, x: xs[1], z: -1.5, expr: "smile", side: true, sideMode: "march", phase: 0.22 },
    { who, x: xs[2], z: -1.58, mode: "sit", expr: "smile" }, // kaki menapak tanah di depan bangku
    { who, x: xs[3], z: -1.5, mode: "crouch", expr: "pensive", headTilt: 6 }, // jongkok dalam, tangan ke lutut
    { who, x: xs[4], z: -1.5, expr: "neutral", facing: 1, pose: "dekap" },
    pointer,
    { who, x: xs[6], z: -1.5, expr: "smile", side: true, sideMode: "stand" },
  ]);
  ["berdiri", "jalan", "duduk", "jongkok", "dekap", "menunjuk", "samping"]
    .forEach((t, i) => labelPlaque(r, t, xs[i], -0.58));
};
const setSkala = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, -2.2, -6.2, { winPane: "#ffd9a0" });
  d2Tree(r, -7.2, -2.6, 1.0); d2Tree(r, 7.4, -2.2, 0.88);
  d2Fence(r, -4.4, 4.6, -1.86); // rel 1,08 m hampir sebidang barisan (11 cm di belakang sole)
  // pintu 2,1 m freestanding SEBIDANG: alas pintu & sole tokoh di z=-1,75, tanah sama
  d2Box(r, 1.3, 2.42, 0.16, 3.85, 1.21, -1.86, "#f2dfba"); // dinding penopang tipis di belakang daun
  d2Door(r, 3.85, -1.75, 0, "#5e7a4a");
  // penggaris tinggi di samping pintu: tanda 0 / 1 m / 2,1 m
  d2Box(r, 0.07, 2.1, 0.07, 4.62, 1.05, -1.75, "#b03a2e");
  for (const [yy, lab] of [[0.02, "0"], [1.0, "1 m"], [2.1, "2,1 m"]] as const) {
    d2Box(r, 0.3, 0.045, 0.07, 4.62, yy, -1.75, "#b03a2e");
    const tex = d2Canvas(256, 96, (g) => { g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 256, 96);
      g.fillStyle = "#b03a2e"; g.font = "700 52px sans-serif"; g.textAlign = "center"; g.fillText(lab, 128, 66); });
    d2Face(r, 0.42, 0.16, tex, 4.95, yy + 0.1, -1.72);
  }
  const row: [string, string][] = [
    ["Dontol", "Dontol"], ["DontolKid", "Dontol kecil"], ["Raka", "Raka"], ["BuSari", "Bu Sari"],
    ["PakDarma", "Pak Darma"], ["BuLastri", "Bu Lastri"], ["Dimas", "Dimas"], ["Nadia", "Nadia"],
  ];
  // build+scale terkunci dinyatakan di label: adult/stout/kid + tinggi target
  const meta: Record<string, string> = { Dontol: "adult 1,68", DontolKid: "kid 0,94", Raka: "adult 1,70", BuSari: "adult 1,62",
    PakDarma: "stout 1,66", BuLastri: "stout 1,60", Dimas: "adult 1,70", Nadia: "adult 1,64" };
  chars(r, cam, "golden", row.map(([who], i) => ({ who, x: -3.35 + i * 0.88, z: -1.75, expr: "neutral" as Expr })));
  row.forEach(([who, label], i) => labelPlaque(r, `${label} ${meta[who]}`, -3.35 + i * 0.88, -0.95));
  labelPlaque(r, "pintu 2,1 m", 3.85, -0.95);
};
/** referensi preset day per tokoh: lineup outdoor siang (pembanding luma Tahap 3a) */
const setReferensiDay = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, -2.2, -6.2, { winPane: "#cfeaf8" });
  d2Tree(r, -7.2, -2.6, 1.0); d2Tree(r, 7.4, -2.2, 0.88);
  d2Fence(r, -4.4, 4.6, -1.86);
  const row: [string, string][] = [
    ["Dontol", "Dontol"], ["DontolKid", "Dontol kecil"], ["Raka", "Raka"], ["BuSari", "Bu Sari"],
    ["PakDarma", "Pak Darma"], ["BuLastri", "Bu Lastri"], ["Dimas", "Dimas"], ["Nadia", "Nadia"],
  ];
  chars(r, cam, "day", row.map(([who], i) => ({ who, x: -3.35 + i * 0.88, z: -1.75, expr: "neutral" as Expr })));
  row.forEach(([, label], i) => labelPlaque(r, label, -3.35 + i * 0.88, -0.95));
  labelPlaque(r, "referensi day", 3.85, -0.95);
};
/** buku/ponsel masuk saku: item separuh masuk saku pinggul, tangan menekan masuk */
const setSaku = (item: "buku" | "ponsel") => (r: G, cam: V3) => {
  nadiaShell(r);
  const dontol: CharSpec = { who: "Dontol", x: 0.35, z: -1.15, expr: "neutral", facing: -1 };
  if (item === "buku") {
    dontol.handR = [125, 395]; // tangan menekan buku masuk saku kanan
    dontol.handL = [-85, 420];
    const [px, py, pz] = HW(dontol, [125, 360]);
    d2Box(r, 0.2, 0.16, 0.03, px, py - 0.1, pz + 0.1, "#2c3a5e"); // kantong saku di depan separuh bawah buku
    const bk = d2HeldBook(r, px, py + 0.02, pz + 0.05, { ...BOOK_SMALL, title: "Catatan", lines: [], open: false });
    bk.rotation.z = 0.18; // separuh buku sudah masuk saku
  } else {
    holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]); // buku tetap di tangan kiri
    dontol.handR = [125, 395]; // tangan menekan ponsel masuk saku kanan
    const [px, py, pz] = HW(dontol, [125, 360]);
    d2Box(r, 0.2, 0.16, 0.03, px, py - 0.1, pz + 0.1, "#2c3a5e");
    const ph = d2Phone(r, px, py + 0.03, pz + 0.05, -0.06, "Grup Kantor", PHONE_LINES);
    ph.rotation.z = 0.15;
  }
  const nadia: CharSpec = { who: "Nadia", x: -0.55, z: -1.6, mode: "sit", expr: "smile", facing: 1, handL: [-140, 415], handR: [-50, 405] };
  d2Laptop(r, -1.08, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
/** flashback: Dontol kecil mengambil pensil dari meja kecil dan menulis di buku */
const setPensilTulis = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 5; i++) d2Sack(r, -3.4 + i * 0.8, 0, -1.1, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 2.85, -3.05, 0, 1.8).position.y = 0.14;
  const st = d2Table(r, 0.85, 0.6, 1.7, -2.45, "#8a5f3d", 0.55); st.position.y = 0.14;
  d2Book(r, 1.52, 0.7, -2.48, 0.15, 2.72, { ...BOOK_SMALL, title: "Catatan", lines: ["padi: 6"], leftTitle: "hari ini", leftLines: ["karung"] });
  const kid: CharSpec = { who: "DontolKid", x: 1.55, y: 0.14, z: -2.05, expr: "pensive", facing: -1, headTilt: 9, handR: [70, 430], handL: [-80, 400] };
  const [hx, hy, hz] = HW(kid, kid.handR!);
  const pencil = d2Pencil(r, hx, hy, hz + 0.04, 0.5); pencil.rotation.z = 0.8; // pensil tergenggam menulis
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: 0.55, z: -1.9, expr: "smile", facing: 1, handR: [120, 420] },
    { who: "BuLastri", x: 2.85, y: 0.14, z: -2.78, mode: "sit", expr: "smile", facing: -1 },
  ]);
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
  "referensi-day": setReferensiDay,
  "buku-saku": setSaku("buku"),
  "ponsel-saku": setSaku("ponsel"),
  "pensil-tulis": setPensilTulis,
};
for (const who of ["Dontol", "Raka", "BuSari", "PakDarma", "BuLastri", "Dimas", "Nadia", "DontolKid"]) {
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
