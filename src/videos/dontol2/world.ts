// Dontol2 world Gate 3 v7 (fix Gate3-v6 FAIL temuan 1-7, preset/skor v6 utuh):
// serah+menulis buku anak, antrean/label agen sesuai skrip, slab partisi di
// belakang Dontol, buku agen 02+catatan utuh + laptop utuh, lampu makan/teras
// terlihat + duduk terbaca, cincin merah dihapus, skala kunci 1,68/1,66/0,96.
// 6 lokasi naskah code-drawn +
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
import { placeChars, handWorld, handYaw, setHandCam, scaleOf, SU, CharSpec } from "./cast";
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
    charTint: [0.96, 0.98, 1.0], charShade: 0.84, charGrad: 0.14, bodyGrad: 0.28,
    sideTint: [0.84, 0.86, 0.98], charGain: 0.87, // Gate3-v4: wajah 1,00-1,13x day -> turun + gradasi arah jendela
    sky: "#b8d0ec", fog: "#d8e2ee", fogNear: 18, fogFar: 60,
    sunCol: "#eaf2ff", sunI: 2.0, sunPos: [-8, 5, 2], // key dari jendela kiri terlihat
    hemiSky: "#dcecff", hemiGround: "#b49a78", hemiI: 0.48,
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
const PHONE_LINES = ["Raka:", "Tim, agen kampung", "siap ditutup Jumat ini.", "Dontol, data terakhir", "wilayahmu dibereskan."];
const BOOK_SMALL = { w: 0.17, cover: "#8c5a2b", name: "buku-kecil-cokelat" };
// buku catatan BESAR w 0,27: halaman + catatan pindah terbaca di close-up (temuan 4)
const BOOK_AGEN = { w: 0.27, cover: "#2e6b9a", name: "buku-catatan-agen" };
type G = THREE.Group;
const chars = (r: G, cam: V3, light: LightCond, specs: CharSpec[]) =>
  placeChars(r, specs, new THREE.Vector3(...cam), PRESETS[light].blobLight);
/** target tangan [dx,tinggi] supaya titik tangan di bidang kartu segaris ray
 *  kamera -> titik item: kontak nempel di ruang layar */
const handTo = (cam: V3, sp: CharSpec, target: [number, number, number]): [number, number] => {
  const hz = sp.z + 0.05, t = (cam[2] - hz) / Math.max(0.1, cam[2] - target[2]);
  const hx = cam[0] + t * (target[0] - cam[0]), hy = cam[1] + t * (target[1] - cam[1]);
  const sc = scaleOf(sp.who);
  const dx = Math.max(-360, Math.min(360, (hx - sp.x) / (SU * sc))); // jangkauan lengan menyeberang counter
  const hh = Math.max(170, Math.min(780, (hy - (sp.y ?? 0)) / (SU * sc)));
  return [dx, hh];
};
const HW = (sp: CharSpec, hd: [number, number]) => handWorld(sp.who, sp.x, sp.y ?? 0, sp.z, hd);
const labelPlaque = (r: G, text: string, x: number, z: number) => {
  const tex = d2Canvas(512, 128, (g) => {
    g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "#2a2438"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = "#2a2438"; g.textAlign = "center";
    let fs = 54; g.font = `700 ${fs}px sans-serif`;
    while (g.measureText(text).width > 470 && fs > 24) { fs -= 3; g.font = `700 ${fs}px sans-serif`; }
    g.fillText(text, 256, 84);
  });
  d2Box(r, 0.66, 0.18, 0.05, x, 0.1, z, "#7a4f33");
  const f = d2Face(r, 0.62, 0.155, tex, x, 0.1, z + 0.03); f.rotation.x = -0.18;
};
/** buku kecil dipegang dua tangan: tangan di sudut bawah buku, buku di dada
 *  di bawah dagu (wajah tidak ketutup). centerH = tinggi pusat buku (satuan desain). */
const holdBook = (r: G, sp: CharSpec, centerH: number, title: string, lines: string[], open = true,
  rightTitle?: string, rightLines?: string[]) => {
  const half = open ? 82 : 42, bot = centerH - 58;
  sp.handL = [-half, bot]; sp.handR = [half, bot];
  const [bx, by, bz] = HW(sp, [0, centerH]);
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title, lines, open, rightTitle, rightLines });
  bk.rotation.y = handYaw(sp.x, sp.z); // muka buku ke kamera, tangan tetap di sudut bawah
  return bk;
};
/** satu tangan memegang buku kecil tertutup/terbuka di sisi badan */
const holdBookOne = (r: G, sp: CharSpec, side: -1 | 1, centerH: number, title: string, lines: string[]) => {
  const hd: [number, number] = [side * 95, centerH - 58];
  if (side < 0) sp.handL = hd; else sp.handR = hd;
  const [bx, by, bz] = HW(sp, [side * 95, centerH]);
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title, lines, open: false });
  bk.rotation.y = handYaw(sp.x, sp.z);
  return bk;
};
/** pulpen tergenggam DI titik tangan ink-dot: grip = posisi lokal pulpen yang
 *  dipegang tangan (+0,06 dekat ujung untuk menulis, -0,06 di pangkal untuk
 *  menunjuk). rz negatif = ujung turun ke halaman/meja; positif = ujung naik
 *  menunjuk layar/grafik. Gate3-v4: offset lama membuat pulpen melayang. */
const penAt = (r: G, at: [number, number, number], c = "#2a3a8c", name = "pulpen", rz = -0.95, grip = 0.06) => {
  const ax = Math.cos(rz), ay = Math.sin(rz);
  const pen = d2Pen(r, at[0] - ax * grip, at[1] - ay * grip, at[2], 0, c, name);
  pen.rotation.z = rz;
  return pen;
};
/** sendok tergenggam di titik tangan: gagang lewat tangan, mangkuk sendok
 *  turun 9 cm ke arah piring (tangan ~0,90 m -> mangkuk ~0,81 m di atas piring) */
const spoonAt = (r: G, at: [number, number, number]) => {
  const grp = new THREE.Group(); grp.position.set(at[0], at[1], at[2]); grp.rotation.z = 0.5; grp.name = "sendok-di-tangan"; r.add(grp);
  const hd = d2Cyl(grp, 0.011, 0.011, 0.2, 0.01, 0.02, 0, "#c9d4dc", 8);
  hd.rotation.z = 0.35; // gagang melintasi titik tangan (0,0)
  const bowl = d2Sph(grp, 0.042, -0.055, -0.085, 0, "#c9d4dc", 0.4); bowl.scale.x = 0.75;
  d2Sph(grp, 0.032, -0.055, -0.068, 0, "#fdfaf0", 0.5);
  return grp;
};
/** ponsel di tangan: tepi bawah ponsel nempel titik tangan */
const phoneAt = (r: G, at: [number, number, number], yaw = 0) => {
  const ph = d2Phone(r, at[0], at[1] + 0.085, at[2], yaw, "Grup Kantor", PHONE_LINES);
  return ph; // tepi bawah ponsel nempel titik tangan
};
/** saku kemeja dada terbaca: patch sewarna kemeja lebih gelap + jahitan + flap,
 *  item separuh masuk, pulpen terjepit di sampingnya. Pusat saku di titik desain. */
const pocketAt = (r: G, sp: CharSpec, hd: [number, number], item: "buku" | "ponsel" | "kosong" | "buku-dalam") => {
  const [px, py, pz] = HW(sp, hd);
  const grp = new THREE.Group(); grp.position.set(px, py, pz + 0.02);
  grp.rotation.y = handYaw(sp.x, sp.z); grp.name = "saku-kemeja"; r.add(grp);
  if (item === "buku" || item === "buku-dalam") {
    const deep = item === "buku-dalam";
    const bk = d2HeldBook(grp, -0.02, deep ? -0.01 : 0.045, 0.005, { ...BOOK_SMALL, title: "Catatan", lines: [], open: false });
    bk.rotation.z = 0.06; // separuh menyembul di dada; buku-dalam: hanya tepi atas + judul terbaca
  } else if (item === "ponsel") {
    const ph = d2Phone(grp, -0.025, 0.04, 0.005, 0, "Grup Kantor", PHONE_LINES);
    ph.rotation.z = 0.05; // separuh atas ponsel menyembul dari saku
  }
  if (item !== "kosong") { const pen = d2Pen(grp, 0.062, item === "buku-dalam" ? 0.03 : 0.055, 0.012, 0, "#2a3a8c", "pulpen-dontol");
  pen.rotation.z = Math.PI / 2 - 0.08; } // pulpen tegak terjepit DI SAKU setinggi dada, bukan melayang di bahu (temuan 3)
  d2Box(grp, 0.17, 0.14, 0.018, 0, -0.04, 0.028, "#17685c"); // kantong saku wajar di depan separuh bawah item
  d2Box(grp, 0.17, 0.03, 0.022, 0, 0.035, 0.03, "#12544a"); // bibir saku
  for (const sx of [-0.076, 0.076]) d2Box(grp, 0.01, 0.12, 0.006, sx, -0.04, 0.04, "#e8c45a"); // jahitan samping
  d2Box(grp, 0.15, 0.01, 0.006, 0, -0.1, 0.04, "#e8c45a"); // jahitan bawah
  return grp;
};
/** bercak cahaya jendela di lantai/meja: arah cahaya interior terbaca */
const lightPatch = (r: G, x: number, y: number, z: number, w: number, d: number, ry = 0.5) => {
  const tex = d2Canvas(256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 256);
    gr.addColorStop(0, "rgba(255,240,200,0.5)"); gr.addColorStop(1, "rgba(255,240,200,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(90,70,40,0.18)"; g.fillRect(120, 0, 14, 256); g.fillRect(0, 120, 256, 14); // bayangan kusen
  });
  const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2); // rata di permukaan
  const m = new THREE.Mesh(geo,
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.55 }));
  m.rotation.y = ry; m.position.set(x, y + 0.012, z); m.layers.set(NOINK); r.add(m);
  return m;
};

