// Dontol2 world Tahap 3: 6 lokasi naskah code-drawn + still bukti interaksi/
// ekspresi/pose/skala Gate 3. Satu frame = satu still (story.ts STILLS).
// Cahaya: day/golden preset CAS exact (lights.ts); interiorDay/interiorLamp/night
// turunan tertulis skill Tahap 3a (cardShade wajah ikut tabel turunan, bukan day
// apa adanya); interiorSenja = golden dominan dari bukaan terlihat.
import * as THREE from "three";
import {
  d2Box, d2Cyl, d2Sph, d2Blob, d2Canvas, d2Face, d2Room, d2Window, d2Door, d2LampHang,
  d2Chair, d2Table, d2Bench, d2Plant, d2Tree, d2Screen, d2Laptop, d2Book, d2Pen, d2Pencil,
  d2Phone, d2House, d2Fence, d2Sack, d2Ground, d2PlateSet, d2FoodCenter, d2TeaGlass,
  d2Package, d2PackageShelf, d2LabelStack, d2SingleLabel, d2TariffBoard, d2ClothesPackage,
  d2ShelfBooks, d2Helmet, d2Motor,
} from "./build";
import { planksHD, stoneHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { placeChars, CharSpec } from "./cast";
import { STILLS, stillAt, LightCond, V3 } from "./story";
import { Expr } from "./toon";

type C3 = [number, number, number];
type Preset = {
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number; sat: number; bounce: C3;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; charGain: number;
  sky: string; fog: string; fogNear: number; fogFar: number;
  sunCol: string; sunI: number; sunPos: V3; hemiSky: string; hemiGround: string; hemiI: number;
  grade: "day" | "golden"; blobLight: "day" | "golden";
};
const fromCAS = (k: "day" | "golden", sunPos: V3): Preset => {
  const L = LIGHTS[k];
  return {
    lit: L.lit, shade: L.shade, lift: L.lift, lambert: L.lambert, sideK: L.sideK, term: L.term,
    sat: LOOK[k].sat, bounce: LOOK[k].bounce,
    charTint: L.charTint, charShade: L.charShade, charGrad: L.charGrad, bodyGrad: L.bodyGrad,
    sideTint: L.sideTint, charGain: 1,
    sky: L.hor, fog: L.fog, fogNear: L.fogNear, fogFar: L.fogFar,
    sunCol: L.sunCol, sunI: L.sunI, sunPos, hemiSky: L.sky, hemiGround: L.ground, hemiI: L.hemiI,
    grade: k, blobLight: k,
  };
};
export const PRESETS: Record<LightCond, Preset> = {
  day: fromCAS("day", [7, 10, 7]),
  golden: fromCAS("golden", [-9, 3.5, 6]),
  interiorSenja: fromCAS("golden", [-8, 4, 7]),
  interiorDay: { // turunan day, key dari jendela terlihat; cardShade tabel Tahap 3a
    lit: [1.42, 1.44, 1.4], shade: [0.3, 0.3, 0.38], lift: [0.05, 0.06, 0.11],
    lambert: 0.35, sideK: 0.84, term: 0.2, sat: 1.08, bounce: [0, 0, 0],
    charTint: [0.96, 0.98, 1.0], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22,
    sideTint: [0.9, 0.91, 0.98], charGain: 0.95,
    sky: "#b8d0ec", fog: "#d8e2ee", fogNear: 18, fogFar: 60,
    sunCol: "#eaf2ff", sunI: 2.2, sunPos: [-7, 7, 5], hemiSky: "#dcecff", hemiGround: "#b49a78", hemiI: 0.5,
    grade: "day", blobLight: "day",
  },
  interiorLamp: { // turunan golden, key lampu terlihat; shade violet-blue
    lit: [1.5, 1.02, 0.6], shade: [0.2, 0.19, 0.34], lift: [0.05, 0.04, 0.1],
    lambert: 0.35, sideK: 0.82, term: 0.07, sat: 1.08, bounce: [0.04, 0.02, 0],
    charTint: [1.0, 0.84, 0.66], charShade: 0.85, charGrad: 0.09, bodyGrad: 0.24,
    sideTint: [0.87, 0.84, 0.96], charGain: 0.92,
    sky: "#2a3560", fog: "#3a3560", fogNear: 14, fogFar: 48,
    sunCol: "#ffd9a0", sunI: 1.1, sunPos: [3, 6, 5], hemiSky: "#8aa4d4", hemiGround: "#5a4a66", hemiI: 0.42,
    grade: "day", blobLight: "golden",
  },
  night: { // malam outdoor: shade dingin day digelapkan, aksen hangat lampu teras terlihat
    lit: [0.52, 0.6, 0.85], shade: [0.15, 0.17, 0.3], lift: [0.03, 0.04, 0.09],
    lambert: 0.35, sideK: 0.84, term: 0.2, sat: 1.02, bounce: [0, 0, 0],
    charTint: [0.82, 0.88, 1.0], charShade: 0.82, charGrad: 0.06, bodyGrad: 0.18,
    sideTint: [0.84, 0.86, 0.98], charGain: 0.8,
    sky: "#1e2a4a", fog: "#1e2a4a", fogNear: 16, fogFar: 70,
    sunCol: "#a8c4ee", sunI: 1.0, sunPos: [6, 9, 4], hemiSky: "#5a74a8", hemiGround: "#2c2c48", hemiI: 0.5,
    grade: "day", blobLight: "day",
  },
};

const LAPTOP_NADIA = [
  "Agen Sukamaju - AGN-SKM-01|September-2 November, 430 paket",
  "Agen Sukamaju - AGN-SKM-02|3 November-30 November, 380 paket",
];
const BOOK_SMALL = { w: 0.32, cover: "#8c5a2b", name: "buku-kecil-cokelat" };
const BOOK_AGEN = { w: 0.44, cover: "#2e6b9a", name: "buku-catatan-agen" };
type G = THREE.Group;
const chars = (r: G, cam: V3, light: LightCond, specs: CharSpec[]) =>
  placeChars(r, specs, new THREE.Vector3(...cam), PRESETS[light].blobLight);
const labelPlaque = (r: G, text: string, x: number, z: number) => {
  const tex = d2Canvas(512, 128, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "#2a2438"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = "#2a2438"; g.font = "700 58px sans-serif"; g.textAlign = "center"; g.fillText(text, 256, 86);
  });
  d2Box(r, 0.86, 0.24, 0.05, x, 0.16, z, "#7a4f33");
  const f = d2Face(r, 0.82, 0.2, tex, x, 0.16, z + 0.03); f.rotation.x = -0.18;
};

