#!/usr/bin/env python3
"""Download existing licensed museum sources and bundle mono PCM WAV files.
Run on a network-connected computer with Python 3 and ffmpeg installed.
Only writes under kids-railway/. No credentials or automatic git operations.
"""
import json
import array
import math
import sys
import os
import pathlib
import shutil
import subprocess
import tempfile
import urllib.request
import wave

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "sounds" / "museum"
MANIFEST = ROOT / "museum-local.js"
PREFIX = "window.NOAM_LOCAL_RECORDINGS = "
MAX_BYTES = 100 * 1024 * 1024
AGENT = "NoamsTrainTracker/1.0 (educational audio bundling; https://github.com/chishaw/ambient-display)"

def sources():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    start = html.index("const MUSEUM_RECORDINGS=") + len("const MUSEUM_RECORDINGS=")
    return json.JSONDecoder().raw_decode(html[start:])[0]

def existing():
    try:
        value = MANIFEST.read_text(encoding="utf-8")
        entries = json.JSONDecoder().raw_decode(value[value.index(PREFIX)+len(PREFIX):])[0]
        return {k:v for k,v in entries.items() if (ROOT / v["url"]).is_file()}
    except (OSError, ValueError, KeyError, TypeError):
        return {}

def fetch(url, target):
    req = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=30) as response, target.open("wb") as f:
        if response.headers.get_content_type() in ("text/html", "application/json"):
            raise ValueError("Source returned a page, not media")
        total = 0
        while True:
            chunk = response.read(65536)
            if not chunk:
                break
            total += len(chunk)
            if total > MAX_BYTES:
                raise ValueError("Download too large")
            f.write(chunk)

