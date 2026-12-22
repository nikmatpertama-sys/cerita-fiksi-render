# cerita-fiksi-render

Repo render khusus Cerita Fiksi (Remotion + three.js, 1280x720, 30fps)
di GitHub Actions. Repo publik, tanpa secret/API key. Komputasi berat
(still, preview klip, render full chunk) jalan paralel di sini; naskah,
VO, kode animasi, dan QC tetap lokal di agent.

Workflow `.github/workflows/render.yml` hanya dipicu manual
(`workflow_dispatch`), tidak pernah dari push. Template dan perintah
lengkapnya ada di skill fiksi: `references/github-render.md`,
`references/github-render.yml`, `references/github-render/scripts/`.

## Cara menjalankan (sesudah persetujuan user)

Tab **Actions** → workflow **Fiksi render (stills / preview / full)** →
**Run workflow**, isi input:

- `mode`: `stills`, `preview`, atau `render`
- `episode`: folder di `episodes/` (mis. `anton`)
- `composition`: ID komposisi Remotion (mis. `AntonShort`)
- `total_frames`, `chunk_frames`: untuk mode render
- `still_frames`: daftar frame dipisah koma untuk mode stills
- `preview_start`, `preview_frames`: range klip mode preview

Matrix 20 job paralel; job di luar range dilewati. Mode preview/render
punya job merge yang hanya jalan sesudah `scripts/verify-chunks.sh`
membuktikan chunk lengkap dan total frame persis.

## Hasil

Artifact per job (`stills-N`, `preview-N`, `render-N`) disimpan 7 hari,
artifact merged (`<episode>-preview-merged` / `<episode>-render-merged`)
30 hari, di bawah run yang selesai di tab Actions.

## Struktur

- `src/videos/<episode>/` — komposisi episode
- `episodes/<episode>/subtitles.ass` — subtitle dibakar saat merge final
- `episodes/<episode>/assets/*.b64` — aset binary dikemas base64 teks
  (`vo.mp3.b64`, `sfx.ogg.b64`, `logo.png.b64`, `kenney.tar.gz.b64`),
  didecode di runner oleh `scripts/decode-assets.sh`
- `scripts/` — render chunk/still, decode aset, verifikasi chunk,
  merge preview/final
