# Catégorie 2 : Motivation en comparaison (chaîne Faceless IA créative)

Lire d'abord `formats/faceless.md`. Analyse détaillée : `faceless/ANALYSE_MOTIVATION_DEMO.md`.
Référence : Captivioo (TikTok, 80,7 k abonnés, 903 k J'aime ; « Opportuniste vs perfectionniste » 15,6 M vues, « Vie facile vs difficile » 9,6 M, « Motivation vs Discipline part 2 » 4,9 M).

- **9:16 · 1080x1920 · 6 à 60 s**, pensé pour être revu en boucle.
- **Pas de voix.** Musique d'ambiance uniquement (libre de droits). Le sens passe par l'image.

## Le principe
**La même tâche, faite de deux (ou trois) façons, côte à côte.** Le spectateur voit tout de suite laquelle gagne, sans explication.
- Titre de comparaison : « X vs Y » (Motivation vs Discipline, Opportuniste vs perfectionniste, Vie facile vs difficile, Apprendre de ses erreurs ou pas, Travailler dur vs travailler malin, Boulot 9 h-17 h vs ton projet).
- **Une mécanique physique simple et lisible** : pousser un bloc, casser un rocher au marteau, planter des clous, monter un escalier, pousser une brouette dans une pente, poser des briques, utiliser un levier.
- **Une différence de méthode qui produit une différence de résultat visible** : les clous se tordent puis il apprend à frapper droit ; celui qui réfléchit taille le bloc en boule, puis invente le levier.
- **Un compteur** par couloir (Objectifs : 3, Briques : 12, × 15) qui rend l'écart concret.
- **Une phrase** : un titre au début (« Même objectif. », « Trois façons d'y arriver. »), une phrase-leçon à la fin (« Travaille plus malin, pas plus dur. », « Construis ta propre colonne. »).
- Petites touches d'humour : étoiles quand il se tape la tête, ampoule quand il a une idée, bulle « Travaille plus ! ».

## Image
- Personnages-bâtons 3D (`faceless/kit/baton.js`) : membres noirs brillants avec articulations rondes, **tête blanche cerclée de noir** (sans contour elle disparaît sur fond clair), vus de profil. Variante : bonshommes blancs sur fond sombre.
- Monochrome : fond blanc cassé ou gris dégradé, ombres douces, aucun décor inutile.
- Écran coupé en **2 ou 3 couloirs** séparés par une ligne ou une bande noire ; chaque couloir a son étiquette (« Il force. ») et son compteur.
- Typographie sobre, noir sur blanc (ou blanc sur noir).
- Animation lisible : grands gestes, anticipation (le marteau monte haut avant de frapper), répétition en boucle.
- Modèle : `projets/ex-motivation/scene.html` (« Attendre d'être prêt » vs « Commencer maintenant »).

## Son (mesuré, 2026-11-30)
- Pas de voix. Musique calme et régulière autour de **95-100 BPM**, -14 LUFS ; 35 à 80 petits sons par minute (coups de marteau, pièces, impacts, « ting » des compteurs).
- La fin rejoint le début : boucle parfaite, image ET son.
- Le texte se lit en 1 seconde sans le son (titre de 2 à 6 mots, étiquettes de 2-3 mots, une phrase-leçon).

## Nouvelles références (lot 20261130-1137) : les variantes qui marchent
- **Captivioo**, perfectionniste vs opportuniste (60 s) : échelles côte à côte, l'un fabrique ses barreaux un par un avant de monter, l'autre monte et ajoute les barreaux en route.
- **Alpha Motivation**, « 93 % / 6 % / 1 % des gens » (9,5 s, compte à 4,1 M de vues) : 3 couloirs avec **pourcentages**, des bonshommes dorés qui tirent des penalties (93 % n'essaient pas, 6 % essaient une fois, 1 % tirent jusqu'à marquer). **Fond noir, personnages jaune or lumineux, texte anglais court.**
- **Overthinker vs Doer** (13 s) : plongeoirs de nuit devant une ville, l'un hésite au bord, l'autre saute et nage déjà.
- **Discipline vs Talent** (9 s, @Next_Dimension) : rendu 3D réaliste ; escalier numéroté qui s'allume contre escalator ; l'escalator s'arrête, l'escalier continue.
- **You become your circle** (18 s, @moneyinmono) : une seule scène-métaphore ; une corde tire un grimpeur vers le haut, des personnages attachés en bas le retiennent ; phrase finale à la machine à écrire.

Ce qu'il faut retenir :
- 9 à 60 s, aucune voix, musique seule (75 à 145 BPM), un petit son par action ;
- titres en 1 à 3 mots, souvent **en anglais** (international) ;
- deux styles :
  - **clair** (fond blanc, bonshommes noirs) ;
  - **sombre** (fond noir, bonshommes dorés ou blancs lumineux).
