"""Etape 1 : transcrit l'audio (Whisper), supprime les silences, remappe les mots.

usage: python -I tools/prepare_audio.py <audio.mp3> <projets/nom>
produit dans <projets/nom>/build : <audio>.json, clean.wav, timeline.js
"""
import json, os, subprocess, sys
from pathlib import Path

audio, proj = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
build = proj / "build"
build.mkdir(parents=True, exist_ok=True)

whisper = os.environ.get("WHISPER_EXE", str(Path.home() / "whisper-env/Scripts/whisper.exe"))
jpath = build / (audio.stem + ".json")
if not jpath.exists():
    subprocess.run([whisper, str(audio), "--model", os.environ.get("WHISPER_MODEL", "small"),
                    "--language", "fr", "--word_timestamps", "True", "--output_format", "json",
                    "--output_dir", str(build), "--fp16", "False"],
                   check=True, env={**os.environ, "PYTHONUTF8": "1"})

d = json.load(open(jpath, encoding="utf8"))
segs = d["segments"]
HEAD, TAIL = 0.10, 0.18  # marge gardee avant / apres chaque phrase

chunks, t_out = [], 0.0
for i, s in enumerate(segs):
    prev_end = segs[i - 1]["end"] + TAIL if i else 0
    nxt = segs[i + 1]["start"] - HEAD if i + 1 < len(segs) else 1e9
    cs = max(s["start"] - HEAD, min(prev_end, s["start"]))
    ce = min(s["end"] + TAIL, nxt, segs[-1]["end"] + 0.4 if i == len(segs) - 1 else 1e9)
    if i and cs < segs[i - 1]["end"] + TAIL:
        cs = min(segs[i - 1]["end"] + TAIL, s["start"] - 0.02)
    chunks.append({"cs": cs, "ce": ce, "off": t_out})
    t_out += ce - cs

filt = ";".join(
    f"[0:a]atrim={c['cs']:.3f}:{c['ce']:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,"
    f"afade=t=out:st={c['ce']-c['cs']-0.02:.3f}:d=0.02[a{i}]" for i, c in enumerate(chunks)
) + ";" + "".join(f"[a{i}]" for i in range(len(chunks))) + f"concat=n={len(chunks)}:v=0:a=1[out]"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(audio), "-filter_complex", filt,
                "-map", "[out]", "-ar", "44100", str(build / "clean.wav")], check=True)

out = {"duration": t_out, "segments": []}
for s, c in zip(segs, chunks):
    shift = c["off"] - c["cs"]
    out["segments"].append({
        "text": s["text"].strip(), "start": s["start"] + shift, "end": s["end"] + shift,
        "words": [{"w": w["word"].strip(), "s": w["start"] + shift, "e": w["end"] + shift} for w in s["words"]],
    })
(build / "timeline.js").write_text("window.TL=" + json.dumps(out, ensure_ascii=False) + ";", encoding="utf8")
print("duree propre: %.2fs" % t_out)
for i, s in enumerate(out["segments"]):
    print("[%d] %.2f-%.2f %s" % (i, s["start"], s["end"], s["text"]))