// ---------- lokasi 1: ruang rapat kantor pengiriman ----------
const setRapat = (r: G, cam: V3, mode: "senin" | "rabu") => {
  d2Room(r, "#f2e2c4", "#9a8468");
  d2Window(r, -5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", Math.PI / 2);
  d2Window(r, 5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", -Math.PI / 2);
  d2Door(r, 5.88, 1.8, -Math.PI / 2, "#5a6b7a");
  d2Screen(r, mode === "senin" ? "380" : "810", -0.4, 2.05, -4.32, 3.5);
  d2LampHang(r, -1.8, -0.6, 3.15, "#2e6b7a", false);
  d2LampHang(r, 1.8, -0.6, 3.15, "#2e6b7a", false);
  d2ShelfBooks(r, -5.5, 1.6, Math.PI / 2, 2.0, 2.2);
  d2Plant(r, 5.1, -3.7, 1.15); d2Plant(r, -5.1, -3.7, 1.0);
  d2Table(r, 4.6, 1.7, 0, -0.6, "#8a5f3d");
  // kursi: kepala meja kiri, sisi belakang, ujung kanan
  d2Chair(r, -3.05, -0.6, Math.PI / 2, "#7a2436");
  for (const cx of [-1.7, -0.55, 0.6, 1.7]) d2Chair(r, cx, -1.72, 0);
  d2Chair(r, 2.85, -0.6, -Math.PI / 2, "#5a7a72");
  if (mode === "senin") {
    // laptop Raka terbuka di depan kursi kosongnya sisi kiri meja
    d2Laptop(r, -1.7, 0.78, -1.05, 0, 1.85, ["Agen Sukamaju - AGN-SKM-02|September-November, 380 paket"], "laptop-raka");
    d2Book(r, 1.55, 0.78, -0.72, -0.15, 2.6, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["cek lagi..."] });
    d2Pen(r, 1.95, 0.84, -0.62, 0.5, "#2a3a8c", "pulpen-dontol"); // di atas buku kecil
    d2Pen(r, -2.45, 0.78, -0.45, 0.9, "#b03a2e", "pulpen-bu-sari"); // di meja depan Bu Sari
    d2Pen(r, -1.98, 1.16, -3.05, 0.2, "#2a2438", "pulpen-raka"); // di tangan kanan Raka menunjuk layar
    chars(r, cam, "interiorDay", [
      { who: "BuSari", x: -3.05, z: -0.6, mode: "sit", y: 0.32, expr: "stern", facing: 1 },
      { who: "Raka", x: -2.45, z: -3.1, expr: "grin", facing: 1, pose: "point" },
      { who: "Dontol", x: 2.35, z: -1.45, mode: "sit", y: 0.32, expr: "nervous", facing: -1, headTilt: 7 },
      { who: "extra:0", x: -0.55, z: -1.6, mode: "sit", y: 0.32, expr: "laugh", facing: 1 },
      { who: "extra:1", x: 0.6, z: -1.6, mode: "sit", y: 0.32, expr: "laugh", facing: -1 },
      { who: "extra:2", x: 3.6, z: -2.6, expr: "smile", facing: -1 },
    ]);
  } else {
    d2Laptop(r, -1.7, 0.78, -1.05, 0, 0.03, null, "laptop-raka"); // tertutup di depan Raka
    d2Laptop(r, 0.85, 0.78, -1.05, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
    d2Pen(r, -2.45, 0.78, -0.45, 0.9, "#b03a2e", "pulpen-bu-sari");
    const bk = d2Book(r, 2.02, 0.98, -1.55, 0.1, 2.4, { ...BOOK_SMALL, title: "Catatan", lines: ["810 paket"] });
    bk.rotation.x = -1.05; // buku kecil di tangan Dontol berdiri
    chars(r, cam, "interiorDay", [
      { who: "BuSari", x: -3.05, z: -0.6, mode: "sit", y: 0.32, expr: "neutral", facing: 1 },
      { who: "Raka", x: -1.7, z: -1.6, mode: "sit", y: 0.32, expr: "shock", facing: 1 },
      { who: "Nadia", x: 0.85, z: -1.6, mode: "sit", y: 0.32, expr: "smile", facing: 1, pose: "hold" },
      { who: "Dontol", x: 2.35, z: -1.85, expr: "nervous", facing: -1, pose: "hold" },
      { who: "extra:3", x: -0.45, z: -1.6, mode: "sit", y: 0.32, expr: "shock", facing: 1 },
      { who: "extra:4", x: 3.6, z: -2.6, expr: "neutral", facing: -1 },
    ]);
  }
};

// ---------- lokasi 2: halaman kampung flashback sore ----------
const setHalaman = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -4.9, { winPane: "#ffd9a0" });
  d2Tree(r, -7.4, -2.4, 1.15); d2Tree(r, 7.6, -1.8, 1.0);
  // karung-karung padi berjejer di tanah
  for (let i = 0; i < 6; i++) d2Sack(r, -3.6 + i * 0.82, 0, -0.7, 1, i % 2 ? "#d9c49a" : "#cbb489");
  // teras: bangku + meja kecil + buku + pensil pendek
  d2Bench(r, 3.1, -3.35, 0, 1.9);
  const st = d2Table(r, 0.95, 0.6, 1.75, -3.3, "#8a5f3d", 0.55); st.position.y = 0.14;
  d2Book(r, 1.52, 0.7, -3.32, 0.2, 0.06, { ...BOOK_SMALL, w: 0.3 });
  d2Pencil(r, 1.98, 0.72, -3.18, 0.7);
  d2Fence(r, -8.5, 8.5, 2.7, [-0.9, 0.9]);
  chars(r, cam, "golden", [
    { who: "DontolKid", x: -1.55, z: 0.25, expr: "pensive", facing: 1, pose: "point", headTilt: 6 },
    { who: "PakDarma", x: 1.25, z: -0.7, expr: "neutral", facing: -1, pose: "open" },
    { who: "BuLastri", x: 3.1, y: 0.46, z: -3.3, mode: "sit", expr: "smile", facing: -1 },
    { who: "extraKid:0", x: -3.2, z: 3.25, expr: "laugh", facing: 1 },
    { who: "extraKid:1", x: -2.1, z: 3.35, expr: "laugh", facing: 1, pose: "point" },
    { who: "extraKid:2", x: 2.6, z: 3.25, expr: "grin", facing: -1 },
  ]);
};

