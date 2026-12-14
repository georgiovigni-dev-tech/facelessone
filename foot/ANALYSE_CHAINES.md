# Chaîne Football : analyse des chaînes de référence

Analyse faite le 2026-11-23 sur les 10 lots de `foot/lots/` : 21 captures de 8 chaînes et 5 vidéos.
Méthode : lecture des captures (titres, vues, miniatures, bannières), planches d'images pour chaque vidéo, comptage des coupes (FFmpeg) et transcription des voix (Whisper).

## Les 8 chaînes en bref

| Chaîne | Abonnés / vidéos | Langue | Type | Meilleurs scores vus |
|---|---|---|---|---|
| **LE COACH** (@le_coach_tactique) | 115 k / 450 | FR | Analyses tactiques avec voix (14-18 min) + Shorts tactiques | Barça 1-2 Real : 142 k ; Vitinha : 89 k ; City 2-4 PSG : 69 k |
| **NOTSR7** (@Notsrr7) | 4,37 M / 1,1 k | EN | Shorts « histoire » sans voix (musique + textes) | Cubarsí's Flashback Tackle : 2,1 M ; Don't Mess With Rodrygo : 1 M |
| **L7 Football** (@L7shorts) | 2,63 M / 798 | EN | Shorts compilations à thème, sans voix | When Olise Gets Bored : 714 k ; 0/10 Skills : 572 k |
| **Blaugrana Zone** (@blaugranazone1) | 22 k / 71 | EN | Shorts « edits » d'un seul club (Barça) | Lamine Yamal is a MAGICIAN : 393 k ; Raphinha 26/27 is INSANE : 292 k |
| **MNcompsJR** (@MNcompsJR) | 2,04 M / 139 | EN | Compilations longues d'UN joueur (12-16 min) | Neymar 100+ WOW Skills : 13 M ; Yamal Most Complete Player : 671 k |
| **TKHD** (@TKHD.) | 3,53 M / 69 | titres FR | Compilations longues à thème (8-15 min), sans voix | Moments drôles à l'entraînement : 82 M ; Meilleurs arrêts de gardien : 77 M |
| **XOFooty** (@XOFooty) | 110 k / 56 | EN | Shorts « COOKED » : vraie action + image IA moqueuse | Footballers Getting COOKED… : jusqu'à 1,1 M |
| **False Nine** (@FalseNine_) | 27,8 k / 1,2 k | EN/FR | Tout et n'importe quoi | Khaby Lame : 7,1 M ; le reste : 41 vues à 44 k |

## Ce que montrent les vidéos

