# Format : Studio 99 styles (Lemo-Opuscar)

Tout ce qui concerne CE format, et rien d'autre.
Bibliothèque : plugin Claude Code `lemo-opuscar@lemolab` (99 directions artistiques finies).
Catalogue des styles : `formats/lemo-styles.json` (slug, nom anglais, famille, film de démo).

## Le principe
Même philosophie que nos vidéos maison : **tout est dessiné en code**, aucune génération vidéo,
aucune image de banque. La différence, c'est qu'on ne redessine plus une direction artistique
à chaque vidéo : on en choisit une parmi 99, déjà testée, avec sa musique et son contrôle qualité.

À utiliser quand le sujet mérite une direction artistique forte et qu'aucun de nos formats
maison (`histoire-blocs`, `neon`, `illustration`…) ne la couvre déjà.

## Fiche technique
- **1080 x 1920 vertical, à exiger dès la première phrase** : sans ça la sortie part en 1920x1080.
- 45 s à 3 min. Une vidéo de moins d'une minute passe mal sur YouTube : viser 1 min 30 à
  2 min 30 par défaut. Au-delà de 3 min, le temps de rendu et les jetons explosent.
- Au-delà de 1 min, découper le film en 3 à 6 scènes rendues séparément puis assemblées :
  une seule scène longue finit par échouer au rendu.
- Voix : **ElevenLabs, jamais Kokoro.** Voir « La voix » plus bas.
- Voix off et sous-titres **en français** (écrire la demande en français suffit).
- Compter 30 à 60 min de travail de l'agent par vidéo.

## La voix (règle non négociable)
Kokoro, la voix de synthèse livrée avec la bibliothèque, n'a qu'**une seule voix française,
féminine, de qualité moyenne**. On ne l'utilise pas.

1. Le script passe d'abord par le studio (`audio/<projet>.mp3` + `voix.json`), comme pour tous nos formats.
2. On donne ce mp3 à la bibliothèque : elle **cale les images dessus** au lieu de générer sa propre voix.
3. Les paquets `voice` ne sont donc pas installés (≈ 550 Mo économisés).

Si la voix n'existe pas encore : demander d'abord le script, le faire enregistrer, puis lancer le montage.

## Quel style pour quoi
Mapping de nos catégories vers les styles de la bibliothèque. Le premier est le choix par défaut.

| Notre format | Styles Lemo |
|---|---|
| `tableau-blanc` | `whiteboard`, `sketchnote`, `stick-explainer`, `chalkboard` |
| `neon` | `neon-tubes`, `hologram-hud`, `circuit-board` |
| `infographie` | `iso-infographic`, `dataviz`, `pictogram-motion`, `hardcore-info` |
| `illustration` | `marker-paper`, `colored-pencil`, `crayon-book`, `watercolor` |
| `histoire-blocs` | `brick-toy`, `isometric-picture-book`, `lowpoly-island`, `paper-popup` |
| `motivation` | `swiss-motion`, `dark-keynote`, `silhouette-rhythm` |
| `demonstration` | `precise-mechanism`, `teardown`, `assembly-line-diagram`, `instruction-manual` |
| `enigme` | `visual-investigation`, `halftone-dossier`, `archive-lighttable`, `dark-documentary` |
| `liste` | `countdown`, `game-show`, `briefing-board` |
| `corps-3d` | `microscope`, `white-model`, `security-xray`, `thermal-camera` |

Hors chaîne Faceless IA, pour mémoire (ne pas appliquer sans demander) :
- Docs Et Faits, vue en coupe : `teardown`, `precise-mechanism`, `white-model`, `security-xray`, `lidar-survey`, `satellite-briefing`.
- F360 : `telestrator` (« Sports Telestrator », sa démo est une remontada de football), `news-package`, `caption-news`, `map-explainer`.

## Les 3 styles interdits ici
`manga-panels`, `text-flash-cuts`, `comic-history` dessinent leurs personnages avec un
**générateur d'images externe** qu'il faut fournir. Sans lui la vidéo ne démarre pas. On ne les prend pas.