// ---------- lokasi 3: meja makan malam interior ----------
const setMejaMakan = (r: G, cam: V3) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 10.5, 8.5, 3.1);
  d2Window(r, -2.8, 2.0, -4.13, 2.6, 1.5, "#2a3a66"); // jendela malam
  const moon = d2Sph(r, 0.2, -2.05, 2.42, -4.05, "#f2ead8"); moon.material = new THREE.MeshBasicMaterial({ color: "#f2ead8" }); moon.layers.set(NOINK);
  d2Window(r, 3.0, 2.0, -4.13, 2.0, 1.4, "#2a3a66");
  d2Door(r, 5.13, 0.6, -Math.PI / 2, "#7a8c62");
  d2LampHang(r, 0, -0.5, 3.1, "#a8725a", true); // sumber cahaya terlihat
  d2Table(r, 3.7, 1.65, 0, -0.5, "#a8724a");
  const seats: [string, number][] = [["PakDarma", -1.4], ["BuLastri", -0.47], ["Dimas", 0.47], ["Dontol", 1.4]];
  for (const [, cx] of seats) d2Chair(r, cx, -1.62, 0, "#7a8c62");
  for (const [, cx] of seats) d2PlateSet(r, cx, 0.78, -0.98);
  d2FoodCenter(r, 0, 0.78, -0.32);
  // buku catatan agen di samping piring Dimas
  d2Book(r, 0.92, 0.78, -0.98, 0.12, 0.1, { ...BOOK_AGEN });
  d2Plant(r, -4.6, -3.4, 1.1); d2Plant(r, 4.6, 2.6, 0.95);
  chars(r, cam, "interiorLamp", [
    { who: "PakDarma", x: -1.4, z: -1.5, mode: "sit", y: 0.32, expr: "neutral", facing: 1 },
    { who: "BuLastri", x: -0.47, z: -1.5, mode: "sit", y: 0.32, expr: "nervous", facing: 1 },
    { who: "Dimas", x: 0.47, z: -1.5, mode: "sit", y: 0.32, expr: "nervous", facing: 1, headTilt: 6 },
    { who: "Dontol", x: 1.4, z: -1.5, mode: "sit", y: 0.32, expr: "pensive", facing: -1, headTilt: 7 },
  ]);
};

