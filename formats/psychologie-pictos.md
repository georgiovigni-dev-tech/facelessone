# Psychologie en pictogrammes (chaîne Faceless IA créative)

Analyse d'origine : `faceless/ANALYSE_LOT_20261215-1605.md` (famille B, 3 vidéos) et
`faceless/ANALYSE_LOT_20261208-0848.md` (famille E : `8fbaacb8`, `c9863912`).

## Le principe
Une voix calme explique **une seule idée de psychologie du quotidien** (couple, habitudes, sommeil,
motivation, solitude) en 40 s à 1 min. Ce n'est ni une comparaison ni un discours de motivation :
c'est une explication, qui finit sur une phrase qui fait réfléchir.

## Script
- Accroche : un comportement que tout le monde reconnaît (« Moins tu as envie de sortir, moins tu sors. »).
- Milieu : le mécanisme, en phrases courtes ; ce que la personne croit (« ce n'est pas de la paresse »),
  puis ce qui se passe vraiment.
- Fin : une phrase simple qui retourne l'idée. Pas d'« abonne-toi ».
- Aucune étude inventée : si un chiffre ou une recherche est cité, il doit être vrai et vérifié.

## Image
- Fond gris-noir (#1c1c1e) avec un léger halo plus clair au centre. **Une seule couleur d'accent : le rouge** (#e5484d).
- Personnages : **bonshommes au trait blanc, sans visage**, tête ronde, corps en rectangle allongé.
  Ils bougent peu : un pas, une tête qui tourne, un personnage qui rétrécit ou s'efface.
- Un objet-symbole par idée, au trait blanc : téléphone + loupe, cerveau à engrenages, ADN, horloge,
  calendrier L M M J V S D, porte, escalier, cercle « passé / présent / avenir ».
- Petits compteurs en police à chasse fixe (« JOUR 7 », « 14 M ») ; tampon rouge (« PARESSE ») ;
  mot barré en rouge dans une pastille pour dire « ce n'est pas ça ».

## Texte
- En haut, deux lignes : une petite phrase en capitales à chasse fixe, très espacée, gris clair ;
  dessous, **le mot fort en très grosses capitales condensées**, blanc, qui s'écrit mot à mot
  (le mot qui arrive est gris, puis devient blanc).
- Calé sur la voix, une seule idée à l'écran à la fois.

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Tout est dessiné en HTML/CSS/SVG dans `scene.html`, piloté par `window.rendre(t)` uniquement.
- Un changement visuel toutes les 2 à 4 s ; traits qui se dessinent, entrées nettes, jamais de fondu gratuit.
- Ne pas emprunter les couloirs ni les compteurs de la catégorie Motivation : ici, un seul tableau à la fois.

## Exemple fait et vérifié (2026-12-15)
`projets/ex-psychologie-pictos/` → `sorties/ex-psychologie-pictos.mp4` (10 s, sans voix) : « Moins tu as envie de sortir, moins tu sors. » Polices : Anton (mot fort) et Space Mono (petite ligne), dans `assets/fonts/`.
