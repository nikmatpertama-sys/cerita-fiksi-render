// Tahap 3 background/world Dontol: 8 lokasi skrip, satu still per frame.
// Dunia 3D painted CAS: geometri three.js + material two-tone (lam), ink outline,
// grade day/golden, karakter kartu dari cast Tahap 2 terpasang skala proporsional.
// Tiap item skrip = objek 3D terpisah grounded (amplop, daftar gaji, HP, jam, uang).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { lam } from "./build";
import { planksHD, stoneHD, cobbleHD, grassHD, brick, roofHD } from "./paint";
import { Pen, bodyFront, ANTON_CAST, Expr } from "./toon";
import { Pool, Actor } from "./cast";
import { InkPass, noInkFallback, NOINK } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";

type G = THREE.Group;
const M = (c: string, tex?: THREE.Texture) => lam("bg" + c + (tex ? tex.uuid : ""), () => {
  if (tex) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3); }
  return { color: c, ...(tex ? { map: tex } : {}) };
});
const mesh = (p: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
};
const box = (p: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, c: string, ry = 0, tex?: THREE.Texture) => {
  const m = mesh(p, new THREE.BoxGeometry(w, h, d), M(c, tex), x, y, z); m.rotation.y = ry; return m;
};
const cyl = (p: THREE.Object3D, r0: number, r1: number, h: number, x: number, y: number, z: number, c: string, seg = 18) =>
  mesh(p, new THREE.CylinderGeometry(r0, r1, h, seg), M(c), x, y, z);
