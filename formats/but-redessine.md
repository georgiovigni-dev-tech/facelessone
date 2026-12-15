# But redessiné (chaîne Faceless IA créative)

Analyse d'origine : `faceless/ANALYSE_LOT_20261215-1605.md` (famille D, 4 vidéos).

## Le principe
L'utilisateur donne **la vidéo d'un vrai but**. On la reproduit **exactement** en dessin animé :
mêmes joueurs, mêmes déplacements, mêmes passes, même angle de caméra, même trajectoire du ballon.
5 à 10 s, 9:16, **sans voix ni texte**. Le plaisir vient de reconnaître le but.

## L'entrée : la vidéo du but (obligatoire)
- Pas de vidéo source → pas de vidéo. Ne jamais inventer un but, ni une action « à peu près ».
- Couper la source sur l'action seule : du dernier contrôle utile jusqu'au ballon au fond du filet
  (ou à l'arrêt du gardien). Pas de ralenti, pas de replay, pas de célébration.
- La durée finale = la durée de l'action dans la source, à la même vitesse.

## Calquer l'action (avant d'écrire la scène)
1. Extraire les images de l'action à 10 i/s en pleine taille (`ffmpeg -vf fps=10`).
2. Sur chaque image, relever en coordonnées 0 à 1 du cadre : chaque joueur visible (équipe, position
   des pieds, sens du corps, jambe qui frappe), le gardien, le ballon, et les lignes du terrain.
3. Compter les joueurs image par image : un joueur qui entre ou sort du cadre entre ou sort aussi du dessin.
4. Relever le mouvement de caméra (panoramique, zoom) : il se rejoue en déplaçant tout le terrain.
5. Ne décrire aucune action lue sur une vignette : tout geste se vérifie sur l'image en pleine taille.

## Image
- **Couleurs pleines** (par défaut) : gazon vert uni (#5b8f3a), lignes blanches, but blanc avec filet gris,
  tribune réduite à une bande sombre et un ciel gris clair. Joueurs en aplats aux couleurs des maillots,
  contour noir de 3 px, visages sans traits.
- **Trait noir sur blanc** : même dessin, sans aucun remplissage, façon croquis.
- Les joueurs bougent par poses clés tirées des images relevées, interpolées entre elles ; le ballon
  suit sa trajectoire relevée, avec une petite ombre au sol.
- Une signature discrète en bas au centre (le nom de la chaîne de l'utilisateur), rien d'autre.

## Interdits
- Logos de clubs, sponsors, noms de joueurs ou numéros lisibles : seules les couleurs des maillots restent.
- Aucun son de la source (commentaires, ambiance) : musique libre de droits ou silence.
- Aucun ajout : pas de flèche, pas de texte, pas de score.

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Tout est dessiné en HTML/CSS/SVG dans `scene.html`, piloté par `window.rendre(t)` uniquement.
- Les positions relevées sont écrites dans la scène sous forme de tableau de poses (temps → positions).

## Exemple fait et vérifié (2026-12-15)
`projets/ex-but-redessine/` → `sorties/ex-but-redessine.mp4` (3,8 s) : but de Gavi, Barça-Celta (42e min). Relevé automatique à 10 i/s (caméra par corrélation de phase sur la pelouse, joueurs par couleur de maillot, pistes recollées) dans `releve.js` ; ballon relevé à la main sur les images en pleine taille. Le cadre suit le ballon comme la référence `64641037`.
