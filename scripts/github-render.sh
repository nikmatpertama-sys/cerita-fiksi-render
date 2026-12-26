#!/usr/bin/env bash
# Helper sisi agent: trigger, pantau, dan download hasil workflow render
# GitHub Actions. Script ini TIDAK menyimpan token; autentikasi lewat
# `gh` yang sudah login, atau env GH_TOKEN yang disuplai mekanisme
# secure-entry agent (token tidak pernah ditulis ke chat/file/repo).
#
# Usage:
#   REPO=<owner>/<repo-render> bash github-render.sh dispatch \
#     <mode> <episode> <composition> [total_frames] [chunk_frames] \
#     [still_frames] [merge_mode] [only_chunk]
# mode: stills | animatic | render
# merge_mode: animatic | animation | final
#   REPO=<owner>/<repo-render> bash github-render.sh progress [run_id]
#   REPO=<owner>/<repo-render> bash github-render.sh watch [run_id]
#   REPO=<owner>/<repo-render> bash github-render.sh download [run_id] [dir]
#
# Progres dihitung dari job matrix run itu sendiri: job work
# ("render job <n>" / "animatic job <n>" / "stills job <n>") completed+success lawan
# total job work run itu. `gh run watch` saja BUKAN mekanisme progres —
# ia tidak menghitung chunk selesai/total. `progress` mencetak hitungan
# sekali; `watch` mengulang hitungan itu (tiap PROGRESS_INTERVAL detik,
# default 20) dan mencetak tiap hitungannya berubah, sampai run selesai.
#
# Contoh:
#   # Gate internal: animatic full episode 640x360 (bukan preview untuk user)
#   REPO=someuser/cerita-fiksi-render bash github-render.sh dispatch \
#     animatic episodeku EpisodeShort 3306 225 "0" animatic
#   # Tahap 5: animasi full quality, gabung animasi saja
#   REPO=someuser/cerita-fiksi-render bash github-render.sh dispatch \
#     render episodeku EpisodeShort 3306 225 "0" animation
#   # Tahap 8: gabung lengkap subtitle/watermark/VO/SFX/ambience
#   REPO=someuser/cerita-fiksi-render bash github-render.sh dispatch \
#     render episodeku EpisodeShort 3306 225 "0" final
#   REPO=someuser/cerita-fiksi-render bash github-render.sh dispatch \
#     stills episodeku EpisodeShort 3306 225 "0,150,300,450"
#   # Retry chunk 17 saja (merge dilewati, artifact render-17 saja)
#   REPO=someuser/cerita-fiksi-render bash github-render.sh dispatch \
#     render episodeku EpisodeShort 3306 225 "0" final 17
set -euo pipefail

REPO="${REPO:?REPO env required, format owner/repo-render}"
WORKFLOW="${WORKFLOW:-render.yml}"
command -v gh >/dev/null || {
  echo "gh CLI tidak ada. Install gh, atau pakai GitHub API langsung:" >&2
  echo "  POST https://api.github.com/repos/$REPO/actions/workflows/$WORKFLOW/dispatches" >&2
  echo "  header Authorization: Bearer <token dari secure entry>, body {\"ref\":\"main\",\"inputs\":{...}}" >&2
  exit 1
}

cmd="${1:?usage: github-render.sh dispatch|progress|watch|download ...}"
shift || true

resolve_run_id() {
  local run_id="${1:-}"
  if [ -z "$run_id" ]; then
    run_id="$(gh run list --repo "$REPO" --workflow "$WORKFLOW" --limit 1 \
      --json databaseId --jq '.[0].databaseId')"
  fi
  printf '%s\n' "$run_id"
}