// ---------- lokasi 4: meja Nadia kantor pagi ----------
const setMejaNadia = (r: G, cam: V3) => {
  d2Room(r, "#e2e8dc", "#9a9484");
  d2Window(r, -3.2, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Window(r, 1.6, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Door(r, 5.88, 0.8, -Math.PI / 2, "#5a6b7a");
  d2LampHang(r, -1.1, -0.9, 3.15, "#2e6b7a", false);
  d2ShelfBooks(r, -5.5, -1.4, Math.PI / 2, 2.2, 2.3);
  d2Plant(r, 5.1, -3.7, 1.1);
  // meja Nadia + laptop 2 baris kode terbaca + pulpen di samping laptop
  d2Table(r, 2.3, 1.05, -1.1, -0.95, "#8a5f3d");
  d2Chair(r, -1.1, -1.85, 0, "#7b5ac9");
  d2Laptop(r, -1.25, 0.78, -1.0, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Pen(r, -0.42, 0.78, -0.82, 0.8, "#7b5ac9", "pulpen-nadia");
  // meja-meja kerja latar + extra
  d2Table(r, 2.0, 0.95, 2.9, -2.2, "#7a6a58");
  d2Chair(r, 2.9, -3.0, 0);
  d2Laptop(r, 2.9, 0.78, -2.25, 0, 1.8, null, "laptop-extra");
  d2Table(r, 1.8, 0.9, -4.0, -2.6, "#7a6a58");
  d2Chair(r, -4.0, -3.35, 0);
  // buku kecil di tangan Dontol + ponsel pesan Raka terbaca
  const bk = d2Book(r, 0.32, 0.95, -0.85, 0.15, 2.5, { ...BOOK_SMALL, title: "Catatan", lines: ["AGN-SKM-01?"] });
  bk.rotation.x = -1.05;
  d2Phone(r, 0.95, 1.15, -0.95, -0.15, "Grup Kantor", ["Raka:", "Tim, agen kampung", "siap-siap ditutup", "Jumat ini, ya.", "Dontol, data terakhir", "wilayahmu tolong", "dibereskan."]);
  chars(r, cam, "interiorDay", [
    { who: "Nadia", x: -1.1, z: -1.72, mode: "sit", y: 0.32, expr: "shock", facing: 1, pose: "hold" },
    { who: "Dontol", x: 0.62, z: -1.15, expr: "nervous", facing: -1, pose: "hold" },
    { who: "extra:5", x: 2.9, z: -2.9, mode: "sit", y: 0.32, expr: "neutral", facing: -1 },
    { who: "extra:0", x: -4.0, z: -3.25, mode: "sit", y: 0.32, expr: "neutral", facing: 1 },
  ]);
};

// ---------- lokasi 5: agen pengiriman sore ----------
const setAgen = (r: G, cam: V3) => {
  d2Room(r, "#f2dfba", "#a89074");
  d2Window(r, -3.4, 2.1, -4.38, 2.8, 1.6, "#ffc98a"); // senja dari bukaan
  d2Door(r, 4.4, -4.38, 0, "#5e7a4a", 1.85); // pintu terbuka, cahaya senja masuk
  const signTex = d2Canvas(1024, 256, (g) => {
    g.fillStyle = "#b03a2e"; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#ffffff"; g.font = "700 104px sans-serif"; g.textAlign = "center";
    g.fillText("AGEN SUKAMAJU", 512, 165);
  });
  d2Box(r, 3.3, 0.85, 0.08, -0.4, 2.85, -4.36, "#7a4f33");
  d2Face(r, 3.2, 0.8, signTex, -0.4, 2.85, -4.31);
  d2LampHang(r, -0.4, -1.2, 3.15, "#a8725a", false);
  d2PackageShelf(r, -4.35, -3.55, 0.12, 2.5, 2.2); // rak paket
  d2TariffBoard(r, 5.15, 1.8, -2.0, -Math.PI / 2 + 0.35); // papan tarif dinding samping
  // meja agen (counter)
  d2Table(r, 4.5, 1.15, -0.3, -1.25, "#8a5f3d", 0.95);
  d2LabelStack(r, -2.05, 0.95, -1.15); // tumpukan label dekat rak
  d2Sack(r, -1.55, 0.95, -1.0, 0.62, "#e8dcc2", "karung-beras-warga");
  d2ClothesPackage(r, 0.75, 0.95, -1.1, 0.1); // paket baju + baju anak terlipat
  d2Book(r, -0.55, 0.95, -1.05, -0.08, 2.7, { // buku catatan tengah meja menghadap Nadia/Dontol
    ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["September-2 November", "total 430 paket", "Pindah 3 November"],
  });
  d2Laptop(r, 1.95, 0.95, -1.3, -0.25, 1.85, LAPTOP_NADIA, "laptop-nadia");
  // tumpukan paket sisi meja
  d2Package(r, 3.0, 0, -1.9, 0.15, 1.15);
  d2Package(r, 3.05, 0.46, -1.85, -0.1, 1.0);
  d2Package(r, 2.35, 0, -2.5, 0.4, 0.95, null);
  d2Plant(r, -5.2, 1.8, 1.0);
  chars(r, cam, "interiorSenja", [
    { who: "Dimas", x: -0.95, z: -2.15, expr: "smile", facing: 1, pose: "open" },
    { who: "Dontol", x: 2.75, z: -0.35, expr: "pensive", facing: -1, pose: "hold", headTilt: 5 },
    { who: "Nadia", x: 3.65, z: -0.75, expr: "smile", facing: -1, pose: "hold" },
    { who: "extra:1", x: -2.7, z: -0.15, expr: "neutral", facing: 1 }, // warga karung beras
    { who: "extra:2", x: 0.35, z: 0.15, expr: "smile", facing: -1, pose: "open" }, // warga paket baju
    { who: "extra:3", x: 4.35, z: -1.15, expr: "neutral", facing: 1, pose: "point" }, // warga tanya ongkir
  ]);
  const bk = d2Book(r, 2.48, 0.95, -0.12, 0.1, 2.5, { ...BOOK_SMALL, title: "Catatan", lines: ["430 + 380"] });
  bk.rotation.x = -1.05; // buku kecil di tangan Dontol
};

// ---------- lokasi 6: teras malam ----------
const setTeras = (r: G, cam: V3) => {
  d2Ground(r, "kampung");
  d2House(r, 0.2, -4.7, { winPane: "#ffd9a0" });
  d2Tree(r, -7.2, -2.2, 1.1); d2Tree(r, 7.4, -1.6, 0.95);
  const moon = d2Sph(r, 0.55, 6.5, 6.2, -14, "#f2ead8"); moon.material = new THREE.MeshBasicMaterial({ color: "#f2ead8" }); moon.layers.set(NOINK);
  d2Bench(r, -0.85, -3.05, 0, 2.2);
  const st = d2Table(r, 0.95, 0.6, 0.75, -2.85, "#8a5f3d", 0.55); st.position.y = 0.14;
  d2TeaGlass(r, 0.62, 0.7, -2.8);
  d2LampHang(r, -0.2, -2.7, 2.95, "#a8725a", true); // lampu teras terlihat = aksen hangat
  d2Fence(r, -8.5, 8.5, 2.9, [-0.9, 0.9]);
  const bk = d2Book(r, -1.55, 0.92, -2.78, 0.1, 2.6, { ...BOOK_SMALL, title: "Catatan", lines: ["besok bicara..."] });
  bk.rotation.x = -1.05;
  chars(r, cam, "night", [
    { who: "Dontol", x: -1.35, y: 0.46, z: -2.98, mode: "sit", expr: "pensive", facing: 1, pose: "hold", headTilt: 8 },
    { who: "BuLastri", x: -0.3, y: 0.46, z: -2.98, mode: "sit", expr: "touched", facing: -1 },
  ]);
};

// ---------- bukti interaksi ambil -> pakai -> parkir ----------
const setBukuStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#f2e2c4", "#9a8468");
  d2Window(r, -5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", Math.PI / 2);
  d2Screen(r, "380", -0.9, 2.05, -4.32, 3.2);
  d2Table(r, 3.4, 1.5, 1.2, -0.6, "#8a5f3d");
  d2Chair(r, 1.3, -1.65, 0, "#5a7a72");
  if (step === 0) { // ambil: buku tertutup di meja, tangan kontak, pulpen di atas buku
    d2Book(r, 1.42, 0.78, -0.72, -0.12, 0.05, { ...BOOK_SMALL });
    d2Pen(r, 1.72, 0.85, -0.66, 0.5, "#2a3a8c", "pulpen-dontol");
  } else if (step === 1) { // pakai: buku terbuka ditulis pulpen
    d2Book(r, 1.42, 0.78, -0.72, -0.12, 2.75, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["Jumat"] });
    const pen = d2Pen(r, 1.78, 0.95, -0.6, 0.9, "#2a3a8c", "pulpen-dontol"); pen.rotation.z = 0.7;
  } else { // parkir: buku tertutup kembali di meja, pulpen di samping, tangan lepas
    d2Book(r, 1.42, 0.78, -0.72, -0.12, 0.04, { ...BOOK_SMALL });
    d2Pen(r, 2.05, 0.78, -0.5, 0.9, "#2a3a8c", "pulpen-dontol");
  }
  chars(r, cam, "interiorDay", [
    { who: "Dontol", x: 1.3, z: -1.42, mode: "sit", y: 0.32, expr: step === 2 ? "smile" : "pensive", facing: -1,
      pose: step === 2 ? undefined : "point", headTilt: step === 1 ? 9 : 5 },
  ]);
};
const setLaptopStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#e2e8dc", "#9a9484");
  d2Window(r, -3.2, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Window(r, 1.6, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Table(r, 2.3, 1.05, -1.1, -0.95, "#8a5f3d");
  d2Chair(r, -1.1, -1.85, 0, "#7b5ac9");
  const lid = step === 0 ? 0.35 : step === 1 ? 1.85 : 0.03;
  d2Laptop(r, -1.25, 0.78, -1.0, 0, lid, step === 1 ? LAPTOP_NADIA : null, "laptop-nadia");
  d2Pen(r, -0.42, 0.78, -0.82, 0.8, "#7b5ac9", "pulpen-nadia");
  chars(r, cam, "interiorDay", [
    { who: "Nadia", x: -1.1, z: -1.72, mode: "sit", y: 0.32, expr: step === 1 ? "shock" : "neutral", facing: 1,
      pose: step === 0 ? "point" : step === 1 ? "hold" : undefined },
    { who: "Dontol", x: 0.35, z: -1.3, expr: "pensive", facing: -1, pose: "hold", headTilt: 5 },
  ]);
};
const setCatatanStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 10.5, 8.5, 3.1);
  d2Window(r, -2.8, 2.0, -4.13, 2.6, 1.5, "#2a3a66");
  d2LampHang(r, 0.6, -0.5, 3.1, "#a8725a", true);
  d2Table(r, 3.2, 1.55, 0.7, -0.5, "#a8724a");
  d2Chair(r, 0.55, -1.62, 0, "#7a8c62"); d2Chair(r, 1.55, -1.62, 0, "#7a8c62");
  d2PlateSet(r, 0.55, 0.78, -0.98); d2PlateSet(r, 1.55, 0.78, -0.98);
  d2FoodCenter(r, 0.15, 0.78, -0.3);
  if (step === 1) d2Book(r, 0.95, 0.78, -0.95, 0.1, 2.75, {
    ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-02", lines: ["3-30 November", "total 380 paket", "Pindah 3 November"],
  });
  else d2Book(r, 0.95, 0.78, -0.98, 0.12, 0.06, { ...BOOK_AGEN });
  chars(r, cam, "interiorLamp", [
    { who: "Dimas", x: 0.55, z: -1.5, mode: "sit", y: 0.32, expr: step === 1 ? "smile" : "neutral", facing: 1,
      pose: step === 2 ? undefined : "point" },
    { who: "Dontol", x: 1.55, z: -1.5, mode: "sit", y: 0.32, expr: "pensive", facing: -1, headTilt: 7 },
  ]);
};
const setLabelStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#f2dfba", "#a89074");
  d2Window(r, -3.4, 2.1, -4.38, 2.8, 1.6, "#ffc98a");
  d2PackageShelf(r, -3.6, -3.55, 0.12, 2.5, 2.2);
  d2Table(r, 3.6, 1.15, 0.3, -1.25, "#8a5f3d", 0.95);
  d2LabelStack(r, -0.55, 0.95, -1.15);
  if (step === 0) { // ambil: satu label terangkat dari tumpukan di tangan Dimas
    d2ClothesPackage(r, 0.95, 0.95, -1.1, 0.1);
    d2SingleLabel(r, 0.55, 1.2, -1.6, 0.3, -0.5);
  } else if (step === 1) { // pakai: label ditempel ke paket baju
    d2ClothesPackage(r, 0.95, 0.95, -1.1, 0.1);
    d2SingleLabel(r, 0.95, 1.42, -0.82, 0.1, 0);
  } else { // parkir: paket berlabel di sisi rak, tangan lepas
    d2Package(r, -1.85, 0.18, -3.1, 0.15, 1.05);
    d2ClothesPackage(r, 1.7, 0.95, -1.15, -0.15);
  }
  chars(r, cam, "interiorSenja", [
    { who: "Dimas", x: 0.55, z: -2.15, expr: step === 2 ? "smile" : "neutral", facing: 1,
      pose: step === 2 ? undefined : "point" },
    { who: "extra:2", x: 1.15, z: 0.1, expr: "smile", facing: -1, pose: "open" },
  ]);
};
const setMotorStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Ground(r, "kampung");
  d2House(r, 0.4, -5.1, { winPane: "#ffd9a0" });
  d2Tree(r, -7.2, -2.4, 1.1); d2Tree(r, 7.6, -1.8, 0.95);
  d2Fence(r, -8.5, 8.5, 2.9, [-1.6, 1.6]);
  if (step === 0) { // ambil: Dontol di samping motor memegang helm
    d2Motor(r, -0.9, -0.7, 0.35, { lean: 0.1 });
    d2Helmet(r, 0.55, 0.92, -0.35, 0.4);
    chars(r, cam, "golden", [{ who: "Dontol", x: 0.55, z: -0.85, expr: "neutral", facing: -1, pose: "hold" }]);
  } else if (step === 1) { // pakai: naik motor, helm di kepala, tangan ke setang (side view)
    d2Motor(r, -0.5, -0.7, 0, { lean: 0 });
    d2Helmet(r, -0.78, 1.5, -0.7, Math.PI / 2);
    chars(r, cam, "golden", [{ who: "Dontol", x: -0.85, y: 0.05, z: -0.78, expr: "smile", side: true, sideMode: "push", sidePose: 0.85 }]);
  } else { // parkir: motor standar miring depan rumah, helm di spion, Dontol lepas
    d2Motor(r, -0.9, -0.7, 0.35, { lean: 0.12, helmetAt: "spion" });
    chars(r, cam, "golden", [{ who: "Dontol", x: 0.75, z: -0.9, expr: "relief", facing: -1 }]);
  }
};

