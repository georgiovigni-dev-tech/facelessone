"""Calage du script exact sur la voix : phrases (début, fin) et mots (instants) pour la scène.
Entrées : SCRIPT.md (section « ## Script », une phrase par ligne) + mots.json (Whisper, mots horodatés).
Sortie  : build/timeline.json   usage : python -I tools/cale.py projets/<dossier>"""
import json, re, unicodedata, difflib, pathlib
import sys
D = pathlib.Path(sys.argv[1])
txt = (D / 'SCRIPT.md').read_text(encoding='utf-8')
lignes = [l.strip() for l in txt.split('## Script', 1)[1].split('##', 1)[0].splitlines() if l.strip()]
W = json.load(open(D / 'mots.json', encoding='utf-8'))['mots']
norm = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode())
# mots du script (avec leur phrase)
S = [(i, m) for i, l in enumerate(lignes) for m in l.split()]
# découpage aux apostrophes et traits d'union (« l'alternance » = « l » + « alternance ») pour comparer finement
morceaux = lambda s: [norm(x) for x in re.split(r"[’'\-]", s) if norm(x)]
A = [(k, x) for k, (_, m) in enumerate(S) for x in morceaux(m)]
B = [(j, x) for j, w in enumerate(W) for x in morceaux(w['m'])]
t = [None] * len(S)
for blk in difflib.SequenceMatcher(None, [x for _, x in A], [x for _, x in B], autojunk=False).get_matching_blocks():
    for q in range(blk.size):
        k, j = A[blk.a + q][0], B[blk.b + q][0]
        t[k] = (min(t[k][0], W[j]['a']), max(t[k][1], W[j]['b'])) if t[k] else (W[j]['a'], W[j]['b'])
# mots non retrouvés : interpolation entre voisins connus
connus = [k for k in range(len(S)) if t[k]]
for k in range(len(S)):
    if t[k]: continue
    p = max([c for c in connus if c < k], default=None); n = min([c for c in connus if c > k], default=None)
    if p is None: t[k] = (t[n][0], t[n][0])
    elif n is None: t[k] = (t[p][1], t[p][1])
    else: f = (k - p) / (n - p); x = t[p][1] + f * (t[n][0] - t[p][1]); t[k] = (round(x, 2), round(x, 2))
mots = [{'p': i, 'm': m, 'a': t[k][0], 'b': t[k][1]} for k, (i, m) in enumerate(S)]
phrases = []
for i, l in enumerate(lignes):
    ks = [x for x in mots if x['p'] == i]; phrases.append({'i': i, 'texte': l, 'a': ks[0]['a'], 'b': ks[-1]['b']})
trouves = len(connus) / len(S)
(D / 'build').mkdir(exist_ok=True)
json.dump({'phrases': phrases, 'mots': mots, 'fin': W[-1]['b']}, open(D / 'build' / 'timeline.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(f'{len(lignes)} phrases, {len(S)} mots, {trouves:.0%} retrouvés dans la voix ; fin de la voix {W[-1]["b"]} s')
for p in phrases: print(f"{p['i']:2d} {p['a']:6.2f}-{p['b']:6.2f}  {p['texte'][:60]}")
