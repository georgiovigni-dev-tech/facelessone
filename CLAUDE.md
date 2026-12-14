# Faceless One

- Ce dossier = le SaaS **Faceless One** (Next.js 16, Neon + Drizzle, shadcn). Description complète : `AGENTS.md` (à lire seulement si le contexte manque).
- Rendu des vidéos (scènes `scene.html`, Whisper, Playwright, FFmpeg, Three.js, chaînes Docs Et Faits et F360, commandes `make_video.py`) : lire `docs/rendu-video.md` **uniquement** quand on travaille sur une vidéo.
- Rendu des vidéos côté serveur (worker, file d'attente Neon, Claude Agent SDK) : `docs/architecture-rendu.md`. C'est le canal principal depuis le 2026-12-07.
- Accès au SaaS : inscriptions **fermées** (statut `en-attente`, approbation dans `/admin/utilisateurs`), connexion des agents par **URL MCP personnelle** (`/api/mcp/<jeton>`, pas d'en-tête), usage compté en **crédits**. Détail : `docs/architecture-rendu.md` §12.
- Skills vidéo externes : `formats/lemo-studio.md` (99 styles Lemo-Opuscar — ⚠ aucun `.md` de cette bibliothèque dans le dépôt, la base ou l'API : les noms de styles se citent, les descriptions non. Pas de licence à demander : usage personnel) et `formats/openmotion-copie.md` (méthode de mesure d'une référence + comparateur `measure_frame.mjs`, sans dépendance). Règle d'intégration d'un skill externe : `docs/poste-de-travail.md`.
- Chaque `projets/<dossier>/projet.json` a un champ `chaine` : ne jamais mélanger les règles de deux chaînes ni de deux formats.
- Mise en ligne (hébergement à Francfort, variables, migrations, ce qui manque encore) : `docs/mise-en-ligne.md`.
- Lenteur / optimisation : `docs/performance.md`. Base à ~195 ms (Neon eu-central-1, Francfort depuis le 2026-12-07) → jamais deux requêtes en série sans raison, et toute écriture sur chaînes/formats passe par `src/lib/cache.ts`. Mesurer avec `npx tsx scripts/mesurer-lenteur.ts`.
- Ne modifier que ce que la demande concerne ; signaler et demander avant de toucher une autre partie du site.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
