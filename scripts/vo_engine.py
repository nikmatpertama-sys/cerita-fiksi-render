#!/usr/bin/env python3
"""Grouped-speaker TTS engine for Cerita Fiksi. No generation unless run=true."""
from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
COMMAND = ROOT / "vo-run-command.json"
CONFIG = ROOT / "vo-config.json"
SLOTS = {"gemini": ["GEMINI1", "GEMINI2", "GEMINI3"],
         "elevenlabs": ["ELE1", "ELE2", "ELE3"]}
MODELS = {"gemini": "gemini-3.8-flash-tts", "elevenlabs": "eleven_v4"}
GEMINI_MAX = 3500
TIMEOUT = 120


class VOError(RuntimeError):
    pass


class ExplicitReject(VOError):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


class Ambiguous(VOError):
    pass


@dataclass
class Segment:
    index: int
    label: str
    speaker: str
    text: str


def read_json(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise VOError(f"File tidak ditemukan: {path.relative_to(ROOT)}")
    try:
        result = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        raise VOError(f"JSON tidak valid: {path.relative_to(ROOT)}") from exc
    if not isinstance(result, dict):
        raise VOError("Root file JSON harus object.")
    return result


def safe_path(rel: str) -> Path:
    path = (ROOT / rel).resolve()
    if ROOT not in path.parents:
        raise VOError("Path harus berada di dalam repository.")
    return path


def parse_script(path: Path, extras: list[str]) -> list[Segment]:
    pattern = re.compile(r"^\s*(VISUAL|NARASI|DIALOG\s+[^:]+)\s*:\s*(.*?)\s*$", re.I)
    extra_set = {str(x).strip().casefold() for x in extras}
    current_label: str | None = None
    lines: list[str] = []
    output: list[Segment] = []

    def flush() -> None:
        nonlocal current_label, lines
        if current_label:
            kind = current_label.split(None, 1)[0].upper()
            if kind in {"NARASI", "DIALOG"}:
                spoken = "\n".join(lines).strip()
                if len(spoken) >= 2 and spoken[0] == '"' and spoken[-1] == '"':
                    spoken = spoken[1:-1].strip()
                elif len(spoken) >= 2 and spoken[0] == "'" and spoken[-1] == "'":
                    spoken = spoken[1:-1].strip()
                if spoken:
                    if kind == "NARASI":
                        label, speaker = "NARASI", "NARASI"
                    else:
                        name = current_label.split(None, 1)[1].strip()
                        label = f"DIALOG {name}"
                        speaker = "EXTRAS" if name.casefold() in extra_set else label
                    output.append(Segment(len(output) + 1, label, speaker, spoken))
        current_label, lines = None, []

    for line in path.read_text(encoding="utf-8-sig").splitlines():
        match = pattern.match(line)
        if match:
            flush()
            current_label = match.group(1).strip()
            lines = [match.group(2).strip()] if match.group(2).strip() else []
        elif current_label:
            lines.append(line)
    flush()
    if not output:
        raise VOError("Tidak ada baris NARASI/DIALOG yang bisa dibaca.")
    return output


def group_segments(segments: list[Segment]) -> dict[str, list[Segment]]:
    groups: dict[str, list[Segment]] = {}
    for segment in segments:
        groups.setdefault(segment.speaker, []).append(segment)
    return groups


def chunks_for(segments: list[Segment], limit: int) -> list[list[Segment]]:
    result: list[list[Segment]] = []
    current: list[Segment] = []
    size = 0
    for segment in segments:
        if len(segment.text) > limit:
            raise VOError(
                f"Segmen {segment.index} ({segment.label}) lebih panjang dari {limit} karakter; "
                "naskah harus diperbaiki, bukan dipotong otomatis."
            )
        add = len(segment.text) + (2 if current else 0)
        if current and size + add > limit:
            result.append(current)
            current, size = [segment], len(segment.text)
        else:
            current.append(segment)
            size += add
    if current:
        result.append(current)
    return result


def request(url: str, headers: dict[str, str], body: dict[str, Any] | None = None,
            allow_404: bool = False) -> tuple[int, bytes, Any]:
    data = json.dumps(body, ensure_ascii=False).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers,
                                 method="POST" if body is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            status, raw = resp.status, resp.read()
    except urllib.error.HTTPError as exc:
        status, raw = exc.code, exc.read()
    except (TimeoutError, urllib.error.URLError, ConnectionError) as exc:
        raise Ambiguous(f"Request tidak pasti ({type(exc).__name__}); tidak diulang otomatis.") from exc
    try:
        payload = json.loads(raw.decode("utf-8")) if raw else {}
    except Exception:
        payload = None
    if status == 404 and allow_404:
        return status, raw, payload
    if status in (429, 503):
        message = "Penolakan eksplisit provider."
        if isinstance(payload, dict) and isinstance(payload.get("error"), dict):
            message = str(payload["error"].get("message") or message)[:300]
        raise ExplicitReject(status, message)
    if status < 200 or status >= 300:
        message = f"HTTP {status}"
        if isinstance(payload, dict) and isinstance(payload.get("error"), dict):
            message = str(payload["error"].get("message") or message)[:300]
        raise VOError(message)
    return status, raw, payload


def api_key(slot: str) -> str:
    value = os.getenv(slot, "").strip()
    if not value:
        raise VOError(f"Secret {slot} tidak tersedia.")
    return value


def preflight(provider: str, texts: list[str], recipe: dict[str, Any]) -> list[str]:
    if provider == "gemini":
        ready: list[str] = []
        for slot in SLOTS[provider]:
            key = os.getenv(slot, "").strip()
            if not key:
                continue
            _, _, catalog = request(
                "https://generativelanguage.googleapis.com/v1beta/models",
                {"x-goog-api-key": key, "accept": "application/json"},
            )
            models = catalog.get("models", []) if isinstance(catalog, dict) else []
            if any(isinstance(m, dict)
                   and str(m.get("name", "")).endswith("/gemini-3.8-flash-tts")
                   and "generateContent" in m.get("supportedGenerationMethods", [])
                   for m in models):
                ready.append(slot)
        if not ready:
            raise VOError("Model Gemini TTS tidak tersedia pada key yang ada.")
        print(f"PRECHECK Gemini: model tersedia pada {len(ready)} key; kuota harian tidak terbaca lewat API key.")
        return ready

    if provider == "elevenlabs":
        voice_id = str(recipe.get("voice_id", "")).strip()
        if not voice_id:
            raise VOError("Resep ElevenLabs harus berisi voice_id.")
        quotas: list[tuple[str, int]] = []
        needed = sum(map(len, texts))
        for slot in SLOTS[provider]:
            key = api_key(slot)
            status, _, voice = request(
                f"https://api.elevenlabs.io/v1/voices/{urllib.parse.quote(voice_id, safe='')}",
                {"xi-api-key": key, "accept": "application/json"}, allow_404=True,
            )
            if status == 404 or not isinstance(voice, dict) or voice.get("voice_id") != voice_id:
                continue
            _, _, sub = request("https://api.elevenlabs.io/v1/user/subscription",
                                {"xi-api-key": key, "accept": "application/json"})
            remaining = max(0, int(sub["character_limit"]) - int(sub["character_count"]))
            quotas.append((slot, remaining))
        total = sum(q for _, q in quotas)
        if total < needed:
            raise VOError(f"Kuota ElevenLabs voice ini kurang: perlu {needed}, tersedia {total} karakter.")
        available = {slot: q for slot, q in sorted(quotas, key=lambda x: x[1], reverse=True)}
        for text in texts:
            candidate = next((slot for slot, q in available.items() if q >= len(text)), None)
            if candidate is None:
                raise VOError("Kuota ElevenLabs tidak cukup untuk mengalokasikan setiap request utuh.")
            available[candidate] -= len(text)
        ordered = [slot for slot, _ in sorted(quotas, key=lambda x: x[1], reverse=True)]
        print(f"PRECHECK ElevenLabs: perlu {needed}, tersedia {total} karakter pada {len(ordered)} akun yang memiliki voice ini.")
        return ordered
    raise VOError(f"Provider tidak dikenal: {provider}")


def gemini_audio(text: str, key: str, recipe: dict[str, Any]) -> tuple[bytes, Any]:
    voice, style = recipe.get("voice"), recipe.get("style")
    if not voice or not style:
        raise VOError("Resep Gemini harus berisi voice dan style direction.")
    body = {
        "contents": [{"role": "user", "parts": [
            {"text": text, "speechMetadata": {"style": style}}
        ]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}},
                "languageCode": recipe["voice_language"],
            },
        },
    }
    _, _, result = request(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent",
        {"x-goog-api-key": key, "content-type": "application/json"}, body,
    )
    try:
        parts = result["candidates"][0]["content"]["parts"]
        encoded = next(x["inlineData"]["data"] for x in parts if "inlineData" in x)
        return base64.b64decode(encoded, validate=True), result.get("usageMetadata", {})
    except Exception as exc:
        raise VOError("Respons Gemini tidak memuat inlineData audio yang valid.") from exc


