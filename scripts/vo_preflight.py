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

from google.auth.transport.requests import Request as GoogleAuthRequest
from google.oauth2 import service_account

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
        "status": "missing" if not key else "checking",
    }
    if not key:
        return result
    status, payload, detail = request_json(
        "https://generativelanguage.googleapis.com/v1beta/models",
        headers={"x-goog-api-key": key},
    )
    result["http_status"] = status or None
    if status == 200 and isinstance(payload, dict):
        result["api_key_valid"] = True
        result["status"] = "developer_api_key_valid_but_not_gemini_enterprise_auth"
        result["detail"] = (
            "Key valid di Gemini Developer API, tetapi bukan OAuth credential untuk Gemini Enterprise Agent Platform TTS."
        )
    else:
        result.update(status="invalid_or_unreachable", detail=detail or f"HTTP {status or 'network error'}")
    return result


def check_gcp_tts_service_account(name: str) -> dict[str, Any]:
    raw = os.getenv(name, "").strip()
    result: dict[str, Any] = {
        "slot": name,
        "configured": bool(raw),
        "oauth_valid": False,
        "status": "missing" if not raw else "checking",
    }
    if not raw:
        return result
    try:
        info = json.loads(raw)
        if not isinstance(info, dict) or info.get("type") != "service_account":
            raise ValueError("credential type must be service_account")
        project_id = str(info.get("project_id", "")).strip()
        if not project_id:
            raise ValueError("project_id missing")
        credentials = service_account.Credentials.from_service_account_info(
            info,
            scopes=["https://www.googleapis.com/auth/cloud-platform"],
        )
        credentials.refresh(GoogleAuthRequest())
        if not credentials.token:
            raise ValueError("OAuth token missing")
        result["oauth_valid"] = True
        result["project_id"] = project_id
        result["status"] = "oauth_ready_model_permission_not_yet_tested"
    except Exception as exc:
        result["status"] = "invalid_service_account_or_oauth_failure"
        result["detail"] = type(exc).__name__
    return result


