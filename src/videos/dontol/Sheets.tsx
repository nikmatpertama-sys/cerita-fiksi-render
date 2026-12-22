import React, { useEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Pen, bodyFront, bodySide, ANTON_CAST, Expr } from "./toon";

// Tahap 2 sheets: frame = characterIndex*2 + (0 turnaround | 1 expressions+poses). 1600x1000.
const W = 1600, H = 1000;
const drawChar = (g: CanvasRenderingContext2D, cx: number, baseY: number, scale: number, fn: (p: Pen) => void, mirror = false) => {
  g.save(); g.translate(cx, baseY); g.scale(mirror ? -scale : scale, scale); g.translate(-300, -975);
  fn(new Pen(g)); g.restore();
};
const label = (g: CanvasRenderingContext2D, x: number, y: number, t: string, size = 30, bold = false) => {
  g.fillStyle = "#241726"; g.font = `${bold ? "700 " : ""}${size}px sans-serif`; g.textAlign = "center"; g.fillText(t, x, y);
};
export const DontolSheets: React.FC = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const ci = Math.min(13, Math.floor(f / 2)), sheet = f % 2;
  useEffect(() => {
    const g = ref.current?.getContext("2d"); if (!g) return;
    const c = ANTON_CAST[ci];
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#b8d0ec"); grad.addColorStop(0.55, "#e9e2cc"); grad.addColorStop(1, "#e7dcc4");
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(90,110,140,0.10)";
    for (let i = 0; i < 260; i++) { const x = (i * 173) % W, y = (i * 291) % H; g.beginPath(); g.ellipse(x, y, 14 + (i % 5) * 5, 3 + (i % 3), 0.4, 0, 7); g.fill(); }
    g.fillStyle = "#dcc9a4"; g.fillRect(0, H - 130, W, 130);
    g.fillStyle = "rgba(60,50,90,0.35)";
    const shadow = (x: number, y: number, w: number) => { g.beginPath(); g.ellipse(x + 14, y, w, 13, 0, 0, 7); g.fill(); };
    if (sheet === 0) { for (let i = 0; i < 7; i++) shadow(130 + i * 223, 886, 78); }
    else { for (let i = 0; i < 7; i++) { shadow(130 + i * 223, 566, 52); shadow(130 + i * 223, 941, 42); } }
    label(g, W / 2, 64, `${c.name} — ${sheet === 0 ? "turnaround + proporsi" : "ekspresi + pose"}`, 42, true);
    if (sheet === 0) {
      const views: [string, (p: Pen) => void, boolean][] = [
        ["profil kiri", (p) => bodySide(p, c.o, { mode: "stand", expr: "neutral", seed: c.seed }), true],
        ["3/4 kiri", (p) => bodyFront(p, c.o, { mode: "stand", expr: "neutral", facing: -1, seed: c.seed }), false],
        ["depan", (p) => bodyFront(p, c.o, { mode: "stand", expr: "neutral", facing: 0, seed: c.seed }), false],
        ["3/4 kanan", (p) => bodyFront(p, c.o, { mode: "stand", expr: "neutral", facing: 1, seed: c.seed }), false],
        ["profil kanan", (p) => bodySide(p, c.o, { mode: "stand", expr: "neutral", seed: c.seed }), false],
        ["belakang 3/4", (p) => bodyFront(p, c.o, { mode: "stand", expr: "neutral", facing: 1, back: true, seed: c.seed }), false],
        ["belakang", (p) => bodyFront(p, c.o, { mode: "stand", expr: "neutral", facing: 0, back: true, seed: c.seed }), false],
      ];
      views.forEach(([t, fn, mir], i) => {
        const x = 130 + i * 223;
        g.save(); if (t.startsWith("3/4") || t.startsWith("belakang 3/4")) { g.translate(x, 0); g.scale(0.82, 1); g.translate(-x, 0); } drawChar(g, x, 880, 0.72, fn, mir); g.restore(); label(g, x, 945, t, 27);
      });
      // proportion ruler: 3.5 head-heights
      g.strokeStyle = "#8c3b4a"; g.lineWidth = 3;
      const top = 880 - 0.72 * 975 + 0.72 * 60;
      g.beginPath(); g.moveTo(1535, top); g.lineTo(1535, 880); g.stroke();
      label(g, 1470, 140, "3,5 HH", 26, true);
    } else {
      const exprs: [string, Expr][] = [["netral", "neutral"], ["senyum", "smile"], ["sedih", "sad"], ["khawatir", "worried"], ["marah", "angry"], ["terharu", "relief"], ["tertawa", "laugh"]];
      exprs.forEach(([t, e], i) => {
        const x = 130 + i * 223;
        drawChar(g, x, 560, 0.46, (p) => bodyFront(p, c.o, { mode: "stand", expr: e, seed: c.seed }));
        label(g, x, 615, t, 27);
      });
      const poses: [string, (p: Pen) => void][] = [
        ["berdiri", (p) => bodyFront(p, c.o, { mode: "stand", expr: "neutral", seed: c.seed })],
        ["jalan", (p) => bodySide(p, c.o, { mode: "march", phase: 0.18, expr: "smile", seed: c.seed })],
        ["duduk", (p) => bodySide(p, c.o, { mode: "swing", pose: 0, expr: "neutral", seed: c.seed })],
        ["jongkok", (p) => bodySide(p, c.o, { mode: "push", pose: 0.7, expr: "nervous", seed: c.seed })],
        ["telapak terbuka", (p) => bodyFront(p, c.o, { mode: "stand", expr: "smile", pose: "open", seed: c.seed })],
        ["menunjuk", (p) => bodyFront(p, c.o, { mode: "stand", expr: "stern", pose: "point", seed: c.seed })],
        ["dekap", (p) => bodyFront(p, c.o, { mode: "stand", expr: "relief", pose: "dekap", seed: c.seed })],
      ];
      g.fillStyle = "#8a6a4a"; g.fillRect(130 + 2 * 223 - 62, 862, 124, 16); g.fillRect(130 + 2 * 223 - 52, 878, 12, 52); g.fillRect(130 + 2 * 223 + 40, 878, 12, 52);
      poses.forEach(([t, fn], i) => {
        const x = 130 + i * 223;
        drawChar(g, x, 935, 0.34, fn); label(g, x, 978, t, 25);
      });
    }
  }, [f, ci, sheet]);
  return <AbsoluteFill style={{ background: "#f3ead8" }}><canvas ref={ref} width={W} height={H} style={{ width: W, height: H }} /></AbsoluteFill>;
};
