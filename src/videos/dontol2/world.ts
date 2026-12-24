// Dontol2 world Gate 3 v2: 6 lokasi naskah code-drawn + bukti interaksi
// ambil->pakai->parkir berkontak tangan ink-dot + cek ekspresi/pose/view
// TIAP karakter penting + skala lawan pintu. Kamera dekat (foreground
// kosong separuh frame v1 dihilangkan), langit gradasi + sun disc golden,
// bayangan diagonal interior dimatikan (sumber cahaya terlihat yang kerja).
import * as THREE from "three";
import {
  d2Box, d2Cyl, d2Sph, d2Canvas, d2Face, d2Room, d2Window, d2Door, d2LampHang,
  d2Chair, d2Table, d2Bench, d2Plant, d2Tree, d2Screen, d2Laptop, d2Book, d2Pen, d2Pencil,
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
export const PRESETS: Record<LightCond, Preset> = {
  day: fromCAS("day", [7, 10, 7]),
  golden: fromCAS("golden", [-9, 3.5, 6]),
  interiorSenja: { ...fromCAS("golden", [-8, 4, 7]), shadow: false },
  interiorDay: {
    lit: [1.42, 1.44, 1.4], shade: [0.3, 0.3, 0.38], lift: [0.05, 0.06, 0.11],
    lambert: 0.35, sideK: 0.84, term: 0.2, sat: 1.08, bounce: [0, 0, 0],
    charTint: [0.96, 0.98, 1.0], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22,
    sideTint: [0.9, 0.91, 0.98], charGain: 0.95,
    sky: "#b8d0ec", fog: "#d8e2ee", fogNear: 18, fogFar: 60,
    sunCol: "#eaf2ff", sunI: 2.2, sunPos: [-7, 7, 5], hemiSky: "#dcecff", hemiGround: "#b49a78", hemiI: 0.5,
    grade: "day", blobLight: "day", shadow: false,
    skyTop: "#3373cc", skyMid: "#6a9fe0", skyHor: "#b8d0ec", sunDisc: false,
  },
  interiorLamp: {
    lit: [1.5, 1.02, 0.6], shade: [0.2, 0.19, 0.34], lift: [0.05, 0.04, 0.1],
    lambert: 0.35, sideK: 0.82, term: 0.07, sat: 1.08, bounce: [0.04, 0.02, 0],
    charTint: [1.0, 0.84, 0.66], charShade: 0.85, charGrad: 0.09, bodyGrad: 0.24,
    sideTint: [0.87, 0.84, 0.96], charGain: 0.92,
    sky: "#2a3560", fog: "#3a3560", fogNear: 14, fogFar: 48,
    sunCol: "#ffd9a0", sunI: 1.1, sunPos: [3, 6, 5], hemiSky: "#8aa4d4", hemiGround: "#5a4a66", hemiI: 0.42,
    grade: "day", blobLight: "golden", shadow: false,
    skyTop: "#141e36", skyMid: "#2a3a66", skyHor: "#3a4a72", sunDisc: false,
  },
  night: {
    lit: [0.52, 0.6, 0.85], shade: [0.15, 0.17, 0.3], lift: [0.03, 0.04, 0.09],
    lambert: 0.35, sideK: 0.84, term: 0.2, sat: 1.02, bounce: [0, 0, 0],
    charTint: [0.82, 0.88, 1.0], charShade: 0.82, charGrad: 0.06, bodyGrad: 0.18,
    sideTint: [0.84, 0.86, 0.98], charGain: 0.8,
    sky: "#1e2a4a", fog: "#1e2a4a", fogNear: 16, fogFar: 70,
    sunCol: "#a8c4ee", sunI: 1.0, sunPos: [6, 9, 4], hemiSky: "#5a74a8", hemiGround: "#2c2c48", hemiI: 0.5,
    grade: "day", blobLight: "day", shadow: true,
    skyTop: "#0e1628", skyMid: "#1e2a4a", skyHor: "#3a4a72", sunDisc: false,
  },
};

const LAPTOP_NADIA = [
  "AGN-SKM-01|September-2 Nov: 430 paket",
  "AGN-SKM-02|3-30 November: 380 paket",
];
const BOOK_SMALL = { w: 0.38, cover: "#8c5a2b", name: "buku-kecil-cokelat" };
const BOOK_AGEN = { w: 0.5, cover: "#2e6b9a", name: "buku-catatan-agen" };
type G = THREE.Group;
const chars = (r: G, cam: V3, light: LightCond, specs: CharSpec[]) =>
  placeChars(r, specs, new THREE.Vector3(...cam), PRESETS[light].blobLight);
/** target tangan [dx,tinggi] supaya titik tangan di bidang kartu segaris ray
 *  kamera -> titik item di meja/counter/layar: kontak nempel di ruang layar */
const handTo = (cam: V3, sp: CharSpec, target: [number, number, number]): [number, number] => {
  const hz = sp.z + 0.09, t = (cam[2] - hz) / Math.max(0.1, cam[2] - target[2]);
  const hx = cam[0] + t * (target[0] - cam[0]), hy = cam[1] + t * (target[1] - cam[1]);
  const sc = scaleOf(sp.who);
  return [(hx - sp.x) / (SU * sc), (hy - (sp.y ?? 0)) / (SU * sc)];
};
/** titik tangan dunia dari spec (kontak item) */
const HW = (sp: CharSpec, hd: [number, number]) => handWorld(sp.who, sp.x, sp.y ?? 0, sp.z, hd);
const labelPlaque = (r: G, text: string, x: number, z: number) => {
  const tex = d2Canvas(512, 128, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "#2a2438"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = "#2a2438"; g.font = "700 54px sans-serif"; g.textAlign = "center"; g.fillText(text, 256, 84);
  });
  d2Box(r, 0.8, 0.22, 0.05, x, 0.14, z, "#7a4f33");
  const f = d2Face(r, 0.76, 0.19, tex, x, 0.14, z + 0.03); f.rotation.x = -0.18;
};
/** buku terbuka dipegang dua tangan di dada: pusat buku di antara titik tangan */
const heldBook = (r: G, cx: number, cy: number, cz: number, title: string, lines: string[]) => {
  const bk = d2Book(r, cx - 0.19, cy - 0.16, cz, 0.08, 2.55, { ...BOOK_SMALL, title, lines });
  bk.rotation.x = -1.12;
  return bk;
};
/** pulpen di titik tangan, ujung menunjuk ke bawah ke halaman/meja */
const penAt = (r: G, at: [number, number, number], c = "#2a3a8c", name = "pulpen") => {
  const pen = d2Pen(r, at[0] - 0.05, at[1] + 0.07, at[2], 0.35, c, name);
  pen.rotation.z = 0.85;
  return pen;
};
const spoonAt = (r: G, at: [number, number, number]) => {
  const grp = new THREE.Group(); grp.position.set(at[0], at[1], at[2]); grp.rotation.z = 0.55; grp.name = "sendok-di-tangan"; r.add(grp);
  const hd = d2Cyl(grp, 0.018, 0.018, 0.28, 0, 0.1, 0, "#c9d4dc", 8);
  hd.rotation.z = 0.2;
  const bowl = d2Sph(grp, 0.06, -0.07, -0.06, 0, "#c9d4dc", 0.4); bowl.scale.x = 0.75;
  d2Sph(grp, 0.045, -0.07, -0.03, 0, "#fdfaf0", 0.5); // nasi di sendok
  return grp;
};

