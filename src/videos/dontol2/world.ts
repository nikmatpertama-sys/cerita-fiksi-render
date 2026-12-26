// Dontol2 world Gate 3 v9 (fix GATE3-v8 FAIL: day/lighting/textures/characters/depth + item/bukti/kontinuitas; total 76 frame). Riwayat v8: characters 6->>=7,
// preset/skor lain v7 utuh): kontak tangan proyeksi exact + lengan wajar,
// flashback hitung/serah, antrean+label agen, pulpen Nadia/Dontol/Bu Sari
// berkontak, piring Bu Lastri, laptop Raka + helm rendah, staging rapat.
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
  d2Package, d2PackageShelf, d2LabelStack, d2SingleLabel, d2TariffBoard, d2ClothesPackage, d2HandDot,
  d2ShelfBooks, d2Helmet, d2Motor, d2WallDecor, d2LightPool, d2ScreenTex,
} from "./build";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { placeChars, handWorld, handYaw, handCamPos, setHandCam, scaleOf, SU, CharSpec } from "./cast";
import { STILLS, stillAt, LightCond, V3, glide, contractStillAt, AnimationContractEvaluation, CONTRACT_ACTIONS, SCENE_RANGE_BY_VISUAL, MotionPrim } from "./story";
import { animSegAt, phraseAt, LOC, TRIGGERS, ENERGY, WALKS, HIDE, WalkActor } from "./anim";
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
// Gate3-v9 (fix GATE3-v8): cardShade PERSIS tabel turunan Tahap 3a skill
// (v8 menyimpang: golden/senja charGain 0,72 + tint oranye lebih kuat =
// wash oranye seragam, kulit antar-karakter menyempit; interiorDay 0,87,
// lampu 0,72, malam 0,60 = wajah di bawah rentang luma wajib).
// day/golden charGain 1 (CAS exact). charGain interior disesuaikan dari
// tabel skill (0,95/0,92/0,80) ke 0,87/0,81/0,64: model analitik shader
// cardShade + Neutral + kurva grade menunjukkan gain tabel mendarat di
// atas rentang luma wajib Tahap 3a (kurva grade mengompresi rasio);
// tint/charShade/charGrad/bodyGrad/sideTint persis tabel skill.
// Tabel luma turunan nilai ini: qc-v8/LUMA-CARDSHADE.md.
// Two-tone interior dipertegas (key hangat vs shade biru-ungu, terminator
// lebih tajam, lambert modelling naik) dan fog atmosferik diskalakan ke
// jarak scene (v8 fogNear 18-50 m = nol haze di semua still = depth rata).
export const PRESETS: Record<LightCond, Preset> = {
  day: { ...fromCAS("day", [7, 10, 7]), fogNear: 14, fogFar: 72 },
  golden: { ...fromCAS("golden", [-9, 3.5, 6]), fogNear: 16, fogFar: 84 },
  interiorSenja: { ...fromCAS("golden", [-8, 4, 7]), shadow: false,
    lit: [1.38, 0.84, 0.44], shade: [0.16, 0.17, 0.34], sat: 1.02, term: 0.1, lambert: 0.42,
    fogNear: 6, fogFar: 17 },
  interiorDay: {
    lit: [1.42, 1.38, 1.27], shade: [0.21, 0.23, 0.38], lift: [0.03, 0.04, 0.09],
    lambert: 0.45, sideK: 0.8, term: 0.12, sat: 1.07, bounce: [0, 0, 0],
    charTint: [0.96, 0.98, 1.0], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22,
    sideTint: [0.9, 0.91, 0.98], charGain: 0.87,
    sky: "#b8d0ec", fog: "#cfdce9", fogNear: 6, fogFar: 17,
    sunCol: "#eaf2ff", sunI: 2.0, sunPos: [-8, 5, 2], // key dari jendela kiri terlihat
    hemiSky: "#dcecff", hemiGround: "#b49a78", hemiI: 0.48,
    grade: "day", blobLight: "day", shadow: false,
    skyTop: "#3373cc", skyMid: "#6a9fe0", skyHor: "#b8d0ec", sunDisc: false,
  },
  interiorLamp: {
    lit: [1.46, 0.96, 0.55], shade: [0.13, 0.14, 0.3], lift: [0.03, 0.03, 0.08],
    lambert: 0.45, sideK: 0.78, term: 0.08, sat: 1.05, bounce: [0.04, 0.02, 0],
    charTint: [1.0, 0.84, 0.66], charShade: 0.85, charGrad: 0.09, bodyGrad: 0.24,
    sideTint: [0.87, 0.84, 0.96], charGain: 0.81,
    sky: "#2a3560", fog: "#38345c", fogNear: 5, fogFar: 15,
    sunCol: "#ffd9a0", sunI: 0.9, sunPos: [3, 6, 5], hemiSky: "#7a94c4", hemiGround: "#4a3e58", hemiI: 0.36,
    grade: "day", blobLight: "golden", shadow: false,
    skyTop: "#141e36", skyMid: "#2a3a66", skyHor: "#3a4a72", sunDisc: false,
  },
  night: {
    lit: [0.46, 0.54, 0.78], shade: [0.11, 0.13, 0.27], lift: [0.02, 0.03, 0.07],
    lambert: 0.42, sideK: 0.8, term: 0.14, sat: 1.0, bounce: [0, 0, 0],
    charTint: [0.82, 0.88, 1.0], charShade: 0.82, charGrad: 0.06, bodyGrad: 0.18,
    sideTint: [0.84, 0.86, 0.98], charGain: 0.64,
    sky: "#1e2a4a", fog: "#243254", fogNear: 8, fogFar: 30,
    sunCol: "#a8c4ee", sunI: 0.8, sunPos: [6, 9, 4], hemiSky: "#4a6496", hemiGround: "#242440", hemiI: 0.42,
    grade: "day", blobLight: "day", shadow: true,
    skyTop: "#0e1628", skyMid: "#1e2a4a", skyHor: "#3a4a72", sunDisc: false,
  },
};

const LAPTOP_NADIA = [
  "AGN-SKM-01|Sep-2 Nov: 430 paket",
  "AGN-SKM-02|3-30 Nov: 380 paket",
];
const PHONE_LINES = ["Raka:", "Agen tutup", "Jumat ini.", "Dontol, data", "terakhir", "dibereskan."]; // Gate3-v17 audit: baris <=12 char, font tidak menyusut, terbaca di framing rapat 4/23/46
const BOOK_SMALL = { w: 0.17, cover: "#8c5a2b", name: "buku-kecil-cokelat" };
// buku catatan BESAR w 0,27: halaman + catatan pindah terbaca di close-up (temuan 4)
const BOOK_AGEN = { w: 0.32, cover: "#2e6b9a", name: "buku-catatan-agen" };
type G = THREE.Group;
const chars = (r: G, cam: V3, light: LightCond, specs: CharSpec[]) =>
  placeChars(r, specs, new THREE.Vector3(...cam), PRESETS[light].blobLight);
/** target tangan [dx,tinggi] supaya titik tangan ink-dot di bidang kartu
 *  billboard TEPAT segaris ray kamera -> titik item (proyeksi exact, Gate3-v8):
 *  yaw kartu dihitung (handTo lama mengabaikannya + clamp dx 360 = lengan
 *  diagonal raksasa melintasi badan di 16-18/52/69). Clamp kini jangkauan
 *  lengan wajar; staging tokoh didekatkan ke itemnya supaya clamp tidak kena. */
const handTo = (cam: V3, sp: CharSpec, target: [number, number, number]): [number, number] => {
  const yaw = handYaw(sp.x, sp.z), sc = scaleOf(sp.who);
  const p0x = sp.x + Math.sin(yaw) * 0.05, p0z = sp.z + Math.cos(yaw) * 0.05;
  const dirx = Math.cos(yaw), dirz = -Math.sin(yaw);
  const bx = target[0] - cam[0], bz = target[2] - cam[2];
  const det = dirx * -bz - dirz * -bx || 1e-6;
  const rx = cam[0] - p0x, rz = cam[2] - p0z;
  const dxm = (rx * -bz - rz * -bx) / det;
  const t = (dirx * rz - dirz * rx) / det;
  const hy = cam[1] + t * (target[1] - cam[1]);
  const dx = Math.max(-235, Math.min(235, dxm / (SU * sc)));
  const hh = Math.max(200, Math.min(720, (hy - (sp.y ?? 0)) / (SU * sc)));
  return [dx, hh];
};
/** tangan pemegang pulpen supaya UJUNG pulpen (x lokal +0,083, grip dari
 *  pusat) tepat di titik target layar: kontak ujung-halaman/meja/baris kode */
const penTipHand = (cam: V3, sp: CharSpec, tip: [number, number, number], rz: number, grip = 0.03): [number, number] =>
  handTo(cam, sp, [tip[0] - Math.cos(rz) * (0.083 - grip), tip[1] - Math.sin(rz) * (0.083 - grip), tip[2]]);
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
  d2Box(r, 0.62, 0.14, 0.05, x, 0.07, z, "#7a4f33"); // rendah: kaki pose napak terbaca di belakang plakat (Gate3-v9)
  const f = d2Face(r, 0.58, 0.12, tex, x, 0.07, z + 0.03); f.rotation.x = -0.18;
};
/** buku kecil dipegang dua tangan: tangan di sudut bawah buku, buku di dada
 *  di bawah dagu (wajah tidak ketutup). centerH = tinggi pusat buku (satuan desain). */
const holdBook = (r: G, sp: CharSpec, centerH: number, title: string, lines: string[], open = true,
  rightTitle?: string, rightLines?: string[]) => {
  const half = open ? 74 : 40, bot = centerH - 56; // Gate3-v13: tangan di sudut bawah luar buku, teks halaman bebas
  sp.handL = [-half, bot]; sp.handR = [half, bot];
  const [bx, by, bz] = HW(sp, [0, centerH]);
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title, lines, open, rightTitle, rightLines });
  bk.rotation.y = handYaw(sp.x, sp.z); // muka buku ke kamera, tangan tetap di sudut bawah
  for (const hd of [sp.handL!, sp.handR!]) handDotAligned(r, sp, hd); // genggaman segaris lengan kartu di sudut bawah buku
  return bk;
};
/** satu tangan memegang buku kecil tertutup/terbuka di sisi badan */
const holdBookOne = (r: G, sp: CharSpec, side: -1 | 1, centerH: number, title: string, lines: string[]) => {
  const hd: [number, number] = [side * 124, centerH - 54]; // Gate3-v13: genggam sudut bawah sampul, angka/teks bebas
  if (side < 0) sp.handL = hd; else sp.handR = hd;
  const [bx, by, bz] = HW(sp, [side * 88, centerH]);
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title, lines, open: false });
  bk.rotation.y = handYaw(sp.x, sp.z);
  handDotAligned(r, sp, hd); // genggaman segaris lengan kartu di sudut buku
  return bk;
};
/** pulpen tergenggam DI titik tangan ink-dot: grip = posisi lokal pulpen yang
 *  dipegang tangan (+0,03 dekat ujung untuk menulis, -0,03 di pangkal untuk
 *  menunjuk). rz negatif = ujung turun ke halaman/meja; positif = ujung naik
 *  menunjuk layar/grafik. Gate3-v4: offset lama membuat pulpen melayang. */
const penAt = (r: G, at: [number, number, number], c = "#2a3a8c", name = "pulpen", rz = -0.95, grip = 0.03) => {
  const ax = Math.cos(rz), ay = Math.sin(rz);
  const pen = d2Pen(r, at[0] - ax * grip, at[1] - ay * grip, at[2], 0, c, name);
  pen.rotation.z = rz;
  // jari menggenggam badan pulpen di titik tangan (Gate3-v12: dulu pulpen
  // melayang di ujung lengan tanpa tangan terlihat)
  const skin = name.includes("raka") ? "#eecfa8" : name.includes("nadia") ? "#c47a45"
    : name.includes("sari") ? "#eec39a" : "#ad6a36";
  d2HandDot(r, at[0], at[1], at[2] + 0.016, skin);
  return pen;
};
/** pulpen dipasang di TITIK UJUNG dunia (Gate3-v10 akar pulpen hilang
 *  frame 74/75): penAt(HW) menaruh pulpen di bidang kartu DI BELAKANG
 *  laptop/meja, jadi tertutup furniture. Di sini ujung pulpen tepat di
 *  target (baris kode/permukaan meja), badan naik ke tangan; kembalikan
 *  titik genggam untuk hand dot di permukaan item. */
const penTipAt = (r: G, tip: [number, number, number], c: string, name: string, rz: number, grip = 0.03, s = 1): [number, number, number] => {
  const ax = Math.cos(rz), ay = Math.sin(rz);
  const ox = tip[0] - (0.083 * s * ax - 0.014 * s * ay), oy = tip[1] - (0.083 * s * ay + 0.014 * s * ax);
  const pen = d2Pen(r, ox, oy, tip[2], 0, c, name, s); pen.rotation.z = rz;
  return [ox + grip * s * ax - 0.014 * s * ay, oy + grip * s * ay + 0.014 * s * ax, tip[2] + 0.014];
};
/** jari menunjuk terbaca: segmen kulit bertepi ink dari titik tangan ke arah
 *  sasaran di bidang layar (rz rad), supaya arah tunjuk menyambung ke item. */
const pointFinger = (r: G, at: [number, number, number], rz: number, who: string) => {
  const grp = new THREE.Group(); grp.position.set(at[0], at[1], at[2] + 0.03); grp.rotation.z = rz; grp.name = "jari-menunjuk"; r.add(grp);
  const rim = d2Cyl(grp, 0.016, 0.013, 0.15, 0.075, 0, -0.004, "#241a2e", 8); rim.rotation.z = Math.PI / 2;
  const fin = d2Cyl(grp, 0.011, 0.008, 0.15, 0.075, 0, 0.004, SKIN[who] ?? "#c99067", 8); fin.rotation.z = Math.PI / 2;
  return grp;
};
const SKIN: Record<string, string> = { Dontol: "#ad6a36", DontolKid: "#ad6a36", Nadia: "#c47a45", BuSari: "#eec39a",
  Dimas: "#6b3a20", Raka: "#eecfa8", PakDarma: "#7a4526", BuLastri: "#8a4f2c",
  "extra:22": "#e8b98a", "extra:21": "#c99067", "extra:23": "#b57a4e" };
const handDotAt = (r: G, who: string, at: [number, number, number], ry = 0, rad = 0.021) =>
  d2HandDot(r, at[0], at[1], at[2], SKIN[who] ?? "#c99067", ry, rad);
const SLEEVE: Record<string, string> = { Dontol: "#1f7a6d", DontolKid: "#1f7a6d", Nadia: "#7b5ac9", BuSari: "#24365e",
  Dimas: "#e2703a", Raka: "#7a2436", PakDarma: "#6b4a2c", BuLastri: "#7a3b4f", "extra:22": "#7a9a4a", "extra:21": "#5a7a9a", "extra:23": "#b47a3a" };
/** Gate3-v13 pendekatan beda (characters mentok 6 empat putaran):
 *  TIDAK ada geometri lengan 3D baru. Kontak dibaca dari lengan KARTU
 *  sendiri (rig dua segmen bahu-siku-tangan di bidang kartu, siku tekuk
 *  paksa di toon.handArm): target tangan kartu dipasang segaris ray
 *  kamera ke titik kontak item, item di bidang yang sama dengan kartu.
 *  Lengan 3D v12 (silinder ungu/sosis, warna beda baju) dihapus total. */
const contactArm = (r: G, sp: CharSpec, side: -1 | 1, at: [number, number, number]) => {
  const hd = handTo(handCamPos(), sp, at);
  if (side < 0) sp.handL = hd; else sp.handR = hd;
  handDotAt(r, sp.who, at, handYaw(sp.x, sp.z)); // genggaman kecil di permukaan item, segaris ujung lengan kartu
};
/** dot genggaman segaris ray kamera dengan ujung lengan kartu: proyeksi
 *  persis menutup dot kartu (tidak belah warna seperti ponsel/buku 46). */
const handDotAligned = (r: G, sp: CharSpec, hd: [number, number]) => {
  const pt = HW(sp, hd), cam = handCamPos();
  const d = [cam[0] - pt[0], cam[1] - pt[1], cam[2] - pt[2]], l = Math.hypot(...d) || 1, k = 0.09 / l;
  return handDotAt(r, sp.who, [pt[0] + d[0] * k, pt[1] + d[1] * k, pt[2] + d[2] * k], handYaw(sp.x, sp.z));
};
/** sendok tergenggam di titik tangan: gagang lewat tangan, mangkuk sendok
 *  turun 9 cm ke arah piring (tangan ~0,90 m -> mangkuk ~0,81 m di atas piring) */
const spoonAt = (r: G, at: [number, number, number], name = "sendok-di-tangan") => {
  // Gate3-v8 temuan 5: sendok lama terbaca garis diagonal tipis. Kini gagang
  // tebal hampir mendatar lewat tangan, mangkuk besar berisi nasi turun di
  // kiri-bawah tangan ke atas piring (tangan di atas tepi kanan piring).
  const grp = new THREE.Group(); grp.position.set(at[0], at[1], at[2]); grp.rotation.z = -0.18; grp.name = name; r.add(grp);
  const hd = d2Cyl(grp, 0.011, 0.013, 0.1, 0.015, 0.012, 0, "#d7e2ea", 8);
  hd.rotation.z = Math.PI / 2 - 0.08; // v16 gagang pendek tebal perak, bukan tongkat biru panjang
  const bowl = d2Sph(grp, 0.062, -0.075, -0.012, 0, "#d7e2ea", 0.34); bowl.scale.x = 1.25; // mangkuk sendok oval besar terbaca
  const rim2 = d2Sph(grp, 0.066, -0.075, -0.02, -0.004, "#8a9aa8", 0.3); rim2.scale.x = 1.25;
  d2Sph(grp, 0.05, -0.075, 0.004, 0, "#fdfaf0", 0.55).scale.x = 1.2; // nasi di mangkuk sendok terbaca
  return grp;
};
/** ponsel di tangan: tepi bawah ponsel nempel titik tangan */
const phoneAt = (r: G, at: [number, number, number], yaw = 0, sc = 1.42) => {
  const ph = d2Phone(r, at[0], at[1] + 0.105, at[2], yaw, "Grup Kantor", PHONE_LINES); ph.scale.setScalar(sc); // Gate3-v17: layar pesan terbaca di wide, close-up skala lebih kecil
  return ph; // tepi bawah ponsel nempel titik tangan
};
/** saku kemeja dada terbaca: patch sewarna kemeja lebih gelap + jahitan + flap,
 *  item separuh masuk, pulpen terjepit di sampingnya. Pusat saku di titik desain. */
const pocketAt = (r: G, sp: CharSpec, hd: [number, number], item: "buku" | "ponsel" | "kosong" | "buku-dalam",
  o: { tilt?: number; lift?: number } = {}) => {
  const [px, py, pz] = HW(sp, hd);
  const grp = new THREE.Group(); grp.position.set(px, py, pz + 0.02);
  grp.rotation.y = handYaw(sp.x, sp.z); grp.name = "saku-kemeja"; r.add(grp);
  // Gate3-v15 saku 3D: item menyembul separuh dari mulut saku, panel kain
  // berkedalaman + gusset samping menutup separuh bawah item, mulut saku
  // gelap + hem + jahitan putus-putus. Bukan stiker datar di dada.
  if (item === "buku" || item === "buku-dalam") {
    const deep = item === "buku-dalam";
    const bk = d2HeldBook(grp, -0.014, (deep ? 0.005 : 0.045) + (o.lift ?? 0), 0.002, { ...BOOK_SMALL, w: 0.11, title: "Catatan", lines: [], open: false });
    bk.rotation.z = o.tilt ?? 0.05;
  } else if (item === "ponsel") {
    const ph = d2Phone(grp, -0.016, 0.05, 0.002, 0, "Grup Kantor", PHONE_LINES);
    ph.rotation.z = 0.04; ph.scale.setScalar(0.9); // separuh atas ponsel + layar menyembul dari saku
  }
  if (item !== "kosong") { const pen = d2Pen(grp, 0.052, item === "buku-dalam" ? 0.02 : 0.045, 0.012, 0, "#2a3a8c", "pulpen-di-saku");
  pen.rotation.z = Math.PI / 2 - 0.06; pen.scale.setScalar(0.9); } // klip pulpen terjepit tegak di sisi saku, ujung menyembul
  d2Box(grp, 0.108, 0.12, 0.012, 0, -0.052, 0.014, "#1f7a6d"); // v16 panel saku SEWARNA kemeja Dontol, tipis menyatu dada (bukan kotak hijau)
  d2Box(grp, 0.108, 0.014, 0.016, 0, 0.012, 0.016, "#175c50"); // mulut saku: garis bayangan tipis menelan tepi bawah item
  d2Box(grp, 0.112, 0.01, 0.014, 0, 0.026, 0.015, "#2a8a78"); // hem atas saku tipis
  for (const sx of [-0.048, 0.048]) for (let i = 0; i < 5; i++)
    d2Box(grp, 0.006, 0.014, 0.006, sx, -0.008 - i * 0.022, 0.022, "#e8dcc2"); // jahitan putus-putus samping
  for (let i = 0; i < 5; i++) d2Box(grp, 0.014, 0.006, 0.006, -0.04 + i * 0.02, -0.104, 0.022, "#e8dcc2"); // jahitan bawah
  return grp;
};
/** buku/ponsel separuh masuk saku dada: tampil saat pocketIn selesai,
 *  sembunyi saat pocketOut mulai (swap dinamis v7). */
