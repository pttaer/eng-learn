"""Records what Miss Owl says, in Vietnamese and English, with one voice (VieNeu-TTS v3 Turbo, Apache 2.0).

The lines come from list-spoken-texts.cjs. Finished clips are skipped, so a stopped run can be started again.
Run with the environment that has `vieneu`, and ffmpeg on PATH:
  .kokoro-cache/venv-vi/Scripts/python.exe web/scripts/prerender-owl.py
"""
import argparse
import importlib.util
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("prerender_kokoro", HERE / "prerender-kokoro.py")
clips = importlib.util.module_from_spec(spec)
spec.loader.exec_module(clips)

VOICE = "Thục Đoan"
RATE = 48000
# A higher, smaller voice suits an owl. Her untouched voice is kept, so this can change without recording again (--restyle)
PITCH = 1.13
TEMPO = 1.03
RAW = clips.ROOT / ".kokoro-cache" / "owl-raw"


# How a Vietnamese teacher names the sounds that the page writes as /s/ or /ɪz/
SOUNDS = {"t": "tờ", "d": "đờ", "ɪd": "ít đờ", "s": "xờ", "z": "dờ", "ɪz": "ít dờ", "ʃ": "sờ", "tʃ": "chờ", "dʒ": "giờ", "j": "i"}


def spoken(text: str, vietnamese: bool) -> str:
    """Signs the page shows but a voice cannot read."""
    if vietnamese:
        text = re.sub(r"(\d)/(\d)", r"\1 trên \2", text).replace(" + ", " cộng ")
        text = re.sub(r"/([^/]+)/", lambda m: ", ".join(SOUNDS[x] for x in m[1].split(", ")), text)
    else:
        text = text.replace(" + ", " plus ")
    return re.sub(r'[“”"]', "", text)


def trim(audio: np.ndarray) -> np.ndarray:
    """Little silence around the words, because the app plays several clips in a row."""
    loud = np.flatnonzero(np.abs(audio) > 0.012)
    if not len(loud):
        return audio[:0]
    return audio[max(0, loud[0] - int(0.05 * RATE)) : loud[-1] + int(0.18 * RATE)]


def owlish(audio: np.ndarray, pitch: float = PITCH, tempo: float = TEMPO) -> np.ndarray:
    """Raises pitch and timbre together, then brings the speed back."""
    with tempfile.TemporaryDirectory() as tmp:
        before, after = Path(tmp) / "a.wav", Path(tmp) / "b.wav"
        sf.write(before, audio, RATE)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(before), "-af",
                        f"asetrate={round(RATE * pitch)},aresample={RATE},atempo={tempo / pitch:.4f}", str(after)], check=True)
        audio = sf.read(after, dtype="float32")[0]
    loudness = float(np.sqrt((audio**2).mean()))
    return np.clip(audio * min(3.0, 0.1 / max(1e-4, loudness)), -0.98, 0.98)


def plausible(seconds: float, text: str) -> bool:
    return len(text) / 26 < seconds < 1.4 + len(text) / 7


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--redo", nargs="*", default=[], help="clip names to record again")
    parser.add_argument("--restyle", action="store_true", help="apply PITCH and TEMPO again to what is recorded")
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    everything = clips.collect_items("all")
    items = [x for x in everything if x["voice"] == clips.OWL_VOICE]
    todo = [x for x in items if x["hash"] in args.redo or not (clips.OUT_DIR / f"{x['hash']}.ogg").exists()]
    todo = todo[: args.limit] if args.limit else todo
    print(f"[OWL] {len(items)} lines, {len(todo)} to record", flush=True)
    failed = []
    RAW.mkdir(parents=True, exist_ok=True)
    if args.restyle:
        for x in items:
            if (RAW / f"{x['hash']}.flac").exists():
                clips.encode_opus(owlish(sf.read(RAW / f"{x['hash']}.flac", dtype="float32")[0]), RATE, clips.OUT_DIR / f"{x['hash']}.ogg", "24k")
    if todo:
        from vieneu import Vieneu

        tts = Vieneu(backend="onnx")
        start = time.time()
        for i, x in enumerate(todo, 1):
            text = spoken(x["text"], x["key"].startswith("owl-vi"))
            best = None
            for _ in range(4):
                audio = trim(np.asarray(tts.infer(text, voice=VOICE), dtype=np.float32).ravel())
                if plausible(len(audio) / RATE, text):
                    best = audio
                    break
            if best is None:
                failed.append(x["hash"])
                print(f"[ERR] {x['hash']} odd length: {x['key']}", flush=True)
                continue
            sf.write(RAW / f"{x['hash']}.flac", best, RATE)
            clips.encode_opus(owlish(best), RATE, clips.OUT_DIR / f"{x['hash']}.ogg", "24k")
            if i % 20 == 0 or i == len(todo):
                spent = time.time() - start
                print(f"[OWL] {i}/{len(todo)} | {spent / 60:.1f}m | ETA {spent / i * (len(todo) - i) / 60:.1f}m", flush=True)

    count, size = clips.write_manifest_ts("20k", {x["hash"] for x in everything})
    print(f"[OWL] Done, failed {len(failed)} | manifest {count} clips ({size / 1048576:.1f} MB)", flush=True)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
