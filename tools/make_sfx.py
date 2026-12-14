"""Bruitages de motion design, entièrement synthétisés (libres de droits).

usage : <python whisper-env> -I tools/make_sfx.py <sfx.json> <durée_s> <sortie.wav>
sfx.json : [[t, "son"], [t, "son", durée], ...]  (sons : pop, tic, ding, whoosh, gomme, tampon, eau, verre, succes, cloche)
"""
import sys, json, wave
import numpy as np
from scipy.signal import butter, lfilter

SR = 44100
ev = json.load(open(sys.argv[1], encoding='utf-8'))
dur = float(sys.argv[2]) + 1.5
out = np.zeros(int(SR * dur))
rng = np.random.default_rng(11)

def T(d): return np.arange(int(SR * d)) / SR
def bande(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
def passe_bas(x, f): b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x)
def cloche(f, d=.7, amp=1.):
    t = T(d); s = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * (4 + 3 * m)) for m, a in [(1, 1), (2.01, .45), (3.02, .22), (4.2, .1)])
    return amp * s * np.minimum(1, t / .004)

def pop():
    t = T(.11); f = 520 + 900 * t / .11
    return .8 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38) * np.minimum(1, t / .003)
def tic():
    t = T(.05); return .45 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 90)
def ding(): return .55 * cloche(1318.5, .6)
def whoosh(d=.42):
    t = T(d); n = bande(rng.standard_normal(len(t)), 300, 3200); e = np.sin(np.pi * t / d) ** 2
    return .35 * n / (np.abs(n).max() + 1e-9) * e
def gomme(d=.9):
    t = T(d); n = bande(rng.standard_normal(len(t)), 900, 5000); frotte = (.55 + .45 * np.sin(2 * np.pi * 16 * t)) ** 2
    return .3 * n / (np.abs(n).max() + 1e-9) * frotte * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .1)
def tampon():
    t = T(.35); boom = np.sin(2 * np.pi * (95 - 40 * t) * t) * np.exp(-t * 14)
    clac = bande(rng.standard_normal(len(t)), 800, 6000) * np.exp(-t * 60)
    return .9 * boom + .25 * clac / (np.abs(clac).max() + 1e-9)
def eau(d):
    t = T(d); n = passe_bas(rng.standard_normal(len(t)), 1800); n = n / (np.abs(n).max() + 1e-9)
    s = .22 * n * (.7 + .3 * np.sin(2 * np.pi * 7 * t))
    for _ in range(int(d * 14)):   # petites bulles
        a = rng.uniform(0, d - .06); i = int(a * SR); tb = T(.05); f0 = rng.uniform(380, 900)
        s[i:i + len(tb)] += .12 * np.sin(2 * np.pi * np.cumsum(f0 + 1400 * tb) / SR) * np.exp(-tb * 70)
    return s * np.minimum(1, t / .08) * np.minimum(1, (d - t) / .2)
def verre(): a, b = cloche(2480, .45), cloche(3720, .45); return .4 * (a + .6 * b)
def succes():
    s = np.zeros(int(SR * 1.4))
    for k, f in enumerate([1046.5, 1318.5, 1568, 2093]):
        c = cloche(f, .9, .5 if k < 3 else .65); i = int(k * .11 * SR); s[i:i + len(c)] += c
    return s
def son_cloche(): return .5 * (cloche(880, 1.0) + .6 * cloche(1760, 1.0))

F = dict(pop=pop, tic=tic, ding=ding, whoosh=whoosh, gomme=gomme, tampon=tampon, eau=eau, verre=verre, succes=succes, cloche=son_cloche)
for e in ev:
    t0, nom = e[0], e[1]; s = F[nom](e[2]) if len(e) > 2 and nom in ('eau', 'gomme') else F[nom]()
    i = int(t0 * SR); j = min(len(out), i + len(s)); out[i:j] += s[:j - i]
out = out / max(1e-9, np.abs(out).max()) * .9
with wave.open(sys.argv[3], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print(len(ev), 'bruitages ->', sys.argv[3])