def eleven_audio(text: str, key: str, recipe: dict[str, Any]) -> tuple[bytes, Any]:
    voice_id = str(recipe["voice_id"])
    query = urllib.parse.urlencode({"output_format": "mp3_44100_128"})
    body = {
        "text": text,
        "model_id": "eleven_v4",
        "language_code": recipe["voice_language"].split("-")[0],
        "voice_settings": {
            "stability": 0.3,
            "style": 0.5,
            "similarity_boost": 0.85,
            "use_speaker_boost": True,
        },
    }
    _, raw, _ = request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{urllib.parse.quote(voice_id, safe='')}?{query}",
        {"xi-api-key": key, "content-type": "application/json", "accept": "audio/mpeg"}, body,
    )
    if raw.lstrip().startswith(b"{"):
        raise VOError("ElevenLabs mengembalikan JSON, bukan audio.")
    return raw, {"characters_sent": len(text)}


def save_state(path: Path, state: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


def voice_identity(provider: str, recipe: dict[str, Any]) -> str:
    value = recipe.get("voice") if provider == "gemini" else recipe.get("voice_id")
    return str(value or "").strip()


def write_voice_registry(path: Path, language: str, groups: dict[str, Any]) -> None:
    lines = [
        "# Voice registry",
        "",
        f"- Script language: {language}",
        "- This file is generated from VOICES.json and records the locked TTS recipes.",
        "",
    ]
    for speaker, recipe in groups.items():
        provider = str(recipe.get("provider", "gemini")).lower()
        voice = voice_identity(provider, recipe)
        lines += [
            f"## {speaker}",
            f"- Provider/model: {provider} / {MODELS.get(provider, 'unknown')}",
            f"- Voice: {voice or '[not selected]'}",
            f"- Voice language: {recipe.get('voice_language', '[missing]')}",
        ]
        if provider == "gemini":
            lines.append(f"- Style direction: {recipe.get('style', '[missing]')}")
        elif provider == "elevenlabs":
            lines += [
                "- Stability: 0.3",
                "- Similarity boost: 0.85",
                "- Speaker boost: on",
                "- Style=0.5 is not sent: Eleven v4 does not support the style parameter.",
            ]
        else:
            lines.append("- Unsupported provider; generation is blocked.")
        lines.append(f"- Audition approved: {bool(recipe.get('voice_approved'))}")
        lines.append(f"- Full generation approved: {bool(recipe.get('approved'))}")
        fallback = recipe.get("fallback")
        if isinstance(fallback, dict):
            fb_provider = str(fallback.get("provider", "")).lower()
            fb_voice = voice_identity(fb_provider, fallback)
            lines += [
                f"- Fallback: {fb_provider or '[missing]'} / {MODELS.get(fb_provider, 'unknown')}",
                f"- Fallback voice: {fb_voice or '[not selected]'}",
                f"- Fallback audition approved: {bool(fallback.get('voice_approved'))}",
                f"- Fallback full generation approved: {bool(fallback.get('approved'))}",
            ]
        lines.append("")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines), encoding="utf-8")


