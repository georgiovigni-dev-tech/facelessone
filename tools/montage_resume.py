# -*- coding: utf-8 -*-
"""
Monte une vidéo « résumé de match » F360 à partir d'un plan de montage JSON.

    python tools/montage_resume.py <plan.json>

{
  "source": "resume.mp4", "voix": "voix.wav", "sortie": "final.mp4",
  "plans": [
    {"fin": 2.6, "src": 0.0, "score": "", "legende": "BARCA 4 - 1 CELTA"},

    {"fin": 56.6, "src": 83.6, "score": "1 - 0", "legende": "ANTHONY GORDON",
     "zoom": [700, 330, 1.35],                      # [centre_x, centre_y, facteur] en coords SOURCE 1280x720
     "annot": [
       {"t": "nom", "texte": "GORDON", "tete": [690, 250], "tete_fin": [820, 240]},
       {"t": "fleche", "de": [600, 420], "a": [900, 330]},
       {"t": "cercle", "c": [690, 300], "r": 70},
       {"t": "replay"}
     ]},

    {"fin": 102.16, "src": null, "score": "", "legende": ""}            # carte de fin F360
  ]
}
« fin » = seconde de FIN du plan dans la voix.  « vitesse » : 1.0 normal, 0.5 = ralenti 2x.
Toutes les coordonnées d'annotation sont en SOURCE 1280x720 : on les lit sur une image
quadrillée (voir foot/RECETTE_RESUME.md §9), l'outil les replace après le zoom.

RÈGLE (formats/football.md, formats/foot-resume.md) : chaque extrait TV est RECADRÉ/ZOOMÉ sur
l'action et porte au moins un ajout visuel. Cela donne l'identité F360 et garde la monétisation ;
cela n'empêche PAS les revendications Content ID.
"""
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

FONT = "C\\:/Windows/Fonts/arialbd.ttf"
FONT_PIL = "C:/Windows/Fonts/arialbd.ttf"
W, H = 1920, 1080
K = W / 1280.0                                  # source 1280x720 -> sortie, sans zoom

# Habillage LaLiga à masquer, en coordonnées SOURCE 1280x720 (vérifié à l'image).
LALIGA = {
    "bande":   (100, 520, 1090, 150),           # bandeau buteur + compos d'avant-match
    "score":   (0, 0, 246, 144),                # tableau de score LaLiga
    "logo":    (906, 22, 214, 88),              # logo LALIGA EA
}
HASHTAG = (1105, 648, 165, 50)                  # #BarçaCelta (delogo)


def ecrire(p, t):
    with open(p, "w", encoding="utf-8") as f:
        f.write(t)


# ---------------------------------------------------------------- repères

