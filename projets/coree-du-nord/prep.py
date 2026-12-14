"""Prépare la voix du documentaire : garde la voix intacte (pauses comprises) et insère un silence
avant chaque chapitre (carton titre). Écrit build/clean.wav, build/timeline.js, build/meta.json.

usage: python -I projets/coree-du-nord/prep.py
"""
import json, re, subprocess, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
proj = Path(__file__).resolve().parent
build = proj / "build"
audio = ROOT / "audio" / "coree-du-nord.mp3"
d = json.load(open(build / "coree-du-nord.json", encoding="utf8"))

LEAD = 1.2      # noir + ambiance avant la 1re phrase
GAP = 3.0       # durée d'un carton de chapitre
TAIL = 6.0      # fin (logo, abonnement)
# premières paroles de chaque chapitre (2 à 8)
STARTS = ["la coree du nord compte", "alors pourquoi prendre", "mais avant de rever", "car la chine n est pas",
          "que se passe t il", "pour ceux qui ne sont pas", "ho chung song le soldat"]


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9 ]", " ", s.replace("'", " ").replace("’", " ").replace("-", " ")).split()


toks = []
for s in d["segments"]:
    for w in s["words"]:
        for x in norm(w["word"]):
            toks.append((x, w["start"]))


def find(ph, after):
    q = norm(ph)
    for i in range(len(toks)):
        if toks[i][1] < after:
            continue
        if all(i + j < len(toks) and toks[i + j][0] == q[j] for j in range(len(q))):
            return toks[i][1]
    # repli : premier mot seul
    raise SystemExit("chapitre introuvable : " + ph)


cuts, after = [], 0
for ph in STARTS:
    t = find(ph, after)
    # couper dans le silence juste avant le mot (fin du mot précédent)
    prev_end = max([w["end"] for s in d["segments"] for w in s["words"] if w["end"] <= t + .01] or [t])
    c = (prev_end + t) / 2
    cuts.append(c); after = t + 1
print("coupes (audio source):", [round(c, 2) for c in cuts])

src_dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(audio)],
                               capture_output=True, text=True).stdout)
bounds = [0] + cuts + [src_dur]
# décalage de chaque morceau dans la vidéo
offs, cards = [], []
for i in range(len(bounds) - 1):
    off = LEAD + i * GAP
    offs.append(off)
    if i: cards.append(bounds[i] + LEAD + (i - 1) * GAP)  # début du carton i
total = src_dur + LEAD + GAP * len(cuts) + TAIL

filt = []
for i in range(len(bounds) - 1):
    a, b = bounds[i], bounds[i + 1]
    ms = int((a + offs[i]) * 1000)
    filt.append(f"[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, b - a - .03):.3f}:d=0.03,adelay={ms}|{ms}[a{i}]")
filt.append("".join(f"[a{i}]" for i in range(len(bounds) - 1)) + f"amix=inputs={len(bounds) - 1}:normalize=0:duration=longest,apad=whole_dur={total:.3f}[out]")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(audio), "-filter_complex", ";".join(filt), "-map", "[out]",
                "-ac", "2", "-ar", "44100", "-t", f"{total:.3f}", str(build / "clean.wav")], check=True)


def shift(x):
    for i in range(len(bounds) - 1):
        if x < bounds[i + 1] or i == len(bounds) - 2:
            return x + offs[i]


out = {"duration": total, "chapters": [LEAD] + [c + GAP for c in cards], "cards": cards, "segments": []}
for s in d["segments"]:
    out["segments"].append({"text": s["text"].strip(), "start": shift(s["start"]), "end": shift(s["end"]),
                            "words": [{"w": w["word"].strip(), "s": shift(w["start"]), "e": shift(w["end"])} for w in s["words"]]})
(build / "timeline.js").write_text("window.TL=" + json.dumps(out, ensure_ascii=False) + ";", encoding="utf8")
ch = out["chapters"]
# tension (battements) : accroche et traversée du fleuve
meta = {"duration": total, "cards": cards, "end": ch[7] + 20,
        "tension": [[LEAD + 4, ch[1] - 6], [ch[3] + 40, ch[4] - 25]]}
(build / "meta.json").write_text(json.dumps(meta), encoding="utf8")
print("durée totale %.1f s" % total, "chapitres:", [round(c, 1) for c in ch])
