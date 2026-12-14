# Analyse du lot « Vidéo pro » (2026-11-30)

Lot : `faceless/lots/20261130-0047-video-pro/` (7 vidéos verticales). Planches d'images, coupes et transcriptions : `_analyse/`.

| Fichier | Durée | Plans | Sujet | Technique |
|---|---|---|---|---|
| 85acb0c1 | 2 min 06 | 44 | « Allô Doudou » : 30 s sans danser pour 1 M € (Bernard, comptable) | 3D blocs |
| 887cc0f2 | 2 min 16 | 47 | « Quand quelqu'un meurt, il revient une journée » (drame, chute finale) | 3D blocs |
| 9d20e5b4 | 1 min 49 | 63 | La ville qui fait toujours la fête, l'emballeur de burgers | 3D blocs |
| aa6425b8 | 2 min 51 | 98 | « Personne n'a le droit de dormir », le gamin du fond | 3D blocs |
| b7889ab3 | 1 min 48 | 46 | « Le premier qui se réveille est roi », le chat Gratin | 3D blocs |
| bc99d3b0 | 1 min 01 | 24 | Comment construire un restaurant qui tourne (vue en coupe) | 3D blocs |
| fa8c0153 | 31 s | 8 | « Tout le monde est locksé » (son à la mode) | **Images IA fixes**, pas de 3D |

6 vidéos sur 7 sont de la vraie 3D faite en code (Three.js ou équivalent). La 7e (fa8c0153) est une suite d'images IA fixes, de moins bonne qualité : ce n'est pas le modèle à suivre.

---

## 1. L'histoire : c'est elle qui fait la vue, pas seulement l'image

