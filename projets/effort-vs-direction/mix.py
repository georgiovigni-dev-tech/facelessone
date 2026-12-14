# -*- coding: utf-8 -*-
"""Effort vs Direction — musique et bruitage.

Pas de voix : le film se tient tout seul. La musique est écrite ici, note par
note, avec des instruments échantillonnés libres (CC0, plus la mention exigée
pour ce qui l'exige) : rien n'est emprunté à une bibliothèque de musique.

Le découpage vient du film lui-même : events.json, écrit par events.mjs depuis
window.EV. Chaque geste visible a donc son son, à l'image près.
"""
import json, os, sys
import numpy as np

LIB = os.environ.get("LIB") or os.path.expanduser("~/lemo-opuscar")
sys.path.insert(0, os.path.join(LIB, "core", "audio"))
import sampler, sfx                                   # noqa: E402
import soundfile as sf                                # noqa: E402

ICI = os.path.dirname(os.path.abspath(__file__))
EV = json.load(open(os.path.join(ICI, "events.json"), encoding="utf-8"))
DUR = float(EV["dur"])
evs = EV["ev"]
sampler.seed(7)

SR = 48000
N = int((DUR + 2.0) * SR)

BPM = 96.0
BAT = 60.0 / BPM            # 0.625 s

# --- les repères du film, lus dans les événements ---
def quand(type_):
    return [e["t"] for e in evs if e["type"] == type_]

T_PAS = sorted(quand("step"))
T_GLISSE = sorted(quand("slip"))
T_BRIQUE = sorted(quand("brick"))
T_TALLY = sorted(quand("tally"))
T_RECUL = quand("air")[0]
T_BALAI = quand("sweep")[0]
T_VERDICT = quand("verdict")[0]

# =====================================================================
# 1. La musique
# =====================================================================
# Ré dorien, une seule couleur : ce qui change d'une section à l'autre,
# c'est l'instrument et la densité, pas l'harmonie. Le film compare quatre
# moyens d'une même chose ; la musique fait pareil.
GAMME = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 84]   # D dorien

notes = []   # (t, instrument, hauteur, durée, vélocité, panoramique)

def n(t, inst, p, d, v, pan=0.0):
    if t < DUR:
        notes.append((t, inst, p, d, v, pan))

# --- la pulsation : une contrebasse pizzicato, en demi-temps ---
# Elle démarre quand le premier bonhomme apparaît et s'arrête avant la dernière
# brique : l'effort bat tant qu'on est dedans, il se tait quand on prend du recul.
t = 2.5
i = 0
while t < T_BRIQUE[-1] - 0.3:
    grave = [50, 50, 57, 55][i % 4]           # ré, ré, la, sol (octave medium :
                                             # plus bas, le papier sonne lourd)
    n(t, "contrabass_pizz", grave, 0.9, 0.42 if i % 2 else 0.52, -0.08)
    t += BAT * 2
    i += 1

# --- ouverture : deux notes pour deux hommes ---
n(1.15, "kalimba", 62, 1.2, 0.30, -0.35)
n(1.40, "kalimba", 69, 1.4, 0.34, 0.30)

# --- escalier : une marche, une note qui monte ---
for k, tp in enumerate(T_PAS):
    n(tp, "kalimba", GAMME[k % len(GAMME)], 0.9, 0.52, -0.22 + k * 0.05)
    if k % 2 == 0:
        n(tp + 0.02, "glockenspiel", GAMME[k % len(GAMME)] + 12, 1.4, 0.16, 0.25)

# --- pente : le marimba, plus lourd ; chaque glissade retombe d'un ton ---
for k, tg in enumerate(T_GLISSE):
    base = GAMME[(k + 2) % len(GAMME)]
    n(tg, "marimba", base, 0.8, 0.46, 0.18)
    n(tg + 0.26, "marimba", base - 2, 1.0, 0.30, -0.14)

# --- roue : le mouvement devient régulier, le glockenspiel prend le relais ---
t = T_TALLY[0] - 1.0
k = 0
while t < T_BRIQUE[0] - 1.2:
    n(t, "glockenspiel", GAMME[(k * 2) % len(GAMME)] + 12, 0.6, 0.20 + 0.06 * (k % 2), 0.16)
    t += BAT
    k += 1
for k, tt in enumerate(T_TALLY):
    n(tt, "vibraphone", GAMME[(k + 4) % len(GAMME)], 1.6, 0.30, -0.2 + k * 0.07)

# --- briques : une brique, une note ; la pile monte, la mélodie aussi ---
for k, tb in enumerate(T_BRIQUE):
    n(tb, "marimba", GAMME[k % len(GAMME)], 0.7, 0.50, 0.0)
    n(tb + 0.04, "kalimba", GAMME[k % len(GAMME)] + 12, 1.0, 0.26, 0.22)

