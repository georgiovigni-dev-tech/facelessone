# -*- coding: utf-8 -*-
"""Miniature F360 pour un résumé de match (format Canal+ adapté, validé le 2026-12-07).

    python tools/miniature_resume.py miniature.json

miniature.json :
{
 "sortie": "...jpg",
 "fond": "image de fond (photo de stade ; sera floutée et assombrie)",
 "joueur": "photo de l'homme du match (PNG détouré de préférence)",
 "joueur_cadre": [x, y, largeur]   # optionnel : position du joueur
 "dom": {"nom": "FC BARCELONA", "court": "BARÇA", "blason": "...png", "couleur": "#6d1b2e"},
 "ext": {"nom": "CELTA VIGO",   "court": "CELTA", "blason": "...png", "couleur": "#1a4e8a"},
 "score": "4 - 1",
 "score_court": "4-1",
 "sous_titre": "LE RÉSUMÉ DU MATCH"
}
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

W, H = 1280, 720
IMPACT = "C:/Windows/Fonts/impact.ttf"
ARIALBD = "C:/Windows/Fonts/arialbd.ttf"
ROUGE = "#b01e2e"


def f(p, t):
    return ImageFont.truetype(p, t)


def centre(d, boite, texte, police, couleur):
    x0, y0, x1, y1 = boite
    l, t, r, b = d.textbbox((0, 0), texte, font=police)
    d.text((x0 + (x1 - x0 - (r - l)) / 2 - l, y0 + (y1 - y0 - (b - t)) / 2 - t), texte, font=police, fill=couleur)


def blason(chemin, taille):
    im = Image.open(chemin).convert("RGBA")
    im.thumbnail((taille, taille), Image.LANCZOS)
    return im


def detoure(im, bord=7):
    """Contour blanc autour d'une image détourée (alpha), comme sur la référence."""
    a = im.split()[3]
    gros = a.filter(ImageFilter.MaxFilter(bord * 2 + 1))
    halo = Image.new("RGBA", im.size, (255, 255, 255, 0))
    halo.putalpha(gros)
    halo.paste((255, 255, 255, 255), (0, 0), gros)
    halo.putalpha(gros)
    halo.alpha_composite(im)
    return halo


def badge_highlights(d, cx, y0):
    """Écusson « HIGHLIGHTS » : 3 étoiles au-dessus, bouclier blanc,
    bandeau sombre en travers, deux chevrons dans la pointe (format de référence)."""
    LARG, HAUT, EPAULE = 142, 128, 58
    hx = cx - LARG // 2
    for dx, r, dy in ((-44, 11, 4), (0, 15, 0), (44, 11, 4)):
        etoile(d, cx + dx, y0 - 22 + dy, r, "white")
    d.polygon([(hx, y0), (hx + LARG, y0), (hx + LARG, y0 + EPAULE), (cx, y0 + HAUT), (hx, y0 + EPAULE)],
              outline="white", width=5)
    pol = f(ARIALBD, 26)
    lb, tb, rb, bb = d.textbbox((0, 0), "HIGHLIGHTS", font=pol)
    lg = rb - lb
    d.rectangle([cx - lg / 2 - 17, y0 + 30, cx + lg / 2 + 17, y0 + 72], fill="#0d1b33")
    centre(d, (cx - lg / 2 - 17, y0 + 30, cx + lg / 2 + 17, y0 + 72), "HIGHLIGHTS", pol, "white")
    d.line([(cx - 42, y0 + 84), (cx + 42, y0 + 84)], fill="white", width=5)
    d.line([(cx - 26, y0 + 98), (cx + 26, y0 + 98)], fill="white", width=5)


def etoile(d, cx, cy, r, c):
    import math
    pts = []
    for i in range(10):
        a = math.radians(-90 + i * 36)
        rr = r if i % 2 == 0 else r * 0.42
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=c)