def validate_distinct_voices(groups: dict[str, Any]) -> None:
    used: dict[tuple[str, str], str] = {}
    for speaker, recipe in groups.items():
        provider = str(recipe.get("provider", "gemini")).lower()
        if provider not in SLOTS:
            raise VOError(f"Provider utama tidak valid untuk {speaker}.")
        identity = voice_identity(provider, recipe)
        identity_group = str(recipe.get("identity_group") or speaker)
        if identity:
            token = (provider, identity)
            if token in used and used[token] != identity_group:
                raise VOError(
                    f"Voice {identity} dipakai dua identitas berbeda ({used[token]} dan {identity_group}); "
                    "hanya NARASI dan dialog Dontol yang boleh berbagi suara POV."
                )
            used[token] = identity_group
        fallback = recipe.get("fallback")
        if isinstance(fallback, dict):
            fb_provider = str(fallback.get("provider", "")).lower()
            if fb_provider not in SLOTS:
                raise VOError(f"Provider fallback tidak valid untuk {speaker}.")
            fb_identity = voice_identity(fb_provider, fallback)
            fb_group = str(fallback.get("identity_group") or identity_group)
            if fb_identity:
                token = (fb_provider, fb_identity)
                if token in used and used[token] != fb_group:
                    raise VOError(
                        f"Fallback voice {fb_identity} dipakai dua identitas berbeda; "
                        "setiap karakter harus punya suara stabil."
                    )
                used[token] = fb_group


