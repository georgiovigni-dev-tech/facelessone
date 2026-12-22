# MontageCl : vidéos verticales animées par code

## ⭐ Reprise du projet (chaîne YouTube « Docs Et Faits »)
- État actuel, décisions et prochaine étape : mémoire `etat-du-projet` (point de reprise), puis `yout/ANALYSE_CHAINES.md`,
  `yout/VIDEOS.md`, `yout/PLAN.md`.
- Direction au 2026-11-23 : **Shorts 3D simples en vue en coupe** (façon Zack D. Films), faits avec Three.js
  (modèle le plus abouti : `projets/turc-echecs/scene.html`). Titre vérifié sur YouTube par l utilisateur AVANT tout script.
- **TOUJOURS lancer le studio au début du travail** (l'utilisateur veut voir ce que je fais) : si http://localhost:4321 ne répond pas, `node tools/studio.js --no-open` en arrière-plan, puis `Start-Process http://localhost:4321`. Tenir projet.json à jour au fil des étapes.
- **DEUX CHAÎNES dans le studio** (`formats/chaines.json`, choix à l'ouverture) : « Docs Et Faits » (100 % 3D, références `yout/`) et « Football » = chaîne YouTube **F360** (Football 360, @ffootball360, créée le 2026-11-23 ; bannière et logos dans `foot/branding/`) (analyse FAITE et direction VALIDÉE le 2026-11-23 (`foot/ANALYSE_CHAINES.md` : voix française qui explique + montage nerveux, Shorts « Pourquoi [joueur]… ? » et analyses de matchs) ; bannière et photo de profil faites ; réglages à faire ; formats foot provisoires ; surtout VRAIES VIDÉOS fournies par l'utilisateur, 3D possible ; références `foot/lots/`, extraits des projets `foot/rushes/<dossier>/` ; règles `formats/football.md` + `foot-*.md`). Chaque projet.json a un champ `chaine` : ne jamais mélanger les règles des deux chaînes.
- **Studio (choix du format)** : `studio.bat` → http://localhost:4321 (Créer, Projets, Vidéos, Analyses par lot → `yout/lots/<id>/DEMANDE.md`, Règles). Chaque projet a `projets/<dossier>/projet.json`
  (format + réglages + étapes). Quand l'utilisateur dit « On travaille sur le projet X », lire ce fichier et
  `formats/<format>.md`, et n'appliquer QUE les règles de ce format. Formats : `formats/formats.json`.
- Prochaine étape : choisir un sujet dans `yout/VIDEOS.md` (section « PROCHAINS SUJETS » : « Pourquoi… » et chiffres surprenants).

Principe : l'audio du créateur est transcrit (Whisper local), les silences sont coupés,
puis une page web animée (`scene.html`) est calée mot par mot sur la voix, capturée image
par image (Playwright) et encodée avec FFmpeg. Aucune IA de génération vidéo.

## Structure
- `audio/` : enregistrements sources (mp3)
- `photos/` : images fournies par l'utilisateur (à intégrer dans les scènes)
- `projets/<nom>/scene.html` : l'animation d'une vidéo. Lit `build/timeline.js`,
  expose `window.render(t)` (état de la page au temps t, sans CSS animation) et `window.DUR`
- `projets/<nom>/build/` : généré (transcription JSON, `clean.wav`, `timeline.js`, images)
- `tools/prepare_audio.py` (Whisper + coupe des silences), `tools/render.js` (capture)
- `make_video.py` : pipeline complet. Résultat dans `sorties/<nom>.mp4`
- `projets/video2/scene.html` : **modèle à copier** (style néo-brutaliste crème/rouge inspiré de `video_reference/`).
  Contient une mascotte SVG (`mascot(pose, face)`), une bibliothèque de visuels `V` (chat, editor,
  browser, tests, keyboard, autonomy, cta...), un plan de montage `SC` calé sur les mots (`W(segment,mot)`)
  et des sous-titres automatiques, plus une bibliothèque de scènes 3D (voir ci-dessous). Pour une nouvelle vidéo : adapter `SC` et ajouter des visuels dans `V`.
  **Catalogue de visuels `V`** (options passées via `opts` de la scène) : chat, editor, noread, browser, sliders,
  proto, further, mission, agent, files, plan, tests, done, keyboard, autonomy, concepts, cta, et (appris de la
  2e référence) logo, stack, quotes, timeline, comment, transcript, site, bgpattern (plein écran), redfull (plein écran).
  **Poses mascotte** : idle, cheer, point, shrug, thumbs, think, type, phone, camera, money, clap, head (tête seule).
  **Options de scène** : `head:'TEXTE *ROUGE*|ligne2'` (gros titre), `capbox:true` (sous-titre en étiquette),
  `av:['pose','yeux/bouche',échelle]` (yeux : dot happy wide cool angry ; bouche : smile grin o flat smirk).
  Détail de ce qui a été appris de chaque référence : `video_reference/_analyse/analysees.md`.
- `projets/video1/scene.html` : première version (style sombre néon), gardée pour mémoire
- `video_reference/` : vidéos de référence du style visuel (ne pas copier le personnage de leur auteur)

## Visuels 3D (appris sur la vidéo Postiz, `projets/postiz/scene.html`)
Le modèle `projets/video2/scene.html` contient maintenant une bibliothèque 3D (CSS 3D, pilotée par `t`, aucune animation CSS).
- **Scènes 3D** (`V[x].s3:true`, placées à `top:520px`) : `chaos3d` (tuiles de réseaux qui flottent + horloge), `logo3d` (cube-logo qui tourne),
  `hub3d` / `api3d` (cube central + éléments en cercle qui s'allument sur les mots, générés par `mkHub`), `compose3d` (carte de post qui part
  vers les réseaux), `calendar3d` (calendrier -> barres de stats -> équipe), `ai3d` (puce IA, texte généré, image en couches/parallaxe),
  `stack3d` (couches isométriques éclatées + badge), `docker3d` (conteneur sur serveur + terminal), `stars3d` (étoile extrudée + compteur),
  `sub3d` (écran rouge, bouton ABONNE-TOI extrudé + cloche).
- **Outils** : `cub(w,h,d,{f,t,s,fi,...})` cuboïde ; `bb(w,h,html)` panneau ; `face(el,x,y,z,C,s)` panneau qui reste de face ;
  `cam(r,o,x,y,z,rx,ry,rz)` caméra ; `floor3`, `shd3` sol et ombre ; `PLAT` icônes de réseaux ; `T3` positionne un objet.
- **Options de scène** : `opts:{cy:-100,zoom:1.1}` (décalage vertical / zoom du monde), `opts.k:{mot:temps}` (temps des mots clés).
  `upd(r,u,o,t)` reçoit aussi `t` (temps absolu), donc on cale directement sur les mots avec `WT(segment,/regex/)` (cherche le mot par son texte,
  robuste aux fusions de tokens), ex. `const K={insta:WT(4,/^Instagram/)}`.
- **Pièges** : jamais d'`opacity<1`, `overflow` ou `filter` sur un parent d'objets 3D (aplatit la 3D) : cacher avec `display:none` ou `scale`.
  Les scènes non actives sont en `display:none` (rendu plus rapide). Un panneau qui tourne avec le monde se corrige avec `face()`.
  Pas d'étoile qui tourne à 360°/s (elle passe de profil) : un tour d'entrée puis un balancement.
- **Corrections Whisper** : renseigner `window.FIXES=[[segment,mot,'texte'],...]` avant le plan (ex. `[2,0,'Postiz']`). Les tokens qui commencent par
  `'`, `-` ou `.` sont fusionnés au mot précédent (`Abonne-toi`, `Next.js`).
- **Rendu** : ~1450 images en ~12 min sur ce PC. Contrôle rapide : `python -I make_video.py <nom> --test`.

## Format METR + musique (appliqué sur `projets/postiz/scene.html`)
- Pastille `#brand` en haut, titre `ttl:'fin|gras *rouge*'` par scène, sous-titre en pilule sombre avec mot courant en jaune,
  onde audio `#wave` en bas (`build/wave.js`), flou d'entrée de scène, mascotte réduite sur le côté, scènes 3D à `top:360px`.
- Audio : `tools/make_music.py` (lancé par `make_video.py` avec le Python du venv whisper) crée `music.wav` (lo-fi originale,
  libre de droits), `whoosh.wav` et `wave.js`. Le mixage final baisse la musique sous la voix et place un whoosh à chaque `window.CUTS`.
- Ne jamais utiliser les musiques personnelles du PC (droits d'auteur).

## Fonctionnement des vidéos de la chaîne
1. L'utilisateur envoie le lien d'un projet open source. Claude lit le projet et donne **toujours d'abord le script** (une phrase par ligne, fin = « Abonne-toi pour découvrir d'autres astuces tous les jours. ») et **le nom du fichier audio** à générer (ex. `postiz.mp3`).
2. L'utilisateur génère le son, le met dans `audio/` et donne le feu vert.
3. Claude monte (`python -I make_video.py <nom> audio/<nom>.mp3`), vérifie les images et livre `sorties/<nom>.mp4`.

## Règle : s'améliorer à chaque vidéo (demande de l'utilisateur)
- LE DÉFAUT, C'EST CE QUI EXISTE DÉJÀ : toute nouvelle vidéo part de `projets/video2/scene.html` (style,
  mascotte, sous-titres, visuels `V`). Les vidéos de référence ENRICHISSENT ce modèle (nouveaux visuels,
  poses, rythme, corrections) ; elles ne le remplacent pas et on ne refait pas le style à partir d'elles.
