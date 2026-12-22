#!/usr/bin/env python3
"""Subtitle frasa pendek Anton (Tahap 7 fiksi): ejaan asli SCRIPT.md,
timing proporsional panjang frasa di dalam tiap segmen VO (TIMING-GEMINI.md),
maks 5 kata/frasa, tidak overlap, fade 80 ms. Output subtitles.ass + SUBTITLES.md.
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))

# (mulai, durasi, [frasa...]) — seg01..seg18
SEG = [
 (0.000, 5.670, ["Tiga puluh kartu, Ton.", "Masih kurang bodoh?"]),
 (6.120, 18.550, ["Anton membersihkan kolam Pak Haji,", "upahnya Rp35.000.",
   "Orang kampung", "mencapnya bodoh.", "Padahal, tiap naik", "mengambil napas,",
   "Anton membaca satu kartu", "bahasa Inggris", "di rakit bambu.",
   "Kartu yang hafal", "ia masukkan", "ke ember biru", "di pematang."]),
 (25.120, 3.750, ["Dulu Anton berhenti sekolah", "kelas 2 SMP."]),
 (29.320, 4.230, ["Kerja boleh,", "belajar jangan berhenti."]),
 (34.000, 3.090, ["Sejak itu,", "ember biru selalu", "ikut ke kolam."]),
 (37.540, 3.270, ["Hari pertama,", "10 kartu masuk ember."]),
 (41.260, 4.340, ["Menyelam kok bawa kamus!"]),
 (46.050, 1.560, ["Sekalian minum."]),
 (48.060, 1.990, ["Hari kedua, 20 kartu."]),
 (50.500, 3.560, ["Ikan aja bingung", "lihat kamu."]),
 (54.510, 1.160, ["Sekalian minum."]),
 (56.120, 4.820, ["Hari ketiga, 30 kartu.", "Tawa mereka paling keras."]),
 (61.390, 0.970, ["Sekalian minum."]),
 (62.810, 10.390, ["Sore itu hujan", "turun deras.", "Besok pukul 07.00,",
   "tes kerja kapal dimulai.", "Sembilan kartu hilang,", "tulisannya luntur."]),
 (73.650, 3.220, ["Anton lulus.", "Nilai bahasa Inggrisnya tertinggi."]),
 (77.320, 8.830, ["Warga diam.", "Pak Haji menunduk.", "Anton tidak membela diri,",
   "tangannya yang kapalan", "memegang ember biru."]),
 (86.600, 10.380, ["Pak Haji memberi Anton", "sepatu kerja baru.",
   "Tapi 9 kartu itu", "tetap hilang.", "Pagi itu, Anton tetap",
   "menyelesaikan membersihkan kolam."]),
 (97.430, 12.750, ["Itulah menyelam sambil minum air:", "bekerja, sambil belajar",
   "untuk naik.", "Kamu tipe yang", "menertawakan proses,", "atau menjalani proses?",
   "Ceritakan di komentar,", "kirim ke teman", "yang lagi belajar", "sambil kerja."]),
]

def ts(t):
    cs = int(round(t * 100))
    h, cs = divmod(cs, 360000); m, cs = divmod(cs, 6000); s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"

rows = []
for i, (start, dur, phrases) in enumerate(SEG, 1):
    assert all(len(p.split()) <= 5 for p in phrases), (i, phrases)
    weights = [len(p) for p in phrases]
    total = sum(weights); t = start
    for p, w in zip(phrases, weights):
        d = dur * w / total
        rows.append((i, t, t + d, p)); t += d
    rows[-1] = (i, rows[-1][1], start + dur, rows[-1][3])
for a, b in zip(rows, rows[1:]):
    assert a[2] <= b[1] + 1e-9, (a, b)  # tidak overlap

ass = """[Script Info]
Title: Dicap Bodoh di Kolam Ikan - subtitle frasa pendek
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Noto Sans,40,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,3,1,2,80,80,36,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
for i, s, e, p in rows:
    ass += f"Dialogue: 0,{ts(s)},{ts(e)},Default,,0,0,0,,{{\\fad(80,80)}}{p}\n"
with open(os.path.join(HERE, "subtitles.ass"), "w", encoding="utf-8") as f:
    f.write(ass)

md = ["# Subtitle Anton — frasa pendek (Tahap 7)", "",
      "File bakar: `subtitles.ass` (1280x720, putih bold sans Noto Sans 40,",
      "outline hitam 3 + shadow 1, bawah tengah MarginV 36, fade 80 ms).",
      "Ejaan asli SCRIPT.md; timing proporsional panjang frasa dalam segmen VO",
      "TIMING-GEMINI.md; maks 5 kata/frasa; tidak overlap. Watermark: overlay",
      "ffmpeg oleh parent (logo transparan ±120 px, opacity ±65%, kanan atas).", "",
      "| Seg | Mulai | Selesai | Frasa |", "|---|---|---|---|"]
for i, s, e, p in rows:
    md.append(f"| seg{i:02d} | {s:.2f} | {e:.2f} | {p} |")
md += ["", f"Total {len(rows)} frasa, {rows[0][1]:.2f}–{rows[-1][2]:.2f} dtk."]
with open(os.path.join(HERE, "SUBTITLES.md"), "w", encoding="utf-8") as f:
    f.write("\n".join(md) + "\n")
print(f"{len(rows)} frasa, {rows[0][1]:.2f}-{rows[-1][2]:.2f}s")
