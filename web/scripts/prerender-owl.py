"""Records what Miss Owl says, in Vietnamese and English, in each of her voices (Supertonic 3, as in the Android app).

The lines come from list-spoken-texts.cjs, the voices and models from release/android (android-voice.cjs and
android-speech.cjs download them). Each clip is transcribed again, and a take with wrong words is made again.
Finished clips are skipped, so a stopped run can be started again. Runs on an NVIDIA card. Needs ffmpeg on PATH and
  - .kokoro-cache/venv-owl-gpu: Python 3.10 with numpy, soundfile and the cuda12.cudnn9 wheel of sherpa-onnx 2.0.4
    (https://k2-fsa.github.io/sherpa/onnx/cuda.html)
  - .kokoro-cache/owl-models/fp32: the four .onnx files of huggingface.co/Supertone/supertonic-3 (the app's int8 files are
    slow on a graphics card)
  - --cuda-dir: a folder with NVIDIA's pip packages for CUDA 12 and cuDNN 9
  .kokoro-cache/venv-owl-gpu/Scripts/python.exe web/scripts/prerender-owl.py --cuda-dir D:\\Temp\\ort-cuda
"""
import argparse
import importlib.util
import os
import re
import shutil
import sys
import time
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("prerender_kokoro", HERE / "prerender-kokoro.py")
clips = importlib.util.module_from_spec(spec)
spec.loader.exec_module(clips)

VOICE_LIBS = clips.WEB / "release" / "android" / "voice-supertonic-3" / "arm64-v8a"
EAR_LIBS = clips.WEB / "release" / "android" / "speech-2.0.4" / "arm64-v8a"
MODELS = clips.ROOT / ".kokoro-cache" / "owl-models"
VOICES = ["owl-bright", "owl-warm", "owl-deep"]  # The order in android-voice.cjs
# The same pace as OwlVoice.java and owl-voice.ts, so recorded and new lines sound alike
SPEED = {"en": 0.95, "vi": 0.95 * 1.3}
STEPS = 10  # The phone uses 5 to be quick
TAKES = 4

# How a Vietnamese teacher names the sounds that the page writes as /s/ or /ɪz/
SOUNDS = {"t": "tờ", "d": "đờ", "ɪd": "ít đờ", "s": "xờ", "z": "dờ", "ɪz": "ít dờ", "ʃ": "sờ", "tʃ": "chờ", "dʒ": "giờ", "j": "i"}
tts = ears = None


def spoken(text: str, vietnamese: bool) -> str:
    """Signs the page shows but a voice cannot read."""
    if vietnamese:
        text = re.sub(r"(\d)/(\d)", r"\1 trên \2", text).replace(" + ", " cộng ")
        text = re.sub(r"/([^/]+)/", lambda m: ", ".join(SOUNDS[x] for x in m[1].split(", ")), text)
    else:
        text = text.replace(" + ", " plus ")
    return re.sub(r'[“”"]', "", text)


def words(text: str) -> list[str]:
    bare = "".join(c for c in unicodedata.normalize("NFD", text.lower().replace("đ", "d")) if not unicodedata.combining(c))
    return re.findall(r"\w+", bare.replace("'", ""))


def distance(a: list[str], b: list[str]) -> int:
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        before, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            before, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, before + (x != y))
    return row[-1]


def model(folder: Path, name: str, ending: str) -> str:
    """The app stores the models as lib*.so; the library wants their real endings."""
    to = MODELS / f"{name}{ending}"
    source = folder / f"{name}.so"
    if not to.exists() or to.stat().st_mtime < source.stat().st_mtime:
        shutil.copy2(source, to)
    return str(to)