- AVANT chaque nouvelle vidéo : lister `video_reference/`, analyser les vidéos nouvelles ou pas encore
  notées dans `video_reference/_analyse/analysees.md` (planches de vignettes ffmpeg + images pleine taille),
  en tirer visuels, rythme, typographie, transitions, puis les ajouter au modèle avant de monter.
- APRÈS chaque vidéo : reporter ce qui a été appris dans le modèle `projets/video2/scene.html`
  (nouveaux visuels dans `V`, défauts corrigés) et dans ce fichier, puis noter les références analysées
  dans `analysees.md`. Objectif : chaque vidéo doit être meilleure que la précédente.

## Commandes
```bash
python -I make_video.py <nom> audio/<fichier>.mp3 --audio-only   # transcrire + nettoyer, affiche les segments [i]
python -I make_video.py <nom> --test                              # images de contrôle (projets/<nom>/build/test)
python -I make_video.py <nom> audio/<fichier>.mp3                 # vidéo finale
```

## Nouvelle vidéo
1. `--audio-only` pour obtenir les segments `[i] début-fin texte` et les mots horodatés.
2. Copier `projets/video1/scene.html` vers `projets/<nom>/scene.html`, adapter les actes aux
   indices de segments réels (`S[i]`) et aux mots clés (`words`). Vérifier les indices : une
   phrase coupée par Whisper donne deux segments.