// ---------- lokasi 1: ruang rapat ----------
const rapatShell = (r: G, screen: "380" | "810" | "blank") => {
  // Gate3-v5 depth: lapisan DEPAN (kursi membelakangi kamera, tanaman, lampu
  // gantung fg), TENGAH (meja+tokoh, credenza/dispenser sisi), BELAKANG
  // (layar, jendela sudut dinding samping, rak) — bukan backdrop + meja.
  d2Room(r, "#f2e2c4", "#a8896a", 10, 8, 3.15, undefined, "#5a7a72");
  d2Window(r, -4.88, 2.0, -2.7, 2.4, 1.5, "#cfeaf8", Math.PI / 2); // jendela sudut kiri terbaca
  d2Window(r, 4.88, 2.0, -2.7, 2.4, 1.5, "#cfeaf8", -Math.PI / 2); // jendela sudut kanan
  d2Window(r, -4.88, 2.0, 0.6, 2.2, 1.4, "#cfeaf8", Math.PI / 2);
  d2Door(r, 4.88, 1.6, -Math.PI / 2, "#5a6b7a");
  d2Screen(r, screen, -0.55, 2.08, -3.82, 2.7); // bawah 1,24 di atas kepala duduk, atas 2,92 < plafon
  d2WallDecor(r, 2.9, 2.05, -3.9, "#2e6b7a");
  d2LampHang(r, -3.1, 0.5, 3.15, "#2e6b7a", true); // lampu sisi, tidak menutup layar
  d2LampHang(r, 3.1, 0.5, 3.15, "#2e6b7a", false);
  d2LightPool(r, -0.4, 0.01, -0.7, 2.2);
  lightPatch(r, -1.6, 0.79, -0.75, 2.6, 1.0, 0.35); // cahaya jendela kiri jatuh di meja rapat
  lightPatch(r, -2.6, 0.01, 0.6, 3.2, 1.6, 0.35);
  d2ShelfBooks(r, -4.55, -1.9, Math.PI / 2, 1.9, 2.1); // rak arsip dinding kiri tengah
  d2Plant(r, 4.2, -3.3, 1.0); d2Plant(r, -4.2, -3.3, 0.9);
  // credenza dinding kanan + paket/buku di atasnya (midground kanan)
  d2Box(r, 0.55, 0.85, 2.8, 4.55, 0.43, -0.5, "#7a5a3d");
  d2Box(r, 0.6, 0.06, 2.9, 4.55, 0.89, -0.5, "#8a6a48");
  d2Package(r, 4.5, 0.92, -1.45, 0.2, 0.8, "SUKAMAJU", 1);
  d2Package(r, 4.52, 0.92, -0.55, -0.15, 0.7, "PAKET", 3);
  d2Book(r, 4.45, 0.92, 0.35, 0.4, 0.04, { ...BOOK_AGEN, title: "Arsip", lines: [] });
  // dispenser air midground kiri-belakang + galon biru
  d2Box(r, 0.42, 1.0, 0.42, -3.85, 0.5, -2.9, "#e8e2d4");
  d2Cyl(r, 0.16, 0.13, 0.42, -3.85, 1.22, -2.9, "#7ab4d4", 16);
  d2Box(r, 0.2, 0.12, 0.05, -3.85, 0.82, -2.67, "#2e6b9a");
  // whiteboard dinding kiri (bidang samping terbaca) + coretan grafik
  const wbTex = d2Canvas(512, 384, (g) => {
    g.fillStyle = "#fdfdf8"; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = "#2e6b9a"; g.lineWidth = 7;
    g.beginPath(); g.moveTo(60, 320); g.lineTo(180, 230); g.lineTo(300, 260); g.lineTo(440, 120); g.stroke();
    g.fillStyle = "#b03a2e"; g.font = "700 44px sans-serif"; g.textAlign = "left"; g.fillText("Target agen", 48, 76);
    g.fillStyle = "#3a8c5a"; g.fillRect(70, 250, 52, 90); g.fillStyle = "#2e6b9a"; g.fillRect(160, 200, 52, 140);
  });
  d2Box(r, 0.06, 1.25, 1.7, -4.86, 1.95, 1.9, "#8a94a4");
  const wb = d2Face(r, 1.6, 1.15, wbTex, -4.82, 1.95, 1.9); wb.rotation.y = Math.PI / 2;
  // panel vertikal dinding belakang di luar layar (ritme, tidak menutup teks)
  for (const px of [-3.9, 1.7, 4.35]) d2Box(r, 0.16, 3.15, 0.08, px, 1.57, -3.88, "#d9c49a");
  // FOREGROUND: dua kursi membelakangi kamera di sudut bawah + tanaman + lampu fg
  d2Chair(r, 2.02, 1.8, Math.PI + 0.35, "#5a6f8c");
  d2Chair(r, -2.2, 1.95, Math.PI - 0.3, "#7a2436");
  d2Plant(r, 3.0, 1.15, 1.2);
  d2LampHang(r, -1.82, 1.7, 3.15, "#2e6b7a", false); // kap lampu fg sudut atas kiri
  d2Table(r, 4.2, 1.1, 0, -0.7, "#8a5f3d");
  d2Chair(r, -2.45, -1.02, 0, "#7a2436"); // kursi Bu Sari di bawahnya, bukan foreground menutup torso (temuan 6)
  for (const cx of [-1.35, -0.45, 0.45, 1.35]) d2Chair(r, cx, -1.55, 0);
};
const setRapat = (r: G, cam: V3, mode: "senin" | "rabu") => {
  rapatShell(r, mode === "senin" ? "380" : "810");
  if (mode === "senin") {
    // Raka BERDIRI di sisi kiri layar, pulpen di tangan kanan menunjuk grafik
    d2Laptop(r, -1.35, 0.78, -0.78, 0, 1.85, ["Agen Sukamaju - AGN-SKM-02|September-November: 380 paket"], "laptop-raka");
    const raka: CharSpec = { who: "Raka", x: -2.05, z: -3.05, expr: "grin", facing: 1 };
    raka.handR = [215, 665]; // pulpen tangan kanan menunjuk batang 380 di layar
    penAt(r, HW(raka, raka.handR), "#b03a2e", "pulpen-raka", 0.55, -0.06);
    const sari: CharSpec = { who: "BuSari", x: -2.45, z: -0.95, mode: "sit", expr: "neutral", facing: 1 };
    d2Pen(r, -2.02, 0.8, -0.5, 0.9, "#d92b2b", "pulpen-bu-sari"); // sejak awal tergeletak di tepi meja depannya, merah terbaca
    sari.handR = [185, 392]; // tangan di meja menyentuh pulpen parkir itu
    const dontol: CharSpec = { who: "Dontol", x: 1.35, z: -1.48, mode: "sit", expr: "nervous", facing: -1, headTilt: 7 };
    d2Book(r, 1.22, 0.78, -1.08, -0.1, 2.72, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["cek lagi..."], leftTitle: "Senin", leftLines: ["380?"] });
    dontol.handR = [55, 392]; // tangan rendah di atas halaman kanan, ujung pulpen kontak kertas
    penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.95);
    dontol.handL = [-75, 382]; // tangan lain menahan halaman kiri di meja
    chars(r, cam, "interiorDay", [
      sari, raka, dontol,
      { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "laugh", facing: 1 },
      { who: "extra:1", x: 0.45, z: -1.48, mode: "sit", expr: "laugh", facing: -1 },
    ]);
  } else {
    d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka"); // tertutup di depan Raka
    d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia"); // di sisi kiri Nadia
    const nadia: CharSpec = { who: "Nadia", x: 0.62, z: -1.48, mode: "sit", expr: "smile", facing: -1 };
    nadia.handL = [-150, 388]; nadia.handR = [-60, 382]; // dua tangan di keyboard laptopnya
    d2Pen(r, 0.42, 0.8, -0.66, 0.8, "#7b5ac9", "pulpen-nadia"); // pulpen parkir di meja, tidak hilang
    const dontol: CharSpec = { who: "Dontol", x: 1.75, z: -1.55, expr: "nervous", facing: -1, headTilt: 4 };
    holdBook(r, dontol, 448, "Catatan", ["810 paket"]);
    const raka: CharSpec = { who: "Raka", x: -1.35, z: -1.48, mode: "sit", expr: "shock", facing: 1, handL: [-70, 385], handR: [95, 405] };
    penAt(r, HW(raka, raka.handR!), "#b03a2e", "pulpen-raka", -0.55, 0); // pulpen tetap tergenggam di tangan duduk
    d2Pen(r, -2.02, 0.8, -0.5, 0.9, "#d92b2b", "pulpen-bu-sari");
    chars(r, cam, "interiorDay", [
      { who: "BuSari", x: -2.45, z: -0.95, mode: "sit", expr: "neutral", facing: 1, handR: [185, 392] },
      raka,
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
  d2Fence(r, -5.4, -1.5, -2.95); // pagar batas belakang: anak kampung menonton dari baliknya
};
/** anak-anak kampung di BALIK pagar belakang (rel pagar melintasi badan mereka) */
const anakPagar = (): CharSpec[] => [
  { who: "extraKid:0", x: -3.55, z: -3.22, expr: "laugh", facing: 1, handR: [120, 560] },
  { who: "extraKid:1", x: -2.85, z: -3.22, expr: "laugh", facing: 1, pose: "point" },
  { who: "extraKid:2", x: -2.15, z: -3.22, expr: "grin", facing: -1, handL: [-110, 545] },
];
const setHalaman = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 6; i++) d2Sack(r, -3.1 + i * 0.8, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 3.0, -2.55, 0, 1.7, 0.42); // bangku teras di tanah, kaki duduk menapak
  const st = d2Table(r, 0.85, 0.6, 1.85, -2.2, "#8a5f3d", 0.55); // meja kecil di samping bangku, terlihat sejak awal
  void st;
  d2Book(r, 1.68, 0.56, -2.24, 0.15, 0.05, { ...BOOK_SMALL, title: "Catatan", lines: [] }); // buku di atas meja kecil sejak awal
  d2Pencil(r, 2.05, 0.57, -2.08, 0.7); // pensil pendek kuning tergeletak di samping buku
  const kid: CharSpec = { who: "DontolKid", x: -1.0, z: -0.15, expr: "pensive", facing: -1, headTilt: 6 };
  kid.handL = [-215, 500]; // menunjuk karung tertentu yang dihitung
  kid.handR = [90, 300];
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: 0.85, z: -0.85, expr: "neutral", facing: -1, handR: [150, 375] }, // tangan di karung terakhir
    { who: "BuLastri", x: 3.0, z: -2.32, mode: "sit", expr: "smile", facing: -1 },
    ...anakPagar(),
  ]);
};

