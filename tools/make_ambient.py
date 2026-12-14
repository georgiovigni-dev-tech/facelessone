"""Musique d'ambiance documentaire (sombre, cinema), originale et synthetisee : libre de droits.

usage: <python whisper-env> -I tools/make_ambient.py <dossier_build>
Lit <build>/meta.json : {"duration": s, "cards": [t...], "tension": [[t0,t1]...], "end": t}
Ecrit ambient.wav (nappe + drone + pulsations de tension) et sfx.wav (impacts des cartons de chapitre).
"""
import json, sys, wave
from pathlib import Path
import numpy as np

SR = 44100
build = Path(sys.argv[1])
meta = json.loads((build / "meta.json").read_text(encoding="utf8"))
dur = meta["duration"] + 1.0
n = int(SR * dur)
t = np.arange(n) / SR
rng = np.random.default_rng(11)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def smooth(x, k):  # passe-bas par moyenne glissante (cumsum), k echantillons
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[k:] - c[:-k]) / k
    return np.concatenate([y, np.full(k - 1, y[-1])])


def write(name, x):
    x = np.clip(x, -1, 1)
    st = np.stack([x[0], x[1]], 1) if x.ndim == 2 else np.stack([x, x], 1)
    with wave.open(str(build / name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32000).astype(np.int16).tobytes())


L = np.zeros(n); Rr = np.zeros(n)
# 1) drone grave en re (D1 + A1), respiration lente
lfo = .65 + .35 * np.sin(2 * np.pi * t / 23)
drone = (np.sin(2 * np.pi * hz(26) * t) + .6 * np.sin(2 * np.pi * hz(33) * t + .5) + .25 * np.sin(2 * np.pi * hz(38) * 1.002 * t)) * lfo
L += .10 * drone; Rr += .10 * drone

# 2) nappe : Dm - Bb - Gm - A, 9 s par accord, fondus longs, legerement desaccordee (stereo)
CH = [[50, 53, 57, 62], [46, 50, 53, 58], [43, 50, 55, 58], [45, 49, 52, 57]]
SEG = 9.0
for b in range(int(dur / SEG) + 1):
    t0 = b * SEG
    i0, i1 = int(t0 * SR), min(n, int((t0 + SEG + 4) * SR))
    if i0 >= n: break
    x = t[i0:i1] - t0
    e = np.minimum(1, x / 3.0) * np.clip((SEG + 4 - x) / 4.0, 0, 1)
    for j, m in enumerate(CH[b % 4]):
        f = hz(m)
        ph = rng.random() * 6
        v = np.sin(2 * np.pi * f * x + ph) + .3 * np.sin(2 * np.pi * 2 * f * x + ph)
        g = .022 * e * (1 - .15 * j)
        L[i0:i1] += g * v * (1.0 if j % 2 else .7)
        Rr[i0:i1] += g * np.sin(2 * np.pi * f * 1.004 * x + ph + 1) * (.7 if j % 2 else 1.0)

# 3) vent (bruit filtre), tres discret
wind = smooth(rng.standard_normal(n), 60) * 3.0
wind *= .5 + .5 * np.sin(2 * np.pi * t / 17 + 1) ** 2
L += .012 * wind; Rr += .012 * smooth(rng.standard_normal(n), 60) * 3.0 * (.5 + .5 * np.sin(2 * np.pi * t / 19) ** 2)

# 4) pulsations de tension (battement de coeur grave) sur les passages indiques
for a, b in meta.get("tension", []):
    k = a
    while k < b:
        for dt, amp in ((0, 1), (.28, .6)):
            s = k + dt; j0 = int(s * SR); j1 = min(n, j0 + int(SR * .45))
            if j0 >= n: break
            y = t[j0:j1] - s
            f = 55 * np.exp(-y * 9) + 38
            hit = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-y * 9) * amp
            fade = min(1, (s - a) / 3, (b - s) / 2)
            L[j0:j1] += .22 * hit * fade; Rr[j0:j1] += .22 * hit * fade
        k += 1.05

# 5) piano clairseme pour la fin (notes graves, longues)
if meta.get("end"):
    s0 = meta["end"]
    for i, m in enumerate([62, 57, 58, 55, 57, 50, 53, 50]):
        s = s0 + i * 2.4; j0 = int(s * SR); j1 = min(n, j0 + int(SR * 4))
        if j0 >= n: break
        y = t[j0:j1] - s
        f = hz(m)
        v = (np.sin(2 * np.pi * f * y) + .4 * np.sin(4 * np.pi * f * y) + .15 * np.sin(6 * np.pi * f * y)) * np.exp(-y * 1.1) * np.minimum(1, y / .004)
        L[j0:j1] += .05 * v; Rr[j0:j1] += .05 * v

# fondu d'entree / sortie global
fo = np.minimum(1, t / 2.5) * np.clip((dur - t) / 3.0, 0, 1)
write("ambient.wav", np.stack([L * fo, Rr * fo]))

# impacts des cartons : souffle inverse + boum grave + petite cloche
sfx = np.zeros(n)
for c in meta.get("cards", []):
    # souffle qui monte (1 s avant)
    a0 = int(max(0, c - 1.0) * SR); a1 = int(c * SR)
    if a1 > a0:
        y = np.linspace(0, 1, a1 - a0)
        sfx[a0:a1] += .10 * smooth(rng.standard_normal(a1 - a0), 30) * 4 * y ** 3
    j0 = int(c * SR); j1 = min(n, j0 + int(SR * 2.5))
    y = t[j0:j1] - c
    f = 70 * np.exp(-y * 4) + 32
    sfx[j0:j1] += .55 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-y * 2.2)
    sfx[j0:j1] += .05 * smooth(rng.standard_normal(j1 - j0), 8) * 3 * np.exp(-y * 6)
    sfx[j0:j1] += .03 * np.sin(2 * np.pi * hz(86) * y) * np.exp(-y * 2.5)
write("sfx.wav", sfx)
print("ambient.wav + sfx.wav", round(dur, 1), "s")