3. `--test`, regarder les images, corriger, puis lancer la vidéo finale.

## Conventions
- Format 1080x1920, 30 fps. Toute animation est une fonction de `t` (pas de timers).
- Whisper : venv `~/whisper-env` (Python 3.11, openai-whisper). Variables `WHISPER_EXE`,
  `WHISPER_MODEL` (défaut `small`). Sous Windows, `PYTHONUTF8=1` (déjà géré par le script).
- Si Whisper échoue sur le checksum du modèle : supprimer `~/.cache/whisper/small.pt` et relancer.
- Playwright : le script utilise le Chromium déjà installé, sinon `npx playwright install chromium`.
- Les tokens Whisper commençant par `'` (c'est, t'intéresse) sont fusionnés dans la scène.

## Chaîne YouTube long format (16:9) : méga-constructions en 3D
- Plan de travail : `yout/PLAN.md` (décisions, niche, méthode, ressources). Le relire avant toute action sur ce sujet.
- 3D : Three.js (r187, `node_modules/three`), WebGL2 OK en headless sur le GPU AMD (Chromium de `tools/render.js`).
- Ressources libres : `node tools/assets.mjs` (Poly Pizza `pizza` / `pizza-get`, Poly Haven `haven` / `haven-get`) ->
  `assets/3d`, `assets/hdris`, `assets/textures`, `assets/models` + crédits auto dans `assets/credits.json`.
  Préférer `--cc0` ; tout modèle CC-BY doit être crédité dans la description de la vidéo.
