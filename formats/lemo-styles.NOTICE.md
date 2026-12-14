# Attribution — formats/lemo-styles.json

`formats/lemo-styles.json` est dérivé des fichiers `styles/*/style.json` de la bibliothèque
Lemo-Opuscar (slug, numéro, nom anglais, famille, titre du film de démo).

## Pourquoi on a le droit
D'après `REUSE.toml` de la bibliothèque, vérifié le 2026-12-07 :

- règle 1, `path = "**"` → **MIT** : tout ce qu'aucune règle suivante ne nomme, donc le code,
  les données et la configuration — **y compris les `style.json`** ;
- règle 2, `path = ["**.md", …]` → **CC BY-NC 4.0** : tous les fichiers Markdown, donc les
  `STYLE.md`, `AGENTS.md`, `DIRECTOR.md` et les guides ;
- règles 3 et 3b → **CC BY 4.0** : sous-titres, affiches et images des films de démo.

Les `style.json` ne correspondent à aucun motif des règles 2, 3 et 3b. La règle 1 s'applique :
ces données sont sous MIT, et MIT n'exige que la mention ci-dessous.

## Mention requise (MIT)

    Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab
    https://github.com/lemomo-ai/lemo-opuscar

Pour deux styles contribués de l'extérieur, la mention s'ajoute (règle 4, également MIT) :

- `memphis-diorama` — Copyright (c) 2026 EianLu et Lemomo (LemoLab)
- `crayon-world` — Copyright (c) 2026 2nd1st et Lemomo (LemoLab)

Texte complet de la licence MIT : `LICENSES/MIT.txt` dans la bibliothèque.

## ⛔ Ce qu'on ne copie jamais
Aucun fichier `.md` de la bibliothèque n'entre dans ce dépôt, sous aucune forme, même adaptée :
`STYLE.md`, `AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `MY-STYLES.md`, les guides, les `DEMO.md`.
Ils sont en **CC BY-NC 4.0**, et leur `LICENSE` interdit de les mettre « into a product or service
run for commercial advantage, paid or not » sans licence commerciale.

Les **noms** des styles sont des faits et peuvent être cités. Leur **description** ne peut pas.

### Les champs `bon` et `eviter` de `lemo-styles.json`
Ils disent, pour chaque style, ce qu'il raconte bien et ce qu'il rate. Ils ont été écrits ici,
en français, après lecture des `STYLE.md` — usage personnel, donc permis par la CC BY-NC.
Ce sont des **constats d'usage**, pas une traduction : aucune phrase n'est reprise, aucune
section n'est reproduite, et le texte source reste dans la bibliothèque. Si ce site devient
payant un jour, ces deux lignes sont à nous et n'obligent à rien de plus ; ce qui resterait à
régler, c'est le **rendu** par la bibliothèque, pas ce catalogue.

Voir `docs/architecture-rendu.md` § 7 pour ce que ça implique sur la publication.

## Affiches des films de démo (CC BY 4.0)

`styleboard/img/<slug>_0.jpg` et `styles/<slug>/poster.jpg` relèvent de la règle 3 du `REUSE.toml` : **CC BY 4.0**, donc
affichables, y compris plus tard dans un service payant, tant que la mention est faite.
Elles ne sont ni dans le dépôt ni sur une machine : servies par jsDelivr depuis le dépôt public
de la bibliothèque, figées sur le commit `439b98af`. Même URL en local et en ligne.

Mention générale : Copyright (c) 2026 Lemomo (LemoLab) — CC BY 4.0.

Affiches contenant des éléments de tiers, à créditer en plus (règles 3b du `REUSE.toml`,
relevées le 2026-12-07) :

- `caption-news` — 2026 Lemomo (LemoLab) ; Altena TV (A-TV) ; Phonon.b ; Martin J. Calabrese ; Midsummer Bees ; vastateparksstaff (Virginia State Parks) — CC-BY-4.0 AND CC-BY-3.0 AND CC-BY-2.0 AND LicenseRef-PublicDomain
- `telestrator` — 2026 Lemomo (LemoLab) ; beIN SPORTS Türkiye ; Thomas Rodenbücher — CC-BY-4.0 AND CC-BY-3.0 AND CC-BY-2.0 AND CC0-1.0
- `briefing-board` — 2026 Lemomo (LemoLab) ; BAW – Bundesanstalt für Wasserbau ; Russ ("Bear mountain bridge west II") — CC-BY-4.0 AND CC-BY-2.0 AND CC0-1.0 AND LicenseRef-PublicDomain
- `city-symphony` — 2026 Lemomo (LemoLab) ; Scott Herder ; David Schwab ; Longfellow Films ; Joe Cavallini ; 350.org ; Branded Cities ; Steven Kelley ; Jason Eppink ; Sunny Ripert — CC-BY-4.0 AND CC-BY-3.0 AND CC-BY-2.0 AND LicenseRef-PublicDomain
- `map-explainer` — 2026 Lemomo (LemoLab) ; EOX IT Services GmbH (Sentinel-2 cloudless 2016, https://s2maps.eu) ; Contains modified Copernicus Sentinel data (2016, 2017) ; OpenStreetMap contributors (shipping lanes) ; Mapzen / Tilezen terrain tiles (AWS Open Data) — CC-BY-4.0 AND LicenseRef-PublicDomain
- `white-model` — 2026 Lemomo (LemoLab) ; 3DGI and the 3D geoinformation research group, TU Delft (3DBAG) — CC-BY-4.0 AND CC0-1.0
- `teardown` — 2026 Lemomo (LemoLab) ; foostan (Corne keyboard, github.com/foostan/crkbd) — CC-BY-4.0
- `data-physical` — 2026 Lemomo (LemoLab) ; IRENA (2026), processed by Our World in Data — CC-BY-4.0 AND CC0-1.0
- `flow-field` — 2026 Lemomo (LemoLab) ; China Meteorological Administration (best track), distributed by NOAA NCEI in IBTrACS v04r01 — CC-BY-4.0 AND LicenseRef-IBTrACS AND LicenseRef-PublicDomain AND CC0-1.0
- `newsreel` — 2026 Lemomo (LemoLab) — CC-BY-4.0 AND LicenseRef-PublicDomain
- `kino-montage` — 2026 Lemomo (LemoLab) — CC-BY-4.0 AND LicenseRef-PublicDomain AND CC0-1.0
- `microscope` — 2026 Lemomo (LemoLab) — CC-BY-4.0 AND CC0-1.0
- `living-screencast` — 2026 Lemomo (LemoLab) ; Anthropic (Clawd; the Claude app interface, Claude and Claude Code) — CC-BY-4.0 AND LicenseRef-Clawd AND LicenseRef-ThirdPartyMarks
- `memphis-diorama` — 2026 EianLu ; 2026 Lemomo (LemoLab) — CC-BY-4.0
- `crayon-world` — 2026 2nd1st ; 2026 Lemomo (LemoLab) — CC-BY-4.0