def convert(source, target, seconds):
    subprocess.run([
        "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
        "-i", str(source), "-map", "0:a:0", "-vn", "-t", str(seconds),
        "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", str(target),
    ], check=True, timeout=120)
    with wave.open(str(target), "rb") as w:
        if w.getnchannels() != 1 or w.getsampwidth() != 2 or w.getframerate() != 24000:
            raise ValueError("Unexpected WAV format")
        if w.getnframes() < 12000:
            raise ValueError("Recording too short")
        # FFmpeg may round a duration to a codec frame boundary. Enforce the
        # exact PCM sample cap ourselves before publishing the file.
        limit = min(720000, int(seconds * 24000))
        samples = w.readframes(min(w.getnframes(), limit))
        if len(samples) < 24000 or len(samples) % 2 or not any(samples):
            raise ValueError("Recording is silent, truncated, or too short")
    with wave.open(str(target), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(24000)
        w.writeframes(samples)
    return len(samples) / 48000

def normalize_local(path, theme):
    """Match the louder parts of each real recording, preserving its approach/fade.
    Use a smooth peak limiter rather than hard clipping. Idempotence is tracked
    in the manifest so repeated workflow runs do not amplify an already leveled file.
    """
    with wave.open(str(path), "rb") as w:
        if (w.getnchannels(), w.getsampwidth(), w.getframerate()) != (1, 2, 24000):
            raise ValueError(f"{theme}: unexpected WAV format")
        pcm = array.array("h", w.readframes(w.getnframes()))
    if sys.byteorder != "little":
        pcm.byteswap()
    def levels(samples):
        # 400-ms windows; use the 90th percentile RMS, not the whole clip's
        # average, because authentic pass-bys contain a natural quiet approach.
        rms = sorted(math.sqrt(sum(v*v for v in samples[i:i+9600]) /
                              len(samples[i:i+9600])) / 32768
                     for i in range(0, len(samples), 9600)
                     if len(samples[i:i+9600]) >= 2400)
        peak = max(abs(v) for v in samples) / 32768
        active = rms[min(len(rms)-1, int(.9*len(rms)))] if rms else 0
        return active, peak
    def db(v):
        return round(20*math.log10(max(v, 1e-9)), 1)
    before, peak = levels(pcm)
    if before < 0.00015:
        print(f"WARNING {theme}: exceptionally quiet original ({db(before)} dBFS); listen to verify source quality")
    gain = min(32, .126 / max(before, 1e-9))  # target active RMS -18 dBFS; maximum +30 dB
    # Leave headroom and retain dynamics except for occasional high peaks.
    def limit(v):
        x = v * gain / 32768
        a = abs(x)
        if a > .70:
            a = .70 + .19 * math.tanh((a-.70)/.19)
        return round(math.copysign(a, x)*32767)
    out = array.array("h", (limit(v) for v in pcm))
    after, new_peak = levels(out)
    if not any(out) or new_peak > .90:
        raise ValueError(f"{theme}: normalization validation failed")
    temp = path.with_suffix(".tmp")
    if sys.byteorder != "little":
        out.byteswap()
    with wave.open(str(temp), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(24000)
        w.writeframes(out.tobytes())
    os.replace(temp, path)
    print(f"{theme}: active RMS {db(before)} -> {db(after)} dBFS, peak {db(peak)} -> {db(new_peak)} dBFS, gain {db(gain)} dB")
    return dict(levelVersion=1, activeBeforeDb=db(before), activeAfterDb=db(after), peakAfterDb=db(new_peak), gainDb=db(gain))

def save_manifest(entries):
    tmp = MANIFEST.with_suffix(".tmp")
    tmp.write_text("// Generated by bundle-museum-audio.py; source metadata retained.\n" +
                   PREFIX + json.dumps(entries, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
    os.replace(tmp, MANIFEST)
    credits = ["# Bundled train recordings", "",
        "Converted to mono 24 kHz 16-bit PCM WAV; audio extracted from video where applicable, and shortened when needed. Volume leveled with a smooth peak limiter where indicated in the manifest. Each recording retains its listed license.", ""]
    for key, s in entries.items():
        credits.append(f"- {key}.wav: [{s['title']}]({s['page']}) by {s['author']} — [license]({s['license']}). {s['description']}.")
    (OUT / "CREDITS.md").write_text("\n".join(credits)+"\n", encoding="utf-8")

def main():
    if not shutil.which("ffmpeg"):
        raise SystemExit("Install ffmpeg first.")
    OUT.mkdir(parents=True, exist_ok=True)
    entries = existing()
    catalog = sources()
    for theme, options in catalog.items():
        if theme in entries:
            entry = entries[theme]
            if entry.get("levelVersion") != 1:
                entry.update(normalize_local(ROOT / entry["url"], theme))
                save_manifest(entries)
            else:
                print(theme, "already bundled and leveled")
            continue
        if not theme.isalpha():
            raise ValueError("Invalid theme")
        for s in options:
            try:
                with tempfile.TemporaryDirectory(dir=OUT) as work:
                    original = pathlib.Path(work) / "original"
                    converted = pathlib.Path(work) / "recording.wav"
                    fetch(s["url"], original)
                    duration = convert(original, converted, min(30, s["seconds"]))
                    destination = OUT / (theme + ".wav")
                    os.replace(converted, destination)
                entry = dict(s, url=destination.relative_to(ROOT).as_posix(), originalUrl=s["url"],
                             kind="audio", local=True, seconds=round(duration, 2))
                entry.update(normalize_local(destination, theme))
                entries[theme] = entry
                save_manifest(entries)
                print(theme, "bundled", entry["seconds"], "seconds")
                break
            except (OSError, ValueError, subprocess.SubprocessError, EOFError, wave.Error) as error:
                print(theme, s["title"], "unavailable:", error)
    save_manifest(entries)
    missing = sorted(set(catalog) - set(entries))
    if missing:
        raise SystemExit("Not bundled: " + ", ".join(missing))
    print("All seven recordings bundled. Review credits and commit only kids-railway/.")

if __name__ == "__main__":
    main()
