# Ce que l'utilisateur attend : des blocs « presque réels »

104 vidéos de référence regardées (8 images chacune, sans le son). Toutes ne sont pas à suivre.

## Modèles à viser (`faceless/lots/20261208-0848-etude/`)
`13224c07` (matières, ciel, pavés), `93bf4faa` (lumière chaude, nuit), `4349af6e` (cheveux, pluie), `abd19754` (cheveux, doigts, vitrines).
À ne pas suivre : `fa8c0153` (images IA fixes).

## Ce qui fait la différence
1. Matières avec relief : laine, jean, bois, pierre, cheveux. Jamais une couleur unie et lisse.
2. Personnages finis : cheveux en plusieurs mèches, doigts, poches, boutons, coutures.
3. Soleil chaud et net, ombres marquées, vrai ciel.
4. Décor plein : volets, balcons, stores, vitrines, guirlandes, foule, un objet au premier plan.
5. Cadrages : contre-plongée, gros plan avec fond flou, une action ou un gag à chaque plan.
6. Rythme : la plupart des bons modèles changent de plan toutes les 1,7 à 2,5 s.

## Essai
`projets/essai-qualite/` (6 s, 3 plans, sans son) : `matieres.js`, `personnages.js`, `decor.js`, `scene.html`.
Rendu : créer `build/`, puis `node tools/render.js projets/essai-qualite` (73 s pour 180 images sur le PC).
Le moteur du site (`faceless/kit/bloc.js`, `moteur-blocs.js`) n'est pas modifié : attendre la validation de l'utilisateur.