const pocketItem = (r: G, sp: CharSpec, item: "buku-dalam" | "ponsel", name: string) => {
  const g = pocketAt(r, sp, [58, 440], item);
  g.name = name; g.visible = false;
  return g;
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
  d2Door(r, -4.3, -3.86, 0, "#5a6b7a"); // pintu orang 2,1 m dinding belakang sebidang tokoh berdiri: skala terbaca di set (Gate3-v9)
  d2Screen(r, screen, -0.55, 2.08, -3.82, 2.7); // bawah 1,24 di atas kepala duduk, atas 2,92 < plafon
  d2WallDecor(r, 2.9, 2.05, -3.9, "#2e6b7a");
  d2LampHang(r, -3.1, 0.5, 3.15, "#2e6b7a", true); // lampu sisi, tidak menutup layar
  d2LampHang(r, 3.1, 0.5, 3.15, "#2e6b7a", false);
  d2LampHang(r, -2.55, -1.15, 3.15, "#2e6b7a", true, 0.88); // v16 sumber cahaya terlihat di frame rapat/buku/pulpen (kap+bohlam masuk frame, bebas layar)
  d2LampHang(r, 2.75, -1.5, 3.15, "#2e6b7a", false, 0.82);
  d2LightPool(r, -0.4, 0.01, -0.7, 2.2);
  // (lightPatch meja dihapus Gate3-v8: bidang transparannya melintasi badan
  // bawah Bu Sari = transparan abu-abu + kaki hantu tembus meja di 48/66/67)
  lightPatch(r, -2.6, 0.01, 0.6, 3.2, 1.6, 0.35);
  d2ShelfBooks(r, -4.55, -1.9, Math.PI / 2, 1.9, 2.1); // rak arsip dinding kiri tengah
  d2Plant(r, 4.2, -3.3, 1.0); d2Plant(r, -3.55, -3.3, 0.9); // tidak menutup pintu belakang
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
  d2Plant(r, 3.9, 1.7, 1.0); // v8 fg kanan tepi: tidak menahan kamera Dontol presentasi
  d2LampHang(r, -1.82, 1.7, 3.15, "#2e6b7a", false); // kap lampu fg sudut atas kiri
  d2Table(r, 4.0, 1.1, 0.2, -0.7, "#8a5f3d"); // v16 tepi barat meja bebas dua kaki Bu Sari
  d2Chair(r, -2.66, -0.62, Math.PI / 2, "#7a2436"); // v7 kursi kepala meja sejajar sumbu meja, Bu Sari duduk di atasnya menghadap meja
  // Gate3-v15 depth meja rapat: berkas+mug foreground di permukaan meja, bukan bidang kayu kosong
  d2Box(r, 0.42, 0.03, 0.3, 1.62, 0.8, -0.34, "#fdfaf0", 0.18);
  d2Box(r, 0.38, 0.025, 0.27, 1.66, 0.83, -0.36, "#e8eef4", -0.1);
  d2Cyl(r, 0.05, 0.042, 0.11, -1.98, 0.84, -0.98, "#2e6b7a", 14);
  d2Cyl(r, 0.045, 0.04, 0.1, 2.02, 0.83, -0.95, "#b03a2e", 14);
  for (const cx of [-1.35, -0.45, 0.45, 1.35, 1.78]) d2Chair(r, cx, -1.55, 0); // kursi Dontol ujung kanan: relasi duduk->berdiri terbaca
};
const setRapat = (r: G, cam: V3, mode: "senin" | "rabu") => {
  rapatShell(r, mode === "senin" ? "380" : "810");
  if (mode === "senin") {
    // Beat 1 (temuan 7): Raka BERDIRI di samping kursi kosongnya, laptop
    // terbuka di meja tepat di depan kursi itu, pulpen menunjuk grafik 380.
    d2Laptop(r, -1.35, 0.78, -0.85, 0, 1.85, ["AGN-SKM-02|September-November: 380 paket"], "laptop-raka");
    const raka: CharSpec = { who: "Raka", x: -1.35, z: -2.02, expr: "grin", facing: 1 }; // Gate3-v13: berdiri tepat di belakang kursi kosongnya, laptop di depan kursi itu
    raka.handR = [205, 665]; // ujung pulpen segaris batang/teks 380 di layar
    penAt(r, HW(raka, raka.handR), "#b03a2e", "pulpen-raka", 0.55, -0.03).scale.setScalar(2.2); // v7 pulpen Raka terbaca di tangan
    raka.handL = [-85, 400];
    const sari: CharSpec = { who: "BuSari", x: -2.38, z: -0.62, mode: "sit", expr: "neutral", facing: 1 }; // v7 duduk kepala meja sejajar sumbu meja
    d2Pen(r, -1.92, 0.82, -0.62, 0.35, "#d92b2b", "pulpen-bu-sari", 2.4); // v7 pulpen merah besar di meja tepat depan Bu Sari
    sari.handR = handTo(cam, sari, [-1.92, 0.84, -0.62]); // tangan kontak pulpen parkir itu
    sari.handL = [-70, 345];
    const dontol: CharSpec = { who: "Dontol", x: 1.35, z: -1.42, mode: "sit", expr: "pensive", facing: -1, headTilt: 7 }; // Gate3-v15: tanpa keringat tak bersumber di rapat Senin
    d2Book(r, 1.22, 0.8, -1.05, -0.1, 2.72, { ...BOOK_SMALL, w: 0.23, title: "Catatan", lines: ["cek lagi..."], leftTitle: "Senin", leftLines: ["380?"] }).rotation.x = 0.4; // v7 buku kecil lebih besar terbaca
    dontol.handR = penTipHand(cam, dontol, [1.28, 0.84, -1.08], -0.95); // ujung pulpen kontak halaman kanan
    contactArm(r, dontol, 1, penTipAt(r, [1.28, 0.84, -1.08], "#2a3a8c", "pulpen-dontol", -0.95, 0.03, 2.0));
    dontol.handL = handTo(cam, dontol, [1.1, 0.83, -1.08]); // tangan lain menahan halaman kiri
    handDotAt(r, "Dontol", [1.08, 0.86, -0.98]); // genggaman terlihat di tepi halaman kiri buku
    const bukuTertutup = d2Book(r, 1.22, 0.8, -1.05, -0.1, 0.04, { ...BOOK_SMALL, name: "buku-kecil-tertutup", title: "Catatan", lines: [] });
    bukuTertutup.visible = false; // toggle dinamis saat buku ditutup V006
    const bukuJumat = d2Book(r, 1.22, 0.81, -1.05, -0.1, 2.72, { ...BOOK_SMALL, w: 0.23, name: "buku-kecil-jumat", title: "Jumat", lines: ["JUMAT"], leftTitle: "Senin", leftLines: ["380?"] });
    bukuJumat.rotation.x = 0.14; bukuJumat.scale.setScalar(1.25); bukuJumat.visible = false; // v9 kata Jumat besar di halaman kanan, buku rata meja tidak morph
    const jumatTex = d2Canvas(512, 256, (g) => { g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#b03a2e"; g.font = "700 150px sans-serif"; g.textAlign = "center"; g.fillText("JUMAT", 256, 172); });
    const jumatFace = d2Face(bukuJumat, 0.2, 0.1, jumatTex, 0.115, 0.058, 0, 1); jumatFace.rotation.x = -Math.PI / 2; // v9 JUMAT rata di halaman kanan terbaca dari atas
    pocketAt(r, dontol, [58, 440], "kosong"); // saku kemeja tujuan buku+pulpen V006
    pocketItem(r, dontol, "buku-dalam", "buku-di-saku");
    chars(r, cam, "interiorDay", [
      sari, raka, dontol,
      { who: "extra:0", x: -0.5, z: -1.62, mode: "sit", expr: "laugh", facing: 1 },
      { who: "extra:1", x: 0.42, z: -1.4, mode: "sit", expr: "laugh", facing: -1 }, // v16 bidang tengah bertingkat, tidak sejajar datar
    ]);
  } else {
    d2Laptop(r, -1.35, 0.78, -0.85, 0, 0.04, null, "laptop-raka"); // tertutup di depan Raka
    d2Laptop(r, 0.3, 0.78, -0.85, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22); // di depan Nadia, dekat tangannya
    const nadia: CharSpec = { who: "Nadia", x: 0.58, z: -1.56, mode: "sit", expr: "smile", facing: -1 };
    nadia.handL = handTo(cam, nadia, [0.18, 0.83, -0.8]); nadia.handR = handTo(cam, nadia, [0.44, 0.83, -0.8]); // dua tangan keyboard laptop besar
    d2Pen(r, 0.58, 0.8, -0.62, 0.8, "#e8a13a", "pulpen-nadia"); // pulpen parkir di meja, tidak hilang
    const dontol: CharSpec = { who: "Dontol", x: 1.75, z: -1.55, mode: "sit", expr: "nervous", facing: -1, headTilt: 4 };
    holdBook(r, dontol, 448, "Catatan", ["810 paket"], false); // Gate3-v15: sampul cokelat tertutup terbaca, bukan lembar putih
    const bukuTerbukaRabu = holdBook(r, { ...dontol, handL: undefined, handR: undefined }, 448, "Catatan", ["430 + 380"], true, "810", ["paket"]);
    bukuTerbukaRabu.name = "buku-kecil-terbuka"; bukuTerbukaRabu.visible = false; // toggle dinamis buka/tutup V039-V048
    pocketAt(r, dontol, [58, 440], "kosong"); // saku tujuan buku V048
    pocketItem(r, dontol, "buku-dalam", "buku-di-saku");
    const bukuMejaRabu = d2Book(r, 1.62, 0.8, -1.02, -0.08, 2.72, { ...BOOK_SMALL, w: 0.23, name: "buku-kecil-meja", title: "Catatan", lines: ["810 paket"], leftTitle: "430+380", leftLines: [] });
    bukuMejaRabu.rotation.x = 0.4; bukuMejaRabu.visible = false; // buku diletakkan di meja V046, ditutup di meja V048
    const raka: CharSpec = { who: "Raka", x: -1.35, z: -1.45, mode: "sit", expr: "shock", facing: 1, handL: [-70, 350], handR: [95, 385] };
    penAt(r, HW(raka, raka.handR!), "#b03a2e", "pulpen-raka", -0.55, 0).scale.setScalar(1.7);
    d2Pen(r, -1.92, 0.82, -0.62, 0.35, "#d92b2b", "pulpen-bu-sari", 2.4);
    const sariRabu: CharSpec = { who: "BuSari", x: -2.38, z: -0.62, mode: "sit", expr: "neutral", facing: 1 };
    sariRabu.handR = handTo(cam, sariRabu, [-1.92, 0.84, -0.62]); sariRabu.handL = [-70, 345];
    chars(r, cam, "interiorDay", [
      sariRabu,
      raka,
      { who: "extra:1", x: -0.5, z: -1.64, mode: "sit", expr: "neutral", facing: 1 }, // extra kantor yang sama persis (hijab/kulit/baju) antar-rapat
      { who: "extra:0", x: -2.05, z: -1.62, mode: "sit", expr: "neutral", facing: 1, handL: [-75, 345], handR: [75, 345] },
      nadia, dontol,
    ]);
  }
};

// ---------- lokasi 2: halaman flashback ----------
const halamanShell = (r: G) => {
  d2Ground(r, "halaman");
  // Gate3-v9 depth berlapis: bukit atmosfer jauh -> rumah -> pohon tengah ->
  // pagar -> subjek -> semak foreground tepi frame (bukan backdrop datar).
  for (const [hx, hz, hr, hc] of [[-12, -17, 7, "#5d8a52"], [11, -18, 8, "#68985a"], [0, -22, 10, "#749c60"]] as const) {
    const hill = d2Sph(r, hr, hx, -hr * 0.66, hz, hc, 0.6); hill.castShadow = false;
  }
  d2House(r, 0.4, -4.6, { winPane: "#ffd9a0" });
  d2Tree(r, -6.4, -2.2, 1.05); d2Tree(r, 6.6, -1.7, 0.9);
  d2Tree(r, -5.2, -5.8, 0.95); d2Tree(r, 5.8, -6.1, 0.88); // pohon lapis belakang
  d2Fence(r, -8.5, -3.6, 1.9); d2Fence(r, 3.6, 8.5, 1.9); // pagar sisi, subjek tidak tertutup
  d2Fence(r, -5.4, -1.5, -2.95); // pagar batas belakang: anak kampung menonton dari baliknya
  for (const kx of [-3.3, -2.6, -1.9]) d2Box(r, 0.52, 0.24, 0.44, kx, 0.12, -3.22, "#a87f52"); // peti pijakan anak pagar
  d2Plant(r, -3.9, 1.5, 1.25); d2Plant(r, 4.1, 1.3, 1.1); // semak foreground tepi
};
/** anak-anak kampung di BALIK pagar belakang (rel pagar melintasi badan mereka) */
const anakPagar = (): CharSpec[] => [
  // anak berdiri di peti di balik pagar: torso+kepala utuh di atas rel,
  // kaki terlihat di antara tiang pagar (Gate3-v12: dulu kepala saja)
  { who: "extraKid:0", x: -3.3, y: 0.24, z: -3.22, expr: "laugh", facing: 1, handR: [110, 430], blob: false },
  { who: "extraKid:1", x: -2.6, y: 0.24, z: -3.22, expr: "laugh", facing: 1, pose: "point", blob: false },
  { who: "extraKid:2", x: -1.9, y: 0.24, z: -3.22, expr: "grin", facing: -1, handL: [-100, 420], blob: false },
];
/** meja kecil teras flashback di FOREGROUND kanan: buku kecil + pensil pendek
 *  di atasnya terbaca sejak awal adegan (temuan 1: dulu kecil di belakang
 *  Pak Darma, tidak terbaca). Kosong sesudah buku diambil untuk diserahkan. */
const mejaKecilFlashback = (r: G, withBook: boolean, tx = 1.62, tz = -0.18) => {
  // meja kecil foreground kanan-dekat kamera (Gate3-v10 frame 2/50: buku+
  // pensil dulu sangat kecil di belakang): buku lebih besar, pensil kuning
  // diagonal di atas sampul terbaca sejak awal adegan
  d2Table(r, 0.9, 0.62, tx, tz, "#8a5f3d", 0.55); // tz foreground: meja turun di frame, label PADI + kaki Bu Lastri bebas tertutup meja (2/50/70)
  if (withBook) {
    d2Book(r, tx - 0.14, 0.56, tz - 0.1, 0.18, 0.05, { ...BOOK_SMALL, w: 0.28, title: "Catatan", lines: [] });
    const pen = d2Pencil(r, tx + 0.2, 0.575, tz + 0.16, 0.7); pen.scale.setScalar(1.6); // pensil kuning+penghapus pink diagonal di meja samping buku, terbaca
  }
};
const setHalaman = (r: G, cam: V3) => {
  halamanShell(r);
  for (const [i, sx] of [-3.1, -2.3, -1.68, -0.6, 0.18, 0.92].entries())
    d2Sack(r, sx, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489", i === 5 ? "karung-ujung" : "karung-padi"); // karung paling ujung bernama: target tepuk Pak Darma
  d2Bench(r, 2.78, -2.35, 0, 1.7, 0.42); // Gate3-v22: bangku+Bu Lastri maju 0,20 segaris (relasi duduk sama) — sepatu jauh z-2,18 di depan tepi lantai teras z-2,25, tidak lagi buntung di bawah slab teras (2); bebas Pak Darma/meja kecil
  mejaKecilFlashback(r, true, 1.35, 0.6); // meja foreground dekat kamera: label PADI karung terakhir + kaki Bu Lastri bebas tertutup meja (2)
  const kid: CharSpec = { who: "DontolKid", x: -1.06, z: -0.5, expr: "pensive", facing: -1, headTilt: 6 }; // Gate3-v19: di celah dua label, torso+siku bebas teks PADI dua-duanya (2)
  kid.handR = [120, 500]; // tangan terangkat menunjuk leher karung berikutnya, siku/forearm di atas label PADI
  kid.handL = [-70, 330];
  const darma: CharSpec = { who: "PakDarma", x: 1.32, z: -0.7, expr: "neutral", facing: -1 }; // di samping karung terakhir, label bebas
  darma.handR = handTo(cam, darma, [0.95, 0.82, -0.85]); // menepuk karung terakhir
  darma.handL = [-90, 300];
  const bukuKidTerbuka = holdBook(r, { ...kid, handL: undefined, handR: undefined }, 392, "Catatan", ["1, 2, 3..."], true, "karung", ["padi"]);
  bukuKidTerbuka.name = "buku-kecil-terbuka"; bukuKidTerbuka.visible = false; // dibuka Dontol kecil V012
  chars(r, cam, "golden", [
    kid, darma,
    { who: "BuLastri", x: 2.78, z: -2.08, mode: "sit", expr: "smile", facing: -1 }, // Gate3-v22: ikut bangku maju 0,20, dua sepatu menapak px917-1011 di atas meja foreground (back edge y468), tangan pangkuan toon sit tidak berubah (2)
    ...anakPagar(),
  ]);
};

// ---------- lokasi 3: meja makan malam ----------
const setMejaMakan = (r: G, cam: V3) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 9, 7.5, 3.1, undefined, "#7a8c62");
  d2Window(r, -2.5, 1.95, -3.63, 2.2, 1.4, "#2a3a66"); // jendela malam biru gelap, tidak menyala
  d2Window(r, 2.6, 1.95, -3.63, 1.9, 1.35, "#2a3a66");
  d2Door(r, 4.38, 0.8, -Math.PI / 2, "#7a8c62");
  d2LampHang(r, 0.25, -0.55, 3.1, "#a8725a", true, 1.18); // Gate3-v14: kap+bohlam turun masuk frame di atas meja, sumber cahaya terlihat + wajah Dimas terangkat
  d2LightPool(r, 0, 0.79, -0.48, 0.62); // pool DI DALAM permukaan meja (Gate3-v10: r1,7 meluber melewati tepi jauh = elips transparan melintasi badan = ghosting 13-15/68) d2WallDecor(r, 3.4, 2.0, -3.68, "#7a8c62");
  d2Table(r, 3.4, 1.15, 0, -0.65, "#a8724a");
  const seats: [string, number][] = [["PakDarma", -1.35], ["BuLastri", -0.48], ["Dimas", 0.48], ["Dontol", 1.35]];
  // piring di depan TIAP orang; sendok samping piring hanya untuk Dimas
  // (tiga lainnya sendoknya di tangan, tidak dobel) — temuan 5
  for (const [who, cx] of seats) { d2Chair(r, cx, -1.55, 0, "#7a8c62"); d2PlateSet(r, cx, 0.78, -0.92, 0, true); } // v7 sendok di samping TIAP piring sejak awal
  const food = d2FoodCenter(r, 0.35, 0.78, -0.02); food.scale.setScalar(0.82); // bakul nasi baris depan kanan-tengah lebih kecil: piring+sendok Bu Lastri bebas terbaca (proyeksi: plate px 494-566, bakul px 601+)
  d2Book(r, 0.8, 0.78, -1.14, 0.1, 0.05, { ...BOOK_AGEN, w: 0.38, title: "Agen Sukamaju", lines: [] }); // samping piring Dimas
  d2Plant(r, -3.9, -3.0, 1.0); d2Plant(r, 3.9, 1.6, 0.9);
  // Gate3-v15 depth meja makan: sandaran kursi foreground + teko/gelas baris depan meja + rak dinding belakang
  d2Chair(r, -1.85, 0.72, Math.PI - 0.25, "#7a8c62"); d2Chair(r, 1.95, 0.78, Math.PI + 0.25, "#7a8c62");
  d2Sph(r, 0.13, -0.95, 0.9, -0.18, "#2e6b7a", 0.85); d2Cyl(r, 0.035, 0.05, 0.09, -0.95, 1.03, -0.18, "#24565f", 10); // teko foreground
  d2TeaGlass(r, 1.05, 0.79, -0.22); d2TeaGlass(r, -1.55, 0.79, -0.25);
  d2ShelfBooks(r, 4.05, -2.2, -Math.PI / 2, 1.7, 2.0);
  const spoonHand = (sp: CharSpec, px: number) => { // tangan di tepi kanan piring, mangkuk sendok di atas piringnya
    sp.handR = handTo(cam, sp, [px + 0.1, 0.96, -0.88]); spoonAt(r, HW(sp, sp.handR), "sendok-" + sp.who.toLowerCase()).scale.setScalar(1.45); sp.handL = [-80, 340];
  };
  const dontol: CharSpec = { who: "Dontol", x: 1.35, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 7 };
  spoonHand(dontol, 1.35);
  const dimas: CharSpec = { who: "Dimas", x: 0.48, z: -1.48, mode: "sit", expr: "pensive", facing: 1, headTilt: 6 }; // Gate3-v15: tanpa keringat tak bersumber
  dimas.handR = handTo(cam, dimas, [0.7, 0.84, -1.1]); // tangan di tepi sampul buku samping piringnya
  dimas.handL = [-80, 340];
  const darma: CharSpec = { who: "PakDarma", x: -1.35, z: -1.48, mode: "sit", expr: "neutral", facing: 1 };
  spoonHand(darma, -1.35);
  const lastri: CharSpec = { who: "BuLastri", x: -0.48, z: -1.48, mode: "sit", expr: "smile", facing: 1 }; // Gate3-v15: senyum mendukung, tanpa drop
  spoonHand(lastri, -0.48); // sendok tergenggam di atas piringnya sendiri yang kini bebas bakul
  // Animatic v5: buku kecil+pulpen Dontol di meja (disembunyikan dinamis
  // sampai dikeluarkan dari saku V019) + buku agen terbuka toggle V021.
  const bukuKecilMakan = d2Book(r, 1.58, 0.8, -1.02, -0.08, 2.72, { ...BOOK_SMALL, w: 0.23, title: "Catatan", lines: ["kode lama?"], leftTitle: "01", leftLines: ["430?"] });
  bukuKecilMakan.rotation.x = 0.4; bukuKecilMakan.visible = false; // di saku kemeja sampai dikeluarkan V019
  const bukuKecilTertutupMakan = d2Book(r, 1.58, 0.82, -1.02, -0.08, 0.04, { ...BOOK_SMALL, name: "buku-kecil-tertutup", title: "Catatan", lines: [] });
  bukuKecilTertutupMakan.visible = false;
  const pulpenMakan = d2Pen(r, 1.72, 0.86, -0.98, 0.9, "#2a3a8c", "pulpen-dontol", 1.9);
  pulpenMakan.visible = false;
  pocketAt(r, dontol, [58, 440], "kosong");
  pocketItem(r, dontol, "buku-dalam", "buku-di-saku");
  // varian halaman buku agen bergantian terbaca V020: 01/430 -> 02/380 -> catatan pindah
  const agenH01 = d2Book(r, 0.8, 0.8, -1.14, 0.1, 2.72, { ...BOOK_AGEN, w: 0.42, name: "buku-catatan-agen-h01", title: "AGN-SKM-01", lines: ["Sep-2 Nov", "total 430 paket"], leftTitle: "Agen", leftLines: ["Sukamaju"] });
  agenH01.rotation.x = 0.52; agenH01.visible = false;
  const agenH02 = d2Book(r, 0.8, 0.81, -1.14, 0.1, 2.72, { ...BOOK_AGEN, w: 0.42, name: "buku-catatan-agen-h02", title: "AGN-SKM-02", lines: ["3-30 Nov", "total 380 paket"], leftTitle: "Agen", leftLines: ["Sukamaju"] });
  agenH02.rotation.x = 0.52; agenH02.visible = false;
  const agenCatatan = d2Book(r, 0.8, 0.82, -1.14, 0.1, 2.72, { ...BOOK_AGEN, w: 0.42, name: "buku-catatan-agen-catatan", title: "Catatan pindah", lines: ["sebelah balai", "desa", "3 November"], leftTitle: "Pindah", leftLines: ["3 Nov"] });
  agenCatatan.rotation.x = 0.52; agenCatatan.visible = false;
  const agenTerbuka = d2Book(r, 0.8, 0.8, -1.14, 0.1, 2.72, { ...BOOK_AGEN, w: 0.42, name: "buku-catatan-agen-terbuka", title: "Agen Sukamaju\nAGN-SKM-02", lines: ["total 380 paket"] });
  agenTerbuka.visible = false;
  chars(r, cam, "interiorLamp", [darma, lastri, dimas, dontol]);
};

// ---------- lokasi 4: meja Nadia ----------
const nadiaShell = (r: G) => {
  d2Room(r, "#e2e8dc", "#9a9484", 10, 8, 3.15, undefined, "#5a7a8c");
  d2Window(r, -2.9, 2.05, -3.88, 2.8, 1.55, "#cfeaf8");
  d2Window(r, 1.3, 2.05, -3.88, 2.8, 1.55, "#cfeaf8");
  d2Door(r, 4.88, 0.9, -Math.PI / 2, "#5a6b7a");
  d2Door(r, 4.35, -3.86, 0, "#5a6b7a"); // pintu 2,1 m dinding belakang kantor (Gate3-v9)
  d2LampHang(r, -2.9, 0.4, 3.15, "#2e6b7a", true); d2LightPool(r, -0.95, 0.79, -0.8, 0.5);
  d2LampHang(r, -1.85, -0.55, 3.15, "#2e6b7a", true, 0.85); d2LampHang(r, 1.75, -1.7, 3.15, "#2e6b7a", false, 0.8); // v16 sumber cahaya kantor terlihat di frame meja Nadia/saku // pool di dalam meja Nadia, tidak melintasi badan/partisi (ghosting 23/57/58/63-65)
  lightPatch(r, -2.2, 0.01, 0.5, 3.0, 1.5, 0.4); // bercak lantai saja, bukan bidang kaca di meja
  d2WallDecor(r, 3.05, 2.05, -3.9, "#5a7a8c");
  d2ShelfBooks(r, -4.55, -2.4, Math.PI / 2, 2.0, 2.2);
  d2Plant(r, 4.3, -3.3, 1.0);
  // Gate3-v5 depth kantor: partisi kubikel TENGAH di belakang meja Nadia +
  // catatan tempel, deret meja BELAKANG, meja+monitor FOREGROUND kanan bawah.
  d2Box(r, 3.72, 1.24, 0.07, -0.34, 0.72, -2.3, "#9ab4c4"); // Gate3-v17: partisi belakang menyambung sudut partisi samping x1,38, bukan menara bebas (4/23/43/57-65/74)
  d2Box(r, 3.78, 0.08, 0.13, -0.34, 1.38, -2.3, "#5a7a8c"); // rel atas partisi
  d2Box(r, 3.78, 0.1, 0.16, -0.34, 0.05, -2.3, "#5a7a8c"); // plinth bawah menyentuh lantai
  for (const px of [-2.18, -0.95, 0.28, 1.38]) { d2Box(r, 0.09, 1.42, 0.11, px, 0.71, -2.3, "#46657a"); // tiang sambungan partisi
    d2Box(r, 0.1, 0.06, 0.62, px, 0.03, -2.3, "#46657a"); } // kaki partisi tegak lurus bidang, napak lantai
  for (let i = 0; i < 5; i++) d2Box(r, 0.03, 1.1, 0.02, -1.95 + i * 0.5, 0.72, -2.25, "#7a9ab0"); // sambungan panel vertikal
  for (let i = 0; i < 6; i++) d2Box(r, 0.17, 0.17, 0.02, -1.95 + i * 0.4, 1.08 - (i % 2) * 0.24, -2.25,
    ["#f2c230", "#f2a8c4", "#a8d4a8"][i % 3]);
  d2Box(r, 0.07, 1.24, 1.45, 1.38, 0.72, -1.58, "#8aa8bc"); // Gate3-v17: partisi samping dari sudut partisi belakang z-2,3 memanjang ke meja deret kanan
  d2Box(r, 0.13, 0.08, 1.5, 1.38, 1.38, -1.58, "#5a7a8c"); d2Box(r, 0.16, 0.1, 1.5, 1.38, 0.05, -1.58, "#5a7a8c"); // rel atas + plinth
  for (const pz of [-2.3, -1.58, -0.88]) { d2Box(r, 0.11, 1.42, 0.09, 1.38, 0.71, pz, "#46657a"); d2Box(r, 0.62, 0.06, 0.1, 1.38, 0.03, pz, "#46657a"); } // tiang + kaki partisi samping
  d2Box(r, 0.52, 0.84, 1.42, 1.7, 0.42, -1.58, "#7a5a3d"); // credenza menempel muka timur partisi: partisi terbaca pembatas kubikel, lapisan depth tengah
  d2Box(r, 0.58, 0.06, 1.48, 1.7, 0.87, -1.58, "#8a6a48");
  d2Package(r, 1.7, 0.9, -1.95, 0.12, 0.68, "PAKET", 1); d2Book(r, 1.68, 0.9, -1.25, 0.3, 0.04, { ...BOOK_AGEN, title: "Arsip", lines: [] });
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
  const kursiNadia = d2Chair(r, -0.68, -1.68, 0, "#7b5ac9"); kursiNadia.name = "kursi-nadia"; // diputar menghadap Dontol V023
  d2Table(r, 1.8, 0.9, 2.7, -2.3, "#7a6a58");
  d2Chair(r, 2.7, -3.0, 0);
  d2Laptop(r, 2.7, 0.78, -2.35, 0, 1.8, null, "laptop-extra");
};
const setMejaNadia = (r: G, cam: V3) => {
  nadiaShell(r);
  d2Laptop(r, -1.02, 0.78, -1.0, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.12); // Gate3-v17: laptop skala wajar lawan meja/torso, font layar naik
  const lapBlank = d2Laptop(r, -1.02, 0.78, -1.0, 0, 1.85, null, "laptop-nadia-blank"); lapBlank.scale.setScalar(1.12); lapBlank.visible = false; // v8 layar kosong sampai Nadia mengetik V024, data tidak mendahului ketik
  const nadia: CharSpec = { who: "Nadia", x: -0.68, z: -1.5, mode: "sit", expr: "shock", facing: -1 };
  // Gate3-v17: ujung pulpen di margin kanan BAWAH layar, genggaman besar di
  // depan tepi laptop + lengan kartu menyambung (11/74 pulpen melayang).
  nadia.handR = handTo(cam, nadia, [-0.82, 0.84, -0.82]); // tangan kanan di keyboard
  nadia.handL = handTo(cam, nadia, [-1.18, 0.84, -0.82]); // tangan kiri di keyboard
  d2Pen(r, -0.52, 0.82, -0.72, 0.8, "#e8a13a", "pulpen-nadia", 1.9); // v7 pulpen oranye besar tergeletak di meja samping laptop sejak awal
  const dontol: CharSpec = { who: "Dontol", x: 0.58, z: -0.62, expr: "nervous", facing: -1, headTilt: 4 }; // Gate3-v17: foreground lebih dekat, teks ponsel terbaca wide 4
  holdBookOne(r, dontol, -1, 448, "Catatan", ["AGN-SKM-01"]);
  dontol.handR = [148, 432]; // tangan di sudut bawah ponsel, teks pesan bebas
  { const [phx, phy, phz] = HW(dontol, dontol.handR), yaw = handYaw(dontol.x, dontol.z);
    const ph = phoneAt(r, [phx - Math.cos(yaw) * 0.062, phy + 0.032, phz + Math.sin(yaw) * 0.062], yaw, 1.9);
    ph.visible = false; // di saku kemeja sampai bergetar+ dikeluarkan V028; layar besar terbaca close-up
    pocketAt(r, dontol, [58, 440], "kosong");
    pocketItem(r, dontol, "ponsel", "ponsel-di-saku");
    handDotAligned(r, dontol, dontol.handR);
    const jempol = handDotAt(r, "Dontol", [phx, phy, phz + 0.1]); jempol.name = "jempol-ponsel"; jempol.scale.setScalar(1.7); jempol.visible = false; } // v8 jempol di atas kolom balasan V029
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
  d2Box(r, 2.9, 0.72, 0.08, -0.6, 2.38, -3.7, "#7a4f33"); // Gate3-v13: papan turun (proyeksi atas IN frame 52/69)
  d2Face(r, 2.8, 0.68, signTex, -0.6, 2.38, -3.65);
  for (const hx of [-1.7, 0.5]) d2Cyl(r, 0.02, 0.02, 0.45, hx, 2.95, -3.7, "#2a2438", 6); // gantungan papan
  d2LampHang(r, -2.25, -0.9, 3.15, "#a8725a", true, 0.72); // Gate3-v15: kap+bohlam masuk frame semua kamera agen (sumber cahaya terlihat)
  d2LampHang(r, 0.95, -0.55, 3.15, "#a8725a", false, 0.55); // v16 lampu kedua di atas counter tengah, judul TARIF ONGKIR bebas tertutup lampu
  d2LightPool(r, -0.4, 0.93, -1.28, 0.72); // pool di dalam counter, tidak melintasi badan (ghosting 52/69)
  d2WallDecor(r, 1.95, 2.15, -3.9, "#b03a2e"); // SATU jam + SATU kalender di agen
  d2PackageShelf(r, -4.0, -3.25, 0.08, 2.2, 2.1);
  d2PackageShelf(r, 4.45, -2.6, -Math.PI / 2, 1.9, 2.0); // rak samping: sudut ruang terbaca
  d2TariffBoard(r, 3.45, 1.94, -3.58, 0); // Gate3-v15: papan segaris jari penanya 5/16/51 (proyeksi), 26 tetap menyentuh tepi kiri papan // y1,94: baris bawah bebas kepala Nadia di wide 51 // Gate3-v11: papan DI DEPAN pilaster dinding x2,5 (muka pilaster z-3,73, papan z-3,58+bracket): TARIF ONGKIR + 4 baris utuh di semua kamera agen 5/16/17/18/26/51/52/69/72
  d2Door(r, 4.5, -3.86, 0, "#5e7a4a"); // pintu orang 2,1 m dinding belakang agen sebidang Dimas berdiri (Gate3-v9)
  // layer dinding belakang agen: panel + strip + poster (bukan satu bidang datar)
  for (const px of [-3.2, -1.6, 0, 1.6]) d2Box(r, 0.14, 3.15, 0.1, px, 1.57, -3.86, "#d9b98a");
  d2Box(r, 10, 0.34, 0.08, 0, 1.32, -3.88, "#2e7a6d"); // strip hijau dinding
  // (dekor kedua dihapus: dulu menggandakan jam+kalender di set yang sama)
  d2Table(r, 4.4, 1.05, -0.2, -1.3, "#8a5f3d", 0.92);
  // panel depan counter penuh: kaki penjaga di belakang tidak terlihat lepas di bawah meja
  d2Box(r, 4.4, 0.86, 0.07, -0.2, 0.43, -0.8, "#7a4f33");
  d2Box(r, 4.4, 0.16, 0.09, -0.2, 0.72, -0.8, "#2e7a6d");
  for (let i = 0; i < 6; i++) d2Box(r, 0.08, 0.62, 0.09, -2.1 + i * 0.76, 0.38, -0.8, "#8a5f3d");
  // Gate3-v13 depth counter: bibir atas menonjol + bayangan bawah bibir +
  // panel samping kembali + keset antre di lantai (bukan bidang frontal polos)
  d2Box(r, 4.55, 0.07, 0.16, -0.2, 0.9, -0.74, "#6b452a");
  d2Box(r, 4.4, 0.09, 0.05, -0.2, 0.83, -0.78, "#4a3426");
  d2Box(r, 0.08, 0.86, 1.05, 2.02, 0.43, -1.3, "#7a4f33");
  d2Box(r, 3.6, 0.015, 0.85, -0.2, 0.008, -0.18, "#2e7a6d"); // keset antre
  lightPatch(r, -2.6, 0.01, 0.7, 3.0, 1.5, 0.4); // senja di lantai agen, bukan bidang transparan di counter
  d2Plant(r, -4.5, 1.9, 0.95);
  d2Package(r, -2.85, 0, 1.05, 0.3, 1.05, "SUKAMAJU", 1); // paket foreground kiri masuk frame
  d2Package(r, -2.75, 0.36, 1.0, -0.15, 0.85, "PAKET", 2);
  d2Cyl(r, 0.035, 0.05, 0.95, 2.95, 0.48, 0.85, "#5a6b7a", 10); // tiang antre fg kanan
  d2Sph(r, 0.06, 2.95, 0.98, 0.85, "#e8c45a");
};
const setAgen = (r: G, cam: V3) => {
  agenShell(r);
  // Beat 5 antrean persis skrip (temuan 2, Gate3-v8): warga paling depan
  // MENGANGKAT karung berasnya di depan badan, warga berikutnya dua tangan
  // memegang paket baju di counter sambil menoleh ke Dimas, warga penanya
  // ongkir DI ANTREAN samping papan tarif menunjuk papan itu, Nadia+Dontol
  // di ujung meja. Dimas rapat ke counter: torso+lengan terbaca, tidak
  // tenggelam. Label dekat rak, buku besar tertutup belakang meja.
  // Gate3-v9 wide agen item WAJIB lengkap terbaca di celah antar-tokoh
  // (GATE3-v8: laptop/buku/label/paket baju absen di wide 5/51 karena
  // tertutup badan foreground): label kiri bebas, paket baju di celah
  // beras-pemilik, buku agen terbuka di tengah, laptop di ujung kanan bebas.
  d2LabelStack(r, -2.92, 0.92, -0.98).scale.setScalar(2.0); // Gate3-v17: label bebas kepala warga beras, teks utuh // tumpukan label terbaca di wide, bebas warga beras
  const agenTengah = d2Book(r, 0.85, 1.02, -1.18, -0.06, 2.72, { ...BOOK_AGEN, w: 0.5, name: "buku-catatan-agen-h01", title: "AGN-SKM-01", lines: ["Sep-2 Nov", "total 430 paket"], leftTitle: "Agen", leftLines: ["Sukamaju"], tilt: 0.5 });
  agenTengah.visible = false; // buku masih tertutup di belakang meja sampai digeser+dibuka V033-V034
  const agenTengah02 = d2Book(r, 0.85, 1.03, -1.18, -0.06, 2.72, { ...BOOK_AGEN, w: 0.5, name: "buku-catatan-agen-h02", title: "AGN-SKM-02", lines: ["3-30 Nov", "total 380 paket"], leftTitle: "Agen", leftLines: ["Sukamaju"], tilt: 0.5 });
  agenTengah02.visible = false;
  const agenTengahCat = d2Book(r, 0.85, 1.04, -1.18, -0.06, 2.72, { ...BOOK_AGEN, w: 0.5, name: "buku-catatan-agen-catatan", title: "Catatan pindah", lines: ["sebelah balai", "desa", "3 November"], leftTitle: "Pindah", leftLines: ["3 Nov"], tilt: 0.5 });
  agenTengahCat.visible = false;
  d2Package(r, -2.0, 0.92, -1.62, 0.12, 0.8, "SUKAMAJU", 3); // tumpukan paket belakang kiri
  d2Package(r, -1.98, 1.18, -1.6, -0.1, 0.65, "PAKET", 0);
  const laptopAgen = d2Laptop(r, 2.1, 0.92, -1.05, 0, 1.85, LAPTOP_NADIA, "laptop-nadia"); laptopAgen.scale.setScalar(1.22);
  laptopAgen.visible = false; // dibawa Nadia masuk V031 tertutup, dibuka di ujung meja; bukan sudah terbuka prematur
  const labelSatuan = d2SingleLabel(r, -2.92, 1.06, -0.9); labelSatuan.scale.setScalar(1.5); labelSatuan.visible = false; // diambil dari tumpukan V033
  d2Package(r, -2.35, 0.92, -1.05, 0.1, 0.85, "PAKET", 2).name = "paket-terakhir"; // paket terakhir ditumpuk Dimas V035
  const dimas: CharSpec = { who: "Dimas", x: -0.55, z: -1.74, expr: "smile", facing: -1 };
  dimas.handR = handTo(cam, dimas, [-0.32, 1.0, -1.16]); dimas.handL = [-95, 440]; // tangan Dimas di counter siap melayani antrean
  const wargaBeras: CharSpec = { who: "extra:21", x: -1.62, z: -0.34, expr: "neutral", facing: 1 }; // warga desa (Gate3-v9: beda dari extra kantor)
  wargaBeras.handL = [-118, 405]; wargaBeras.handR = [118, 405]; // dua tangan di sisi luar karung, tidak menembus
  const [sx, sy, sz] = HW(wargaBeras, [0, 405]);
  d2Sack(r, sx, sy - 0.24, sz + 0.1, 0.62, "#e8dcc2", "karung-beras-warga"); // karung terangkat di tangan pemiliknya, label BERAS terbaca
  handDotAt(r, "extra:21", [sx - 0.27, sy - 0.02, sz + 0.24]); handDotAt(r, "extra:21", [sx + 0.27, sy - 0.02, sz + 0.24]);
  const wargaBaju: CharSpec = { who: "extra:22", x: -0.42, z: -0.62, expr: "smile", facing: -1 };
  wargaBaju.handL = [-132, 400]; wargaBaju.handR = [132, 400]; // Gate3-v15: memegang paket baju di depan badan sejak antre, tangan di sisi luar paket
  const [bx5, by5, bz5] = HW(wargaBaju, [0, 400]);
  d2ClothesPackage(r, bx5, by5 - 0.24, bz5 + 0.08, -0.06);
  handDotAt(r, "extra:22", [bx5 - 0.27, by5 - 0.04, bz5 + 0.3]); handDotAt(r, "extra:22", [bx5 + 0.27, by5 - 0.04, bz5 + 0.3]);
  const wargaTarif: CharSpec = { who: "extra:23", x: 2.56, z: -0.3, expr: "neutral", facing: 1 }; // Gate3-v21: geser kanan 0,16 — batang jari lama melintasi huruf r "Luar kota" px981-987; kini melintasi celah kota/Rp px1014, baris utuh terbaca (5)
  wargaTarif.handL = [-150, 740]; // tangan px1021,279 di dalam muka papan, bebas kepala (pusat px1088)
  wargaTarif.handR = [90, 380];
  pointFinger(r, HW(wargaTarif, wargaTarif.handL), 2.1, "extra:23"); // ujung jari px1009,254 di dalam papan TARIF ONGKIR px953-1063,146-294, sumbu ke kiri-atas isi papan (5)
  const nadia: CharSpec = { who: "Nadia", x: 1.2, z: -0.5, expr: "smile", facing: -1 }; // kepala bebas layar laptop di kanannya
  nadia.handL = handTo(cam, nadia, [2.24, 0.95, -0.85]); // satu tangan di tepi depan keyboard, lengan di bawah layar tidak menutup teks
  contactArm(r, nadia, -1, [2.24, 0.96, -0.82]);
  nadia.handR = [95, 380]; penAt(r, HW(nadia, nadia.handR), "#e8a13a", "pulpen-nadia", -0.7, 0.02).visible = false; // pulpen Nadia tidak di agen (tidak di naskah Beat 5)
  const dontol: CharSpec = { who: "Dontol", x: 0.75, z: -0.48, expr: "pensive", facing: -1, headTilt: 5 }; // celah buku-laptop, halaman buku bebas torso
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [28, 478]; // Gate3-v13: tangan kanan di tepi kanan buku kecilnya, tidak melintasi badan
  penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.95).visible = false; // di saku sampai V034
  const bukuKecilTerbukaAgen = holdBook(r, { ...dontol, handL: undefined, handR: undefined }, 448, "Catatan", ["430 + 380"], true, "810", ["paket"]);
  bukuKecilTerbukaAgen.name = "buku-kecil-terbuka"; bukuKecilTerbukaAgen.visible = false; // dibuka saat mencatat V034
  const agenTertutup = d2Book(r, -1.55, 0.96, -1.18, 0.15, 0.04, { ...BOOK_AGEN, w: 0.52, name: "buku-catatan-agen-tertutup", title: "Agen Sukamaju", lines: [] }); // v8 di tepi depan counter samping tumpukan paket, terbaca sejak V031
  void agenTertutup; // tergeletak belakang meja samping tumpukan paket sejak awal V031, digeser ke tengah V033
  pocketAt(r, dontol, [58, 440], "kosong"); // pulpen di saku sampai dikeluarkan V034
  // v7 varian laptop agen satu baris besar bergantian sinkron buku (A164/A165)
  for (const [nm, ln] of [["laptop-agen-h01", "AGN-SKM-01|430 paket"], ["laptop-agen-h02", "AGN-SKM-02|380 paket"], ["laptop-agen-catatan", "Pindah|3 November"]] as const) {
    const lv = d2Laptop(r, 1.98, 0.92, -1.05, 0, 1.85, [ln], nm); lv.scale.setScalar(1.3); lv.visible = false; // v11 segaris laptop Nadia hasil walk+open (x1,78), teks satu baris lebih besar
  }
  chars(r, cam, "interiorSenja", [dimas, wargaBeras, wargaBaju, wargaTarif, nadia, dontol]);
};

