"""
Donne une ALLURE (couleurs, polices, matière) à chaque style de la bibliothèque, pour que le moteur
commun (faceless/kit/moteur-motion.js) sache le jouer avec n'importe quel format.

Les couleurs viennent de la vraie image de démonstration du style ; la police, la matière et la façon
d'écrire viennent des règles REGLES (par mots du slug) puis de FAMILLES. Rien n'est écrit à la main
style par style : un style ajouté au catalogue reçoit la sienne en relançant ce script.

    uv run --no-project --with pillow --with numpy python tools/allures_styles.py [dossier_cache]

Sortie : formats/styles-allures.json  { slug: { base, fond, encre, accent, second, doux, titre, corps, motif… } }
"""
import colorsys, io, json, os, re, sys, urllib.request
import numpy as np
from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RACINE, 'node_modules', '.cache', 'styles')
os.makedirs(CACHE, exist_ok=True)

MONO = dict(titre=['space-mono', 700], corps=['space-mono', 400], rayon=0, trait=4)
MAIN = dict(titre=['patrick-hand', 400], corps=['patrick-hand', 400], rayon=22, trait=7, grand=1.15, entree='main')
SERIF = dict(titre=['playfair-display', 800], corps=['source-serif-4', 400], rayon=4, trait=4)
AFFICHE = dict(titre=['archivo-black', 400], corps=['archivo', 600], rayon=8, trait=9)
SUISSE = dict(titre=['inter', 900], corps=['inter', 500], rayon=0, trait=10, serre=-.045)
TECH = dict(titre=['space-grotesk', 700], corps=['space-grotesk', 400], rayon=14, trait=5)
NET = dict(titre=['manrope', 800], corps=['manrope', 500], rayon=34, trait=6)
ROND = dict(titre=['fredoka', 600], corps=['fredoka', 400], rayon=44, trait=9)
CONDENSE = dict(titre=['oswald', 700], corps=['inter', 500], rayon=0, trait=8, capitales=True, serre=0)
COMIC = dict(titre=['bangers', 400], corps=['comic-neue', 700], rayon=14, trait=10, serre=.01, grand=1.08)

