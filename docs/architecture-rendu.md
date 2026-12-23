# Architecture : rendre les vidéos sur notre infrastructure

Décision du 2026-12-07. Remplace le modèle « chaque créateur installe Claude Code chez lui »
décrit dans `docs/poste-de-travail.md`, qui reste valable comme **second canal** (voir § 8).

## 1. L'objectif
N'importe qui ouvre Faceless One dans son navigateur, **n'installe rien**, décrit sa vidéo,
et la récupère montée. Donc c'est notre infrastructure qui doit à la fois **penser** la vidéo
(script, direction, choix des plans) et la **rendre** (Chromium, ffmpeg, Python).

## 2. Pourquoi Vercel ne peut pas le faire
Ce n'est pas un réglage à changer, c'est une limite de nature :

- un rendu dure **30 à 60 minutes** ; aucune fonction serverless ne tient ça ;
- il faut **Chromium** (Playwright dessine chaque image) et **ffmpeg** (assemblage) ;
- il faut un **disque de travail** persistant pendant tout le rendu ;
- il faut de la **mémoire et du CPU** soutenus, pas une invocation courte.

Vercel reste parfait pour ce qu'il fait déjà : l'interface, l'API, l'authentification, le MCP.
On ne touche pas à ça. On **ajoute** une brique à côté.

## 3. L'architecture retenue

```text
navigateur
    │  « fais-moi une vidéo sur X »
    ▼
Next.js (Vercel) ──── écrit une ligne dans la table « rendus » (statut : en-attente)
    │                                    │
    │  interroge l'avancement            │ Neon = file d'attente (pas de nouvelle dépendance)
    │  toutes les 2 s                    ▼
    │                        worker (conteneur, toujours vivant)
    │                          · prend un travail : FOR UPDATE SKIP LOCKED
    │                          · Claude Agent SDK = le cerveau
    │                          · Chromium + ffmpeg + Python = les mains
    │                          · écrit son avancement dans « rendus »
    │                                    │
    ▼                                    ▼
interface ◀──── table « videos » ◀── mp4 envoyé sur R2
```

Trois propriétés qui comptent :

- **La file d'attente est dans Neon.** Postgres sait faire une file fiable avec
  `FOR UPDATE SKIP LOCKED`. Pas de Redis, pas de SQS, rien de neuf à payer ni à surveiller.
- **Le worker est sans état.** Tout ce qui compte est en base et sur R2. On peut le tuer,
  le redémarrer, en lancer trois en parallèle : les travaux ne se marchent pas dessus.
- **Local et en ligne, c'est la même image.** Le worker se lance pareil sur ton PC et chez
  l'hébergeur, seules les variables d'environnement changent. C'est la seule façon de tenir
  la promesse « ça marche en ligne exactement comme en local ».

## 4. Le cerveau : un seul appel, pas une boucle d'agent (révisé le 2026-12-08)

**Décision du 2026-12-08, qui remplace ce qui suit.** Pas de Claude Agent SDK : il ne parle
qu'à Claude, alors que la plateforme doit accepter n'importe quelle clé. Et surtout, pas de
boucle d'agent du tout pour produire une vidéo.

Une boucle d'agent qui explore, teste et tâtonne demande **20 à 60 appels** par vidéo. Mesuré
le 2026-12-08 : l'agent passait ses tours à chercher un navigateur sur le disque et à lancer
`pip install`. Cher, lent, et fragile.

Le modèle ne fait donc plus qu'**une seule chose**, celle qu'il fait bien : écrire le code de
la vidéo. Il rend un JSON :

```json
{ "script": "…", "duree": 20, "fps": 25, "largeur": 1080, "hauteur": 1920,
  "scene": "<!DOCTYPE html>… window.rendre = (t) => {…} …" }
```

Le contrat tient en une règle : la page expose `window.rendre(t)`, qui place la scène à
l'instant `t`. Aucune animation autonome (`@keyframes`, `setInterval`,
`requestAnimationFrame` sont refusés par la vérification), rien d'extérieur à charger.

Tout le reste est **mécanique, donc gratuit** :

| Étape | Qui la fait | Coût |
|---|---|---|
| Écrire le code de la vidéo | le modèle, 1 appel | le seul coût |
| Capturer les images | Chromium, `worker/capturer.mjs` | 0 |
| Assembler le mp4 | ffmpeg, `worker/montage.ts` | 0 |
| Déposer sur R2 | `src/lib/r2.ts` | 0 |

