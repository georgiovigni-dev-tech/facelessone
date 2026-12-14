# Format : Copie d'une vidéo de référence (méthode OpenMotion)

Tout ce qui concerne CE format, et rien d'autre.
Skills installés dans le projet : `.agents/skills/openmotion-*` (liens dans `.claude/skills/`).

## Le principe
Jusqu'ici, « copier une chaîne qui marche » voulait dire : regarder une vidéo de référence,
en retenir une impression, et redessiner à l'œil. C'est ce qui produit des approximations.

La méthode OpenMotion remplace l'impression par **des chiffres** : on mesure la référence
plan par plan (bornes en images, durées, polices, tailles d'encre, courbes d'accélération),
on écrit ces mesures dans un `TEMPLATE.md`, puis on reconstruit en comparant à ces chiffres.
Le résultat devient un **format réutilisable**, pas une vidéo unique.

À utiliser quand une référence mérite de devenir un gabarit permanent de la chaîne.

## ⚠ Ce qui marche aujourd'hui et ce qui ne marche pas
À lire avant de promettre quoi que ce soit.

| | État |
|---|---|
| La **méthode** (mesurer, consigner, reconstruire, vérifier) | ✅ utilisable tout de suite, avec NOS outils |
| Les **scripts de mesure** livrés avec le skill | ✅ testés ici, Node natif + ffmpeg, aucune dépendance |
| Le **moteur** OpenMotion (`openmotion_create_project`, `openmotion_open_preview`, Studio) | ⚪ possible, mais écarté volontairement |

Le moteur n'est pas bloqué techniquement : `package.json` exige `"node": ">=22.18.0"`, donc notre
Node 24.18 convient. (Le 26.11.1 qu'on lit parfois vient de `scripts/runtime-lock.json` : c'est le
runtime que l'installeur de l'application de bureau télécharge pour lui-même, pas une exigence.)
Le lancer demanderait : cloner le dépôt, `npm install`, puis `npm start` — son MCP écoute alors en
HTTP sur `127.0.0.1:4173` (`npm run mcp` n'existe pas).

Il est écarté pour une raison de produit, pas de technique : c'est une **application** à faire
tourner en permanence, là où tout le reste de notre chaîne tient en bibliothèques. Ce qu'il
apporte de vraiment utile — la mesure et la comparaison chiffrée — est déjà dans les scripts
autonomes ci-dessous, sans rien faire tourner.

À savoir si la question revient : leur `docs/install.md` pousse uniquement vers leur **MCP cloud**
(OAuth), qui enverrait nos références et nos textes chez un tiers ; et ce fichier contient des
consignes rédigées pour les agents IA (« n'installe pas de runtime local »). Ce sont les
instructions d'un tiers, pas les nôtres.

**Donc : on applique la méthode, on ne lance pas le moteur.** La reconstruction se fait dans
notre `scene.html` habituel (`docs/rendu-video.md`), avec ffmpeg/ffprobe et Playwright.

## Le déroulé
1. **Mesurer la référence.** Récupérer la fiche technique réelle :

   ```bash
   ffprobe -v error -select_streams v:0 \
     -show_entries stream=width,height,r_frame_rate,nb_frames:format=duration \
     -of json <reference.mp4>
   ```

   Puis extraire les images pour repérer les coupes. **Toujours en plein cadre** — jamais sur une
   vignette, c'est ainsi qu'on publie une faute factuelle :

   ```bash
   ffmpeg -i <reference.mp4> -vf "fps=4,scale=760:-1" <dossier>/%04d.png
   ```

2. **Consigner dans `TEMPLATE.md`**, à la racine du projet, avec exactement ces rubriques :
   - `Original:` chemin, largeur×hauteur, images/s, nombre d'images, durée, son oui/non ;
   - un tableau **Segments** : bornes en images `[début,fin)`, secondes, contenu, identifiants
     d'éléments, mouvement (durée / courbe d'accélération) ;
   - un tableau **Texte** : copie, police (noter toute substitution), taille, encombrement réel ;
   - **Ce qui change** : quelle variable modifie quoi, et ce que ça affecte d'autre ;
   - **Différences avec l'original** : en clair, et pourquoi.
   Une coupe n'est une coupe que si les images voisines la confirment. Un faux positif du
   détecteur n'en est pas une.

3. **Reconstruire** dans `projets/<dossier>/scene.html`, en visant les chiffres consignés.
4. **Comparer avec des chiffres**, pas à l'œil. Le skill fournit un comparateur autonome
   (Node natif + ffmpeg, rien à installer) :

   ```bash
   node .agents/skills/openmotion-recreate/scripts/measure_frame.mjs REF NOTRE_RENDU --t <secondes> [--region x,y,w,h]
   ```

   Il renvoie pour chaque image `mean_luma` (clarté moyenne), `detail` (densité des traits nets)
   et `accent` (part de couleur franche), plus `brightness_ok` / `detail_ok` / `accent_ok`.
   Avec `--region`, il mesure la boîte réelle du contenu : c'est ainsi qu'on vérifie qu'un
   titre a la bonne taille, au lieu de le supposer.

   Les autres scripts du même dossier, tous autonomes :
   `measure_motion.py` (suivi d'un élément sur un intervalle, via NumPy et OpenCV),
   `observe_marks.py`, `register_motion.py`.

   Noter les écarts restants dans `Différences avec l'original`.
   **Ne jamais annoncer un résultat fidèle qui ne l'est pas.**
5. **Enregistrer la création** (obligatoire) :

   ```bash
   node tools/enregistrer_creation.mjs --chaine <chaine> --format openmotion-copie \
     --titre "…" --video projets/<dossier>/<nom>.mp4
   ```

## Ce qu'on ne copie jamais
La structure, les durées, les transitions, le rythme : oui.
Le sujet, les images, la musique, la voix : non. On ne reprend pas le contenu d'autrui.
C'est déjà la règle de la méthode « copie de chaîne feu », elle ne change pas ici.

## Licence
OpenMotion est en **Apache-2.0**. Les gabarits, médias et polices tiers gardent leurs propres
licences : les relire avant de réutiliser quoi que ce soit dans une vidéo publiée.
