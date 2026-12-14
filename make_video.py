"""Pipeline complet : audio -> video.

usage:
  python -I make_video.py <nom_projet> [audio.mp3]
    ex: python -I make_video.py video1 audio/202610292122.mp3
  python -I make_video.py <nom_projet> --audio-only   (transcription + nettoyage seulement)
  python -I make_video.py <nom_projet> --test         (images de controle, sans encoder)

Le projet vit dans projets/<nom>/ et doit contenir scene.html (l'animation).
Resultat : sorties/<nom>.mp4
"""
import json, os, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
args = [a for a in sys.argv[1:] if not a.startswith("--")]
flags = {a for a in sys.argv[1:] if a.startswith("--")}
name = args[0]
proj = ROOT / "projets" / name
build = proj / "build"

if len(args) > 1:
    subprocess.run([sys.executable, "-I", str(ROOT / "tools/prepare_audio.py"), args[1], str(proj)], check=True)
if "--audio-only" in flags:
    sys.exit()
if not (build / "timeline.js").exists():
    sys.exit("timeline.js manquant : donne aussi le fichier audio (voir usage).")

# musique originale + whoosh + onde de la voix (numpy du venv whisper)
WPY = Path(os.environ.get("WHISPER_PY", Path.home() / "whisper-env/Scripts/python.exe"))
dur = json.loads((build / "timeline.js").read_text(encoding="utf-8").split("=", 1)[1].rstrip().rstrip(";"))["duration"]
subprocess.run([str(WPY), "-I", str(ROOT / "tools/make_music.py"), str(build), str(dur)], check=True)

if "--test" in flags:
    subprocess.run(["node", str(ROOT / "tools/render.js"), str(proj), "test"], check=True, cwd=ROOT)
    print("Images de controle :", build / "test")
    sys.exit()

subprocess.run(["node", str(ROOT / "tools/render.js"), str(proj)], check=True, cwd=ROOT)
(ROOT / "sorties").mkdir(exist_ok=True)
out = ROOT / "sorties" / f"{name}.mp4"
# mixage : voix + musique de fond (baissee sous la voix) + whoosh a chaque changement de scene
cuts = [c for c in json.loads((build / "cuts.json").read_text()) if c > 0.3]
ins = ["-i", str(build / "clean.wav"), "-i", str(build / "music.wav")]
fc = ["[2:a]volume=0.22[m]", "[1:a]asplit=2[v][sc]", "[m][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[md]"]
mixin = "[v][md]"
for i, c in enumerate(cuts):
    ins += ["-i", str(build / "whoosh.wav")]
    d = int((c - 0.2) * 1000)
    fc.append(f"[{i + 3}:a]volume=0.18,adelay={d}|{d}[w{i}]")
    mixin += f"[w{i}]"
fc.append(f"{mixin}amix=inputs={2 + len(cuts)}:duration=first:normalize=0,alimiter=limit=0.95[a]")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "30", "-i", str(build / "frames/f%05d.jpg"), *ins,
                "-filter_complex", ";".join(fc), "-map", "0:v", "-map", "[a]",
                "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(out)], check=True)
shutil.rmtree(build / "frames")  # ~170 Mo, inutile une fois la video encodee
print("OK ->", out)
