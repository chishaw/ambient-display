#!/usr/bin/env python3
"""Validate neural WAVs from the read-only generation job and build the manifest."""
import argparse
import array
import json
import pathlib
import re
import shutil
import wave

parser = argparse.ArgumentParser()
parser.add_argument("--input", type=pathlib.Path, required=True)
args = parser.parse_args()
root = pathlib.Path(__file__).resolve().parent
catalog = json.loads((root / "speech-pilot.json").read_text(encoding="utf-8"))
expected = {item["id"] + ".wav" for item in catalog}
actual = {p.name for p in args.input.iterdir()}
if expected != actual:
    raise SystemExit(f"Wrong artifact files: missing {expected-actual}, unexpected {actual-expected}")
out = root / "sounds" / "voice"
out.mkdir(parents=True, exist_ok=True)
index = {}
for item in catalog:
    name = item["id"] + ".wav"
    assert re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*-(en|he|es)\.wav", name)
    source = args.input / name
    if not source.is_file() or source.is_symlink():
        raise ValueError("Invalid source " + name)
    with wave.open(str(source), "rb") as w:
        assert (w.getnchannels(), w.getsampwidth(), w.getframerate()) == (1, 2, 24000)
        frames = w.getnframes()
        assert 12000 <= frames <= 1440000
        data = w.readframes(frames)
        assert len(data) == frames*2 and any(data)
    shutil.copyfile(source, out / name)
    index.setdefault(item["lang"], {})[item["text"]] = "sounds/voice/" + name
(root / "speech-local.js").write_text(
    "// Pre-generated neural narration; exact-text lookup.\nwindow.NOAM_BUNDLED_SPEECH = "
    + json.dumps(index, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
(out / "CREDITS.md").write_text(
    "# Neural narration catalog\n\nSynthetic speech, not a human recording. Generated with BlueTTS BlueV3 v3.0.1, "
    "bundled Noa voice style; no custom voice cloning.\n\n"
    "- Code: https://github.com/maxmelichov/BlueTTS/tree/6ff5ed0cd2df86803fb7054b7ac2b4a051d33795 (MIT).\n"
    "- Model: https://huggingface.co/notmax123/BlueV3-onnx/tree/e9fbcd9 (MIT with component exceptions including OpenRAIL-M).\n"
    "- Voice styles: LibriTTS-R speakers, CC BY 4.0; see upstream model voice attribution and licenses.\n"
    "- License details: https://huggingface.co/notmax123/BlueV3-onnx/blob/e9fbcd9/LICENSES.md\n"
    "- Audio converted to 24 kHz, mono 16-bit PCM WAV.\n", encoding="utf-8")
print("Validated and prepared", len(catalog), "voice files")