// ---------- lokasi 6: teras malam ----------
const setTeras = (r: G, cam: V3, antar = false) => {
  d2Ground(r, "kampung");
  d2House(r, 0.6, -4.35, { winPane: "#ffd9a0" });
  d2Tree(r, -6.2, -2.0, 1.0); d2Tree(r, 6.4, -1.5, 0.88);
  const moon = d2Sph(r, 0.5, 6.5, 6.4, -14, "#e8e2d0"); moon.material = new THREE.MeshBasicMaterial({ color: "#e8e2d0" }); moon.layers.set(NOINK);
  d2Bench(r, 0.85, -2.24, 0, 2.0, 0.42); // Gate3-v22: bangku di tepi lantai teras (muka dudukan z-2,0 = tepi slab), bangku+dua figur duduk maju 0,38 segaris — sepatu tidak lagi buntung di bawah slab teras top y0,14 (6/25)
  const st = d2Table(r, 0.85, 0.6, 0.95, -1.88, "#8a5f3d", 0.58); void st; // v7 meja kecil di samping Dontol (kanan, depan bangku), target teh terbaca
  d2LampHang(r, 0.55, -2.05, 2.75, "#a8725a", true, 0.85); // lampu teras masuk frame di atas mereka: sumber cahaya malam TERLIHAT (temuan 5, bulb px 640,89)
  d2LightPool(r, 0.55, 0.02, -2.35, 1.6);
  d2Fence(r, -8.5, -2.7, 1.9); d2Fence(r, 2.7, 8.5, 1.9);
  const dontol: CharSpec = { who: "Dontol", x: 0.42, z: -1.9, mode: "sit", expr: "pensive", facing: 1, headTilt: 8 }; // Gate3-v22: ikut bangku maju 0,38, dua sepatu menapak paving px497-709 (6/25); pantat di dudukan, paha mendatar, betis tegak
  holdBook(r, dontol, 392, "Catatan", ["besok bicara..."], true, "besok", ["bicara..."]);
  if (!antar) {
    d2TeaGlass(r, 0.95, 0.59, -1.88).scale.setScalar(1.35); // teh terparkir di meja kecil samping Dontol
    chars(r, cam, "night", [
      dontol,
      { who: "BuLastri", x: 1.32, z: -1.9, mode: "sit", expr: "smile_closed", facing: -1 } // Gate3-v22: ikut bangku maju 0,38 — betis jauh z-1,97 di depan tepi slab z-2,0, dua sepatu menapak px752-974, tangan pangkuan tidak berubah (6); senyum mendukung tanpa air mata
    ]);
  } else {
    const lastri: CharSpec = { who: "BuLastri", x: 1.52, z: -1.92, expr: "smile", facing: -1, handL: [-54, 428], handR: [54, 428] };
    const [tx, ty, tz] = HW(lastri, [0, 432]);
    const tray = d2Cyl(r, 0.17, 0.15, 0.02, tx, ty - 0.014, tz + 0.06, "#8a5f3d", 22); tray.name = "nampan-teh"; tray.visible = false; // v16 nampan kayu di depan badan
    const trayRim = d2Cyl(r, 0.175, 0.175, 0.012, tx, ty - 0.002, tz + 0.06, "#a8724a", 22); trayRim.name = "nampan-teh"; trayRim.visible = false; // bibir nampan
    const tehAntar = d2TeaGlass(r, tx, ty - 0.002, tz + 0.06); tehAntar.scale.setScalar(1.35); tehAntar.visible = false; // gelas di tengah nampan, tampil saat diantar
    handDotAt(r, "BuLastri", [tx - 0.15, ty - 0.03, tz + 0.1]); // dua tangan simetris menggenggam tepi nampan
    handDotAt(r, "BuLastri", [tx + 0.15, ty - 0.03, tz + 0.1]);
    chars(r, cam, "night", [dontol, lastri]);
  }
};