# La première règle dont un mot est dans le slug gagne.
REGLES = [
    (r'ascii|crt|cli-|command-k|code-diff|commit', {**MONO, 'motif': 'lignes', 'entree': 'machine'}),
    (r'pixel|microgame|hd-2d|one-bit', {**MONO, 'titre': ['press-start-2p', 400], 'corps': ['vt323', 400], 'motif': 'trame', 'serre': 0, 'grand': 1}),
    (r'neon|firefly|hologram|glitch', {**TECH, 'titre': ['outfit', 800], 'corps': ['outfit', 400], 'motif': 'neon', 'lueur': True, 'rayon': 40}),
    (r'chalk', {**MAIN, 'motif': 'craie'}),
    (r'whiteboard|marker|sketch|doodle|stick|one-line|crayon|pencil|ipad|hand-drawn|mindset|thought-experiment', {**MAIN, 'motif': 'uni'}),
    (r'blueprint|plotter|circuit|engineering|structural|isometric-cloud|algorithm|topology|compute-node', {**TECH, 'rayon': 0, 'motif': 'quadrillage'}),
    (r'art-deco', {**SERIF, 'titre': ['cinzel', 800], 'corps': ['cormorant-garamond', 500], 'motif': 'filets', 'capitales': True, 'serre': .02}),
    (r'gilded|heraldry|parchment|ancient|temple|siege|noir|mystery|crimson', {**SERIF, 'titre': ['cinzel', 800], 'motif': 'grain', 'serre': 0}),
    (r'ink-wash|ukiyoe|lantern|papercut|shadow-puppet|stained|woodcut|engraving|essay|quote|serif|editorial|book|picture', {**SERIF, 'motif': 'grain'}),
    (r'comic|manga|pop-art|toon|anime|hose|satire|memphis', {**COMIC, 'motif': 'points'}),
    (r'halftone|risograph|silkscreen|collage|printed', {**AFFICHE, 'motif': 'trame'}),
    (r'swiss|bauhaus|kinetic|percussion|text-flash|poster|typography', {**SUISSE, 'motif': 'grille'}),
    (r'map|atlas|globe|geopolit|geograph|territor|war|battle|naval|flotilla|radar|satellite|border|topographic|cartography|toande|survey', {**CONDENSE, 'motif': 'relief'}),
    (r'news|caption|documentary|evidence|investigat|dossier|briefing|countdown|spy|heist|kino|crime|flight|xray|thermal|telestrator', {**CONDENSE, 'motif': 'uni'}),
    (r'black-hole|space|cosmos|planet|orbit|aerospace|wavefield|flow-field|oscilloscope', {**TECH, 'motif': 'etoiles'}),
    (r'silent|scratch|vintage|archive|symphony|double-exposure', {**SERIF, 'motif': 'filets'}),
    (r'brick-toy|lowpoly|popup|storybook|blob|pastel|toy|game-show|explainer|flat', {**ROND, 'motif': 'cercle'}),
]
FAMILLES = {
    'Instruments et preuves': {**CONDENSE, 'motif': 'uni'}, 'Graphisme et typographie': {**SUISSE, 'motif': 'grille'},
    'Pellicule et vidéo': {**SERIF, 'motif': 'filets'}, 'Schémas au trait': {**TECH, 'rayon': 0, 'motif': 'quadrillage'},
    '3D et miniatures': {**ROND, 'motif': 'cercle'}, 'Montage et documentaire': {**CONDENSE, 'motif': 'uni'},
    'Dessins animés': {**COMIC, 'motif': 'points'}, 'Croquis et tableau': {**MAIN, 'motif': 'uni'},
    'Lumière et lignes': {**TECH, 'motif': 'halo'}, 'Peinture et illustration': {**SERIF, 'motif': 'grain'},
    'Écrans et interfaces': {**NET, 'motif': 'halo'}, 'Données et cartes': {**SUISSE, 'motif': 'grille'},
    'Impression et gravure': {**AFFICHE, 'motif': 'trame'}, 'Jeux vidéo': {**ROND, 'motif': 'points'},
    'Arts traditionnels': {**SERIF, 'motif': 'grain'}, 'Produits et applications': {**NET, 'motif': 'halo'},
    'Formats courts et défis': {**AFFICHE, 'motif': 'points'}, 'IA et technologie': {**TECH, 'motif': 'halo'},
    'Enquêtes et mystères': {**CONDENSE, 'motif': 'uni'}, 'Argent, cartes et histoire': {**CONDENSE, 'motif': 'relief'},
    'Sciences et coupes 3D': {**TECH, 'motif': 'halo'}, 'Idées et état d\'esprit': {**SERIF, 'motif': 'grain'},
    'Art et graphisme': {**AFFICHE, 'motif': 'uni'},
}