## Le déroulé
1. **Titre d'abord.** Je donne le titre, l'utilisateur vérifie les vues sur YouTube. Rien ne démarre avant.
2. **Choix du style** dans le tableau ci-dessus, en donnant le **slug** ou le **nom anglais exact** (« Watercolor Brush » ou `watercolor`). En français, la bibliothèque ne le retrouve pas.
3. **Script** écrit selon la recette de la catégorie d'origine (`formats/<categorie>.md`), pas celle de la bibliothèque.
4. **Voix ElevenLabs** déposée dans le studio.
5. **Storyboard** : répondre oui à la question de la bibliothèque la première fois qu'on emploie un style. On valide la direction avant qu'elle y passe une heure.
6. **Montage** par la bibliothèque, avec le mp3 en entrée.
7. **Enregistrement obligatoire** dans « Mes créations » (voir plus bas).
8. Miniature, titre, description, hashtags.

## Mise en route du poste (une seule fois par machine)
Ce format se produit **chez l'agent**, jamais sur le serveur Faceless One. N'importe quelle machine
branchée au SaaS doit donc d'abord s'équiper, sinon le résultat ne sera pas le même qu'en local.

Outils systeme requis : **Node.js >= 20**, **ffmpeg >= 7** (la 6 fausse la duree du son), **Python >= 3.11**
(ou `uv`, qui va chercher la bonne version tout seul et evite d'abimer le Python du systeme).

```bash
claude plugin marketplace add https://github.com/lemomo-ai/lemo-opuscar.git
claude plugin install lemo-opuscar@lemolab
```

Puis, depuis la racine du projet, télécharger la bibliothèque et ses paquets (quelques minutes) :

```bash
sh "<dossier du skill>/scripts/setup.sh"
sh "<dossier du skill>/scripts/setup.sh" deps
sh "<dossier du skill>/scripts/setup.sh" deps music
```

**Ne pas installer `deps voice`** : c'est Kokoro, et on reste sur ElevenLabs.
Si le délai de clonage expire, relancer avec `CLAUDE_CODE_PLUGIN_GIT_TIMEOUT_MS=550000` devant la commande.
Verification : `/lemo-opuscar:lemo-opuscar` doit apparaitre dans la liste des commandes.

## Où sort la vidéo
Un dossier au nom de la vidéo, **dans le dossier d'où l'agent a été lancé**. Chez nous : la racine du projet.
Le déplacer ensuite dans `projets/<dossier>/` pour rester cohérent avec le reste.
Contenu : `<nom>.mp4`, `poster.jpg`, le `.srt`, `TREATMENT.md`, `CREDITS`, `build.sh` et le code.

**`CREDITS` se relit à chaque fois** : il liste les sons, musiques et polices utilisés avec leur licence.
Ce qui vient d'autres auteurs garde ses conditions.

## Enregistrer la création (obligatoire)
Aucune vidéo ne reste hors du SaaS :

```bash
node tools/enregistrer_creation.mjs --chaine faceless-ia --format lemo-studio \
  --titre "…" --video projets/<dossier>/<nom>.mp4 --audio audio/<projet>.mp3
```

## Licences
- Le code de la bibliothèque : MIT. Les vidéos produites : à nous, usage commercial compris, sans crédit obligatoire.
- Les textes des styles (`STYLE.md`) : **CC BY-NC 4.0**. On s'en sert pour produire nos vidéos, y compris
  pour des clients. On ne les revend pas et **on ne les met pas dans un produit commercial** : donc on ne
  recopie jamais un `STYLE.md` dans le dépôt Faceless One ni dans la base.
- Les films de démo de la galerie : CC BY 4.0, crédit « Lemo-Opuscar by Lemomo (LemoLab) » si on en reprend un.

## Pièges
- **Sans « vertical 1080x1920 » dans la demande, la sortie est horizontale.** Le redemander : « Refais le rendu en vertical 1080x1920. »
- ffmpeg 6 fausse la durée du son et fait rejeter la vidéo. Il faut ffmpeg ≥ 7 (ici : 8.1.2).
- Limite d'usage atteinte en plein milieu : tout le travail est dans le dossier de la vidéo. Relancer l'agent
  dans le même dossier et lui demander de reprendre ce projet.
- Les retouches après livraison sont des passes séparées : « Raccourcis la troisième scène et baisse la musique. »