Coût réel : **1 appel** si le code est bon, **3 au pire** (deux corrections, avec l'erreur
réelle de la capture ou de ffmpeg renvoyée au modèle). Un modèle **gratuit** suffit — et
comme il n'y a plus d'outils à appeler, les modèles gratuits qui ne savent pas le faire
conviennent aussi.

Deux choses rendent la capture rapide : **JPEG** plutôt que PNG (4 à 6 fois plus rapide à
compresser, pour une image réencodée en H.264 derrière) et **plusieurs onglets en parallèle**
(`rendre(t)` ne dépend que de `t`, donc deux onglets traitent deux moitiés du film sans se
gêner, pour un résultat identique).

Fichiers : `worker/express.ts` (l'appel et la vérification), `worker/montage.ts` (capture et
assemblage), `worker/produire.ts` (l'enchaînement). `worker/agent.ts` et `worker/outils.ts`
gardent la boucle d'agent et son bac à sable, plus utilisés par défaut : à reprendre le jour
où un format demandera vraiment de la voix off ou des images réelles.

---

## 4 bis. L'ancienne idée : Claude Agent SDK (conservée pour mémoire)
Claude Code est un programme en ligne de commande, installé sur une machine. Dans le worker,
on utilise le **Claude Agent SDK**, qui est la même boucle d'agent sous forme de bibliothèque.

Il reçoit, pour chaque travail :

- les **règles du format** (`formats.regles`, exactement ce que `lire_format` renvoie aujourd'hui),
- les **réglages du projet** (`projets.reglages`), le titre, les notes,
- un **dossier de travail** `/travail/<projetId>` et les outils fichier + shell,
- l'interdiction de sortir de ce dossier.

Le savoir ne change pas de place : il reste dans `formats.regles`. C'est ce qui permet de
basculer du modèle « agent chez le client » à « agent chez nous » sans réécrire les recettes.

## 5. La table « rendus » (à ajouter)

| Colonne | Rôle |
|---|---|
| `id`, `compte_id`, `projet_id`, `format_id` | qui, quoi |
| `statut` | `en-attente` · `en-cours` · `reussi` · `echoue` · `annule` |
| `etape` | étape courante, pour l'interface (« script », « voix », « montage »…) |
| `progression` | 0 à 100 |
| `journal` | ce que l'agent a fait, en clair, pour que l'utilisateur suive |
| `tentatives`, `erreur` | reprise après échec |
| `pris_par`, `pris_le` | quel worker, depuis quand (pour libérer un travail abandonné) |
| `demarre_le`, `fini_le`, `jetons`, `cout_estime` | mesure du coût réel |

Prise d'un travail, sans course entre workers :

```sql
update rendus set statut = 'en-cours', pris_par = $1, pris_le = now()
where id = (
  select id from rendus
  where statut = 'en-attente'
     or (statut = 'en-cours' and pris_le < now() - interval '90 minutes')
  order by cree_le limit 1 for update skip locked)
returning *;
```

## 6. Où tourne le worker
**Fly.io Machines**, pour une raison précise : une machine démarre à la demande pour un travail
et s'éteint après. On ne paie pas un conteneur qui dort entre deux vidéos, et un rendu long ne
gêne pas les autres. Railway ou Render font l'affaire aussi, en plus simple à régler mais en
payant à l'heure pleine.

**Tant qu'on teste, le worker tourne sur ton PC** : `node worker/index.mjs`, branché sur la même
base Neon. C'est déjà l'architecture finale, juste exécutée ailleurs. Rien à refaire au moment
de la mise en ligne.

## 6 bis. Un format + un style : qui décide de quoi

Depuis le 2026-12-07, **tout format peut recevoir un des 99 styles**. La règle est simple :

> Le **format** décide du propos, de la durée et du montage. Le **style** décide seulement de
> l'allure des images. En cas de contradiction, le format l'emporte.

Le studio écrit le choix dans `reglages.style`, sous la forme `Nom français (slug)`.
`lire_projet` (MCP) le ressort à part dans un champ `styleLemo` — slug, nom d'origine anglais et
la consigne ci-dessus — pour que l'agent sache que c'est un style à chercher dans la
bibliothèque, et pas un mot libre.

Quels styles un format propose, dans `formats/formats.json` :

| Champ de `options` | Effet |
|---|---|
| rien | les 99 |
| `stylesInterdits: [...]` | les 99 **moins** ceux-là (ex. `lemo-studio` en refuse 3) |
| `stylesAutorises: [...]` | **uniquement** ceux-là ; fait loi même si la liste est vide |
| `stylesAutorises: []` | **aucun** style de la bibliothèque — le choix disparaît de l'écran |

Les formats qui partent de **vraies images** ont une liste blanche courte : `foot-resume` (7),
`foot-short` (5), `foot-classement` (9, des styles de données). `openmotion-copie` est à `[]` :
il copie une référence mesurée image par image, rien ne doit s'intercaler.

Après toute modification de ces listes : `npx tsx scripts/sync-format.ts <slug>`.

## 7. Publier sans attendre la licence : deux canaux
> **Mise à jour 2026-12-15 :** le propriétaire a réglé les droits avec LemoLab. Les 99 fiches
> `STYLE.md` sont maintenant rangées dans la table `fiches_styles` (remplie par
> `npx tsx scripts/sync-fiches-styles.ts`) et `lire_style` les donne en entier à
> l'agent. Plus rien à installer. Toujours **hors du dépôt git**. Ce qui suit est l'historique.

Le point juridique vérifié dans `LICENSE` et `REUSE.toml` de Lemo-Opuscar (voir aussi
`formats/lemo-styles.NOTICE.md`) :

- les **descriptions des 99 styles** (`STYLE.md` et tous les `.md`) sont en **CC BY-NC 4.0** ;
- les **données** (`style.json`) et le **code** sont en **MIT** ;
- la permission accordée couvre quelqu'un qui fait **ses propres films** (commerciaux et pour
  clients) sur sa machine ; elle ne couvre pas de mettre les docs « into a product or service run
  for commercial advantage ».

D'où deux canaux, qui ne sont pas dans la même situation :

| | **Canal connecté** | **Canal automatique** |
|---|---|---|
| Qui rend | le Claude Code du créateur, chez lui | notre worker |
| L'utilisateur installe | Claude Code + le plugin Lemo, lui-même | rien |
| Formats disponibles | nos formats **et** les 99 styles | nos formats maison |
| Licence Lemo | **pas nécessaire** : il fait ses propres films | **obligatoire** pour les 99 styles |
| Publiable | **tout de suite** | tout de suite, sans les 99 styles |

**Le canal connecté est publiable immédiatement**, et c'est lui qui porte les 99 styles.
Raison : Faceless One ne distribue aucun fichier de Lemo. Le créateur installe le plugin
lui-même, depuis la boutique de LemoLab, et devient son propre licencié. Ce que nous livrons,
ce sont nos recettes, les **noms** des styles (des faits) et des données sous MIT dûment
attribuées. Rien de CC BY-NC n'entre dans le produit.

Ce raisonnement est le mien, pas celui d'un juriste. Le geste prudent, et gratuit, est de
décrire ce fonctionnement à LemoLab (`lemomo.studio@gmail.com`) en même temps qu'on demande la
licence pour le canal automatique.

**Règle absolue, dans les deux canaux** : aucun `.md` de la bibliothèque n'entre dans ce dépôt,
ni dans la base, ni dans une réponse de l'API. Les noms se citent, les descriptions non.

## 8. Pas de verrou de licence (décision du 2026-12-07)
Il y avait ici un « verrou » : une variable `LEMO_LICENCE_COMMERCIALE` qui devait empêcher le
worker d'utiliser les 99 styles Lemo tant qu'une licence commerciale n'était pas signée.
**Il est supprimé.** Aucun code ne l'a jamais lu, et plus rien ne doit l'ajouter.

Raison : Faceless One est hébergé pour **un seul utilisateur, son propriétaire**. Les
inscriptions sont fermées, personne n'est approuvé, personne ne paie. La clause « non
commercial » de CC BY-NC ne mord pas sur un usage personnel. Et la licence Lemo autorise
explicitement quelqu'un qui fait ses propres films, y compris monétisés.

Ce qui reste interdit, et qui est une règle de **redistribution**, pas de commerce : aucun
`.md` de la bibliothèque Lemo dans ce dépôt, dans la base, ou dans une réponse de l'API. Les
noms de styles sont des faits et se citent ; les descriptions ne sortent jamais de la machine.

Si un jour le service s'ouvre à des utilisateurs payants, il faudra reposer la question avant,
pas après : voir `docs/lettre-licence-lemo.md`.

## 9. Ce que ça coûte, par vidéo
À poser avant de fixer un prix :

- **jetons** : 30 à 60 minutes de travail d'agent, c'est le poste principal ;
- **calcul** : autant de minutes de machine avec Chromium et ffmpeg ;
- **stockage et sortie** : R2, négligeable à côté.

Le worker enregistre `jetons` et `cout_estime` à chaque rendu. On saura le coût réel après une
dizaine de vidéos, au lieu de l'estimer. **Ne fixe pas de prix avant d'avoir ces chiffres.**

## 10. L'interface : tout voir pendant que ça se fait
Exigence posée par l'utilisateur : « l'interface doit être mise à jour en temps réel pour que
tout ce que je fais en arrière-plan soit visible », « on va tout voir, manipuler comme les grands
logiciels de montage ». Pas de page vitrine : on entre dans le studio.

### Ce qui doit être visible, en direct
- **L'étape en cours** et son avancement : sujet, script, voix, storyboard, montage, rendu.
- **Le journal de l'agent**, en clair, ligne à ligne, comme une console de montage.
- **Les images dès qu'elles existent** : le storyboard apparaît avant la vidéo finale.
- **Le modèle utilisé**, les jetons consommés, le coût courant du rendu.
- **Les boutons qui vont avec** : annuler, relancer, reprendre une étape, ajuster et refaire.
- **Les travaux des deux canaux au même endroit** : qu'un rendu vienne du worker ou du Claude
  Code du créateur, il s'affiche dans la même colonne. L'utilisateur ne doit pas avoir à savoir
  d'où ça vient.

### Comment ça circule
Le worker écrit son avancement dans `rendus` à chaque étape (`etape`, `progression`, `journal`,
`jetons`). Le canal connecté écrit la même chose, par l'outil MCP `avancer_rendu`. **Une seule
table, deux producteurs** : c'est ce qui permet au studio de les afficher ensemble sans cas
particulier.

Pour la diffusion vers le navigateur : **SSE** (`/api/rendus/flux`), pas de WebSocket.
Un flux descendant suffit — le navigateur ne fait qu'écouter — et SSE passe partout, se reconnecte
tout seul et ne demande aucun service supplémentaire. Repli automatique en interrogation toutes
les 2 secondes si le flux tombe.

### Le studio
On reprend `src/app/tableau-de-bord/creer/studio.tsx`, qui existe déjà, et on lui ajoute :

- à gauche, le panneau **Créer** (chaîne, format, sujet, réglages) ;
- au centre, le **plan de travail** : le rendu en cours, ses étapes, son journal, ses images ;
- à droite, les **créations**, les plus récentes en premier, qui se complètent en direct.

La racine `/` mène au studio pour un utilisateur connecté. La page vitrine actuelle
(`src/app/page.tsx`) ne reste que pour un visiteur non connecté.

## 11. L'ordre de construction
Chaque étape laisse le produit utilisable. On ne commence pas la suivante avant que la
précédente tienne debout.

1. **Table `rendus`** + migration Drizzle. Fondation des deux canaux et du temps réel.
2. **Flux SSE + studio branché dessus**, alimenté par de faux rendus. On prouve que l'interface
   bouge en direct avant d'avoir quoi que ce soit à y montrer.
3. **Canal connecté complet** : outils MCP `demarrer_rendu` / `avancer_rendu` / `terminer_rendu`,
   page d'embarquement (clé API + les commandes à coller), `preparer_poste` déjà en place.
   → **À ce stade, le produit est publiable**, avec les 99 styles, sans licence Lemo.
4. **Worker minimal** : prend un travail, écrit son avancement, échoue volontairement.
   On prouve la file d'attente avant d'y mettre l'intelligence. ✅ **fait le 2026-12-08**
   — `worker/index.ts` (la boucle), `worker/produire.ts` (le point de branchement),
   `prendreUnTravail()` dans `src/lib/rendus.ts`, `POST /api/rendus` pour poser un travail.
   Lancer : `npm run worker` (ou `npm run worker -- --une-fois`).
   Vérifié : trois workers lancés dans la même seconde prennent trois travaux différents.
5. **Agent SDK branché**, sur un seul de nos formats maison, jusqu'au mp4.
6. **R2 + ligne dans `videos`** + apparition dans « Mes créations ».
7. **Les autres formats maison**, puis le worker sur Fly.io.
8. **Les 99 styles côté worker** (plus de licence à attendre : usage personnel, voir §8).
   ⚠ Tant que ce n'est pas fait, un style choisi dans le studio n'a d'effet que sur le
   canal « connecte » : il part dans `reglages.style`, le MCP le ressort dans `styleLemo`,
   et c'est l'agent du créateur qui va chercher la fiche dans sa bibliothèque locale.
   Le worker, lui, n'a pas la bibliothèque : pour lui le style est encore un mot sans suite.

### Ce qui bloque les étapes 5 et 6 (au 2026-12-08)
Deux variables manquent dans le `.env`, et rien d'autre :

| Variable | Pour quoi | État |
|---|---|---|
| `ANTHROPIC_API_KEY` | le cerveau (Claude Agent SDK) | absente |
| `R2_ACCESS_KEY_ID` + `R2_SECRET_ACCESS_KEY` | déposer le mp4 sur R2 | présentes mais **vides** |

`worker/produire.ts` les vérifie au démarrage et le dit en clair dans le journal du rendu,
plutôt que d'échouer au milieu sans raison lisible.

L'étape 3 est le jalon qui compte : c'est là que tu peux ouvrir le service.

---

## 12. Connexion par URL et crédits (2026-12-07)

### Plus de clé à gérer : une URL personnelle

Le secret voyage dans le chemin de l'URL, plus dans un en-tête :

```
https://mon-site.com/api/mcp/m_<jeton>
```

- Table `comptes` : `jetonMcp` (en clair, car il faut le réafficher), `jetonMcpCreeLe`.
- `src/lib/acces-mcp.ts` : `jetonMcpDuCompte` (créé au premier passage, aucun bouton),
  `renouvelerJetonMcp`, `compteParJetonMcp`.
- Route : `src/app/api/mcp/[jeton]/route.ts`. `/api/mcp` avec `Authorization: Bearer`
  reste en service pour les agents déjà configurés.
- Pourquoi : claude.ai et ChatGPT ne savent poser aucun en-tête sur un connecteur
  personnalisé. Avec l'en-tête seul, ces deux-là ne pouvaient pas se brancher.
- L'URL vaut mot de passe. Elle n'est affichée que sur `/tableau-de-bord/agents`,
  derrière la session. Elle est renouvelable depuis la même page.

### Inscriptions fermées par défaut

- `comptes.statut` : `en-attente` | `actif` | `refuse`, plus `approuveLe`.
- Une inscription crée le compte **sans ouvrir de session** et affiche un écran d'attente.
- `seConnecter`, `compteConnecte`, `compteParJetonMcp` et `compteParCle` refusent tout
  compte qui n'est pas `actif`. Un compte suspendu après coup perd l'accès au rechargement,
  même avec un cookie encore valable.
- Décision dans `/admin/utilisateurs` (section « Inscriptions en attente »).
- La migration `0012` passe les comptes **déjà existants** en `actif` : sans ça, le
  propriétaire du site serait enfermé dehors.

### Crédits

- `comptes.credits` (300 offerts), `comptes.illimite`, table `mouvementsCredits`
  (une ligne par mouvement, jamais modifiée, avec le solde d'après).
- `src/lib/credits.ts` — partagé avec le worker, donc **pas** de `server-only`.
  Débit en une requête conditionnelle (`WHERE credits >= montant`) : deux vidéos lancées
  en même temps ne peuvent pas faire passer le compte sous zéro.
- Coûts : `connecte` = 10, `worker` = 40. Le canal connecté est moins cher parce que la
  machine de l'utilisateur fait le travail ; le worker nous coûte du calcul et du modèle.
- `demarrer_rendu` refuse avant de produire si le solde est insuffisant. `terminer_rendu`
  en échec et l'annulation depuis le site remboursent, une seule fois (vérifié dans
  l'historique). Outil MCP `solde_credits`.
- Compte `illimite` (le super administrateur) : la dépense est **inscrite et affichée**,
  le solde ne baisse pas et rien ne bloque jamais.
- Visible dans la barre du haut, et en détail dans « Mon compte ».

## 13. Rendu serveur des vidéos écrites par l'agent (depuis le 2026-12-15)

**Le principe, décidé par l'utilisateur :** l'agent de l'utilisateur (Claude, ChatGPT, Cursor…)
fait tout le travail intelligent : format, script, découpage, et le **code** de la vidéo (une
page HTML). Notre serveur fait le travail mécanique : photographier la page, poser la voix,
livrer le MP4. **L'utilisateur n'installe rien** ; il importe seulement sa voix off. Le worker
n'appelle aucune IA dans ce chemin. `preparer_poste` est supprimé.

```
agent ── demarrer_rendu (crédits) ── envoyer_scene(html, durée, dimensions)
                                          │ page + fichiers → R2 rendus/<compte>/<rendu>/
                                          ▼
                         /api/rendu-serveur/lancer   (répond 202, travaille dans after())
                                          │
            ┌─────── Méthode 2 d'abord : MORCEAUX ───────┐
            │ N fonctions /api/rendu-serveur/morceau en   │
            │ parallèle, 3 s de film chacune → mp4 sur R2 │
            │ un essai de plus pour chaque morceau raté   │
            │ puis assemblage (concat + voix) → R2        │
            └───────────────┬────────────────────────────┘
                            │ au moindre échec
            ┌───────────────▼────── Méthode 1 : SANDBOX ──┐
            │ Vercel Sandbox (4 vCPU, 40 min max) : installe│
            │ Chromium + ffmpeg, rend tout, dépose par URL  │
            │ signée, appelle /api/rendu-serveur/fini       │
            └───────────────┬───────────────────────────────┘
                            ▼
            finaliser() : videos, projet « monté », rendu « reussi », facture à la durée réelle
            echouer()   : rendu « echoue », crédits rendus
```

- **Contrat de la page** : `window.rendre(t)` synchrone, `window.pret` (promesse) si elle charge
  des fichiers, 3 min au plus. Donné à l'agent dans la réponse de `demarrer_rendu`
  (`page_a_ecrire`), pas dans les instructions de connexion (coût en jetons).
- **Chaque problème est signalé** (`probleme.signale`, visible dans `/admin/activite`) **et**
  écrit dans le journal du rendu : morceau raté, bascule sur la Sandbox, échec final, import de
  voix raté. Même quand le secours réussit derrière.
- **Surveillant** : `etat_rendu` relance la Sandbox si les morceaux sont muets depuis 7 min
  (fonction coupée par Vercel), et clôt en échec une Sandbox muette depuis 45 min.
- **Jetons internes** : HMAC de l'identifiant du rendu avec `AUTH_SECRET`. Les routes
  `/api/rendu-serveur/*` sont hors Clerk (`src/proxy.ts`).
- **Binaires** : en ligne, `@sparticuz/chromium` + `ffmpeg-static` (inclus par
  `outputFileTracingIncludes`, `pnpm-workspace.yaml` autorise le script de `ffmpeg-static`) ;
  en local, le Chromium de Playwright et le ffmpeg de la machine.
- **Voix** : `/api/projets/<dossier>/voix` la convertit en MP3 et la range sur R2
  (`projets.voix`). Plus rien n'est écrit sur le disque du serveur, qui est en lecture seule en
  ligne (c'était la cause de l'erreur `ENOENT mkdir /var/task/projets/...` de `creer_projet`).
- **Sandbox et authentification** : en ligne, jeton OIDC de Vercel automatique. En local,
  `vercel env pull` (jeton valable 12 h).
- Fichiers : `src/lib/rendu-serveur/` (`outils`, `morceaux`, `sandbox`, `finir`, `surveiller`),
  `src/app/api/rendu-serveur/` (`lancer`, `morceau`, `fini`), `src/lib/voix.ts`.

### 13 quater. Faceless One ne garde pas les vidéos (décision du 2026-12-15)

- La vidéo finie va dans `rendus/<compte>/<rendu>/<fichier>.mp4`, comme la page et les morceaux.
  `finaliser` crée une **fiche** dans `videos` (`statut = "livree"`, `url = null`) et note dans
  `rendus.scene.livraison` le lien, l'heure d'expiration (24 h) et les crédits payés.
- `etat_rendu` donne le lien à l'agent avec la consigne : un agent qui écrit sur l'ordinateur
  (Claude Code, Cursor…) l'enregistre dans le dossier ouvert (il demande lequel s'il le faut),
  puis appelle **`video_recue`**, qui efface aussitôt la vidéo. Un agent de discussion (Claude en
  ligne, ChatGPT) donne le lien à l'utilisateur, à télécharger dans les 24 h.
- Effacement : `video_recue`, sinon `nettoyerLivraisons` (appelé au passage par `etat_rendu`),
  et en dernier filet la règle R2 `faceless-rendus-24h` (tout `rendus/` effacé au bout d'un jour,
  posée par `scripts/r2-regle-rendus.ts --poser`). Ne rien ranger d'autre sous `rendus/`.
- Mes créations affiche la fiche (titre, durée, crédits, date, « Livrée à votre agent »), sans lecteur.

### 13 bis. La voix d'abord (décision du 2026-12-15)

- **Depuis le 2026-12-22, la voix est une étape automatique** : l'agent écrit le script, `creer_voix`
  (`src/lib/voix-ia.ts`, OmniVoice dans l'espace Hugging Face privé, variable `HF_TOKEN`) la crée avec la voix
  choisie dans le projet. Pas de bouton ni de page « voix » : la personne donne une idée, elle reçoit une vidéo.
  Limite gratuite : 5 min de carte graphique par jour (environ 10 min de voix).
- **Système général (2026-12-22)** : un format = des données (`montage`), un style = une allure, un seul moteur les dessine.
  L'agent envoie ses scènes (`ecrire_plan`, champ `scenes`), sans code, pour tous les formats : 2D, 3D, foot, cartes et extraits vidéo.
  La 3D se dessine sans carte graphique sur le serveur : morceaux d'une seconde (`lourde`) et image calculée aux trois quarts (`ECHELLE_3D`).
  Musique et bruitages : fabriqués par `faceless/kit/son.js` au moment d'assembler (`src/lib/rendu-serveur/son.ts`), plus besoin du PC.
  Ajouter un format ou un style : `docs/ajouter-un-format.md`.
- Voix importée (toujours possible, ou si le service est arrêté) : l'agent donne à l'utilisateur un
  prompt prêt à coller dans le générateur de son choix (texte exact + direction de voix), puis
  l'utilisateur importe le MP3 : carte du projet dans Mes créations, « Importer la voix ».
- À l'import, le serveur **transcrit** la voix (Whisper : Groq, puis OpenAI en secours ; clés de
  /admin/cles) et range texte, phrases et mots avec leurs temps dans `projets.voix`.
- L'agent lit `lire_voix` et **découpe le montage sur ce qui est dit** avant d'écrire la page.
  Jamais de montage dans le vide.
- `envoyer_scene` refuse sans voix, sauf formats sans voix (`FORMATS_SANS_VOIX` dans
  `src/lib/mcp/serveur.ts` : motivation, pub-produit-3d). La durée suit celle de la voix.
- Durée maximale d'un rendu : 15 min. Les morceaux grandissent avec la durée (≈ 60 au plus).

### 13 ter. Durée choisie = durée exacte (décision du 2026-12-15)

- Dans le studio, la durée se choisit parmi celles du format, en durée libre (« Autre », 15 min
  au plus) ou « Selon la voix » (aucune durée : la vidéo dure comme la voix off).
- Une durée choisie **fait loi, sans tolérance** : 2 min = 120 s. Le script est calibré à
  150 mots par minute. Une voix plus longue (elle serait coupée) ou plus courte de plus d'une
  seconde (fin muette) est refusée par `envoyer_scene`, sauf si l'utilisateur accepte l'écart
  (`accepter_ecart_duree`) : la vidéo suit alors la voix.
- Dans tous les cas, la facture suit la durée réelle de la vidéo livrée ; le journal du rendu
  affiche « Vidéo prête : 2 min · 10 crédits ».
- **Crédits vérifiés avant de produire** (`creditsPourVideo`, `src/lib/credits.ts`) : dès l'import
  de la voix (carte du projet et panneau Créer), dans `lire_voix`, puis dans `envoyer_scene`.
  Message : « Cette vidéo va durer 2 min 30 s, soit 13 crédits. Il vous en reste 8 : crédits
  insuffisants, vous ne pouvez pas la générer. » Durée prise en compte : la durée choisie, sinon
  celle de la voix.

## 14. Plan de montage, bibliothèque partagée, reprise (2026-12-15)

- **Plan de montage** (`src/lib/plan-montage.ts`, moteur `faceless/kit/moteur-village.js` ; l'ancien, `moteur-blocs.js`, reste pour revenir en arrière) : pour un format qui a un
  moteur (`MOTEURS`, pour l'instant `histoire-blocs`), l'agent n'écrit plus de code. `ecrire_plan` (personnages +
  une ligne par plan), puis `rendre_plan` : le serveur fabrique la page, les sous-titres (transcription, sinon
  champ `dit` réparti sur les blocs de parole) et lance le rendu comme `envoyer_scene`.
- **Mondes et trames** (`src/lib/mondes.ts`, `faceless/kit/village-univers.js`) : pour que deux vidéos « Histoire en
  blocs » ne se ressemblent pas, le serveur tire un monde (village, ville sous la pluie, Paris la nuit, ville des tours,
  grande ville, quartier, quartier africain, montagne, désert), une trame d'histoire et des prénoms, en évitant ceux des
  dernières vidéos du compte. Ordre : style choisi, puis mots du sujet, puis le moins utilisé. Rangé dans
  `projets.reglages.monde` (`"univers|trame|noms"`). L'IA ne choisit jamais. Ajouter un monde : une entrée dans chacun des
  deux fichiers, plus son nom dans les styles de `formats/formats.json`.
- **L'IA n'écrit que l'histoire** (`src/lib/realisateur.ts`, `src/lib/production.ts`) : un récit (personnages, moments) ;
  le serveur fait la voix, le cadrage, les plans et le rendu. Essai local : `scripts/recit-local.ts`.
- **Un seul outil MCP pour fabriquer** (`creer_video`, `src/lib/mcp/creer-video.ts`, 2026-12-23) : 1er appel avec le
  sujet → projet créé + guide court ; 2e appel avec `dossier` et `histoire` → vérification, crédits, `lancerProduction`.
  Les 15 anciens outils (`creer_projet`, `ecrire_plan`, `envoyer_scene`…) sont cachés par la liste `ANCIENS` de
  `serveur.ts` : leur code reste tant que l'essai en ligne n'est pas concluant. La liste des outils passe d'environ
  9 600 à 3 800 jetons.
- **Studio sans agent** (`POST /api/rendus`, canal `site`, 2026-12-23) : « Créer la vidéo » passe par la même chaîne ;
  l'IA du site écrit l'histoire (ou garde le script collé depuis ChatGPT). La vidéo reste dans Mes créations. Refusé
  avant paiement : plus de 3 minutes, et les formats qui partent de vraies vidéos. Tant que la page est ouverte,
  `surveillerCompte` relance un rendu muet.
- **Machine de rendu** (2026-12-23) : tout passe par la Sandbox. Les morceaux en parallèle (`RENDU_MORCEAUX=1`) sont
  coupés : sur le plan gratuit de Vercel, les fonctions ont 2 Go et 1 cœur, partagés entre plusieurs morceaux (mémoire
  épuisée), un morceau 3D d'une seconde prend 140 s, et le quota (4 h de calcul par mois) dépassé met tout le site en
  pause. Mesuré sur la Sandbox (4 cœurs, 5 h par mois) : 900 images 3D en 8 min 25, soit environ 0,5 h de calcul pour
  30 s de vidéo. La 3D est dessinée à 24 images par seconde. Suivre avec `npx vercel billing usage`.
- **Bibliothèque partagée** (table `pieces`, code sur R2 `kit/pieces/<slug>.js`, `src/lib/pieces.ts`) :
  `chercher_pieces` liste nos kits + les pièces des agents ; `ajouter_piece` range SEULEMENT la pièce qui manque
  (module `export default function (outils, o)`, sans import ni réseau). Tous les comptes la réutilisent.
  Retirer une pièce : `statut = 'retiree'`.
- **Reprise** : le plan est rangé au fil de l'eau (R2 `brouillons/<compte>/<projet>.json`). `demarrer_rendu` sur un
  projet qui a déjà un rendu en cours le rend avec ce qui est fait, sans prélever deux fois.
- **Abandon** : un rendu d'agent sans nouvelle depuis 3 h et sans scène est fermé et remboursé
  (`fermerRendusAbandonnes`, appelé au passage par demarrer_rendu, etat_rendu, lister_rendus).
