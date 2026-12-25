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

The VO workflows read these existing repository secrets:

- Gemini Developer API keys: `GEMINI1`, `GEMINI2`, `GEMINI3`
- ElevenLabs API keys: `ELE1`, `ELE2`, `ELE3`

Important: the three Gemini Developer API keys are valid Developer API
credentials, but they do **not** authenticate the required
`gemini-3.8-flash-tts` Gemini Enterprise model. That model is served by the
Gemini Enterprise Agent Platform and requires Google Cloud OAuth via a
service account. Add at least one new secret named
`GCP_TTS_SA1_JSON` containing the complete Google Cloud service-account JSON.
Optional `GCP_TTS_SA2_JSON` and `GCP_TTS_SA3_JSON` can hold service accounts
from other Google Cloud projects. The workflow tests OAuth token creation
without generating speech. The first actual model/permission check is the
50-character audition. Give the service account the Agent Platform User role
(`roles/aiplatform.user`) and enable the Gemini Enterprise Agent Platform
API in its project. Three service accounts in one project share that
project's quota; only separate projects create separate project quota.

The credential preflight checks Google Cloud OAuth, ElevenLabs model access,
remaining ElevenLabs character quota, and whether the three ElevenLabs keys
share a workspace. It does not generate audio. Gemini TTS quota is not exposed
by the model's Count Tokens API; usage metadata comes with the audio-generation
response.

The current ElevenLabs API keys are all Free tier. Their API voice catalogs
contain English voices only; Indonesian voices returned by the connected
ElevenLabs app workspace are not available to these three keys. Voice Library
voices cannot be used through the API on Free. The combined remaining TTS
balance measured on 2026-12-25 was 2,413 characters, too little for a full
episode fallback. The project does not assign English voices to Indonesian
characters or silently use the wrong voice. ElevenLabs remains configurable,
but this fallback stays disabled until an Indonesian voice owned/available
through the API and sufficient quota are present.

The generator is configured with Gemini as primary and ElevenLabs as
whole-speaker-group fallback. It rotates Gemini accounts only on explicit
HTTP 429 quota/rate rejection; 503, timeouts, and other uncertain outcomes
stop rather than risking a duplicate charge. It groups narration, each
important character, and extras separately. Requests are split only at
paragraph boundaries at 3,500 characters maximum. Full generation is blocked
until each speaker's voice recipe and audition are approved.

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
