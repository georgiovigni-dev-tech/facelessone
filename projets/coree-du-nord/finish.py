"""Rendu final du documentaire : musique d'ambiance, images (Playwright), mixage et encodage.

usage: python -I projets/coree-du-nord/finish.py [--skip-frames]
Résultat : sorties/coree-du-nord.mp4
"""
import json, os, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
proj = Path(__file__).resolve().parent
build = proj / "build"
WPY = Path(os.environ.get("WHISPER_PY", Path.home() / "whisper-env/Scripts/python.exe"))

subprocess.run([str(WPY), "-I", str(ROOT / "tools/make_ambient.py"), str(build)], check=True)
if "--skip-frames" not in sys.argv:
    subprocess.run(["node", str(ROOT / "tools/render.js"), str(proj)], check=True, cwd=ROOT)

(ROOT / "sorties").mkdir(exist_ok=True)
out = ROOT / "sorties" / "coree-du-nord.mp4"
fc = ("[1:a]asplit=2[v][sc];"
      "[2:a]volume=0.55[m];"
      "[m][sc]sidechaincompress=threshold=0.02:ratio=5:attack=30:release=600[md];"
      "[3:a]volume=0.8[fx];"
      "[v][md][fx]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "30", "-i", str(build / "frames/f%05d.jpg"),
                "-i", str(build / "clean.wav"), "-i", str(build / "ambient.wav"), "-i", str(build / "sfx.wav"),
                "-filter_complex", fc, "-map", "0:v", "-map", "[a]",
                "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(out)], check=True)
shutil.rmtree(build / "frames")
print("OK ->", out)
