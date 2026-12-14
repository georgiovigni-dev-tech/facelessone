# Format : Dessin animé 3D (cartoon-3d-short)

Tout ce qui concerne CE format, et rien d'autre.
Skill externe : `cartoon-3d-short` — github.com/mromidev/claude-animated-shorts (MIT).
Le skill n'est **pas** dans ce dépôt : il s'installe dans `~/.claude/skills/cartoon-3d-short/`.

## Le principe
Des **personnages 2D plats dans un monde 3D peint**. Les gens sont des cartes dessinées au
trait (têtes en haricot, membres bâtons, contour prune), posées face caméra dans une ville
en trois dimensions aux lignes d'encre noires, ciel saturé, arrière-plans flous.

Rendu par **three.js à l'intérieur de Remotion**, sur la machine. Aucune génération vidéo
par IA, aucune image de banque — la même philosophie que le reste de nos formats.

Ce que ce format apporte et qu'aucun autre n'a : un **vrai monde 3D traversé par une
caméra qui glisse**, avec des personnages de dessin animé dedans. `lemo-studio` est plat et
graphique ; `short-3d` et `documentaire-3d` sont des mannequins 3D sans personnalité.
Celui-ci raconte **une histoire vraie et drôle avec des personnages**.

À utiliser quand le sujet est : un fait historique absurde mais vrai, une cause physique
visible, une anecdote de science avec des gens dedans.

## Fiche technique
- **Vertical.** Travail en 1080 x 1920, export final en **2K : 1440 x 2560** (`--scale 1.3333`).
- **30 images/seconde.**
- **55 à 70 secondes.** C'est la fourchette éprouvée ; en dessous l'histoire ne tient pas,
  au-dessus le rendu devient long.
- **Voix off obligatoire**, un seul ton, régulier. ~3,7 mots/seconde.
  → chez nous : **ElevenLabs**, comme pour tous les formats. Jamais Kokoro.
- **Aucun texte à l'écran** : pas de sous-titres incrustés, pas d'étiquettes, pas de bandeau.
  Le titre et la leçon vont dans la description du post.
- Musique originale synthétisée + bruitages synthétisés. Mixage : musique +3 dB,
  bruitages −6 dB, voix inchangée.
- Grain de film : **désactivé** (il quadruple le poids du fichier et bouillit sur YouTube).

## Le squelette du script
Huit temps, dans cet ordre. C'est la formule éprouvée du court de référence.

1. **Accroche** — le fait absurde en une phrase.
2. **Décor** — l'année, le lieu, la fierté.
3. **Action** — trois ou quatre paliers, chacun un peu plus gros.
4. **Bascule** — le moment où ça casse.
5. **Double phrase pince-sans-rire** — « Heureusement… / Malheureusement… ».
6. **Explication** — une seule idée physique, par une analogie du quotidien.
7. **Conséquence** — la règle que l'événement a créée.
8. **Rappel final** — la chute, qui renvoie à l'accroche.

Règle de fer : **ne jamais décrire à voix haute ce que le spectateur voit déjà.**

## Déroulé de production
1. **Sujet et faits**, avec leurs sources, écrits en tête de `SCRIPT.md`.
2. **Script** selon le squelette ci-dessus, 55-70 s.
3. **Voix** ElevenLabs → `voice.wav`, puis les **temps de chaque mot** (`words.json`).
   Tout le film est calé sur ces temps : ils se corrigent à la main avant de continuer.
4. **Plan de tournage** dans `story.ts` : plans, fondus, flash après l'accroche, clés de
   caméra, secousses d'impact, flou de profondeur, accessoires de premier plan.
   Chaque réaction visuelle tombe **0 à 3 images avant** le mot qui la déclenche.
