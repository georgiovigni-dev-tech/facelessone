# PRODUCTION RAPIDE — chaîne Faceless IA créative (à lire SEULE au démarrage)

Objectif de l'utilisateur : chaque vidéo doit être ultra rapide et économe. **Ne rien ré-analyser.** Toutes les analyses sont FAITES (fichiers ci-dessous) : ne les relire que si une question précise l'exige.

## 1. Déroulé d'une vidéo (≈ 5 étapes, pas plus)
1. **Demande de vidéo faceless** → 1 seule question groupée (outil de questions) : catégorie (liste ci-dessous) + sujet si absent. Ne pas choisir à sa place.
2. **Demande type** (onglet Prompts, étape 3, un seul bouton) : « Génère la vidéo du projet <dossier> (catégorie n · nom). Réponse de ChatGPT : projets/<dossier>/CHATGPT.md ; voix : audio/<dossier>.mp3 (durée). » → le projet, le texte et la voix EXISTENT déjà : lire CHATGPT.md, copier la partie A (texte exact) dans SCRIPT.md (`## Script`), utiliser B comme découpage, contrôler C, puis étapes 4-5. Prompts de chaque catégorie : `formats/prompts.json` (régénérables par `node tools/prompts_categories.js`).
   **Script (ancienne voie)** : l'utilisateur le fait souvent avec ChatGPT (onglet Prompts du studio, `formats/prompts.json`) et colle A (script), B (images), C (vérification). Je vérifie la logique en 3 lignes, je crée le projet (API studio ci-dessous) et j'écris `projets/<dossier>/SCRIPT.md` (section `## Script`, une phrase par ligne, texte EXACT de la voix).
3. **Voix** : déposée par l'utilisateur sur la carte du projet → `audio/<dossier>.mp3` + `projets/<dossier>/voix.json`. Si elle manque, le dire en 1 ligne et attendre.
4. **Scène** : copier le modèle de la catégorie (tableau §3) dans `projets/<dossier>/scene.html` et ne changer QUE le décor/objets et le tableau des moments (phrases `ph(i)`, mots `mot(i,'debut')`). Garder tout le reste (sous-titres, gomme, cartes, caméra, son).
5. **Fabrication** : `bash tools/faire_video.sh <dossier> --test` → regarder UNE planche ; corriger une fois ; puis `bash tools/faire_video.sh <dossier>` (en arrière-plan) → `sorties/<dossier>.mp4`. Envoyer la vidéo (SendUserFile).

**Correction d'un passage** : `DEBUT=85 FIN=112 node tools/render.js projets/<dossier>` (ne refait que ces secondes), puis réassembler (dernières lignes de `tools/faire_video.sh`).

**Règles d'économie** : pas de nouvelle analyse de références ; pas de lecture de gros fichiers ; une seule planche de contrôle (pas 5) ; modifications groupées en une passe ; réponses courtes.

## 2. Studio (http://localhost:4321, lancer `node tools/studio.js --no-open` s'il ne répond pas)
- Créer un projet : `POST /api/projets?chaine=faceless-ia` `{format, titre, dossier, notes, reglages}` ; cocher : `PUT /api/projets/<dossier>?chaine=faceless-ia` `{etapes:{sujet:true,script:true}}`.
- Voix : `audio/<dossier>.mp3` (original `audio/originaux/`, anciennes `audio/anciennes/`), fiche `projets/<dossier>/voix.json`.
- Doublons de références : supprimés automatiquement. Prompts : onglet Prompts (`formats/prompts.json`).