const sph = (p: THREE.Object3D, r: number, x: number, y: number, z: number, c: string, sy = 1) => {
  const m = mesh(p, new THREE.SphereGeometry(r, 20, 14), M(c), x, y, z); m.scale.y = sy; return m;
};
const blob = (p: THREE.Object3D, x: number, y: number, z: number, w: number, d = w * 0.55) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24),
    new THREE.MeshBasicMaterial({ color: "#33291f", transparent: true, opacity: 0.55, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.012, z); m.scale.set(w, d, 1); m.layers.set(NOINK); p.add(m);
};
const textTex = (title: string, lines: string[], bg = "#fdfaf0", fg = "#2a2438", accent = "#b03a2e") => {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 640;
  const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = accent; g.lineWidth = 10; g.strokeRect(14, 14, 484, 612);
  g.fillStyle = accent; g.font = "700 58px sans-serif"; g.textAlign = "center";
  g.fillText(title, 256, 92);
  g.fillStyle = fg; g.font = "700 40px sans-serif"; g.textAlign = "left";
  lines.forEach((l, i) => g.fillText(l, 36, 175 + i * 62));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const paper = (p: THREE.Object3D, title: string, lines: string[], w: number, x: number, y: number, z: number, rx = -Math.PI / 2 + 0.05, ry = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.set(rx, ry, 0); p.add(grp);
  const h = w * 1.25;
  mesh(grp, new THREE.BoxGeometry(w, h, 0.012), M("#f2ead8"), 0, 0, -0.008);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTex(title, lines) }));
  face.layers.set(NOINK); grp.add(face); blob(p, x, y - 0.03, z + 0.05, w * 1.1);
  return grp;
};
const sign = (p: THREE.Object3D, title: string, sub: string, w: number, x: number, y: number, z: number) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); p.add(grp);
  box(grp, w * 0.98, w * 0.33, 0.05, 0, 0, -0.03, "#fdfaf0");
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 348;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fdfaf0"; g.fillRect(0, 0, 1024, 348);
  g.strokeStyle = "#b03a2e"; g.lineWidth = 14; g.strokeRect(16, 16, 992, 316);
  g.fillStyle = "#b03a2e"; g.font = "700 120px sans-serif"; g.textAlign = "center"; g.fillText(title, 512, 150);
  g.fillStyle = "#2a2438"; g.font = "700 64px sans-serif"; g.fillText(sub, 512, 268);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.34), new THREE.MeshBasicMaterial({ map: t }));
  face.position.z = 0.045; face.layers.set(NOINK); grp.add(face);
  return grp;
};
const envelope = (p: THREE.Object3D, name: string, x: number, y: number, z: number, ry = 0, sealed = true) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.name = "amplop-" + name; p.add(grp);
  box(grp, 0.46, 0.035, 0.3, 0, 0.018, 0, "#f6e8c8");
  box(grp, 0.46, 0.012, 0.1, 0, 0.04, -0.1, sealed ? "#e8d5a8" : "#f6e8c8");
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 160;
  const g = cv.getContext("2d")!; g.fillStyle = "#f6e8c8"; g.fillRect(0, 0, 512, 160);
  g.fillStyle = "#2a2438"; g.font = "700 64px sans-serif"; g.textAlign = "center"; g.fillText(name, 256, 102);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.13), new THREE.MeshBasicMaterial({ map: t }));
  lab.rotation.x = -Math.PI / 2; lab.position.y = 0.048; lab.layers.set(NOINK); grp.add(lab);
  blob(p, x, y, z, 0.55, 0.38);
  return grp;
};
const money = (p: THREE.Object3D, x: number, y: number, z: number, n = 6, ry = 0.2) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; p.add(grp);
  for (let i = 0; i < n; i++) box(grp, 0.34, 0.014, 0.16, (i % 3 - 1) * 0.012, 0.008 + i * 0.015, (i % 2) * 0.01, i % 2 ? "#7ab648" : "#8fc45e", (i % 3 - 1) * 0.06);
  box(grp, 0.36, 0.02, 0.05, 0, 0.008 + n * 0.015, 0, "#e8c45a");
  blob(p, x, y, z, 0.45, 0.3);
  return grp;
};
const phone = (p: THREE.Object3D, title: string, lines: string[], x: number, y: number, z: number, ry = 0, rx = -0.25) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.set(rx, ry, 0); p.add(grp);
  box(grp, 0.34, 0.62, 0.035, 0, 0, 0, "#1d1b26");
  const cv = document.createElement("canvas"); cv.width = 384; cv.height = 704;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#e8f0e2"; g.fillRect(0, 0, 384, 704);
  g.fillStyle = "#2e7a5a"; g.fillRect(0, 0, 384, 84);
  g.fillStyle = "#fff"; g.font = "700 40px sans-serif"; g.textAlign = "left"; g.fillText(title, 28, 56);
  g.font = "31px sans-serif";
  lines.forEach((l, i) => {
    const yy = 140 + i * 92;
    g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(24, yy - 42, 330, 78, 18); g.fill();
    g.fillStyle = "#2a2438"; g.fillText(l, 42, yy + 8);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.56), new THREE.MeshBasicMaterial({ map: t }));
  scr.position.z = 0.02; scr.layers.set(NOINK); grp.add(scr);
  return grp;
};
const clock = (p: THREE.Object3D, x: number, y: number, z: number, hh: number, mm: number) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); p.add(grp);
  const rim = cyl(grp, 0.34, 0.34, 0.06, 0, 0, 0, "#2a2438", 28); rim.rotation.x = Math.PI / 2;
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fdfaf0"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.fillStyle = "#2a2438";
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.arc(128 + Math.sin(a) * 102, 128 - Math.cos(a) * 102, i % 3 ? 5 : 9, 0, 7); g.fill(); }
  const hand = (a: number, len: number, w: number, c: string) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath();
    g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * len, 128 - Math.cos(a) * len); g.stroke();
  };
  hand(((hh % 12) + mm / 60) * Math.PI / 6, 62, 13, "#2a2438");
  hand(mm * Math.PI / 30, 92, 9, "#b03a2e");
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.31, 28), new THREE.MeshBasicMaterial({ map: t }));
  face.position.z = 0.035; face.layers.set(NOINK); grp.add(face);
  return grp;
};
const pencil = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0.6) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; p.add(grp);
  const b = cyl(grp, 0.02, 0.02, 0.3, 0, 0.02, 0, "#f2c230", 10); b.rotation.z = Math.PI / 2;
  const tip = mesh(grp, new THREE.ConeGeometry(0.02, 0.06, 10), M("#e8cfa4"), 0.18, 0.02, 0); tip.rotation.z = -Math.PI / 2;
  return grp;
};
const mug = (p: THREE.Object3D, x: number, y: number, z: number, c = "#c0392b") => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); p.add(grp);
  cyl(grp, 0.075, 0.065, 0.14, 0, 0.07, 0, c, 18);
  cyl(grp, 0.068, 0.068, 0.015, 0, 0.135, 0, "#4a2c1a", 18);
  const h = mesh(grp, new THREE.TorusGeometry(0.05, 0.013, 8, 18, Math.PI), M(c), 0.08, 0.07, 0); h.rotation.z = -Math.PI / 2;
  blob(p, x, y, z, 0.2);
  return grp;
};
const chair = (p: THREE.Object3D, x: number, z: number, ry: number, c = "#5a6f8c", y = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; p.add(grp);
  box(grp, 0.52, 0.07, 0.5, 0, 0.47, 0, c);
  box(grp, 0.52, 0.62, 0.07, 0, 0.82, -0.24, c);
  for (const sx of [-0.22, 0.22]) for (const sz of [-0.2, 0.2]) cyl(grp, 0.025, 0.025, 0.47, sx, 0.235, sz, "#2a2a34", 8);
  blob(p, x, y, z, 0.65);
  return grp;
};
const table = (p: THREE.Object3D, w: number, d: number, x: number, z: number, c = "#a8724a", h = 0.78, tex?: THREE.Texture) => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); p.add(grp);
  box(grp, w, 0.08, d, 0, h - 0.04, 0, c, 0, tex ?? planksHD());
  box(grp, w - 0.15, 0.1, d - 0.15, 0, h - 0.13, 0, "#7a4f33");
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    box(grp, 0.09, h - 0.08, 0.09, sx * (w / 2 - 0.12), (h - 0.08) / 2, sz * (d / 2 - 0.12), "#6b452a");
  blob(p, x, 0, z, w * 1.05, d * 1.1);
  return grp;
};
const plant = (p: THREE.Object3D, x: number, z: number, s = 1, y = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.scale.setScalar(s); p.add(grp);
  cyl(grp, 0.24, 0.17, 0.36, 0, 0.18, 0, "#a8725a", 16);
  cyl(grp, 0.26, 0.26, 0.07, 0, 0.38, 0, "#c06a44", 16);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const leaf = sph(grp, 0.3, Math.cos(a) * 0.24, 0.72 + (i % 3) * 0.14, Math.sin(a) * 0.24, i % 2 ? "#4a9142" : "#62ae4c", 0.75);
    leaf.scale.x = 0.55; leaf.rotation.z = Math.cos(a) * 0.7;
  }
  sph(grp, 0.34, 0, 0.95, 0, "#56a447", 0.8);
  blob(p, x, y, z, 0.6 * s);
  return grp;
};
const window_ = (p: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, pane = "#bfe0f2", ry = 0) => {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; p.add(grp);
  box(grp, w + 0.16, h + 0.16, 0.1, 0, 0, -0.03, "#f2ead8");
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: pane }));
  gl.position.z = 0.03; gl.layers.set(NOINK); grp.add(gl);
  box(grp, 0.06, h, 0.06, 0, 0, 0.05, "#f2ead8");
  box(grp, w, 0.06, 0.06, 0, 0, 0.05, "#f2ead8");
  box(grp, w + 0.3, 0.09, 0.22, 0, -h / 2 - 0.1, 0.05, "#e8dcc2");
  return grp;
};
const door = (p: THREE.Object3D, x: number, z: number, ry: number, c = "#7a4f33") => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; p.add(grp);
  box(grp, 1.06, 2.26, 0.12, 0, 1.13, -0.03, "#e8dcc2");
  box(grp, 0.92, 2.12, 0.09, 0, 1.06, 0.02, c, 0, planksHD());
  box(grp, 0.66, 0.8, 0.04, 0, 1.55, 0.08, "#8a5f3d");
  box(grp, 0.66, 0.7, 0.04, 0, 0.55, 0.08, "#8a5f3d");
  sph(grp, 0.05, 0.36, 1.05, 0.12, "#e8c45a");
  return grp;
};
const room = (p: G, wall: string, floor: string, w = 12, d = 9, h = 3.15, tex?: THREE.Texture) => {
  const fl = box(p, w, 0.12, d, 0, -0.06, 0, floor, 0, tex ?? planksHD()); fl.castShadow = false;
  box(p, w, h, 0.18, 0, h / 2, -d / 2, wall);
  box(p, 0.18, h, d, -w / 2, h / 2, 0, wall);
  box(p, 0.18, h, d, w / 2, h / 2, 0, wall);
  box(p, w, 0.22, 0.06, 0, 0.11, -d / 2 + 0.12, "#8a7a66");
  box(p, w, 0.16, 0.24, 0, h - 0.08, -d / 2 + 0.1, "#e8dcc2");
  const ceil = box(p, w, 0.14, d, 0, h + 0.07, 0, "#ffd9a0"); ceil.castShadow = false; // plafon
};
const shelf = (p: THREE.Object3D, x: number, z: number, ry: number, w = 1.8, h = 2.1, c = "#8a5f3d") => {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; p.add(grp);
  for (const sx of [-1, 1]) box(grp, 0.08, h, 0.42, sx * (w / 2 - 0.04), h / 2, 0, c);
  const cols = ["#c0392b", "#2e6b9a", "#e8a13a", "#3a8c5a", "#7a4a9a", "#d96a4a"];
  for (let r = 0; r < 4; r++) {
    const y = 0.12 + r * (h - 0.2) / 3;
    box(grp, w, 0.06, 0.42, 0, y, 0, c);
    if (r < 3) for (let i = 0; i < 7; i++)
      box(grp, 0.09 + (i % 3) * 0.03, 0.34 + (i % 4) * 0.05, 0.3, -w / 2 + 0.22 + i * (w - 0.4) / 6, y + 0.22, 0, cols[(i + r * 2) % 6]);
  }
  blob(p, x, 0, z, w * 1.05, 0.7);
  return grp;
};
const lampHang = (p: THREE.Object3D, x: number, z: number, yTop = 3.15, c = "#2e6b7a") => {
  cyl(p, 0.015, 0.015, 0.7, x, yTop - 0.35, z, "#2a2438", 6);
  const shade = mesh(p, new THREE.ConeGeometry(0.34, 0.3, 20, 1, true), M(c), x, yTop - 0.82, z);
  shade.material = lam("bgshade" + c, () => ({ color: c, side: THREE.DoubleSide }));
  const bulb = sph(p, 0.09, x, yTop - 0.95, z, "#ffe9b0");
  bulb.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.1) });
  bulb.layers.set(NOINK);
  const pt = new THREE.PointLight("#ffd9a0", 32, 10, 1.6); pt.position.set(x, yTop - 1.0, z); p.add(pt);
};