// ---------- lokasi 3: meja makan malam ----------
const setMejaMakan = (r: G, cam: V3) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 9, 7.5, 3.1, undefined, "#7a8c62");
  d2Window(r, -2.5, 1.95, -3.63, 2.2, 1.4, "#2a3a66"); // jendela malam biru gelap, tidak menyala
  d2Window(r, 2.6, 1.95, -3.63, 1.9, 1.35, "#2a3a66");
  d2Door(r, 4.38, 0.8, -Math.PI / 2, "#7a8c62");
  d2LampHang(r, 0, -0.55, 3.1, "#a8725a", true, 0.85); // kap+bohlam masuk frame di atas meja: sumber cahaya TERLIHAT (temuan 5, proyeksi bulb px 637,104)
  d2LightPool(r, 0, 0.79, -0.65, 1.7); d2WallDecor(r, 3.4, 2.0, -3.68, "#7a8c62");
  d2Table(r, 3.4, 1.15, 0, -0.65, "#a8724a");
  const seats: [string, number][] = [["PakDarma", -1.35], ["BuLastri", -0.48], ["Dimas", 0.48], ["Dontol", 1.35]];
  for (const [, cx] of seats) { d2Chair(r, cx, -1.55, 0, "#7a8c62"); d2PlateSet(r, cx, 0.78, -0.92); } // piring+sendok di depan TIAP orang
  d2FoodCenter(r, 0.02, 0.78, -0.15); // nasi+lauk di baris depan tengah, tidak menutup piring Bu Lastri (temuan 5)
  d2Book(r, 0.92, 0.78, -1.16, 0.1, 0.05, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] }); // samping piring Dimas, tidak menimpa sendoknya
  d2Plant(r, -3.9, -3.0, 1.0); d2Plant(r, 3.9, 1.6, 0.9);
  const dontol: CharSpec = { who: "Dontol", x: 1.35, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 7 };
  dontol.handR = [65, 402]; // sendok tergenggam, mangkuknya di atas piring
  spoonAt(r, HW(dontol, dontol.handR));
  const dimas: CharSpec = { who: "Dimas", x: 0.48, z: -1.48, mode: "sit", expr: "nervous", facing: 1, headTilt: 6 };
  dimas.handR = [150, 388]; // tangan di sampul buku samping piringnya
  const darma: CharSpec = { who: "PakDarma", x: -1.35, z: -1.48, mode: "sit", expr: "neutral", facing: 1, handR: [65, 402] };
  spoonAt(r, HW(darma, darma.handR!)); // makan dengan sendok kontak piring
  const lastri: CharSpec = { who: "BuLastri", x: -0.48, z: -1.48, mode: "sit", expr: "nervous", facing: 1, handL: [-80, 378] };
  lastri.handR = [60, 404]; // sendok tergenggam di atas piringnya sendiri, terbaca (temuan 5)
  spoonAt(r, HW(lastri, lastri.handR));
  chars(r, cam, "interiorLamp", [darma, lastri, dimas, dontol]);
};

// ---------- lokasi 4: meja Nadia ----------
const nadiaShell = (r: G) => {
  d2Room(r, "#e2e8dc", "#9a9484", 10, 8, 3.15, undefined, "#5a7a8c");
  d2Window(r, -2.9, 2.05, -3.88, 2.8, 1.55, "#cfeaf8");
  d2Window(r, 1.3, 2.05, -3.88, 2.8, 1.55, "#cfeaf8");
  d2Door(r, 4.88, 0.9, -Math.PI / 2, "#5a6b7a");
  d2LampHang(r, -2.9, 0.4, 3.15, "#2e6b7a", true); d2LightPool(r, -0.9, 0.79, -0.95, 1.1);
  lightPatch(r, -1.7, 0.79, -0.9, 2.2, 0.9, 0.4); // cahaya jendela belakang-kiri di meja Nadia
  lightPatch(r, -2.2, 0.01, 0.5, 3.0, 1.5, 0.4);
  d2WallDecor(r, 3.6, 2.05, -3.9, "#5a7a8c");
  d2ShelfBooks(r, -4.55, -2.4, Math.PI / 2, 2.0, 2.2);
  d2Plant(r, 4.3, -3.3, 1.0);
  // Gate3-v5 depth kantor: partisi kubikel TENGAH di belakang meja Nadia +
  // catatan tempel, deret meja BELAKANG, meja+monitor FOREGROUND kanan bawah.
  d2Box(r, 2.5, 1.32, 0.08, -0.95, 0.66, -2.3, "#9ab4c4"); // partisi belakang Nadia
  d2Box(r, 2.5, 0.07, 0.12, -0.95, 1.36, -2.3, "#5a7a8c");
  for (let i = 0; i < 6; i++) d2Box(r, 0.17, 0.17, 0.02, -1.95 + i * 0.4, 1.08 - (i % 2) * 0.24, -2.25,
    ["#f2c230", "#f2a8c4", "#a8d4a8"][i % 3]);
  d2Box(r, 0.08, 1.32, 1.1, 1.02, 0.66, -2.05, "#8aa8bc"); // partisi samping kubikel DI BELAKANG Dontol (z -2,6..-1,5): slab lama x0,32 memotong mulut/torso/buku/saku di close-up (temuan 3)
  d2Table(r, 1.8, 0.9, -3.3, -3.05, "#7a6a58"); // meja deret belakang kiri
  d2Chair(r, -3.3, -3.55, 0);
  d2Laptop(r, -3.3, 0.78, -3.1, 0, 1.8, null, "laptop-belakang");
  d2Table(r, 1.8, 0.9, 1.9, -3.1, "#7a6a58"); // meja deret belakang kanan
  d2Chair(r, 1.9, -3.55, 0);
  d2Package(r, 1.55, 0.78, -3.15, 0.15, 0.75, "PAKET", 2);
  d2LampHang(r, 1.9, -0.3, 3.15, "#2e6b7a", false);
  // foreground: sudut meja kerja kanan bawah, punggung monitor + keyboard + kertas
  d2Table(r, 1.9, 0.95, 2.4, 1.05, "#8a5f3d");
  d2Box(r, 0.58, 0.38, 0.04, 1.98, 1.12, 0.85, "#2a2e38"); // punggung monitor fg
  d2Box(r, 0.08, 0.3, 0.08, 1.98, 0.9, 0.88, "#3a3f4a");
  d2Box(r, 0.45, 0.025, 0.16, 2.25, 0.8, 1.22, "#3a3f4a"); // keyboard fg
  d2Box(r, 0.3, 0.015, 0.42, 2.9, 0.79, 1.18, "#fdfaf0", 0.3); // kertas fg
  d2Chair(r, -2.15, 1.7, Math.PI - 0.35, "#5a6f8c"); // kursi fg kiri membelakangi kamera
  d2Plant(r, 3.3, 0.3, 1.15);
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
  nadia.handL = [-185, 405]; // tangan di depan layar, ujung pulpen tepat di baris AGN-SKM-02
  penAt(r, HW(nadia, nadia.handL), "#7b5ac9", "pulpen-nadia", -0.35, 0.02);
  nadia.handR = [-40, 385];
  const dontol: CharSpec = { who: "Dontol", x: 0.62, z: -1.15, expr: "nervous", facing: -1, headTilt: 4 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["AGN-SKM-01?"]);
  dontol.handR = [118, 452];
  phoneAt(r, HW(dontol, dontol.handR), handYaw(dontol.x, dontol.z));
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
  // papan MENONJOL di depan tiang panel (Gate3-v5: huruf G/M tertutup tiang)
  d2Box(r, 2.9, 0.72, 0.08, -0.6, 2.78, -3.7, "#7a4f33");
  d2Face(r, 2.8, 0.68, signTex, -0.6, 2.78, -3.65);
  for (const hx of [-1.7, 0.5]) d2Cyl(r, 0.02, 0.02, 0.42, hx, 3.32, -3.7, "#2a2438", 6); // gantungan papan
  d2LampHang(r, -0.6, -0.9, 3.15, "#a8725a", true);
  d2LightPool(r, -0.4, 0.93, -1.3, 2.0);
  d2WallDecor(r, 1.95, 2.15, -3.9, "#b03a2e"); // SATU jam + SATU kalender di agen
  d2PackageShelf(r, -4.0, -3.25, 0.08, 2.2, 2.1);
  d2PackageShelf(r, 4.45, -2.6, -Math.PI / 2, 1.9, 2.0); // rak samping: sudut ruang terbaca
  d2TariffBoard(r, 3.85, 1.82, -3.84, 0); // utuh, tidak ketutup tokoh
  // layer dinding belakang agen: panel + strip + poster (bukan satu bidang datar)
  for (const px of [-3.2, -1.6, 0, 1.6]) d2Box(r, 0.14, 3.15, 0.1, px, 1.57, -3.86, "#d9b98a");
  d2Box(r, 10, 0.34, 0.08, 0, 1.32, -3.88, "#2e7a6d"); // strip hijau dinding
  // (dekor kedua dihapus: dulu menggandakan jam+kalender di set yang sama)
  d2Table(r, 4.4, 1.05, -0.2, -1.3, "#8a5f3d", 0.92);
  // panel depan counter penuh: kaki penjaga di belakang tidak terlihat lepas di bawah meja
  d2Box(r, 4.4, 0.86, 0.07, -0.2, 0.43, -0.8, "#7a4f33");
  d2Box(r, 4.4, 0.16, 0.09, -0.2, 0.72, -0.8, "#2e7a6d");
  for (let i = 0; i < 6; i++) d2Box(r, 0.08, 0.62, 0.09, -2.1 + i * 0.76, 0.38, -0.8, "#8a5f3d");
  lightPatch(r, -2.2, 0.93, -1.25, 2.4, 0.95, 0.4); // senja jendela kiri di counter
  d2Plant(r, -4.5, 1.9, 0.95);
  d2Package(r, -2.85, 0, 1.05, 0.3, 1.05, "SUKAMAJU", 1); // paket foreground kiri masuk frame
  d2Package(r, -2.75, 0.36, 1.0, -0.15, 0.85, "PAKET", 2);
  d2Cyl(r, 0.035, 0.05, 0.95, 2.95, 0.48, 0.85, "#5a6b7a", 10); // tiang antre fg kanan
  d2Sph(r, 0.06, 2.95, 0.98, 0.85, "#e8c45a");
};
const setAgen = (r: G, cam: V3) => {
  agenShell(r);
  // Beat 5 persis skrip (temuan 2): antrean warga paling depan meletakkan
  // karung beras di meja depan Dimas, warga berikutnya MEMEGANG paket baju
  // anak terlipat di atas paket belum ditutup, warga berikutnya di samping
  // papan tarif menunjuk papan itu; label dekat rak, buku besar tertutup di
  // belakang meja samping tumpukan paket. Item digeser dari badan warga
  // supaya pegangan tangan + item terbaca, Dimas tidak tertutup kotak/meja.
  d2LabelStack(r, -2.3, 0.92, -1.25); // tumpukan label dekat rak paket kiri
  d2Sack(r, -1.7, 0.92, -1.05, 0.45, "#e8dcc2", "karung-beras-warga"); // karung beras di atas meja depan Dimas
  d2ClothesPackage(r, -0.15, 0.92, -0.95, 0.08); // paket baju dipegang warga pemiliknya, baju terlipat terbaca
  d2Book(r, 0.72, 0.92, -1.58, -0.06, 0.04, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] }); // belakang meja, belum digeser
  d2Package(r, 1.35, 0.92, -1.55, 0.12, 0.8, "SUKAMAJU", 3); // tumpukan paket di samping buku
  d2Package(r, 1.32, 1.18, -1.52, -0.1, 0.65, "PAKET", 0);
  d2Laptop(r, 1.45, 0.92, -1.18, 0, 1.85, LAPTOP_NADIA, "laptop-nadia"); // ujung meja sisi Nadia, utuh
  const dimas: CharSpec = { who: "Dimas", x: -1.15, z: -1.98, expr: "smile", facing: 1 };
  dimas.handR = handTo(cam, dimas, [-1.52, 1.12, -1.05]); // tangan menyambut karung beras di counter
  dimas.handL = handTo(cam, dimas, [-1.45, 1.0, -1.3]); // tangan lain di counter dekat karung, siap menggesernya ke rak
  const wargaBeras: CharSpec = { who: "extra:1", x: -2.05, z: -0.35, expr: "neutral", facing: 1 };
  wargaBeras.handR = handTo(cam, wargaBeras, [-1.88, 1.08, -1.0]); // tangan meletakkan karung berasnya di meja
  wargaBeras.handL = handTo(cam, wargaBeras, [-1.95, 0.98, -0.95]);
  const wargaBaju: CharSpec = { who: "extra:2", x: -0.55, z: -0.35, expr: "smile", facing: 1 };
  wargaBaju.handR = handTo(cam, wargaBaju, [0.08, 1.12, -0.92]); // dua tangan MEMEGANG sisi paket bajunya
  wargaBaju.handL = handTo(cam, wargaBaju, [-0.38, 1.12, -0.92]);
  const wargaTarif: CharSpec = { who: "extra:3", x: 3.05, z: -2.95, expr: "neutral", facing: 1, mode: "stroll", phase: 0.22 };
  wargaTarif.handR = handTo(cam, wargaTarif, [3.38, 1.62, -3.8]); // menunjuk tepi papan tarif di sampingnya, kaki melangkah pulang
  const nadia: CharSpec = { who: "Nadia", x: 1.15, z: -0.52, expr: "smile", facing: -1 };
  nadia.handL = [-95, 432]; nadia.handR = [95, 428]; // tangan di keyboard laptop ujung meja
  const dontol: CharSpec = { who: "Dontol", x: 1.9, z: -0.48, expr: "pensive", facing: -1, headTilt: 5 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [-75, 485];
  penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.95); // ujung pulpen kontak halaman buku kecilnya
  chars(r, cam, "interiorSenja", [dimas, wargaBeras, wargaBaju, wargaTarif, nadia, dontol]);
};