// ---------- bukti interaksi ----------
const setBukuStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  rapatShell(r, "380");
  const dontol: CharSpec = { who: "Dontol", x: 0.95, z: -1.32, mode: "sit", expr: step === 2 ? "smile" : "pensive", facing: -1, headTilt: step === 1 ? 9 : 5 };
  if (step === 0) { // ambil: pulpen sejak awal di atas buku tertutup, tangan menggenggam badannya
    d2Book(r, 0.85, 0.78, -1.02, -0.1, 0.05, { ...BOOK_SMALL, title: "Catatan", lines: [] });
    dontol.handR = penTipHand(cam, dontol, [0.95, 0.84, -1.0], -0.7, 0);
    contactArm(r, dontol, 1, penTipAt(r, [0.95, 0.84, -1.0], "#2a3a8c", "pulpen-dontol", -0.7, 0));
    dontol.handL = handTo(cam, dontol, [0.74, 0.83, -1.02]); handDotAt(r, "Dontol", [0.74, 0.84, -0.94]); // tangan lain kontak sampul buku
  } else if (step === 1) { // pakai: buku terbuka, ujung pulpen kontak halaman kanan menulis "Jumat ini"
    d2Book(r, 0.85, 0.78, -1.02, -0.1, 2.72, { ...BOOK_SMALL, title: "Catatan\nDontol", lines: ["Jumat ini"], leftTitle: "Senin", leftLines: ["380?"] });
    dontol.handR = penTipHand(cam, dontol, [0.92, 0.84, -1.0], -0.95);
    contactArm(r, dontol, 1, penTipAt(r, [0.92, 0.84, -1.0], "#2a3a8c", "pulpen-dontol", -0.95));
    dontol.handL = handTo(cam, dontol, [0.72, 0.83, -1.04]); handDotAt(r, "Dontol", [0.72, 0.84, -0.96]);
  } else { // parkir: buku tertutup, pulpen di atas sampul, tangan lepas di meja samping buku
    d2Book(r, 0.85, 0.78, -1.02, -0.1, 0.04, { ...BOOK_SMALL, title: "Catatan", lines: [] });
    d2Pen(r, 0.92, 0.83, -0.98, 0.9, "#2a3a8c", "pulpen-dontol"); // pulpen parkir di atas buku
    dontol.handR = handTo(cam, dontol, [0.98, 0.86, -0.98]); handDotAt(r, "Dontol", [0.98, 0.87, -0.9]); // v16 tangan di sampul buku tertutup
    dontol.handL = handTo(cam, dontol, [0.72, 0.84, -1.0]); handDotAt(r, "Dontol", [0.72, 0.85, -0.92]);
  }
  chars(r, cam, "interiorDay", [dontol]);
};
const setLaptopStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  nadiaShell(r);
  // parkir Selasa pagi: laptop TETAP TERBUKA di meja Nadia (skrip Beat 4)
  const lid = step === 0 ? 1.2 : 1.85; // separuh buka tapi teks layar terbaca (frame 10)
  d2Laptop(r, -1.02, 0.78, -1.0, 0, lid, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.12); // Gate3-v17: skala laptop wajar 10/11, font dipertahankan
  const nadia: CharSpec = { who: "Nadia", x: -0.68, z: -1.5, mode: "sit", expr: step === 1 ? "shock" : "neutral", facing: -1 };
  if (step === 0) { // ambil/buka: tangan kontak tepi atas tutup laptop, pulpen terparkir di meja
    nadia.handL = handTo(cam, nadia, [-0.86, 0.97, -1.0]);
    nadia.handR = [-35, 345];
    d2Pen(r, -0.62, 0.8, -0.7, 0.8, "#e8a13a", "pulpen-nadia");
  } else if (step === 1) { // pakai: ujung pulpen tepat di baris AGN-SKM-02 di layar (bukan sticky note)
    nadia.handR = penTipHand(cam, nadia, [-0.76, 0.9, -0.96], 2.35, 0.02); // Gate3-v17: ujung margin kanan bawah layar, teks bebas
    contactArm(r, nadia, 1, penTipAt(r, [-0.76, 0.9, -0.96], "#e8a13a", "pulpen-nadia", 2.35, 0.02, 1.0));
    handDotAt(r, "Nadia", [-0.70, 0.85, -0.9], 0, 0.03); // genggaman terlihat memegang pulpen (11)
    nadia.handL = [-120, 350];
  } else { // parkir: laptop tetap terbuka, pulpen kembali di meja, tangan di keyboard
    d2Pen(r, -0.62, 0.8, -0.7, 0.8, "#e8a13a", "pulpen-nadia");
    nadia.handL = [-120, 350];
    nadia.handR = [-30, 345];
  }
  const dontol: CharSpec = { who: "Dontol", x: step === 2 ? 0.42 : 0.18, z: -1.2, expr: "pensive", facing: -1, headTilt: 5,
    ...(step === 2 ? { mode: "stroll" as const, phase: 0.22 } : {}) }; // Gate3-v15: berjalan kembali utuh dalam frame
  if (step === 2) holdBookOne(r, dontol, -1, 452, "Catatan", ["Jumat ini"]); // buku kecil tergenggam satu tangan saat berjalan
  else holdBook(r, dontol, 448, "Catatan", ["430 + 380"]);
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setCatatanStep = (r: G, cam: V3, step: 0 | 1 | 2 | 3) => {
  d2Room(r, "#e8d8b8", "#9c7c5c", 9, 7.5, 3.1, undefined, "#7a8c62");
  d2Window(r, -2.5, 1.95, -3.63, 2.2, 1.4, "#2a3a66");
  d2LampHang(r, 0.4, -0.55, 3.1, "#a8725a", true, 1.34); // Gate3-v14: bohlam masuk frame close catatan
  d2Table(r, 3.5, 1.15, 0.6, -0.65, "#a8724a"); // meja lebih lebar: buku agen + buku kecil bebas piring (Gate3-v9)
  d2Chair(r, 0.42, -1.55, 0, "#7a8c62"); d2Chair(r, 1.35, -1.55, 0, "#7a8c62");
  d2PlateSet(r, 0.38, 0.78, -0.85); d2PlateSet(r, 1.32, 0.78, -0.85, 0, step === 3); // piring bebas buku di kedua sisi
  d2FoodCenter(r, -0.45, 0.78, -0.28); d2LightPool(r, 0.6, 0.79, -0.52, 0.6); // pool di dalam meja catatan
  d2Chair(r, -0.55, 0.72, Math.PI - 0.2, "#7a8c62"); d2Chair(r, 2.15, 0.78, Math.PI + 0.2, "#7a8c62"); // sandaran kursi foreground depth
  d2TeaGlass(r, 1.85, 0.79, -0.3); d2Sph(r, 0.12, -0.15, 0.89, -0.25, "#2e6b7a", 0.85); // teko+gelas baris depan meja
  const dimas: CharSpec = { who: "Dimas", x: 0.42, z: -1.45, mode: "sit", expr: step === 1 || step === 3 ? "smile" : "neutral", facing: 1 };
  if (step === 0) d2Book(r, 0.9, 0.78, -1.14, 0.1, 0.05, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] }); // di antara dua piring, tidak menimpa
  else if (step === 1) d2Book(r, 0.9, 0.88, -1.14, 0.1, 2.72, { // halaman DEPAN dulu: kode lama 01 (still 14), stand miring menghadap kamera: teks terbaca frame penuh (Gate3-v11)
    ...BOOK_AGEN, w: 0.38, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["September-2 November", "total 430 paket"], tilt: 0.55,
  });
  else if (step === 3) d2Book(r, 0.9, 0.88, -1.14, 0.1, 2.72, { // still 68: halaman kode baru 02 + catatan pindah UTUH terbaca
    ...BOOK_AGEN, w: 0.38, title: "Agen Sukamaju\nAGN-SKM-02",
    lines: ["Pindah ke sebelah", "balai desa, 3 November", "3-30 November", "total 380 paket"], tilt: 0.55,
  });
  else d2Book(r, 0.9, 0.78, -1.14, 0.1, 0.04, { ...BOOK_AGEN, title: "Agen Sukamaju", lines: [] }); // kembali di antara piring
  if (step === 0) { dimas.handR = handTo(cam, dimas, [1.06, 0.85, -1.1]); dimas.handL = handTo(cam, dimas, [0.74, 0.85, -1.1]); } // dua tangan mengambil buku di meja
  else if (step === 1) { // Gate3-v17: dua tangan Dimas di sudut BAWAH luar halaman, total 430 paket bebas blob (14)
    dimas.handR = handTo(cam, dimas, [1.26, 0.85, -1.0]); dimas.handL = handTo(cam, dimas, [0.54, 0.85, -1.0]);
    handDotAt(r, "Dimas", [1.27, 0.86, -0.92]); handDotAt(r, "Dimas", [0.53, 0.86, -0.92]);
  }
  else if (step === 3) { dimas.handR = handTo(cam, dimas, [1.28, 1.12, -1.05]); dimas.handL = handTo(cam, dimas, [0.54, 0.85, -1.0]);
    handDotAt(r, "Dimas", [1.29, 1.13, -0.97]); handDotAt(r, "Dimas", [0.53, 0.86, -0.92]); } // Gate3-v17: tangan membalik sudut atas LUAR halaman 02, kode/teks bebas (68)
  else { // parkir: sendok Diletakkan di samping piring (PlateSet), tangan lepas di meja
    dimas.handR = handTo(cam, dimas, [0.62, 0.8, -0.82]); dimas.handL = [-70, 340];
  }
  const dontol: CharSpec = { who: "Dontol", x: 1.38, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 7 };
  if (step === 3) { // Dontol mencatat kode di buku kecilnya di meja (beda dari sendok di 14)
    d2Book(r, 1.7, 0.78, -1.06, -0.08, 2.72, { ...BOOK_SMALL, title: "Catatan", lines: ["AGN-SKM-02"], leftTitle: "kode lama?", leftLines: ["01 = 430"] }); // rapat ke Dontol, kanan piringnya (Gate3-v11 frame 68)
    dontol.handR = penTipHand(cam, dontol, [1.84, 0.82, -1.02], -0.95);
    contactArm(r, dontol, 1, penTipAt(r, [1.84, 0.82, -1.02], "#2a3a8c", "pulpen-dontol", -0.95)); // Gate3-v17: ujung pulpen margin bawah halaman kecil, AGN-SKM-02 utuh (68)
    dontol.handL = handTo(cam, dontol, [1.55, 0.82, -1.04]); handDotAt(r, "Dontol", [1.54, 0.83, -0.96]); // tangan lain sudut bawah halaman
  } else {
    dontol.handL = [-85, 340];
    dontol.handR = handTo(cam, dontol, [1.44, 0.96, -0.85]);
    spoonAt(r, HW(dontol, dontol.handR), "sendok-dontol"); // sendok Dontol berhenti di atas piringnya
  }
  if (step !== 3) { // buku kecil+pulpen Dontol (toggle dinamis V019)
    d2Book(r, 1.7, 0.78, -1.06, -0.08, 2.72, { ...BOOK_SMALL, title: "Catatan", lines: ["AGN-SKM-02"], leftTitle: "kode lama?", leftLines: ["01 = 430"] });
    d2Pen(r, 1.84, 0.84, -1.0, 0.9, "#2a3a8c", "pulpen-dontol");
  }
  chars(r, cam, "interiorLamp", [dimas, dontol]);
};
const setLabelStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  agenShell(r);
  // Rangkaian Beat 5 (temuan 2, Gate3-v8): 16 tangan Dimas MENGAMBIL label
  // dari tumpukan (label terangkat nempel tangan), 17 tangan Dimas MENEMPEL
  // label ke muka paket baju yang dipegang pemiliknya di counter, 18 label
  // tertempel + pemilik MENGANGKAT paketnya + karung beras sudah BERGESER ke
  // sisi rak dengan tangan Dimas menepuknya. Dimas rapat counter, lengan
  // wajar (tidak ada lengan melintasi badan pemilik paket).
  d2LabelStack(r, -1.42, 0.92, -0.92).scale.setScalar(1.6); // Gate3-v19: LABEL besar utuh bebas kepala warga beras kiri (16), bebas badan Dimas
  const dimas: CharSpec = { who: "Dimas", x: step === 0 ? -0.85 : step === 1 ? -0.35 : -1.85, z: step === 1 ? -1.5 : -1.7, expr: step === 2 ? "smile" : "neutral", facing: 1 }; // Gate3-v17: kepala Dimas bebas pemilik/label
  const owner: CharSpec = { who: "extra:22", x: step === 2 ? 0.55 : step === 1 ? 0.72 : 0.3, z: -0.5, expr: "smile", facing: -1 }; // Gate3-v19: pemilik step1 geser kanan, paket+label bebas wajahnya (garis mulut 17 hilang)
  if (step === 0) { // ambil label dari tumpukan
    dimas.handL = handTo(cam, dimas, [-1.12, 1.3, -1.05]); // label terangkat bebas tumpukan label, kode kecil utuh tidak kepotong (16)
    const [lx, ly, lz] = HW(dimas, dimas.handL);
    d2SingleLabel(r, lx - 0.02, ly - 0.04, lz + 0.16, 0, 1.35); // label terangkat di tangan, teks ke kamera
    contactArm(r, dimas, -1, [lx + 0.12, ly + 0.06, lz + 0.2]); // genggaman di tepi kanan label, teks bebas
    dimas.handR = [-85, 440];
  } else if (step === 1) { // tempel label ke muka paket
    d2Sack(r, -2.35, 0.92, -1.35, 0.45, "#e8dcc2", "karung-beras-warga"); // Gate3-v20: geser kanan masuk frame, BERAS utuh bebas tepi rak + jahitan di luar stempel (17)
    d2ClothesPackage(r, 0.05, 0.92, -0.88, 0.08).scale.setScalar(1.1); // Gate3-v19: paket geser kiri, muka paket+label utuh bebas kepala pemilik (17)
    d2SingleLabel(r, 0.05, 1.04, -0.8, 0, 1.42); // label utuh di muka depan paket, bebas badan pemilik
    dimas.handR = handTo(cam, dimas, [-0.08, 1.14, -0.8]); // tangan menekan sudut atas label, teks bebas
    contactArm(r, dimas, 1, [-0.08, 1.14, -0.78]); // lengan oranye bahu-siku-tangan ke label, tidak melintasi mulut pemilik
    dimas.handL = [-90, 440];
  } else { // selesai: beras di sisi rak, pemilik mengangkat paket berlabel
    d2Sack(r, -2.2, 0.92, -1.25, 0.45, "#e8dcc2", "karung-beras-warga"); // Gate3-v20: BERAS utuh IN frame bebas tumpukan label + jahitan di luar stempel (18)
    dimas.handR = handTo(cam, dimas, [-2.12, 1.18, -1.18]); // tangan menepuk karung yang baru digeser
    dimas.handL = [-90, 440];
    owner.handL = [-132, 400]; owner.handR = [132, 400]; // tangan di sisi luar paket, lengan tidak menembus kotak
    const [px, py, pz] = HW(owner, [0, 400]);
    d2ClothesPackage(r, px, py - 0.24, pz + 0.08, -0.06);
    d2SingleLabel(r, px, py - 0.06, pz + 0.3, 0, 1.42); // label tertempel di muka paket terangkat, teks besar terbaca
    handDotAt(r, "extra:22", [px - 0.27, py - 0.06, pz + 0.3]); // jari menggenggam tepi luar paket di muka label
    handDotAt(r, "extra:22", [px + 0.27, py - 0.06, pz + 0.3]);
  }
  const extraChars: CharSpec[] = [];
  if (step === 1) { // pemilik memegang sisi paketnya di tepi counter
    owner.handL = handTo(cam, owner, [0.3, 1.06, -0.82]); owner.handR = [95, 345]; // tangan menggenggam tepi paketnya di counter, bebas wajah
  } else if (step === 0) { // Gate3-v15: pemilik memegang paket baju di depan badan sejak antre + pemilik beras memegang karungnya
    owner.handL = [-132, 400]; owner.handR = [132, 400];
    const [px0, py0, pz0] = HW(owner, [0, 400]);
    d2ClothesPackage(r, px0, py0 - 0.24, pz0 + 0.08, -0.06);
    handDotAt(r, "extra:22", [px0 - 0.27, py0 - 0.04, pz0 + 0.3]); handDotAt(r, "extra:22", [px0 + 0.27, py0 - 0.04, pz0 + 0.3]);
    const beras16: CharSpec = { who: "extra:21", x: -1.85, z: -0.42, expr: "neutral", facing: 1, handL: [-118, 405], handR: [118, 405] }; // BERAS utuh IN frame + bebas tumpukan label (16)
    const [sx16, sy16, sz16] = HW(beras16, [0, 405]);
    d2Sack(r, sx16, sy16 - 0.24, sz16 + 0.1, 0.62, "#e8dcc2", "karung-beras-warga");
    handDotAt(r, "extra:21", [sx16 - 0.27, sy16 - 0.02, sz16 + 0.24]); handDotAt(r, "extra:21", [sx16 + 0.27, sy16 - 0.02, sz16 + 0.24]);
    extraChars.push(beras16);
  }
  const penanya: CharSpec = { who: "extra:23", x: 1.23, z: -0.55, expr: "neutral", facing: 1, handR: [175, 725], handL: [-85, 380] }; // Gate3-v20: tangan px1088,256 di bawah tepi bawah papan, bebas kepala (pusat px967) (16/17/18)
  pointFinger(r, HW(penanya, penanya.handR!), 2.35, "extra:23"); // ujung jari px1066,224 di dalam papan px1049-1180,75-253, sumbu kiri-atas ke isi papan (rz0,95 lama menunjuk kanan-atas keluar papan)
  chars(r, cam, "interiorSenja", [dimas, owner, penanya, ...extraChars]);
};
const setMotorStep = (r: G, cam: V3, step: 0 | 1 | 2) => {
  d2Ground(r, "kampung");
  d2House(r, 0.4, -4.8, { winPane: "#ffd9a0" });
  d2Tree(r, -6.2, -2.2, 1.0); d2Tree(r, 6.6, -1.7, 0.88);
  d2Fence(r, -8.5, -3.0, 2.1); d2Fence(r, 3.0, 8.5, 2.1);
  if (step === 0) { // ambil: helm biru di dua tangan SETINGGI PINGGANG (temuan 6: dulu kubah+stripe di mulut/dada)
    d2Motor(r, -0.95, -0.85, 0.25, { lean: 0.1 });
    const dontol: CharSpec = { who: "Dontol", x: 0.62, z: -0.95, expr: "neutral", facing: -1, handL: [-88, 362], handR: [88, 362] };
    const [hx, hy, hz] = HW(dontol, [0, 362]);
    const helm = d2Helmet(r, hx, hy - 0.04, hz + 0.07, 0.25); // dua tangan tepat di rim samping helm
    handDotAt(r, "Dontol", [hx - 0.19, hy + 0.01, hz + 0.13]);
    handDotAt(r, "Dontol", [hx + 0.19, hy + 0.01, hz + 0.13]);
    helm.rotation.x = 0.12; // visor+band merah terbaca helm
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
  for (let i = 0; i < 5; i++) d2Sack(r, -3.4 + i * 0.8, 0, -1.1, 1.0, i % 2 ? "#d9c49a" : "#cbb489"); // Gate3-v21: baris sama persis 59/71 — label foreground utuh px32-259 + 356-583, label karung kiri keluar frame utuh (tidak kepotong), badan karung terakhir bebas kaki Dontol kecil px705/789 (22)
  d2Bench(r, 1.62, -2.48, 0, 1.7, 0.34); // Gate3-v22: bangku+Bu Lastri maju 0,12 segaris (dudukan 0,34 + relasi duduk sama persis v21) — sepatu jauh z-2,17 di depan tepi lantai teras z-2,25 (22)
  mejaKecilFlashback(r, false); // meja kecil asal buku, kini kosong sesudah diambil Pak Darma
  // Beat 2 (temuan 1, Gate3-v8): Pak Darma menyerahkan buku dengan kontak
  // tangan di tepi atas sampul, Dontol kecil MENERIMA DUA TANGAN di sudut
  // bawah buku setinggi PINGGANG (dulu pusat buku setinggi dagu = di mulut),
  // pensil pendek kuning TERJEPIT TEGAK di tepi sampul dengan klip penahan.
  const darma: CharSpec = { who: "PakDarma", x: 0.14, z: -1.42, expr: "smile", facing: 1 };
  const kid: CharSpec = { who: "DontolKid", x: 0.55, z: -1.32, expr: "smile", facing: -1, headTilt: 5 };
  kid.handL = [-52, 242]; kid.handR = [52, 242]; // dua tangan di sudut bawah buku
  const [bx, by, bz] = HW(kid, [0, 300]); // pusat buku 0,49 m di pinggang anak, wajah bebas
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title: "Catatan", lines: [], open: false });
  bk.rotation.y = handYaw(kid.x, kid.z);
  const pencil = d2Pencil(r, bx + 0.068, by, bz + 0.04, 0); pencil.rotation.z = Math.PI / 2 - 0.07; // pensil tegak terjepit di tepi kanan sampul
  d2Box(r, 0.045, 0.03, 0.02, bx + 0.068, by + 0.045, bz + 0.045, "#2a2438"); // klip penahan pensil di sampul
  darma.handR = handTo(cam, darma, [bx - 0.05, by + 0.12, bz]); // tangan Pak Darma kontak tepi atas sampul saat menyerahkan
  darma.handL = [-95, 290];
  const bukuTerbukaKid = holdBook(r, { ...kid, handL: undefined, handR: undefined }, 320, "Catatan", ["karung"], true, "hari ini", ["padi: 6"]);
  bukuTerbukaKid.name = "buku-kecil-terbuka"; bukuTerbukaKid.visible = false;
  chars(r, cam, "golden", [
    darma, kid,
    { who: "BuLastri", x: 1.32, z: -2.09, mode: "sit", expr: "smile", facing: -1 }, // Gate3-v22: TANPA override handL/R, telapak pangkuan toon sit tidak berubah; 0,39 di depan pusat bangku seperti 71, betis jauh z-2,17 + ujung sepatu z-2,21 di depan tepi slab teras z-2,25 = sepatu jauh menapak px823-882 seperti 59/70/71; bebas tiang teras x1,8 (22)
    ...anakPagar(),
  ]);
};
const setPonsel = (r: G, cam: V3, close = false) => {
  nadiaShell(r);
  d2Laptop(r, close ? -0.72 : -1.0, 0.78, -1.0, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.18); // Gate3-v17: laptop utuh IN frame close 46, tidak kepotong tepi kiri
  const dontol: CharSpec = { who: "Dontol", x: 0.42, z: close ? -1.15 : -0.95, expr: "shock", facing: -1 }; // wide 23 lebih dekat kamera: pesan terbaca
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [148, 432]; // Gate3-v13: tangan sudut bawah ponsel, seluruh teks Raka terbaca
  const [phx, phy, phz] = HW(dontol, dontol.handR);
  const yaw = handYaw(dontol.x, dontol.z);
  // pusat ponsel di kiri-atas titik genggam: sudut bawah-kanan ponsel di tangan
  phoneAt(r, [phx - Math.cos(yaw) * 0.062, phy + 0.032, phz + Math.sin(yaw) * 0.062], yaw, close ? 1.3 : 1.48); // dot genggaman di bawah kolom balasan, teks utuh
  handDotAligned(r, dontol, dontol.handR); // jari menggenggam tepi ponsel, segaris ujung lengan
  d2Pen(r, -0.62, 0.8, -0.7, 0.8, "#e8a13a", "pulpen-nadia"); // pulpen parkir, kontinuitas
  const nadia: CharSpec = { who: "Nadia", x: -0.5, z: -1.5, mode: "sit", expr: "neutral", facing: 1, tilt: close ? 7 : 5, handR: [130, 385], handL: [-110, 350] }; // condong ikut membaca dari samping
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setTepukBahu = (r: G, cam: V3) => {
  rapatShell(r, "810");
  d2Laptop(r, -1.35, 0.78, -0.78, 0, 0.04, null, "laptop-raka");
  d2Laptop(r, 0.3, 0.78, -0.85, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22);
  const raka: CharSpec = { who: "Raka", x: 1.12, z: -1.7, expr: "smile", facing: 1 };
  raka.handR = handTo(cam, raka, [1.58, 1.24, -1.6]); handDotAt(r, "Raka", [1.57, 1.25, -1.5]); // v16 telapak Raka kontak bahu Dontol
  raka.handL = [-80, 420];
  penAt(r, HW(raka, raka.handL), "#b03a2e", "pulpen-raka", -0.55, 0);
  const dontol: CharSpec = { who: "Dontol", x: 1.78, z: -1.68, expr: "relief", facing: -1 }; // Gate3-v15: senyum lega tanpa air mata
  holdBook(r, dontol, 448, "Catatan", ["810 paket"], false);
  const bukuTerbukaTepuk = holdBook(r, { ...dontol, handL: undefined, handR: undefined }, 448, "Catatan", ["810 paket"], true, "gabungan", [""]);
  bukuTerbukaTepuk.name = "buku-kecil-terbuka"; bukuTerbukaTepuk.visible = false;
  const sariTepuk: CharSpec = { who: "BuSari", x: -2.58, z: -0.24, mode: "sit", expr: "smile", facing: 1 };
  sariTepuk.handR = handTo(cam, sariTepuk, [-1.98, 0.82, -0.36]); sariTepuk.handL = [-70, 345];
  d2Pen(r, -1.98, 0.8, -0.36, 0.35, "#d92b2b", "pulpen-bu-sari", 1.45);
  chars(r, cam, "interiorDay", [
    sariTepuk,
    { who: "extra:0", x: -1.35, z: -1.45, mode: "sit", expr: "smile", facing: 1, handL: [-75, 345], handR: [75, 345] },
    { who: "extra:1", x: -0.45, z: -1.45, mode: "sit", expr: "smile", facing: 1, handL: [-75, 345], handR: [75, 345] }, // Gate3-v15: rekan saling pandang, tidak tertawa di rapat keputusan
    { who: "Nadia", x: 0.55, z: -1.45, mode: "sit", expr: "smile", facing: 1, handL: [-70, 350] },
    raka, dontol,
  ]); // rekan kantor extra duduk mengelilingi meja rapat akhir (temuan 7)
};
const setTarifWarga = (r: G, cam: V3) => {
  agenShell(r);
  d2LabelStack(r, -2.55, 0.92, -1.05).scale.setScalar(1.6); // Gate3-v15: karung+paket di tangan pemiliknya, bukan sudah di meja tanpa pemilik
  // warga penanya di SAMPING papan tarif, jari menunjuk tepi papan, kaki
  // melangkah berbalik PULANG tanpa paket (temuan 2)
  const warga: CharSpec = { who: "extra:23", x: 1.72, z: -0.82, expr: "neutral", facing: 1, mode: "stroll", phase: 0.22 }; // Gate3-v20: di ujung counter sisi pelanggan, badan+kaki utuh, papan tarif bebas di belakang kanan (26)
  warga.handR = [205, 705]; // tangan px835,301 di bawah tepi bawah papan, bebas kepala
  warga.handL = [-88, 392]; // tangan lain kosong: pulang tanpa membawa paket
  pointFinger(r, HW(warga, warga.handR), 2.35, "extra:23"); // ujung jari px815,277 di dalam papan px788-898,136-296, sumbu kiri-atas ke isi papan (rz0,95 lama ujung px827,303 di bawah papan menunjuk keluar) (26)
  const beras26: CharSpec = { who: "extra:21", x: -1.35, z: -0.45, expr: "neutral", facing: 1, handL: [-118, 405], handR: [118, 405] };
  const [sx26, sy26, sz26] = HW(beras26, [0, 405]);
  d2Sack(r, sx26, sy26 - 0.24, sz26 + 0.1, 0.62, "#e8dcc2", "karung-beras-warga"); // karung di tangan pemiliknya
  handDotAt(r, "extra:21", [sx26 - 0.27, sy26 - 0.02, sz26 + 0.24]); handDotAt(r, "extra:21", [sx26 + 0.27, sy26 - 0.02, sz26 + 0.24]);
  const baju26: CharSpec = { who: "extra:22", x: 0.35, z: -0.45, expr: "smile", facing: -1, handL: [-132, 400], handR: [132, 400] };
  const [bx26, by26, bz26] = HW(baju26, [0, 400]);
  d2ClothesPackage(r, bx26, by26 - 0.24, bz26 + 0.08, -0.06); // paket baju di tangan pemiliknya sejak antre
  handDotAt(r, "extra:22", [bx26 - 0.27, by26 - 0.04, bz26 + 0.3]); handDotAt(r, "extra:22", [bx26 + 0.27, by26 - 0.04, bz26 + 0.3]);
  chars(r, cam, "interiorSenja", [
    { who: "Dimas", x: -0.78, z: -1.85, expr: "smile", facing: 1, handL: [-90, 440], handR: [90, 445] }, // Dimas utuh di celah warga, tidak tertutup warga hijau
    beras26, baju26, warga,
  ]);
};
// lokasi yang hilang di v2
const setPerjalanan = (r: G, cam: V3) => {
  d2Ground(r, "kampung");
  d2House(r, 0.2, -4.9, { winPane: "#ffd9a0" }); // v7 rumah orang tua tengah-belakang: Dontol berjalan masuk pintunya membawa helm
  d2House(r, 4.8, -5.2, { winPane: "#ffd9a0" });
  d2Tree(r, -4.8, -3.4, 0.95); d2Tree(r, 4.9, -3.2, 0.88); d2Tree(r, -7.2, -1.8, 0.9); // pohon latar, tidak menutup motor
  d2Fence(r, -8.5, -3.2, 2.0); d2Fence(r, 3.2, 8.5, 2.0);
  d2Motor(r, -0.5, -0.95, 0, { lean: 0, standUp: true }); // jalan: standar naik
  const dontol: CharSpec = { who: "Dontol", x: -0.68, z: -0.7, expr: "smile", side: true, sideMode: "ride", sidePose: 1, hand: [540, 520] };
  d2Helmet(r, -0.62, 1.42, -0.68, Math.PI / 2);
  chars(r, cam, "golden", [dontol]);
};
const setMasukKantor = (r: G, cam: V3) => {
  nadiaShell(r);
  d2Table(r, 1.8, 0.9, -3.1, -0.4, "#7a6a58");
  d2Chair(r, -3.1, -1.15, 0);
  d2Laptop(r, -1.02, 0.78, -1.0, 0, 1.2, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.12); // Nadia sedang membuka laptop; staging sama persis meja-nadia, tanpa morph
  const lapBlank2 = d2Laptop(r, -1.02, 0.78, -1.0, 0, 1.2, null, "laptop-nadia-blank"); lapBlank2.scale.setScalar(1.12); lapBlank2.visible = false; // v8 layar kosong saat dibuka, data muncul sesudah mengetik
  d2Pen(r, -0.52, 0.82, -0.72, 0.8, "#e8a13a", "pulpen-nadia", 1.9); // pulpen parkir samping laptop sejak awal V022
  const nadia: CharSpec = { who: "Nadia", x: -0.68, z: -1.5, mode: "sit", expr: "smile", facing: 1 };
  nadia.handL = handTo(cam, nadia, [-0.86, 0.97, -1.0]); nadia.handR = [-35, 345]; // tangan kontak tepi tutup laptop
  const dontol: CharSpec = { who: "Dontol", x: 0.58, z: -0.62, expr: "neutral", facing: -1, mode: "stroll", phase: 0.22 };
  holdBookOne(r, dontol, -1, 448, "Catatan", ["AGN-SKM-01"]); // buku satu tangan sama seperti meja-nadia
  pocketAt(r, dontol, [58, 440], "kosong");
  pocketItem(r, dontol, "ponsel", "ponsel-di-saku");
  chars(r, cam, "interiorDay", [
    nadia, dontol,
    { who: "extra:5", x: 2.7, z: -2.92, mode: "sit", expr: "neutral", facing: -1 },
    { who: "extra:0", x: -3.1, z: -1.08, mode: "sit", expr: "neutral", facing: 1 },
  ]);
};
const setPresentasiSebulan = (r: G, cam: V3) => {
  rapatShell(r, "blank"); // grafik Rabu tidak boleh masih tampil sebulan kemudian
  d2Pen(r, -1.92, 0.82, -0.62, 0.35, "#d92b2b", "pulpen-bu-sari", 2.4); // pulpen Bu Sari di meja depannya
  const berkasSari = d2Box(r, 0.5, 0.04, 0.36, -2.0, 0.8, -0.85, "#fdfaf0", 0.15); berkasSari.name = "berkas-busari"; // berkas besar di meja depan Bu Sari
  d2Laptop(r, -1.35, 0.78, -0.85, 0, 0.04, null, "laptop-raka");
  d2Laptop(r, 0.3, 0.78, -0.85, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22);
  const dontol: CharSpec = { who: "Dontol", x: 2.45, z: -1.9, expr: "smile", facing: 0 }; // BERDIRI di depan ruangan samping ujung meja: badan utuh terbaca, bukan duduk di balik meja
  pocketAt(r, dontol, [58, 440], "kosong");
  pocketItem(r, dontol, "buku-dalam", "buku-di-saku");
  holdBook(r, dontol, 448, "Catatan", ["sebulan kemudian"], false); // sampul cokelat terbaca
  const bukuAjar = holdBook(r, { ...dontol, handL: undefined, handR: undefined }, 448, "Catatan", ["gabungan"], true, "810", ["paket"]);
  bukuAjar.name = "buku-kecil-ajar"; bukuAjar.scale.x = 0.55; bukuAjar.visible = false; // ditutup pelan V051 (ajar), ditutup penuh V052
  const bukuTerbukaSebulan = holdBook(r, { ...dontol, handL: undefined, handR: undefined }, 448, "Catatan", ["gabungan"], true, "810", ["paket"]);
  bukuTerbukaSebulan.name = "buku-kecil-terbuka"; bukuTerbukaSebulan.visible = false;
  { const pp = penAt(r, HW(dontol, [86, 470]), "#2a3a8c", "pulpen-dontol", -0.95); pp.scale.setScalar(1.8); pp.visible = false; } // pulpen menulis sebentar V050, tampil saat menulis
  const sariSebulan: CharSpec = { who: "BuSari", x: -2.38, z: -0.62, mode: "sit", expr: "smile", facing: 1 };
  sariSebulan.handR = handTo(cam, sariSebulan, [-1.92, 0.84, -0.62]); sariSebulan.handL = [-70, 345];
  chars(r, cam, "interiorDay", [
    sariSebulan,
    { who: "Raka", x: -1.35, z: -1.45, mode: "sit", expr: "neutral", facing: 1, handL: [-70, 350], handR: [70, 350] },
    { who: "extra:0", x: -0.45, z: -1.45, mode: "sit", expr: "neutral", facing: 1, handL: [-75, 345], handR: [75, 345] },
    { who: "Nadia", x: 0.55, z: -1.45, mode: "sit", expr: "smile", facing: -1, handL: [-70, 350] },
    { who: "extra:1", x: 1.35, z: -1.45, mode: "sit", expr: "pensive", facing: -1, handL: [-75, 345], handR: [75, 345] }, // menyimak, tidak tertawa
    dontol,
  ]); // rekan extra duduk mengelilingi meja presentasi sebulan
};
const setKeluarRuangan = (r: G, cam: V3) => {
  rapatShell(r, "blank");
  const dontol: CharSpec = { who: "Dontol", x: 0.55, z: -0.9, expr: "smile", facing: 1, mode: "stroll", phase: 0.22 };
  pocketAt(r, dontol, [58, 440], "buku"); // Gate3-v15: buku separuh masuk saku dada depan, bukan stiker punggung/samping
  const raka: CharSpec = { who: "Raka", x: -0.02, z: -0.95, expr: "smile", facing: 1 };
  raka.handR = handTo(cam, raka, [0.36, 1.24, -0.84]); handDotAt(r, "Raka", [0.35, 1.25, -0.74]); // v16 telapak kontak bahu Dontol
  const nadia: CharSpec = { who: "Nadia", x: 1.55, z: -1.05, expr: "smile", facing: -1, handL: [-118, 398], handR: [118, 398] };
  const [lx, ly, lz] = HW(nadia, [0, 438]);
  const lap = d2Laptop(r, lx, ly - 0.16, lz + 0.1, 0, 0.02, null, "laptop-nadia"); lap.scale.setScalar(1.3); // v16 laptop tertutup bervolume: alas+tutup+logo+engsel, dua tangan di sisi
  lap.rotation.set(-0.55, 0, -0.05);
  handDotAt(r, "Nadia", [lx - 0.24, ly - 0.1, lz + 0.2]); handDotAt(r, "Nadia", [lx + 0.24, ly - 0.1, lz + 0.2]); // genggaman dua tepi laptop
  chars(r, cam, "interiorDay", [
    raka, dontol, nadia,
    { who: "BuSari", x: -2.58, z: -0.24, mode: "sit", expr: "smile", facing: 1, handL: [-70, 345], handR: [85, 360] },
    { who: "extra:1", x: -1.6, z: -1.7, expr: "neutral", facing: 1, side: true, sideMode: "march", phase: 0.6 }, // identitas extra sama dengan rapat
  ]);
};
const setLayarClose = (mode: "380" | "810") => (r: G, cam: V3) => {
  rapatShell(r, mode);
  if (mode === "380") {
    const raka: CharSpec = { who: "Raka", x: -1.45, z: -2.5, expr: "grin", facing: 1 };
    raka.handR = [198, 708]; // ujung pulpen tepat di batang/teks 380, bukan bingkai layar
    penAt(r, HW(raka, raka.handR), "#b03a2e", "pulpen-raka", 0.55, -0.03);
    raka.handL = [-85, 400];
    chars(r, cam, "interiorDay", [raka]);
  } else {
    // momen skrip Beat 6: Dontol berdiri memegang buku, Nadia duduk laptop terbuka,
    // label gabungan 810 utuh di layar (bukan Raka mempresentasikan 810)
    d2Laptop(r, 1.0, 0.78, -1.05, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22); // v16 laptop samping, bukan blur foreground menutup layar
    const nadia: CharSpec = { who: "Nadia", x: 0.55, z: -1.5, mode: "sit", expr: "smile", facing: -1 };
    nadia.handL = handTo(cam, nadia, [0.78, 0.83, -0.84]); nadia.handR = handTo(cam, nadia, [1.04, 0.83, -0.84]);
    const dontol: CharSpec = { who: "Dontol", x: 1.75, z: -1.55, expr: "relief", facing: -1 }; // senyum lega tanpa air mata
    holdBook(r, dontol, 448, "Catatan", ["810 paket"], false);
    chars(r, cam, "interiorDay", [nadia, dontol]);
  }
};
const setPulpenSari = (r: G, cam: V3) => {
  rapatShell(r, "380");
  const sari: CharSpec = { who: "BuSari", x: -2.58, z: -0.24, mode: "sit", expr: "neutral", facing: 1 };
  sari.handR = penTipHand(cam, sari, [-1.95, 0.79, -0.4], -1.05); // ujung pulpen merah menyentuh permukaan meja foreground (ketuk terbaca)
  contactArm(r, sari, 1, penTipAt(r, [-1.95, 0.79, -0.4], "#d92b2b", "pulpen-bu-sari", -1.05, 0.03, 1.45)); // lengan menyambung siku->genggam
  sari.handL = [-70, 345];
  chars(r, cam, "interiorDay", [
    sari,
    { who: "extra:0", x: -1.0, z: -1.48, mode: "sit", expr: "neutral", facing: 1 },
  ]);
};
const setLaptopRakaBuka = (r: G, cam: V3) => {
  rapatShell(r, "810");
  d2Laptop(r, -1.02, 0.78, -0.82, 0, 1.1, ["AGN-SKM-02|Sep-Nov: 380 paket"], "laptop-raka").scale.setScalar(1.15); // Gate3-v17: laptop skala wajar
  const raka: CharSpec = { who: "Raka", x: -1.42, z: -1.28, mode: "sit", expr: "nervous", facing: -1 };
  raka.handR = handTo(cam, raka, [-0.76, 0.98, -0.82]); // Gate3-v17: tangan di tepi kanan LUAR tutup laptop, tidak ada ikon wajah di layar/teks bebas (49)
  contactArm(r, raka, 1, [-0.75, 0.99, -0.78]); // genggaman di tepi tutup, lengan tidak menembus layar
  raka.handL = [-95, 385];
  penAt(r, HW(raka, raka.handL), "#b03a2e", "pulpen-raka", -0.55, 0);
  chars(r, cam, "interiorDay", [raka]);
};
const setKarungHitung = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 6; i++) d2Sack(r, -2.62 + i * 0.75, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489"); // baris PADI utuh di frame, label tidak kepotong
  d2Bench(r, 2.78, -2.35, 0, 1.1, 0.42); // Gate3-v22: bangku+Bu Lastri maju 0,20 + kiri 0,17 segaris — sepatu jauh di depan tepi slab teras, sepatu dekat px1262 tetap IN frame (50)
  mejaKecilFlashback(r, true, 1.62, 0.3); // meja foreground turun di frame: kaki Bu Lastri + label PADI bebas tertutup meja (50)
  const kid: CharSpec = { who: "DontolKid", x: 0.7, z: -0.55, expr: "pensive", facing: -1, headTilt: 6 }; // Gate3-v19: mundur di celah dua label, torso+siku bebas teks PADI dua-duanya (50)
  kid.handL = [-140, 500]; // tangan terangkat menunjuk leher karung yang sedang dihitung, siku di atas label
  kid.handR = [45, 360]; // tangan kanan rapat badan, siku bebas label PADI karung terakhir
  const darma: CharSpec = { who: "PakDarma", x: 1.45, z: -0.7, expr: "smile", facing: -1 }; // bebas badan Bu Lastri + label karung terakhir (50)
  darma.handR = handTo(cam, darma, [1.3, 0.82, -0.85]); // menepuk karung terakhir
  darma.handL = [-90, 300];
  chars(r, cam, "golden", [
    kid, darma,
    { who: "BuLastri", x: 2.78, z: -2.08, mode: "sit", expr: "smile", facing: -1 }, // Gate3-v22: betis jauh z-2,21 di depan tepi slab z-2,25, dua sepatu menapak px1112-1262 di atas buku meja (y485), tangan pangkuan tidak berubah (50)
    ...anakPagar(),
  ]);
};
const setAgenGeser = (r: G, cam: V3) => {
  agenShell(r);
  // Wide agen Gate3-v10 (frame 51): SEMUA item skrip masuk terbaca dalam
  // satu frame — paket baju DI TANGAN warga pemilik + label di mukanya,
  // karung beras besar di counter kiri, tumpukan label, buku agen terbuka
  // miring di tengah, laptop kanan, papan tarif utuh di dinding kanan.
  d2LabelStack(r, -2.88, 0.92, -1.0).scale.setScalar(1.65); // Gate3-v17: label utuh bebas karung beras di wide
  d2Sack(r, -1.6, 0.92, -1.08, 0.55, "#e8dcc2", "karung-beras-warga"); // karung beras sudah digeser ke sisi rak, label BERAS terbaca
  d2Book(r, -0.12, 1.02, -1.18, -0.06, 2.72, { ...BOOK_AGEN, w: 0.5, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["total 430 paket"], tilt: 0.5 }); // Gate3-v20: halaman kanan berteks px564-644, bebas kepala Dontol (px659+) dan Dimas digeser kiri (51)
  const agenTertutupGeser = d2Book(r, -1.95, 0.94, -1.62, 0.15, 0.04, { ...BOOK_AGEN, name: "buku-catatan-agen-tertutup", title: "Agen Sukamaju", lines: [] });
  agenTertutupGeser.visible = false; // toggle dinamis slide buku V033
  d2Package(r, 2.15, 0.92, -1.62, 0.12, 0.8, "SUKAMAJU", 3); // tumpukan paket belakang kanan bebas laptop/tarif
  d2Laptop(r, 2.05, 0.92, -1.05, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22); // Gate3-v20: layar px879-961 bebas kepala Nadia (px852-) dan torso/siku warga tarif (px965+) (51)
  const dimas: CharSpec = { who: "Dimas", x: -0.45, z: -1.78, expr: "smile", facing: 1 }; // Gate3-v20: kepala bebas halaman kanan buku agen (51)
  dimas.handR = handTo(cam, dimas, [-0.08, 1.02, -1.22]); // tangan di punggung buku yang digeser ke tengah
  dimas.handL = handTo(cam, dimas, [-0.42, 0.98, -1.2]);
  const owner: CharSpec = { who: "extra:22", x: -0.72, z: -0.42, expr: "smile", facing: 1 };
  owner.handL = [-132, 400]; owner.handR = [132, 400]; // tangan di sisi luar paket
  const [px, py, pz] = HW(owner, [0, 400]);
  d2ClothesPackage(r, px, py - 0.24, pz + 0.08, -0.06);
  d2SingleLabel(r, px, py - 0.06, pz + 0.3, 0, 1.42); // label tertempel di muka paket di tangan warga
  handDotAt(r, "extra:22", [px - 0.27, py - 0.06, pz + 0.3]); // jari menggenggam tepi luar paket
  handDotAt(r, "extra:22", [px + 0.27, py - 0.06, pz + 0.3]);
  const nadia: CharSpec = { who: "Nadia", x: 1.2, z: -0.45, expr: "smile", facing: -1 }; // Gate3-v19: kepala bebas layar laptop + warga tarif, tidak bertumpuk Dontol
  nadia.handL = handTo(cam, nadia, [2.24, 0.95, -0.85]); // satu tangan di tepi depan keyboard, teks laptop bebas
  contactArm(r, nadia, -1, [2.24, 0.96, -0.82]);
  nadia.handR = [95, 380]; penAt(r, HW(nadia, nadia.handR), "#e8a13a", "pulpen-nadia", -0.7, 0.02);
  const dontol: CharSpec = { who: "Dontol", x: 0.75, z: -0.4, expr: "pensive", facing: -1, headTilt: 5 }; // celah buku-laptop, tidak menutup keduanya
  holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]);
  dontol.handR = [28, 478]; // Gate3-v13: tangan kanan di tepi kanan buku kecilnya, tidak melintasi badan
  penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -0.95);
  const penanyaPulang: CharSpec = { who: "extra:23", x: 2.56, z: -0.3, expr: "neutral", facing: 1, mode: "stroll", phase: 0.22 }; // Gate3-v21: geser kanan 0,16 sama frame 5 — jari melintasi celah kota/Rp px996, "Luar kota" utuh; berbalik pulang tanpa paket, torso bebas layar laptop (51)
  penanyaPulang.handL = [-150, 740]; penanyaPulang.handR = [90, 380]; // tangan px999,281 di dalam muka papan, bebas kepala (pusat px1064)
  pointFinger(r, HW(penanyaPulang, penanyaPulang.handL), 2.1, "extra:23"); // ujung jari px988,256 di dalam papan px940-1047,147-292, sumbu kiri-atas isi papan (51)
  chars(r, cam, "interiorSenja", [dimas, owner, nadia, dontol, penanyaPulang]);
};
const setBukuAgenClose = (page: "01" | "02") => (r: G, cam: V3) => {
  agenShell(r);
  // SATU buku catatan agen terbuka di counter, halaman dibalik bergantian:
  // 69 halaman 01 dulu (total 430), 52 halaman 02 + catatan pindah UTUH
  // (total 380). Laptop pembanding UTUH di dalam frame (tidak terpotong tepi),
  // tangan Nadia MEMBALIK sudut halaman, pulpen Dontol ukuran wajar berkontak
  // halaman buku kecilnya di jarak normal (temuan 4: dulu pulpen ungu raksasa
  // foreground tanpa kontak + laptop terpotong + tangan membalik tak terlihat).
  d2Laptop(r, -0.72, 0.92, -1.08, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22); // Gate3-v15: laptop pembanding besar, dua baris terbaca
  // buku agen di STAND MIRING menghadap kamera: halaman terbaca penuh
  // (temuan 3: dulu rata counter foreshortened tidak terbaca)
  d2Book(r, 0.34, 1.04, -1.16, -0.06, 2.72, page === "01"
    ? { ...BOOK_AGEN, w: 0.5, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["Sep-2 November", "total 430 paket"], tilt: 0.55 }
    : { ...BOOK_AGEN, w: 0.5, title: "Agen Sukamaju\nAGN-SKM-02",
        lines: ["Pindah ke sebelah", "balai desa, 3 November", "3-30 November", "total 380 paket"], tilt: 0.55 }); // v16 halaman besar, Sukamaju bebas pulpen // Gate3-v15: halaman besar miring ke kamera, angka terbaca
  const nadia: CharSpec = { who: "Nadia", x: 1.28, z: -0.42, expr: "smile", facing: -1 }; // badan bebas halaman buku agen
  nadia.handR = penTipHand(cam, nadia, [0.92, 0.93, -0.96], -0.6, 0.02); // ujung pulpen di margin kanan bawah LUAR halaman, balai desa/total paket bebas (52/69)
  contactArm(r, nadia, 1, penTipAt(r, [0.92, 0.93, -0.96], "#e8a13a", "pulpen-nadia", -0.6, 0.02, 1.0));
  nadia.handL = handTo(cam, nadia, [0.88, 1.1, -1.04]); handDotAt(r, "Nadia", [0.89, 1.11, -0.96]); // tangan kiri di tepi kanan luar buku agen, lengan tidak menyilang, teks bebas
  const dontol: CharSpec = { who: "Dontol", x: -1.02, z: -0.48, expr: "pensive", facing: 1, headTilt: 5 }; // Gate3-v13: utuh di frame 52/69
  holdBook(r, dontol, 448, "Catatan", ["AGN-SKM-01", "430 paket"], true, "AGN-SKM-02", ["380 paket"]); // buku kecil terbuka di samping Nadia
  dontol.handR = [78, 455]; // Gate3-v19: genggaman di margin kanan halaman, teks kanan utuh bebas pulpen/tangan (52/69)
  penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -1.35); // pulpen tegak di margin kanan, ujung kontak margin bawah halaman
  const dimas: CharSpec = { who: "Dimas", x: 0.05, z: -1.68, expr: "smile", facing: 1 };
  dimas.handL = handTo(cam, dimas, [-0.12, 0.98, -1.12]); dimas.handR = [95, 445]; handDotAt(r, "Dimas", [-0.13, 0.99, -1.03]); // tangan Dimas di tepi kiri buku agen // Dimas rapat counter menyaksikan pencocokan, lengan wajar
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
  // Gate3-v9 depth barisan bukti: kursi+tanaman foreground tepi, meja tengah
  d2Chair(r, -3.15, 1.55, Math.PI - 0.3, "#5a6f8c"); d2Chair(r, 3.2, 1.6, Math.PI + 0.3, "#7a2436");
  d2Plant(r, 3.55, 0.9, 1.2); d2Table(r, 2.6, 0.8, 0, -3.15, "#8a5f3d");
  // Gate3-v15 depth sheet ekspresi: panel dinding berlapis + karpet + buku di meja tengah
  for (const px of [-3.6, -1.8, 1.8, 3.6]) d2Box(r, 0.18, 3.15, 0.08, px, 1.57, -3.9, "#d9c49a");
  d2Box(r, 7.6, 0.02, 1.7, 0, 0.012, -0.55, "#5a7a72");
  d2Book(r, -0.7, 0.78, -3.15, 0.2, 0.04, { ...BOOK_AGEN, title: "Arsip", lines: [] });
  d2Package(r, 0.85, 0.78, -3.2, -0.15, 0.8, "PAKET", 2);
  const specs: CharSpec[] = EXPRS.map((e, i) => ({
    who, x: -2.52 + i * 0.72, z: -1.38 + (i % 2) * 0.26, expr: e, facing: 0, // Gate3-v19: grid rapat, plakat pensive utuh IN frame // Gate3-v17 depth: barisan bertingkat dua bidang, bukan satu garis datar
    look: e === "pensive" ? -0.9 : e === "sad" ? 0.3 : 0,
    headTilt: e === "pensive" ? 9 : e === "sad" ? 6 : e === "touched" ? -4 : 0,
  }));
  chars(r, cam, "interiorDay", specs);
  EXPRS.forEach((e, i) => labelPlaque(r, e, -2.52 + i * 0.72, -0.5 + (i % 2) * 0.26));
};
const setPose = (who: string) => (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, 0.4, -5.0, { winPane: "#ffd9a0" });
  d2Tree(r, -6.6, -2.4, 1.0); d2Tree(r, 6.8, -2.0, 0.88);
  d2Bench(r, -0.9, -1.88, 0, 1.5, who === "DontolKid" ? 0.34 : 0.42); // Gate3-v15: pantat di dudukan, paha mendatar, telapak tanah
  d2Fence(r, -5.5, 5.5, -3.4); // pagar latar jauh, tidak di depan kaki
  d2Plant(r, -3.6, -0.4, 0.8); d2Plant(r, 3.7, -0.5, 0.75);
  // Gate3-v9 depth pose: bukit atmosfer + pohon lapis + semak foreground
  for (const [hx, hz, hr, hc] of [[-11, -16, 6.5, "#5d8a52"], [10.5, -17, 7.5, "#68985a"]] as const) {
    const hill = d2Sph(r, hr, hx, -hr * 0.66, hz, hc, 0.6); hill.castShadow = false;
  }
  d2Tree(r, -5.4, -4.6, 0.9); d2Tree(r, 5.6, -4.9, 0.85);
  d2Plant(r, -3.45, 1.35, 1.3); d2Plant(r, 3.6, 1.25, 1.15);
  d2Sack(r, 2.45, 0, -1.5, 0.95); // target menunjuk di tanah, tangan jauh di atasnya (tidak menyentuh)
  d2Plant(r, -2.15, -2.75, 0.7); d2Plant(r, 1.25, -2.8, 0.65); d2Sack(r, -3.7, 0, -2.6, 0.8); // Gate3-v19: karung kiri geser kiri, label PADI utuh bebas tokoh berdiri (34-40/55) // lapisan tengah depth sheet pose
  const xs = [-2.6, -1.75, -0.9, -0.05, 0.8, 1.65, 2.78];
  const pointer: CharSpec = { who, x: xs[5], z: -1.38, expr: "neutral", facing: 1, pose: "point" }; // lengan lurus + jari, bidang depan
  chars(r, cam, "golden", [ // Gate3-v17 depth: pose bertingkat dua bidang z, jongkok sungguhan di bidang depan
    { who, x: xs[0], z: -1.68, expr: "neutral" },
    { who, x: xs[1], z: -1.38, expr: "smile", side: true, sideMode: "march", phase: 0.22 },
    { who, x: xs[2], z: -1.6, mode: "sit", expr: "smile" }, // di atas dudukan bangku: paha mendatar, betis+telapak ke tanah
    { who, x: xs[3], z: -1.32, mode: "crouch", expr: "pensive", headTilt: 6 }, // jongkok: pinggul rendah, lutut lebar, tangan di lutut, telapak rata
    { who, x: xs[4], z: -1.68, expr: "neutral", facing: 1, pose: "dekap" },
    pointer,
    { who, x: xs[6], z: -1.2, expr: "smile", side: true, sideMode: "stand" }, // Gate3-v19: samping maju di depan karung PADI, pose utuh terbaca + label karung bebas (55)
  ]);
  ["berdiri", "jalan", "duduk", "jongkok", "dekap", "menunjuk", "samping"]
    .forEach((t, i) => labelPlaque(r, t, xs[i], i === 6 ? -0.4 : i % 2 ? -0.42 : -0.68)); // plakat samping maju, bebas telapak pose samping
};
const setSkala = (r: G, cam: V3) => {
  d2Ground(r, "halaman");
  d2House(r, -3.4, -7.2, { winPane: "#ffd9a0" }); // latar jauh, tidak menggelembungkan pintu
  d2Tree(r, -7.2, -2.6, 1.0); d2Tree(r, 7.4, -2.2, 0.88);
  d2Tree(r, -5.6, -5.4, 0.92); d2Tree(r, 6.0, -5.7, 0.86);
  d2Plant(r, -4.3, 1.2, 1.25); d2Plant(r, 4.6, 1.1, 1.1); // foreground tepi (depth Gate3-v9)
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
  d2House(r, -3.4, -7.0, { winPane: "#cfeaf8", wall: "#f7e3b8", roof: "#b85a44" }); // Gate3-v13: rumah day lebih dekat, fasad+shutter terbaca
  d2House(r, 5.8, -9.5, { winPane: "#cfeaf8", wall: "#e8d8b8", roof: "#a85a4a" }); // rumah lapis belakang kanan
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
  // Gate3-v15: plakat kosong "referensi day" dihapus
};
/** buku/ponsel masuk saku: item separuh masuk saku dada, tangan menekan masuk,
 *  kontak terlihat penuh tanpa slab partisi (temuan 3) */