### 1. LE COACH : « Barça 1-2 Real : Mourinho a-t-il piégé le Barça, ou le Barça s'est piégé tout seul ? » (17 min 55, 142 k)
- **Accroche (0 à 25 s), mot pour mot** : « La 87e au Camp Nou, un partout. Tout le monde pense que ça va finir sur un partage des points, et puis Mbappé frappe, son centième but avec le Real, à la 88e minute. Et le Real gagne au Camp Nou pour la première fois depuis 2021. Le Real n'était pas favori, Mourinho revenait pour son premier Clasico, et pourtant voilà comment ce match a basculé. Je te montre ce que chaque équipe a fait de bien, et exactement où ça s'est joué. »
  → On commence par la FIN (le but décisif), puis le paradoxe (pas favori, et pourtant), puis la promesse (« je te montre où ça s'est joué »).
- **Déroulé** : les duels clés (Bellingham sur Rodri, Silva sur Pedri, Cucurella sur Yamal), puis chaque action importante dans l'ordre du match, puis le but final expliqué, puis la conclusion (« Mourinho a réussi… Flick n'a pas su… »).
- **Narration** : sa propre voix, en tutoiement (« je te montre », « regarde cette action »), ton passionné, quelques blagues (« Coucou, c'est moi »). Il explique POURQUOI un choix a été fait (Silva contre Pedri : « il faut un milieu avec le même QI tactique »).
- **Images** : vraies images du match en plan large, avec des dessins tactiques faits au logiciel LiveTag Pro : cercles-projecteurs sur les joueurs, traits entre joueurs, flèches de course, noms sur étiquettes, reste de l'image en noir et blanc.
- **Fin** : « Dis-moi ce que t'as pensé dans les commentaires, et surtout qui va remporter le prochain Clasico. […] C'est le Coach, ciao ! » (signature).
- **Miniature** : visage expressif de l'entraîneur ou d'un joueur + dessins tactiques sur le terrain + 3 mots en capitales blanches, un mot en rouge (« LE BARCA PIÉGÉ ! », « FLICK A TOUT LU ? », « 3 BUTS EN 30 MIN »).
- **Titre** : « Score : question choc ou résumé en une phrase » (« City 2-4 PSG : Paris met 3 buts en 30 minutes, tremble ensuite, mais gagne à la force du mental »).

### 2. LE COACH, Short « Pourquoi Luis Enrique est le MEILLEUR COACH AU MONDE ! » (70 s, vertical)
- **Accroche** : « Je vais te montrer pourquoi Luis Enrique est le meilleur coach au monde actuellement. Il a réalisé un petit changement tactique à la mi-temps pour remporter la Supercoupe d'Europe. Si tu ne l'as pas vu, alors reste concentré, je vais te le montrer de suite. »
- **Corps** : le problème en 1re mi-temps (Doué en « 9,5 » manque de précision) → le changement (Dembélé entre et prend ce rôle, Doué monte en attaque) → le but décisif de Doué sur passe de Dembélé.
- **Fin** : « N'est pas coach qui veut. Est-ce que toi aussi tu penses que… ? Donne-moi ton avis dans les commentaires et abonne-toi. »
- **Images** : photo du coach avec le trophée (2 s), puis le match en vue tactique (cercles, traits) : un seul long plan qui avance, presque pas de coupes.
- **Leçon** : la même analyse que la vidéo longue, en version « Pourquoi [personne]… » de 70 s. C'est exactement le format que tu proposes (« Pourquoi Raphinha… »).

### 3. NOTSR7, « Cubarsí's Flashback Tackle 🥶🔥 » (23 s, 2,1 M)
- **Pas de voix** : seulement une musique tendue. Toute l'histoire est racontée par les images et des textes courts.
- **Histoire en 3 temps** :
  1. Le passé (0-5 s) : Cubarsí se fait humilier sur un but (étiquettes « NEVES », « CUBARSÍ », flash rouge), puis « CUBARSÍ REMEMBERED SOMETHING ».
  2. Le présent (6-20 s) : « WORLD CUP FINAL 2026, SPAIN VS ARGENTINA », Enzo fait une faute sur Cubarsí, Cubarsí le poursuit, puis tacle en « REPLAY ».
  3. La chute (21-23 s) : « FLASHBACKS HIT 🥶 », écran coupé en deux, le tacle d'aujourd'hui en haut, l'humiliation d'avant en bas.
- **Montage** : 11 coupes en 23 s (une toutes les 2 s), étiquettes de noms avec flèche, flash de couleur, mention « REPLAY », ralenti sur le moment fort, filigrane de la chaîne.
- **Leçon** : un Short foot qui cartonne raconte une HISTOIRE (revanche, humiliation, réaction), pas juste une action. Le titre dit le nom du joueur + l'idée en 3 mots + 2 émojis.

### 4. XOFooty, « Footballers Getting COOKED and DESTROYED 🥶🔥 Part 39 » (33 s)
- Pas de voix, musique. 13 coupes en 33 s.
- Chaque gag = une vraie action (un joueur se fait dribbler ou tomber) puis la même pose transformée en image IA absurde (toboggan aquatique, cage de MMA, avion en feu, Ballon d'Or).
- Série numérotée (« Part 39 ») : même titre à chaque fois, on enchaîne les épisodes.
- **À éviter pour nous** : fabriquer des images IA de vrais joueurs = contenu trompeur sur de vraies personnes, signalement « contenu modifié » obligatoire sur YouTube et risque de retrait.

### 5. TKHD, « Moments drôles à l'entraînement » (9 min 33, 82 M)
- Pas de voix : son d'origine + musique. 199 coupes en 9 min 33 (une toutes les 3 s).
- Une seule idée par vidéo, éternelle (pas liée à l'actualité) : « Moments drôles à l'entraînement », « Meilleurs arrêts de gardien », « Buts inoubliables de la Coupe du monde », « Cartons rouges inoubliables ».
- Seulement 69 vidéos mais 3,53 M d'abonnés : chaque vidéo est un « best of » que les gens regardent pendant des années.
- Miniature : UNE émotion forte en gros plan (visage qui rit, mains sur la bouche), parfois une flèche ou un chiffre (« 45 m »), un émoji.

## Titres : ce qui revient

| Modèle | Exemples vus | Chaînes |
|---|---|---|
| « Score : question ou basculement » | Barça 1-2 Real : Mourinho a-t-il piégé le Barça… ? | Le Coach |
| « Pourquoi [personne] est… » | Pourquoi Luis Enrique est le MEILLEUR COACH AU MONDE ! | Le Coach |
| « Comment [coach] a fait de [joueur]… » | Comment Luis Enrique a fait de Vitinha le cerveau… | Le Coach |
| « The reason [joueur]… » (= « La raison pour laquelle… ») | The Reason Fans Love Lamine Yamal ; The reason Messi is soo Protected 😂 | NOTSR7 |
| « [Joueur] + mot fort » | Lamine Yamal is a MAGICIAN 🪄🔥 ; Yamal DESTROYED Madrid 💀 | Blaugrana Zone |
| « Don't mess with / Never… » | Don't Mess With Rodrygo 💀 ; Never Prank Brazilian Footballers | NOTSR7 |
| « When [joueur] gets bored » | When Olise Gets Bored 😂 | L7 |
| « [Thème] inoubliables de l'histoire du football » | Cartons rouges inoubliables… ; Buts inoubliables… | TKHD |

Règles communes : le **nom d'un joueur star** est presque toujours dans le titre ; un **mot en capitales** porte l'émotion (MEILLEUR, INSANE, PIÉGÉ) ; en Short, 3 à 6 mots + 1 ou 2 émojis.

## Comment ça captive

1. **Un joueur star connu de tous** : Yamal, Mbappé, Ronaldo, Messi, Cubarsí, Raphinha. Les vues suivent le joueur.
2. **Une émotion, pas un fait** : revanche, humiliation, génie, injustice, rire. Le fait seul (« il a fait un tacle ») ne suffit pas.
3. **Commencer par le moment fort** : Le Coach ouvre sur le but de la 88e ; NOTSR7 ouvre sur l'humiliation qu'on va venger.
4. **Une promesse « je te montre »** : le spectateur reste pour voir l'explication.
5. **Guider l'œil** : étiquettes de noms, flèches, cercles-projecteurs, reste de l'image en noir et blanc. Sans ça, on ne sait pas qui regarder sur un plan large.
6. **Fin qui fait commenter** : « Et toi, tu penses que… ? » (Le Coach), ou fin choc (NOTSR7).

## Deux familles de chaînes, et laquelle on choisit

| | A. Sans voix (NOTSR7, L7, TKHD, XOFooty, MNcomps) | B. Avec voix qui explique (Le Coach) |
|---|---|---|
| Vues | énormes (millions), public mondial | moins (40-150 k), public francophone fidèle |
| Concurrence | énorme, des milliers de copies | faible en français, surtout sur la vie des joueurs |
| Droits (Content ID) | risque MAXIMAL : on réutilise l'image sans rien ajouter | risque plus faible : notre voix et notre analyse transforment l'image |
| Revenus | souvent revendiqués par les diffuseurs | plus défendable, et Le Coach vit aussi de Tipeee |
| Ce qu'il faut savoir faire | trouver les clips, couper vite | écrire un script, raconter, dessiner sur l'image |

**Recommandation : famille B, avec le montage de la famille A.**
- Une voix française (ElevenLabs) qui raconte et explique, comme Le Coach : c'est ce qui rend la chaîne unique et plus sûre côté droits.
- Le rythme et les effets de NOTSR7 : une coupe toutes les 2 à 3 s, étiquettes de noms avec flèche, flash, « REPLAY », ralenti, fin choc.
- Les sujets que tu as choisis : « Pourquoi [joueur]… ? » (vie des joueurs) et les analyses de matchs. Les infos viennent de tes recherches confirmées.
- À ne pas faire : compilations sans voix, images IA de vrais joueurs (XOFooty), et publier de tout sans angle (False Nine : 1 200 vidéos, presque toutes à moins de 5 k vues).

## Formats qui en découlent (VALIDÉS par l'utilisateur le 2026-11-23)

1. **Short « Pourquoi [joueur]… ? »** (40-60 s, vertical) : phrase 1 = la question + le fait surprenant ; puis l'histoire avec preuves à l'image (extrait, étiquette, cercle) ; puis la vraie raison (avec sa source) ; fin = question au spectateur.
2. **Analyse de match** (10-15 min, horizontal) : accroche « le moment qui a tout changé » ; duels clés ; actions expliquées avec cercles et flèches ; conclusion + question.
3. Plus tard, si ça marche : les « Top / classements » (à la TKHD) avec voix.

## Ce que je sais déjà faire pour ce montage
- Couper, ralentir, zoomer, recadrer en vertical (FFmpeg).
- Ajouter étiquettes de noms + flèche, cercle-projecteur avec le reste en noir et blanc, traits entre joueurs, « REPLAY », flashs (rendu HTML par-dessus la vidéo, comme nos scènes 3D).
- Voix ElevenLabs + sous-titres synchronisés (Whisper).

## Encore à faire (dans l'ordre)
1. ✅ Direction (famille B) et formats validés le 2026-11-23.
2. Choisir le NOM de la chaîne.
3. Créer et configurer la chaîne YouTube, puis faire le logo et la bannière.
4. Réécrire `formats/football.md` et les formats foot du studio d'après cette analyse.

## Méthodes anti-droits : 2 tutos analysés (2026-11-24)

### Tuto A (anglais) : « Football Protocol »
- Chiffres annoncés : 74 000 abonnés, 54 vidéos, 1 439 466 vues et 1 400 $ en 28 jours, chaîne monétisée (≈ 1 $ pour 1 000 vues).
- Idées : trier les vidéos d'une chaîne concurrente par « Plus populaires » et s'en inspirer (« 3 types de défenseurs et comment les détruire », « Comment courir si vite que c'en est illégal » : 400 k vues chacune).
- Images : matchs ENTIERS téléchargés sur un site de 42 000 matchs via l'outil « Inspecter » du navigateur → **refusé** (site pirate).
- Montage CapCut : zoom 126 % « pour enlever les filigranes », transitions, autocollants, filtre, vignette → **ne protège pas** de Content ID (l'image reste reconnue) ; retirer le logo du diffuseur peut même aggraver le cas.
- Ce qui compte vraiment : une **voix off qui explique chaque but** (construction, passe, erreur du défenseur), écrite par quelqu'un qui connaît le foot, + sous-titres. → confirme notre direction.

### Tuto B (français) : chaîne foot « jamais supprimée »
- Sujet : une actualité du jour (« actualité Barça ») → script de moins de 2 min fait par ChatGPT à partir de l'article (sans le lire) → voix ElevenLabs (voix « Corentin »), en petits morceaux.
- Images : **pas d'images TV** (Canal+ etc. = problèmes) ; à la place, vidéos filmées par des fans, entraînements, autour du stade ; Shorts verticaux pour un Short.
- Photos Google Images en grande taille, 2-3 s chacune, agrandies + animées ; extraits vidéo **jamais plus de 10 s** (6-7 s).
- Musique d'un site libre de droits dont on **télécharge la licence** : si YouTube revendique la musique, on envoie la licence.
- Exemple de résultat : Bernardo Silva « aurait déjà trouvé un accord, mais pas avec le Barça » avec un club non nommé, fin « Dis-moi ce que tu en penses en commentaire ».
- À retenir : alternance photos / courts extraits, rythme 2-3 s, musique avec licence. À refuser : rumeur vague sans source, script non vérifié. Attention : vidéos de fans et photos Google appartiennent aussi à quelqu'un (moins souvent détectées, pas libres).

### Ce qu'on en garde pour F360
Voir `formats/football.md`, section « DÉCISION 2026-11-24 ».
