# Faceless One

Studio de vidéos « sans visage » : Shorts, documentaires, énigmes, histoires, quiz…
L'utilisateur choisit un format, décrit son idée, et la vidéo est produite (script, voix,
images, sous-titres, montage). La production se pilote depuis le site ou depuis n'importe
quel agent IA compatible MCP (Claude, ChatGPT, Gemini…).

En ligne : https://facelessone.vercel.app

## Pile technique

| Rôle | Outil |
|---|---|
| Site | Next.js 16 (App Router), React, Tailwind v4, shadcn/ui |
| Base de données | Neon (Postgres, Francfort) + Drizzle ORM |
| Connexion | Clerk (Google, Facebook, e-mail), formulaires maison |
| Médias | Cloudflare R2 |
| Paiement | Moneroo et FedaPay (activables séparément) |
| Agents IA | Serveur MCP intégré (`/api/mcp`), OAuth 2.1 |
| Rendu automatique | Worker Node (`worker/`) : Playwright, FFmpeg, file d'attente dans Neon |
| Hébergement | Vercel, région `fra1` |

## Démarrer en local

```bash
pnpm install
cp .env.example .env      # puis remplir les valeurs (voir plus bas)
npx drizzle-kit migrate   # crée ou met à jour les tables
pnpm dev                  # http://localhost:3000
pnpm worker               # optionnel : rendu automatique des vidéos
```

## Variables d'environnement

À poser dans `.env` en local et dans les réglages du projet sur Vercel. Ne jamais les
committer : `.env*` est ignoré par git.

| Variable | Rôle |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Connexion à Neon |
| `AUTH_SECRET` | Chiffre les clés stockées en base. Identique en local et en ligne (même base). |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Connexion Clerk |
| `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_PUBLIC_URL`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Stockage des médias |
| `FO_ADMIN_EMAIL` | Adresse du super administrateur |

Les autres clés (IA, voix, paiement) se posent dans l'interface `/admin/cles` et sont
chiffrées en base.

## Organisation du code

```
src/app/            pages et routes (accueil, studio, admin, API, MCP, OAuth)
src/components/     composants d'interface
src/lib/            logique métier (crédits, rendus, MCP, paiement, R2, session)
src/db/             schéma Drizzle
drizzle/            migrations SQL
formats/            définition des formats de vidéo
worker/             worker de rendu automatique
docs/               documentation détaillée
```

## Fonctionnement

- **Accès fermé** : toute inscription arrive « en attente ». Le super administrateur
  l'approuve dans `/admin/utilisateurs`. Un compte non approuvé n'a accès ni au studio, ni
  au serveur MCP.
- **Crédits** : chaque vidéo consomme des crédits. Le réglage « Plateforme gratuite »
  (`/admin/cles`, activé par défaut) laisse tout le monde produire sans blocage ; la dépense
  reste comptée et visible par le super administrateur uniquement.
- **Serveur MCP** : `https://facelessone.vercel.app/api/mcp`. L'agent s'autorise par OAuth
  ou par l'URL personnelle de la page « Agents IA ». Documentation : `/docs/api/mcp`.
- **Rendu automatique** : réservé aux comptes autorisés par le super administrateur ; les
  autres produisent leurs vidéos via leur agent IA.
- **Médias** : aucune image ni vidéo dans le dépôt. Les visuels publics sont servis depuis R2.

## Mise en ligne

```bash
npx vercel deploy --prod
```

Détails (variables, migrations, worker) : `docs/mise-en-ligne.md`.
Architecture du rendu : `docs/architecture-rendu.md`.