const setSaku = (item: "buku" | "ponsel") => (r: G, cam: V3) => {
  nadiaShell(r);
  const dontol: CharSpec = { who: "Dontol", x: 0.35, z: -1.15, expr: "neutral", facing: -1 };
  if (item === "buku") {
    dontol.handR = [94, 492]; // Gate3-v13: tangan menekan sudut atas buku masuk saku, judul bebas
    dontol.handL = [-95, 430];
    pocketAt(r, dontol, [58, 440], "buku");
  } else {
    holdBookOne(r, dontol, -1, 448, "Catatan", ["430 + 380"]); // buku tetap tergenggam di tangan kiri
    dontol.handR = [94, 488]; // tangan menekan sudut ponsel masuk saku, layar bebas
    pocketAt(r, dontol, [58, 440], "ponsel");
  }
  const nadia: CharSpec = { who: "Nadia", x: -0.85, z: -1.5, mode: "sit", expr: "smile", facing: 1, handL: [-120, 350], handR: [-30, 345] };
  d2Laptop(r, -1.0, 0.78, -1.0, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22);
  d2Pen(r, -0.62, 0.8, -0.7, 0.8, "#e8a13a", "pulpen-nadia");
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
/** flashback: Dontol kecil MENULIS di buku yang DIPEGANG di tangannya,
 *  ujung pensil kontak halaman (temuan 1: dulu pensil menempel pipi/mulut
 *  dan buku tidak ada di tangan) */
const setPensilTulis = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 5; i++) d2Sack(r, -3.4 + i * 0.8, 0, -1.1, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 1.62, -2.55, 0, 1.7, 0.42); // Gate3-v15: bangku+Bu Lastri masuk frame, bebas tiang teras x1,8
  mejaKecilFlashback(r, false); // meja kecil teras asal buku+pensil, kini kosong
  const kid: CharSpec = { who: "DontolKid", x: 0.75, z: -1.6, expr: "pensive", facing: -1, headTilt: 9 };
  kid.handL = [-98, 232]; // tangan kiri memegang sudut bawah buku terbuka
  const [bx, by, bz] = HW(kid, [0, 292]); // buku diturunkan (Gate3-v10): tepi atas di bawah titik genggam pensil
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title: "Catatan", lines: ["karung"], open: true, rightTitle: "hari ini", rightLines: ["padi: 6"] });
  bk.rotation.y = handYaw(kid.x, kid.z);
  // pensil: ujung tepat menyentuh halaman kanan, badan naik ke genggaman
  // tangan yang terlihat DI MUKA halaman (frame 59: dulu melayang, tangan
  // tertutup di belakang buku)
  const [tx, ty, tz] = HW(kid, [92, 240]); // Gate3-v19: ujung pensil di margin bawah-kanan halaman, kata "padi: 6" utuh bebas pensil (59)
  const rz = -1.35, ax = Math.cos(rz), ay = Math.sin(rz); // pensil tegak di margin kanan, badan tidak melintasi kata
  const pencil = d2Pencil(r, tx - (0.072 * ax - 0.01 * ay), ty - (0.072 * ay + 0.01 * ax), tz + 0.045, 0);
  pencil.rotation.z = rz;
  kid.handR = [85, 273]; // lengan kartu segaris titik genggam di margin kanan halaman
  contactArm(r, kid, 1, [tx - 0.055 * ax, ty - 0.055 * ay, tz + 0.062]); // lengan menyambung ke genggaman pensil di halaman
  chars(r, cam, "golden", [
    kid,
    { who: "PakDarma", x: -0.35, z: -2.6, expr: "smile", facing: 1, handR: [110, 400], handL: [-90, 300] },
    { who: "BuLastri", x: 1.62, z: -2.16, mode: "sit", expr: "smile", facing: -1 },
  ]);
};