// ---------- lokasi 6: teras malam ----------
const setTeras = (r: G, cam: V3, antar = false) => {
  d2Ground(r, "kampung");
  d2House(r, 0.6, -4.35, { winPane: "#ffd9a0" });
  d2Tree(r, -6.2, -2.0, 1.0); d2Tree(r, 6.4, -1.5, 0.88);
  const moon = d2Sph(r, 0.5, 6.5, 6.4, -14, "#e8e2d0"); moon.material = new THREE.MeshBasicMaterial({ color: "#e8e2d0" }); moon.layers.set(NOINK);
  d2Bench(r, 0.85, -2.62, 0, 2.0, 0.42); // bangku di tanah teras, kaki duduk menapak + pijakan
  const st = d2Table(r, 0.8, 0.55, -0.28, -2.4, "#8a5f3d", 0.55); void st; // meja kecil di samping Dontol
  d2LampHang(r, 0.55, -2.05, 2.75, "#a8725a", true, 0.85); // lampu teras masuk frame di atas mereka: sumber cahaya malam TERLIHAT (temuan 5, bulb px 640,89)
  d2LightPool(r, 0.55, 0.02, -2.35, 1.6);
  d2Fence(r, -8.5, -2.7, 1.9); d2Fence(r, 2.7, 8.5, 1.9);
  const dontol: CharSpec = { who: "Dontol", x: 0.42, z: -2.5, mode: "sit", expr: "pensive", facing: 1, headTilt: 8 };
  holdBook(r, dontol, 425, "Catatan", ["besok bicara..."], true, "besok", ["bicara..."]);
  if (!antar) {
    d2TeaGlass(r, -0.32, 0.56, -2.38); // teh terparkir di meja kecil samping Dontol
    chars(r, cam, "night", [
      dontol,
      { who: "BuLastri", x: 1.32, z: -2.5, mode: "sit", expr: "touched", facing: -1, handL: [-80, 385] },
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
  if (step === 0) { // ambil: pulpen sejak awal di atas buku tertutup, tangan menggenggamnya
    d2Book(r, 0.85, 0.78, -1.08, -0.1, 0.05, { ...BOOK_SMALL, title: "Catatan", lines: [] });
    dontol.handR = [45, 398];
    penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.7, 0);
    dontol.handL = [-70, 385]; // tangan lain di sampul buku di meja
  } else if (step === 1) { // pakai: buku terbuka, ujung pulpen kontak halaman menulis "Jumat ini"
    d2Book(r, 0.85, 0.78, -1.08, -0.1, 2.72, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["Jumat ini"], leftTitle: "Senin", leftLines: ["380?"] });
    dontol.handR = [55, 395];
    penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.95);
    dontol.handL = [-80, 385];
  } else { // parkir: buku tertutup, pulpen di atas sampul, tangan lepas di meja
    d2Book(r, 0.85, 0.78, -1.08, -0.1, 0.04, { ...BOOK_SMALL, title: "Catatan", lines: [] });
    d2Pen(r, 0.98, 0.83, -1.02, 0.9, "#2a3a8c", "pulpen-dontol"); // pulpen parkir di atas buku
    dontol.handR = [120, 385];
    dontol.handL = [-80, 385];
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
    nadia.handL = [-185, 465];
    nadia.handR = [-50, 388];
    d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
  } else if (step === 1) { // pakai: pulpen tergenggam menunjuk baris AGN-SKM-02
    nadia.handL = [-185, 405]; // ujung pulpen di baris AGN-SKM-02, 380 paket
    penAt(r, HW(nadia, nadia.handL), "#7b5ac9", "pulpen-nadia", -0.35, 0.02);
    nadia.handR = [-40, 385];
  } else { // parkir: laptop tetap terbuka, pulpen kembali di meja, tangan di keyboard
    d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
    nadia.handL = [-140, 390];
    nadia.handR = [-50, 385];
  }
  const dontol: CharSpec = { who: "Dontol", x: step === 2 ? 0.85 : 0.42, z: -1.2, expr: "pensive", facing: -1, headTilt: 5,
    ...(step === 2 ? { side: true, sideMode: "march" as const, phase: 0.22 } : {}) };
  if (step !== 2) holdBook(r, dontol, 448, "Catatan", ["430 + 380"]);
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setCatatanStep = (r: G, cam: V3, step: 0 | 1 | 2 | 3) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 9, 7.5, 3.1, undefined, "#7a8c62");
  d2Window(r, -2.5, 1.95, -3.63, 2.2, 1.4, "#2a3a66");
  d2LampHang(r, 0.4, -0.55, 3.1, "#a8725a", true, 0.85); // sumber cahaya lampu terlihat di meja makan
  d2Table(r, 3.0, 1.15, 0.55, -0.65, "#a8724a");
  d2Chair(r, 0.35, -1.55, 0, "#7a8c62"); d2Chair(r, 1.25, -1.55, 0, "#7a8c62");
  d2PlateSet(r, 0.35, 0.78, -0.88); d2PlateSet(r, 1.3, 0.78, -0.88);
  d2FoodCenter(r, -0.45, 0.78, -0.28); d2LightPool(r, 0.6, 0.79, -0.8, 1.3);
  const dimas: CharSpec = { who: "Dimas", x: 0.35, z: -1.48, mode: "sit", expr: step === 1 || step === 3 ? "smile" : "neutral", facing: 1 };
  if (step === 0) d2Book(r, 0.78, 0.78, -1.14, 0.1, 0.05, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] });
  else if (step === 1) d2Book(r, 0.78, 0.78, -1.14, 0.1, 2.72, { // halaman DEPAN dulu: kode lama 01 (still 14)
    ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["Sep-2 November", "total 430 paket"],
  });
  else if (step === 3) d2Book(r, 0.78, 0.78, -1.14, 0.1, 2.72, { // still 68 BUKAN duplikat 14: kamera lebih dekat/miring,
    // halaman kode baru 02 + catatan pindah UTUH terbaca di meja makan (temuan 4)
    ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-02",
    lines: ["Pindah ke sebelah", "balai desa, 3 November", "3-30 November", "total 380 paket"],
  });
  else d2Book(r, 0.78, 0.78, -1.14, 0.1, 0.04, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] }); // kembali di samping piring
  if (step === 0) { dimas.handR = handTo(cam, dimas, [0.95, 0.85, -1.1]); dimas.handL = handTo(cam, dimas, [0.62, 0.85, -1.1]); } // dua tangan mengambil buku di meja
  else if (step === 1) { dimas.handR = handTo(cam, dimas, [1.02, 0.86, -1.28]); dimas.handL = handTo(cam, dimas, [0.55, 0.86, -1.28]); } // menahan dua halaman terbuka
  else if (step === 3) { dimas.handR = handTo(cam, dimas, [1.04, 0.94, -1.32]); dimas.handL = handTo(cam, dimas, [0.55, 0.86, -1.28]); } // tangan MEMBALIK sudut halaman 02
  else { dimas.handR = [70, 405]; spoonAt(r, HW(dimas, dimas.handR)); dimas.handL = [-70, 382]; } // kembali makan, sendok kontak piring
  const dontol: CharSpec = { who: "Dontol", x: 1.3, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 7 };
  if (step === 3) { // Dontol mencatat kode di buku kecilnya di meja (beda dari sendok di 14)
    d2Book(r, 1.32, 0.78, -0.92, -0.08, 2.72, { ...BOOK_SMALL, title: "Catatan", lines: ["AGN-SKM-02"], leftTitle: "kode lama?", leftLines: ["01 = 430"] });
    dontol.handR = handTo(cam, dontol, [1.38, 0.86, -0.95]);
    penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.95); // ujung pulpen kontak halaman buku kecil
    dontol.handL = handTo(cam, dontol, [1.18, 0.84, -0.95]);
  } else {
    dontol.handL = [-110, 390]; dontol.handR = [60, 405];
    spoonAt(r, HW(dontol, dontol.handR)); // sendok Dontol berhenti di atas piring
  }
  chars(r, cam, "interiorLamp", [dimas, dontol]);
};
const setLabelStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  agenShell(r);
  // Rangkaian Beat 5 (temuan 2): 16 Dimas mengambil label dari tumpukan dekat
  // rak, 17 tangan Dimas MENEMPEL label ke muka paket baju warga pemilik yang
  // memegang paketnya, 18 label tertempel + karung beras sudah BERGESER ke
  // sisi rak (kiri) dengan tangan Dimas di karung + warga mengangkat paket
  // berlabelnya. Warga pemilik hadir di ketiga langkah, Dimas tidak tertutup.
  d2LabelStack(r, -1.25, 0.92, -1.25);
  const dimas: CharSpec = { who: "Dimas", x: step === 0 ? -0.85 : step === 1 ? -0.25 : -1.55, z: -1.95, expr: step === 2 ? "smile" : "neutral", facing: 1 }; // Dimas berjalan di belakang counter mengikuti item yang ditangani
  const owner: CharSpec = { who: "extra:2", x: 0.85, z: -0.45, expr: "smile", facing: -1 };
  // label di MUKA DEPAN paket menghadap kamera: rx 1,42
  if (step === 0) { // ambil: label terangkat dari tumpukan, nempel tangan Dimas, teks terbaca
    d2Sack(r, -1.55, 0.92, -1.1, 0.45, "#e8dcc2", "karung-beras-warga"); // beras masih di depan counter
    d2ClothesPackage(r, 0.25, 0.92, -1.2, 0.08);
    dimas.handL = handTo(cam, dimas, [-1.18, 1.18, -1.2]); // tangan menggenggam label yang diambil
    const [lx, ly, lz] = HW(dimas, dimas.handL);
    d2SingleLabel(r, lx, ly - 0.04, lz + 0.1, 0, 1.35);
    dimas.handR = handTo(cam, dimas, [-0.35, 1.0, -1.2]);
  } else if (step === 1) { // pakai: tangan Dimas menekan label ke muka paket baju warga
    d2Sack(r, -1.8, 0.92, -1.2, 0.45, "#e8dcc2", "karung-beras-warga"); // beras mulai bergeser ke sisi rak
    d2ClothesPackage(r, 0.25, 0.95, -1.2, 0.08); // paket terangkat sedikit dipegang pemiliknya
    d2SingleLabel(r, 0.25, 1.13, -0.99, 0, 1.42);
    dimas.handR = handTo(cam, dimas, [0.18, 1.2, -0.99]); // tangan tepat menekan tepi atas label
    dimas.handL = handTo(cam, dimas, [-0.55, 1.0, -1.2]);
  } else { // selesai: label tertempel, beras di sisi rak, warga mengangkat paketnya
    d2Sack(r, -2.05, 0.92, -1.35, 0.45, "#e8dcc2", "karung-beras-warga"); // beras BERGESER ke sisi rak paket
    d2ClothesPackage(r, 0.35, 1.0, -1.15, -0.06); // paket berlabel terangkat di tangan pemiliknya
    d2SingleLabel(r, 0.35, 1.18, -0.94, 0, 1.42);
    dimas.handL = handTo(cam, dimas, [-1.92, 1.22, -1.35]); // tangan Dimas di karung beras yang baru digeser ke rak
    dimas.handR = handTo(cam, dimas, [-1.35, 1.02, -1.3]);
  }
  // warga pemilik paket baju: dua tangan di sisi paketnya di semua langkah
  const pkgX = step === 2 ? 0.35 : 0.25, pkgY = step === 0 ? 1.12 : step === 1 ? 1.15 : 1.2;
  owner.handL = handTo(cam, owner, [pkgX + 0.26, pkgY, -1.1]);
  owner.handR = handTo(cam, owner, [pkgX + 0.05, pkgY - 0.14, -1.0]);
  chars(r, cam, "interiorSenja", [dimas, owner]);
};
const setMotorStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Ground(r, "kampung");
  d2House(r, 0.4, -4.8, { winPane: "#ffd9a0" });
  d2Tree(r, -6.2, -2.2, 1.0); d2Tree(r, 6.6, -1.7, 0.88);
  d2Fence(r, -8.5, -3.0, 2.1); d2Fence(r, 3.0, 8.5, 2.1);
  if (step === 0) { // ambil: helm biru di dua tangan, rim+visor+tali terbaca, motor parkir standar turun
    d2Motor(r, -0.95, -0.85, 0.25, { lean: 0.1 });
    const dontol: CharSpec = { who: "Dontol", x: 0.62, z: -0.95, expr: "neutral", facing: -1, handL: [-88, 452], handR: [88, 452] };
    const [hx, hy, hz] = HW(dontol, [0, 458]);
    const helm = d2Helmet(r, hx, hy - 0.03, hz + 0.04, 0.25); // dua tangan di rim bawah helm
    helm.rotation.x = 0.35; // lubang helm + visor menghadap kamera: terbaca helm
    chars(r, cam, "golden", [dontol]);
  } else if (step === 1) { // pakai: kaki di pijakan sisi kamera, standar NAIK, tangan di grip stang
    d2Motor(r, -0.5, -0.85, 0, { lean: 0, standUp: true });
    const dontol: CharSpec = { who: "Dontol", x: -0.68, z: -0.6, expr: "smile", side: true, sideMode: "ride", sidePose: 1, hand: [540, 520] };
    d2Helmet(r, -0.6, 1.42, -0.58, Math.PI / 2); // rim di garis mata, kubah di atas kepala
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
  d2Bench(r, 1.95, -2.55, 0, 1.7, 0.42);
  d2Table(r, 0.85, 0.6, 1.15, -2.35, "#8a5f3d", 0.55); // meja kecil asal buku, kini kosong sesudah diambil Pak Darma
  // Beat 2 (temuan 1): Pak Darma menyerahkan buku dengan kontak tangan di
  // tepi atas sampul, Dontol kecil MENERIMA DUA TANGAN di sudut bawah buku
  // setinggi dada (bukan satu tangan terangkat shock), pensil pendek kuning
  // TERJEPIT melintang di muka sampul di atas judul.
  const darma: CharSpec = { who: "PakDarma", x: -0.05, z: -1.5, expr: "smile", facing: 1 };
  const kid: CharSpec = { who: "DontolKid", x: 0.48, z: -1.35, expr: "touched", facing: -1, headTilt: 5 };
  kid.handL = [-52, 300]; kid.handR = [52, 300]; // dua tangan di sudut bawah buku (0,49 m)
  const [bx, by, bz] = HW(kid, [0, 382]); // pusat buku 0,62 m di dada anak, wajah bebas
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title: "Catatan", lines: [], open: false });
  bk.rotation.y = handYaw(kid.x, kid.z);
  const pencil = d2Pencil(r, bx, by + 0.075, bz + 0.045, 0); pencil.rotation.z = 0.08; // pensil terjepit di sampul, di depan muka buku
  darma.handR = handTo(cam, darma, [bx - 0.07, by + 0.11, bz]); // tangan Pak Darma kontak tepi atas sampul saat menyerahkan
  darma.handL = [-95, 300];
  chars(r, cam, "golden", [
    darma, kid,
    { who: "BuLastri", x: 1.95, z: -2.32, mode: "sit", expr: "smile", facing: -1 },
    ...anakPagar(),
  ]);
};
const setPonsel = (r: G, cam: V3, close = false) => {
  nadiaShell(r);
  d2Laptop(r, -1.08, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const dontol: CharSpec = { who: "Dontol", x: 0.42, z: -1.15, expr: "shock", facing: -1 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [118, 452];
  phoneAt(r, HW(dontol, dontol.handR), handYaw(dontol.x, dontol.z)); // ponsel di tangan, buku tetap jelas di tangan lain
  d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia"); // pulpen parkir, kontinuitas
  const nadia: CharSpec = { who: "Nadia", x: -0.35, z: -1.55, mode: "sit", expr: "neutral", facing: 1, tilt: close ? 7 : 5, handR: [130, 398], handL: [-110, 388] }; // condong ikut membaca dari samping
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setTepukBahu = (r: G, cam: V3) => {
  rapatShell(r, "810");
  d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka");
  d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const raka: CharSpec = { who: "Raka", x: 1.12, z: -1.7, expr: "smile", facing: 1 };
  raka.handR = [195, 525]; // tangan tepat di bahu kiri Dontol (y~1,19 m), bukan wajah
  raka.handL = [-80, 420];
  penAt(r, HW(raka, raka.handL), "#b03a2e", "pulpen-raka", -0.55, 0);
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
  // warga penanya di SAMPING papan tarif, jari menunjuk tepi papan, kaki
  // melangkah berbalik PULANG tanpa paket (temuan 2)
  const warga: CharSpec = { who: "extra:3", x: 2.95, z: -2.95, expr: "neutral", facing: -1, mode: "stroll", phase: 0.22 };
  warga.handR = handTo(cam, warga, [3.38, 1.62, -3.8]); // ujung jari di tepi kiri papan tarif, teks bebas
  warga.handL = [-85, 380]; // tangan lain kosong: pulang tanpa membawa paket
  chars(r, cam, "interiorSenja", [
    { who: "Dimas", x: -0.35, z: -2.15, expr: "smile", facing: 1, handR: [90, 470] },
    { who: "extra:1", x: -1.85, z: -0.4, expr: "neutral", facing: 1, handR: handTo(cam, { who: "extra:1", x: -1.85, z: -0.4 }, [-1.02, 1.1, -1.08]) }, // tangan di karung berasnya
    { who: "extra:2", x: 0.75, z: -0.42, expr: "smile", facing: -1, handL: handTo(cam, { who: "extra:2", x: 0.75, z: -0.42 }, [0.58, 1.12, -1.1]) }, // pemilik paket baju memegang paketnya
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
  d2Motor(r, -0.5, -0.95, 0, { lean: 0, standUp: true }); // jalan: standar naik
  const dontol: CharSpec = { who: "Dontol", x: -0.68, z: -0.7, expr: "smile", side: true, sideMode: "ride", sidePose: 1, hand: [540, 520] };
  d2Helmet(r, -0.6, 1.42, -0.68, Math.PI / 2);
  chars(r, cam, "golden", [dontol]);
};
const setMasukKantor = (r: G, cam: V3) => {
  nadiaShell(r);
  d2Table(r, 1.8, 0.9, -3.1, -0.4, "#7a6a58");
  d2Chair(r, -3.1, -1.15, 0);
  d2Laptop(r, -1.08, 0.78, -0.95, 0, 0.75, LAPTOP_NADIA, "laptop-nadia"); // Nadia sedang membuka laptop
  d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
  const nadia: CharSpec = { who: "Nadia", x: -0.55, z: -1.6, mode: "sit", expr: "smile", facing: 1 };
  nadia.handL = [-185, 465]; nadia.handR = [-50, 388]; // tangan di tepi tutup laptop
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
  d2Pen(r, -2.02, 0.8, -0.5, 0.9, "#d92b2b", "pulpen-bu-sari"); // pulpen Bu Sari di tepi meja depannya
  d2Box(r, 0.42, 0.035, 0.3, -2.25, 0.8, -0.72, "#fdfaf0", 0.15); // berkas di depan Bu Sari
  d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka");
  d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  const dontol: CharSpec = { who: "Dontol", x: -0.2, z: -2.75, expr: "smile", facing: 0 };
  holdBook(r, dontol, 448, "Catatan", ["sebulan kemudian"]);
  chars(r, cam, "interiorDay", [
    { who: "BuSari", x: -2.55, z: -0.7, mode: "sit", expr: "smile", facing: 1, handR: [195, 392] },
    { who: "Raka", x: -1.35, z: -1.48, mode: "sit", expr: "neutral", facing: 1, handL: [-70, 388], handR: [70, 388] },
    { who: "Nadia", x: 0.62, z: -1.48, mode: "sit", expr: "smile", facing: -1, handL: [-70, 390] },
    { who: "extra:1", x: 1.35, z: -1.48, mode: "sit", expr: "neutral", facing: -1 },
    dontol,
  ]);
};
const setKeluarRuangan = (r: G, cam: V3) => {
  rapatShell(r, "blank");
  const dontol: CharSpec = { who: "Dontol", x: 0.55, z: -0.9, expr: "smile", facing: 1, side: true, sideMode: "march", phase: 0.22 };
  pocketAt(r, { who: "Dontol", x: 0.55, z: -0.9 }, [58, 440], "buku"); // buku+pulpen masuk saku dada sambil keluar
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
  if (mode === "380") {
    const raka: CharSpec = { who: "Raka", x: -2.05, z: -3.05, expr: "grin", facing: 1 };
    raka.handR = [215, 665]; // pulpen merah tergenggam menunjuk batang 380
    penAt(r, HW(raka, raka.handR), "#b03a2e", "pulpen-raka", 0.55, -0.06);
    chars(r, cam, "interiorDay", [raka]);
  } else {
    // momen skrip Beat 6: Dontol berdiri memegang buku, Nadia duduk laptop terbuka,
    // label gabungan 810 utuh di layar (bukan Raka mempresentasikan 810)
    d2Laptop(r, 0.14, 0.78, -0.8, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
    const nadia: CharSpec = { who: "Nadia", x: 0.62, z: -1.48, mode: "sit", expr: "smile", facing: -1, handL: [-150, 388], handR: [-60, 382] };
    const dontol: CharSpec = { who: "Dontol", x: 1.75, z: -1.55, expr: "touched", facing: -1 };
    holdBook(r, dontol, 448, "Catatan", ["810 paket"]);
    chars(r, cam, "interiorDay", [nadia, dontol]);
  }
};
const setPulpenSari = (r: G, cam: V3) => {
  rapatShell(r, "380");
  const sari: CharSpec = { who: "BuSari", x: -2.45, z: -0.95, mode: "sit", expr: "neutral", facing: 1 };
  sari.handR = [165, 428]; // tangan terangkat, pulpen merah curam ujungnya kontak meja (ketuk)
  const [px, py, pz] = HW(sari, sari.handR);
  penAt(r, [px, py, pz], "#d92b2b", "pulpen-bu-sari", -1.25, 0.05);
  void px; void py; void pz; // cincin merah DIHAPUS (temuan 6): ketuk terbaca dari kontak ujung pulpen-meja saja, tanpa efek grafis
  sari.handL = [-70, 382];
  chars(r, cam, "interiorDay", [
    sari,
    { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "nervous", facing: 1 },
  ]);
};
const setLaptopRakaBuka = (r: G, cam: V3) => {
  rapatShell(r, "810");
  d2Laptop(r, -1.25, 0.78, -0.85, 0, 1.1, ["Agen Sukamaju - AGN-SKM-02|September-November: 380 paket"], "laptop-raka");
  const raka: CharSpec = { who: "Raka", x: -1.35, z: -1.48, mode: "sit", expr: "nervous", facing: -1 };
  raka.handR = [110, 478]; // tangan di tepi tutup laptop yang dibuka sebentar (Beat 6)
  raka.handL = [-95, 405];
  penAt(r, HW(raka, raka.handL), "#b03a2e", "pulpen-raka", -0.55, 0);
  chars(r, cam, "interiorDay", [raka]);
};
const setKarungHitung = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 6; i++) d2Sack(r, -3.1 + i * 0.8, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 3.0, -2.55, 0, 1.7, 0.42);
  d2Table(r, 0.85, 0.6, 1.85, -2.2, "#8a5f3d", 0.55);
  d2Book(r, 1.68, 0.56, -2.24, 0.15, 0.05, { ...BOOK_SMALL, title: "Catatan", lines: [] }); // buku+pensil di meja sejak awal
  d2Pencil(r, 2.05, 0.57, -2.08, 0.7);
  const kid: CharSpec = { who: "DontolKid", x: -0.25, z: -0.25, expr: "pensive", facing: -1, headTilt: 6 };
  kid.handL = [-235, 515]; // jari menunjuk karung tertentu yang sedang dihitung
  kid.handR = [150, 430]; // tangan lain ke arah karung terakhir
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: 0.95, z: -0.7, expr: "smile", facing: -1, handR: [120, 372] }, // tepuk kontak karung terakhir
    { who: "BuLastri", x: 3.0, z: -2.32, mode: "sit", expr: "smile", facing: -1 },
    ...anakPagar(),
  ]);
};
const setAgenGeser = (r: G, cam: V3) => {
  agenShell(r);
  // jalur geser terbukti 005 -> 051 -> 052: karung beras sudah di sisi rak,
  // paket baju berlabel dipegang warga pemiliknya, buku catatan sedang
  // digeser Dimas dari belakang meja ke tengah (tangan di sampul).
  d2LabelStack(r, -1.55, 0.92, -1.25);
  d2Sack(r, -2.05, 0.92, -1.4, 0.45, "#e8dcc2", "karung-beras-warga"); // karung sudah digeser ke sisi rak
  d2ClothesPackage(r, -0.75, 0.95, -1.0, 0.08);
  d2SingleLabel(r, -0.75, 1.13, -0.79, 0, 1.42); // label tertempel di muka paket baju, teks ke kamera
  d2Package(r, 1.35, 0.92, -1.55, 0.12, 0.8, "SUKAMAJU", 3); // tumpukan paket asal buku di belakang meja
  const bk = d2Book(r, 0.45, 0.92, -1.32, -0.35, 0.04, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] });
  void bk; // buku di tengah jalur geser belakang -> tengah, miring searah geseran
  d2Laptop(r, 1.45, 0.92, -1.18, 0, 1.85, LAPTOP_NADIA, "laptop-nadia"); // laptop utuh di ujung meja
  const dimas: CharSpec = { who: "Dimas", x: -0.1, z: -1.98, expr: "smile", facing: 1 };
  dimas.handR = handTo(cam, dimas, [0.38, 1.0, -1.3]); // tangan mendorong sampul buku ke tengah meja
  dimas.handL = handTo(cam, dimas, [-0.45, 1.0, -1.3]); // tangan lain menahan counter di jalur geser buku
  const owner: CharSpec = { who: "extra:2", x: -1.0, z: -0.4, expr: "smile", facing: 1 };
  owner.handR = handTo(cam, owner, [-0.52, 1.12, -0.95]); // warga pemilik memegang paket bajunya
  owner.handL = handTo(cam, owner, [-0.98, 1.12, -0.95]);
  const nadia: CharSpec = { who: "Nadia", x: 1.35, z: -0.52, expr: "smile", facing: -1, handL: [-95, 432], handR: [95, 428] };
  const dontol: CharSpec = { who: "Dontol", x: 2.05, z: -0.48, expr: "pensive", facing: -1, headTilt: 5 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]); // Dontol hadir menyaksikan geseran
  dontol.handR = [-75, 485];
  penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.95);
  chars(r, cam, "interiorSenja", [dimas, owner, nadia, dontol]);
};
const setBukuAgenClose = (page: "01" | "02") => (r: G, cam: V3) => {
  agenShell(r);
  // SATU buku catatan agen terbuka di counter, halaman dibalik bergantian:
  // 69 halaman 01 dulu (total 430), 52 halaman 02 + catatan pindah UTUH
  // (total 380). Laptop pembanding UTUH di dalam frame (tidak terpotong tepi),
  // tangan Nadia MEMBALIK sudut halaman, pulpen Dontol ukuran wajar berkontak
  // halaman buku kecilnya di jarak normal (temuan 4: dulu pulpen ungu raksasa
  // foreground tanpa kontak + laptop terpotong + tangan membalik tak terlihat).
  d2Laptop(r, 0.05, 0.92, -1.18, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Book(r, 0.72, 0.92, -1.22, -0.06, 2.72, page === "01"
    ? { ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["Sep-2 November", "total 430 paket"] }
    : { ...BOOK_AGEN, title: "Agen Sukamaju\nAGN-SKM-02",
        lines: ["Pindah ke sebelah", "balai desa, 3 November", "3-30 November", "total 380 paket"] });
  const nadia: CharSpec = { who: "Nadia", x: 1.35, z: -0.85, expr: "smile", facing: -1 };
  nadia.handL = handTo(cam, nadia, [0.98, 1.0, -1.38]); // tangan membalik sudut atas halaman buku agen
  nadia.handR = handTo(cam, nadia, [0.95, 0.98, -1.05]); // tangan lain di tepi counter dekat buku
  const dontol: CharSpec = { who: "Dontol", x: -0.85, z: -0.85, expr: "pensive", facing: 1, headTilt: 5 };
  holdBook(r, dontol, 448, "Catatan", ["AGN-SKM-01", "430 paket"], true, "AGN-SKM-02", ["380 paket"]); // buku kecil terbuka di samping Nadia
  dontol.handR = [38, 478]; // pulpen menulis di halaman kanan buku kecilnya, ukuran wajar
  penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.95);
  const dimas: CharSpec = { who: "Dimas", x: -0.35, z: -2.0, expr: "smile", facing: 1 };
  dimas.handR = handTo(cam, dimas, [0.05, 1.0, -1.35]); // Dimas di belakang counter menyaksikan pencocokan
  dimas.handL = [-95, 440];
  chars(r, cam, "interiorSenja", [dimas, nadia, dontol]);
};