// ---------- lokasi 1: ruang rapat ----------
const setRapat = (r: G, cam: V3, mode: "senin" | "rabu") => {
  d2Room(r, "#f2e2c4", "#a8896a", 12, 9, 3.15, undefined, "#5a7a72");
  d2Window(r, -5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", Math.PI / 2);
  d2Window(r, 5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", -Math.PI / 2);
  d2Door(r, 5.88, 0.6, -Math.PI / 2, "#5a6b7a");
  d2Screen(r, mode === "senin" ? "380" : "810", -0.35, 2.1, -4.32, 3.7);
  d2LampHang(r, -1.8, -0.6, 3.15, "#2e6b7a", false);
  d2LampHang(r, 1.8, -0.6, 3.15, "#2e6b7a", false);
  d2ShelfBooks(r, -5.5, 0.6, Math.PI / 2, 2.0, 2.2);
  d2Plant(r, 4.9, -3.7, 1.15); d2Plant(r, -4.9, -3.7, 1.0);
  d2Table(r, 4.4, 1.25, 0, -0.85, "#8a5f3d");
  d2Chair(r, -2.85, -0.85, Math.PI / 2, "#7a2436");
  for (const cx of [-1.55, -0.5, 0.55, 1.55]) d2Chair(r, cx, -1.78, 0);
  if (mode === "senin") {
    // laptop Raka TERBUKA menghadap kamera (layar terbaca), Raka menunjuk layar besar
    d2Laptop(r, -1.55, 0.78, -0.95, 0, 1.85, ["AGN-SKM-02|September-Nov: 380 paket"], "laptop-raka");
    const dontol: CharSpec = { who: "Dontol", x: 1.55, z: -1.68, mode: "sit", expr: "nervous", facing: -1, headTilt: 7, handR: [75, 375], handL: [-45, 375] };
    d2Book(r, 1.38, 0.78, -0.95, -0.12, 2.7, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["cek lagi..."] });
    dontol.handR = handTo(cam, dontol, [1.62, 0.84, -0.95]);
    penAt(r, HW(dontol, dontol.handR));
    const sari: CharSpec = { who: "BuSari", x: -2.8, z: -0.85, mode: "sit", expr: "stern", facing: 1, handR: [95, 400] };
    sari.handR = handTo(cam, sari, [-2.35, 0.82, -0.8]);
    penAt(r, HW(sari, sari.handR), "#b03a2e", "pulpen-bu-sari");
    const raka: CharSpec = { who: "Raka", x: -2.35, z: -3.15, expr: "grin", facing: 1, handR: [195, 600] };
    penAt(r, HW(raka, [195, 600]), "#2a2438", "pulpen-raka");
    chars(r, cam, "interiorDay", [
      sari, raka, dontol,
      { who: "extra:0", x: -0.5, z: -1.68, mode: "sit", expr: "laugh", facing: 1 },
      { who: "extra:1", x: 0.55, z: -1.68, mode: "sit", expr: "laugh", facing: -1 },
    ]);
  } else {
    d2Laptop(r, -1.55, 0.78, -0.95, 0, 0.04, null, "laptop-raka"); // tertutup keras
    d2Laptop(r, 0.55, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
    const dontol: CharSpec = { who: "Dontol", x: 2.15, z: -1.7, expr: "nervous", facing: -1, handL: [-58, 445], handR: [58, 445] };
    const [bx, by, bz] = HW(dontol, [0, 445]);
    heldBook(r, bx, by + 0.04, bz, "Catatan", ["810 paket"]);
    const nadia: CharSpec = { who: "Nadia", x: 0.55, z: -1.68, mode: "sit", expr: "smile", facing: 1, handR: [150, 470] };
    nadia.handR = handTo(cam, nadia, [0.82, 1.12, -1.2]);
    penAt(r, HW(nadia, nadia.handR), "#7b5ac9", "pulpen-nadia"); // menunjuk layar laptop
    chars(r, cam, "interiorDay", [
      { who: "BuSari", x: -2.8, z: -0.85, mode: "sit", expr: "neutral", facing: 1 },
      { who: "Raka", x: -1.55, z: -1.68, mode: "sit", expr: "shock", facing: 1, handL: [-70, 380], handR: [70, 380] },
      nadia, dontol,
      { who: "extra:3", x: -0.5, z: -1.68, mode: "sit", expr: "shock", facing: 1 },
    ]);
  }
};

// ---------- lokasi 2: halaman flashback ----------
const setHalaman = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -4.6, { winPane: "#ffd9a0" });
  d2Tree(r, -6.6, -2.2, 1.1); d2Tree(r, 6.8, -1.7, 0.95);
  for (let i = 0; i < 6; i++) d2Sack(r, -3.3 + i * 0.85, 0, -0.75, 1.05, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 3.0, -3.15, 0, 1.9);
  const st = d2Table(r, 0.95, 0.6, 1.7, -3.1, "#8a5f3d", 0.55); st.position.y = 0.14;
  // meja kecil teras + buku + pensil pendek terbaca di dekat Pak Darma/Bu Lastri
  d2Book(r, 1.45, 0.7, -3.12, 0.15, 2.7, { ...BOOK_SMALL, w: 0.34, title: "Catatan", lines: ["padi: 6"] });
  d2Pencil(r, 1.95, 0.72, -2.95, 0.7);
  // pagar di depan, anak-anak di BALIK pagar (antara pagar dan karung)
  d2Fence(r, -7.5, 7.5, 2.55);
  const kid: CharSpec = { who: "DontolKid", x: -1.35, z: 0.15, expr: "pensive", facing: -1, headTilt: 6 };
  kid.handL = handTo(cam, kid, [-2.45, 0.62, -0.75]); // menunjuk karung yang dihitung
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: 1.15, z: -0.75, expr: "neutral", facing: -1, pose: "open" },
    { who: "BuLastri", x: 3.0, z: -3.08, mode: "sit", expr: "smile", facing: -1 },
    { who: "extraKid:0", x: -2.65, z: 2.05, expr: "laugh", facing: 1 },
    { who: "extraKid:1", x: -2.05, z: 2.1, expr: "laugh", facing: 1, pose: "point" },
    { who: "extraKid:2", x: 2.4, z: 2.05, expr: "grin", facing: -1 },
  ]);
};

