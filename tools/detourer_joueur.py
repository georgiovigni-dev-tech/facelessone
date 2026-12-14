# -*- coding: utf-8 -*-
"""Détoure un joueur photographié sur fond sombre (photo de stade de nuit).

    python tools/detourer_joueur.py entree.jpg sortie.png [--seuil 52] [--apercu]

Pas de modèle IA : seuil sur luminosité/saturation + remplissage depuis le centre
(on ne garde que la silhouette centrale, les joueurs flous des bords sont écartés).
Vérifier l'aperçu avant de composer la miniature.
"""
import sys
from collections import deque
from PIL import Image, ImageFilter

def detourer(src, dst, seuil=52, apercu=None):
    im = Image.open(src).convert("RGB")
    W, H = im.size
    hsv = im.convert("HSV")
    h_, s_, v_ = [c.load() for c in hsv.split()]
    px = [[(v_[x, y] > seuil or s_[x, y] > 110) for x in range(W)] for y in range(H)]

    # remplissage depuis une graine centrale : on garde la seule silhouette du milieu
    garde = [[False] * W for _ in range(H)]
    sx, sy = W // 2, int(H * 0.45)
    if not px[sy][sx]:
        raise SystemExit("graine hors sujet : ajuster --seuil")
    q = deque([(sx, sy)]); garde[sy][sx] = True
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H and not garde[ny][nx] and px[ny][nx]:
                garde[ny][nx] = True; q.append((nx, ny))

    a = Image.new("L", (W, H), 0); ap = a.load()
    for y in range(H):
        ligne = garde[y]
        for x in range(W):
            if ligne[x]: ap[x, y] = 255
    # bouche les petits trous (maillot sombre) puis adoucit le bord
    a = a.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    a = a.filter(ImageFilter.GaussianBlur(1.1))
    out = im.convert("RGBA"); out.putalpha(a)
    out = out.crop(out.getbbox())
    out.save(dst)
    if apercu:
        damier = Image.new("RGB", out.size, "#19c37d"); damier.paste(out, (0, 0), out); damier.save(apercu)
    print("détouré :", dst, out.size)

if __name__ == "__main__":
    a = sys.argv[1:]
    seuil = int(a[a.index("--seuil") + 1]) if "--seuil" in a else 52
    ap = a[1].replace(".png", "-apercu.png") if "--apercu" in a else None
    detourer(a[0], a[1], seuil, ap)
