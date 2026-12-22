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

## Calquer l'action (avant d'envoyer la scène)
1. Regarder l'action en pleine taille, image par image (une image toutes les 0,3 à 0,5 s suffit).
2. Pour chaque image, placer sur le terrain, **en mètres** : chaque joueur visible (équipe, position des pieds),
   le gardien et le ballon. x va de 0 à 105 dans le sens de l'attaque, y de 0 à 68. Se repérer sur les lignes :
   surface de réparation = 16,5 m du but et 40,3 m de large, petite surface = 5,5 m, point de penalty = 11 m,
   rond central = 9,15 m de rayon.
3. Compter les joueurs : seuls ceux qu'on voit sont dessinés.
4. Envoyer le tout dans `releve` (scène `foot3d`) : `joueurs` = une piste `[t, x, y]` par joueur, `ballon` = `[t, x, y, hauteur]`.
   Le moteur anime les courses, la frappe, le plongeon et la caméra entre ces points.
5. Ne décrire aucune action lue sur une vignette : tout geste se vérifie sur l'image en pleine taille.

## Image
- **Couleurs pleines** (par défaut) : gazon vert uni (#5b8f3a), lignes blanches, but blanc avec filet gris,
  tribune réduite à une bande sombre et un ciel gris clair. Joueurs en aplats aux couleurs des maillots,
  contour noir de 3 px, visages sans traits.
- **Trait noir sur blanc** : même dessin, sans aucun remplissage, façon croquis.
- Les joueurs suivent les positions relevées ; le ballon suit sa trajectoire relevée, avec une petite ombre au sol.

## Interdits
- Logos de clubs, sponsors, noms de joueurs ou numéros lisibles : seules les couleurs des maillots restent.
- Aucun son de la source (commentaires, ambiance) : musique libre de droits ou silence.
- Aucun ajout : pas de flèche, pas de texte, pas de score.

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Une seule scène `foot3d` avec `releve`, dessinée par le moteur commun : aucune page à écrire.

## Exemple fait et vérifié (2026-12-15)
`projets/ex-but-redessine/` → `sorties/ex-but-redessine.mp4` (3,8 s) : but de Gavi, Barça-Celta (42e min). Relevé automatique à 10 i/s (caméra par corrélation de phase sur la pelouse, joueurs par couleur de maillot, pistes recollées) dans `releve.js` ; ballon relevé à la main sur les images en pleine taille. Le cadre suit le ballon comme la référence `64641037`.