def construire(cfg):
    base = os.path.dirname(os.path.abspath(sys.argv[1]))
    chem = lambda p: p if os.path.isabs(p) else os.path.join(base, p)

    # --- fond : photo de stade floutée et assombrie, dégradé aux couleurs du domicile
    fond = ImageOps.fit(Image.open(chem(cfg["fond"])).convert("RGB"), (W, H), Image.LANCZOS)
    fond = fond.filter(ImageFilter.GaussianBlur(5))
    fond = Image.blend(fond, Image.new("RGB", (W, H), "#0a1428"), 0.16)
    voile = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dv = ImageDraw.Draw(voile)
    r1, g1, b1 = Image.new("RGB", (1, 1), cfg["dom"]["couleur"]).getpixel((0, 0))
    for x in range(W):
        a = int(242 * max(0.0, 1 - x / (W * 0.54)) ** 1.6)
        dv.line([(x, 0), (x, H)], fill=(r1, g1, b1, a))
    img = Image.alpha_composite(fond.convert("RGBA"), voile)

    # --- joueur (détouré) à droite, sous les textes du bandeau mais au-dessus du fond
    if cfg.get("joueur"):
        j = Image.open(chem(cfg["joueur"])).convert("RGBA")
        j = j.crop(j.getbbox())                 # on recadre sur le joueur
        x, y, larg = cfg.get("joueur_cadre", [640, 10, 620])
        j = j.resize((larg, int(j.height * larg / j.width)), Image.LANCZOS)
        if j.getextrema()[3][0] < 250:          # vraie transparence -> contour blanc
            j = detoure(j)
        couche = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        couche.paste(j, (x, y))                 # paste accepte les décalages négatifs
        img = Image.alpha_composite(img, couche)

    d = ImageDraw.Draw(img)
    badge_highlights(d, 330, 52)

    # --- bandeau score
    X0, X1, YT, YB = 72, 650, 206, 428
    MI = (X0 + X1) // 2
    d.rectangle([X0, YT, X1, YT + 52], fill="#0d1b33")
    pn = f(ARIALBD, 27)
    centre(d, (X0, YT, MI, YT + 52), cfg["dom"]["nom"], pn, "white")
    centre(d, (MI, YT, X1, YT + 52), cfg["ext"]["nom"], pn, "white")
    d.rectangle([X0, YT + 52, MI, YB], fill=cfg["dom"]["couleur"])
    d.rectangle([MI, YT + 52, X1, YB], fill=cfg["ext"]["couleur"])
    d.rectangle([X0, YT + 52, X0 + 9, YB], fill="white")
    for cote, bx in (("dom", X0 + 52), ("ext", X1 - 52)):
        bl = blason(chem(cfg[cote]["blason"]), 112)
        img.alpha_composite(bl, (bx - bl.width // 2, (YT + 52 + YB) // 2 - bl.height // 2))
    centre(d, (X0 + 120, YT + 52, X1 - 120, YB), cfg["score"], f(IMPACT, 110), "white")

    # --- titre + sous-titre
    pt = f(IMPACT, 88)
    g, s, dr = cfg["dom"]["court"] + " ", cfg["score_court"], " " + cfg["ext"]["court"]
    lg = [d.textlength(t, font=pt) for t in (g, s, dr)]
    x = X0
    for t, c, w in zip((g, s, dr), ("white", ROUGE, "white"), lg):
        d.text((x, 452), t, font=pt, fill=c)
        x += w
    ps = f(IMPACT, 60)
    d.text((X0 + (sum(lg) - d.textlength(cfg["sous_titre"], font=ps)) / 2, 566),
           cfg["sous_titre"], font=ps, fill="white")

    sortie = chem(cfg["sortie"])
    img.convert("RGB").save(sortie, quality=92, subsampling=0)
    print("miniature :", sortie, img.size)


if __name__ == "__main__":
    construire(json.load(open(sys.argv[1], encoding="utf-8")))