# La main qui dessine (faceless/kit/manieres.js) : d'abord les mots du slug, puis la famille.
MANIERES = [
    (r'chalk', 'craie'), (r'marker', 'feutre'), (r'pixel|hd-2d|microgame|one-bit', 'pixel'), (r'neon|firefly|oscilloscope|wavefield|flow-field|bioluminescent', 'neon'),
    (r'hologram|glitch|xray|radar|ascii|lidar|thermal|crt', 'hologramme'), (r'watercolor|ink-wash|impasto|urban-sketch|parchment', 'aquarelle'),
    (r'engraving|woodcut|vintage-collage|gilded|art-deco|heraldry|ink-and-crimson', 'gravure'), (r'paper|popup|lantern|stained|collage|storybook', 'decoupe'),
    (r'shadow-puppet|silhouette|spy-titles|kino', 'silhouette'), (r'pencil|crayon|structural-load', 'crayon'),
    (r'whiteboard|marker|sketch|doodle|stick|one-line|ipad|hand-drawn|minimal-ink|mindset|thought-experiment', 'feutre'),
    (r'comic|manga|pop-art|toon|anime|hose|satire|memphis|game-show', 'comic'), (r'halftone|risograph|silkscreen|printed|dossier', 'trame'),
    (r'glass|frosted|spatial', 'verre'), (r'blueprint|plotter|circuit|engineering|instruction|hardcore|precise|teardown|exploded|algorithm|topology|assembly', 'plan'),
    (r'brick|lowpoly|diorama|white-model|data-physical|blob|domino|tilt-shift|monument|temple|isometric|iso-|3d-anatomy|tissue|scale|marble|gear', 'relief'),
    (r'silent|scratch|newsreel|backrooms|symphony|double-exposure|archive|film|vintage', 'pellicule'),
    (r'swiss|bauhaus|pictogram|flat|pastel|infographic|transit|metro|vector|midcentury|atlas|percussion|kinetic|typography', 'aplat'),
    (r'keynote|saas|app|phone|laptop|mobile|screencast|desktop|command|chat|thread|wrapped|spreadsheet|dashboard|launch', 'ecran'),
]
MANIERE_FAMILLE = {
    'Instruments et preuves': 'instrument', 'Graphisme et typographie': 'aplat', 'Pellicule et vidéo': 'pellicule', 'Schémas au trait': 'plan', '3D et miniatures': 'relief',
    'Montage et documentaire': 'instrument', 'Dessins animés': 'comic', 'Croquis et tableau': 'feutre', 'Lumière et lignes': 'neon', 'Peinture et illustration': 'aquarelle',
    'Écrans et interfaces': 'ecran', 'Données et cartes': 'aplat', 'Impression et gravure': 'trame', 'Jeux vidéo': 'relief', 'Arts traditionnels': 'decoupe',
    'Produits et applications': 'ecran', 'Formats courts et défis': 'aplat', 'IA et technologie': 'hologramme', 'Enquêtes et mystères': 'instrument',
    'Argent, cartes et histoire': 'aplat', 'Sciences et coupes 3D': 'relief', "Idées et état d'esprit": 'feutre', 'Art et graphisme': 'aplat',
}

lum = lambda c: sum(k * (x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4) for k, x in zip((.2126, .7152, .0722), [v / 255 for v in c]))
def contraste(a, b):
    x, y = sorted((lum(a), lum(b)))
    return (y + .05) / (x + .05)
hexa = lambda c: '#%02x%02x%02x' % tuple(int(max(0, min(255, round(v)))) for v in c)
melange = lambda a, b, k: tuple(x + (y - x) * k for x, y in zip(a, b))
def tsl(c): return colorsys.rgb_to_hls(*[v / 255 for v in c])
def rvb(h, l, s): return tuple(v * 255 for v in colorsys.hls_to_rgb(h % 1, max(0, min(1, l)), max(0, min(1, s))))
def lisible(c, fond, mini):
    """Pousse la clarté d'une couleur, sans changer sa teinte, jusqu'à ce qu'elle se lise sur le fond."""
    h, l, s = tsl(c); pas = .02 if lum(fond) < .2 else -.02
    for _ in range(50):
        if contraste(rvb(h, l, s), fond) >= mini: break
        l += pas
    return rvb(h, l, s)


