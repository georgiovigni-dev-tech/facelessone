# Ajouter un format ou un style

Règle générale : **un format est une donnée, un style est une donnée, et un seul moteur les dessine.**
L'agent n'écrit jamais de code : il écrit le script, puis une courte liste de scènes.

- Le **format** décide de la structure : scènes possibles, déroulé, sous-titres, durée, rythme.
- Le **style** décide de l'allure : couleurs, polices, matière, façon d'apparaître.
- Tout format « plan de scènes » marche avec les 230 styles de la bibliothèque et avec ses propres styles.

## Ajouter un format

1. Écrire ses règles dans `formats/<slug>.md` (surtout la partie « Script »).
2. L'ajouter dans `formats/formats.json` (`nom`, `accroche`, `format`, `regles`, `etapes`, `styles`…) et dans sa chaîne (`formats/chaines.json`).
   Avec `"catalogueStyles": "formats/lemo-styles.json"`, il accepte aussi les 230 styles.
3. **C'est tout.** Sans autre réglage, le système décide seul :
   - toujours un plan de scènes. « 3D » ou « mannequin » dans son nom ou sa technique → les scènes 3D viennent en premier ;
     « vraies images », « extraits » → la scène `extrait` (vidéo fournie par l'utilisateur) ; « dessin animé » → 3D dessinée.
   - Les couleurs viennent du nom du style : « Fond vert menthe, encre bleu nuit, accent orange ».
4. Vérifier, puis envoyer :

```bash
npx tsx scripts/sync-format.ts <slug> --voir          # dit comment il sera monté, n'écrit rien
npx tsx scripts/tester-formats.ts <dossier> <slug>    # une image par scène, dans chaque style du format
npx tsx scripts/sync-format.ts <slug>                 # envoie en base (le site le voit aussitôt)
```

### Le régler plus finement (facultatif) : le champ `montage`

```json
"montage": {
  "moteur": "motion",
  "scenes": ["titre", "chiffre", "comparaison", "fin"],
  "deroule": "accroche en chiffre, puis preuve, puis question",
  "sous_titres": "bas",
  "progression": true,
  "allure": { "base": "papier", "accent": "#e4572e" },
  "allures": { "Nom exact d'un style du format": { "fond": "#0d0d12", "accent": "#ffd23f" } }
}
```

- `moteur` : `motion` (plan de scènes), `blocs` (personnages en blocs), `page` (l'agent écrit la page ; plus aucun format n'en a besoin, à éviter).
- `scenes` : celles montrées à l'agent en premier. Tous les types sont dans `src/lib/plan-motion.ts` (`SCENES_MOTION`) et, pour la 3D, le foot, la carte et les extraits, `src/lib/plan-3d.ts` (`SCENES_3D`).
- `rendu3d` : `argile`, `habille`, `toon` ou `croquis` (`rendus3d` pour le choisir par style). `allure_libre: true` : l'agent relève les couleurs d'une référence.
- `sous_titres` : `"bas"`, `"centre"` ou `false`. `sans_voix: true` si le format n'a pas de voix.
- Le schéma complet est `montageSchema` dans `src/lib/montage-format.ts` ; `sync-format.ts` refuse un profil faux.

## Ajouter un style à la bibliothèque

1. L'ajouter au catalogue (`formats/lemo-styles.json` ou `formats/explainer-styles.json`) avec son image d'exemple.
2. Calculer son allure à partir de cette image : `tools/allures_styles.py <dossier des images>` → `formats/styles-allures.json`.
3. Vérifier : `npx tsx scripts/tester-formats.ts <dossier> styles`.

Un style absent de `styles-allures.json` ne casse rien : ses couleurs sont lues dans son nom.

## Ajouter un type de scène

Une entrée dans `scenesPlus` (`faceless/kit/scenes-motion.js`), sa ligne dans `SCENES_MOTION` et ses champs dans
`sceneMotionSchema` (`src/lib/plan-motion.ts`), un exemple dans `scripts/tester-formats.ts`. Puis `npx tsx scripts/sync-kit.ts`.
Tous les formats et tous les styles l'ont aussitôt.

## Faire une vidéo ici, en local

```bash
uv run tools/voix.py <dossier> --voix homme-age                                    # voix, sans limite
"$HOME/whisper-env/Scripts/python.exe" -I tools/mots.py audio/<dossier>.mp3 projets/<dossier>/mots.json
npx tsx scripts/monter-plan.ts <dossier>                                           # projet.json + plan.json → page
tools/faire_video.sh <dossier>                                                     # musique, bruitages, rendu
```

## Limites

- Un style de la bibliothèque donne ses couleurs, ses polices, sa matière et sa **manière de dessiner** (`maniere` : craie, gravure, verre, bande dessinée…,
  `faceless/kit/manieres.js`). Il ne recopie pas les dessins précis de son film d'exemple.
- `extrait` lit un fichier vidéo en `https` accessible à tous. Un lien YouTube ou Google Drive n'est pas un fichier : il est refusé.
- La 3D se limite aux gestes, objets et décors de la liste (`src/lib/plan-3d.ts`) ; un objet absent s'affiche avec un pictogramme en relief.