def load(cuda_dir: Path) -> None:
    for folder in (cuda_dir / "nvidia").glob("*/bin"):
        os.environ["PATH"] = f"{folder}{os.pathsep}{os.environ['PATH']}"
        os.add_dll_directory(str(folder))
    import sherpa_onnx as s

    global tts, ears
    v = lambda name, ending: model(VOICE_LIBS, f"libvoice-{name}", ending)
    e = lambda name, ending: model(EAR_LIBS, f"libears-{name}", ending)
    full = lambda name: str(MODELS / "fp32" / f"{name}.onnx")
    tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=2, provider="cuda", supertonic=s.OfflineTtsSupertonicModelConfig(
        full("duration_predictor"), full("text_encoder"), full("vector_estimator"), full("vocoder"),
        v("settings", ".json"), v("letters", ".bin"), v("styles", ".bin")))))
    ears = {
        "en": s.OfflineRecognizer.from_nemo_ctc(model=e("en-model", ".onnx"), tokens=e("en-tokens", ".txt"), num_threads=2),
        "vi": s.OfflineRecognizer.from_transducer(encoder=e("vi-encoder", ".onnx"), decoder=e("vi-decoder", ".onnx"),
                                                  joiner=e("vi-joiner", ".onnx"), tokens=e("vi-tokens", ".txt"), num_threads=2),
    }


def trim(audio: np.ndarray, rate: int) -> np.ndarray:
    """Little silence around the words, because the app plays several clips in a row."""
    loud = np.flatnonzero(np.abs(audio) > 0.012)
    if not len(loud):
        return audio[:0]
    return audio[max(0, loud[0] - int(0.05 * rate)) : loud[-1] + int(0.18 * rate)]


def record(x: dict) -> tuple[float, str]:
    """The share of words heard wrong in the best take, and what was heard."""
    import sherpa_onnx as s

    lang = x["key"].split(":")[0][-2:]
    text = spoken(x["text"], lang == "vi")
    how = s.GenerationConfig()
    how.sid, how.num_steps, how.speed, how.extra = VOICES.index(x["voice"]), STEPS, SPEED[lang], {"lang": lang}
    best = None
    before = set()
    for _ in range(TAKES):
        made = tts.generate(text, how)
        rate = made.sample_rate
        audio = trim(np.array(made.samples, dtype=np.float32), rate)
        if not len(audio):
            continue
        stream = ears[lang].create_stream()
        # Very short clips are heard better with some silence around them
        stream.accept_waveform(rate, np.pad(audio, rate // 3))
        ears[lang].decode_stream(stream)
        wrong = distance(words(text), words(stream.result.text)) / max(1, len(words(text)))
        if best is None or wrong < best[0]:
            best = (wrong, audio, stream.result.text)
        # Heard the same way twice, it is the spelling that differs ("5", "five") or a word this ear does not know
        if wrong == 0 or stream.result.text in before:
            break
        before.add(stream.result.text)
    if best is None:
        return 9, ""
    audio = best[1] * min(3.0, 0.1 / max(1e-4, float(np.sqrt((best[1] ** 2).mean()))))
    clips.encode_opus(np.clip(audio, -0.98, 0.98), rate, clips.OUT_DIR / f"{x['hash']}.ogg", "24k")
    return best[0], best[2]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--redo", nargs="*", default=[], help="clip names to record again")
    parser.add_argument("--all", action="store_true", help="record every line again")
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--cuda-dir", type=Path, required=True)
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    everything = clips.collect_items("all")
    items = [x for x in everything if x["voice"] in VOICES]
    todo = [x for x in items if args.all or x["hash"] in args.redo or not (clips.OUT_DIR / f"{x['hash']}.ogg").exists()]
    todo = todo[: args.limit] if args.limit else todo
    print(f"[OWL] {len(items)} lines, {len(todo)} to record", flush=True)
    failed = 0
    if todo:
        MODELS.mkdir(parents=True, exist_ok=True)
        load(args.cuda_dir)
        start = time.time()
        # Listening and encoding run beside the card
        with ThreadPoolExecutor(8) as pool:
            for i, (x, (wrong, heard)) in enumerate(zip(todo, pool.map(record, todo)), 1):
                failed += wrong == 9
                if wrong > 0.34:
                    print(f"[CHECK] {x['hash']} {wrong:.2f} {x['key']} | {heard}", flush=True)
                if i % 100 == 0 or i == len(todo):
                    spent = time.time() - start
                    print(f"[OWL] {i}/{len(todo)} | {spent / 60:.1f}m | ETA {spent / i * (len(todo) - i) / 60:.1f}m", flush=True)

    count, size = clips.write_manifest_ts("20k", {x["hash"] for x in everything})
    print(f"[OWL] Done, failed {failed} | manifest {count} clips ({size / 1048576:.1f} MB)", flush=True)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
