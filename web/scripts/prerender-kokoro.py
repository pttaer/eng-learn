"""
Pre-render English Singularity vocabulary words, example sentences, listening
monologues, and per-turn listening dialogues using local Kokoro ONNX TTS into
compact Ogg Opus (.ogg) files.

Voice mapping (deterministic, all bundled in .kokoro-cache/voices-v1.0.bin):
  - Female US: af_heart (en-us)
  - Female UK: bf_emma  (en-gb)
  - Male   US: am_michael (en-us)
  - Male   UK: bm_george  (en-gb)
  - Vocabulary (wordOrChunk + contextSentence): bf_emma (reuses existing cache)

Usage:
  python web/scripts/prerender-kokoro.py
  python web/scripts/prerender-kokoro.py --only listening --refresh-monologues
  python web/scripts/prerender-kokoro.py --cuda-dir D:\\Temp\\ort-cuda
  python web/scripts/prerender-kokoro.py --dry-run
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / "web"
DATA_DIR = WEB / "src" / "assets" / "data"
OUT_DIR = WEB / "public" / "audio"
MANIFEST_TS = WEB / "src" / "core" / "kokoro-audio-manifest.ts"
KOKORO_MODEL = ROOT / ".kokoro-cache" / "kokoro-v1.0.fp16.onnx"
KOKORO_VOICES = ROOT / ".kokoro-cache" / "voices-v1.0.bin"

FEMALE_VOICES = [("af_heart", "en-us"), ("bf_emma", "en-gb")]
MALE_VOICES = [("am_michael", "en-us"), ("bm_george", "en-gb")]
MONOLOGUE_VOICES = [
    ("af_heart", "en-us"),
    ("am_michael", "en-us"),
    ("bf_emma", "en-gb"),
    ("bm_george", "en-gb"),
]
DEFAULT_VOCAB_VOICE = ("bf_emma", "en-gb")


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip()).lower()


def hash_audio_text(text: str) -> str:
    """FNV-1a 32-bit (8 hex) + DJB2 16-bit tail (4 hex) = 12 hex chars.
    Matches TypeScript hashAudioText() byte-for-byte on UTF-8 normalized text.
    """
    norm = normalize_text(text)
    data = norm.encode("utf-8")
    h1 = 0x811C9DC5
    h2 = 5381
    for b in data:
        h1 ^= b
        h1 = (h1 * 0x01000193) & 0xFFFFFFFF
        h2 = ((h2 * 33) + b) & 0xFFFFFFFF
    return f"{h1:08x}{h2 & 0xFFFF:04x}"


def _stable_index(key: str, modulo: int) -> int:
    digest = hashlib.sha256(key.encode("utf-8")).digest()
    return int.from_bytes(digest[:4], "big") % modulo


def assign_dialogue_voice(passage_id: str, speaker: str, gender: str, used_in_gender: dict[str, str]) -> tuple[str, str]:
    """Deterministic voice per (passage_id, speaker, gender); alternates US/UK within a gender."""
    pool = FEMALE_VOICES if gender == "f" else MALE_VOICES
    if speaker in used_in_gender:
        return next(v for v in pool if v[0] == used_in_gender[speaker])
    start = _stable_index(passage_id, len(pool))
    chosen = pool[(start + len(used_in_gender)) % len(pool)]
    used_in_gender[speaker] = chosen[0]
    return chosen


def collect_items(only: str, vocab_voice: str = DEFAULT_VOCAB_VOICE[0], vocab_lang: str | None = None) -> list[dict]:
    """Return deduplicated list of {hash, text, voice, lang, kind}."""
    v_lang = vocab_lang or ("en-gb" if vocab_voice.startswith("b") else "en-us")
    seen: dict[str, dict] = {}

    def add(raw: str, voice: str, lang: str, kind: str) -> None:
        if not raw or not isinstance(raw, str):
            return
        clean = re.sub(r"\s+", " ", raw).strip()
        if not clean or not re.search(r"[A-Za-z0-9]", clean):
            return
        h = hash_audio_text(clean)
        if h in seen:
            if normalize_text(seen[h]["text"]) != normalize_text(clean):
                raise RuntimeError(f"Hash collision: {h} for {seen[h]['text']!r} vs {clean!r}")
            return
        seen[h] = {"hash": h, "text": clean, "voice": voice, "lang": lang, "kind": kind}

    if only in ("all", "listening"):
        listen_path = DATA_DIR / "listening.json"
        if listen_path.exists():
            data = json.loads(listen_path.read_text(encoding="utf-8"))
            mono_idx = 0
            for p in data.get("samplePassages", []):
                pid = p.get("id", "")
                turns = p.get("turns") or []
                if turns:
                    used_f: dict[str, str] = {}
                    used_m: dict[str, str] = {}
                    for turn in turns:
                        gender = "f" if turn.get("voice") == "f" else "m"
                        used = used_f if gender == "f" else used_m
                        voice, lang = assign_dialogue_voice(pid, str(turn.get("speaker", "")), gender, used)
                        add(turn.get("text", ""), voice, lang, "turn")
                else:
                    voice, lang = MONOLOGUE_VOICES[mono_idx % len(MONOLOGUE_VOICES)]
                    mono_idx += 1
                    add(p.get("audioText", ""), voice, lang, "monologue")

    if only in ("all", "vocab", "words"):
        vocab_path = DATA_DIR / "vocabulary.json"
        if vocab_path.exists():
            items = json.loads(vocab_path.read_text(encoding="utf-8"))
            for item in items:
                add(item.get("wordOrChunk", ""), vocab_voice, v_lang, "word")
                if only in ("all", "vocab"):
                    add(item.get("contextSentence", ""), vocab_voice, v_lang, "sentence")

    return list(seen.values())


def find_orphans(active_hashes: set[str]) -> tuple[list[Path], int]:
    """Return (orphan_files, total_bytes) not in active_hashes."""
    orphans = [f for f in sorted(OUT_DIR.glob("*.ogg")) if f.stem not in active_hashes]
    return orphans, sum(f.stat().st_size for f in orphans)


def encode_opus(samples, sr: int, out_path: Path, bitrate: str) -> None:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = tf.name
    tmp_ogg = out_path.with_suffix(".ogg.tmp")
    try:
        sf.write(wav_path, samples, sr)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                wav_path,
                "-c:a",
                "libopus",
                "-b:a",
                bitrate,
                "-vbr",
                "on",
                "-compression_level",
                "10",
                "-ac",
                "1",
                "-application",
                "voip",
                "-f",
                "ogg",
                str(tmp_ogg),
            ],
            check=True,
        )
        os.replace(tmp_ogg, out_path)
    finally:
        if os.path.exists(wav_path):
            os.remove(wav_path)
        if tmp_ogg.exists():
            tmp_ogg.unlink()


def write_manifest_ts(bitrate: str, active_hashes: set[str] | None = None) -> tuple[int, int]:
    files = sorted(OUT_DIR.glob("*.ogg"))
    if active_hashes is not None:
        files = [f for f in files if f.stem in active_hashes]
    hashes = [f.stem for f in files]
    total_bytes = sum(f.stat().st_size for f in files)
    voices_label = "af_heart, bf_emma, am_michael, bm_george"

    lines = [
        "// AUTO-GENERATED by web/scripts/prerender-kokoro.py — do not edit manually.",
        f"// Voices: {voices_label} | Codec: Ogg Opus {bitrate} mono | Clips: {len(hashes)} ({total_bytes / (1024 * 1024):.2f} MB)",
        "",
        f'export const KOKORO_AUDIO_VOICE = "multi:{voices_label}";',
        'export const KOKORO_AUDIO_LANG = "en-us,en-gb";',
        "",
        "const KOKORO_AUDIO_HASHES = new Set<string>([",
    ]
    for i in range(0, len(hashes), 6):
        chunk = ", ".join(json.dumps(h) for h in hashes[i : i + 6])
        lines.append(f"  {chunk},")
    lines.extend(
        [
            "]);",
            "",
            "export function hashAudioText(text: string): string {",
            "  const norm = text.trim().replace(/\\s+/g, ' ').toLowerCase();",
            "  const bytes = new TextEncoder().encode(norm);",
            "  let h1 = 0x811c9dc5;",
            "  let h2 = 5381;",
            "  for (let i = 0; i < bytes.length; i++) {",
            "    const b = bytes[i];",
            "    h1 ^= b;",
            "    h1 = Math.imul(h1, 0x01000193) >>> 0;",
            "    h2 = ((h2 * 33) + b) >>> 0;",
            "  }",
            "  return h1.toString(16).padStart(8, '0') + (h2 & 0xffff).toString(16).padStart(4, '0');",
            "}",
            "",
            "export function getKokoroAudioUrl(text: string): string | null {",
            "  if (!text) return null;",
            "  const h = hashAudioText(text);",
            "  return KOKORO_AUDIO_HASHES.has(h) ? `./audio/${h}.ogg` : null;",
            "}",
            "",
            "export function getKokoroClipCount(): number {",
            "  return KOKORO_AUDIO_HASHES.size;",
            "}",
            "",
        ]
    )
    MANIFEST_TS.write_text("\n".join(lines), encoding="utf-8")
    return len(hashes), total_bytes


def load_kokoro(cuda_dir: str | None):
    if cuda_dir:
        cdir = Path(cuda_dir)
        if cdir.exists():
            sys.path.insert(0, str(cdir))
            nvidia_dir = cdir / "nvidia"
            bin_dirs = [str(p) for p in nvidia_dir.rglob("bin") if p.is_dir()] if nvidia_dir.exists() else []
            for bd in bin_dirs:
                try:
                    os.add_dll_directory(bd)
                except OSError:
                    pass
            if bin_dirs:
                os.environ["PATH"] = os.pathsep.join(bin_dirs) + os.pathsep + os.environ.get("PATH", "")

    import onnxruntime as ort
    from kokoro_onnx import Kokoro

    if cuda_dir and "CUDAExecutionProvider" in ort.get_available_providers():
        if hasattr(ort, "preload_dlls"):
            try:
                ort.preload_dlls(directory=str(Path(cuda_dir) / "nvidia"))
            except Exception:
                pass
        sess = ort.InferenceSession(
            str(KOKORO_MODEL),
            providers=["CUDAExecutionProvider", "CPUExecutionProvider"],
        )
        print(f"[KOKORO] Loaded CUDA session: {sess.get_providers()}", flush=True)
        return Kokoro.from_session(sess, str(KOKORO_VOICES))

    return Kokoro(str(KOKORO_MODEL), str(KOKORO_VOICES))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--vocab-voice", default=DEFAULT_VOCAB_VOICE[0])
    parser.add_argument("--speed", type=float, default=0.96)
    parser.add_argument("--bitrate", default="20k")
    parser.add_argument("--only", choices=["all", "listening", "vocab", "words"], default="all")
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--cuda-dir", default=None)
    parser.add_argument("--refresh-monologues", action="store_true")
    parser.add_argument("--active-only-manifest", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if not KOKORO_MODEL.exists() or not KOKORO_VOICES.exists():
        sys.exit(f"Kokoro cache missing at {KOKORO_MODEL.parent}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    items = collect_items(args.only, vocab_voice=args.vocab_voice)
    if args.limit > 0:
        items = items[: args.limit]

    all_active_hashes = {x["hash"] for x in collect_items("all", vocab_voice=args.vocab_voice)}
    by_voice = Counter(x["voice"] for x in items)
    by_kind = Counter(x["kind"] for x in items)
    todo = [
        x for x in items
        if not (OUT_DIR / f"{x['hash']}.ogg").exists()
        or (args.refresh_monologues and x["kind"] == "monologue")
    ]

    print(
        f"[KOKORO] Items ({args.only}): {len(items)} | Cached: {len(items) - len(todo)} | To render: {len(todo)}",
        flush=True,
    )
    print(f"[KOKORO] By kind: {dict(by_kind)} | By voice: {dict(by_voice)}", flush=True)
    orphans, orphan_bytes = find_orphans(all_active_hashes)
    print(f"[KOKORO] Orphan .ogg files on disk: {len(orphans)} ({orphan_bytes / (1024 * 1024):.2f} MB)", flush=True)

    if args.dry_run:
        return

    if not todo:
        count, total_bytes = write_manifest_ts(args.bitrate, all_active_hashes if args.active_only_manifest else None)
        print(f"[KOKORO] Manifest updated: {count} clips ({total_bytes / (1024 * 1024):.2f} MB)", flush=True)
        return

    t_load = time.time()
    kokoro = load_kokoro(args.cuda_dir)
    print(f"[KOKORO] Model loaded in {time.time() - t_load:.2f}s", flush=True)

    # Warm up
    kokoro.create("Warm up.", voice=FEMALE_VOICES[0][0], speed=args.speed, lang=FEMALE_VOICES[0][1])

    t0 = time.time()
    ok = 0
    errors = 0
    futures = []

    with ThreadPoolExecutor(max_workers=6) as pool:
        for idx, item in enumerate(todo, 1):
            out_path = OUT_DIR / f"{item['hash']}.ogg"
            try:
                samples, sr = kokoro.create(item["text"], voice=item["voice"], speed=args.speed, lang=item["lang"])
                fut = pool.submit(encode_opus, samples, sr, out_path, args.bitrate)
                futures.append((item["hash"], fut))
                ok += 1
            except Exception as exc:
                errors += 1
                print(f"[ERR] {item['hash']} ({item['voice']}, {item['text'][:40]!r}): {exc}", flush=True)

            if idx % 100 == 0 or idx == len(todo):
                elapsed = time.time() - t0
                rate = idx / elapsed if elapsed > 0 else 0
                eta = (len(todo) - idx) / rate if rate > 0 else 0
                print(
                    f"[KOKORO] {idx}/{len(todo)} ({ok} ok, {errors} err) | {rate:.2f} clip/s | elapsed {elapsed/60:.1f}m | ETA {eta/60:.1f}m",
                    flush=True,
                )

        for h, fut in futures:
            try:
                fut.result()
            except Exception as exc:
                errors += 1
                ok -= 1
                print(f"[ERR] encode {h}: {exc}", flush=True)

    count, total_bytes = write_manifest_ts(args.bitrate, all_active_hashes if args.active_only_manifest else None)
    missing = [x["hash"] for x in items if not (OUT_DIR / f"{x['hash']}.ogg").exists()]
    print(
        f"[KOKORO] Done in {(time.time() - t0)/60:.1f}m | rendered={ok} errors={errors} | missing={len(missing)} "
        f"| manifest={count} clips ({total_bytes / (1024 * 1024):.2f} MB)",
        flush=True,
    )
    if missing or errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