type CharSpec = { i: number; x: number; z: number; y?: number; s?: number; mode?: "stand" | "sit"; expr?: Expr; facing?: -1 | 0 | 1; pose?: "point" | "dekap" | "open"; mirror?: boolean };
const addChars = (root: G, specs: CharSpec[]) => {
  const pool = new Pool();
  const actors = specs.map((sp) => {
    const c = ANTON_CAST[sp.i];
    const a = new Actor(root);
    a.r = pool.req(`bg${sp.i}|${sp.mode}|${sp.expr}|${sp.facing}|${sp.pose}`, 720, 1200, 1.2,
      (pen: Pen) => bodyFront(pen, c.o, { mode: sp.mode ?? "stand", expr: sp.expr ?? "neutral", facing: sp.facing ?? 0, pose: sp.pose, seed: c.seed }));
    const s = sp.s ?? 1.3;
    a.mesh.position.set(sp.x, sp.y ?? 0, sp.z);
    a.mesh.scale.set(sp.mirror ? -s : s, s, s);
    a.mesh.visible = true;
    blob(root, sp.x, sp.y ?? 0, sp.z + 0.05, 1.05 * s / 0.82);
    return a;
  });
  pool.flush();
  actors.forEach((a) => a.bind());
};
const GAJI = ["Darman 900rb ✓", "Yati 900rb ✓", "Slamet 750rb ✓", "Rina 900rb ✓", "Dodi 600rb ✓", "Dedi 900rb ✓", "Total 4.950.000"];

