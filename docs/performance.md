# Pourquoi le site était lent, et ce qui a été fait

Mesuré le 2026-12-07 avec `npx tsx scripts/mesurer-lenteur.ts`. À relancer après chaque
changement : ne jamais optimiser sans chiffre avant/après.

## La cause

```
Latence d'un aller-retour vers Neon : 251 ms (médiane sur 5 essais)   [avant]
                                      197 ms                           [après Francfort]
Premier appel après inactivité      : 730 à 850 ms (réveil du compute)
```

La base était à **`aws-us-east-1` (Virginie)** et le site est utilisé depuis l'**Afrique de
l'Ouest**. 251 ms, c'est le temps physique du trajet. Aucun code ne descend sous ce seuil :
la seule façon d'aller plus vite est de **ne pas faire la requête**.

Une page du studio enchaînait jusqu'à **9 requêtes, en série** : environ **2,3 secondes**
de réseau avant le premier pixel.

### Ce qui n'était PAS la cause

Le disque. L'hypothèse de départ était que `etatLocal` coûtait cher (il lit des fichiers
pour chaque projet, dont `readdirSync` sur `build/frames`). Mesure : **1 ms pour 12 accès**.
Faux coupable. À surveiller quand même si un jour `build/frames` contient des milliers
d'images : `readdirSync` ne sert qu'à compter, et son coût grandit avec le dossier.

## Ce qui a été corrigé

| Problème | Correction | Gain |
|---|---|---|
| `compteConnecte()` appelé 2 fois par page (layout + page) | `cache()` de React : mémorisé pour la durée d'UNE requête | ~250 ms |
| La barre du haut chargeait tous les formats et tous les projets pour afficher un chiffre | `compterEnCours()` : une requête légère, sans les formats | ~500 ms |
| `formats` puis `projets` en série, alors qu'ils sont indépendants | `projetsDeChaine()` séparé de `assemblerCreations()` → `Promise.all` | ~250 ms |
| La page d'accueil redemandait `regles` dans une 2ᵉ requête | `regles` vient déjà de `formatsDe` : requête supprimée | ~250 ms |
| Chaînes et formats relus à chaque affichage alors qu'ils changent une fois par mois | `"use cache"` + `cacheTag`, invalidé à l'écriture (`src/lib/cache.ts`) | ~500 ms |

Chemin critique attendu : **~2,3 s → ~500 ms**, et ~250 ms quand le cache est chaud.

## Règles à tenir

1. **Jamais deux requêtes en série si elles ne dépendent pas l'une de l'autre.** `Promise.all`.
2. **Toute écriture sur les chaînes ou les formats appelle `src/lib/cache.ts`.** Sinon
   l'utilisateur ne voit pas sa modification pendant une minute.
   - depuis une server action : `majChaines` / `majFormats` (visible tout de suite) ;
   - depuis une route ou un outil MCP : `oublierChaines` / `oublierFormats`.
   - `scripts/sync-format.ts` et `scripts/import-db.ts` tournent hors de Next : ils ne
     peuvent pas invalider. Le `cacheLife("minutes")` les couvre.
3. **La session n'est pas mise en cache entre requêtes**, exprès : c'est l'authentification,
   et le solde de crédits doit être juste. Elle coûte une requête par page, assumée.

## Ce qui reste à gagner

### 1. Base rapprochée — FAIT le 2026-12-07

Mesure réelle depuis Cotonou, avant de décider :

```
Virginie  (aws-us-east-1)    : 247 ms
Francfort (aws-eu-central-1) : 186 ms      → 25 % de gain
```

(L'estimation initiale de « deux fois moins » était fausse : le gain est d'un quart.)

Fait :
1. Nouveau projet Neon `faceless-one-eu` (`odd-paper-01634777`) en `aws-eu-central-1`.
2. Schéma créé : `DATABASE_URL_UNPOOLED=<cible> npx drizzle-kit migrate`.
3. Données copiées : `scripts/copier-base.ts` (lecture seule sur la source, essai à blanc
   d'abord, puis `--ecrire`). 61 lignes, 16 tables.
4. Contrôle : comptage ligne à ligne des deux côtés (chaînes, formats, projets, vidéos) —
   identiques. Le script de contrôle était un jet unique, il a été supprimé depuis.
5. `.env` basculé sur Francfort.
6. **2026-12-07 : l'ancien projet `faceless-one` (us-east-1) est supprimé.** Les comptages
   étaient identiques des deux côtés au moment de la suppression. Neon garde un projet
   supprimé récupérable 7 jours ; passé ce délai, il n'y a plus de retour en arrière, et
   les lignes `# ANCIEN_…` du `.env` ont été retirées.

⚠ Il n'y a donc **plus de copie de secours**. La seule sauvegarde est celle de Neon
(historique de 6 h sur la branche). Avant toute opération risquée sur la base, prendre un
instantané (`create_snapshot`) ou une branche.

### 2. Le réveil du compute

`suspend_timeout_seconds: 0` (réglage par défaut) : après inactivité, la première requête
paie 500 à 600 ms de réveil. Le cache réduit le nombre d'occasions de le payer. Le
supprimer vraiment demande un compute toujours allumé, donc un forfait payant.

### 3. Redis ?

**Pas utile aujourd'hui.** Un Redis hébergé serait aussi loin que la base : on remplacerait
250 ms par 200 ms. Le cache de Next, lui, répond en 0 ms car il est dans le processus.
Redis deviendra utile le jour où plusieurs instances du site devront partager un cache —
pas avant.

## Vérifier après changement

Les mesures ne valent que sur un serveur **relancé**. Un `next dev` démarré avant une
modification de `.env` garde l'ancienne base et ne prouve rien.

```
taskkill /PID <pid> /F     # l'ancien serveur, si besoin
npm run dev
npx tsx scripts/mesurer-lenteur.ts
```
