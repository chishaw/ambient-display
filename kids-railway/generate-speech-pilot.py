#!/usr/bin/env python3
"""Render a small, exact-text narration catalog on a CPU runner (no API key)."""
import argparse
import json
import pathlib
import shutil
import subprocess
import tempfile
import wave
import numpy as np
import soundfile as sf
from blue_onnx import BlueTTS

parser = argparse.ArgumentParser()
parser.add_argument("--catalog", type=pathlib.Path, required=True)
parser.add_argument("--model", type=pathlib.Path, required=True)
parser.add_argument("--out", type=pathlib.Path, required=True)
args = parser.parse_args()
items = json.loads(args.catalog.read_text(encoding="utf-8"))
args.out.mkdir(parents=True, exist_ok=True)
engine = None
existing = args.catalog.parent / "sounds" / "voice"
for item in items:
    prior = existing / (item["id"] + ".wav")
    if prior.is_file():
        with wave.open(str(prior), "rb") as w:
            if (w.getnchannels(), w.getsampwidth(), w.getframerate()) == (1, 2, 24000) and w.getnframes() >= 12000:
                shutil.copyfile(prior, args.out / prior.name)
                print("Reusing", item["id"], flush=True)
                continue
    if engine is None:
        engine = BlueTTS(onnx_dir=str(args.model / "onnx"),
                         style_json=str(args.model / "voices" / "noa.json"))
    print("Rendering", item["id"], flush=True)
    samples, sr = engine.synthesize(item.get("spoken", item["text"]), lang=item["lang"])
    samples = np.asarray(samples, dtype=np.float32).reshape(-1)
    if not len(samples) or not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.001:
        raise ValueError("Invalid neural speech: " + item["id"])
    with tempfile.TemporaryDirectory() as work:
        temp = pathlib.Path(work) / "speech.wav"
        sf.write(str(temp), samples, sr)
        out = args.out / (item["id"] + ".wav")
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(temp),
                        "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", str(out)], check=True)
        with wave.open(str(out), "rb") as w:
            duration = w.getnframes() / w.getframerate()
            if not .5 <= duration <= 60:
                raise ValueError("Unexpected duration: " + item["id"])
            print(item["id"], round(duration, 2), "seconds", flush=True)