def audition_text(text: str, maximum: int = 50) -> str:
    sample = text[:maximum].rstrip()
    if len(text) > maximum and " " in sample:
        sample = sample.rsplit(" ", 1)[0].rstrip()
    if not sample:
        raise VOError("Teks audition kosong setelah batas 50 karakter.")
    if len(sample) > maximum:
        raise VOError("Teks audition melebihi batas 50 karakter.")
    return sample


def generate(provider: str, text: str, recipe: dict[str, Any], slots: list[str],
             output_base: Path, request_id: str, state: dict[str, Any], state_path: Path,
             start_after: str | None = None) -> str:
    records = state.setdefault("requests", {})
    record = records.get(request_id)
    suffix = ".wav" if provider == "gemini" else ".mp3"
    expected = output_base.with_suffix(suffix)
    if record and record.get("status") == "success":
        saved = safe_path(record["output"]) if record.get("output") else expected
        if saved.exists():
            return str(record["key_slot"])
    if record and record.get("status") in {"started", "uncertain"}:
        if expected.exists():
            record.update(status="success", output=str(expected.relative_to(ROOT)), recovered=True)
            save_state(state_path, state)
            return str(record.get("key_slot"))
        raise Ambiguous(f"{request_id}: request sebelumnya mungkin sudah tergenerate; tidak diulang.")

    ordered = slots[:]
    if start_after in ordered:
        pos = ordered.index(start_after)
        ordered = ordered[pos + 1:] + ordered[:pos + 1]
    last: ExplicitReject | None = None
    for slot in ordered:
        records[request_id] = {"status": "started", "provider": provider, "key_slot": slot}
        save_state(state_path, state)
        try:
            if provider == "gemini":
                audio, usage = gemini_audio(text, api_key(slot), recipe)
            else:
                audio, usage = eleven_audio(text, api_key(slot), recipe)
            expected.parent.mkdir(parents=True, exist_ok=True)
            tmp = expected.with_suffix(expected.suffix + ".tmp")
            tmp.write_bytes(audio)
            tmp.replace(expected)
            records[request_id] = {
                "status": "success", "provider": provider, "key_slot": slot,
                "output": str(expected.relative_to(ROOT)), "bytes": len(audio),
                "characters": len(text), "usage": usage,
            }
            save_state(state_path, state)
            return slot
        except ExplicitReject as exc:
            last = exc
            records[request_id] = {"status": "explicit_rejection", "provider": provider,
                                   "key_slot": slot, "http_status": exc.status}
            save_state(state_path, state)
            continue
        except Ambiguous:
            records[request_id] = {"status": "uncertain", "provider": provider, "key_slot": slot}
            save_state(state_path, state)
            raise
    if last:
        raise last
    raise VOError(f"Tidak ada key {provider} yang bisa dipakai.")