// ---------- cek ekspresi / pose-view tiap karakter + skala ----------
const EXPRS: Expr[] = ["neutral", "smile", "sad", "nervous", "shock", "angry", "touched", "pensive"];
const setEkspresi = (who: string) => (r: G, cam: V3) => {
  d2Room(r, "#f2e2c4", "#a8896a", 10, 8, 3.15, undefined, "#5a7a72");
  d2Window(r, -4.88, 2.0, -1.4, 2.6, 1.5, "#cfeaf8", Math.PI / 2);
  d2Window(r, 4.88, 2.0, -1.4, 2.6, 1.5, "#cfeaf8", -Math.PI / 2);
  d2WallDecor(r, 0, 2.45, -3.9, "#5a7a72"); d2LampHang(r, 0, 0.4, 3.15, "#2e6b7a", true); d2LightPool(r, 0, 0.01, -1.1, 2.4);
  lightPatch(r, -2.4, 0.01, -0.6, 3.4, 1.8, 0.4);
  d2ShelfBooks(r, -4.55, -2.2, Math.PI / 2, 1.8, 2.1); d2Plant(r, 4.3, -3.2, 1.0); d2Plant(r, -4.3, 1.4, 0.85);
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
  d2Bench(r, -0.9, -1.88, 0, 1.5, who === "DontolKid" ? 0.34 : 0.42); // duduk kaki menapak tanah/pijakan
  d2Fence(r, -5.5, 5.5, -3.4); // pagar latar jauh, tidak di depan kaki
  d2Plant(r, -3.6, -0.4, 0.8); d2Plant(r, 3.7, -0.5, 0.75);
  d2Sack(r, 2.45, 0, -1.5, 0.95); // target menunjuk di tanah, tangan jauh di atasnya (tidak menyentuh)
  const xs = [-2.6, -1.75, -0.9, -0.05, 0.8, 1.65, 2.78];
  const pointer: CharSpec = { who, x: xs[5], z: -1.5, expr: "neutral", facing: 1, pose: "point" }; // lengan lurus + jari
  chars(r, cam, "golden", [
    { who, x: xs[0], z: -1.5, expr: "neutral" },
    { who, x: xs[1], z: -1.5, expr: "smile", side: true, sideMode: "march", phase: 0.22 },
    { who, x: xs[2], z: -1.62, mode: "sit", expr: "smile" }, // kaki menapak tanah/pijakan di depan bangku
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
  d2House(r, -3.4, -7.2, { winPane: "#ffd9a0" }); // latar jauh, tidak menggelembungkan pintu
  d2Tree(r, -7.2, -2.6, 1.0); d2Tree(r, 7.4, -2.2, 0.88);
  d2Fence(r, -5.5, 5.5, -3.6); // pagar jauh di belakang barisan, tidak di depan kaki
  // pintu 2,1 m SEBIDANG: alas pintu & sole tokoh sama-sama di z=-1,75 tanah sama,
  // tanpa dinding penopang lebih tinggi dari daun (Gate3-v4 bbox terukur 2,42 m)
  d2Door(r, 3.35, -1.75, 0, "#5e7a4a");
  // penggaris tinggi sebidang di samping pintu: tanda 0 / 1 m / 2,1 m
  d2Box(r, 0.07, 2.1, 0.07, 4.05, 1.05, -1.75, "#b03a2e");
  for (const [yy, lab] of [[0.02, "0"], [1.0, "1 m"], [2.1, "2,1 m"]] as const) {
    d2Box(r, 0.3, 0.045, 0.07, 4.05, yy, -1.75, "#b03a2e");
    const tex = d2Canvas(256, 96, (g) => { g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 256, 96);
      g.fillStyle = "#b03a2e"; g.font = "700 52px sans-serif"; g.textAlign = "center"; g.fillText(lab, 128, 66); });
    d2Face(r, 0.42, 0.16, tex, 4.38, yy + 0.1, -1.72);
  }
  const row: [string, string][] = [
    ["Dontol", "Dontol"], ["DontolKid", "Dontol kecil"], ["Raka", "Raka"], ["BuSari", "Bu Sari"],
    ["PakDarma", "Pak Darma"], ["BuLastri", "Bu Lastri"], ["Dimas", "Dimas"], ["Nadia", "Nadia"],
  ];
  // label persis kunci Tahap 2a (temuan 7): adult 1,68 / stout 1,66 / kid 0,96
  const meta: Record<string, string> = { Dontol: "adult 1,68", DontolKid: "kid 0,96", Raka: "adult 1,68", BuSari: "adult 1,68",
    PakDarma: "stout 1,66", BuLastri: "stout 1,66", Dimas: "adult 1,68", Nadia: "adult 1,68" };
  chars(r, cam, "golden", row.map(([who], i) => ({ who, x: -3.15 + i * 0.82, z: -1.75, expr: "neutral" as Expr })));
  row.forEach(([who, label], i) => labelPlaque(r, `${label} ${meta[who]}`, -3.15 + i * 0.82, -0.95));
  labelPlaque(r, "pintu 2,1 m", 3.35, -0.95);
};
/** referensi preset day per tokoh: lineup outdoor siang (pembanding luma Tahap 3a) */
const setReferensiDay = (r: G, cam: V3) => {
  // Gate3-v5 colour day: langit tidak cyan datar (awan berlapis), tanah tidak
  // pucat (rumput depan + semak/bunga), pagar kayu tebal, bukit+pohon latar.
  d2Ground(r, "halaman");
  const cloud = (x: number, y: number, z: number, sc: number) => {
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.scale.setScalar(sc); r.add(grp);
    for (const [cx, cy, cr] of [[0, 0, 1.15], [-1.05, -0.14, 0.8], [1.05, -0.12, 0.85], [0.35, 0.34, 0.78], [-0.45, 0.28, 0.7]] as const) {
      const m = d2Sph(grp, cr, cx, cy, 0, "#ffffff", 0.52);
      m.material = new THREE.MeshBasicMaterial({ color: "#f6f9fd" }); m.layers.set(NOINK); m.castShadow = false;
      const sh = d2Sph(grp, cr * 0.92, cx, cy - cr * 0.3, -0.05, "#c9d8ee", 0.4);
      sh.material = new THREE.MeshBasicMaterial({ color: "#c9d8ee" }); sh.layers.set(NOINK); sh.castShadow = false;
    }
  };
  cloud(-6.5, 5.6, -17, 1.25); cloud(2.5, 6.6, -19, 1.5); cloud(8.5, 5.1, -16, 1.05); cloud(-1.5, 7.6, -22, 1.7);
  for (const [hx, hz, hr, hc] of [[-11, -15, 6.5, "#5d9a4e"], [10.5, -16, 7.5, "#6aab54"], [0, -20, 9, "#7ab648"]] as const) {
    const hill = d2Sph(r, hr, hx, -hr * 0.62, hz, hc, 0.62); hill.castShadow = false; // bukit latar
  }
  d2House(r, -4.2, -8.5, { winPane: "#cfeaf8", wall: "#f7e3b8", roof: "#b85a44" });
  d2Tree(r, -7.6, -3.2, 1.0); d2Tree(r, 7.8, -2.8, 0.88);
  d2Tree(r, -5.6, -5.6, 0.92); d2Tree(r, 5.9, -5.9, 0.85); d2Tree(r, -5.3, 0.9, 1.12); // pohon bingkai fg kiri
  d2Plant(r, 4.95, 0.75, 1.35); // semak fg kanan
  // pagar kayu tebal di belakang barisan (tiang+rel nyata, bukan garis tipis)
  for (let x = -5.6; x <= 5.61; x += 0.7) d2Cyl(r, 0.065, 0.075, 1.18, x, 0.59, -3.8, "#8a5f3d", 10);
  for (const ry of [1.08, 0.58]) { const rail = d2Cyl(r, 0.05, 0.05, 11.4, 0, ry, -3.8, "#a8724a", 10); rail.rotation.z = Math.PI / 2; }
  for (let i = 0; i < 14; i++) { // semak + bunga sepanjang pagar
    const bx = -5.2 + i * 0.8;
    d2Plant(r, bx, -3.35, 0.55 + (i % 3) * 0.12);
    d2Sph(r, 0.055, bx + 0.18, 0.42, -3.2, ["#e86a8a", "#f2c230", "#ffffff"][i % 3], 0.8);
  }
  const grassFg = d2Box(r, 17, 0.03, 2.6, 0, 0.015, 3.6, "#5da244"); grassFg.castShadow = false; // rumput foreground
  for (let i = 0; i < 22; i++)
    d2Sph(r, 0.05, -7.5 + i * 0.72, 0.07, 2.9 + (i % 4) * 0.42, ["#f2c230", "#e86a8a", "#ffffff", "#b48ce8"][i % 4], 0.75);
  const row: [string, string][] = [
    ["Dontol", "Dontol"], ["DontolKid", "Dontol kecil"], ["Raka", "Raka"], ["BuSari", "Bu Sari"],
    ["PakDarma", "Pak Darma"], ["BuLastri", "Bu Lastri"], ["Dimas", "Dimas"], ["Nadia", "Nadia"],
  ];
  chars(r, cam, "day", row.map(([who], i) => ({ who, x: -3.15 + i * 0.82, z: -1.75, expr: "neutral" as Expr })));
  row.forEach(([, label], i) => labelPlaque(r, label, -3.15 + i * 0.82, -0.95));
  labelPlaque(r, "referensi day", 3.35, -0.95);
};
/** buku/ponsel masuk saku: item separuh masuk saku dada, tangan menekan masuk,
 *  kontak terlihat penuh tanpa slab partisi (temuan 3) */
const setSaku = (item: "buku" | "ponsel") => (r: G, cam: V3) => {
  nadiaShell(r);
  const dontol: CharSpec = { who: "Dontol", x: 0.35, z: -1.15, expr: "neutral", facing: -1 };
  if (item === "buku") {
    dontol.handR = [58, 505]; // tangan menekan tepi atas buku+pulpen masuk saku dada
    dontol.handL = [-95, 430];
    pocketAt(r, dontol, [58, 440], "buku");
  } else {
    holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]); // buku tetap tergenggam di tangan kiri
    dontol.handR = [58, 500]; // tangan menekan ponsel masuk saku dada
    pocketAt(r, dontol, [58, 440], "ponsel");
  }
  const nadia: CharSpec = { who: "Nadia", x: -0.55, z: -1.6, mode: "sit", expr: "smile", facing: 1, handL: [-140, 390], handR: [-50, 385] };
  d2Laptop(r, -1.08, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
/** flashback: Dontol kecil MENULIS di buku yang DIPEGANG di tangannya,
 *  ujung pensil kontak halaman (temuan 1: dulu pensil menempel pipi/mulut
 *  dan buku tidak ada di tangan) */
const setPensilTulis = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 5; i++) d2Sack(r, -3.4 + i * 0.8, 0, -1.1, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 2.0, -2.55, 0, 1.7, 0.42);
  d2Table(r, 0.85, 0.6, 1.15, -2.35, "#8a5f3d", 0.55); // meja kecil teras asal buku+pensil, kini kosong
  const kid: CharSpec = { who: "DontolKid", x: 0.75, z: -1.6, expr: "pensive", facing: -1, headTilt: 9 };
  kid.handL = [-98, 292]; // tangan kiri memegang sudut bawah buku terbuka di dada
  const [bx, by, bz] = HW(kid, [0, 360]); // pusat buku terbuka 0,58 m, wajah bebas di atasnya
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title: "Catatan", lines: ["karung"], open: true, rightTitle: "hari ini", rightLines: ["padi: 6"] });
  bk.rotation.y = handYaw(kid.x, kid.z);
  // pensil tergenggam tangan kanan, ujungnya tepat di halaman kanan buku
  const [tx, ty, tz] = HW(kid, [38, 352]); // titik ujung pensil di halaman
  const pencil = d2Pencil(r, tx - 0.046, ty + 0.065, tz + 0.035, 0);
  pencil.rotation.z = -0.95; // badan pensil naik ke tangan, ujung turun kontak halaman
  kid.handR = [14, 398]; // tangan kanan menggenggam badan pensil di atas halaman, jauh dari wajah
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: -0.35, z: -2.6, expr: "smile", facing: 1, handR: [120, 420] },
    { who: "BuLastri", x: 2.0, z: -2.32, mode: "sit", expr: "smile", facing: -1 },
  ]);
};

