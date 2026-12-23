# Catégorie 1 : Histoire 3D en blocs (chaîne Faceless IA créative)

Lire d'abord `formats/faceless.md`. Analyse détaillée : `faceless/ANALYSE_VIDEO_PRO.md`.

- **9:16 · 1080x1920 · 1 min 30 à 3 min** (plus d'1 minute, c'est la condition pour être payé sur TikTok).
- Voix off à la 1re personne (enfant, ado ou adulte selon le héros), voix différentes pour les autres personnages.

## Histoire : une façon de raconter différente à chaque vidéo
Chaque exemple envoyé par l'utilisateur raconte autrement : ne jamais tout ramener à « Dans cette ville… Moi, c'est… ».
Le serveur choisit le monde et la trame (`src/lib/mondes.ts`) et écarte ceux des dernières vidéos :
- **La règle absurde** : règle, 4 exemples drôles, héros gêné, échecs, retournement de la règle, chute qui boucle (exemple 13224c07).
- **Les deux camps et la triche** : gagnants / perdants, le plus faible enquête, ruse, victoire, mystère final (exemple 4349af6e).
- **Le monde à l'envers** : conteur, l'interdit normal ailleurs, face-à-face avec le chef, une seule phrase renverse tout (exemple 93bf4faa).
- **De tout en bas à tout en haut** : on monte les niveaux, « et moi… », évènement énorme, objet trouvé, fin ouverte (exemple 9bc568a5).
- **Le défi impossible** : tout le monde sait faire sauf l'étranger, entraînement jour par jour, réussite, surprise (exemple abd19754).
- **Le choix du cœur** : un pouvoir utilisable une fois, promesse, sacrifice, secret révélé (exemple d75e08b1).
- **Le premier qui…** et **Le mystère** : créées dans le même esprit.
Phrases très courtes, humour à froid, un gag ou une réaction à presque chaque plan.

## Mondes
Un monde par vidéo (`faceless/kit/village-univers.js`) : village en fête, ville sous la pluie, Paris la nuit, ville des tours,
grande ville, quartier (têtes rondes), quartier africain, village sous la neige, cité du désert. Il change le ciel, les
bâtiments, le sol, la météo, les visages, la foule et les sous-titres. Le style choisi par l'utilisateur impose le monde.

## Image
- Moteur : `faceless/kit/moteur-village.js` (plan de montage, aucun code à écrire). Il suit la référence `13224c07` (« interdit de dire non ») : cubes simples, yeux noirs, grand ciel bleu, soleil chaud, couleurs franches, lointain flou.
- **L'expression change à chaque phrase** ; tenue, coiffure et chapeau disent le métier. Palette vive, décor rempli, foule vivante.
- **Un plan toutes les 2 à 3 s** : plans larges, plans moyens, beaucoup de gros plans visage, vues à la place du personnage. La caméra bouge doucement dans chaque plan. L'action tombe sur le mot.
- Habillage : sous-titres mot par mot (blancs, contour noir, mots importants en jaune), étiquette de chapitre en haut à gauche, carton nom + métier, chronomètre, calendrier, tampon, onomatopées, Z Z Z, notes de musique.

### Série participative (ajoutée le 2026-12-15, lot 20261215-1605 : « Silow City » `109f7e44`, `10f9ca52`, `aeb264b1`)
Variante à proposer pour fidéliser : **un même décor et un même personnage fixe d'un épisode à l'autre**
(ex. un poste de douane de nuit et son douanier), seule la saison change (sapins, lanternes, aurore boréale).
Des **pseudos d'abonnés** s'affichent dans des étiquettes au-dessus des personnages (« TOI », « @pseudo ») :
le public devient personnage et commente pour apparaître. Fin sur un écran « EN LIVE » + le compte.
Les pseudos sont ceux que l'utilisateur fournit, jamais inventés au nom de vraies personnes.

## Script et son (mesurés sur les références, 2026-11-30 : `faceless/ANALYSE_SCRIPTS_SONS.md`)
- Phrases de **5 à 9 mots** ; une relance toutes les 10 à 15 s ; refrains ; chiffres de progression ; chute qui fait revoir ou commenter.
- **Voix : 3,3 à 3,8 mots/s** (ElevenLabs vitesse 1,1-1,2, respirations coupées), présente 85 à 99 % du temps, aucun blanc de plus de 0,35 s (sauf un seul, voulu, avant la chute d'un drame).
- Voix d'ado ou de jeune adulte pour la comédie ; grave et plus lente (≈ 3 mots/s) pour le drame.
- -14 LUFS, voix compressée ; musique 8-10 dB sous la voix (au-dessus seulement si elle fait partie de l'histoire) ; **un bruitage par changement d'image** (50 à 95 par minute).
