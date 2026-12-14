<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Faceless One

**Faceless One est un** logiciel en ligne (SaaS) qui fabrique des vidéos « sans visage » pour YouTube, TikTok, Instagram et Facebook. Le créateur choisit un format de vidéo, donne un titre (ou colle un script), et son agent IA (Claude Code, ChatGPT, Kimi, Cursor…) écrit, cale la voix, monte les images et rend la vidéo finie. Le créateur n'a jamais à apparaître à l'écran ni à savoir monter.

> Ce fichier décrit le produit Faceless One. Le pipeline historique de rendu vidéo (scènes `scene.html`, Whisper, Playwright, FFmpeg, Three.js) est documenté dans `docs/rendu-video.md`.

## 1. Le problème résolu

Les chaînes « sans visage » (documentaires, énigmes, Shorts éducatifs, argent, motivation…) doivent publier souvent, avec des règles précises : structure du script, rythme, style d'image, voix. Faire ça à la main prend des heures par vidéo. Faceless One range ces règles dans des **formats** réutilisables et confie la production à l'agent IA du créateur, qui suit l'avancement en direct.

## 2. Les mots du projet

- **Compte** : un utilisateur. Rôle `admin` (le créateur de la plateforme, super administrateur) ou `membre`.
- **Chaîne** : une chaîne de publication du compte (nom, couleur, comptes YouTube/TikTok/Instagram/Facebook). Elle contient ses formats et ses projets. Rien ne se mélange entre chaînes.
- **Catalogue** : chaîne spéciale (`type = "catalogue"`), pas une vraie chaîne : c'est l'ensemble des catégories de vidéos de la plateforme, copié à chaque nouveau compte.
- **Format** (ou catégorie) : une recette de vidéo (Documentaire 3D, Short 3D, Énigme illustrée, Histoire en blocs, Démonstration chiffrée, Motivation, Tableau blanc…). Il contient ses **règles** (texte markdown), ses **étapes** de production et ses **options** (durées, styles, voix, texte à l'écran, orientation 9:16 / 16:9 / 1:1).
- **Projet** : une vidéo en cours. Titre, réglages, notes, étapes cochées au fil du travail (sujet, script, voix, images, montage, publication), dossier de fichiers `projets/<dossier>/`.
- **Vidéo** : le fichier final rendu (`sorties/<dossier>.mp4`).
- **Voix off** : fichier audio déposé par le créateur (souvent généré sur ElevenLabs), converti en MP3, mesuré, puis transcrit pour caler les images mot par mot.
- **Références** : vidéos d'autres chaînes déposées par lots, pour en tirer de nouvelles règles.
- **Performances** : captures de statistiques (YouTube, TikTok…) envoyées par le créateur, analysées par son agent.

## 3. Comment on crée une vidéo

Trois façons de lancer une vidéo :

1. **Studio, onglet « Créer une vidéo »** : format, durée, format d'image, réseaux, titre, style, voix, voix off facultative, notes, puis « Créer la vidéo ».
2. **Studio, onglet « Avec ChatGPT »** : écrire le sujet, copier les prompts du format dans ChatGPT, recoller toute la réponse (script A, images B, vérification C), déposer la voix, puis « Créer le projet et préparer la demande ». La réponse est enregistrée dans `projets/<dossier>/CHATGPT.md` et les étapes « sujet » et « script » sont cochées.
3. **Directement par l'agent IA**, via le serveur MCP (section 5).

Ensuite, le projet est créé en base et sur disque, et une **demande** prête à coller à l'agent est copiée (ex. « Génère la vidéo du projet X… voix : audio/X.mp3 (2 min 41 s) »). L'agent produit la vidéo (script, découpage, images 3D ou illustrées, calage sur la voix, rendu Whisper + Playwright + FFmpeg + Three.js) et dépose `sorties/<dossier>.mp4`. Le studio vérifie toutes les 4 secondes s'il y a du nouveau et montre l'avancement (étapes, aperçu des images rendues), puis la vidéo lisible.

## 4. Les écrans

### Public

- `/` : page d'accueil au format de heygen.com, avec nos couleurs (clair, noir, orange) et notre police Geist : ruban de vraies vidéos, formats, « de l'idée à la vidéo », studio, formats d'image, rétention, outils, agents IA, nouveautés, créations, cas d'usage, FAQ.
- `/tarifs` : Gratuit 0 $, Créateur 29 $/mois, Pro 49 $/mois, Entreprise sur devis ; annuel = 2 mois offerts ; tableau comparatif et FAQ.
- `/connexion`, `/inscription`.

### Espace connecté (`/tableau-de-bord/…`), un studio inspiré de Higgsfield

- **Accueil** (orientation, catégories, projets à reprendre), **Créer** (panneau de création à gauche, historique en direct à droite, filtré par catégorie), **Mes chaînes**, **Mes créations** (projets et vidéos, lecteur plein écran), **Performances**, **Références**, **Agents IA** (clé API et instructions par agent), **Mon compte**.
- Le consentement à l'entraînement se règle **uniquement** dans le menu du compte (avatar).

### Console super admin (`/admin`, réservée au rôle admin, 404 pour les autres)

- Accueil (indicateurs), Utilisateurs (avec suppression), Réalisations de tous les comptes, Entraînement, Activité (journal).

## 5. Les agents IA (MCP)

- Serveur MCP sur `/api/mcp`, protégé par une clé `fo_live_…` propre à chaque compte.
- Neuf outils : lister chaînes et formats, lire les règles, créer des projets, cocher des étapes, déposer des vidéos, lire les performances (captures renvoyées en images), enregistrer une analyse.
- Compatible avec tout agent MCP. Le produit est présenté comme « piloté par tes agents IA », jamais par un seul agent.
- Chaque action (studio ou agent) est notée dans la table `journal`.

## 6. Architecture technique

- **Next.js 16** (App Router, server actions), React 19, Tailwind 4, composants **shadcn/ui** (base-ui), icônes lucide.
- **Postgres sur Neon** via **Drizzle ORM** : schéma `src/db/schema.ts`, migrations `drizzle/` (`npx drizzle-kit generate` puis `migrate`). Tables : `comptes`, `chaines`, `formats`, `projets`, `videos`, `journal`, `performances`, `entrainements`, `echantillons`, `suppressions`.
- **Authentification maison** : mot de passe scrypt, cookie de session `fo_session` signé HMAC, `src/proxy.ts` protège `/tableau-de-bord` et `/admin`.
- **Fichiers** : restés sur disque, dans les mêmes dossiers que l'ancien studio, pour que les scripts de rendu continuent de marcher (`src/lib/atelier.ts`). L'admin utilise la racine du projet ; chaque autre compte a son espace isolé `espaces/<compteId>/`. Médias servis par `/api/medias/…` (propriété vérifiée). Extraits publics de la page d'accueil : `vitrine/`, servis par `/api/vitrine/<nom>`.
- **Images** : Cloudflare R2 prévu (clés d'accès pas encore fournies).
- **Rendu** : aujourd'hui sur la machine où travaille l'agent. Décision prise : à terme **sur nos serveurs**, avec un MCP distant, pour que le client ne voie jamais le code.
- Lancer en local : `npx next dev -p 3000`. Types de routes : `npx next typegen` avant `npx tsc --noEmit`.

## 7. Comptes, isolement, données

- Un nouveau compte reçoit une copie figée du catalogue (règles, formats), sans les chaînes personnelles de l'admin ni ses vidéos. Les chaînes personnelles de l'admin ne sont jamais partagées.
- Chaque compte ne voit que ses projets, voix, vidéos, références et performances.
- La suppression d'un compte (par l'utilisateur ou par l'admin) efface tout. L'admin ne peut pas être supprimé.

## 8. Apprentissage (entraînement filtré)

Les créations des utilisateurs **n'entraînent jamais le modèle directement**. Chaîne filtrée sur le modèle des grands laboratoires (`src/lib/entrainement.ts`) :

1. **Consentement** coché par défaut, révocable ; retrait = effacement immédiat de tout ce que le compte avait apporté.
2. **Collecte** des seules créations terminées depuis au moins 7 jours.
3. **Nettoyage** : e-mails, téléphones, liens, @comptes et numéros masqués ; ni fichiers ni identifiants réels.
4. **Filtres** qualité, sécurité, doublons.
5. **Examen humain** par le super admin (approuver / rejeter).
6. **Version du jeu** avec les seuls approuvés (`train.jsonl`, `eval.jsonl` = 10 % mis de côté, `FICHE.md`). Le réentraînement d'un modèle reste une décision manuelle.

## 9. Ce qui n'est pas encore fait

- Aucun paiement branché ; les limites des offres sont proposées mais pas appliquées dans le studio.
- Rendu pas encore sur nos serveurs, pas de MCP distant public.
- Clés R2 manquantes (pas encore de photos sur R2).
- Le catalogue copié aux comptes est figé : un compte existant ne reçoit une règle modifiée par l'admin que si l'admin clique « Publier les règles à jour ».
- Certains extraits de la page d'accueil montrent encore le logo d'une chaîne personnelle : à remplacer.
- Niche « publicités » (spots de marque) prévue plus tard.

## 10. Règles de travail pour un agent IA sur ce projet

- Répondre et écrire **en français**.
- Ne modifier **que** ce que la demande concerne. Si une autre partie du site devrait changer (landing, studio, admin…), le signaler et demander d'abord. À la fin, lister les fichiers touchés.
- Ne jamais mélanger les catégories ni les chaînes dans une même liste sans filtre.
- Visuels : uniquement de vraies photos ou de vraies images extraites des vidéos ; pas d'illustrations de remplissage, pas de faux témoignages, pas d'adresses ni de chiffres inventés.
- Garder le style de la marque : clair, noir, orange, police Geist.