// ---------- urutan Gate3-v5: laptop Raka ditutup, buku+pulpen masuk saku, pulpen Bu Sari ----------
/** Beat 1 akhir rapat: Raka kembali ke kursinya, menutup laptopnya keras, parkir tertutup */
const setRakaTutupLaptop = (r: G, cam: V3, step: 0 | 1 | 2) => {
  rapatShell(r, "380");
  const lid = step === 0 ? 1.85 : step === 1 ? 0.72 : 0.03; // terbuka -> separuh tutup -> tertutup rata
  d2Laptop(r, -1.12, 0.78, -0.72, 0, lid, ["AGN-SKM-02|September-November: 380 paket"], "laptop-raka"); // teks layar bebas torso Raka
  const raka: CharSpec = { who: "Raka", x: -1.52, z: -1.02, expr: step === 2 ? "grin" : "neutral", facing: 1 };
  if (step === 0) raka.handR = handTo(cam, raka, [-0.98, 1.06, -0.88]);
  else if (step === 1) raka.handR = handTo(cam, raka, [-0.98, 0.98, -0.66]);
  else raka.handR = handTo(cam, raka, [-1.28, 0.85, -0.7]); // tangan menekan tepi laptop tertutup (parkir)
  // Gate3-v11: lengan kontak siku->tangan di tepi tutup laptop di semua
  // langkah (61 sosis hilang; 62 bola putih tertinggal di tengah tutup
  // hilang: tangan menekan TEPI dekat Raka dengan lengan menyambung).
  contactArm(r, raka, 1, step === 0 ? [-0.98, 1.07, -0.84] : step === 1 ? [-0.98, 0.99, -0.62] : [-1.28, 0.85, -0.68]);
  penAt(r, HW(raka, [-95, 410]), "#b03a2e", "pulpen-raka", -0.55, 0);
  raka.handL = [-95, 410];
  const dontol: CharSpec = { who: "Dontol", x: 0.55, z: -1.48, mode: "sit", expr: "pensive", facing: -1, headTilt: 6 };
  holdBook(r, dontol, 398, "Catatan", ["Jumat ini"]);
  chars(r, cam, "interiorDay", [
    raka, dontol,
    { who: "extra:0", x: -0.45, z: -1.48, mode: "sit", expr: "neutral", facing: 1 },
  ]);
};
/** buku kecil + pulpen Dontol masuk saku kemeja: sebelum -> separuh -> di dalam */
const setSakuUrutan = (r: G, cam: V3, step: 0 | 1 | 2) => {
  nadiaShell(r);
  d2Laptop(r, -1.0, 0.78, -1.0, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22);
  d2Pen(r, -0.62, 0.8, -0.7, 0.8, "#e8a13a", "pulpen-nadia");
  const dontol: CharSpec = { who: "Dontol", x: 0.35, z: -1.15, expr: step === 2 ? "smile" : "neutral", facing: -1,
    ...(step === 2 ? { mode: "stroll" as const, phase: 0.22 } : {}) }; // Gate3-v15: berjalan pergi saku dada depan terbaca
  if (step === 0) { // sebelum: buku di tangan kiri, pulpen di tangan kanan setinggi pinggang, saku kosong terbaca
    pocketAt(r, dontol, [58, 440], "kosong");
    holdBookOne(r, dontol, -1, 452, "Catatan", ["Jumat ini"]);
    dontol.handR = [105, 438]; // pulpen tergenggam rendah di samping buku, TIDAK melayang di bahu (temuan 3)
    penAt(r, HW(dontol, dontol.handR), "#2a3a8c", "pulpen-dontol", -1.1, 0.03);
  } else if (step === 1) { // separuh masuk MIRING (Gate3-v10: dulu identik
    // persis frame 57 buku-saku): buku terangkat miring belum masuk penuh,
    // Dontol menunduk melihat saku, Nadia kaget menunjuk ke arahnya
    dontol.expr = "pensive"; dontol.headTilt = 11;
    dontol.handR = [72, 528]; dontol.handL = [-95, 430];
    pocketAt(r, dontol, [58, 440], "buku", { tilt: 0.16, lift: 0.04 }); // miring sedikit saat masuk, tetap di mulut saku
    handDotAligned(r, dontol, [72, 528]); // genggaman segaris lengan di tepi buku masuk saku
  } else { // di dalam: tepi buku + klip pulpen menyembul di dada, tangan lepas, berjalan pergi
    pocketAt(r, dontol, [58, 440], "buku-dalam"); // tepi buku+klip pulpen menyembul saku dada
  }
  const nadiaU: CharSpec = { who: "Nadia", x: -0.85, z: -1.5, mode: "sit", expr: step === 1 ? "shock" : "smile", facing: 1, handL: [-120, 350], handR: [-30, 345] };
  if (step === 1) nadiaU.handR = handTo(cam, nadiaU, [-0.05, 1.02, -1.2]); // menunjuk buku yang sedang dimasukkan
  chars(r, cam, "interiorDay", [nadiaU, dontol]);
};
/** pulpen Bu Sari: diambil dari meja (0) -> ketuk (still pulpen-sari-ketuk) -> parkir kembali (1) */
const setSariPulpenStep = (r: G, cam: V3, step: 0 | 1) => {
  rapatShell(r, "380");
  const sari: CharSpec = { who: "BuSari", x: -2.58, z: -0.24, mode: "sit", expr: "neutral", facing: 1 };
  d2Pen(r, -1.98, 0.8, -0.36, 0.35, "#d92b2b", "pulpen-bu-sari", 1.45); // pulpen merah foreground meja, terlihat di 66/67 (Gate3-v11)
  if (step === 0) { sari.handR = handTo(cam, sari, [-1.98, 0.83, -0.36]); contactArm(r, sari, 1, [-1.98, 0.84, -0.34]); } // ambil: lengan+genggam badan pulpen
  else { sari.handR = handTo(cam, sari, [-1.78, 0.8, -0.34]); } // Gate3-v15 parkir: pulpen di meja, tangan kartu lepas di sampingnya, tanpa dot terpisah
  sari.handL = [-70, 345];
  chars(r, cam, "interiorDay", [
    sari,
    { who: "extra:0", x: -1.0, z: -1.48, mode: "sit", expr: "neutral", facing: 1 },
  ]);
};

/** Gate3-v9 bukti urutan yang di v8 belum terbukti: frame close kontak
 *  (70 meja teras sebelum diambil -> 71 serah dua tangan -> 59 menulis;
 *  16 ambil label -> 72 tempel kontak; pulpen Raka 73 / Nadia 74 /
 *  Bu Sari 75 kontak ujung pulpen terbaca dekat). */
const setTerasSebelum = (r: G, cam: V3) => {
  halamanShell(r);
  for (const [i, sx] of [-2.06, -1.29, -0.7, -0.05, 0.6, 1.25].entries()) d2Sack(r, sx, 0, -0.85, 1.0, i % 2 ? "#d9c49a" : "#cbb489"); // Gate3-v22: tetap 6 karung, karung 1-2 direnggangkan (celah teks label 1 px32-96 ke label 2 px208-273) supaya Dontol kecil muat di celah tanpa menutup huruf; label 3-6 sama persis v21, label terakhir di depan Pak Darma (70)
  d2Bench(r, 2.88, -2.55, 0, 1.7, 0.42); // bangku bebas Pak Darma
  mejaKecilFlashback(r, true, 1.62, 0.42); // Gate3-v22: meja maju 0,12 ke kamera — sudut belakang-kiri meja px889,551 di bawah teks label keenam (px830-894, y503-542), "PADI/panen" utuh; buku+pensil ikut meja, kaki Bu Lastri bebas (70)
  const kid: CharSpec = { who: "DontolKid", x: -1.52, z: -0.43, expr: "pensive", facing: -1, headTilt: 6 }; // Gate3-v22: mundur segaris ray kamera ke celah label 1-2, torso px115-204 di antara teks px96 dan px208, dua label utuh (70)
  kid.handR = [160, 500]; // Gate3-v22: tangan kanan terangkat menunjuk leher karung 2, siku di atas label; tangan kiri TANPA override = hang rapat badan (siku px116), override lama [-70,330] menyikut keluar menutup "I/panen" label 1 (70)
  const darma: CharSpec = { who: "PakDarma", x: 1.38, z: -1.0, expr: "smile", facing: 1 }; // label karung terakhir bebas badan
  darma.handR = handTo(cam, darma, [1.45, 0.64, 0.17]); // Gate3-v22: target ikut buku di meja yang maju 0,12 (dx220, tidak clamp), tangan meraih buku belum terangkat (70)
  darma.handL = [-90, 300];
  chars(r, cam, "golden", [kid, darma,
    { who: "BuLastri", x: 2.88, z: -2.14, mode: "sit", expr: "smile", facing: -1 }, ...anakPagar()]); // Gate3-v21: z-2,14 di depan pusat bangku seperti 71 — betis kiri z-2,26 di depan muka dudukan z-2,31, dua kaki menapak terbaca, tidak tertutup Pak Darma/meja (70)
};
const setSerahKontak = (r: G, cam: V3) => {
  halamanShell(r);
  for (let i = 0; i < 5; i++) d2Sack(r, -3.4 + i * 0.8, 0, -1.1, 1.0, i % 2 ? "#d9c49a" : "#cbb489");
  d2Bench(r, 1.62, -2.55, 0, 1.7, 0.42); // Gate3-v15: bangku+Bu Lastri masuk frame, bebas tiang teras x1,8
  mejaKecilFlashback(r, false); // meja asal kosong sesudah buku diambil
  const darma: CharSpec = { who: "PakDarma", x: -0.02, z: -1.38, expr: "smile", facing: 1 };
  const kid: CharSpec = { who: "DontolKid", x: 0.55, z: -1.28, expr: "smile", facing: -1, headTilt: 5 };
  kid.handL = [-52, 242]; kid.handR = [52, 242]; // dua tangan menerima sudut bawah buku
  const [bx, by, bz] = HW(kid, [0, 300]);
  const bk = d2HeldBook(r, bx, by, bz, { ...BOOK_SMALL, title: "Catatan", lines: [], open: false });
  bk.rotation.y = handYaw(kid.x, kid.z);
  const pencil = d2Pencil(r, bx + 0.068, by, bz + 0.04, 0); pencil.rotation.z = Math.PI / 2 - 0.07;
  d2Box(r, 0.045, 0.03, 0.02, bx + 0.068, by + 0.045, bz + 0.045, "#2a2438"); // klip pensil
  darma.handR = handTo(cam, darma, [bx - 0.04, by + 0.13, bz]); // kontak tangan pemberi di tepi atas sampul
  darma.handL = [-95, 290];
  chars(r, cam, "golden", [darma, kid,
    { who: "BuLastri", x: 1.62, z: -2.16, mode: "sit", expr: "smile", facing: -1 }]);
};
const setLabelTempelKontak = (r: G, cam: V3) => {
  agenShell(r);
  d2LabelStack(r, -1.7, 0.92, -1.05).scale.setScalar(1.55); // Gate3-v19: LABEL+AGN-SKM-02 utuh IN frame bebas karung beras (72)
  d2Sack(r, -2.15, 0.92, -1.25, 0.5, "#e8dcc2", "karung-beras-warga"); // Gate3-v19: karung di atas counter, BERAS utuh bebas rak/tepi frame (72)
  d2ClothesPackage(r, 0.48, 0.92, -1.05, 0.08);
  d2SingleLabel(r, 0.48, 1.04, -0.8, 0, 1.42); // label SUKAMAJU utuh di muka paket, bebas torso pemilik (Gate3-v11 frame 72)
  d2Laptop(r, 1.98, 0.92, -1.0, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.22); // laptop utuh terbaca bebas badan pemilik
  d2Book(r, -0.45, 1.02, -1.32, -0.06, 2.72, { ...BOOK_AGEN, w: 0.47, title: "Agen Sukamaju\nAGN-SKM-01", lines: ["total 430 paket"], tilt: 0.5 }); // buku besar terbaca bebas label/paket
  const dimas: CharSpec = { who: "Dimas", x: -0.1, z: -1.72, expr: "smile", facing: 1 }; // kepala bebas pemilik, tangan sampai label tanpa clamp
  dimas.handR = handTo(cam, dimas, [0.35, 1.14, -0.8]); // telapak menekan sudut atas label, teks SUKAMAJU bebas
  dimas.handL = handTo(cam, dimas, [-0.72, 0.98, -1.26]); handDotAt(r, "Dimas", [-0.73, 0.99, -1.17]); // tangan lain di sudut bawah halaman buku agen, teks bebas
  contactArm(r, dimas, 1, [0.35, 1.14, -0.78]); // lengan oranye setebal kartu siku->label
  handDotAt(r, "extra:22", [0.73, 1.04, -0.8]); // jari pemilik menggenggam tepi kanan paket, label utuh bebas badan
  const owner: CharSpec = { who: "extra:22", x: 1.02, z: -0.5, expr: "smile", facing: -1 }; // di samping paket: torso tidak menutup label/laptop
  owner.handL = handTo(cam, owner, [0.73, 1.08, -1.0]); // tangan menggenggam tepi paketnya
  owner.handR = [95, 335]; // Gate3-v15: tangan lain terbuka di sisi badan, bukan kepalan kosong
  chars(r, cam, "interiorSenja", [dimas, owner]);
};
const setRakaPulpenLayar = (r: G, cam: V3) => {
  rapatShell(r, "380");
  d2Laptop(r, -1.82, 0.78, -0.95, 0, 1.85, ["AGN-SKM-02|Sep-Nov: 380 paket"], "laptop-raka").scale.setScalar(1.3); // laptop samping terbaca, bukan blur foreground
  const raka: CharSpec = { who: "Raka", x: -1.5, z: -2.4, expr: "grin", facing: 1 };
  raka.handR = [252, 638]; // Gate3-v17: tangan+pulpen di tepi kanan batang 380, angka 380 utuh tidak tertutup (73)
  penAt(r, HW(raka, raka.handR), "#b03a2e", "pulpen-raka", 0.55, -0.03);
  raka.handL = [-85, 400];
  chars(r, cam, "interiorDay", [raka]);
};
const setNadiaPulpenLaptop = (r: G, cam: V3) => {
  nadiaShell(r);
  d2Laptop(r, -1.02, 0.78, -1.0, 0, 1.85, LAPTOP_NADIA, "laptop-nadia").scale.setScalar(1.12); // Gate3-v17: skala laptop wajar 74
  const nadia: CharSpec = { who: "Nadia", x: -0.68, z: -1.5, mode: "sit", expr: "shock", facing: -1 };
  nadia.handR = penTipHand(cam, nadia, [-0.76, 0.9, -0.96], 2.35, 0.02); // ujung margin kanan bawah layar, teks bebas
  contactArm(r, nadia, 1, penTipAt(r, [-0.76, 0.9, -0.96], "#e8a13a", "pulpen-nadia", 2.35, 0.02, 1.0)); // frame 74: lengan menyambung siku->genggam
  handDotAt(r, "Nadia", [-0.70, 0.85, -0.9], 0, 0.03); // telapak menggenggam pulpen terlihat di samping laptop
  nadia.handL = [-120, 350];
  const dontol: CharSpec = { who: "Dontol", x: 0.22, z: -1.15, expr: "nervous", facing: -1, headTilt: 4 }; // Gate3-v17: utuh IN frame kamera rapat 74
  holdBookOne(r, dontol, -1, 448, "Catatan", ["AGN-SKM-01"]); // kode sampul utuh, bukan terbaca 017
  chars(r, cam, "interiorDay", [nadia, dontol]);
};
const setSariKetukKontak = (r: G, cam: V3) => {
  rapatShell(r, "380");
  const sari: CharSpec = { who: "BuSari", x: -2.58, z: -0.24, mode: "sit", expr: "stern", facing: 1 };
  sari.handR = penTipHand(cam, sari, [-1.95, 0.79, -0.4], -1.05); // ujung pulpen merah menyentuh permukaan meja foreground
  contactArm(r, sari, 1, penTipAt(r, [-1.95, 0.79, -0.4], "#d92b2b", "pulpen-bu-sari", -1.05, 0.03, 1.45)); // frame 75: lengan+genggam+ujung kontak tegas
  sari.handL = [-70, 345];
  chars(r, cam, "interiorDay", [sari,
    { who: "extra:0", x: -0.9, z: -1.48, mode: "sit", expr: "neutral", facing: 1 }]);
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
  "teras-sebelum": setTerasSebelum,
  "serah-kontak": setSerahKontak,
  "label-tempel-kontak": setLabelTempelKontak,
  "raka-pulpen-layar": setRakaPulpenLayar,
  "nadia-pulpen-laptop": setNadiaPulpenLaptop,
  "sari-ketuk-kontak": setSariKetukKontak,
};
for (const who of ["Dontol", "Raka", "BuSari", "PakDarma", "BuLastri", "Dimas", "Nadia", "DontolKid"]) {
  BUILDERS[`ekspresi-${who}`] = setEkspresi(who);
  BUILDERS[`pose-${who}`] = setPose(who);
}