- Clé `POLY_PIZZA_API_KEY` dans `.env` (ignoré par `.gitignore`), jamais dans le code.
- Personnages animés : modèles CC0 Quaternius via Poly Pizza (ex. `assets/3d/worker.glb`, `man.glb`, animations intégrées). Mixamo abandonné (pas d API, pas d usage de la session de l utilisateur).
- Blender 5.3 (`C:/Program Files/Blender Foundation/Blender 5.3/blender.exe`, testé en headless EEVEE : ~25 s par image 1280x720, donc réservé aux miniatures ; la vidéo reste en Three.js) : miniatures en rendu photo-réaliste, scripté en Python (`blender -b -P script.py`).
- Voix : **toujours donner d'abord le script** (une phrase par ligne) + le nom du mp3 ; l'utilisateur génère la voix avec
  **ElevenLabs** et la dépose dans `audio/`. Même règle que pour les shorts. Pas de vidéo muette.
- **Modèle 3D long format : `projets/venise-pilote/scene.html`** (pilote validé techniquement le 2026-11-23, 43 s, 1920x1080).
  Three.js en module (importmap `/node_modules/three/...`), page servie en http par `tools/render.js` (serveur local intégré),
  `window.SIZE=[1920,1080]`, `window.READY` (attendre le chargement HDR/textures), `window.TEST_TIMES` (images de contrôle choisies).
  Contenu réutilisable : façades vénitiennes dessinées en canvas, eau réaliste (`Water.js` + `assets/textures/waternormals.jpg`),
  ciel HDR Poly Haven, ombres, **vue en coupe du sol** (eau / vase / argile), pieux en `InstancedMesh` qui poussent,
  révélation (premier plan qui coule, coupé par un plan de clipping sous l'eau qui descend), plans de caméra `SHOTS`
  calés sur les mots `W(seg,mot)`, étiquettes à flèche qui suivent un point 3D, compteurs animés, titre final.
  Rendu : ~0,17 s/image -> 1 min de vidéo ≈ 5 min de calcul.
- Pièges : ne pas nommer une fonction `back` si un groupe s'appelle `back` (module = erreur silencieuse, timeout) ;
  un shell resté dans `build/test` bloque sa suppression (render.js vide désormais le dossier au lieu de le supprimer).
- **Modèle Short 3D vertical : `projets/whittier-short/scene.html`** (2026-11-23, 54 s, 1080x1920) : terrain de montagnes
  procédural (`hgt` qui PLAFONNE : `1-exp(-k)`, sinon murs géants), roche sombre sur pentes raides (normales), fjord `Water.js`,
  ciel HDR `snow_field`, tour en coupe (façade qui pivote comme une porte), vue en coupe sous le sol, personnages Quaternius
  animés (`SkeletonUtils.clone` + `AnimationMixer.setTime(t)` = déterministe), neige en `Points`, passage jour -> nuit,
  sous-titres mot par mot (mot courant jaune, contour noir), étiquettes posées sur un point 3D (`onpt`), bouton Abonne-toi final.
  Corrections Whisper : tableau `FIX`. Rendu ~0,11 s/image en vertical.
- **Méthode de production changée le 2026-11-23** : l utilisateur génère les images IA et les anime avec Kling à partir de ma liste de scènes ; je fais le montage (voir mémoire workflow-ia-kling). La 3D en code reste pour les insertions (coupes, cartes) si utile.

## Voix off fabriquée ici (gratuite, sans limite)

`uv run tools/voix.py <dossier> --voix femme-jeune` lit la section « ## Script » de `projets/<dossier>/SCRIPT.md`
et range `audio/<dossier>.mp3` + `voix.json`, comme le studio. `--liste` donne les voix (`formats/voix.json`),
`--essai "texte"` fait un extrait. La carte graphique gratuite en ligne sert d'abord ; quand sa limite du jour est
atteinte, ce PC continue avec la même voix (`--moteur pc` pour ne faire que ça). Modèles, programme et extraits
des voix : `~/.faceless-one/voix/`. OmniVoice : licence non commerciale.
