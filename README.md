# cerita-fiksi-render

Render episode Cerita Fiksi (Remotion + three.js, 1280x720, 30fps) di GitHub Actions.
Repo publik, tanpa secret/API key. Satu episode di-render sebagai 15 chunk paralel
(225 frame per chunk), lalu digabung jadi satu file final.

## Cara render

1. Buka tab **Actions** di repo ini.
2. Pilih workflow **Render episode** di sidebar kiri.
3. Klik **Run workflow**, isi input (default sudah untuk episode Anton):
   - `episode`: `anton`
   - `total_frames`: `3306`
   - `chunk_frames`: `225`
4. Klik **Run workflow** hijau. Job `render` jalan 15 chunk paralel
   (matrix 0-14), lalu job `merge` menggabungkan semuanya.

## Cara unduh hasil

1. Buka run yang sudah selesai (centang hijau) di tab **Actions**.
2. Scroll ke bagian **Artifacts** di bawah.
3. Unduh **`anton-final`** — isinya `anton-final.mp4`
   (subtitle sudah dibakar, watermark logo kanan atas, VO + SFX sudah dimux).
4. Artifact chunk per potongan (`chunk-0` ... `chunk-14`) juga tersedia
   kalau perlu memeriksa potongan tertentu. Artifact final disimpan 30 hari,
   chunk 7 hari.

## Struktur

- `src/videos/anton/` — komposisi `AntonShort` (+ `AntonSheets` untuk character sheet)
- `episodes/anton/subtitles.ass` — subtitle frasa pendek (dibakar saat merge)
- `episodes/anton/make_subtitles.py` — generator subtitle tersebut
- `episodes/anton/assets/*.b64` — aset binary yang dikemas base64 teks:
  - `kenney.tar.gz.b64` — prop GLB Kenney + `Textures/colormap.png`
  - `vo-gemini-v1.mp3.b64` — voice over
  - `sfx-track-v1.ogg.b64` — track SFX (Opus 80k dari WAV aslinya)
  - `logo-cerita-fiksi-transparent.png.b64` — logo watermark
- `scripts/decode-assets.sh` — decode `.b64` ke `public/bridge/kenney/` dan `episodes/<episode>/decoded/`
- `scripts/render-chunk.sh <index>` — render satu chunk (Xvfb + llvmpipe, concurrency 1,
  verifikasi jumlah frame dengan ffprobe)
- `scripts/merge-final.sh` — concat chunk, bakar subtitle + watermark 120px/65% kanan atas,
  mix VO + SFX loudnorm -15 LUFS
- `.github/workflows/render.yml` — workflow `workflow_dispatch` saja

## Catatan

- Matrix chunk tetap 0-14 (15 chunk). Untuk `total_frames`/`chunk_frames` yang butuh
  lebih dari 15 chunk, tambah indeks matrix di `render.yml`. Chunk yang mulai di luar
  `total_frames` dilewati otomatis, dan merge gagal kalau total frame concat tidak
  sama dengan `total_frames`.
- Binary tidak pernah di-commit; semuanya lewat `.b64` dan di-decode di runner.
- Render lokal (kalau mau): `npm ci`, `bash scripts/decode-assets.sh anton`,
  `bash scripts/render-chunk.sh 0`, dst., lalu taruh chunk di `out/chunks/` dan
  `bash scripts/merge-final.sh anton`.