// ---------- lokasi 3: meja makan ----------
const setMejaMakan = (r: G, cam: V3) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 10.5, 8.5, 3.1, undefined, "#7a8c62");
  d2Window(r, -2.8, 2.0, -4.13, 2.6, 1.5, "#2a3a66");
  const moon = d2Sph(r, 0.2, -2.05, 2.42, -4.05, "#f2ead8"); moon.material = new THREE.MeshBasicMaterial({ color: "#f2ead8" }); moon.layers.set(NOINK);
  d2Window(r, 3.0, 2.0, -4.13, 2.0, 1.4, "#2a3a66");
  d2Door(r, 5.13, 0.6, -Math.PI / 2, "#7a8c62");
  d2LampHang(r, 0, -0.6, 3.1, "#a8725a", true);
  d2Table(r, 3.7, 1.25, 0, -0.75, "#a8724a");
  const seats: [string, number][] = [["PakDarma", -1.4], ["BuLastri", -0.47], ["Dimas", 0.47], ["Dontol", 1.4]];
  for (const [, cx] of seats) { d2Chair(r, cx, -1.72, 0, "#7a8c62"); d2PlateSet(r, cx, 0.78, -1.02); }
  d2FoodCenter(r, 0, 0.78, -0.42);
  // buku catatan agen DI SAMPING piring Dimas (kanan piringnya)
  d2Book(r, 0.88, 0.78, -1.05, 0.1, 0.06, { ...BOOK_AGEN });
  d2Plant(r, -4.4, -3.4, 1.1); d2Plant(r, 4.4, 1.8, 0.95);
  const dontol: CharSpec = { who: "Dontol", x: 1.4, z: -1.62, mode: "sit", expr: "pensive", facing: -1, headTilt: 7, handR: [70, 400] };
  dontol.handR = handTo(cam, dontol, [1.48, 0.86, -1.02]);
  spoonAt(r, HW(dontol, dontol.handR));
  const dimas: CharSpec = { who: "Dimas", x: 0.47, z: -1.62, mode: "sit", expr: "nervous", facing: 1, headTilt: 6 };
  dimas.handR = handTo(cam, dimas, [1.05, 0.84, -1.05]); // tangan di buku samping piring
  chars(r, cam, "interiorLamp", [
    { who: "PakDarma", x: -1.4, z: -1.62, mode: "sit", expr: "neutral", facing: 1, handR: [70, 380] },
    { who: "BuLastri", x: -0.47, z: -1.62, mode: "sit", expr: "nervous", facing: 1, handL: [-70, 380] },
    dimas, dontol,
  ]);
};