5. **Monde** (lumières, ombrage deux tons, ville, textures peintes, ciel, brouillard).
6. **Personnages** (dessin au trait, foules, cycles de marche, clignements).
7. **Post-traitement** : encre → flou d'objectif → halo → étalonnage.
8. **Son** : table d'événements → bruitages + partition, calée sous la voix.
   **Figer le minutage de l'image avant de faire le son**, sinon tout est à refaire.
9. **Contrôles** : images fixes, planches comparatives, puis le contrôle automatique
   (images noires, blanches, figées, sauts, sonie).
10. **Rendu final** 2K, mux du son, puis vérification.
11. **Enregistrement** : voir la dernière section.

## Les pièges, déjà payés
- **Le disque.** Chaque assemblage Remotion recopie `public/` (~1,3 Go) dans le dossier
  temporaire et **ne l'efface jamais**. Plus de 60 Go remplis pendant un seul film, un rendu
  mort faute de place. Toujours pointer `TEMP`/`TMP` vers un **gros disque**, et vider les
  dossiers `remotion-webpack-bundle-*` quand un film est fini.
- **Temps de rendu** : environ 4 images/seconde en 2K, soit ~10 minutes pour 67 s.
  Une image fixe prend 3 à 8 s après ~40 s d'assemblage.
- Les caméras finissent **dans les maisons** : le monde doit retirer ce qui bouche un axe
  de caméra.
- L'encre doit être **sa propre passe**, avant le flou : mélangée au flou, elle disparaît.
- Un accessoire de premier plan coupé par le bord du cadre devient une « boule » : il doit
  être reconnaissable, ou absent.
- Un drapeau rouge à étoile jaune se lit « Vietnam » : prendre le drapeau d'époque.
- Un plan fixe se lit comme une image figée : **tout plan tenu avance** d'un lent avant.
- Dans une chaîne de caractères JavaScript, écrire les chemins avec des barres obliques
  normales : `\r` devient un retour chariot.

## Ce qui est à nous, et ce qui ne l'est pas
Le skill s'appuie sur l'étude d'une chaîne existante, dont les images de référence sont
dans `references/` du skill. **Ces images restent sur la machine** : jamais publiées,
jamais envoyées, jamais copiées dans ce dépôt.

L'histoire, les personnages, les plans et la voix sont **toujours les nôtres**. Le nom de
la chaîne étudiée n'apparaît ni dans la voix off, ni dans la description.

Le code et la documentation du skill sont sous licence **MIT** : on peut s'en servir
librement, y compris commercialement, en gardant la mention de licence. Les images de
référence, elles, ne sont pas couvertes par cette licence.

## Mise en route du poste
À faire une seule fois par machine. Rien de tout ça ne vit dans ce dépôt.

```sh
# 1. Le skill, dans le dossier des skills de Claude Code
git clone --depth 1 https://github.com/mromidev/claude-animated-shorts.git \
  ~/.claude/skills/cartoon-3d-short

# 2. Les outils système
node -v                      # >= 20
ffmpeg -version | head -1     # >= 7
python3 --version             # >= 3.11, via uv de préférence

# 3. Un projet Remotion avec three.js (hors de ce dépôt)
npx create-video@latest mon-studio-3d
cd mon-studio-3d
npm i three @remotion/three

# 4. Le dossier temporaire sur un gros disque — obligatoire
export TEMP="D:/remotion-tmp" TMP="D:/remotion-tmp"
mkdir -p "$TEMP"
```

Vérifier la place libre **avant** chaque film : prévoir 20 Go au minimum.

Invocation dans Claude Code : « utilise le skill cartoon short et fais un court sur … ».

## Enregistrement de la sortie
Comme pour tout format : la vidéo doit apparaître dans **Mes créations**.

```sh
node tools/enregistrer_creation.mjs --chaine faceless-ia --format dessin-anime-3d \
  --titre "…" --video chemin/vers/final.mp4
```

Ou, depuis un agent branché par MCP : `enregistrer_video` **puis** `terminer_rendu`.
La vidéo s'écrit d'abord en base, elle part sur Cloudflare ensuite.