# --- recul : le silence, puis un accord tenu qui s'ouvre ---
# Premier vrai silence : rien entre la dernière brique et le recul.
for p, pan in ((50, -0.3), (57, 0.0), (62, 0.25), (69, 0.3)):
    n(T_RECUL + 0.5, "violas" if p < 60 else "violins", p, 7.0, 0.22, pan)
n(T_BALAI, "harp", 74, 3.0, 0.34, 0.0)
for k, p in enumerate([62, 65, 69, 72, 74, 77, 81]):
    n(T_BALAI + 0.1 + k * 0.085, "harp", p, 2.4, 0.30, -0.3 + k * 0.1)

# --- la fin : deuxième silence, puis l'accord de verdict ---
for p, pan in ((50, -0.25), (62, -0.1), (69, 0.1), (74, 0.3)):
    n(T_VERDICT, "vibraphone", p if p > 55 else p, 4.0, 0.34, pan)
n(T_VERDICT, "contrabass_pizz", 50, 3.0, 0.40, 0.0)

musique = sampler.render(notes, dur=DUR + 2.0, master=False)
musique = musique + 0.22 * sampler.room(musique, size=0.42, mix=0.28)

# =====================================================================
# 2. Le bruitage, posé sur les événements
# =====================================================================
bruit = np.zeros((N, 2), dtype=np.float32)

def pose(x, at, g=1.0, pan=0.0):
    sfx.add(bruit, x, at, g, pan)

for e in evs:
    ty, te = e["type"], float(e["t"])
    if ty == "paper":
        pose(sfx.lp(sfx.whoosh(0.8, 0.5), 2200), te, 0.22, 0.0)
    elif ty == "blip":
        pose(sfx.pop(0.5), te, 0.26, -0.3 if te < 1.25 else 0.3)
    elif ty == "step":
        k = e.get("i", 0)
        pose(sfx.click(1.0 + k * 0.06, 0.5), te, 0.20, -0.2 + k * 0.05)
    elif ty == "slip":
        pose(sfx.hp(sfx.whoosh(0.30, 0.6), 500), te, 0.18, 0.2)
    elif ty == "roll":
        d = float(e.get("dur", 8.0))
        r = sfx.bp(sfx.brown(d), 180, 1400) * np.hanning(int(round(d * SR)))
        pose(r, te, 0.10, 0.1)
    elif ty == "tally":
        pose(sfx.click(0.8, 0.4), te, 0.14, 0.15)
    elif ty == "brick":
        pose(sfx.clack(0.75, 0.6), te, 0.20, 0.0)
        pose(sfx.thump(0.5, 95), te + 0.01, 0.16, 0.0)
    elif ty == "air":
        pose(sfx.lp(sfx.whoosh(1.4, 0.45), 1200), te, 0.20, 0.0)
    elif ty == "sweep":
        pose(sfx.bp(sfx.whoosh(1.1, 0.7), 300, 5000), te, 0.18, -0.2)
    elif ty == "verdict":
        pose(sfx.ding(0.5), te, 0.16, 0.0)

# =====================================================================
# 3. Le mélange
# =====================================================================
m = np.zeros((N, 2), dtype=np.float32)
L = min(len(musique), N)
m[:L] += musique[:L].astype(np.float32) * 0.92
m += bruit * 0.9

# Le bas du spectre : on le tient court, sinon un film sur papier sonne lourd.
m = sfx.hp(m.T, 38).T.astype(np.float32)
# Plateau grave : mesuré à +2,4 dB sans correction, ramené vers -3 dB comme
# l'impose la technique. Valeur fixe, pour que le mélange soit reproductible.
grave = sfx.lp(m.T, 120, 4).T
m = (m - grave + grave * 0.66).astype(np.float32)
# compress / limit travaillent sur un canal : on passe les deux, séparément.
for c in (0, 1):
    m[:, c] = sfx.limit(sfx.compress(m[:, c], thr=0.32, ratio=2.2), ceil=0.93)
m = m.astype(np.float32)

os.makedirs(os.path.join(ICI, "out"), exist_ok=True)
sf.write(os.path.join(ICI, "out", "mix.wav"), m[: int(DUR * SR)], SR)

# Contrôle d'équilibre : 20–120 Hz doit rester sous le reste.
x = m[: int(DUR * SR), 0]
bas = float(np.sqrt(np.mean(sfx.lp(x, 120) ** 2)) + 1e-9)
haut = float(np.sqrt(np.mean(sfx.hp(x, 120) ** 2)) + 1e-9)
print("notes", len(notes), "| événements", len(evs))
print("bas/haut  %.1f dB" % (20 * np.log10(bas / haut)))
print("crête     %.2f" % float(np.abs(m).max()))