class Cadre:
    """Passe des coordonnées SOURCE (1280x720) aux coordonnées de sortie (1920x1080)."""

    def __init__(self, zoom):
        if zoom:
            cx, cy, fac = zoom
            cw = max(320, min(1280, int(round(1280 / float(fac))) // 2 * 2))
            ch = cw * 9 // 16 // 2 * 2
            x = min(max(0, int(cx - cw / 2)), 1280 - cw)
            y = min(max(0, int(cy - ch / 2)), 720 - ch)
        else:
            x, y, cw, ch = 0, 0, 1280, 720
        self.x, self.y, self.cw, self.ch = x, y, cw, ch
        self.k = W / float(cw)

    @property
    def crop(self):
        return "crop=%d:%d:%d:%d" % (self.cw, self.ch, self.x, self.y)

    def pt(self, p):
        return (p[0] - self.x) * self.k, (p[1] - self.y) * self.k

    def boite(self, r):
        """Rectangle source -> rectangle sortie, coupé au cadre. None si hors champ."""
        x0, y0 = max(r[0], self.x), max(r[1], self.y)
        x1, y1 = min(r[0] + r[2], self.x + self.cw), min(r[1] + r[3], self.y + self.ch)
        if x1 <= x0 or y1 <= y0:
            return None
        return (int((x0 - self.x) * self.k), int((y0 - self.y) * self.k),
                max(2, int((x1 - x0) * self.k)), max(2, int((y1 - y0) * self.k)))


# ---------------------------------------------------------------- dessins

def _police(t):
    return ImageFont.truetype(FONT_PIL, t)


def png_etiquette(texte, k):
    """Étiquette de nom + pointe vers le bas. Point d'ancrage = la pointe (bas, centre)."""
    pol = _police(max(26, int(42 * min(k, 1.6))))
    tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    l, t, r, b = tmp.textbbox((0, 0), texte, font=pol)
    mx, my, pointe = 26, 14, 20
    lw, lh = (r - l) + 2 * mx, (b - t) + 2 * my
    im = Image.new("RGBA", (lw, lh + pointe), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, lw - 1, lh], 8, fill=(10, 20, 44, 235))
    d.rectangle([0, 0, 7, lh], fill=(224, 49, 49, 255))
    d.text((mx - l, my - t), texte, font=pol, fill="white")
    d.polygon([(lw / 2 - 13, lh), (lw / 2 + 13, lh), (lw / 2, lh + pointe)], fill=(10, 20, 44, 235))
    return im, (lw / 2, lh + pointe)


def png_fleche(dx, dy, k):
    """Flèche de (0,0) à (dx,dy). Ancrage = le départ."""
    ep, tete = max(5, int(7 * min(k, 1.6))), max(22, int(30 * min(k, 1.6)))
    pad = tete + 8
    lw, lh = int(abs(dx)) + 2 * pad, int(abs(dy)) + 2 * pad
    im = Image.new("RGBA", (lw, lh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ox, oy = (pad if dx >= 0 else lw - pad), (pad if dy >= 0 else lh - pad)
    ex, ey = ox + dx, oy + dy
    ang = math.atan2(dy, dx)
    bx, by = ex - tete * 0.85 * math.cos(ang), ey - tete * 0.85 * math.sin(ang)
    d.line([(ox, oy), (bx, by)], fill=(224, 49, 49, 255), width=ep)
    d.polygon([(ex, ey),
               (bx - tete * 0.42 * math.sin(ang), by + tete * 0.42 * math.cos(ang)),
               (bx + tete * 0.42 * math.sin(ang), by - tete * 0.42 * math.cos(ang))],
              fill=(224, 49, 49, 255))
    return im, (ox, oy)


def png_cercle(r, k):
    """Anneau blanc. Ancrage = le centre."""
    rr, ep = int(r * k), max(4, int(5 * min(k, 1.6)))
    im = Image.new("RGBA", (2 * rr + 2 * ep, 2 * rr + 2 * ep), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse([ep, ep, 2 * rr + ep, 2 * rr + ep], outline=(255, 255, 255, 240), width=ep)
    return im, (rr + ep, rr + ep)


def png_replay():
    pol = _police(44)
    tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    l, t, r, b = tmp.textbbox((0, 0), "REPLAY", font=pol)
    lw, lh = (r - l) + 56, (b - t) + 26
    im = Image.new("RGBA", (lw, lh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, lw - 1, lh - 1], 6, fill=(224, 49, 49, 240))
    d.text((28 - l, 13 - t), "REPLAY", font=pol, fill="white")
    return im, (lw / 2, 0)


# ---------------------------------------------------------------- habillage F360
def habillage_f360(cl, i, score, legende, montrer_legende, montrer_score):
    """Habillage F360 en coordonnées de sortie.

    Les bandeaux noirs cachent l'action : ils n'apparaissent QUE quand l'information
    change (nouvelle légende, nouveau score), pendant 2,2 s, puis repartent.
    Ce qui masque LaLiga en permanence, c'est le flou, pas ces bandeaux.
    Le mot F360 reste, mais sans cache : texte blanc avec ombre portée.
    """
    boite = "box=1:boxcolor=black:boxborderw=%d"
    b = lambda r: "x=%d:y=%d:w=%d:h=%d" % r
    f = []
    if montrer_legende and legende:
        fl = os.path.join(cl, "t%02d_l.txt" % i); ecrire(fl, legende)
        quand = ":enable='lt(t,2.2)'"
        f += ["drawbox=%s:color=black:t=fill%s" % (b((0, 780, 1920, 300)), quand),
              "drawbox=%s:color=white:t=fill%s" % (b((150, 780, 16, 300)), quand),
              "drawtext=fontfile='%s':textfile='%s':x=210:y=858:fontsize=69:fontcolor=white:%s%s"
              % (FONT, os.path.basename(fl), boite % 39, quand)]
    if montrer_score:
        fs = os.path.join(cl, "t%02d_s.txt" % i); ecrire(fs, ("BAR  %s  CEL" % score) if score else "LIGA")
        quand = ":enable='lt(t,2.2)'"
        f += ["drawbox=%s:color=black:t=fill%s" % (b((0, 0, 369, 216)), quand),
              "drawtext=fontfile='%s':textfile='%s':x=42:y=87:fontsize=48:fontcolor=white:%s%s"
              % (FONT, os.path.basename(fs), boite % 42, quand)]
    f.append("drawtext=fontfile='%s':text='F360':x=1700:y=60:fontsize=66:fontcolor=white"
             ":shadowcolor=black@0.85:shadowx=4:shadowy=4" % FONT)
    return f


def masques_laliga(c):
    """Les éléments LaLiga encore visibles après le zoom, FLOUTÉS à leur place exacte
    (le cache noir se voyait trop ; le flou est la méthode des chaînes d'édits)."""
    zones = [c.boite(LALIGA[n]) for n in ("bande", "score", "logo")] + [c.boite(HASHTAG)]
    return [z for z in zones if z]


def chaine_flou(entree, zones, sortie):
    """[entree] -> floute chaque zone -> [sortie]. Rend un bout de filter_complex."""
    bouts, cour = [], entree
    for k, (x, y, w, h) in enumerate(zones):
        a, b, f = "%s_m%d" % (entree, k), "%s_n%d" % (entree, k), "%s_f%d" % (entree, k)
        suiv = sortie if k == len(zones) - 1 else "%s_s%d" % (entree, k)
        bouts.append("[%s]split[%s][%s]" % (cour, a, b))
        r = max(2, min(24, min(w, h) // 8))      # rayon limité : boxblur refuse > taille/4 en chroma
        bouts.append("[%s]crop=%d:%d:%d:%d,boxblur=%d:2[%s]" % (b, w, h, x, y, r, f))
        bouts.append("[%s][%s]overlay=%d:%d[%s]" % (a, f, x, y, suiv))
        cour = suiv
    if not zones:
        bouts.append("[%s]null[%s]" % (entree, sortie))
    return ";".join(bouts)


# ---------------------------------------------------------------- un plan

def annotations(cl, i, p, c, dur):
    """Prépare les PNG d'annotation et renvoie (entrées ffmpeg, filtres overlay)."""
    entrees, etapes = [], []
    for j, a in enumerate(p.get("annot", [])):
        t = a["t"]
        if t == "nom":
            im, anc = png_etiquette(a["texte"], c.k)
            d0 = c.pt(a["tete"]); d1 = c.pt(a.get("tete_fin", a["tete"]))
            x0, y0 = d0[0] - anc[0], d0[1] - anc[1]
            x1, y1 = d1[0] - anc[0], d1[1] - anc[1]
        elif t == "fleche":
            de, a2 = c.pt(a["de"]), c.pt(a["a"])
            im, anc = png_fleche(a2[0] - de[0], a2[1] - de[1], c.k)
            x0 = x1 = de[0] - anc[0]; y0 = y1 = de[1] - anc[1]
        elif t == "cercle":
            im, anc = png_cercle(a.get("r", 70), c.k)
            d0 = c.pt(a["c"]); d1 = c.pt(a.get("c_fin", a["c"]))
            x0, y0 = d0[0] - anc[0], d0[1] - anc[1]
            x1, y1 = d1[0] - anc[0], d1[1] - anc[1]
        elif t == "replay":
            im, anc = png_replay()
            x0 = x1 = W / 2 - anc[0]; y0 = y1 = 250
        else:
            continue
        nom_png = "a%02d_%d.png" % (i, j)
        im.save(os.path.join(cl, nom_png))
        entrees += ["-i", nom_png]
        ex = ("%.1f" % x0) if abs(x1 - x0) < 1 else "%.1f+(%.1f)*t/%.3f" % (x0, x1 - x0, dur)
        ey = ("%.1f" % y0) if abs(y1 - y0) < 1 else "%.1f+(%.1f)*t/%.3f" % (y0, y1 - y0, dur)
        en = ""
        if "t0" in a or "t1" in a:
            en = ":enable='between(t,%.2f,%.2f)'" % (a.get("t0", 0.0), a.get("t1", dur))
        etapes.append((ex, ey, en))
    return entrees, etapes


def monter_plan(cl, i, p, dur, src, montrer_legende, montrer_score):
    out = "c%02d.mp4" % i
    if p.get("src") is None:
        f1 = os.path.join(cl, "fin1.txt"); ecrire(f1, "F360")
        f2 = os.path.join(cl, "fin2.txt"); ecrire(f2, "LE FOOTBALL SOUS TOUS LES ANGLES")
        vf = ("drawtext=fontfile='%s':textfile='%s':x=(w-tw)/2:y=430:fontsize=150:fontcolor=white,"
              "drawtext=fontfile='%s':textfile='%s':x=(w-tw)/2:y=620:fontsize=40:fontcolor=white@0.8"
              % (FONT, os.path.basename(f1), FONT, os.path.basename(f2)))
        return ["ffmpeg", "-v", "error", "-y", "-f", "lavfi",
                "-i", "color=c=black:s=1920x1080:r=50:d=%s" % dur, "-vf", vf,
                "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", out]

    c = Cadre(p.get("zoom"))
    sp = float(p.get("vitesse", 1.0))
    entrees, etapes = annotations(cl, i, p, c, dur)

    fc = "[0:v]%s,setpts=%.6f*PTS,scale=%d:%d:flags=lanczos[z]" % (c.crop, 1.0 / sp, W, H)
    fc += ";" + chaine_flou("z", masques_laliga(c), "fl")
    fc += ";[fl]" + ",".join(habillage_f360(cl, i, p.get("score", ""), p.get("legende", ""), montrer_legende, montrer_score)) + "[v0]"
    for j, (ex, ey, en) in enumerate(etapes):
        fc += ";[v%d][%d:v]overlay=x=%s:y=%s%s[v%d]" % (j, j + 1, ex, ey, en, j + 1)

    return ["ffmpeg", "-v", "error", "-y", "-ss", str(p["src"]), "-t", str(round(dur * sp + 0.2, 3)),
            "-i", os.path.abspath(src), "-an"] + entrees + [
            "-filter_complex", fc, "-map", "[v%d]" % len(etapes),
            "-t", str(dur), "-c:v", "libx264", "-preset", "medium", "-crf", "18",
            "-pix_fmt", "yuv420p", "-r", "50", out]


MAX_PLAN = 4.0          # règle des chaînes d'édits : jamais plus de 4 s sur un même plan


def decouper(plans):
    """Aucun extrait TV ne reste à l'écran plus de MAX_PLAN secondes :
    au-delà, on le coupe et on change le cadrage à chaque morceau."""
    debut, sortie = 0.0, []
    for p in plans:
        dur = round(p["fin"] - debut, 3); debut = p["fin"]
        if dur <= 0:
            continue
        if p.get("src") is None or dur <= MAX_PLAN:
            sortie.append((p, dur)); continue
        n = int(math.ceil(dur / MAX_PLAN)); d = round(dur / n, 3)
        sp = float(p.get("vitesse", 1.0))
        for k in range(n):
            q = dict(p); q["src"] = round(p["src"] + d * sp * k, 3)
            if q.get("zoom"):
                cx, cy, f = q["zoom"]
                q["zoom"] = [cx + (70 if k % 2 == 0 else -70), cy, round(f + 0.06 * k, 2)]
            if k:
                q.pop("annot", None)
            sortie.append((q, d))
    return sortie


def main(chemin_plan):
    plan = json.load(open(chemin_plan, encoding="utf-8"))
    src, voix, sortie = plan["source"], plan["voix"], plan["sortie"]
    cl = os.path.join(os.path.dirname(os.path.abspath(chemin_plan)), "_clips")
    os.makedirs(cl, exist_ok=True)

    morceaux = decouper(plan["plans"])
    sans_zoom, leg_prec, sc_prec = [], None, None
    for i, (p, dur) in enumerate(morceaux):
        leg, sc = p.get("legende", ""), p.get("score", "")
        montrer_legende = bool(leg) and leg != leg_prec
        montrer_score = sc != sc_prec
        leg_prec, sc_prec = leg, sc
        if p.get("src") is not None and not p.get("zoom"):
            sans_zoom.append(i)
        r = subprocess.run(monter_plan(cl, i, p, dur, src, montrer_legende, montrer_score), capture_output=True, text=True, cwd=cl)
        if r.returncode:
            print("ECHEC plan %02d\n%s" % (i, r.stderr[-900:])); sys.exit(1)
        print("plan %02d  %5.2fs  %-34s %s" % (i, dur, p.get("legende", ""),
              ("zoom x%.2f" % (1280.0 / Cadre(p["zoom"]).cw)) if p.get("zoom") else ""))

    ecrire(os.path.join(cl, "liste.txt"), "".join("file 'c%02d.mp4'\n" % i for i in range(len(morceaux))))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0",
                    "-i", "liste.txt", "-c", "copy", "muet.mp4"], cwd=cl, check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(cl, "muet.mp4"),
                    "-i", os.path.abspath(voix), "-map", "0:v", "-map", "1:a",
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
                    os.path.abspath(sortie)], check=True)
    print("\nmonté : %s" % sortie)
    if sans_zoom:
        print("ATTENTION — plans TV sans recadrage (règle formats/football.md) : %s"
              % ", ".join("%02d" % i for i in sans_zoom))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__); sys.exit(1)
    main(sys.argv[1])