// ---------- urutan Gate3-v5: laptop Raka ditutup, buku+pulpen masuk saku, pulpen Bu Sari ----------
/** Beat 1 akhir rapat: Raka kembali ke kursinya, menutup laptopnya keras, parkir tertutup */
const setRakaTutupLaptop = (r: G, cam: V3, step: 0 | 1 | 2) => {
  rapatShell(r, "380");
  const lid = step === 0 ? 1.85 : step === 1 ? 0.72 : 0.03; // terbuka -> separuh tutup -> tertutup rata
  d2Laptop(r, -1.35, 0.78, -0.78, 0, lid, ["Agen Sukamaju - AGN-SKM-02|September-November: 380 paket"], "laptop-raka");
  const raka: CharSpec = { who: "Raka", x: -1.68, z: -1.52, expr: step === 2 ? "grin" : "neutral", facing: 1 };
  if (step === 0) raka.handR = [218, 482]; // tangan menggenggam tepi atas tutup laptop terbuka
  else if (step === 1) raka.handR = [205, 452]; // tangan menekan tutup yang separuh menutup
  else raka.handR = [192, 402]; // tangan rata di atas laptop tertutup (bunyi keras, parkir)
  penAt(r, HW(raka, [-95, 425]), "#b03a2e", "pulpen-raka", -0.55, 0);
  raka.handL = [-95, 425];
  const dontol: CharSpec = { who: "Dontol", x: 0.55, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 6 };
  holdBook(r, dontol, 438, "Catatan", ["Jumat ini"]);
  chars(r, cam, "interiorDay", [
    raka, dontol,
    { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "neutral", facing: 1 },
  ]);
};
/** buku kecil + pulpen Dontol masuk saku kemeja: sebelum -> separuh -> di dalam */
const setSakuUrutan = (r: G, cam: V3, step: 0 | 1 | 2) => {
  nadiaShell(r);
  d2Laptop(r, -1.08, 0.78, -0.95, 0, 1.85, LAPTOP_NADIA, "laptop-nadia");
  d2Pen(r, -0.72, 0.8, -0.72, 0.8, "#7b5ac9", "pulpen-nadia");
  const dontol: CharSpec = { who: "Dontol", x: 0.35, z: -1.15, expr: step === 2 ? "smile" : "neutral", facing: -1,
    ...(step === 2 ? { side: true, sideMode: "march" as const, phase: 0.22 } : {}) };
  if (step === 0) { // sebelum: buku di tangan kiri, pulpen di tangan kanan setinggi pinggang, saku kosong terbaca
    pocketAt(r, dontol, [58, 440], "kosong");
    holdBookOne(r, dontol, -1, 452, "Catatan", ["Jumat ini"]);
    dontol.handR = [105, 438]; // pulpen tergenggam rendah di samping buku, TIDAK melayang di bahu (temuan 3)
    penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -1.1, 0.03);
  } else if (step === 1) { // separuh masuk: tangan menekan tepi atas buku+pulpen ke saku, kontak terlihat
    dontol.handR = [58, 505]; dontol.handL = [-95, 430];
    pocketAt(r, dontol, [58, 440], "buku");
  } else { // di dalam: tepi buku + klip pulpen menyembul di dada, tangan lepas, berjalan pergi
    pocketAt(r, dontol, [58, 440], "buku-dalam");
  }
  chars(r, cam, "interiorDay", [
    { who: "Nadia", x: -0.55, z: -1.6, mode: "sit", expr: "smile", facing: 1, handL: [-140, 390], handR: [-50, 385] },
    dontol,
  ]);
};
/** pulpen Bu Sari: diambil dari meja (0) -> ketuk (still pulpen-sari-ketuk) -> parkir kembali (1) */
const setSariPulpenStep = (r: G, cam: V3, step: 0 | 1) => {
  rapatShell(r, "380");
  const sari: CharSpec = { who: "BuSari", x: -2.45, z: -0.95, mode: "sit", expr: "neutral", facing: 1 };
  if (step === 0) { // ambil: pulpen masih di meja, tangan menggenggam badannya
    d2Pen(r, -2.02, 0.8, -0.5, 0.9, "#d92b2b", "pulpen-bu-sari");
    sari.handR = [192, 398];
  } else { // parkir: pulpen kembali tergeletak di meja, tangan lepas di sampingnya
    d2Pen(r, -2.02, 0.8, -0.5, 0.9, "#d92b2b", "pulpen-bu-sari");
    sari.handR = [120, 388];
  }
  sari.handL = [-70, 382];
  chars(r, cam, "interiorDay", [
    sari,
    { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "nervous", facing: 1 },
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
  "buku-agen-close": setBukuAgenClose("02"),
  "buku-agen-halaman-01": setBukuAgenClose("01"),
  "catatan-halaman-02": (r, c) => setCatatanStep(r, c, 3),
  "referensi-day": setReferensiDay,
  "buku-saku": setSaku("buku"),
  "ponsel-saku": setSaku("ponsel"),
  "pensil-tulis": setPensilTulis,
  "raka-laptop-ambil": (r, c) => setRakaTutupLaptop(r, c, 0),
  "raka-laptop-tutup": (r, c) => setRakaTutupLaptop(r, c, 1),
  "raka-laptop-parkir": (r, c) => setRakaTutupLaptop(r, c, 2),
  "saku-sebelum": (r, c) => setSakuUrutan(r, c, 0),
  "saku-masuk": (r, c) => setSakuUrutan(r, c, 1),
  "saku-sesudah": (r, c) => setSakuUrutan(r, c, 2),
  "sari-pulpen-ambil": (r, c) => setSariPulpenStep(r, c, 0),
  "sari-pulpen-parkir": (r, c) => setSariPulpenStep(r, c, 1),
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
      setHandCam(still.cam);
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