def palette(im):
    im = im.convert('RGB').resize((192, 108))
    q = im.quantize(14, method=Image.Quantize.MEDIANCUT, kmeans=2)
    pal = np.array(q.getpalette()[:42]).reshape(-1, 3); a = np.array(q); n = a.size
    bord = np.concatenate([a[:14].ravel(), a[-14:].ravel(), a[:, :18].ravel(), a[:, -18:].ravel()])
    part = lambda i: .5 * (a == i).sum() / n + .5 * (bord == i).sum() / bord.size  # le fond touche les bords
    cs = [(tuple(map(int, pal[i])), part(i), (a == i).sum() / n) for i in range(len(pal)) if (a == i).any()]
    # Les teintes voisines du fond comptent ensemble (dégradés, grain).
    proche = lambda c, d: sum((x - y) ** 2 for x, y in zip(c, d)) < 42 ** 2
    fond = max(cs, key=lambda c: sum(d[1] for d in cs if proche(c[0], d[0])))[0]
    h, l, s = tsl(fond)
    if .30 < l < .74: fond = rvb(h, l * .42 if l < .55 else .88, s * (.9 if l < .55 else .7))  # un fond moyen ne porte ni texte clair ni texte foncé
    sombre = lum(fond) < .2
    encre = melange((255, 255, 255), fond, .05) if sombre else melange((14, 14, 16), fond, .06)
    vive = lambda c: (lambda t: t[2] * (1 - abs(2 * t[1] - 1)))(tsl(c[0])) * (c[2] ** .22) * (.35 if proche(c[0], fond) else 1)
    tri = sorted(cs, key=vive, reverse=True); acc = tri[0][0]
    if tsl(acc)[2] < .16: accent = encre  # style en noir et blanc : il le reste
    else: accent = lisible(rvb(tsl(acc)[0], tsl(acc)[1], max(.5, tsl(acc)[2])), fond, 4.2)
    ecart = lambda c: min(abs(tsl(c)[0] - tsl(acc)[0]), 1 - abs(tsl(c)[0] - tsl(acc)[0]))
    autre = next((c[0] for c in tri[1:] if tsl(c[0])[2] > .2 and ecart(c[0]) > .09), None)
    second = lisible(autre, fond, 3.6) if autre else melange(encre, fond, .38)
    return dict(fond=hexa(fond), encre=hexa(encre), accent=hexa(accent), second=hexa(second), doux=hexa(melange(fond, encre, .13 if sombre else .09)))


def main():
    src = open(os.path.join(RACINE, 'src/lib/styles-lemo.ts'), encoding='utf8').read()
    commit = re.search(r'COMMIT_LEMO = "(\w+)"', src)[1]; base_e = re.search(r'BASE_EXPLAINER = "([^"]+)"', src)[1]
    sortie, rates = {}, []
    for fichier, url in (('lemo-styles.json', f'https://cdn.jsdelivr.net/gh/lemomo-ai/lemo-opuscar@{commit}/styleboard/img/%s_0.jpg'), ('explainer-styles.json', base_e + '/%s.webp')):
        for slug, st in json.load(open(os.path.join(RACINE, 'formats', fichier), encoding='utf8')).items():
            p = os.path.join(CACHE, slug + '.img')
            try:
                if not os.path.exists(p):
                    req = urllib.request.Request(url % slug, headers={'User-Agent': 'Mozilla/5.0'})
                    open(p, 'wb').write(urllib.request.urlopen(req, timeout=40).read())
                pal = palette(Image.open(p))
            except Exception as e:
                rates.append(f'{slug}: {e}'); continue
            r = next((d for m, d in REGLES if re.search(m, slug)), None) or FAMILLES[st['famille']]
            d = {'base': 'papier', **pal, **r, 'maniere': next((n for m, n in MANIERES if re.search(m, slug)), None) or MANIERE_FAMILLE[st['famille']]}
            if lum([int(d['accent'][i:i + 2], 16) for i in (1, 3, 5)]) > .35 and lum([int(d['fond'][i:i + 2], 16) for i in (1, 3, 5)]) > .5: d['surAccent'] = d['encre']
            if d['motif'] == 'neon' and d['fond'] > '#888888': d['motif'] = 'halo'; d.pop('lueur', None)
            if d['maniere'] == 'neon' and lum([int(d['fond'][i:i + 2], 16) for i in (1, 3, 5)]) > .3: d['maniere'] = 'aplat'  # la lumière ne se voit pas sur du clair
            sortie[slug] = d
    with open(os.path.join(RACINE, 'formats/styles-allures.json'), 'w', encoding='utf8', newline='\n') as f:
        f.write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in sortie.items()) + '\n}\n')
    print(len(sortie), 'allures écrites ;', len(rates), 'échec(s)', *rates[:8], sep='\n')


main()