**Formule commune (5 vidéos sur 6)** :
1. **« Dans cette ville, [règle absurde]. »**, dite dès la 1re seconde (« personne n'a le droit de dormir », « le premier qui se réveille devient roi », « quand quelqu'un meurt, il revient une journée »).
2. **Montrer la règle en 4-6 exemples rapides et drôles**, un plan chacun (le chauffeur de bus, le gardien pendant le penalty, le livreur, le maire en plein mariage, même mamie, même le chien).
3. **« Moi, c'est [prénom], [métier]. »** : un héros ordinaire avec un défaut ou un manque (Bernard danse au pire moment ; le plus gros dormeur de la ville).
4. **Un enjeu personnel** (sa petite sœur Léa qui ne dort pas, son chat Gratin envoyé à la fourrière, 1 M €).
5. **Un méchant ou un rival** (Enzo qui « gagne tout », Brice qui triche, le maire).
6. **Un plan avec une progression chiffrée** (« Jour 1 : 0,4 s. Jour 10 : 8 s. Jour 20 : 25 s »), affichée à l'écran.
7. **Un climax avec un compte à rebours** (chronomètre, minuit pile).
8. **Une solution maligne** qui retourne la règle (s'endormir à minuit pile pour se réveiller à minuit une ; la voix qui endort passée à la télé du maire).
9. **Une fin qui boucle ou qui surprend** (« Et le pire dans tout ça ? J'adore cette chanson. », « C'est moi qui ne suis jamais remonté. », « je me suis réveillé au dépôt de bus »).

**Le ton** : 1re personne, phrases très courtes, humour à froid (« Le chat va bien. Le chat a chaud. »), répétitions qui reviennent comme un refrain (« Pli, pli, rentre, roule »).
**La durée** : 1 min 50 à 2 min 50, soit plus d'1 minute. C'est la durée exigée par le programme de rémunération TikTok (Creator Rewards) : ces vidéos sont faites pour être payées sur TikTok et sur YouTube.

**2e formule, « l'ingénieur » (bc99d3b0, restaurant tournant)** : « Si tu [idée]… Mais [problème]. Alors tu [solution]. » répété 7 fois, puis « Félicitations ! Tu viens de construire… ». C'est exactement le registre de **Docs Et Faits** (« Comment … marchait vraiment ») : à reprendre aussi pour cette chaîne.

---

## 2. L'image : ce qui les rend « pro »

### Personnages (la plus grosse différence)
- **Fabriqués en code, pas téléchargés** : têtes et corps en **boîtes aux coins arrondis**, façon jouet / Roblox. Toujours le même gabarit, ce qui donne une identité forte.
- **Un visage dessiné et expressif** : yeux, sourcils, bouche, joues roses, **larmes**, **gouttes de sueur**, yeux fermés, sourire, dents serrées, surprise. **L'émotion change à chaque phrase** : c'est ce qui rend l'histoire vivante.
- **La bouche bouge quand le personnage parle** (ouverte / fermée selon la voix).
- **Des accessoires qui disent qui ils sont** : casquette, haut-de-forme, lunettes, couronne, cravate rouge du comptable, tablier, écharpe de maire, bonnet à pompon.
- **Des poses et des gestes simples mais justes** : danser, s'asseoir, porter, tomber à genoux, lever les bras, pleurer, dormir la tête penchée.
- **Des foules** (50 à 200 personnages) pour la place, la fête, le bus.

### Décors
- **Construits pour chaque histoire** : rue de maisons colorées, mairie, bus scolaire (vu de l'intérieur), salon, restaurant, place avec enceinte géante, lac gelé, ville vue du ciel.
- **Palette vive et propre** : couleurs saturées mais douces, ciel bleu, montagnes au loin. Chaque vidéo a sa couleur dominante (jaune et orange pour la fête, bleu nuit et neige pour le drame).
- **Accessoires fabriqués pour l'histoire** : panneau « RÉSISTE À ALLÔ DOUDOU », affiche « ON RECRUTE », cadran du chronomètre, réveils, télé « CONTRÔLE RÉVEIL », plaque dorée « LE PREMIER QUI SE RÉVEILLE EST ROI ».

### Lumière et rendu
- **Ombres douces** et **occlusion ambiante** (les coins et les contacts sont légèrement assombris) : les objets sont posés au sol au lieu de flotter.
- **Profondeur de champ** sur les gros plans (arrière-plan flou) : effet « caméra de cinéma ».
- **Ambiances lumineuses** : jour franc, coucher de soleil orange, nuit bleue avec fenêtres allumées et guirlandes, faisceau blanc venu d'en haut pour la scène de la mort.
- Une **légère lueur** (bloom) seulement sur les lampes, les étoiles et les feux d'artifice.

### Caméra et rythme
- **Un plan toutes les 2 à 3 s** (44 à 98 plans par vidéo), **un plan = une phrase**.
- Valeurs de plan très variées : plan d'ensemble de la ville, plan moyen, **gros plan visage** (très fréquent, pour l'émotion), **vue subjective** (les mains qui tiennent le téléphone, le burger posé sur le comptoir), plongée, vue du ciel.
- Dans chaque plan, la caméra **avance doucement** ou **tourne légèrement** autour du sujet. Rien n'est figé.
- **L'action tombe sur le mot** : le carton de pizzas tombe et le livreur se met à danser pile au moment où la musique démarre.

### Habillage 2D par-dessus la 3D (motion design)
- **Sous-titres mot par mot**, blancs, gras, petit contour noir, au centre de l'image. Certains mots sont en jaune (noms, cris : « DOUDOU ! », « Quoi ?! »).
- **Étiquette de chapitre** en haut à gauche, sur un fond jaune (« L'ENTRETIEN », « MON MARIAGE », « CHAQUE MATIN »).
- **Carton de présentation** façon télévision : « BERNARD / comptable ».
- **Éléments animés** : chronomètre numérique (rouge, puis vert à 30 s), calendrier « JOUR 1 / 10 / 20 / 29 / 30 », tampon « PERDU », jauge « BASSES MAX », « BASS BOOST », « BOUM », « TROP LENT », « PLIE », minuteur « 4 s → 1 s », notes de musique qui flottent, « Z Z Z », confettis, étoiles.
- **Inserts dessinés** : feuille de papier avec un crayon qui écrit (« TÉLÉ → APPEL », « 100 € » barré), plan de la ville.

### Son
- Voix française naturelle (narrateur enfant ou adulte selon l'histoire), voix différentes pour les autres personnages (le maire, le patron).
- Bruitages sur chaque action (pas, chute, « BOUM », chronomètre) et musique qui suit l'émotion.

---

## 3. Comparaison honnête avec ce que je produisais (le Turc, la Corée du Nord)

| | Les vidéos pro | Ce que je faisais |
|---|---|---|
| Personnages | Faits sur mesure, style uniforme, **visage expressif qui change** | Modèles téléchargés (Quaternius), visage vide ou figé, corps raide |
| Émotion | Larmes, sueur, sourire, peur à chaque phrase | Aucune : on ne voit rien sur le visage |
| Décors | Construits pour l'histoire, remplis d'accessoires utiles | Quelques boîtes et matériaux, souvent vides ou sombres |
| Contact au sol | Ombres douces + occlusion : tout est posé | Objets qui flottent (la planche du Turc), ombres dures |
| Couleur | Palette vive, une ambiance par scène | Souvent marron, sombre, peu lisible |
| Caméra | Un plan toutes les 2-3 s, gros plans, vues subjectives | Caméra continue lente, peu de gros plans |
| Habillage | Chronos, calendriers, tampons, étiquettes, textes qui rebondissent | Sous-titres et quelques étiquettes |
| Histoire | Héros, enjeu, rival, compte à rebours, chute | Récit explicatif (bien pour Docs Et Faits, pas pour cette chaîne) |

**En résumé** : ma technique de rendu (Three.js + capture image par image) est la même que la leur. Ce qui manque, c'est **le système de personnages expressifs**, **des bibliothèques de décors et d'accessoires**, **le réglage de la lumière** (ombres douces, occlusion, profondeur de champ), **le découpage en plans** et **l'habillage 2D animé**.

---

## 4. Ce que je dois construire (la nouvelle boîte à outils « kit-bloc »)

1. **Personnage** `perso({ peau, cheveux, haut, bas, accessoires })` : corps en boîtes arrondies articulées (tête, buste, bras, jambes), visage dessiné sur une texture qu'on peut redessiner, **20 expressions** (neutre, joie, rire, triste, pleure, sueur, peur, colère, surprise, dort, clin d'œil, dents serrées…), bouche qui suit le volume de la voix.
2. **Animations** faites en code : marcher, courir, danser, s'asseoir, porter, montrer du doigt, lever les bras, tomber à genoux, dormir, pleurer, sauter. **Foules** avec des variations automatiques.
3. **Décors** : rue, maisons, mairie, place, intérieur (salon, chambre, cuisine), bus, restaurant, magasin, bureau, ville vue du ciel, neige/lac, nuit avec fenêtres allumées.
4. **Rendu pro** : ombres douces, occlusion ambiante, profondeur de champ sur les gros plans, ciel et lumières par ambiance (jour, coucher de soleil, nuit, intérieur chaud), légère lueur sur les sources de lumière.
5. **Découpage** : un tableau de plans calé sur les mots de la voix (comme le modèle hedy-lamarr), avec la valeur du plan, le mouvement de caméra et l'expression des personnages pour chaque plan.
6. **Habillage 2D** : sous-titres mot par mot, étiquette de chapitre, carton nom + métier, chronomètre, calendrier, tampon, jauge, onomatopées, notes, Z Z Z, confettis, feuille de papier avec crayon.
7. **Son** : bruitages calés sur les actions et musique selon l'émotion.

**Ordre de travail** : d'abord un **test de 10 s** (un personnage expressif dans une rue, 4 plans, chrono et sous-titres) pour valider la qualité avec l'utilisateur, puis la boîte à outils complète, puis une 1re vidéo de 1 min 30 à 2 min selon la formule « Dans cette ville… ».
