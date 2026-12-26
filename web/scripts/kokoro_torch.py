"""Runs the Kokoro voice model with PyTorch behind the kokoro_onnx interface.

Text handling, voices, sentence splitting and trimming stay in kokoro_onnx, so clips match the ONNX ones;
only the model run itself moves to PyTorch, which handles texts of changing length better on a GPU.
"""
import json
from pathlib import Path

import numpy as np
import torch
from kokoro.model import KModel
from kokoro_onnx import Kokoro
from kokoro_onnx.tokenizer import Tokenizer


class TorchKokoro(Kokoro):
    def __init__(self, model_dir: Path, voices_path: Path):
        config_path = model_dir / "config.json"
        vocab = json.loads(config_path.read_text(encoding="utf-8"))["vocab"]
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        if self.device == "cuda":
            # At the cap PyTorch reuses its cached blocks instead of spilling into the PC's RAM
            torch.cuda.set_per_process_memory_fraction(0.6)
        self.model = KModel(
            repo_id="hexgrad/Kokoro-82M", config=str(config_path), model=str(model_dir / "kokoro-v1_0.pth")
        ).to(self.device).eval()
        self.voices = np.load(voices_path)
        self.tokenizer = Tokenizer(None, vocab=vocab)
        self.has_timings = False
        self._stops = frozenset(vocab[m] for m in ".!?" if m in vocab)
        self._spaces = frozenset(vocab[m] for m in " " if m in vocab)

    def _infer(self, tokens, style, speed):
        ids = torch.tensor([[0, *tokens, 0]], dtype=torch.long, device=self.device)
        ref = torch.from_numpy(np.asarray(style, dtype=np.float32)).reshape(1, -1).to(self.device)
        audio, _ = self.model.forward_with_tokens(ids, ref, speed)
        samples = audio.float().cpu().numpy().ravel()
        # Every new text length leaves cached blocks behind; without this they fill the card within an hour
        if self.device == "cuda" and torch.cuda.memory_reserved() > 1.2 * 1024**3:
            del audio, ids, ref
            torch.cuda.empty_cache()
        return samples, None