// ---------- 8 lokasi ----------
const setRapat = (r: G) => {
  room(r, "#f7cf92", "#9a8468");
  window_(r, -3.4, 2.1, -4.38, 2.6, 1.7); window_(r, 0.4, 2.1, -4.38, 2.6, 1.7);
  clock(r, 4.6, 2.7, -4.36, 8, 5);
  paper(r, "JADWAL", ["Senin  Rapat", "Selasa Cek daftar", "Rabu   Pantry", "Kamis  Klien bayar", "Jumat  Gaji petugas"], 0.95, 3.75, 1.7, -4.34, -0.06);
  door(r, 5.9, -1.5, -Math.PI / 2);
  lampHang(r, -1.6, -0.6); lampHang(r, 1.8, -0.6);
  table(r, 4.6, 1.7, 0, -0.5, "#8a5f3d");
  chair(r, -2.15, 0.75, Math.PI); chair(r, 0.85, 0.75, Math.PI, "#8a6a72"); chair(r, 1.7, -1.85, 0, "#5a7a72");
  chair(r, -3.2, -1.85, 0); chair(r, 3.4, 0.75, Math.PI, "#8a6a72");
  paper(r, "DAFTAR GAJI", GAJI, 0.62, -1.45, 0.82, -0.35, -Math.PI / 2 + 0.05, 0.15);
  paper(r, "DAFTAR HADIR", ["Senin–Sabtu", "Darman 6 hari", "Yati   6 hari", "Slamet 5 hari", "Dodi   4 hari", "Dedi   6 hari"], 0.55, -0.55, 0.82, -0.75, -Math.PI / 2 + 0.05, -0.2);
  pencil(r, -1.0, 0.79, 0.05);
  box(r, 0.55, 0.05, 0.4, 1.75, 0.81, -1.15, "#7a2436", 0.3); // map laporan Raka
  paper(r, "LAPORAN", ["Format rapi,", "isi: kosong"], 0.42, 1.75, 0.85, -1.15, -Math.PI / 2 + 0.05, 0.3);
  mug(r, 1.95, 0.78, -0.15, "#2e6b9a"); mug(r, -2.5, 0.78, -0.9, "#3a8c5a");
  plant(r, -5.2, -3.6, 1.25); plant(r, 5.2, 2.6, 1.0);
  shelf(r, -5.55, 0.6, Math.PI / 2, 2.2, 2.2);
  addChars(r, [
    { i: 0, x: -1.5, z: 0.95, y: 0, mode: "stand", expr: "worried", facing: 1 },
    { i: 1, x: 1.7, z: -1.7, y: 0, mode: "stand", expr: "laugh", facing: -1 },
    { i: 2, x: 3.35, z: -0.55, expr: "stern", facing: -1, pose: "point" },
  ]);
};
const setPantry = (r: G) => {
  room(r, "#dcead8", "#b8c4a8", 12, 9, 3.7, stoneHD());
  window_(r, 2.8, 2.2, -4.38, 3.0, 1.6, "#cfeaf8");
  clock(r, -4.8, 2.8, -4.36, 12, 15);
  // kitchen counter + cabinets + sink + dispenser + kulkas
  box(r, 5.6, 0.92, 0.85, 1.4, 0.46, -3.9, "#5a7a6b");
  box(r, 5.8, 0.08, 0.95, 1.4, 0.96, -3.9, "#e8dcc2", 0, stoneHD());
  for (let i = 0; i < 4; i++) box(r, 1.15, 0.66, 0.05, -0.6 + i * 1.35, 0.45, -3.45, "#4a6b5c");
  box(r, 5.6, 1.0, 0.55, 1.4, 2.95, -4.05, "#6b8c7a");
  for (let i = 0; i < 4; i++) box(r, 1.15, 0.8, 0.05, -0.6 + i * 1.35, 2.95, -3.75, "#5a7a6b");
  box(r, 1.1, 0.06, 0.6, 0.2, 0.99, -3.9, "#9ab4c4"); // sink
  const tap = cyl(r, 0.03, 0.03, 0.42, 0.2, 1.2, -4.15, "#c9d4dc", 10);
  const tap2 = cyl(r, 0.025, 0.025, 0.34, 0.2, 1.4, -4.0, "#c9d4dc", 10); tap2.rotation.x = Math.PI / 2;
  box(r, 0.75, 0.5, 0.55, 3.3, 1.25, -3.95, "#2a2a34"); // microwave
  box(r, 0.55, 0.36, 0.04, 3.22, 1.25, -3.66, "#7ab4d4");
  box(r, 0.95, 2.0, 0.8, -4.9, 1.0, -3.8, "#d96a4a"); // kulkas
  box(r, 0.95, 0.05, 0.82, -4.9, 1.45, -3.8, "#b85538");
  cyl(r, 0.025, 0.025, 0.5, -4.52, 1.15, -3.36, "#f2ead8", 8);
  cyl(r, 0.2, 0.24, 0.85, -3.7, 0.43, -3.9, "#e8e2d4", 16); // dispenser
  cyl(r, 0.17, 0.14, 0.42, -3.7, 1.08, -3.9, "#7ab4d4", 16);
  table(r, 2.6, 1.3, -0.6, 0.4, "#a8724a");
  chair(r, -2.2, 1.45, Math.PI); chair(r, 1.0, 1.45, Math.PI, "#8a6a72"); chair(r, -0.6, -0.65, 0, "#5a7a72");
  phone(r, "Putri", ["Kak, uang buku", "kuliah sudah masuk.", "Makasih ya.", "Gaji Kakak dibagi", "buat kami, Kakak", "sendiri selalu terakhir."], -1.15, 1.05, 0.55, 0.25);
  mug(r, 0.15, 0.78, 0.15); mug(r, -0.2, 0.78, 0.85, "#2e6b9a");
  cyl(r, 0.3, 0.34, 0.08, -1.9, 0.82, 0.2, "#e8c45a", 20); // piring
  sph(r, 0.16, -1.9, 0.9, 0.2, "#e2703a", 0.7);
  lampHang(r, -1.9, 0.4); lampHang(r, 3.2, -1.6, 3.7, "#a8725a");
  plant(r, 5.2, -3.5, 1.2); plant(r, -5.3, 2.8, 0.95);
  addChars(r, [
    { i: 0, x: -1.5, z: 1.25, y: 0, mode: "stand", expr: "shock", facing: 1 },
    { i: 1, x: -0.35, z: 1.95, expr: "grin", facing: -1, pose: "point" },
  ]);
  mug(r, 0.05, 1.02, 1.95);
};
const setMeja = (r: G) => {
  room(r, "#f7cf92", "#9a8468");
  window_(r, -2.6, 2.15, -4.38, 3.4, 1.75, "#a8d4f0");
  clock(r, 3.2, 2.55, -4.36, 3, 0);
  paper(r, "JADWAL GAJI", ["Jumat 15.00 siapkan", "6 amplop petugas", "17.00 ambil + tanda", "tangan daftar gaji"], 0.95, 1.55, 1.9, -4.34, -0.06);
  door(r, 5.9, 0.8, -Math.PI / 2);
  shelf(r, -5.55, -1.2, Math.PI / 2, 2.6, 2.4, "#6b7a8c");
  shelf(r, 5.55, -2.6, -Math.PI / 2, 2.0, 2.2, "#8a5f3d");
  // meja kerja berlaci berkunci
  const desk = new THREE.Group(); desk.position.set(-0.4, 0, 0.2); r.add(desk);
  box(desk, 3.6, 0.09, 1.6, 0, 0.76, 0, "#8a5f3d", 0, planksHD());
  box(desk, 1.1, 0.72, 1.45, -1.2, 0.36, 0, "#7a4f33");
  box(desk, 1.1, 0.72, 1.45, 1.2, 0.36, 0, "#7a4f33");
  for (const sx of [-1.2, 1.2]) for (let i = 0; i < 3; i++) {
    box(desk, 0.92, 0.17, 0.04, sx, 0.16 + i * 0.23, 0.74, "#8a5f3d");
    box(desk, 0.3, 0.035, 0.04, sx, 0.16 + i * 0.23, 0.78, "#e8c45a");
  }
  sph(desk, 0.045, 1.2, 0.62, 0.79, "#2a2438"); // kunci laci
  blob(r, -0.4, 0, 0.2, 3.8, 1.9);
  chair(r, -1.15, 1.55, Math.PI, "#5a6f8c");
  chair(r, 2.9, 1.3, Math.PI + 0.4, "#8a6a72");
  paper(r, "DAFTAR GAJI", GAJI, 0.66, -1.55, 0.84, 0.05, -Math.PI / 2 + 0.05, 0.12);
  money(r, -0.35, 0.81, 0.45, 9, 0.15);
  envelope(r, "Pak Dodi", 0.75, 0.81, -0.25, 0.18);
  envelope(r, "Pak Dedi", 0.8, 0.85, 0.18, -0.12);
  envelope(r, "Pak Slamet", 1.45, 0.81, -0.3, 0.3);
  envelope(r, "Bu Yati", 1.5, 0.81, 0.25, -0.2);
  envelope(r, "", -1.9, 0.81, 0.7, 0.5, false);
  pencil(r, -0.9, 0.81, 0.75, 1.1);
  box(r, 0.5, 0.16, 0.38, -2.0, 0.89, -0.35, "#2a2a34"); // telepon kantor
  const hs = box(r, 0.44, 0.07, 0.12, -2.0, 1.0, -0.35, "#3a3a48"); hs.rotation.z = 0.06;
  box(r, 0.55, 0.05, 0.42, 0.35, 0.83, -0.45, "#2e6b9a", -0.25); // buku harian
  mug(r, -2.15, 0.81, 0.45, "#3a8c5a");
  lampHang(r, -1.9, 0.2); lampHang(r, 3.4, -1.8, 3.7, "#a8725a");
  plant(r, -5.2, 3.0, 1.1); plant(r, 5.35, -3.7, 1.1);
  addChars(r, [
    { i: 0, x: -0.4, z: 1.35, y: 0, mode: "stand", expr: "worried", facing: 1 },
    { i: 2, x: 2.75, z: -0.5, expr: "neutral", facing: -1, pose: "open" },
  ]);
};
const setRuangSinta = (r: G) => {
  room(r, "#e8d8e8", "#a89074");
  window_(r, 2.4, 2.15, -4.38, 3.6, 1.8, "#ffc98a");
  clock(r, -5.0, 2.55, -4.36, 4, 55);
  shelf(r, -5.55, -0.8, Math.PI / 2, 2.8, 2.5, "#5e4a7a");
  door(r, 5.9, 1.8, -Math.PI / 2, "#5e4a7a");
  const desk = new THREE.Group(); desk.position.set(0.6, 0, -1.3); r.add(desk);
  box(desk, 3.4, 0.1, 1.5, 0, 0.78, 0, "#5e4a7a", 0, planksHD());
  box(desk, 1.0, 0.74, 1.35, -1.15, 0.37, 0, "#4a3a66");
  box(desk, 1.0, 0.74, 1.35, 1.15, 0.37, 0, "#4a3a66");
  for (const sx of [-1.15, 1.15]) for (let i = 0; i < 3; i++) box(desk, 0.82, 0.16, 0.04, sx, 0.16 + i * 0.23, 0.69, "#5e4a7a");
  blob(r, 0.6, 0, -1.3, 3.6, 1.8);
  chair(r, 0.6, -2.55, 0, "#5e4a7a");
  chair(r, -1.45, 0.15, Math.PI, "#8a6a72"); chair(r, 1.9, 0.15, Math.PI, "#5a7a72");
  envelope(r, "Pak Darman", 0.1, 0.84, -1.15, 0.15, false);
  money(r, 1.05, 0.84, -1.3, 7, -0.2);
  paper(r, "DAFTAR GAJI", GAJI, 0.62, -0.85, 0.86, -1.45, -Math.PI / 2 + 0.05, -0.15);
  pencil(r, 0.55, 0.84, -0.85, 0.9);
  mug(r, 2.0, 0.83, -1.7, "#7a4a9a");
  plant(r, -4.9, -3.6, 1.35); plant(r, 5.1, -3.6, 1.1);
  lampHang(r, 0.6, -1.2, 3.7, "#5e4a7a");
  sign(r, "KANTOR", "JASA KEBERSIHAN", 1.9, -3.6, 2.35, -4.34);
  addChars(r, [
    { i: 2, x: 0.6, z: -2.75, y: 0, mode: "stand", expr: "stern", facing: 0 },
    { i: 0, x: -0.7, z: 0.35, expr: "worried", facing: 1 },
    { i: 1, x: 2.6, z: 0.9, expr: "sad", facing: -1 },
  ]);
};
const setHalaman = (r: G) => {
  // eksterior sore golden: fasad kantor, halaman paving, pohon, pagar, halte
  const ground = box(r, 26, 0.12, 18, 0, -0.06, 1, "#c9b896", 0, cobbleHD()); ground.castShadow = false;
  box(r, 26, 0.1, 5, 0, -0.04, 8.5, "#6aab4f", 0, grassHD());
  // gedung kantor
  box(r, 15, 6.4, 1.2, 0, 3.2, -5.6, "#f0e0c0", 0, brick());
  box(r, 15.6, 0.5, 1.7, 0, 6.55, -5.6, "#a8725a", 0, roofHD("#a8725a"));
  box(r, 15.6, 0.45, 1.7, 0, 0.22, -5.6, "#8a7a66");
  for (let i = 0; i < 5; i++) window_(r, -5.6 + i * 2.8, 4.3, -4.95, 1.7, 1.9, "#ffd9a0");
  for (const x of [-5.6, -2.8, 2.8, 5.6]) window_(r, x, 1.9, -4.95, 1.7, 1.9, "#ffe6bb");
  door(r, 0, -4.95, 0, "#2e6b7a");
  box(r, 3.2, 0.18, 1.6, 0, 2.85, -4.5, "#2e6b7a"); // kanopi
  sign(r, "KANTOR", "JASA KEBERSIHAN", 3.4, 0, 5.15, -4.78);
  // pagar + gerbang
  for (let x = -9; x <= 9; x += 0.75) { if (Math.abs(x) < 1.6) continue; cyl(r, 0.035, 0.035, 1.15, x, 0.58, 7.6, "#3a5a6b", 8); }
  const rail = cyl(r, 0.04, 0.04, 18, 0, 1.12, 7.6, "#3a5a6b", 8); rail.rotation.z = Math.PI / 2;
  const rail2 = cyl(r, 0.03, 0.03, 18, 0, 0.55, 7.6, "#3a5a6b", 8); rail2.rotation.z = Math.PI / 2;
  // pohon
  const tree = (x: number, z: number, s: number) => {
    cyl(r, 0.16 * s, 0.24 * s, 2.2 * s, x, 1.1 * s, z, "#7a4f33", 10);
    sph(r, 1.25 * s, x, 3.1 * s, z, "#4a9142", 0.85);
    sph(r, 0.9 * s, x - 0.9 * s, 2.5 * s, z + 0.3, "#62ae4c", 0.8);
    sph(r, 0.85 * s, x + 0.9 * s, 2.6 * s, z - 0.2, "#56a447", 0.8);
    blob(r, x, 0, z, 2.6 * s);
  };
  tree(-7.6, -2.6, 1.15); tree(7.8, -2.2, 1.0); tree(-8.6, 3.4, 0.85);
  plant(r, -3.4, -4.2, 1.3); plant(r, 3.4, -4.2, 1.3); plant(r, 6.4, 4.6, 1.0);
  // halte sign + motor parkir
  cyl(r, 0.045, 0.045, 2.6, 6.9, 1.3, 4.4, "#3a5a6b", 10);
  paper(r, "HALTE", ["Angkot terakhir", "17.40"], 0.85, 6.9, 2.35, 4.42, -0.05);
  const motor = new THREE.Group(); motor.position.set(-6.6, 0, 4.3); motor.rotation.y = 0.5; r.add(motor);
  for (const sx of [-0.55, 0.55]) { const w = mesh(motor, new THREE.TorusGeometry(0.3, 0.09, 10, 22), M("#22222c"), sx, 0.3, 0); }
  box(motor, 1.15, 0.32, 0.34, 0, 0.62, 0, "#b03a2e");
  box(motor, 0.62, 0.12, 0.3, -0.28, 0.86, 0, "#2a2438");
  const bar = cyl(motor, 0.03, 0.03, 0.62, 0.62, 0.95, 0, "#c9d4dc", 8); bar.rotation.x = Math.PI / 2;
  sph(motor, 0.11, 0.68, 0.78, 0, "#ffe9b0");
  blob(r, -6.6, 0, 4.3, 1.9, 0.8);
  // meja kecil penyerahan + daftar gaji
  table(r, 1.7, 0.95, 2.6, 0.9, "#8a5f3d", 0.82);
  paper(r, "DAFTAR GAJI", GAJI, 0.6, 2.45, 0.87, 0.9, -Math.PI / 2 + 0.05, 0.1);
  pencil(r, 3.15, 0.84, 1.15, 0.7);
  envelope(r, "Pak Darman", 0.9, 0.95, 1.6, 0.2);
  addChars(r, [
    { i: 8, x: -3.6, z: 0.6, expr: "smile", facing: 1 },
    { i: 9, x: -2.35, z: 0.75, expr: "smile", facing: 1 },
    { i: 10, x: -1.1, z: 0.6, expr: "neutral", facing: 1 },
    { i: 11, x: 0.15, z: 0.75, expr: "smile", facing: 1 },
    { i: 12, x: 1.35, z: 0.6, s: 0.78, expr: "neutral", facing: 1 },
    { i: 13, x: 2.5, z: -0.75, expr: "smile", facing: -1 },
    { i: 0, x: 0.9, z: 2.15, expr: "relief", facing: -1, pose: "open" },
    { i: 2, x: 3.9, z: 1.5, expr: "smile", facing: -1 },
    { i: 1, x: 5.1, z: 0.4, expr: "sad", facing: -1 },
  ]);
};
const setKontrakan = (r: G) => {
  room(r, "#7a86a8", "#6a6258", 11, 8.5, 3.4, stoneHD());
  window_(r, 3.1, 2.0, -4.13, 2.2, 1.5, "#2a3a66");
  sph(r, 0.22, 3.7, 2.45, -4.05, "#f2ead8").material = new THREE.MeshBasicMaterial({ color: "#f2ead8" });
  clock(r, -4.2, 2.6, -4.11, 7, 30);
  paper(r, "KALENDER", ["Mei 2025", "Sabtu pulang", "kampung"], 0.85, -2.9, 1.95, -4.09, -0.05);
  door(r, -5.4, 0.6, Math.PI / 2, "#5a6b7a");
  // kasur lipat + bantal + selimut
  box(r, 2.5, 0.22, 1.25, -3.3, 0.11, -2.9, "#3a6b9a");
  box(r, 2.5, 0.08, 1.25, -3.3, 0.26, -2.9, "#7ab4d4");
  box(r, 0.75, 0.16, 0.5, -4.25, 0.36, -2.9, "#f2ead8");
  box(r, 1.3, 0.1, 1.1, -2.75, 0.33, -2.9, "#e2703a");
  blob(r, -3.3, 0, -2.9, 2.7, 1.5);
  // kipas angin berdiri
  cyl(r, 0.3, 0.36, 0.08, 4.5, 0.04, -2.6, "#3a3a48", 18);
  cyl(r, 0.035, 0.035, 1.25, 4.5, 0.68, -2.6, "#5a5a6a", 10);
  const fan = cyl(r, 0.42, 0.42, 0.1, 4.5, 1.45, -2.6, "#9ac2e8", 24); fan.rotation.x = Math.PI / 2;
  sph(r, 0.12, 4.5, 1.45, -2.52, "#5a6f8c");
  for (let i = 0; i < 3; i++) { const bl = box(r, 0.16, 0.62, 0.03, 4.5, 1.45, -2.53, "#cfe3f2"); bl.rotation.z = i * Math.PI * 2 / 3; }
  // meja kecil + gelas penyangga HP video call
  table(r, 1.9, 1.0, 0.2, 0.9, "#8a5f3d", 0.55);
  mug(r, -0.15, 0.55, 0.75, "#e8a13a");
  phone(r, "Kampung", ["Ibu Marni · Putri", "Bagas di dapur", "video call"], -0.55, 1.02, 0.62, 0.2, -0.12);
  envelope(r, "Ibu", 0.85, 0.56, 0.7, 0.2, false);
  envelope(r, "Putri", 0.9, 0.56, 1.15, -0.15, false);
  envelope(r, "Bagas", 0.35, 0.56, 1.3, 0.4, false);
  paper(r, "DAFTAR", ["Ibu   Rp500.000", "Putri Rp300.000", "Bagas Rp200.000"], 0.5, -0.65, 0.6, 1.2, -Math.PI / 2 + 0.05, -0.3);
  money(r, -0.55, 0.56, 0.55, 5, 0.3);
  box(r, 0.42, 0.07, 0.3, 1.25, 0.59, 0.35, "#4a2c1a", 0.4); // dompet
  pencil(r, 0.55, 0.56, 0.95, 1.3);
  shelf(r, 5.05, -0.6, -Math.PI / 2, 1.7, 1.9, "#6b7a8c");
  plant(r, -4.8, 2.9, 0.9);
  lampHang(r, 0.2, 0.6, 3.4, "#e8a13a");
  addChars(r, [
    { i: 0, x: 0.2, z: 2.05, y: 0, mode: "stand", expr: "smile", facing: 0 },
  ]);
};
const setDapur = (r: G) => {
  room(r, "#f7cf92", "#9c7c5c");
  window_(r, -3.2, 2.15, -4.38, 2.8, 1.7, "#a8d4f0");
  window_(r, 3.6, 2.15, -4.38, 2.2, 1.6, "#a8d4f0");
  door(r, 5.9, -0.8, -Math.PI / 2, "#7a8c62");
  clock(r, 1.9, 2.55, -4.36, 4, 0);
  // kompor + panci + rak piring
  box(r, 1.5, 0.85, 0.8, -4.6, 0.43, -3.85, "#5a6b7a");
  cyl(r, 0.3, 0.3, 0.05, -4.95, 0.89, -3.85, "#2a2a34", 20);
  cyl(r, 0.24, 0.2, 0.34, -4.95, 1.08, -3.85, "#c9d4dc", 20);
  cyl(r, 0.26, 0.26, 0.05, -4.95, 1.27, -3.85, "#9ab4c4", 20);
  cyl(r, 0.22, 0.22, 0.05, -4.2, 0.89, -3.85, "#2a2a34", 20);
  sph(r, 0.2, -4.2, 1.02, -3.85, "#3a3a48", 0.75);
  
  for (let i = 0; i < 4; i++) cyl(r, 0.19, 0.13, 0.05, -1.2 + i * 0.55, 2.62, -4.25, ["#e8f0f2", "#f2d8a0", "#cfe3dd", "#f2c8c8"][i], 18);
  box(r, 2.6, 0.07, 0.4, -0.35, 2.52, -4.25, "#8a5f3d");
  // meja kayu keluarga
  table(r, 3.6, 1.6, 0, 0.5, "#a8724a", 0.78);
  chair(r, -2.0, 1.75, Math.PI, "#7a8c62"); chair(r, 0.8, 1.85, Math.PI, "#a8725a"); chair(r, 2.2, 1.75, Math.PI, "#5a7a72");
  chair(r, -0.7, -0.75, 0, "#8a6a72"); chair(r, 1.0, -0.75, 0, "#5a6f8c");
  envelope(r, "Ibu", -0.55, 0.79, 0.35, 0.15, false);
  envelope(r, "Putri", 0.25, 0.79, 0.75, -0.2, false);
  envelope(r, "Bagas", 0.95, 0.79, 0.3, 0.35, false);
  paper(r, "DAFTAR", ["Ibu   Rp500.000", "+ Dimas Rp200.000", "Putri Rp300.000", "Bagas Rp200.000", "✓ ✓ ✓"], 0.55, -1.35, 0.83, 0.75, -Math.PI / 2 + 0.05, -0.25);
  pencil(r, -0.15, 0.79, 0.15, 1.0);
  mug(r, 1.65, 0.78, 0.85, "#3a8c5a"); mug(r, -1.7, 0.78, 0.25, "#c0392b");
  cyl(r, 0.34, 0.38, 0.09, 1.55, 0.83, 0.1, "#e8c45a", 20);
  sph(r, 0.17, 1.45, 0.92, 0.05, "#e2703a", 0.75); sph(r, 0.15, 1.68, 0.92, 0.18, "#f2c230", 0.75);
  lampHang(r, -1.8, 0.5, 3.15, "#a8725a");
  plant(r, -5.3, 2.7, 1.1); plant(r, 5.2, 3.0, 0.95);
  addChars(r, [
    { i: 5, x: -0.7, z: -0.95, y: 0, mode: "stand", expr: "smile", facing: 1 },
    { i: 6, x: 1.0, z: -0.95, y: 0, mode: "stand", expr: "smile", facing: -1 },
    { i: 0, x: -1.3, z: 1.55, y: 0, mode: "stand", expr: "relief", facing: 1 },
    { i: 4, x: 0.1, z: 1.55, y: 0, mode: "stand", expr: "smile", facing: 0 },
    { i: 3, x: 1.5, z: 1.55, y: 0, s: 0.8, mode: "stand", expr: "laugh", facing: -1 },
  ]);
};
const setWarung = (r: G) => {
  // warung kampung flashback sore golden: counter, rak barang, toples, timbangan
  const ground = box(r, 24, 0.12, 16, 0, -0.06, 1, "#cbb489", 0, cobbleHD()); ground.castShadow = false;
  box(r, 24, 0.1, 6, 0, -0.04, 8, "#7ab648", 0, grassHD());
  box(r, 11, 3.4, 0.25, 0, 1.7, -4.2, "#f2dfba", 0, planksHD());
  box(r, 0.25, 3.4, 7, -5.5, 1.7, -0.8, "#ecd8ae", 0, planksHD());
  box(r, 0.25, 3.4, 7, 5.5, 1.7, -0.8, "#ecd8ae", 0, planksHD());
  // atap seng miring + tiang
  const roof = box(r, 12.4, 0.14, 7.6, 0, 3.8, -1.1, "#a85a4a", 0, roofHD("#a85a4a", true));
  roof.rotation.x = 0.1;
  for (const px of [-5.4, 5.4]) { cyl(r, 0.09, 0.11, 3.3, px, 1.65, 2.9, "#7a5a40", 10); blob(r, px, 0, 2.9, 0.5); }
  for (const sx of [-5.2, 5.2]) cyl(r, 0.09, 0.11, 3.5, sx, 1.75, 2.9, "#7a4f33", 10);
  sign(r, "WARUNG MARNI", "Gula · Kopi · Beras", 2.9, 0.9, 2.78, -4.02);
  window_(r, -3.6, 2.0, -4.02, 1.9, 1.4, "#ffd9a0");
  door(r, 3.9, -4.05, 0, "#7a8c62");
  // rak barang belakang
  shelf(r, -2.2, -3.75, 0, 3.2, 2.3, "#8a5f3d");
  const jarCols = ["#e8c45a", "#c0392b", "#3a8c5a", "#e2703a", "#7ab4d4", "#f2ead8"];
  for (let i = 0; i < 6; i++) {
    cyl(r, 0.17, 0.17, 0.44, 1.1 + i * 0.42, 1.32, -3.8, jarCols[i], 14);
    cyl(r, 0.18, 0.18, 0.06, 1.1 + i * 0.42, 1.57, -3.8, "#b03a2e", 14);
  }
  box(r, 2.9, 0.07, 0.5, 2.15, 1.06, -3.8, "#8a5f3d");
  for (let i = 0; i < 5; i++) box(r, 0.34, 0.5, 0.3, 1.2 + i * 0.48, 0.35, -3.8, jarCols[(i + 2) % 6]);
  // counter warung + laci
  const counter = new THREE.Group(); counter.position.set(0, 0, 0.6); r.add(counter);
  box(counter, 5.2, 0.1, 1.1, 0, 1.02, 0, "#a8724a", 0, planksHD());
  box(counter, 5.0, 0.95, 0.95, 0, 0.48, 0, "#8a5f3d", 0, planksHD());
  box(counter, 1.1, 0.3, 0.05, -0.9, 0.72, 0.5, "#7a4f33"); // laci
  box(counter, 0.34, 0.04, 0.05, -0.9, 0.72, 0.54, "#e8c45a");
  blob(r, 0, 0, 0.6, 5.4, 1.5);
  paper(r, "CATATAN", ["Bu Tini", "gula 1 kg + kopi", "250 gram Rp15.000", "bayar Rp20.000", "kembali Rp5.000"], 0.6, -0.75, 1.12, 0.55, -Math.PI / 2 + 0.05, 0.15);
  pencil(r, -0.25, 1.08, 0.85, 0.8);
  // kantong gula + kopi, timbangan, toples permen
  const sack = (x: number, z: number, c: string, s = 1) => {
    const g2 = new THREE.Group(); g2.position.set(x, 1.07, z); g2.scale.setScalar(s); r.add(g2);
    sph(g2, 0.24, 0, 0.2, 0, c, 1.05);
    cyl(g2, 0.1, 0.15, 0.16, 0, 0.46, 0, c, 12);
    const tie = mesh(g2, new THREE.TorusGeometry(0.11, 0.02, 8, 16), M("#b03a2e"), 0, 0.4, 0); tie.rotation.x = Math.PI / 2;
  };
  sack(0.65, 0.45, "#f2ead8"); sack(1.15, 0.7, "#6b452a", 0.72);
  cyl(r, 0.2, 0.26, 0.12, 1.85, 1.13, 0.55, "#3a5a6b", 18); // timbangan
  cyl(r, 0.03, 0.03, 0.5, 1.85, 1.42, 0.55, "#c9d4dc", 8);
  const beam = cyl(r, 0.025, 0.025, 0.85, 1.85, 1.68, 0.55, "#c9d4dc", 8); beam.rotation.z = Math.PI / 2;
  for (const sx of [-0.4, 0.4]) cyl(r, 0.17, 0.1, 0.07, 1.85 + sx, 1.5, 0.55, "#e8c45a", 16);
  cyl(r, 0.19, 0.19, 0.5, -1.85, 1.32, 0.6, "#f2c8d8", 16);
  cyl(r, 0.2, 0.2, 0.06, -1.85, 1.6, 0.6, "#b03a6e", 16);
  money(r, 0.05, 1.08, 0.95, 3, 0.4);
  // bangku + pohon + pagar bambu
  box(r, 2.2, 0.09, 0.45, -3.6, 0.48, 2.2, "#8a5f3d", 0.15, planksHD());
  for (const sx of [-0.95, 0.95]) box(r, 0.1, 0.46, 0.4, -3.6 + sx, 0.23, 2.2, "#7a4f33");
  const tree = (x: number, z: number, s: number) => {
    cyl(r, 0.15 * s, 0.23 * s, 2.3 * s, x, 1.15 * s, z, "#7a4f33", 10);
    sph(r, 1.3 * s, x, 3.3 * s, z, "#4a9142", 0.85);
    sph(r, 0.9 * s, x - 0.95 * s, 2.65 * s, z + 0.3, "#62ae4c", 0.8);
    sph(r, 0.85 * s, x + 0.95 * s, 2.75 * s, z - 0.2, "#56a447", 0.8);
    blob(r, x, 0, z, 2.7 * s);
  };
  tree(-7.8, -1.5, 1.2); tree(8.0, 0.5, 1.0);
  for (let x = -9; x <= 9; x += 0.55) { if (Math.abs(x) < 2.2) continue; cyl(r, 0.04, 0.045, 1.05, x, 0.53, 7.4, "#c8a85e", 8); }
  const frail = cyl(r, 0.035, 0.035, 18, 0, 0.92, 7.4, "#a8873f", 8); frail.rotation.z = Math.PI / 2;
  plant(r, -4.9, 3.2, 1.15); plant(r, 4.9, 3.4, 1.0);
  lampHang(r, -2.4, 0.6, 3.75, "#a8725a");
  addChars(r, [
    { i: 0, x: -3.05, z: 0.55, s: 0.78, expr: "worried", facing: 1 },
    { i: 5, x: 2.95, z: 0.15, expr: "stern", facing: -1, pose: "point" },
    { i: 7, x: -0.55, z: 1.95, expr: "smile", facing: -1 },
  ]);
};
const SETS = [setRapat, setPantry, setMeja, setRuangSinta, setHalaman, setKontrakan, setDapur, setWarung];
export const BG_FRAMES = SETS.length;
const GOLDEN = new Set([3, 4, 7]);
const NIGHT = new Set([5]);