# Satu baris progres asli run $1, dihitung dari daftar job run itu:
# selesai = job work completed+success, total = semua job work matrix
# (prepare/merge tidak dihitung chunk). Job gagal dihitung terpisah,
# tidak pernah masuk angka selesai.
progress_line() {
  local run_id="$1"
  gh api "repos/$REPO/actions/runs/$run_id/jobs?per_page=100" --paginate \
    --jq '.jobs[] | [.name, .status, (.conclusion // "")] | @tsv' |
  awk -F '\t' -v run_id="$run_id" '
    $1 ~ /^(render|animatic|stills) job [0-9]+$/ {
      total++
      split($1, parts, " ")
      mode = parts[1]
      if ($2 == "completed" && $3 == "success") done++
      else if ($2 == "completed" && $3 == "skipped") skipped++
      else if ($2 == "completed") {
        failed++
        failed_list = failed_list (failed_list ? "," : "") parts[3]
      }
      else if ($2 == "in_progress") running++
      else queued++
      next
    }
    $1 == "Prepare matrix" { prepare_status = $2; next }
    $1 ~ /^Merge \(/ { merge_status = $2; merge_conclusion = $3; next }
    END {
      unit = (mode == "stills" ? "still" : (mode == "animatic" ? "animatic" : "chunk"))
      if (total == 0) {
        stage = "prepare (total " unit " belum terbentuk)"
        printf "progres run %s: %s selesai 0 dari total belum terbentuk; tahap: %s\n", \
          run_id, unit, stage
        exit
      }
      if (done + failed + skipped < total)
        stage = (mode == "stills" ? "render still" : (mode == "animatic" ? "render animatic" : "render chunk"))
      else if (merge_status == "in_progress") stage = "merge"
      else if (merge_status == "completed" && merge_conclusion == "success") stage = "merge selesai"
      else if (merge_status == "completed" && merge_conclusion == "skipped") stage = unit " selesai (merge dilewati)"
      else if (merge_status == "completed") stage = "merge gagal"
      else if (merge_status != "") stage = "menunggu merge"
      else stage = unit " selesai, menunggu merge"
      printf "progres run %s: %s selesai %d dari total %d (gagal %d, berjalan %d, antre %d); tahap: %s", \
        run_id, unit, done, total, failed, running, queued, stage
      if (failed_list != "") printf "; %s gagal: %s", unit, failed_list
      printf "\n"
    }'
}

case "$cmd" in
  dispatch)
    MODE="${1:?mode: stills|animatic|render}"
    EPISODE="${2:?episode}"
    COMPOSITION="${3:?composition id}"
    TOTAL_FRAMES="${4:-3306}"
    CHUNK_FRAMES="${5:-225}"
    STILL_FRAMES="${6:-0}"
    MERGE_MODE="${7:-animation}"
    ONLY_CHUNK="${8:-}"
    case "$MERGE_MODE" in
      animatic|animation|final) ;;
      *) echo "unknown merge_mode: $MERGE_MODE (animatic|animation|final)" >&2; exit 1 ;;
    esac
    case "$MODE:$MERGE_MODE" in
      stills:*) ;;
      animatic:animatic|render:animation|render:final) ;;
      *) echo "kombinasi mode/merge_mode tidak valid: $MODE/$MERGE_MODE" >&2; exit 1 ;;
    esac
    # Branch main saja. only_chunk hanya untuk animatic/render; stills tidak punya retry chunk.
    if [ -n "$ONLY_CHUNK" ] && [ "$MODE" = "stills" ]; then
      echo "only_chunk tidak berlaku untuk mode stills" >&2; exit 1
    fi
    # Branch main saja. Loop perbaikan QC jalan terus, termasuk render ulang tiap putaran,
    # tanpa menunggu perintah user tiap putaran; progres render dilaporkan apa adanya, tanpa estimasi durasi.
    gh workflow run "$WORKFLOW" --repo "$REPO" --ref main \
      -f mode="$MODE" \
      -f episode="$EPISODE" \
      -f composition="$COMPOSITION" \
      -f total_frames="$TOTAL_FRAMES" \
      -f chunk_frames="$CHUNK_FRAMES" \
      -f still_frames="$STILL_FRAMES" \
      -f merge_mode="$MERGE_MODE" \
      -f only_chunk="$ONLY_CHUNK"
    echo "dispatched: $REPO $WORKFLOW mode=$MODE merge_mode=$MERGE_MODE episode=$EPISODE only_chunk=${ONLY_CHUNK:-} (ref main)"
    echo "run terbaru:"
    gh run list --repo "$REPO" --workflow "$WORKFLOW" --limit 1
    ;;
  progress)
    RUN_ID="$(resolve_run_id "${1:-}")"
    progress_line "$RUN_ID"
    ;;
  watch)
    RUN_ID="$(resolve_run_id "${1:-}")"
    INTERVAL="${PROGRESS_INTERVAL:-20}"
    case "$INTERVAL" in
      ''|*[!0-9]*) echo "PROGRESS_INTERVAL harus bilangan bulat detik: '$INTERVAL'" >&2; exit 1 ;;
    esac
    # Bukan `gh run watch`: progres dicetak dari hitungan job chunk
    # selesai lawan total (progress_line), tiap hitungannya berubah.
    LAST=""
    while :; do
      LINE="$(progress_line "$RUN_ID")"
      if [ "$LINE" != "$LAST" ]; then
        echo "$LINE"
        LAST="$LINE"
      fi
      read -r RUN_STATUS RUN_CONCLUSION <<EOF
$(gh run view "$RUN_ID" --repo "$REPO" --json status,conclusion \
  --jq '[.status, (.conclusion // "")] | @tsv')
EOF
      if [ "$RUN_STATUS" = "completed" ]; then
        echo "run $RUN_ID completed: ${RUN_CONCLUSION:-unknown}"
        [ "$RUN_CONCLUSION" = "success" ]
        exit
      fi
      sleep "$INTERVAL"
    done
    ;;
  download)
    RUN_ID="$(resolve_run_id "${1:-}")"
    DIR="${2:-out/github-artifacts}"
    mkdir -p "$DIR"
    gh run download "$RUN_ID" --repo "$REPO" --dir "$DIR"
    echo "artifacts run $RUN_ID -> $DIR"
    find "$DIR" -type f | sort
    ;;
  *)
    echo "unknown command: $cmd (dispatch|progress|watch|download)" >&2
    exit 1
    ;;
esac