// ---------- ekspresi / pose-view / skala-identitas ----------
const setEkspresi = (r: G, cam: V3) => {
  d2Room(r, "#f2e2c4", "#9a8468");
  d2Window(r, -5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", Math.PI / 2);
  d2Window(r, 5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", -Math.PI / 2);
  const exprs: Expr[] = ["neutral", "smile", "sad", "nervous", "shock", "angry", "touched", "pensive"];
  const specs: CharSpec[] = exprs.map((e, i) => ({
    who: "Dontol", x: -3.85 + i * 1.1, z: -1.7, expr: e, facing: 0,
    look: e === "pensive" ? -0.8 : 0, headTilt: e === "pensive" ? 8 : e === "sad" ? 5 : 0,
  }));
  chars(r, cam, "interiorDay", specs);
  exprs.forEach((e, i) => labelPlaque(r, e, -3.85 + i * 1.1, -0.85));
};
const setPose = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -5.4, { winPane: "#ffd9a0" });
  d2Tree(r, -7.6, -2.6, 1.1); d2Tree(r, 7.8, -2.2, 0.95);
  d2Bench(r, -1.15, -1.85, 0, 1.5);
  d2Sack(r, 3.62, 0, -1.95, 0.95); // target menunjuk terlihat
  const bk = d2Book(r, 1.02, 0.95, -1.55, 0.1, 2.5, { ...BOOK_SMALL }); bk.rotation.x = -1.05;
  chars(r, cam, "golden", [
    { who: "Dontol", x: -3.6, z: -1.7, expr: "neutral" },
    { who: "Dontol", x: -2.4, z: -1.7, expr: "smile", side: true, sideMode: "march", phase: 0.22 },
    { who: "Dontol", x: -1.15, z: -1.78, mode: "sit", y: 0.32, expr: "smile" },
    { who: "Dontol", x: 0.05, z: -1.7, mode: "crouch", expr: "pensive", headTilt: 6 },
    { who: "Dontol", x: 1.25, z: -1.7, expr: "neutral", facing: 1, pose: "dekap" },
    { who: "Dontol", x: 2.95, z: -1.7, expr: "neutral", facing: 1, pose: "point" },
    { who: "Dontol", x: 4.35, z: -1.7, expr: "smile", side: true, sideMode: "stand" },
  ]);
  ["berdiri", "jalan", "duduk", "jongkok", "dekap", "menunjuk", "samping"]
    .forEach((t, i) => labelPlaque(r, t, [-3.6, -2.4, -1.15, 0.05, 1.25, 2.95, 4.35][i], -0.8));
};
const setSkala = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, -0.6, -5.6, { winPane: "#ffd9a0" });
  d2Tree(r, -8.0, -2.8, 1.1); d2Tree(r, 8.2, -2.4, 0.95);
  d2Fence(r, -5.6, 5.6, -2.15); // pagar rel 1,08 m sebidang di belakang barisan
  d2Door(r, 5.05, -1.7, 0, "#5e7a4a"); // pintu 2,1 m sebidang kedalaman
  const row: [string, string][] = [
    ["Dontol", "Dontol"], ["DontolKid", "Dontol kecil"], ["Raka", "Raka"], ["BuSari", "Bu Sari"],
    ["PakDarma", "Pak Darma"], ["BuLastri", "Bu Lastri"], ["Dimas", "Dimas"], ["Nadia", "Nadia"],
  ];
  chars(r, cam, "golden", row.map(([who], i) => ({ who, x: -4.2 + i * 1.18, z: -1.7, expr: "neutral" as Expr })));
  row.forEach(([, label], i) => labelPlaque(r, label, -4.2 + i * 1.18, -0.8));
  labelPlaque(r, "pintu 2,1 m", 5.05, -0.8);
};

const BUILDERS: Record<string, (r: G, cam: V3) => void> = {
  "rapat-senin": (r, c) => setRapat(r, c, "senin"),
  "rapat-rabu": (r, c) => setRapat(r, c, "rabu"),
  "halaman-flashback": setHalaman,
  "meja-makan": setMejaMakan,
  "meja-nadia": setMejaNadia,
  "agen-sore": setAgen,
  "teras-malam": setTeras,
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
  "ekspresi": setEkspresi,
  "pose-view": setPose,
  "skala-identitas": setSkala,
};

export class World {
  root = new THREE.Group();
  private cache = new Map<string, G>();
  private hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
  private sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  constructor() {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.camera.left = -11; this.sun.shadow.camera.right = 11;
    this.sun.shadow.camera.top = 11; this.sun.shadow.camera.bottom = -11;
    this.sun.shadow.camera.far = 50; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 6;
    this.root.add(this.hemi, this.sun, this.sun.target);
  }
  /** pose dunia untuk still frame f; kembalikan titik fokus kamera */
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
    this.sun.position.set(...P.sunPos); this.sun.target.position.set(0, 0.8, -1.2);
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
