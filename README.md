# cerita-fiksi-render

Repo produksi Cerita Fiksi (Remotion + three.js, 1280x720, 30fps)
di GitHub Actions. Repo publik; semua API key hanya disimpan sebagai
GitHub Actions Repository Secrets. Render video, preflight VO, dan
generator VO berjalan di GitHub Actions.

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

## Automated voice-over (VO)

Six repository secrets are read by the VO workflows; secret values must
never be committed to the repository:

- Gemini: `GEMINI1`, `GEMINI2`, `GEMINI3`
- ElevenLabs: `ELE1`, `ELE2`, `ELE3`

The credential preflight workflow verifies API-key access, the configured
TTS model, ElevenLabs model access, remaining ElevenLabs character quota,
and whether the three ElevenLabs keys belong to separate workspaces.
It does not generate audio. Gemini API-key preflight confirms that the key
can list the TTS model and that `generateContent` is exposed; it cannot read
the project's live remaining daily quota from this endpoint. Gemini limits
are project-level, not key-level, so three keys from one Google project share
the same quota. A 429/503 response is therefore handled conservatively.

The generator is configured with Gemini as primary and ElevenLabs as
whole-speaker-group fallback. It rotates provider keys only after explicit
429/503 rejection; ambiguous network outcomes stop rather than risking a
duplicate charge. It groups narration, named characters, and extras
separately. Gemini requests are split only at paragraph boundaries at
3,500 characters maximum. Full generation is blocked until each speaker's
voice recipe and audition are approved.

Current command state is intentionally disabled:
`vo-run-command.json` has `run: false`.
Before an episode audition can run, add:

- `episodes/<episode>/SCRIPT-BERSIH.md`
- `episodes/<episode>/vo/VOICES.json`, based on
  `templates/VOICES.example.json`, with the exact selected voice and
  language for every speaker group.

Set `mode: "audition"` and `run: true` only after those episode files
are prepared. Each audition is limited to 50 characters per provider/voice.
Listen to the audition and mark the recipe approved before switching to
`mode: "full"`.

Eleven v4 does not support the skill's requested `style=0.5` or a speed
parameter. The generator therefore applies the supported v4 settings only:
stability 0.3, similarity boost 0.85, and speaker boost enabled; emotion and
pacing must be expressed through supported text/audio tags and punctuation.

The generator writes grouped speaker audio and a generation manifest under
`episodes/<episode>/vo/`. **This is not yet the finished final VO mix**:
paragraph-level alignment, chronological assembly, silence/cut checks,
pitch consistency report, and the final `episodes/<episode>/assets/vo.mp3.b64`
mux input still need to be completed and passed through the skill's full
fail-hard VO QC. No generated audio is committed or uploaded by the current
disabled command.
