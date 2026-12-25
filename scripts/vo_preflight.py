#!/usr/bin/env python3
"""Credential and model preflight for Cerita Fiksi VO.
Checks all six GitHub Actions secrets without generating audio or printing keys.
"""
from __future__ import annotations

import hashlib
import json
import os
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
COMMAND = ROOT / "vo-command.json"
OUT_JSON = ROOT / "vo-preflight.json"
OUT_MD = ROOT / "vo-preflight.md"
TIMEOUT = 20


def request_json(url: str, *, headers: dict[str, str] | None = None) -> tuple[int, Any, str]:
    req = urllib.request.Request(url, headers=headers or {}, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as response:
            raw = response.read()
            status = response.status
    except urllib.error.HTTPError as exc:
        raw = exc.read()
        status = exc.code
    except Exception as exc:
        # Never print the URL: a provider may include credentials in its query string.
        return 0, None, type(exc).__name__
    try:
        payload = json.loads(raw.decode("utf-8")) if raw else {}
    except Exception:
        payload = None
    detail = ""
    if status >= 400 and isinstance(payload, dict):
        error = payload.get("detail") or payload.get("error") or payload.get("message")
        if isinstance(error, dict):
            detail = str(error.get("status") or error.get("code") or "API error")
        elif isinstance(error, str):
            detail = error[:180]
    return status, payload, detail


def secret_env(name: str) -> str | None:
    value = os.getenv(name, "").strip()
    return value or None


def check_gemini(name: str) -> dict[str, Any]:
    key = secret_env(name)
    result: dict[str, Any] = {
        "slot": name,
        "configured": bool(key),
        "api_key_valid": False,
        "required_model_available": False,
        "status": "missing" if not key else "checking",
    }
    if not key:
        return result
    status, payload, detail = request_json(
        "https://generativelanguage.googleapis.com/v1beta/models",
        headers={"x-goog-api-key": key},
    )
    result["http_status"] = status or None
    if status != 200 or not isinstance(payload, dict):
        result.update(status="invalid_or_unreachable", detail=detail or f"HTTP {status or 'network error'}")
        return result
    result["api_key_valid"] = True
    models = payload.get("models", [])
    target = next(
        (
            model
            for model in models
            if isinstance(model, dict)
            and str(model.get("name", "")).endswith("/gemini-3.8-flash-tts")
        ),
        None,
    ) if isinstance(models, list) else None
    result["required_model_available"] = bool(target)
    if not target:
        result["status"] = "key_valid_model_not_available_on_gemini_api"
        result["detail"] = "API key valid, tetapi model wajib tidak muncul di katalog Gemini Developer API."
        return result
    result["model_methods"] = target.get("supportedGenerationMethods", [])
    # countTokens is a no-audio, no-character-charge check that verifies
    # model-level access before enabling any paid TTS generation.
    count_status, count_payload, count_detail = request_json(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:countTokens",
        headers={"x-goog-api-key": key, "content-type": "application/json"},
    )
    result["count_tokens_http_status"] = count_status or None
    result["count_tokens_access"] = count_status == 200 and isinstance(count_payload, dict)
    if result["count_tokens_access"]:
        result["status"] = "ready_for_audition"
        result["test_token_count"] = count_payload.get("totalTokens")
    else:
        result["status"] = "model_listed_but_count_tokens_blocked"
        result["detail"] = count_detail or f"countTokens HTTP {count_status or 'network error'}"
    return result


def check_elevenlabs(name: str) -> dict[str, Any]:
    key = secret_env(name)
    result: dict[str, Any] = {
        "slot": name,
        "configured": bool(key),
        "api_key_valid": False,
        "eleven_v4_available": False,
        "status": "missing" if not key else "checking",
    }
    if not key:
        return result
    headers = {"xi-api-key": key, "accept": "application/json"}
    status, subscription, detail = request_json(
        "https://api.elevenlabs.io/v1/user/subscription", headers=headers
    )
    result["http_status"] = status or None
    if status != 200 or not isinstance(subscription, dict):
        result.update(status="invalid_or_unreachable", detail=detail or f"HTTP {status or 'network error'}")
        return result
    result["api_key_valid"] = True
    used = subscription.get("character_count")
    limit = subscription.get("character_limit")
    result["tier"] = subscription.get("tier")
    if isinstance(used, int) and isinstance(limit, int):
        result["characters_used"] = used
        result["character_limit"] = limit
        result["characters_remaining"] = max(0, limit - used)
    result["subscription_status"] = subscription.get("status")

    model_status, models, _ = request_json(
        "https://api.elevenlabs.io/v1/models", headers=headers
    )
    if model_status == 200 and isinstance(models, list):
        for model in models:
            if isinstance(model, dict) and model.get("model_id") == "eleven_v4":
                result["eleven_v4_available"] = bool(
                    model.get("can_do_text_to_speech", False)
                )
                result["model_name"] = model.get("name")
                break

    user_status, user, _ = request_json("https://api.elevenlabs.io/v1/user", headers=headers)
    if user_status == 200 and isinstance(user, dict):
        workspace_id = user.get("workspace_id")
        if workspace_id:
            result["workspace_fingerprint"] = hashlib.sha256(
                str(workspace_id).encode()
            ).hexdigest()[:10]
    result["status"] = (
        "ready" if result["eleven_v4_available"] else "valid_key_model_unavailable"
    )

    voices_status, voices_data, _ = request_json(
        "https://api.elevenlabs.io/v1/voices", headers=headers
    )
    if voices_status == 200 and isinstance(voices_data, dict):
        voices = voices_data.get("voices", [])
        voice_rows = []
        if isinstance(voices, list):
            for voice in voices:
                if not isinstance(voice, dict):
                    continue
                labels = voice.get("labels") or {}
                voice_rows.append({
                    "name": voice.get("name"),
                    "voice_id": voice.get("voice_id"),
                    "category": voice.get("category"),
                    "language": labels.get("language") if isinstance(labels, dict) else None,
                    "accent": labels.get("accent") if isinstance(labels, dict) else None,
                    "description": (voice.get("description") or "")[:180],
                })
        result["voices"] = voice_rows
        result["voice_count"] = len(voice_rows)
    return result


def render_markdown(report: dict[str, Any]) -> str:
    lines = [
        "# Cerita Fiksi — VO credential preflight",
        "",
        f"Waktu UTC: {report['checked_at_utc']}",
        "Mode: **preflight saja** — tidak ada audio yang dibuat dan tidak ada karakter TTS yang ditagihkan.",
        "",
        "## Gemini (secret GEMINI1–GEMINI3)",
        "",
        "| Secret | Key valid | model tersedia | countTokens | Status |",
        "|---|---:|---:|---:|---|",
    ]
    for row in report["gemini"]:
        lines.append(
            f"| {row['slot']} | {'ya' if row.get('api_key_valid') else 'tidak'} | "
            f"{'ya' if row.get('required_model_available') else 'tidak'} | "
            f"{'lolos' if row.get('count_tokens_access') else 'gagal'} | {row['status']} |"
        )
        if row.get("detail"):
            lines.append(f"\n{row['slot']}: {row['detail']}\n")
    lines += [
        "",
        "## ElevenLabs (secret ELE1–ELE3)",
        "",
        "| Secret | Key valid | Plan | Sisa karakter | eleven_v4 tersedia | Workspace | Status |",
        "|---|---:|---|---:|---:|---|---|",
    ]
    for row in report["elevenlabs"]:
        remain = row.get("characters_remaining", "—")
        lines.append(
            f"| {row['slot']} | {'ya' if row.get('api_key_valid') else 'tidak'} | "
            f"{row.get('tier', '—')} | {remain} | "
            f"{'ya' if row.get('eleven_v4_available') else 'tidak'} | "
            f"{row.get('workspace_status', '—')} | {row['status']} |"
        )
    duplicates = report.get("duplicate_workspace_groups", [])
    lines += ["", "## Catatan penting", ""]
    if duplicates:
        for slots in duplicates:
            lines.append(
                f"- {', '.join(slots)} terhubung ke workspace ElevenLabs yang sama; "
                "key tambahan tidak menambah kuota akun tersebut."
            )
    else:
        lines.append("- Tidak ditemukan duplikasi workspace pada tiga key ElevenLabs yang berhasil dicek.")
    if not any(row.get("required_model_available") for row in report["gemini"]):
        lines += [
            "- Key Gemini teruji sebagai key API, tetapi model wajib gemini-3.8-flash-tts tidak tersedia "
            "melalui katalog Gemini Developer API. Jalur resmi model tersebut memakai Gemini Enterprise/"
            "Agent Platform dan OAuth/service account. Tiga API key saja belum cukup untuk menjalankan model itu.",
            "- Tidak ada fallback diam-diam ke model TTS lain. Nama model tidak diganti dari spesifikasi skill.",
        ]
    lines += [
        "- Eleven v4 hanya mendukung stability dan similarity_boost (serta clone_strength untuk "
        "jenis voice tertentu); style dan speed tidak didukung. Emosi/tempo perlu dibentuk lewat teks, "
        "tanda baca, dan audio tags yang kompatibel.",
        "- Voice catalog tiap secret disertakan di JSON hasil preflight agar suara yang sesuai bahasa "
        "bisa dipilih dan dikunci per pembicara.",
        "",
        "## Voice count",
        "",
    ]
    for row in report["elevenlabs"]:
        lines.append(f"- {row['slot']}: {row.get('voice_count', 0)} voice tersedia; katalog rinci tidak dimasukkan ke artifact.")
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    command = json.loads(COMMAND.read_text(encoding="utf-8")) if COMMAND.exists() else {"run": True}
    if not command.get("run", False):
        print("vo-command.json run=false; preflight dilewati.")
        return 0
    report = {
        "checked_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "mode": "preflight_only",
        "audio_generated": False,
        "gemini": [check_gemini(f"GEMINI{i}") for i in range(1, 4)],
        "elevenlabs": [check_elevenlabs(f"ELE{i}") for i in range(1, 4)],
    }
    fp_groups: dict[str, list[str]] = {}
    for row in report["elevenlabs"]:
        fp = row.get("workspace_fingerprint")
        if fp:
            fp_groups.setdefault(fp, []).append(row["slot"])
    duplicates = [slots for slots in fp_groups.values() if len(slots) > 1]
    duplicate_slots = {slot for group in duplicates for slot in group}
    report["duplicate_workspace_groups"] = duplicates
    for row in report["elevenlabs"]:
        row["workspace_status"] = (
            "workspace sama" if row["slot"] in duplicate_slots else
            ("workspace terpisah" if row.get("workspace_fingerprint") else "tidak diketahui")
        )
        row.pop("workspace_fingerprint", None)
        row.pop("voices", None)
    OUT_JSON.write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    OUT_MD.write_text(render_markdown(report), encoding="utf-8")
    print("Credential preflight completed. API keys are not printed or stored in artifacts.")
    for provider, rows in (("Gemini", report["gemini"]), ("ElevenLabs", report["elevenlabs"])):
        for row in rows:
            print(f"{provider} {row['slot']}: {row['status']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