def check_elevenlabs(name: str, fallback_voice_ids: dict[str, str]) -> dict[str, Any]:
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
                    "gender": labels.get("gender") if isinstance(labels, dict) else None,
                    "age": labels.get("age") if isinstance(labels, dict) else None,
                    "description": (voice.get("description") or "")[:180],
                })
        result["voices"] = voice_rows
        result["voice_count"] = len(voice_rows)
        available_ids = {
            str(voice.get("voice_id"))
            for voice in voices
            if isinstance(voice, dict) and voice.get("voice_id")
        } if isinstance(voices, list) else set()
        result["fallback_voice_access"] = {
            speaker: bool(voice_id and voice_id in available_ids)
            for speaker, voice_id in fallback_voice_ids.items()
        }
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
        "| Secret | Gemini Developer API key | Bisa autentikasi Gemini Enterprise TTS? | Status |",
        "|---|---:|---:|---|",
    ]
    for row in report["gemini"]:
        lines.append(
            f"| {row['slot']} | {'valid' if row.get('api_key_valid') else 'tidak valid'} | tidak (butuh service account) | {row['status']} |"
        )
        if row.get("detail"):
            lines.append(f"\n{row['slot']}: {row['detail']}\n")
    lines += [
        "",
        "## Google Cloud service accounts (Gemini Enterprise TTS)",
        "",
        "| Secret | JSON configured | OAuth token valid | Project | Status |",
        "|---|---:|---:|---|---|",
    ]
    for row in report["gcp_service_accounts"]:
        lines.append(
            f"| {row['slot']} | {'ya' if row.get('configured') else 'tidak'} | "
            f"{'ya' if row.get('oauth_valid') else 'tidak'} | "
            f"{row.get('project_id', '—')} | {row['status']} |"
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
    lines += ["", "## Akses voice cadangan ElevenLabs", ""]
    for speaker, slots in report.get("fallback_voice_access", {}).items():
        lines.append(f"- {speaker}: " + (", ".join(slots) if slots else "belum tersedia di tiga akun"))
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
    gcp_projects = [row.get("project_id") for row in report["gcp_service_accounts"] if row.get("oauth_valid")]
    project_groups: dict[str, list[str]] = {}
    for row in report["gcp_service_accounts"]:
        if row.get("project_id"):
            project_groups.setdefault(row["project_id"], []).append(row["slot"])
    if any(len(slots) > 1 for slots in project_groups.values()):
        lines.append("- Beberapa service account memakai project yang sama; key itu tidak menambah kuota project.")
    if not gcp_projects:
        lines.append("- Gemini TTS belum siap: tambahkan GCP_TTS_SA1_JSON, GCP_TTS_SA2_JSON, GCP_TTS_SA3_JSON sebagai service-account JSON Google Cloud.")
    lines += [
        "- GEMINI1–GEMINI3 valid sebagai Gemini Developer API key, tetapi tidak mengautentikasi model Enterprise TTS. Generator membaca GCP_TTS_SA1_JSON–GCP_TTS_SA3_JSON.",
        "- Model Gemini TTS tidak mendukung countTokens; kuota harian tidak dapat dibaca lewat endpoint itu. Usage metadata tersedia pada respons audio; hanya HTTP 429 yang memicu rotasi setelah penolakan eksplisit.",
        "- Pemeriksaan ini hanya membaca autentikasi dan katalog model; belum ada audio dibuat. Generate pertama harus berupa audition maksimal 50 karakter.",
        "- Tidak ada fallback diam-diam ke model/voice lain. Provider alternatif wajib punya resep voice yang telah dites dan disetujui.",
    ]
    lines += [
        "- Eleven v4 hanya mendukung stability dan similarity_boost (serta clone_strength untuk "
        "jenis voice tertentu); style dan speed tidak didukung. Emosi/tempo perlu dibentuk lewat teks, "
        "tanda baca, dan audio tags yang kompatibel.",
        "- Jumlah voice tersedia dicek; nama dan voice ID akun tidak dimasukkan ke artifact publik. Eleven v4 tidak mendukung parameter style atau speed.",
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
    voices_file = ROOT / "episodes" / "dontol2" / "vo" / "VOICES.json"
    fallback_voice_ids: dict[str, str] = {}
    if voices_file.exists():
        try:
            voices_config = json.loads(voices_file.read_text(encoding="utf-8"))
            for speaker, recipe in (voices_config.get("groups") or {}).items():
                fallback = recipe.get("fallback") if isinstance(recipe, dict) else None
                if isinstance(fallback, dict) and fallback.get("voice_id"):
                    fallback_voice_ids[speaker] = str(fallback["voice_id"])
        except Exception:
            fallback_voice_ids = {}
    report = {
        "checked_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "mode": "preflight_only",
        "audio_generated": False,
        "gemini": [check_gemini(f"GEMINI{i}") for i in range(1, 4)],
        "gcp_service_accounts": [check_gcp_tts_service_account(f"GCP_TTS_SA{i}_JSON") for i in range(1, 4)],
        "elevenlabs": [check_elevenlabs(f"ELE{i}", fallback_voice_ids) for i in range(1, 4)],
    }
    project_groups: dict[str, list[str]] = {}
    for row in report["gcp_service_accounts"]:
        project = row.get("project_id")
        if project:
            project_groups.setdefault(project, []).append(row["slot"])
    report["duplicate_gcp_project_groups"] = [
        slots for slots in project_groups.values() if len(slots) > 1
    ]
    fp_groups: dict[str, list[str]] = {}
    for row in report["elevenlabs"]:
        fp = row.get("workspace_fingerprint")
        if fp:
            fp_groups.setdefault(fp, []).append(row["slot"])
    duplicates = [slots for slots in fp_groups.values() if len(slots) > 1]
    duplicate_slots = {slot for group in duplicates for slot in group}
    report["duplicate_workspace_groups"] = duplicates
    fallback_access: dict[str, list[str]] = {}
    for speaker in fallback_voice_ids:
        fallback_access[speaker] = [
            row["slot"] for row in report["elevenlabs"]
            if row.get("fallback_voice_access", {}).get(speaker)
        ]
    report["fallback_voice_access"] = fallback_access
    for row in report["elevenlabs"]:
        row["workspace_status"] = (
            "workspace sama" if row["slot"] in duplicate_slots else
            ("workspace terpisah" if row.get("workspace_fingerprint") else "tidak diketahui")
        )
        row.pop("workspace_fingerprint", None)
        row["voice_catalog"] = [
            {key: value for key, value in voice.items() if key != "voice_id"}
            for voice in row.get("voices", [])
        ]
        row.pop("voices", None)
        row.pop("fallback_voice_access", None)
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