const Inner: React.FC<{ idx: number }> = ({ idx }) => {
  const { camera, scene } = useThree();
  const root = useMemo(() => {
    const r = new THREE.Group();
    const golden = GOLDEN.has(idx), night = NIGHT.has(idx);
    scene.background = new THREE.Color(night ? "#1e2a4a" : golden ? "#f7c98a" : "#b8d0ec");
    scene.fog = new THREE.Fog(night ? "#1e2a4a" : golden ? "#f2c49a" : "#b8d0ec", 13, 48);
    const hemi = new THREE.HemisphereLight(night ? "#8aa4d4" : "#cfe6ff", night ? "#3a3560" : "#9a8468", night ? 0.85 : 1.45);
    const sun = new THREE.DirectionalLight(golden ? "#ff9a3d" : night ? "#ffd9a0" : "#fff0d6", night ? 1.6 : golden ? 3.2 : 1.8);
    sun.position.set(golden ? -9 : 7, night ? 8 : 10, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.camera.left = -11; sun.shadow.camera.right = 11;
    sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -11;
    sun.shadow.camera.far = 45; sun.shadow.bias = -0.0004; sun.shadow.radius = 9;
    r.add(hemi, sun, sun.target);
    SETS[idx](r);
    return r;
  }, [idx, scene]);
  const fx = useMemo(() => {
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.85, luminanceThreshold: 0.85, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
    const mip = bloom.mipmapBlurPass; const setSize = mip.setSize.bind(mip);
    mip.setSize = (w: number, h: number) => setSize(Math.round((720 * w) / Math.max(h, 1)), 720);
    return {
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 38, nearScale: 1.6 }),
      bloom, tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    };
  }, [camera, scene]);
  const cam = camera as THREE.PerspectiveCamera;
  const wide = idx === 4 || idx === 7;
  cam.position.set(wide ? 0.9 : 0.6, wide ? 2.6 : 1.85, wide ? 8.9 : 5.55);
  cam.lookAt(-0.2, wide ? 1.45 : 1.12, -0.6);
  cam.fov = 42; cam.updateProjectionMatrix();
  fx.lens.focus = cam.position.distanceTo(new THREE.Vector3(0, 1.2, 0));
  fx.lens.cInf = 5;
  gradeFor(fx.grade, GOLDEN.has(idx) ? "golden" : "day");
  noInkFallback(root);
  return (
    <>
      <primitive object={root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    </>
  );
};
export const DontolBg: React.FC = () => {
  const f = useCurrentFrame();
  const idx = Math.min(BG_FRAMES - 1, Math.max(0, f));
  return (
    <AbsoluteFill style={{ background: "#b8d0ec" }}>
      <ThreeCanvas width={1280} height={720} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 42, near: 0.2, far: 300 }}>
        <Inner idx={idx} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