const stillLightIsInteriorDay = (id: number) => STILLS[id].light === "interiorDay";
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
      // Gate3-v9 day/golden painterly: gradasi 5 lapis + band sapuan kuas
      // horizontal halus + pita horizon hangat, bukan 3-stop rata (GATE3-v8
      // colour day 6,5: langit/dinding tanpa gradasi painterly/atmosfer).
      fragmentShader: `varying vec3 vDir; uniform vec3 uTop, uMid, uHor, uSunCol; uniform vec3 uSunDir; uniform float uSunK;
        void main(){ float h = clamp(vDir.y, -0.08, 1.0);
          vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.16, h));
          c = mix(c, mix(uMid, uTop, 0.45), smoothstep(0.12, 0.34, h));
          c = mix(c, uTop, smoothstep(0.3, 0.72, h));
          float az = atan(vDir.x, -vDir.z);
          float brush = sin(h * 90.0 + sin(az * 3.0) * 1.7) * 0.5 + sin(h * 37.0 - az * 2.0) * 0.5;
          c *= 1.0 + brush * 0.028 * smoothstep(0.02, 0.3, h);
          c += uHor * 0.16 * pow(1.0 - clamp(h, 0.0, 1.0), 6.0); // atmosfer horizon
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

  updateAnim(f: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene,
             contract?: AnimationContractEvaluation): THREE.Vector3 {
    const seg = animSegAt(f);
    // Still/framing ditentukan scene aktif kontrak (scene-sequence.json);
    // still_segments diturunkan dari effectiveStillAt anim-v3, jadi identik.
    const effStill = contract ? contract.stillId : contractStillAt(f);
    const target = this.update(effStill, camera, scene);
    if (stillLightIsInteriorDay(effStill)) TONE.uSat.value *= 1.18; // colour day animasi: saturasi dunia naik, karakter tidak kena twoTone
    const still = STILLS[effStill];
    const t = f / 30;
    const energy = (ENERGY.charCodeAt(Math.min(f, ENERGY.length - 1)) - 48) / 9; // 0..1 RMS VO frame ini
    const speaking = t >= seg.start && t <= seg.end && energy > 0.12;
    // Kamera CAS: creep push-in 0,15%/frame maks 60 frame (faktor kumulatif <1,20),
    // lalu glide smootherstep 30 frame kembali. Antar framing satu lokasi
    // (frasa/walk/hold): glide smootherstep 24 frame; cut hanya pindah lokasi.
    const creepDist = (ff: number) => {
      const cyc = ((ff % 90) + 90) % 90;
      if (cyc < 60) return Math.pow(1 - 0.0015, cyc);
      return Math.pow(1 - 0.0015, 60) + (1 - Math.pow(1 - 0.0015, 60)) * glide((cyc - 60) / 30);
    };
    const framing = (st: typeof still, ff: number) => {
      const look = new THREE.Vector3(...st.look);
      const pos = look.clone().add(new THREE.Vector3(...st.cam).sub(look).multiplyScalar(creepDist(ff) * 1.14)); // framing animasi lebih lebar dari still: kepala/teks tidak kepotong creep
      pos.x += Math.sin((ff / 30) * 0.35) * 0.05;
      pos.y += Math.sin((ff / 30) * 0.27 + 1.3) * 0.02;
      return { pos, look, fov: st.fov };
    };
    const fr = framing(still, f);
    camera.position.copy(fr.pos);
    camera.lookAt(fr.look);
    camera.fov = fr.fov; camera.updateProjectionMatrix();
    // Kamera director per aksi (animatic v6) diterapkan di akhir updateAnim
    // sesudah posisi aktor/prop final: framing dekat aktor+target saat
    // kontak/puncak, glide antar aksi satu lokasi, cut hanya pindah lokasi.
    // Akting per frasa: pembicara mulut buka/tutup sinkron energi kata VO +
    // gestur bob/tilt mengikuti energi; pendengar sway + reaksi kata pemicu.
    // anim-v3: 22 aksi jalan WALKS bertranslasi from->to (phase anti-selip,
    // bayangan kontak + item pegangan ikut), posisi akhir nyambung still
    // frasa berikutnya / hold; tokoh keluar disembunyikan per HIDE.
    const roleWho: Record<string, string[]> = {
      Narasi: ["Dontol", "DontolKid"], Dontol: ["Dontol", "DontolKid"], Raka: ["Raka"],
      "Bu Sari": ["BuSari"], "Pak Darma": ["PakDarma"], "Bu Lastri": ["BuLastri"],
      Dimas: ["Dimas"], Nadia: ["Nadia"], Warga: ["extra:"], "Anak-anak": ["extraKid:", "extra:"],
    };
    const want = roleWho[seg.role] ?? [];
    const isSpeaker = (who: string) => want.some((w) => (w.endsWith(":") ? who.startsWith(w) : who === w));
    let react = 0;
    for (const tt of TRIGGERS) { const dt = t - tt; if (dt >= 0 && dt < 0.45) react = Math.max(react, Math.sin((dt / 0.45) * Math.PI)); }
    const grp = this.cache.get(still.scene);
    if (!grp) return target;

    // --- kumpulkan aktor, blob kontak, item bernama; rekam posisi base ---
    type Base = { x: number; y: number; z: number; rz: number; ry: number; sx: number; i: number };
    const actors: THREE.Mesh[] = [];
    const blobs: THREE.Mesh[] = [];
    const items: THREE.Object3D[] = [];
    const ITEM_NAMES = new Set(["buku-kecil-cokelat", "buku-kecil-terbuka", "buku-kecil-tertutup",
      "pulpen-dontol", "pulpen-raka", "pulpen-nadia", "pulpen-bu-sari",
      "laptop-nadia", "laptop-nadia-blank", "jempol-ponsel", "laptop-raka", "helm", "motor", "gelas-teh", "nampan-teh", "saku-kemeja", "pensil-pendek",
      "tangan-kontak", "jari-menunjuk", "ponsel", "karung-beras-warga", "paket-baju", "label",
      "buku-catatan-agen", "buku-catatan-agen-tertutup", "berkas-busari", "paket-terakhir",
      "buku-di-saku", "ponsel-di-saku", "buku-kecil-ajar", "buku-kecil-meja", "buku-kecil-jumat",
      "laptop-agen-h01", "laptop-agen-h02", "laptop-agen-catatan", "karung-ujung", "sendok-dontol",
      "sendok-pakdarma", "sendok-bulastri", "sendok-dimas"]);
    let idx = 0;
    grp.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.userData.who) {
        if (!m.userData.animBase) m.userData.animBase = { x: m.position.x, y: m.position.y, z: m.position.z, rz: m.rotation.z, ry: m.rotation.y, sx: m.scale.x, i: idx } as Base;
        idx++; actors.push(m);
      } else if (m.isMesh && m.userData.blobFor) {
        if (!m.userData.animBase) m.userData.animBase = { x: m.position.x, y: m.position.y, z: m.position.z, rz: m.rotation.z, ry: m.rotation.y, sx: m.scale.x, i: 0 } as Base;
        blobs.push(m);
      }
    });
    for (const o of grp.children) {
      if (ITEM_NAMES.has(o.name)) {
        if (!o.userData.walkBase) o.userData.walkBase = { x: o.position.x, y: o.position.y, z: o.position.z, vis: o.visible };
        items.push(o);
      }
    }
    // reset item + blob ke base tiap frame (walk menerapkan delta sesudahnya)
    for (const o of items) { const b = o.userData.walkBase; o.position.set(b.x, b.y, b.z); o.visible = true; }
    for (const m of blobs) { const b = m.userData.animBase as Base; m.position.set(b.x, b.y, b.z); m.visible = true; }

    // --- keadaan walk per tokoh frame ini ---
    type WalkState = { a: WalkActor; pos: THREE.Vector3; dir: THREE.Vector3; phase: number; active: boolean; holdUntil: number };
    const walkState = new Map<string, WalkState>();
    const hiddenPre = new Set<string>();
    const pathOf = (a: WalkActor) => [a.from, ...(a.via ?? []), a.to].map((p) => new THREE.Vector3(...p));
    const pathAt = (a: WalkActor, u: number) => {
      const pts = pathOf(a);
      const lens: number[] = []; let total = 0;
      for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); lens.push(l); total += l; }
      // kecepatan trapezoidal: campuran linear+glide (ease tepi, bukan slow-mo tengah)
      const e = u + (glide(u) - u) * 0.35;
      let d = e * total;
      for (let i = 0; i < lens.length; i++) {
        if (d <= lens[i] || i === lens.length - 1) {
          const s = lens[i] > 0 ? Math.min(1, d / lens[i]) : 0;
          const pos = pts[i].clone().lerp(pts[i + 1], s);
          const dir = pts[i + 1].clone().sub(pts[i]).normalize();
          return { pos, dir, travelled: e * total, total };
        }
        d -= lens[i];
      }
      return { pos: pts[pts.length - 1].clone(), dir: new THREE.Vector3(1, 0, 0), travelled: total, total };
    };
    for (const w of WALKS) {
      if (w.still !== effStill) continue;
      for (const a of w.actors) {
        const pre = a.pre ?? w.start;
        // Animatic v5: posisi akhir walk PERSISTEN selama builder sama
        // (tokoh tidak teleport balik ke pose base still sesudah jalan);
        // sebelum pre tokoh yang akan masuk disembunyikan (tidak muncul
        // prematur di lokasi tujuan).
        if (f < pre) { if (a.pre != null && f >= (SCENE_RANGE_BY_VISUAL[CONTRACT_ACTIONS.find((x) => x.id === w.id)?.source_visual_id ?? ""]?.[0] ?? 0)) hiddenPre.add(a.who); continue; }
        const delay = a.delay ?? 0, dur = a.dur ?? 1;
        const u = f <= w.start ? 0 : Math.min(1, Math.max(0, ((f - w.start) / Math.max(1, w.end - w.start) - delay) / dur));
        // Translasi walk dari motion_keyframes action-events.json yang
        // dievaluasi story.ts; pathAt hanya fallback bila kontrak absen
        // (from/via/to fallback pun bersumber JSON yang sama).
        const kf = contract?.walkActors[a.who];
        const { pos, dir, travelled } = kf && kf.actionId === w.id
          ? { pos: new THREE.Vector3(...kf.position),
              dir: new THREE.Vector3(...kf.direction),
              travelled: kf.travelled }
          : pathAt(a, u);
        const actorMesh = actors.find((m) => m.userData.who === a.who);
        const sc = (actorMesh?.userData.charScale as number) ?? 1;
        // phase anti-selip: 1 siklus = 2 langkah; side march CAS 1,6 m x scale,
        // front stroll 1,4 m x scale; phase dari jarak tempuh nyata di path.
        const cycle = (actorMesh?.userData.isSide ? 1.6 : 1.4) * sc;
        walkState.set(a.who, { a, pos, dir, phase: travelled / cycle, active: u > 0 && u < 1, holdUntil: w.end /* posisi akhir persisten; pose dinamis sesudah tiba */ });
        // item pegangan ikut tokoh: delta dari posisi base aktor di scene
        // (item di tangan/tujuan tetap relatif ke tokoh; di titik from item
        // sudah terbawa), kecuali itemsFrom yang diambil di titik from.
        const ab = actorMesh?.userData.animBase as Base | undefined;
        const deltaBase = ab ? pos.clone().sub(new THREE.Vector3(ab.x, ab.y, ab.z)) : new THREE.Vector3();
        const deltaFrom = pos.clone().sub(new THREE.Vector3(...a.from));
        for (const o of items) {
          const b = o.userData.walkBase;
          if (a.hideItems?.includes(o.name) && ab && Math.hypot(b.x - ab.x, b.z - ab.z) < 1.1) o.visible = false;
          const nearActor = !ab || Math.hypot(b.x - ab.x, b.z - ab.z) < 0.85;
          if (a.items?.includes(o.name) && (o.name !== "tangan-kontak" || nearActor)) {
            o.position.set(b.x + deltaBase.x, b.y + deltaBase.y, b.z + deltaBase.z);
          }
          if (a.itemsFrom?.includes(o.name)) {
            o.position.set(b.x + deltaFrom.x, b.y + deltaFrom.y, b.z + deltaFrom.z);
          }
          const anchor = a.itemAnchors?.[o.name];
          if (anchor) o.position.set(anchor[0] + deltaFrom.x, anchor[1] + deltaFrom.y, anchor[2] + deltaFrom.z);
        }
      }
    }
    // --- hide tokoh yang sudah keluar ---
    const hidden = new Set<string>(hiddenPre);
    for (const h of HIDE) {
      if (f < h.from || f > h.to || !h.stills.includes(effStill)) continue;
      if (walkState.has(h.who)) continue;
      hidden.add(h.who);
      for (const o of items) if (h.items?.includes(o.name)) o.visible = false;
    }


    // ===== Animatic v5: lapisan gerak dinamis data-driven =====
    // Primitive motion per aksi (action-events.json) menggerakkan tangan/
    // ekspresi/facing/mode aktor + transform/hinge/visibility prop bernama
    // + fokus kamera + fade. State akhir persisten sampai scene berakhir
    // atau aksi berikutnya mengubahnya; state awal diterapkan sebelum aksi
    // dalam scene yang sama (prop tidak muncul prematur).
    type PoseSt = { expr?: string; facing?: number; look?: number; head?: number;
      tilt?: number; mode?: string; handL?: [number, number]; handR?: [number, number];
      handAbsL?: [number, number]; handAbsR?: [number, number];
      body: [number, number, number]; rotY: number; hide: boolean; prim?: string };
    type PropSt = { off: [number, number, number]; rotZ: number; rotY: number;
      scale: number; scaleX?: number; hide: boolean; show: boolean; hinge?: number; hingeKind?: string };
    const poseBy = new Map<string, PoseSt>();
    const propBy = new Map<string, PropSt>();
    const ss = (u: number, a: number, b: number) => { const x = Math.max(0, Math.min(1, (u - a) / Math.max(0.001, b - a))); return x * x * (3 - 2 * x); };
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    const lerp2 = (a: [number, number], b: [number, number], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    // v12: menoleh tegas |rotY|>=0,7 -> yaw kartu ~58 derajat (profil terbaca
    // 640x360; 41 derajat lama masih frontal). Di bawah itu nilai lama persis.
    const rotYOf = (v: number) => Math.abs(v) >= 0.7
      ? Math.sign(v) * Math.min(1.02, Math.abs(v) * 1.45)
      : Math.max(-0.72, Math.min(0.72, v * 1.25));
    let fadeOpacity = 0;
    const touchedActor = new Set<string>(); // state awal (pre) hanya sentuhan pertama aktor/prop
    const touchedProp = new Set<string>();
    const poseOf = (who: string): PoseSt => {
      let st = poseBy.get(who);
      if (!st) { st = { body: [0, 0, 0], rotY: 0, hide: false }; poseBy.set(who, st); }
      return st;
    };
    const propOf = (name: string): PropSt => {
      let st = propBy.get(name);
      if (!st) { st = { off: [0, 0, 0], rotZ: 0, rotY: 0, scale: 1, hide: false, show: false }; propBy.set(name, st); }
      return st;
    };
    for (const act of CONTRACT_ACTIONS) {
      const mo = act.motion as MotionPrim | undefined;
      if (!mo) continue;
      if (mo.stills && !mo.stills.includes(effStill)) continue;
      const sceneRange = SCENE_RANGE_BY_VISUAL[act.source_visual_id] ?? [act.start_frame, act.end_frame];
      const inScene = f >= sceneRange[0] && f <= sceneRange[1];
      const active = f >= act.start_frame && f <= act.end_frame;
      const persistUntil = mo.persistUntil ?? sceneRange[1];
      const persisted = !active && mo.persist && f > act.end_frame && f <= persistUntil;
      const pre = !active && !persisted && inScene && f < act.start_frame;
      if (!active && !persisted && !pre) {
        if (f > act.end_frame) { // aksi sudah lewat: sentuhannya tercatat untuk pre aksi berikut
          for (const who of act.actor_who) touchedActor.add(who);
          for (const pn of [mo.prop, mo.prop2, mo.swap, ...(mo.pageSeq ?? []), ...(mo.pageSeq2 ?? []), ...(mo.hideProps ?? [])]) if (pn) touchedProp.add(pn);
        }
        continue;
      }
      const u = active ? (f - act.start_frame) / Math.max(1, act.end_frame - act.start_frame) : persisted ? 1 : 0;
      const contactU = Math.max(0, Math.min(1, (act.contact_frame - act.start_frame) / Math.max(1, act.end_frame - act.start_frame)));
      const dir = mo.dir ?? [70, -30];
      const dir2 = mo.dir2 ?? [dir[0] * 0.45, dir[1] + 150];
      const cycles = mo.cycles ?? 3;
      // --- prop ---
      const applyProp = (name: string | undefined, isSwap: boolean, isSecond = false) => {
        // hideBefore berlaku untuk prop2 bila prop2 ada (prop utama adalah
        // target kamera/aksi yang harus tetap tampil), selain itu prop utama.
        const hideBefore = mo.hideBefore && (isSecond || !mo.prop2);
        if (!name) return;
        const st = propOf(name);
        if (pre && touchedProp.has(name)) return; // state aksi sebelumnya menang, bukan reset prematur
        if (pre) {
          if (hideBefore && !isSwap) st.hide = true;
          if (isSwap) st.hide = true;
          const pf = isSecond && mo.prop2From ? mo.prop2From : mo.propFrom;
          if (pf && !isSwap) st.off = [...pf] as [number, number, number];
          if (mo.hinge && mo.hingeFrom != null && !isSwap) { st.hinge = mo.hingeFrom; st.hingeKind = mo.hinge; }
          return;
        }
        if (isSwap) { if (u >= (mo.swapAt ?? 0.55)) { st.show = true; st.hide = false; if (mo.swapOff) st.off = [...mo.swapOff] as [number, number, number]; if (mo.swapScale) st.scale = mo.swapScale; } else st.hide = true; return; }
        if (mo.swap && u >= (mo.swapAt ?? 0.55) && (mo.prim === "openBook" || mo.prim === "closeBook")) st.hide = true;
        if (mo.hideAfter && !(mo.prim === "pocketOut" && !isSecond) && u >= (mo.swapAt ?? (mo.prim === "pageflip" ? 0.08 : ["openBook","closeBook","openLaptop","closeLaptop"].includes(mo.prim) ? 0.55 : 0.85))) st.hide = true; // v10 pocketOut: hideAfter hanya prop2 (item di saku), prop utama tampil
        if (mo.showAfter && (mo.prim === "pocketOut" ? !isSecond : !mo.hideAfter) && u >= (mo.showAt ?? 0.2)) { st.show = true; st.hide = false; } // v10: pocketOut prop utama tampil (ponsel A135)
        if (active && hideBefore && mo.prim !== "pocketOut" && mo.prim !== "reach" && mo.prim !== "vibrate") st.hide = true;
        if (active && hideBefore && (mo.prim === "pocketOut" || mo.prim === "reach") && u < 0.3) st.hide = true;
        const pTo = isSecond && mo.prop2To ? mo.prop2To : mo.propTo;
        const pFrom = isSecond && mo.prop2From ? mo.prop2From : mo.propFrom;
        if (pTo) {
          const k = mo.prim === "reach" || mo.prim === "lift" ? ss(u, 0.2, 0.9)
            : mo.prim === "pocketIn" ? ss(u, 0.15, 0.85)
            : mo.prim === "pocketOut" || mo.prim === "handOver" || mo.prim === "receive" ? ss(u, 0.2, 0.85)
            : mo.attachHand && ["attach", "slide", "stack", "place", "gather", "serve"].includes(mo.prim)
              ? ss(u, mo.attachFrom ?? 0, mo.attachUntil ?? 0.92) // v11: prop bergerak hanya selama tangan menempel
            : ss(u, 0, 0.72);
          const from = pFrom ?? [0, 0, 0];
          st.off = [lerp(from[0], pTo[0], k), lerp(from[1], pTo[1], k), lerp(from[2], pTo[2], k)];
        }
        if (mo.propRotZ) st.rotZ = mo.propRotZ * ss(u, 0.1, 0.9);
        if (mo.rotY && name === mo.prop) st.rotY = mo.rotY * ss(u, 0, 0.7);
        if (mo.propScale) st.scale = lerp(1, mo.propScale, ss(u, 0.1, 0.9));
        // v13 A127: grip mengerat -> sampul buku menekuk (menyempit sumbu-x
        // mengikuti genggaman dua tangan); prim grip hanya dipakai A127.
        if (mo.prim === "grip" && !isSwap) st.scaleX = lerp(1, 0.68, ss(u, 0.1, 0.6));
        if (mo.prim === "pocketIn" && !isSwap) st.scale *= lerp(1, 0.26, ss(u, 0.45, 0.88)); // v9: item menyusut masuk mulut saku, bukan hilang mendadak
        if (mo.prim === "pocketOut" && !isSwap) st.scale *= lerp(0.26, 1, ss(u, 0.3, 0.8));
        if (mo.hinge && mo.hingeFrom != null && mo.hingeTo != null) {
          st.hinge = lerp(mo.hingeFrom, mo.hingeTo, ss(u, mo.hingeSpan?.[0] ?? 0.15, mo.hingeSpan?.[1] ?? 0.85)); st.hingeKind = mo.hinge;
        }
        if (active && mo.prim === "vibrate") st.off = [Math.sin(f * 2.4) * 0.03, Math.cos(f * 3.1) * 0.022, 0];
        if (active && mo.prim === "tremble") st.off = [Math.sin(f * 1.9) * 0.026, Math.sin(f * 2.7) * 0.02, 0];
        if (active && (mo.prim === "tap" || mo.prim === "pat")) st.off = [st.off[0], st.off[1] + Math.abs(Math.cos(u * (mo.cycles ?? 3) * Math.PI)) * 0.07, st.off[2]];
      };
      applyProp(mo.prop, false);
      applyProp(mo.prop2, false, true);
      applyProp(mo.swap, true);
      // v8: prop pendahulu (varian lama) disembunyikan eksplisit begitu
      // state berganti; sebelum ambang ia tampil sebagai state awal.
      for (const hn of mo.hideProps ?? []) {
        if (pre && touchedProp.has(hn)) continue;
        const hst = propOf(hn);
        if (!pre && u >= (mo.hideAt ?? 0)) { hst.hide = true; hst.show = false; }
        else { hst.show = true; hst.hide = false; }
      }
      if (mo.pageSeq?.length) { // halaman bergantian terbaca: 01/430 -> 02/380 -> catatan pindah
        const idx = pre ? -1 : mo.pageAt ? Math.max(0, mo.pageAt.filter((t) => u >= t).length - 1)
          : Math.min(mo.pageSeq.length - 1, Math.floor(u * mo.pageSeq.length));
        mo.pageSeq.forEach((pn, i) => {
          if (pre && touchedProp.has(pn)) return;
          const pst2 = propOf(pn);
          if (i === idx) { pst2.show = true; pst2.hide = false; } else pst2.hide = true;
        });
      }
      if (mo.pageSeq2?.length) { // halaman laptop bergantian sinkron buku (A164/A165)
        const idx2 = pre ? -1 : mo.pageAt ? Math.max(0, mo.pageAt.filter((t) => u >= t).length - 1)
          : Math.min(mo.pageSeq2.length - 1, Math.floor(u * mo.pageSeq2.length));
        mo.pageSeq2.forEach((pn, i) => {
          if (pre && touchedProp.has(pn)) return;
          const pst3 = propOf(pn);
          if (i === idx2) { pst3.show = true; pst3.hide = false; } else pst3.hide = true;
        });
      }
      if (active && mo.prim === "fade") { // puncak gelap tepat di contact_frame (frame ganti still)
        const fo = u < contactU ? ss(u, 0, Math.max(0.01, contactU)) : 1 - ss(u, contactU, 1);
        fadeOpacity = Math.max(fadeOpacity, fo * (mo.fade ?? 0.92));
      }
      // --- aktor ---
      for (const who of act.actor_who) {
        const mm = mo.perWho?.[who] ? { ...mo, ...mo.perWho[who] } : mo;
        const st = poseOf(who);
        if (pre && touchedActor.has(who)) continue;
        if (pre) {
          if ((mm.hideBefore && !mm.prop) || mm.actorHideBefore) st.hide = true;
          if (mm.exprFrom) st.expr = mm.exprFrom;
          if (mm.facingFrom != null) st.facing = mm.facingFrom;
          if (mm.headFrom != null) st.head = mm.headFrom;
          continue;
        }
        const hand = mm.hand ?? "R";
        const setHand = (off: [number, number]) => {
          if (mm.abs) {
            if (hand === "R" || hand === "both") { st.handAbsR = off; st.handR = undefined; }
            if (hand === "L" || hand === "both") { st.handAbsL = hand === "both" ? [-off[0], off[1]] : off; st.handL = undefined; }
            return;
          }
          if (hand === "R" || hand === "both") { st.handR = off; st.handAbsR = undefined; }
          if (hand === "L" || hand === "both") { st.handL = hand === "both" ? [-off[0], off[1]] : off; st.handAbsL = undefined; }
        };
        const prim = mm.prim;
        const rest: [number, number] = mm.abs ? [hand === "L" ? -95 : 95, 380] : [0, 0];
        if (prim === "reach" || prim === "lift") setHand(u < 0.5 ? lerp2(rest, dir, ss(u, 0, 0.45)) : lerp2(dir, dir2, ss(u, 0.55, 1)));
        else if (prim === "place" || prim === "attach" || prim === "stack" || prim === "gather" || prim === "serve" || prim === "slide")
          setHand(u < 0.86 ? lerp2(dir2, dir, ss(u, 0, 0.72)) : lerp2(dir, rest, ss(u, 0.88, 1)));
        else if (prim === "point") { const k = ss(u, 0, 0.3) * (mm.persist ? 1 : 1 - ss(u, 0.85, 1)); setHand(mm.abs ? [lerp(rest[0], dir[0], k), lerp(rest[1], dir[1], k) + Math.sin(u * cycles * Math.PI * 2) * 10 * k] : [dir[0] * k, dir[1] * k + Math.sin(u * cycles * Math.PI * 2) * 10 * k]); }
        else if (prim === "tap" || prim === "pat") setHand([dir[0], dir[1] + (active ? Math.abs(Math.cos(u * cycles * Math.PI)) * 58 : 0)]);
        else if (prim === "write" || prim === "type") {
          // v8: menulis yang pulpennya baru dikeluarkan dari saku (attachFrom>0)
          // mulai dari titik saku dada lalu ke halaman, bukan muncul di halaman.
          const fromPocket = prim === "write" && (mm.attachFrom ?? 0) > 0 && u < (mm.attachFrom ?? 0) + 0.12;
          if (fromPocket) setHand(lerp2([58, 440], dir, ss(u, 0, (mm.attachFrom ?? 0) + 0.12)));
          else setHand([dir[0] + (active ? Math.sin(u * cycles * Math.PI * 2) * 42 : 0), dir[1] + (active ? Math.cos(u * cycles * Math.PI * 2) * 20 : 0)]);
        }
        else if (prim === "spin") setHand([dir[0] + Math.cos(u * cycles * Math.PI * 2) * 58, dir[1] + Math.sin(u * cycles * Math.PI * 2) * 58]);
        else if (prim === "eat") { const ph = (u * cycles) % 1; const k = ph < 0.45 ? ss(ph, 0, 0.45) : 1 - ss(ph, 0.55, 1); setHand(lerp2(dir, mm.abs ? dir2 : [dir[0] * 0.3, dir[1] + 160], k)); st.head = 10 - k * 4; } // v9: sendok piring->mulut, kepala ikut
        else if (prim === "nod") { st.head = (mm.headFrom ?? 0) + (active ? (1 - Math.cos(u * cycles * Math.PI * 2)) * 17 : 0); if (active) st.body = [st.body[0], st.body[1] - Math.abs(Math.sin(u * cycles * Math.PI)) * 0.06, st.body[2]]; } // v9: angguk 17 derajat + badan turun, terbaca 640x360
        else if (prim === "shake") { st.rotY = active ? Math.sin(u * cycles * Math.PI * 2) * 0.48 : 0; st.look = active ? Math.sin(u * cycles * Math.PI * 2) * 1.3 : 0; st.facing = active && Math.sin(u * cycles * Math.PI * 2) < 0 ? -1 : 1; }
        else if (prim === "turn" || prim === "gaze" || prim === "hold" || prim === "state" || prim === "expr" || prim === "camera" || prim === "establishing" || prim === "walk" || prim === "fade") {
          const k = ss(u, 0, 0.65);
          if (mm.facing != null) st.facing = Math.round(lerp(mm.facingFrom ?? mm.facing, mm.facing, k));
          if (mm.look != null) st.look = mm.look * k;
          if (mm.head != null) st.head = lerp(mm.headFrom ?? 0, mm.head, k);
          if (mm.gazeSeq && u > 0.55) { const k2 = ss(u, 0.55, 0.82); const g2 = mm.gazeSeq;
            if (mm.facing != null) st.facing = Math.round(lerp(mm.facing, g2.facing, k2)) || (k2 > 0.5 ? g2.facing : mm.facing);
            st.look = lerp(mm.look ?? 0, g2.look, k2);
            if (g2.rotY != null) st.rotY = lerp(rotYOf(mm.rotY ?? 0), rotYOf(g2.rotY), k2);
            if (g2.head != null) st.head = lerp(mm.head ?? 0, g2.head, k2);
          } else if (mm.rotY != null && (prim === "turn" || prim === "gaze")) st.rotY = rotYOf(mm.rotY) * ss(u, 0, 0.65); // v12: profil menoleh terbaca
          if (prim === "hold" || prim === "gaze" || (prim === "walk" && mm.abs) || (mm.abs && (prim === "turn" || prim === "expr" || prim === "state"))) setHand(dir);
          if (mm.body) { const bf3 = mm.bodyFrom ?? mm.body; const bk3 = ss(u, 0, 0.65);
            st.body = [lerp(bf3[0], mm.body[0], bk3), lerp(bf3[1], mm.body[1], bk3), lerp(bf3[2], mm.body[2], bk3)]; }
        }
        else if (prim === "bow") st.head = lerp(mm.headFrom ?? 0, mm.head ?? 14, ss(u, 0, 0.7));
        else if (prim === "sit" || prim === "stand") {
          if (u >= 0.5) st.mode = prim;
          st.tilt = Math.sin(Math.min(1, u) * Math.PI) * 0.14;
          if (mm.body) { const bf = mm.bodyFrom ?? [0, 0, 0]; st.body = [lerp(bf[0], mm.body[0], ss(u, 0, 1)), lerp(bf[1], mm.body[1], ss(u, 0, 1)), lerp(bf[2], mm.body[2], ss(u, 0, 1))]; }
          setHand(mm.abs ? dir : [dir[0] * Math.sin(Math.min(1, u) * Math.PI), dir[1] * Math.sin(Math.min(1, u) * Math.PI)]);
        }
        else if (prim === "lean") { st.tilt = (mm.lean ?? 0.12) * ss(u, 0, 0.6); if (mm.body) st.body = [mm.body[0] * ss(u, 0, 0.6), 0, mm.body[2] * ss(u, 0, 0.6)]; setHand(dir); }
        else if (prim === "fold") { const k = ss(u, 0, 0.6); st.handAbsL = [lerp(-95, 52, k), lerp(380, 532, k)]; st.handAbsR = [lerp(95, -52, k), lerp(380, 505, k)]; st.handL = undefined; st.handR = undefined; } // v9: silang di dada (y438-462), bukan di leher/akikimbo
        else if (prim === "grip") { const tr = Math.sin(f * 1.7) * 14; const sq = ss(u, 0, 0.5);
          // v8: dir = titik genggam tangan kiri buku satu tangan; tangan kanan
          // ikut menggenggam tepi kanan buku, keduanya mengerat ke dalam.
          const gx = mm.dir ? -Math.abs(mm.dir[0]) : -74, gy = mm.dir ? mm.dir[1] : 500;
          st.handAbsL = [lerp(gx, gx + 55, sq) + tr, gy + 22 * sq]; st.handAbsR = [lerp(gx + 124, gx + 70, sq) - tr, gy + 22 * sq];
          st.handL = undefined; st.handR = undefined; st.tilt = 0.09; st.body = [Math.sin(f * 2.1) * 0.01, st.body[1], st.body[2]]; }
        else if (prim === "tremble") { setHand([dir[0] + (active ? Math.sin(f * 1.9) * 17 : 0), dir[1] + (active ? Math.cos(f * 2.6) * 15 : 0)]); if (active) st.body = [Math.sin(f * 2.2) * 0.015, 0, 0]; }
        else if (prim === "breathe") { const bk = Math.sin(Math.min(1, u) * Math.PI); st.tilt = -0.07 * bk; st.head = (mm.headFrom ?? 0) - 6 * bk; st.body = [0, 0.035 * bk, 0]; }
        else if (prim === "pageflip") setHand([dir[0] + Math.sin(u * cycles * Math.PI) * -115, dir[1] + Math.abs(Math.sin(u * cycles * Math.PI)) * 85]); // v9: tangan tetap di halaman, bukan melayang jauh
        else if (prim === "openBook" || prim === "closeBook" || prim === "openLaptop" || prim === "closeLaptop")
          setHand(u < 0.6 ? lerp2(rest, dir, ss(u, 0, 0.4)) : lerp2(dir, dir2, ss(u, 0.6, 1)));
        else if (prim === "pocketIn") setHand(u < 0.8 ? lerp2(dir2, dir, ss(u, 0.1, 0.75)) : lerp2(dir, rest, ss(u, 0.85, 1)));
        else if (prim === "pocketOut") setHand(u < 0.45 ? lerp2(rest, dir, ss(u, 0, 0.4)) : lerp2(dir, dir2, ss(u, 0.5, 1)));
        else if (prim === "handOver" || prim === "receive") setHand(lerp2(rest, dir, ss(u, 0, 0.35) * (1 - ss(u, 0.85, 1) * 0.6)));
        else if (prim === "vibrate") { if (active) st.body = [Math.sin(f * 2.4) * 0.01, 0, 0]; setHand(lerp2(rest, dir, ss(u, 0, 0.5))); }
        else if (prim === "move") { if (mm.body) { const bf = mm.bodyFrom ?? [0, 0, 0]; st.body = [lerp(bf[0], mm.body[0], ss(u, 0, 1)), Math.abs(Math.sin(u * cycles * Math.PI)) * 0.03, lerp(bf[2], mm.body[2], ss(u, 0, 1))]; } setHand(dir); }
        else if (prim === "thumb") setHand([dir[0] + Math.sin(u * cycles * Math.PI * 2) * 26, dir[1] + Math.abs(Math.sin(u * cycles * Math.PI)) * 30]);
        if (mm.body && !["move","sit","stand","lean","state","hold","gaze","turn","expr"].includes(prim)) { const bf2 = mm.bodyFrom ?? mm.body; const bk2 = ss(u, 0, 0.6); st.body = [lerp(bf2[0], mm.body[0], bk2), lerp(bf2[1], mm.body[1], bk2), lerp(bf2[2], mm.body[2], bk2)];
          if (active && Math.hypot(mm.body[0] - bf2[0], mm.body[2] - bf2[2]) > 0.45) { st.mode = "stroll"; st.body[1] += Math.abs(Math.sin(u * 9 * Math.PI)) * 0.025; } } // v9: pindah tempat sepanjang counter = jalan (kaki stroll+bob), bukan meluncur
        // v12: dirL/dirR eksplisit tetap ikut osilasi prim (ketuk/mengetik),
        // bukan membekukan tangan di titik kontak.
        const osc: [number, number] = !active ? [0, 0]
          : prim === "tap" || prim === "pat" ? [0, Math.abs(Math.cos(u * cycles * Math.PI)) * 58]
          : prim === "type" || prim === "write" ? [Math.sin(u * cycles * Math.PI * 2) * 30, Math.cos(u * cycles * Math.PI * 2) * 16]
          : [0, 0];
        if (mm.dirL) { st.handAbsL = [mm.dirL[0] + osc[0], mm.dirL[1] + osc[1]]; st.handL = undefined; }
        if (mm.dirR) { st.handAbsR = [mm.dirR[0] - osc[0], mm.dirR[1] + osc[1]]; st.handR = undefined; }
        st.prim = prim;
        if (mm.expr && (!mm.exprFrom || u >= contactU)) st.expr = mm.expr;
        else if (mm.exprFrom && u < contactU) st.expr = mm.exprFrom;
        if (mm.facing != null && prim !== "turn" && prim !== "gaze" && prim !== "hold" && prim !== "state" && prim !== "expr") st.facing = mm.facing;
        if (mm.look != null && prim !== "shake" && prim !== "turn" && prim !== "gaze") st.look = mm.look;
        if (mm.head != null && prim !== "nod" && prim !== "bow" && prim !== "breathe") st.head = mm.head;
        if (mm.mode && prim !== "sit" && prim !== "stand") st.mode = mm.mode;
        if (mm.rotY != null && prim !== "shake" && !(mm.gazeSeq && u > 0.55)) st.rotY = rotYOf(mm.rotY) * ss(u, 0, 0.7); // v12: fase kedua gazeSeq tidak ditimpa rotY awal
        if (mm.hideAfter && !mm.prop && u >= 0.9) st.hide = true;
        if (mm.hideActorAfter != null && u >= mm.hideActorAfter) st.hide = true;
      }
      if (!pre) {
        for (const who of act.actor_who) touchedActor.add(who);
        for (const pn of [mo.prop, mo.prop2, mo.swap, ...(mo.pageSeq ?? []), ...(mo.pageSeq2 ?? []), ...(mo.hideProps ?? [])]) if (pn) touchedProp.add(pn);
      }
    }

    // ===== Animatic v7: prop menempel titik tangan (attach) =====
    // Kontak tangan-prop tidak lagi dua tebakan offset terpisah: prop yang
    // dipegang dipasang persis di titik tangan kartu aktor (hand design
    // coords -> dunia, yaw kartu + posisi walk/body aktor frame ini).
    type AttachSt = { pos: THREE.Vector3; rotZ: number; scale: number };
    const attachBy = new Map<string, AttachSt>();
    {
      const handWorldOf = (who: string, side: "R" | "L" | "both"): THREE.Vector3 | null => {
        const m = actors.find((x) => x.userData.who === who);
        if (!m) return null;
        const b = m.userData.animBase as Base;
        const bs = m.userData.baseSpec as { mode: string; handL?: [number, number]; handR?: [number, number] } | undefined;
        const pst = poseBy.get(who);
        const ws = walkState.get(who);
        const basePos = ws ? ws.pos : new THREE.Vector3(b.x, b.y, b.z);
        const px = basePos.x + (pst?.body[0] ?? 0), py = basePos.y + (pst?.body[1] ?? 0), pz = basePos.z + (pst?.body[2] ?? 0);
        const sc = (m.userData.charScale as number) ?? 1;
        const yaw = b.ry + (pst?.rotY ?? 0);
        const defL: [number, number] = bs?.handL ?? [-95, bs?.mode === "sit" ? 345 : 360];
        const defR: [number, number] = bs?.handR ?? [95, bs?.mode === "sit" ? 345 : 360];
        const hdL: [number, number] = pst?.handAbsL ?? (pst?.handL ? [defL[0] + pst.handL[0], defL[1] + pst.handL[1]] : defL);
        const hdR: [number, number] = pst?.handAbsR ?? (pst?.handR ? [defR[0] + pst.handR[0], defR[1] + pst.handR[1]] : defR);
        const hd: [number, number] = side === "both" ? [(hdL[0] + hdR[0]) / 2, (hdL[1] + hdR[1]) / 2] : side === "L" ? hdL : hdR;
        const dxm = hd[0] * SU * sc;
        return new THREE.Vector3(
          px + dxm * Math.cos(yaw) + Math.sin(yaw) * 0.09,
          py + hd[1] * SU * sc,
          pz - dxm * Math.sin(yaw) + Math.cos(yaw) * 0.09);
      };
      // v8: attach persisten aksi lama tidak boleh membangkitkan prop yang
      // sudah disentuh aksi lebih baru (sendok diletakkan, ponsel/buku masuk
      // saku, pulpen diletakkan kembali): sentuhan terakhir per prop menang.
      const latestTouch = new Map<string, number>();
      for (const act of CONTRACT_ACTIONS) {
        const mo = act.motion as MotionPrim | undefined;
        if (!mo || act.start_frame > f) continue;
        if (mo.stills && !mo.stills.includes(effStill)) continue;
        for (const pn of [mo.prop, mo.prop2, mo.swap, ...(mo.pageSeq ?? []), ...(mo.pageSeq2 ?? []), ...(mo.hideProps ?? [])])
          if (pn) latestTouch.set(pn, Math.max(latestTouch.get(pn) ?? -1, act.start_frame));
      }
      for (const act of CONTRACT_ACTIONS) {
        const mo = act.motion as MotionPrim | undefined;
        if (!mo?.attachHand && !mo?.attach2Hand) continue;
        if (mo.stills && !mo.stills.includes(effStill)) continue;
        const active = f >= act.start_frame && f <= act.end_frame;
        const persistUntil = mo.persistUntil ?? (SCENE_RANGE_BY_VISUAL[act.source_visual_id]?.[1] ?? act.end_frame);
        const persisted = !active && mo.persist && f > act.end_frame && f <= persistUntil;
        if (!active && !persisted) continue;
        const u = active ? (f - act.start_frame) / Math.max(1, act.end_frame - act.start_frame) : 1;
        const who = mo.attachWho ?? act.actor_who[0];
        if (!who) continue;
        const put = (name: string | undefined, side: "R" | "L" | "both" | undefined,
                     off?: [number, number, number], rotZ?: number, scale?: number) => {
          if (!name || !side) return;
          if ((latestTouch.get(name) ?? -1) > act.start_frame) return; // disentuh aksi lebih baru
          const hp = handWorldOf(who, side);
          if (!hp) return;
          if (off) hp.add(new THREE.Vector3(off[0], off[1], off[2]));
          attachBy.set(name, { pos: hp, rotZ: rotZ ?? 0, scale: scale ?? 1 });
        };
        if (u >= (mo.attachFrom ?? 0) && u <= (mo.attachUntil ?? 1.01)) {
          put(mo.prop, mo.attachHand, mo.attachOff, mo.attachRotZ, mo.attachScale);
          if (mo.swap && mo.attachSwap !== false) put(mo.swap, mo.swapHand ?? mo.attachHand,
            mo.swapHand ? mo.swapOff : mo.attachOff, mo.attachRotZ, mo.attachScale);
        }
        if (u >= (mo.attach2From ?? mo.attachFrom ?? 0) && u <= (mo.attach2Until ?? mo.attachUntil ?? 1.01))
          put(mo.prop2, mo.attach2Hand, mo.attach2Off, mo.attach2RotZ, mo.attachScale);
      }
    }
    // prop bernama (descendant) + base transform
    const propsAll = new Map<string, THREE.Object3D[]>();
    grp.traverse((o) => {
      if (!o.name || o === grp) return;
      if (!o.userData.dynBase) o.userData.dynBase = { x: o.position.x, y: o.position.y, z: o.position.z,
        rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z, vis: o.userData.walkBase?.vis ?? o.visible };
      const arr = propsAll.get(o.name) ?? []; arr.push(o); propsAll.set(o.name, arr);
    });
    // reset prop dinamis ke base (walk item delta diterapkan ulang di bawah
    // lewat posisi saat ini untuk item pegangan)
    for (const [name, arr] of propsAll) {
      if (name === "grip-dot-v14") continue; // v14: pool dot kontak dinamis, diposisikan sesudah loop prop
      if (name === "tangan-kontak" || name === "lengan-kontak") {
        for (const o of arr) o.visible = false; // dot/lengan statis still: tangan kartu dinamis menggantikan
        continue;
      }
      if (name === "jari-menunjuk") continue; // v8: jari penanya tarif tetap tampil; walk hide_items menyembunyikannya saat ia pulang
      if (name === "tutup-laptop" || name === "sampul-depan-buku") continue; // hinge: pass kedua
      const st = propBy.get(name);
      for (const o of arr) {
        const b = o.userData.dynBase;
        const isWalkItem = items.includes(o);
        if (!isWalkItem) o.position.set(b.x, b.y, b.z);
        o.rotation.set(b.rx, b.ry, b.rz);
        o.scale.set(b.sx, b.sy, b.sz);
        o.visible = b.vis;
        const at0 = attachBy.get(name);
        if (at0 && !st) { o.position.copy(at0.pos); o.rotation.z += at0.rotZ; if (at0.scale !== 1) o.scale.multiplyScalar(at0.scale); o.visible = true; }
        if (st) {
          o.position.x += st.off[0]; o.position.y += st.off[1]; o.position.z += st.off[2];
          o.rotation.z += st.rotZ; o.rotation.y += st.rotY;
          if (st.scale !== 1) o.scale.multiplyScalar(st.scale);
          if (st.scaleX != null && st.scaleX !== 1) o.scale.x *= st.scaleX;
          if (st.show) o.visible = true;
          if (st.hide) o.visible = false; // v8 hide menang atas show lama (blank laptop, buku Jumat)
          if (st.hinge != null) {
            o.traverse((c) => {
              if (c.name === "tutup-laptop" && st.hingeKind === "laptop") c.rotation.x = Math.PI / 2 - st.hinge!;
              if (c.name === "sampul-depan-buku" && st.hingeKind === "book") c.rotation.z = st.hinge!;
            });
          }
          const at = attachBy.get(name);
          if (at) { o.position.copy(at.pos); o.rotation.z += at.rotZ; if (at.scale !== 1) o.scale.multiplyScalar(at.scale); if (!st.hide) o.visible = true; }
        }
        if (["saku-kemeja", "buku-di-saku", "ponsel-di-saku"].includes(name)) {
          const pb = poseBy.get("Dontol")?.body; // v11: saku dada ikut badan saat aktor bergeser
          if (pb) { o.position.x += pb[0]; o.position.y += pb[1]; o.position.z += pb[2]; }
        }
      }
    }
    // v14 batch2: dot tangan kontak di permukaan prop/keyboard. Prop yang
    // berpindah (label/karung/buku agen/paket/buku kecil) membawa dot-nya
    // (parenting posisi prop + offset tepi), keyboard memakai titik dunia
    // tetap + bob ketuk/mengetik. Hanya aksi dengan gripDots (FAIL v13).
    {
      type GripDot = THREE.Group & { userData: { gripKey?: string } };
      const pool = (grp.userData.gripPool ??= []) as GripDot[];
      const specs: { who: string; pos: THREE.Vector3; r: number }[] = [];
      for (const act of CONTRACT_ACTIONS) {
        const mo = act.motion as MotionPrim | undefined;
        if (!mo?.gripDots?.length || f < act.start_frame || f > act.end_frame) continue;
        const u = (f - act.start_frame) / Math.max(1, act.end_frame - act.start_frame);
        for (const gd of mo.gripDots) {
          if (u < (gd.from ?? 0) || u > (gd.until ?? 1)) continue;
          let pos: THREE.Vector3 | null = null;
          if (gd.prop) {
            const vis = propsAll.get(gd.prop)?.find((o) => o.visible);
            if (vis) pos = vis.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(...(gd.off ?? [0, 0, 0])));
          } else if (gd.at) pos = new THREE.Vector3(...gd.at);
          if (!pos) continue;
          if (gd.bob) pos.y += Math.abs(Math.sin(u * (mo.cycles ?? 3) * Math.PI * 2)) * gd.bob;
          specs.push({ who: gd.who, pos, r: gd.r ?? 0.032 });
        }
      }
      const used = new Set<GripDot>();
      for (const sp of specs) {
        const key = `${sp.who}|${sp.r}`;
        let dot = pool.find((p) => p.userData.gripKey === key && !used.has(p));
        if (!dot) {
          dot = handDotAt(grp, sp.who, [0, -10, 0], 0, sp.r) as GripDot;
          dot.name = "grip-dot-v14"; dot.userData.gripKey = key; pool.push(dot);
        }
        used.add(dot);
        dot.position.copy(sp.pos); dot.visible = true;
      }
      for (const dot of pool) if (!used.has(dot)) dot.visible = false;
    }
    // layar presentasi: kosong Rabu pagi sampai tombol Nadia, 380 Senin,
    // 810 sesudahnya + sebulan kemudian (state persisten antar-builder).
    const screenMode = f < 2963 ? "380" : f < 14520 ? "blank" : f < 16636 ? "810" : "blank"; // grafik 810 tidak tampil lagi sebulan kemudian
    for (const scr of propsAll.get("layar-presentasi") ?? []) {
      scr.traverse((c) => {
        if (c.name !== "layar-muka") return;
        const mesh = c as THREE.Mesh;
        const mat = mesh.material as THREE.MeshLambertMaterial;
        if (screenMode === "blank") { mat.map = null; mat.color.set("#eef2f4"); }
        else { mat.map = d2ScreenTex(screenMode); mat.color.set("#ffffff"); }
        mat.needsUpdate = true;
      });
    }

    let speakerTaken = false;
    for (const m of actors) {
      const who = m.userData.who as string;
      const b = m.userData.animBase as Base;
      const ph = b.i * 1.37;
      const speaker = !speakerTaken && isSpeaker(who) && !hidden.has(who);
      if (speaker) speakerTaken = true;
      const mouthOpen = speaker && speaking && energy > 0.3;
      const ws = walkState.get(who);
      const pst = poseBy.get(who);
      m.visible = !hidden.has(who) && !(pst?.hide);
      if (ws && (ws.active || f <= ws.holdUntil)) {
        const dirSign = ws.dir.x < -0.05 ? -1 : 1;
        m.position.set(ws.pos.x, ws.pos.y + (ws.a.ride ? Math.sin(t * 22) * 0.004 : 0), ws.pos.z);
        m.rotation.y = b.ry + (m.userData.isSide ? 0 : ws.dir.x * 0.3);
        m.rotation.z = b.rz + (ws.a.ride ? 0 : ws.dir.x * 0.025);
        if (m.userData.isSide && !ws.a.ride) m.scale.x = dirSign * Math.abs(b.sx);
        else m.scale.x = b.sx;
        const walkHand = pst?.prim === "pocketIn" ? "pocket" : ws.a.ride ? "ride" : ws.a.hand ?? "keep"; // v9 A250: memasukkan buku ke saku sambil tetap berjalan
        const texKey = `walk|${Math.round(ws.phase * 16)}|${dirSign}|${mouthOpen ? 1 : 0}|${walkHand}`;
        if (m.userData.texKey !== texKey && m.userData.walkTex) {
          m.userData.texKey = texKey;
          const tex = m.userData.walkTex(ws.phase, dirSign, mouthOpen, walkHand);
          (m.material as THREE.MeshLambertMaterial).map = tex;
          if (m.customDepthMaterial) (m.customDepthMaterial as THREE.MeshDepthMaterial).map = tex;
        }
        // bayangan kontak di bawah kaki tokoh yang berjalan
        for (const bl of blobs) {
          if (bl.userData.blobFor !== who) continue;
          const bb = bl.userData.animBase as Base;
          bl.position.set(bb.x + (ws.pos.x - b.x), bb.y, bb.z + (ws.pos.z - b.z));
          bl.visible = m.visible;
        }
      } else {
        m.scale.x = b.sx;
        // Tekstur pose dinamis: tangan/ekspresi/facing/mode dari primitive
        // motion aksi; mulut pembicara tetap sinkron energi VO.
        const bs = m.userData.baseSpec as { mode: string; expr: string; facing: number; headTilt: number; handL?: [number, number]; handR?: [number, number] } | undefined;
        if (bs && m.userData.poseTex) {
          const q = (v: number, step: number) => Math.round(v / step) * step;
          const defL: [number, number] = bs.handL ?? [-95, bs.mode === "sit" ? 345 : 360];
          const defR: [number, number] = bs.handR ?? [95, bs.mode === "sit" ? 345 : 360];
          const ov: Record<string, unknown> = { mouthOpen };
          if (pst?.expr) ov.expr = pst.expr;
          if (pst?.facing != null) ov.facing = pst.facing;
          if (pst?.look != null) ov.look = q(pst.look, 0.25);
          if (pst?.head != null) ov.headTilt = q(pst.head, 2);
          if (pst?.mode) ov.mode = pst.mode;
          if (pst?.mode === "stroll") ov.phase = (f / 16) % 1;
          if (pst?.handL) ov.handL = [q(defL[0] + pst.handL[0], 12), q(defL[1] + pst.handL[1], 12)];
          if (pst?.handR) ov.handR = [q(defR[0] + pst.handR[0], 12), q(defR[1] + pst.handR[1], 12)];
          if (pst?.handAbsL) ov.handL = [q(pst.handAbsL[0], 12), q(pst.handAbsL[1], 12)];
          if (pst?.handAbsR) ov.handR = [q(pst.handAbsR[0], 12), q(pst.handAbsR[1], 12)];
          const texKey = "pose|" + JSON.stringify(ov);
          if (m.userData.texKey !== texKey) {
            m.userData.texKey = texKey;
            const tex = m.userData.poseTex(ov);
            (m.material as THREE.MeshLambertMaterial).map = tex;
            if (m.customDepthMaterial) (m.customDepthMaterial as THREE.MeshDepthMaterial).map = tex;
          }
        } else {
          const texKey = `mouth|${mouthOpen ? 1 : 0}`;
          if (m.userData.texKey !== texKey && m.userData.mouthTex) {
            m.userData.texKey = texKey;
            const tex = m.userData.mouthTex(mouthOpen);
            (m.material as THREE.MeshLambertMaterial).map = tex;
            if (m.customDepthMaterial) (m.customDepthMaterial as THREE.MeshDepthMaterial).map = tex;
          }
        }
        // Pose/state aksi aktif dari action-events.json (poseByWho):
        // aktor yang sedang menjalankan aksi atomik mendapat lean/bob
        // mengikuti progress aksi; pose dasar tetap pose still scene.
        const poseState = contract?.poseByWho[who];
        const poseEnv = poseState ? Math.sin(poseState.progress * Math.PI) : 0;
        if (poseState) {
          m.userData.contractActionId = poseState.actionId;
          m.userData.contractPose = poseState.pose;
          m.userData.contractTargetState = poseState.targetState;
        }
        const amp = (speaker ? 1 + energy * 1.6 : 1) * (1 + poseEnv * 0.1);
        const basePos = ws ? ws.pos : new THREE.Vector3(b.x, b.y, b.z);
        m.position.x = basePos.x + (pst?.body[0] ?? 0) + Math.sin(t * 2.1 + ph) * 0.005 * amp;
        m.position.y = basePos.y + (pst?.body[1] ?? 0) + Math.abs(Math.sin(t * 2.8 + ph)) * 0.007 * amp + (speaker ? energy * 0.006 : react * 0.02);
        m.position.z = basePos.z + (pst?.body[2] ?? 0);
        m.rotation.z = b.rz + (pst?.tilt ?? 0) + Math.sin(t * 1.9 + ph) * 0.008 * amp + poseEnv * 0.008 + (speaker ? Math.sin(t * 5.2 + ph) * 0.012 * energy : react * 0.02 * Math.sin(ph));
        const turn = speaker ? Math.sin(t * 1.4 + ph) * 0.02 : ((seg.idx + b.i) % 2 === 0 ? 0.05 : -0.04);
        m.rotation.y = b.ry + turn + (pst?.rotY ?? 0);
        for (const bl of blobs) if (bl.userData.blobFor === who) {
          bl.visible = m.visible;
          const bb = bl.userData.animBase as Base;
          bl.position.set(bb.x + (basePos.x - b.x) + (pst?.body[0] ?? 0), bb.y, bb.z + (basePos.z - b.z) + (pst?.body[2] ?? 0));
        }
      }
    }
    // ===== Kamera director per aksi (animatic v6) =====
    // Setiap aksi membawa camDist + fokus aktor/prop dari action-events.json.
    // Kamera tiba sebelum kontak, tahan sampai akhir aksi, glide ke aksi
    // berikutnya satu lokasi; establishing wide hanya di awal lokasi.
    // Jarak dipilih supaya tangan/prop/kontak/ekspresi/teks terbaca 640x360.
    {
      type CamKey = { start: number; end: number; dist: number; who?: string; who2?: string; prop?: string; prop2?: string; y?: number; wide?: boolean; off?: [number, number, number] };
      const keys: CamKey[] = [];
      for (const act of CONTRACT_ACTIONS) {
        const mo = act.motion as MotionPrim | undefined;
        if (!mo?.camDist) continue;
        if (mo.camAlt?.length) {
          for (const seg of mo.camAlt) keys.push({ start: seg.from, end: seg.to, dist: seg.dist,
            who: seg.who, who2: seg.who2, prop: seg.prop, prop2: seg.prop2, y: seg.y ?? mo.camY, off: seg.off });
          continue;
        }
        keys.push({ start: mo.camFrom ?? act.start_frame, end: mo.camTo ?? act.end_frame, dist: mo.camDist,
          who: mo.camWho ?? act.actor_who[0], who2: mo.camWho2, prop: mo.camPropName ?? (mo.camProp ? mo.prop : undefined),
          prop2: mo.camProp2, y: mo.camY, wide: mo.prim === "establishing", off: mo.camOff });
      }
      keys.sort((a, b) => a.start - b.start || a.dist - b.dist);
      const focusOf = (k: CamKey): THREE.Vector3 => {
        if (k.wide) return new THREE.Vector3(...still.look);
        const pts: THREE.Vector3[] = [];
        if (k.who) {
          const m = actors.find((x) => x.userData.who === k.who);
          if (m) pts.push(m.position.clone().add(new THREE.Vector3(0, k.y ?? 1.02, 0)));
        }
        if (k.who2) {
          const m2 = actors.find((x) => x.userData.who === k.who2);
          if (m2) pts.push(m2.position.clone().add(new THREE.Vector3(0, k.y ?? 1.02, 0)));
        }
        if (k.prop) {
          const arr = propsAll.get(k.prop);
          const vis = arr?.find((o) => o.visible); // v8: prop tersembunyi tidak menarik fokus kamera
          if (vis) pts.push(vis.getWorldPosition(new THREE.Vector3()));
        }
        if (k.prop2) {
          const arr = propsAll.get(k.prop2);
          const vis = arr?.find((o) => o.visible);
          if (vis) pts.push(vis.getWorldPosition(new THREE.Vector3()));
        }
        if (!pts.length) return new THREE.Vector3(...still.look);
        const c = pts.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / pts.length);
        if (k.off) c.add(new THREE.Vector3(...k.off)); // v12: geser fokus (teks laptop bebas rambut)
        if (k.y != null && k.prop && !k.who) c.y = k.y;
        return c;
      };
      // kunci aktif: yang mencakup frame ini dengan dist terkecil (klaster
      // simultan sudah disamakan di data); bila tidak ada, kunci terakhir
      // ditahan sampai glide ke kunci berikutnya mulai 42 frame sebelum kontak.
      let cur: CamKey | undefined, prev: CamKey | undefined, next: CamKey | undefined;
      for (const k of keys) {
        if (f >= k.start && f <= k.end) { // v11: di frame batas, aksi yang sedang berjalan selesai dulu di kamera
          if (!cur || (cur.start === f && k.start < f) || (cur.start === f) === (k.start === f) && k.dist < cur.dist) cur = k; }
        else if (k.end < f) { if (!prev || k.end > prev.end || (k.end === prev.end && k.dist < prev.dist)) prev = k; }
        else if (k.start > f) { if (!next || k.start < next.start) next = k; }
      }
      const LEAD = 24;
      let focus: THREE.Vector3, dist: number;
      if (cur) {
        // glide masuk dari kunci sebelumnya yang berakhir sebelum cur mulai
        const p = keys.filter((k) => k.end < cur!.start).sort((a, b) => b.end - a.end || a.dist - b.dist)[0];
        const glideU = p && cur.start - p.end < 400 ? glide((f - (cur.start - LEAD)) / (LEAD + 12)) : 1;
        if (p && glideU < 1 && f >= cur.start - LEAD) {
          focus = focusOf(p).lerp(focusOf(cur), glideU);
          dist = p.dist + (cur.dist - p.dist) * glideU;
        } else { focus = focusOf(cur); dist = cur.dist; }
        dist *= 1 - 0.035 * Math.min(1, (f - cur.start) / 90); // push-in pelan CAS
      } else if (next && prev && f >= next.start - LEAD) {
        const u = glide((f - (next.start - LEAD)) / (LEAD + 12));
        focus = focusOf(prev).lerp(focusOf(next), u);
        dist = prev.dist + (next.dist - prev.dist) * u;
      } else if (prev) { focus = focusOf(prev); dist = prev.dist; }
      else if (next) { focus = focusOf(next); dist = next.dist; }
      else { focus = new THREE.Vector3(...still.look); dist = 6; }
      const dirV = new THREE.Vector3(...still.cam).sub(new THREE.Vector3(...still.look)).normalize();
      dirV.y = Math.max(dirV.y, 0.22); dirV.normalize();
      camera.position.copy(focus).add(dirV.multiplyScalar(dist));
      camera.position.y = Math.min(2.75, Math.max(0.55, camera.position.y));
      camera.position.x = Math.min(4.55, Math.max(-4.55, camera.position.x)); // kamera tidak menembus dinding saat tokoh keluar ruangan
      camera.position.z = Math.min(3.35, camera.position.z);
      camera.lookAt(focus);
      camera.fov = still.fov; camera.updateProjectionMatrix();
    }
    // Fade transisi naskah (V007/V013): quad hitam depan kamera.
    let fadeMesh = grp.userData.fadeMesh as THREE.Mesh | undefined;
    if (!fadeMesh) {
      fadeMesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 30),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }));
      fadeMesh.renderOrder = 999; fadeMesh.frustumCulled = false;
      grp.add(fadeMesh); grp.userData.fadeMesh = fadeMesh;
    }
    (fadeMesh.material as THREE.MeshBasicMaterial).opacity = fadeOpacity;
    fadeMesh.visible = fadeOpacity > 0.01;
    if (fadeMesh.visible) {
      const dirV = new THREE.Vector3(); camera.getWorldDirection(dirV);
      fadeMesh.position.copy(camera.position).add(dirV.multiplyScalar(1.2));
      fadeMesh.lookAt(camera.position);
    }
    return target;
  }
}
export { STILLS };
