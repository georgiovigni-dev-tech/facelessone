# Mettre Faceless One en ligne

Tout ce qu'il faut faire, dans l'ordre. Rien ici ne peut être fait à ta place : chaque étape
demande **tes comptes** (hébergeur, Cloudflare).

---

## 0. La licence Lemo : rien à faire

Décision du 2026-12-07 : **usage personnel**. Tu héberges Faceless One pour toi seul, les
inscriptions restent fermées, personne ne paie. Ce n'est pas un service commercial, donc la
clause « non commercial » des 99 styles Lemo-Opuscar ne pose pas de problème, et il n'y a
aucune licence à demander.

Ce qui tient toujours, et qui n'a rien à voir avec le commerce : **aucun `.md` de la
bibliothèque Lemo n'entre dans ce dépôt, ni dans la base, ni dans une réponse de l'API.** Les
noms de styles se citent (ce sont des faits), les descriptions non. C'est une règle de
redistribution, pas de commerce.

Le jour où tu voudrais vendre l'accès à d'autres, il faudrait reprendre la question :
`docs/lettre-licence-lemo.md` garde le brouillon et le détail des licences, à toutes fins
utiles.

---

## 1. L'hébergement : Francfort, comme la base

La base est à `aws-eu-central-1` (Francfort) depuis le 2026-12-07. **Le serveur doit y être
aussi.** C'est là que se joue la vitesse :

| | serveur ↔ base | toi ↔ serveur |
|---|---|---|
| Serveur aux États-Unis | ~90 ms × chaque requête | ~250 ms |
| **Serveur à Francfort** | **~1 ms** | **~180 ms, une seule fois** |

`vercel.json` fixe déjà `"regions": ["fra1"]`. Sur un autre hébergeur, choisir Francfort.

---

## 2. Les variables d'environnement

À recopier depuis `.env`, **sauf** `DATABASE_URL` qui doit pointer sur la base de production.

| Variable | À quoi ça sert |
|---|---|
| `DATABASE_URL` | Base Neon (pooled) |
| `DATABASE_URL_UNPOOLED` | Base Neon (directe) — pour les migrations |
| `AUTH_SECRET` | Signature des cookies de session. **En générer un NOUVEAU pour la production**, différent du local |
| `R2_ACCOUNT_ID` · `R2_ACCESS_KEY_ID` · `R2_SECRET_ACCESS_KEY` · `R2_BUCKET` · `R2_PUBLIC_URL` | Stockage des médias (Cloudflare R2) |
| `FO_ADMIN_EMAIL` · `FO_ADMIN_PASSWORD` | Le compte super administrateur |
| `POLY_PIZZA_API_KEY` | Modèles 3D |

⚠ **`AUTH_SECRET` doit être différent en production.** Avec le même, un cookie fabriqué en
local ouvrirait une session en ligne.

Pour en générer un :

```
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

---

## 3. Les migrations

À lancer **une fois**, depuis ta machine, en pointant sur la base de production :

```
npx drizzle-kit migrate
```

À refaire à chaque nouvelle migration. Ce n'est pas automatique au déploiement, exprès :
une migration doit être une décision.

---

## 4. Après la première mise en ligne

1. **Se connecter** avec `FO_ADMIN_EMAIL` / `FO_ADMIN_PASSWORD`, puis **changer le mot de passe**.
2. Aller dans **Agents IA** : l'URL MCP y porte maintenant le vrai domaine, plus `localhost`.
   La recopier dans chaque agent déjà branché — l'ancienne ne marchera plus.
3. Vérifier que `/admin/utilisateurs` est bien refusé à un compte non administrateur (il doit
   renvoyer une page 404, pas une page d'erreur).
4. Vérifier le flux d'autorisation : brancher claude.ai sur l'URL `/api/mcp` (sans jeton) et
   confirmer que l'écran d'autorisation s'affiche.

---

## 5. Ce qui restera à faire après la mise en ligne

### Le paiement n'est pas branché

Personne ne peut acheter de crédits. Les offres de `/tarifs` sont affichées, mais aucun
encaissement n'existe. Aujourd'hui les crédits s'ajoutent **à la main** depuis
`/admin/utilisateurs`.

Ce n'est pas bloquant tant que les inscriptions restent fermées : personne d'autre ne peut
entrer. Le jour où tu ouvres, il faudra :

1. Un compte chez un encaisseur (Stripe, Lemon Squeezy, Paddle…).
2. Une page de paiement par offre.
3. Un *webhook* qui appelle `crediter()` de `src/lib/credits.ts` à chaque paiement reçu, et
   une recharge mensuelle pour les abonnements.

`src/lib/credits.ts` est déjà prêt pour ça : `crediter(compteId, montant, { motif: "achat" })`
écrit le mouvement et met le solde à jour. C'est le seul point à brancher.

### Le canal automatique

Le site ne fabrique pas encore de vidéo tout seul : il faut le worker décrit dans
`docs/architecture-rendu.md` (étapes 4 à 8). Sans lui, seuls les utilisateurs ayant leur
propre agent IA peuvent produire.

---

## 6. Rappel : les inscriptions sont fermées

Toute inscription arrive en `en-attente` et n'a **aucun** accès : ni connexion, ni serveur
MCP. Les demandes s'approuvent dans `/admin/utilisateurs`. C'est voulu — ne pas « réparer »
ce comportement en croyant à un bug.
