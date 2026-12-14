"""Musique de fond originale (lo-fi douce) + bruitage de transition, generes par code.

usage: python -I tools/make_music.py <dossier_build> <duree_s>
Ecrit music.wav (boucle d'accords, kick/hat feutres) et whoosh.wav dans le dossier.
Aucun morceau protege : tout est synthetise ici, donc libre pour YouTube/TikTok.
"""
import sys, wave
from pathlib import Path
import numpy as np

SR = 44100
out, dur = Path(sys.argv[1]), float(sys.argv[2]) + 1.0
n = int(SR * dur)
t = np.arange(n) / SR
BPM = 92
beat = 60 / BPM
bar = 4 * beat
rng = np.random.default_rng(7)

def note(m):  # midi -> Hz
    return 440 * 2 ** ((m - 69) / 12)

def env(x, a, r, length):
    e = np.minimum(1, x / a) * np.exp(-np.maximum(0, x - a) / r)
    return e * (x < length)

def lowpass(x, k):  # filtre passe-bas simple (moyenne exponentielle)
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += k * (v - acc); y[i] = acc
    return y

# Am7 - Fmaj7 - Cmaj7 - G6 (une mesure chacun)
CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 64]]
BASS = [45, 41, 36, 43]
mix = np.zeros(n)
nb = int(dur / bar) + 1
for b in range(nb):
    t0 = b * bar
    i0, i1 = int(t0 * SR), min(n, int((t0 + bar + 1.5) * SR))
    if i0 >= n: break
    x = t[i0:i1] - t0
    pad = np.zeros_like(x)
    for m in CH[b % 4]:
        f = note(m + 12)
        pad += np.sin(2 * np.pi * f * x) + .5 * np.sin(2 * np.pi * f * 1.003 * x + 1) + .15 * np.sin(4 * np.pi * f * x)
    mix[i0:i1] += .05 * pad * env(x, .35, 2.2, bar + 1.2)
    mix[i0:i1] += .16 * np.sin(2 * np.pi * note(BASS[b % 4]) * x) * env(x, .02, 1.4, bar)
    # petites notes de piano (arpege) sur les croches
    for k, m in enumerate([CH[b % 4][j] for j in (0, 2, 1, 3, 2, 1, 3, 2)]):
        s = t0 + k * beat / 2
        j0 = int(s * SR); j1 = min(n, j0 + int(SR * 1.2))
        if j0 >= n or rng.random() < .3: continue
        y = t[j0:j1] - s
        f = note(m + 24)
        mix[j0:j1] += .035 * (np.sin(2 * np.pi * f * y) + .3 * np.sin(4 * np.pi * f * y)) * env(y, .005, .35, 1.2)
# batterie feutree
for k in range(int(dur / beat)):
    s = k * beat; j0 = int(s * SR); j1 = min(n, j0 + int(SR * .35))
    y = t[j0:j1] - s
    if k % 4 in (0, 2):  # kick
        mix[j0:j1] += .32 * np.sin(2 * np.pi * (48 + 90 * np.exp(-y * 30)) * y) * np.exp(-y * 9)
    if k % 4 in (1, 3):  # snare douce
        mix[j0:j1] += .06 * rng.standard_normal(len(y)) * np.exp(-y * 18)
    for h in (0, .5):  # hat
        hs = s + h * beat; h0 = int(hs * SR); h1 = min(n, h0 + int(SR * .06))
        if h0 < n:
            z = rng.standard_normal(h1 - h0); z = z - lowpass(z, .5)
            mix[h0:h1] += .03 * z * np.exp(-(t[h0:h1] - hs) * 60)
mix = lowpass(mix, .35)  # cote lo-fi
fade = np.minimum(1, t / 1.5) * np.minimum(1, (dur - t) / 2.0)
mix *= fade / (np.abs(mix).max() + 1e-9) * .8

def save(path, x):
    x = np.clip(x, -1, 1)
    st = np.stack([x, np.roll(x, 40)], 1)  # leger elargissement stereo
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())

save(out / 'music.wav', mix)

# whoosh : bruit filtre qui monte puis retombe (0,45 s)
m = int(SR * .45); y = np.arange(m) / SR
z = rng.standard_normal(m)
w = np.zeros(m); acc = 0.0
for i in range(m):
    k = .02 + .25 * np.sin(np.pi * i / m) ** 2
    acc += k * (z[i] - acc); w[i] = acc
w *= np.sin(np.pi * y / .45) ** 2
save(out / 'whoosh.wav', w / np.abs(w).max() * .9)

# enveloppe de la voix (30 valeurs/s) pour le visualiseur d'onde de la scene -> wave.js
cw = out / 'clean.wav'
if cw.exists():
    with wave.open(str(cw)) as r:
        ch, sw, fr = r.getnchannels(), r.getsampwidth(), r.getframerate()
        a = np.frombuffer(r.readframes(r.getnframes()), dtype='<i2' if sw == 2 else '<i4').astype(float)
    a = a.reshape(-1, ch).mean(1); a /= np.abs(a).max() + 1e-9
    hop = fr // 30
    rms = [float(np.sqrt(np.mean(a[i:i + hop] ** 2))) for i in range(0, len(a), hop)]
    mx = max(rms) or 1
    (out / 'wave.js').write_text('window.WAVE=[' + ','.join(f'{v / mx:.2f}' for v in rms) + '];')
print('OK music.wav + whoosh.wav + wave.js ->', out)