## 3. Les 12 catégories (règles détaillées : `formats/<id>.md`)
| N° | id | Modèle de scène prêt | Personnages | Voix |
|---|---|---|---|---|
| 1 | histoire-blocs | `projets/test-bloc/scene.html` (kit `faceless/kit/bloc.js`) | blocs 3D, visage dessiné | 1re personne, rapide 3,3-3,8 mots/s |
| 2 | motivation | `projets/ex-motivation/scene.html` (kit `faceless/kit/baton.js`) | bâtons 3D, tête cerclée de noir | aucune, musique seule |
| 3 | demonstration | `projets/ex-demonstration/scene.html` (kit `faceless/kit/avatar.js`) | avatars réalistes détourés, HOMMES (Moussa : `assets/avatars/moussa/`) | homme posé 2,7 mots/s |
| 4 | enigme | **`projets/six-verres/scene.html`** (complet, avec son) | personnage plat 2D qui manipule lui-même | homme rapide ~3 mots/s |
| 5 | tableau-blanc | — (à faire) | main qui dessine | grave posée |
| 6 | illustration | — | personnages plats africains | rapide |
| 7 | neon | — | bonhomme blanc, icônes néon | rapide |
| 8 | infographie | — | carte sombre, cartes de chiffres | posée |
| 9 | liste | — | typographie + emojis | dynamique |
| 10 | corps-3d | — | mannequins 3D (pas les blocs) | posée |
| 11 | pub-produit-3d | — (Three.js, école B) | **aucun** | **aucune**, musique seule |
| 12 | marque-tuto | — (à faire) | main dessinée + écrans d'app | posée, calme |
**11 et 12 sont en PAYSAGE** et ne suivent pas la grammaire des Shorts : ni sous-titres mot à mot, ni mascotte, ni accroche « Tu… ». 11 n'a aucune voix. Analyse d'origine : `faceless/ANALYSE_LOT_20261208-0848.md`.
Pour 5 à 10 : partir du modèle le plus proche (4 pour le 2D plat, 3 pour cartes/sous-titres surlignés), garder le pipeline.

## 4. Décisions et remarques de l'utilisateur (à appliquer sans redemander)
- Niveau PRO comme les références ; vérifier en taille réelle AVANT d'envoyer (une planche).
- Ne JAMAIS mélanger les catégories (personnages, décors, voix).
- Démonstration (catégorie 3) : avatars réalistes, hommes de préférence, jamais de blocs.
- Énigme (catégorie 4) = **énigme-démonstration** comme « la corde de 150 m » : chiffres simples, astuce montrée pas à pas ; pas de calculs lourds (taxi refusé), pas de dilemmes moraux.
- Démonstration de gestes : **le personnage visible manipule lui-même** (ses bras) ; **prise vue de face : doigts de son côté, cachés derrière l'objet** (main dessinée derrière, pouce devant) ; bras fins ; objet jamais devant le visage.
- Motivation : tête blanche TOUJOURS cerclée de noir (sinon « bonshommes sans tête »).
- Toujours français, titres percutants, titre validé avant montage, script + nom du mp3 avant montage.

## 5. Son (identique pour toutes les catégories parlées)
Voix compressée + musique `tools/make_music.py` (volume 0.13 ≈ 9 dB sous la voix) + bruitages `tools/make_sfx.py` (liste `window.SFX` de la scène : pop, tic, ding, whoosh, gomme, tampon, eau, verre, succes, cloche ; volume 0.34) → loudnorm **-14 LUFS**. Tout est déjà dans `tools/faire_video.sh`.

## 6. Style 2D plat (catégorie 4, réutilisable 5-6) — déjà codé dans six-verres
Fond crème #f3ecdf + grain papier ; trait #2b2b2b 6 px légèrement tremblé (filtre `trait`) ; polices Fredoka 700 (sous-titres 1-3 mots en capitales, blanc contour sombre, mot clé #ffc83d) et Luckiest Guy (titres rouges #e0453a / verts #3fae6a penchés) ; cartes blanches cerclées ; tampons rouges ; carte PAUSE ; gomme (transition) ; numéros sombres ; anneaux jaune/rouge/vert ; étiquettes PLEIN/VIDE ; caméra par plans `CAM` (large / table / perso / zooms).

## 7. Fichiers d'analyse (NE PAS relire sauf besoin précis)
`faceless/ANALYSE_VIDEO_PRO.md`, `ANALYSE_MOTIVATION_DEMO.md`, `ANALYSE_SCRIPTS_SONS.md`, `ANALYSE_LOT_20261130-1137.md`, `formats/faceless.md` (registre + règles), `formats/<id>.md`.