def main() -> int:
    if "--self-test" in sys.argv:
        test = """VISUAL: Kamera bergerak.\nNARASI: "Awal cerita."\nDIALOG Raka: "Aku ragu."\nDIALOG Orang-orang: "Awas!"\nNARASI: "Akhir cerita."\nDIALOG Raka: "Sekarang paham."\n"""
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "script.md"
            p.write_text(test, encoding="utf-8")
            parsed = parse_script(p, ["Orang-orang"])
            grouped = group_segments(parsed)
            assert len(parsed) == 5
            assert [x.index for x in grouped["NARASI"]] == [1, 4]
            assert [x.index for x in grouped["DIALOG Raka"]] == [2, 5]
            assert [x.index for x in grouped["EXTRAS"]] == [3]
            validate_distinct_voices({
                "NARASI": {"provider": "gemini", "voice": "Charon", "identity_group": "dontol"},
                "DIALOG Dontol": {"provider": "gemini", "voice": "Charon", "identity_group": "dontol"},
                "DIALOG Raka": {"provider": "gemini", "voice": "Alnilam", "identity_group": "raka"},
            })
            try:
                validate_distinct_voices({
                    "DIALOG Raka": {"provider": "gemini", "voice": "Charon"},
                    "DIALOG Dimas": {"provider": "gemini", "voice": "Charon"},
                })
            except VOError:
                pass
            else:
                raise AssertionError("duplicate voice across different characters was not blocked")
            assert len(chunks_for(grouped["NARASI"], 24)) == 2
            assert len(audition_text("Ini contoh suara yang cukup panjang.", 20)) <= 20
            try:
                chunks_for([Segment(1, "NARASI", "NARASI", "x" * 40)], 30)
            except VOError:
                pass
            else:
                raise AssertionError("oversized segment was not rejected")
        print("VO engine self-test passed.")
        return 0

    cmd = read_json(COMMAND)
    if not cmd.get("run", False):
        print("run=false; tidak ada audio dibuat.")
        return 0
    mode = cmd.get("mode")
    if mode not in {"audition", "full"}:
        raise VOError("mode harus audition atau full.")
    episode = str(cmd.get("episode", "")).strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,80}", episode):
        raise VOError("episode harus slug sederhana.")
    script = safe_path(cmd.get("script_path") or f"episodes/{episode}/SCRIPT-BERSIH.md")
    voices = safe_path(cmd.get("voices_path") or f"episodes/{episode}/vo/VOICES.json")
    vo_dir = safe_path(f"episodes/{episode}/vo")
    config = read_json(CONFIG)
    voice_doc = read_json(voices)
    language = voice_doc.get("language")
    if language not in {"id-ID", "en-US", "en-GB"}:
        raise VOError("Bahasa naskah harus disetel eksplisit di VOICES.json.")
    segments = parse_script(script, config.get("extra_speaker_labels", []))
    groups = group_segments(segments)
    recipes = voice_doc.get("groups", {})
    validate_distinct_voices(recipes)
    write_voice_registry(vo_dir / "VOICES.md", language, recipes)
    state_path = vo_dir / "state.json"
    state = read_json(state_path) if state_path.exists() else {"episode": episode, "requests": {}}
    vo_dir.mkdir(parents=True, exist_ok=True)
    outputs: list[dict[str, Any]] = []

    for speaker, parts in groups.items():
        recipe = voice_doc.get("groups", {}).get(speaker)
        if not isinstance(recipe, dict):
            raise VOError(f"Belum ada recipe untuk kelompok {speaker}.")
        if recipe.get("voice_language") != language:
            raise VOError(f"Bahasa voice {speaker} tidak sama dengan bahasa naskah.")
        primary = str(recipe.get("provider", config["primary_provider"])).lower()
        fallback = recipe.get("fallback") if isinstance(recipe.get("fallback"), dict) else None

        if mode == "audition":
            variants = [(primary, recipe, "primary")]
            if fallback:
                variants.append((str(fallback.get("provider", "")).lower(), fallback, "fallback"))
            for provider, voice_recipe, variant in variants:
                if provider not in SLOTS or voice_recipe.get("voice_language") != language:
                    raise VOError(f"Recipe {variant} untuk {speaker} tidak valid.")
                selected_voice = voice_recipe.get("voice") if provider == "gemini" else voice_recipe.get("voice_id")
                if not selected_voice:
                    if variant == "fallback":
                        print(f"Audition fallback {speaker} dilewati: voice ID ElevenLabs belum dipilih dari katalog bahasa Indonesia.")
                        continue
                    raise VOError(f"Voice utama untuk {speaker} belum dipilih.")
                sample = audition_text(parts[0].text, 50)
                slots = preflight(provider, [sample], voice_recipe)
                safe_speaker = re.sub(r"[^a-z0-9_-]+", "-", speaker.casefold()).strip("-") or "speaker"
                out = vo_dir / "auditions" / f"{safe_speaker}-{variant}-{provider}"
                key = f"{speaker}:{variant}:{provider}:audition:{hashlib.sha256(sample.encode()).hexdigest()[:12]}"
                used = generate(provider, sample, voice_recipe, slots, out, key, state, state_path)
                outputs.append({"speaker": speaker, "variant": variant, "provider": provider,
                                "key_slot": used, "characters": len(sample),
                                "output": str(out.with_suffix('.wav' if provider == 'gemini' else '.mp3').relative_to(ROOT))})
            continue

        if primary not in SLOTS:
            raise VOError(f"Primary provider tidak valid untuk {speaker}.")
        if not recipe.get("voice_approved") or not recipe.get("approved"):
            raise VOError(f"Full VO untuk {speaker} ditahan sampai voice sample didengar dan disetujui.")

        def make_chunks(provider: str):
            limit = GEMINI_MAX if provider == "gemini" else int(config.get("elevenlabs_max_chars_per_request", 9000))
            chunk_list = chunks_for(parts, limit)
            texts = ["\n\n".join(p.text for p in chunk) for chunk in chunk_list]
            return chunk_list, texts

        def produce(provider: str, voice_recipe: dict[str, Any], chunk_list: list[list[Segment]], slots: list[str]):
            produced = []
            last_slot = None
            for i, chunk in enumerate(chunk_list, 1):
                spoken = "\n\n".join(p.text for p in chunk)
                safe_speaker = re.sub(r"[^a-z0-9_-]+", "-", speaker.casefold()).strip("-") or "speaker"
                base = vo_dir / "groups" / f"{safe_speaker}-{provider}-part-{i:02d}"
                reqid = f"{speaker}:{provider}:full:{i}:{hashlib.sha256(spoken.encode()).hexdigest()[:12]}"
                try:
                    used = generate(provider, spoken, voice_recipe, slots, base, reqid, state, state_path, last_slot)
                except ExplicitReject as exc:
                    if i == 1 and not produced:
                        raise
                    raise VOError(f"{speaker}: penolakan setelah sebagian grup tergenerate; tidak pindah provider.") from exc
                last_slot = used
                produced.append({
                    "speaker": speaker,
                    "segments": [p.index for p in chunk],
                    "segment_data": [
                        {"index": p.index, "label": p.label, "text": p.text}
                        for p in chunk
                    ],
                    "provider": provider,
                    "key_slot": used,
                    "characters": len(spoken),
                    "output": str(base.with_suffix('.wav' if provider == 'gemini' else '.mp3').relative_to(ROOT)),
                })
            return produced

        active_provider, active_recipe = primary, recipe
        chunks, texts = make_chunks(active_provider)
        try:
            active_slots = preflight(active_provider, texts, active_recipe)
        except VOError as exc:
            if not fallback or not fallback.get("voice_approved") or not fallback.get("approved"):
                raise
            active_provider = str(fallback.get("provider", "")).lower()
            active_recipe = fallback
            if active_provider not in SLOTS or active_provider == primary or active_recipe.get("voice_language") != language:
                raise VOError("Recipe fallback harus provider berbeda dan bahasanya sesuai.") from exc
            chunks, texts = make_chunks(active_provider)
            active_slots = preflight(active_provider, texts, active_recipe)
            print(f"Fallback preflight dipilih untuk {speaker}; provider utama tidak memenuhi prasyarat.")

        try:
            group_outputs = produce(active_provider, active_recipe, chunks, active_slots)
        except ExplicitReject as exc:
            if active_provider != primary or not fallback or not fallback.get("voice_approved") or not fallback.get("approved"):
                raise VOError(f"{speaker}: primary ditolak; fallback belum disetujui.") from exc
            fb = str(fallback.get("provider", "")).lower()
            if fb not in SLOTS or fb == primary or fallback.get("voice_language") != language:
                raise VOError("Recipe fallback tidak valid.") from exc
            fb_chunks, fb_texts = make_chunks(fb)
            fb_slots = preflight(fb, fb_texts, fallback)
            print(f"Fallback dipakai untuk seluruh grup {speaker}; semua request primary pertama ditolak sebelum audio.")
            group_outputs = produce(fb, fallback, fb_chunks, fb_slots)
        outputs.extend(group_outputs)

    manifest = {
        "episode": episode, "mode": mode, "language": language,
        "models": config["models"], "groups": outputs,
        "created_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "note": "Ini output per kelompok pembicara. Assembly kronologis, timing/word alignment, dan QC audio fail-hard tetap gate terpisah.",
    }
    (vo_dir / "generation-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"VO {mode} selesai: {len(outputs)} output kelompok. Secret tidak pernah dicetak.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except VOError as exc:
        print(f"VO_STOP: {exc}", file=sys.stderr)
        raise SystemExit(2)
