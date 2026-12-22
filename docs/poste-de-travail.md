# Poste de travail : avoir en ligne exactement ce qu'on a en local

> **⚠ Ce document décrit le SECOND canal.**
> Depuis le 2026-12-07, le canal principal de Faceless One est le web : l'utilisateur n'installe
> rien et le rendu tourne sur notre infrastructure. Voir `docs/architecture-rendu.md`.
> Ce qui suit reste valable pour un créateur qui a déjà Claude Code et produit sur sa machine.

## Pourquoi ce document
Faceless One est un SaaS. Mais **le serveur ne monte aucune vidéo** — et c'est voulu.
Il n'y a ni ffmpeg, ni Chromium, ni Python sur l'hébergement, et il n'y en aura pas :
un rendu dure 30 à 60 minutes, ce qui ne rentre dans aucune fonction serveur.

L'architecture réelle est celle-ci :

```text
agent de l'utilisateur  ──MCP /api/mcp──▶  Faceless One (Neon + R2)
(Claude Code, Cursor…)                      recettes, projets, vidéos, performances
     │
     └── fait tourner le rendu sur SA machine (Node, ffmpeg, Python, Chromium)
```

Le SaaS détient **le savoir** (les formats, leurs règles, les étapes, les options) et **la mémoire**
(projets, vidéos, performances). L'agent détient **la force de calcul**.

Conséquence directe : « marcher pareil en ligne qu'en local » ne veut pas dire installer ffmpeg
sur le serveur. Ça veut dire que **la recette servie par `lire_format` doit suffire à équiper
n'importe quelle machine et à produire le même résultat**. C'est le contrat à tenir.

## La règle à respecter pour chaque nouveau skill intégré
Un skill externe (Lemo-Opuscar, OpenMotion, AutoClip…) n'est **jamais** copié dans le dépôt.
On l'intègre en trois points, et seulement ces trois-là :

1. **Un format dans le catalogue** (`formats/<slug>.md` + entrée dans `formats/formats.json`).
   Le markdown contient la recette complète *et* la section « Mise en route du poste » avec les
   commandes d'installation exactes. C'est ce markdown que `lire_format` renvoie par MCP :
   un agent branché depuis n'importe où reçoit donc le même mode d'emploi qu'ici.
2. **Des données de référence versionnées** si le skill en a (ex. `formats/lemo-styles.json`,
   le catalogue des 99 styles). Des métadonnées, jamais le contenu sous licence du skill.
3. **L'enregistrement de la sortie** via `tools/enregistrer_creation.mjs` ou l'outil MCP
   `enregistrer_video`, pour que la vidéo apparaisse dans « Mes créations ».

Ce qui ne doit **jamais** arriver :
- faire dépendre une route Next.js d'un binaire local ;
- écrire une recette qui marche grâce à un chemin absolu de cette machine.

## Vérifier qu'un poste est conforme

```bash
node -v        # >= 20
ffmpeg -version | head -1   # >= 7 (la 6 fausse la durée du son)
uv --version   # recommandé : il fournit le Python des skills sans toucher au Python système
```

Sur cette machine, le Python système est une **bêta 3.15**, incompatible avec les paquets audio/IA.
Les skills ne doivent donc jamais l'utiliser : `uv` crée leur propre Python 3.12, et un Python 3.13
est disponible en secours (`uv python find 3.13`).

## Skills intégrés à ce jour
| Skill | Format | État |
|---|---|---|
| `lemo-opuscar@lemolab` | `lemo-studio` | ✅ **opérationnel** — 99 styles, `core ✓ music ✓`, voix ElevenLabs |
| `openmotion-*` (5 skills, `.agents/skills/`) | `openmotion-copie` |
| `autoclip` | — | ⛔ non installé — décidé : plus tard, pour F360 |
| `cartoon-3d-short` (github.com/mromidev/claude-animated-shorts, MIT) | `dessin-anime-3d` | ⚠️ **format écrit, poste à monter** — demande un projet Remotion + `@remotion/three` et un `TEMP` sur un gros disque (chaque assemblage copie ~1,3 Go et ne l'efface pas). Voir `formats/dessin-anime-3d.md`, « Mise en route du poste ». |
| `explainer-video` (github.com/doorlessai/explainer-video, MIT) | styles 101 et suivants, portés par `lemo-studio` | ✅ **131 styles** : catalogue `formats/explainer-styles.json`, fiches en base (`scripts/sync-styles-explainer.ts`), aperçus sur R2. Moteur non repris : la page suit notre contrat `window.rendre(t)`. |
| Voicebox (github.com/jamiepine/voicebox, MIT) | tous les formats avec voix | ✅ **consigne donnée à l'agent** (`VOIX_VOICEBOX`, `src/lib/mcp/serveur.ts`) : il fabrique la voix sur l'ordinateur de l'utilisateur (`127.0.0.1:17493`), puis `deposer_voix`. Pas encore essayé avec une vraie voix. Jamais Kokoro (français faible). OmniVoice : permis tant que l'usage reste non commercial. |
| LangCore Live2D Studio (github.com/Misakago/langcore-live2d-studio) | — | ⛔ abandonné par l'utilisateur le 2026-12-22. |

### Le cas OpenMotion, en clair
Ses skills appellent des outils MCP (`openmotion_create_project`, `openmotion_open_preview`…)
que seule son application fournit. On ne monte pas Node 26 sur cette machine : le SaaS tourne en
Next.js 16 sous Node 24.18, et un changement de version majeure n'a rien à faire là.

On garde donc **la méthode sans le moteur** : mesurer une référence en images avec ffprobe/ffmpeg,
consigner dans un `TEMPLATE.md`, reconstruire dans notre `scene.html`. C'est exactement ce que
décrit `formats/openmotion-copie.md`, et ça ne dépend d'aucun runtime externe — donc ça marche
à l'identique en ligne et en local, conformément à la règle du haut de ce document.

Si un jour on active le MCP cloud d'OpenMotion, il faudra le déclarer ici et peser l'envoi des
contenus chez un tiers.