// ---------- lokasi 4: meja Nadia ----------
const setMejaNadia = (r: G, cam: V3) => {
  d2Room(r, "#e2e8dc", "#9a9484", 12, 9, 3.15, undefined, "#5a7a8c");
  d2Window(r, -3.2, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Window(r, 1.6, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Door(r, 5.88, 0.8, -Math.PI / 2, "#5a6b7a");
  d2LampHang(r, -1.1, -0.9, 3.15, "#2e6b7a", false);
  d2ShelfBooks(r, -5.5, -1.4, Math.PI / 2, 2.2, 2.3);
  d2Plant(r, 4.9, -3.7, 1.1);
  d2Table(r, 2.4, 1.1, -1.15, -1.0, "#8a5f3d");
  d2Chair(r, -1.15, -1.88, 0, "#7b5ac9");
  d2Laptop(r, -1.35, 0.78, -1.02, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Table(r, 2.0, 0.95, 2.9, -2.4, "#7a6a58");
  d2Chair(r, 2.9, -3.15, 0);
  d2Laptop(r, 2.9, 0.78, -2.45, 0, 1.8, null, "laptop-extra");
  const nadia: CharSpec = { who: "Nadia", x: -1.15, z: -1.78, mode: "sit", expr: "shock", facing: 1, handR: [155, 480] };
  nadia.handR = handTo(cam, nadia, [-1.05, 1.14, -1.25]);
  penAt(r, HW(nadia, nadia.handR), "#7b5ac9", "pulpen-nadia");
  const dontol: CharSpec = { who: "Dontol", x: 0.75, z: -1.2, expr: "nervous", facing: -1, handL: [-58, 445], handR: [95, 520] };
  const [bx, by, bz] = HW(dontol, [-20, 445]);
  heldBook(r, bx, by + 0.04, bz, "Catatan", ["AGN-SKM-01?"]);
  const [px, py, pz] = HW(dontol, [95, 520]);
  d2Phone(r, px + 0.05, py + 0.3, pz, -0.12, "Grup Kantor", ["Raka:", "Tim, agen kampung", "siap-siap ditutup", "Jumat ini, ya.", "Dontol, data terakhir", "wilayahmu tolong", "dibereskan."]);
  chars(r, cam, "interiorDay", [
    nadia, dontol,
    { who: "extra:5", x: 2.9, z: -3.05, mode: "sit", expr: "neutral", facing: -1 },
  ]);
};

// ---------- lokasi 5: agen sore ----------
const setAgen = (r: G, cam: V3) => {
  d2Room(r, "#f2dfba", "#a89074", 12, 9, 3.15, undefined, "#2e7a6d");
  d2Window(r, -3.9, 2.1, -4.38, 2.4, 1.6, "#ffc98a");
  d2Door(r, 4.55, -4.38, 0, "#5e7a4a", 1.7);
  const signTex = d2Canvas(1024, 256, (g) => {
    g.fillStyle = "#b03a2e"; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#ffffff"; g.font = "700 104px sans-serif"; g.textAlign = "center";
    g.fillText("AGEN SUKAMAJU", 512, 165);
  });
  d2Box(r, 3.3, 0.85, 0.08, -0.5, 2.82, -4.36, "#7a4f33");
  d2Face(r, 3.2, 0.8, signTex, -0.5, 2.82, -4.31);
  d2LampHang(r, -0.5, -1.3, 3.15, "#a8725a", true);
  d2PackageShelf(r, -4.5, -3.6, 0.1, 2.4, 2.2);
  // papan tarif di dinding belakang kanan, UTUH dalam frame
  d2TariffBoard(r, 3.15, 1.75, -4.32, 0);
  d2Table(r, 4.6, 1.15, -0.35, -1.35, "#8a5f3d", 0.95);
  d2LabelStack(r, -2.2, 0.95, -1.25);
  d2Sack(r, -1.6, 0.95, -1.15, 0.72, "#e8dcc2", "karung-beras-warga");
  d2ClothesPackage(r, 0.55, 0.95, -1.2, 0.08);
  d2Book(r, -0.72, 0.95, -1.18, -0.06, 2.7, {
    ...BOOK_AGEN, title: "AGN-SKM-01", lines: ["Sep-2 Nov", "total 430 paket", "Pindah 3 Nov"],
  });
  d2Laptop(r, 1.8, 0.95, -1.4, 0.2, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Package(r, 3.1, 0, -2.2, 0.15, 1.15);
  d2Package(r, 3.15, 0.46, -2.15, -0.1, 1.0);
  d2Plant(r, -5.2, 0.8, 1.0);
  const dontol: CharSpec = { who: "Dontol", x: 2.7, z: -0.45, expr: "pensive", facing: -1, headTilt: 5, handL: [-58, 445], handR: [58, 445] };
  const [bx, by, bz] = HW(dontol, [0, 445]);
  heldBook(r, bx, by + 0.04, bz, "Catatan", ["430 + 380"]);
  const wargaTarif: CharSpec = { who: "extra:3", x: 3.55, z: -2.7, expr: "neutral", facing: 1 };
  wargaTarif.handR = handTo(cam, wargaTarif, [3.15, 1.95, -4.3]); // menunjuk papan tarif
  const dimasAgen: CharSpec = { who: "Dimas", x: -1.05, z: -2.3, expr: "smile", facing: 1, handL: [-90, 430] };
  dimasAgen.handR = handTo(cam, dimasAgen, [0.55, 1.35, -1.2]); // tangan di paket baju
  const wargaBeras: CharSpec = { who: "extra:1", x: -2.55, z: -0.35, expr: "neutral", facing: 1 };
  wargaBeras.handR = handTo(cam, wargaBeras, [-1.6, 1.25, -1.15]); // tangan di karung berasnya
  const wargaBaju: CharSpec = { who: "extra:2", x: 0.35, z: -0.25, expr: "smile", facing: -1 };
  wargaBaju.handL = handTo(cam, wargaBaju, [0.55, 1.3, -1.2]);
  chars(r, cam, "interiorSenja", [
    dimasAgen,
    dontol,
    { who: "Nadia", x: 1.75, z: -2.35, expr: "smile", facing: -1, handL: [-80, 460] },
    wargaBeras, wargaBaju,
    wargaTarif,
  ]);
};

// ---------- lokasi 6: teras malam ----------
const setTeras = (r: G, cam: V3, antar = false) => {
  d2Ground(r, "kampung");
  d2House(r, 0.6, -4.35, { winPane: "#ffd9a0" });
  d2Tree(r, -6.4, -2.0, 1.05); d2Tree(r, 6.6, -1.5, 0.9);
  const moon = d2Sph(r, 0.55, 6.5, 6.2, -14, "#f2ead8"); moon.material = new THREE.MeshBasicMaterial({ color: "#f2ead8" }); moon.layers.set(NOINK);
  d2Bench(r, -0.85, -2.55, 0, 2.2);
  const st = d2Table(r, 0.95, 0.6, 0.8, -2.35, "#8a5f3d", 0.55); st.position.y = 0.14;
  d2LampHang(r, -0.2, -2.2, 2.9, "#a8725a", true);
  // pagar hanya sisi-sisi, tidak menutup kaki/tokoh tengah
  d2Fence(r, -8.5, -2.6, 1.9); d2Fence(r, 2.6, 8.5, 1.9);
  if (!antar) {
    d2TeaGlass(r, 0.68, 0.7, -2.3);
    const dontol: CharSpec = { who: "Dontol", x: -1.3, y: 0.14, z: -2.48, mode: "sit", expr: "pensive", facing: 1, headTilt: 8, handL: [-58, 445], handR: [58, 445] };
    const [bx, by, bz] = HW(dontol, [0, 445]);
    heldBook(r, bx, by + 0.04, bz, "Catatan", ["besok bicara..."]);
    chars(r, cam, "night", [
      dontol,
      { who: "BuLastri", x: -0.25, y: 0.14, z: -2.48, mode: "sit", expr: "touched", facing: -1, handL: [-80, 400] },
    ]);
  } else {
    // Bu Lastri membawa gelas teh, tangan di bawah alas gelas
    const lastri: CharSpec = { who: "BuLastri", x: 0.55, z: -1.55, expr: "smile", facing: -1, handL: [-105, 430] };
    const [tx, ty, tz] = HW(lastri, [-105, 430]);
    d2TeaGlass(r, tx, ty - 0.02, tz);
    const dontol: CharSpec = { who: "Dontol", x: -1.3, y: 0.14, z: -2.48, mode: "sit", expr: "touched", facing: 1, handL: [-58, 445], handR: [58, 445] };
    const [bx, by, bz] = HW(dontol, [0, 445]);
    heldBook(r, bx, by + 0.04, bz, "Catatan", ["besok bicara..."]);
    chars(r, cam, "night", [dontol, lastri]);
  }
};

// ---------- bukti interaksi ----------
const setBukuStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#f2e2c4", "#a8896a", 12, 9, 3.15, undefined, "#5a7a72");
  d2Window(r, -5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", Math.PI / 2);
  d2Screen(r, "380", -0.6, 2.1, -4.32, 3.4);
  d2Table(r, 3.2, 1.25, 1.05, -0.85, "#8a5f3d");
  d2Chair(r, 1.05, -1.78, 0, "#5a7a72");
  const dontol: CharSpec = { who: "Dontol", x: 1.05, z: -1.68, mode: "sit", expr: step === 2 ? "smile" : "pensive", facing: -1, headTilt: step === 1 ? 9 : 5,
    handR: step === 2 ? [95, 380] : [80, 390], handL: [-55, 380] };
  if (step === 0) { // ambil: tangan kanan kontak pulpen di atas buku tertutup
    d2Book(r, 1.0, 0.78, -0.98, -0.1, 0.05, { ...BOOK_SMALL });
    dontol.handR = handTo(cam, dontol, [1.28, 0.85, -0.98]);
    penAt(r, HW(dontol, dontol.handR));
  } else if (step === 1) { // pakai: buku terbuka, pulpen menulis di halaman
    d2Book(r, 1.0, 0.78, -0.98, -0.1, 2.72, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["Jumat ini"] });
    dontol.handR = handTo(cam, dontol, [1.28, 0.85, -0.98]);
    penAt(r, HW(dontol, dontol.handR));
  } else { // parkir: buku tertutup, pulpen di samping buku, tangan lepas di meja
    d2Book(r, 1.0, 0.78, -0.98, -0.1, 0.04, { ...BOOK_SMALL });
    d2Pen(r, 1.62, 0.79, -0.78, 0.9, "#2a3a8c", "pulpen-dontol");
  }
  chars(r, cam, "interiorDay", [dontol]);
};
const setLaptopStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#e2e8dc", "#9a9484", 12, 9, 3.15, undefined, "#5a7a8c");
  d2Window(r, -3.2, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Window(r, 1.6, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Table(r, 2.4, 1.1, -1.15, -1.0, "#8a5f3d");
  d2Chair(r, -1.15, -1.88, 0, "#7b5ac9");
  const lid = step === 0 ? 0.55 : step === 1 ? 1.85 : 0.04;
  d2Laptop(r, -1.3, 0.78, -1.02, Math.PI, lid, step === 1 ? LAPTOP_NADIA : null, "laptop-nadia");
  const nadia: CharSpec = { who: "Nadia", x: -1.15, z: -1.78, mode: "sit", expr: step === 1 ? "shock" : "neutral", facing: 1,
    handR: step === 0 ? [120, 500] : step === 1 ? [165, 500] : [95, 380], handL: [-70, 380] };
  if (step === 0) nadia.handR = handTo(cam, nadia, [-0.95, 1.18, -0.85]); // membuka tutup laptop
  if (step === 1) { nadia.handR = handTo(cam, nadia, [-1.0, 1.16, -1.28]); penAt(r, HW(nadia, nadia.handR), "#7b5ac9", "pulpen-nadia"); }
  else d2Pen(r, -0.35, 0.79, -0.82, 0.8, "#7b5ac9", "pulpen-nadia");
  const dontol: CharSpec = { who: "Dontol", x: 0.45, z: -1.35, expr: "pensive", facing: -1, headTilt: 5, handL: [-58, 445], handR: [58, 445] };
  const [bx, by, bz] = HW(dontol, [0, 445]);
  heldBook(r, bx, by + 0.04, bz, "Catatan", ["430 + 380"]);
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setCatatanStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 10.5, 8.5, 3.1, undefined, "#7a8c62");
  d2Window(r, -2.8, 2.0, -4.13, 2.6, 1.5, "#2a3a66");
  d2LampHang(r, 0.6, -0.6, 3.1, "#a8725a", true);
  d2Table(r, 3.2, 1.25, 0.75, -0.75, "#a8724a");
  d2Chair(r, 0.5, -1.72, 0, "#7a8c62"); d2Chair(r, 1.55, -1.72, 0, "#7a8c62");
  d2PlateSet(r, 0.5, 0.78, -1.02); d2PlateSet(r, 1.55, 0.78, -1.02);
  d2FoodCenter(r, 0.05, 0.78, -0.42);
  const dimas: CharSpec = { who: "Dimas", x: 0.5, z: -1.62, mode: "sit", expr: step === 1 ? "smile" : "neutral", facing: 1,
    handR: step === 2 ? [75, 395] : [115, 400], handL: [-55, 380] };
  if (step === 0) d2Book(r, 0.82, 0.78, -1.05, 0.1, 0.06, { ...BOOK_AGEN }); // ambil: tangan di sampul
  else if (step === 1) d2Book(r, 0.82, 0.78, -1.05, 0.1, 2.72, { // pakai: terbuka, isi terbaca, tangan menunjuk baris
    ...BOOK_AGEN, title: "AGN-SKM-02", lines: ["3-30 November", "total 380 paket", "Pindah 3 Nov"],
  });
  else { // parkir: tertutup digeser ke tengah meja, Dimas kembali makan
    d2Book(r, 1.02, 0.78, -0.62, -0.15, 0.04, { ...BOOK_AGEN });
    spoonAt(r, HW(dimas, handTo(cam, dimas, [0.58, 0.88, -1.02])));
  }
  if (step !== 2) dimas.handR = handTo(cam, dimas, [1.05, 0.86, -1.05]);
  else { dimas.handR = handTo(cam, dimas, [0.58, 0.88, -1.02]); }
  const dontol: CharSpec = { who: "Dontol", x: 1.55, z: -1.62, mode: "sit", expr: "pensive", facing: -1, headTilt: 7, handL: [-70, 390] };
  chars(r, cam, "interiorLamp", [dimas, dontol]);
};
const setLabelStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Room(r, "#f2dfba", "#a89074", 12, 9, 3.15, undefined, "#2e7a6d");
  d2Window(r, -3.9, 2.1, -4.38, 2.4, 1.6, "#ffc98a");
  d2PackageShelf(r, -3.3, -3.6, 0.1, 2.4, 2.2);
  d2TariffBoard(r, 3.15, 1.75, -4.32, 0);
  d2Table(r, 3.8, 1.15, 0.35, -1.35, "#8a5f3d", 0.95);
  d2LabelStack(r, -0.75, 0.95, -1.25);
  d2Sack(r, -1.35, 0.95, -1.15, 0.72, "#e8dcc2", "karung-beras-warga");
  const dimas: CharSpec = { who: "Dimas", x: 0.45, z: -2.3, expr: step === 2 ? "smile" : "neutral", facing: 1,
    handR: step === 2 ? [80, 430] : [105, 500], handL: [-70, 430] };
  if (step === 0) { // ambil: label terangkat dari tumpukan, nempel tangan
    d2ClothesPackage(r, 1.05, 0.95, -1.2, 0.08);
    dimas.handR = handTo(cam, dimas, [-0.55, 1.08, -1.25]);
    const [lx, ly, lz] = HW(dimas, dimas.handR);
    d2SingleLabel(r, lx, ly - 0.06, lz, 0.25, -0.85);
  } else if (step === 1) { // pakai: label ditempel di atas paket baju, tangan menekan
    d2ClothesPackage(r, 1.05, 0.95, -1.2, 0.08);
    d2SingleLabel(r, 1.05, 1.5, -1.18, 0.08, 0);
    dimas.handR = handTo(cam, dimas, [1.05, 1.52, -1.18]); // tangan menekan label
  } else { // parkir: paket berlabel di rak, paket baju baru di meja, tangan lepas
    d2Package(r, -2.1, 0.2, -3.15, 0.15, 1.05);
    d2ClothesPackage(r, 1.55, 0.95, -1.25, -0.12);
    d2SingleLabel(r, 1.55, 1.5, -1.23, -0.12, 0);
  }
  chars(r, cam, "interiorSenja", [
    dimas,
    { who: "extra:2", x: 1.85, z: -0.35, expr: "smile", facing: -1, handL: [-90, 450] },
  ]);
};
const setMotorStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Ground(r, "kampung");
  d2House(r, 0.4, -4.8, { winPane: "#ffd9a0" });
  d2Tree(r, -6.4, -2.2, 1.05); d2Tree(r, 6.8, -1.7, 0.9);
  d2Fence(r, -8.5, -3.2, 2.2); d2Fence(r, 3.2, 8.5, 2.2); // gap tengah: roda tidak terpotong pagar
  if (step === 0) {
    d2Motor(r, -0.95, -0.85, 0.3, { lean: 0.1 });
    const dontol: CharSpec = { who: "Dontol", x: 0.55, z: -0.95, expr: "neutral", facing: -1, handL: [-95, 470], handR: [30, 470] };
    const [hx, hy, hz] = HW(dontol, [-32, 470]);
    d2Helmet(r, hx, hy - 0.12, hz, 0.4);
    chars(r, cam, "golden", [dontol]);
  } else if (step === 1) {
    d2Motor(r, -0.5, -0.85, 0, { lean: 0 });
    d2Helmet(r, -0.82, 1.52, -0.85, Math.PI / 2);
    chars(r, cam, "golden", [{ who: "Dontol", x: -0.88, y: 0.08, z: -0.93, expr: "smile", side: true, sideMode: "push", sidePose: 0.9 }]);
  } else {
    d2Motor(r, -0.95, -0.85, 0.3, { lean: 0.12, helmetAt: "spion" });
    chars(r, cam, "golden", [{ who: "Dontol", x: 0.8, z: -0.95, expr: "relief", facing: -1 }]);
  }
};

// ---------- scene kunci tambahan ----------
const setSerahBuku = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -4.6, { winPane: "#ffd9a0" });
  d2Tree(r, -6.6, -2.2, 1.1); d2Tree(r, 6.8, -1.7, 0.95);
  for (let i = 0; i < 5; i++) d2Sack(r, -3.6 + i * 0.85, 0, -1.15, 1.05, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 3.0, -3.15, 0, 1.9);
  const st = d2Table(r, 0.95, 0.6, 1.7, -3.1, "#8a5f3d", 0.55); st.position.y = 0.14;
  d2Fence(r, -7.5, 7.5, 2.55);
  const darma: CharSpec = { who: "PakDarma", x: -0.15, z: -1.55, expr: "smile", facing: 1, handR: [175, 430] };
  const kid: CharSpec = { who: "DontolKid", x: 0.78, z: -1.5, expr: "shock", facing: -1, handL: [-125, 470], handR: [60, 430] };
  const [hx, hy, hz] = HW(darma, [175, 430]);
  const bk = d2Book(r, hx - 0.05, hy - 0.18, hz, 0.1, 0.06, { ...BOOK_SMALL, w: 0.34 });
  bk.rotation.x = -0.5;
  kid.handL = handTo(cam, kid, [hx + 0.12, hy - 0.05, hz]);
  const [px, py, pz] = HW(kid, [60, 430]);
  const pencil = d2Pencil(r, px, py + 0.03, pz, 0.5); pencil.rotation.z = 0.6;
  chars(r, cam, "golden", [
    darma, kid,
    { who: "BuLastri", x: 3.0, z: -3.08, mode: "sit", expr: "smile", facing: -1 },
    { who: "extraKid:0", x: -2.6, z: 2.05, expr: "laugh", facing: 1 },
    { who: "extraKid:2", x: 2.4, z: 2.05, expr: "grin", facing: -1 },
  ]);
};
const setPonsel = (r: G, cam: V3) => {
  d2Room(r, "#e2e8dc", "#9a9484", 12, 9, 3.15, undefined, "#5a7a8c");
  d2Window(r, -3.2, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Window(r, 1.6, 2.1, -4.38, 3.2, 1.7, "#cfeaf8");
  d2Table(r, 2.4, 1.1, -1.15, -1.0, "#8a5f3d");
  d2Chair(r, -1.15, -1.88, 0, "#7b5ac9");
  d2Laptop(r, -1.35, 0.78, -1.02, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const dontol: CharSpec = { who: "Dontol", x: 0.55, z: -1.25, expr: "shock", facing: -1, handR: [85, 500], handL: [-58, 445] };
  const [px, py, pz] = HW(dontol, [85, 500]);
  d2Phone(r, px + 0.04, py + 0.32, pz, -0.1, "Grup Kantor", ["Raka:", "Tim, agen kampung", "siap-siap ditutup", "Jumat ini, ya.", "Dontol, data terakhir", "wilayahmu tolong", "dibereskan."]);
  const [bx, by, bz] = HW(dontol, [-58, 445]);
  const bk = d2Book(r, bx - 0.16, by - 0.2, bz, 0.1, 0.06, { ...BOOK_SMALL }); bk.rotation.x = -0.9;
  chars(r, cam, "interiorDay", [
    { who: "Nadia", x: -1.15, z: -1.78, mode: "sit", expr: "neutral", facing: 1, handR: [95, 380] },
    dontol,
  ]);
};
const setTepukBahu = (r: G, cam: V3) => {
  d2Room(r, "#f2e2c4", "#a8896a", 12, 9, 3.15, undefined, "#5a7a72");
  d2Screen(r, "810", -0.35, 2.1, -4.32, 3.7);
  d2LampHang(r, 0, -0.8, 3.15, "#2e6b7a", false);
  d2Table(r, 4.4, 1.25, 0, -0.85, "#8a5f3d");
  d2Laptop(r, -1.55, 0.78, -0.95, 0, 0.04, null, "laptop-raka");
  d2Laptop(r, 0.55, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const raka: CharSpec = { who: "Raka", x: 0.95, z: -1.75, expr: "smile", facing: 1 };
  raka.handR = handTo(cam, raka, [1.52, 1.4, -1.72]); // tepuk bahu Dontol
  const dontol: CharSpec = { who: "Dontol", x: 1.72, z: -1.72, expr: "touched", facing: -1, handL: [-58, 445], handR: [58, 445] };
  const [bx, by, bz] = HW(dontol, [0, 445]);
  heldBook(r, bx, by + 0.04, bz, "Catatan", ["810 paket"]);
  chars(r, cam, "interiorDay", [
    { who: "BuSari", x: -2.8, z: -0.85, mode: "sit", expr: "smile", facing: 1 },
    { who: "Nadia", x: 0.55, z: -1.68, mode: "sit", expr: "smile", facing: 1, handR: [95, 380] },
    raka, dontol,
  ]);
  d2Chair(r, -2.85, -0.85, Math.PI / 2, "#7a2436");
  d2Chair(r, 0.55, -1.78, 0);
};
const setTarifWarga = (r: G, cam: V3) => {
  d2Room(r, "#f2dfba", "#a89074", 12, 9, 3.15, undefined, "#2e7a6d");
  d2Window(r, -3.9, 2.1, -4.38, 2.4, 1.6, "#ffc98a");
  d2PackageShelf(r, -3.3, -3.6, 0.1, 2.4, 2.2);
  d2TariffBoard(r, 2.35, 1.78, -4.32, 0); // utuh dalam frame
  d2Table(r, 3.8, 1.15, -0.15, -1.35, "#8a5f3d", 0.95);
  d2Sack(r, -0.85, 0.95, -1.15, 0.72, "#e8dcc2", "karung-beras-warga");
  d2ClothesPackage(r, 0.75, 0.95, -1.2, 0.08);
  d2LabelStack(r, -1.7, 0.95, -1.25);
  const warga: CharSpec = { who: "extra:3", x: 2.35, z: -2.55, expr: "neutral", facing: 1 };
  warga.handR = handTo(cam, warga, [2.35, 2.05, -4.3]); // menunjuk tarif ongkir
  chars(r, cam, "interiorSenja", [
    { who: "Dimas", x: -0.55, z: -2.3, expr: "smile", facing: 1, handR: [110, 470] },
    { who: "extra:1", x: -1.9, z: -0.4, expr: "neutral", facing: 1, handR: [95, 455] },
    warga,
  ]);
};

// ---------- cek ekspresi / pose-view tiap karakter + skala ----------
const EXPRS: Expr[] = ["neutral", "smile", "sad", "nervous", "shock", "angry", "touched", "pensive"];
const setEkspresi = (who: string) => (r: G, cam: V3) => {
  d2Room(r, "#f2e2c4", "#a8896a", 12, 9, 3.15, undefined, "#5a7a72");
  d2Window(r, -5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", Math.PI / 2);
  d2Window(r, 5.88, 2.05, -1.6, 2.8, 1.6, "#cfeaf8", -Math.PI / 2);
  const specs: CharSpec[] = EXPRS.map((e, i) => ({
    who, x: -2.8 + i * 0.8, z: -1.25, expr: e, facing: 0,
    look: e === "pensive" ? -0.9 : e === "sad" ? 0.3 : 0,
    headTilt: e === "pensive" ? 9 : e === "sad" ? 6 : e === "touched" ? -4 : 0,
  }));
  chars(r, cam, "interiorDay", specs);
  EXPRS.forEach((e, i) => labelPlaque(r, e, -2.8 + i * 0.8, -0.45));
};
const setPose = (who: string) => (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -5.0, { winPane: "#ffd9a0" });
  d2Tree(r, -6.8, -2.4, 1.05); d2Tree(r, 7.0, -2.0, 0.9);
  d2Bench(r, -0.85, -1.72, 0, 1.6);
  d2Sack(r, 2.62, 0, -1.55, 1.0); // target menunjuk
  const xs = [-2.55, -1.7, -0.85, 0, 0.85, 1.7, 2.55];
  chars(r, cam, "golden", [
    { who, x: xs[0], z: -1.5, expr: "neutral" },
    { who, x: xs[1], z: -1.5, expr: "smile", side: true, sideMode: "march", phase: 0.22 },
    { who, x: xs[2], z: -1.6, mode: "sit", expr: "smile" },
    { who, x: xs[3], z: -1.5, mode: "crouch", expr: "pensive", headTilt: 6, handR: [95, 300], handL: [-95, 300] },
    { who, x: xs[4], z: -1.5, expr: "neutral", facing: 1, pose: "dekap" },
    { who, x: xs[5], z: -1.5, expr: "neutral", facing: 1, handR: [195, 560] },
    { who, x: xs[6], z: -1.5, expr: "smile", side: true, sideMode: "stand" },
  ]);
  ["berdiri", "jalan", "duduk", "jongkok", "dekap", "menunjuk", "samping"]
    .forEach((t, i) => labelPlaque(r, t, xs[i], -0.62));
};
const setSkala = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, -1.2, -5.4, { winPane: "#ffd9a0" });
  d2Tree(r, -7.4, -2.6, 1.05); d2Tree(r, 7.6, -2.2, 0.9);
  // pagar SEBIDANG di belakang barisan (rel 1,08 m), kaki tidak tertutup
  d2Fence(r, -5.2, 4.2, -2.35);
  // pintu 2,1 m di dinding sebidang kedalaman barisan
  d2Box(r, 1.7, 2.75, 0.24, 4.85, 1.37, -1.92, "#f2dfba");
  d2Door(r, 4.85, -1.78, 0, "#5e7a4a");
  const row: [string, string][] = [
    ["Dontol", "Dontol"], ["DontolKid", "Dontol kecil"], ["Raka", "Raka"], ["BuSari", "Bu Sari"],
    ["PakDarma", "Pak Darma"], ["BuLastri", "Bu Lastri"], ["Dimas", "Dimas"], ["Nadia", "Nadia"],
  ];
  chars(r, cam, "golden", row.map(([who], i) => ({ who, x: -3.85 + i * 1.08, z: -1.75, expr: "neutral" as Expr })));
  row.forEach(([, label], i) => labelPlaque(r, label, -3.85 + i * 1.08, -0.85));
  labelPlaque(r, "pintu 2,1 m", 4.85, -0.85);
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
  "ponsel": setPonsel,
  "tepuk-bahu": setTepukBahu,
  "teh-antar": (r, c) => setTeras(r, c, true),
  "tarif-warga": setTarifWarga,
  "skala-identitas": setSkala,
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
    // kubah langit gradasi sky-stops (bukan kuning datar) + glow matahari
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
