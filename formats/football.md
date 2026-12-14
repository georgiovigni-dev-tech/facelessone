# Chaîne Football : règles communes (à lire avant tout format foot)

**Nom de la chaîne : F360** (Football 360), YouTube **@ffootball360**, slogan « Le football sous tous les angles » (créée le 2026-11-23, pas encore de vidéo). Bannière et logos : `foot/branding/`.
Analyse des références faite le 2026-11-23 : `foot/ANALYSE_CHAINES.md` → **direction VALIDÉE le 2026-11-23** (voir section ci-dessous). Les formats foot du studio seront réécrits une fois le nom choisi.

## Direction validée (2026-11-23)
- **Une voix française qui raconte et explique** (ElevenLabs, tutoiement : « je te montre », « regarde »), comme LE COACH. C'est notre identité et notre protection côté droits.
- **Montage nerveux comme NOTSR7** : une coupe toutes les 2-3 s, étiquette nom + flèche sur le joueur, cercle-projecteur (reste de l'image en noir et blanc), traits/flèches tactiques, flash de couleur, « REPLAY » + ralenti sur le moment fort, fin choc.
- **Formats** : 1) Short « Pourquoi [joueur]… ? » 40-60 s vertical (phrase 1 = question + fait surprenant ; preuves à l'image ; vraie raison avec source ; fin = question au spectateur). 2) Analyse de match 10-15 min horizontal (accroche = le moment qui a tout changé ; duels clés ; actions expliquées ; conclusion + question). 3) Plus tard : tops / classements avec voix.
- **Titres** : nom du joueur star + émotion + un mot en capitales (« Pourquoi Raphinha n'est TOUJOURS pas le tireur n° 1 à Barcelone ? », « Score : question choc »).
- **Miniatures (résumés de match)** — format Canal+ adapté F360 :
  - **Logo F360** (badge « HIGHLIGHTS ») en haut au centre.
  - Bandeau score : blason équipe domicile + score + blason équipe extérieure.
  - **Texte bas** : « ÉQUIPE1 SCORE ÉQUIPE2 » en gras + « LE RÉSUMÉ DU MATCH » en sous-titre.
  - Photo : joueur clé du match en célébration, recadrée à droite.
  - Fond : dégradé aux couleurs de l'équipe domicile ou ambiance du stade.
  - Référence exacte : miniature Barça 4-1 Sabah fournie par l'utilisateur le 2026-12-06.
  - **Générateur** : `tools/miniature_resume.py` + `miniature.json` (1280x720). Format figé le 2026-12-07.
  - **Toujours demander à l'utilisateur** : (1) qui est l'homme du match, (2) la photo du joueur — il l'envoie **déjà détourée** (PNG transparent).
  - La miniature, le titre et la description sont livrés avec CHAQUE résumé de match, sans qu'il ait à le demander.
- **Titre des résumés de match (gabarit figé le 2026-12-07)** :
  `FC BARCELONE 4 - 1 CELTA | RÉSUMÉ DU MATCH` → `<ÉQUIPE DOMICILE> <SCORE> <ÉQUIPE EXTÉRIEURE> | RÉSUMÉ DU MATCH`,
  noms de clubs en français, tout en capitales. Ne plus écrire « RESUMEN LALIGA EA SPORTS » (c'est le titre du diffuseur).
- **Miniatures (autres formats)** : visage expressif du joueur/coach + 3 mots en capitales blanches dont un en couleur, dessin tactique ou flèche si utile.
- **Interdit** : compilations sans voix, images IA de vrais joueurs, son TV d'origine, rumeurs sur la vie privée.
- **Interdit dans un résumé de match (2026-12-07)** : les scènes d'entrée sur le terrain (tunnel, arbitres, alignement, hymnes, compositions). On ne montre QUE les buts.

Chaîne SÉPARÉE de Docs Et Faits. Elle fait des vidéos DE football (résumés de matchs, meilleurs buteurs, classements, records),
pas des « faits sur le football » (ceux-là restent sur Docs Et Faits). Nom de la chaîne : F360.
Périmètre : analyses de matchs ET vie des joueurs sur et hors terrain (« Pourquoi Raphinha n'est toujours pas le tireur n° 1 des penalties à Barcelone ? », « Pourquoi Cubarsí ne roule pas en voiture de luxe ? »), et bien d'autres sujets foot.
Vie des joueurs : l'utilisateur apporte des infos confirmées ; on cite la source (interview, presse sérieuse), jamais de rumeur ni de détail blessant sur la vie privée.
Références à analyser : `foot/lots/<id>/` (jamais dans `yout/`). Extraits vidéo d'un projet : `foot/rushes/<dossier>/`.

## Images : VRAIES VIDÉOS en priorité (décision de l'utilisateur, 2026-11-23)
Contrairement à Docs Et Faits (100 % 3D), la chaîne Football utilise surtout des vidéos réelles. Trois styles au choix par projet :
1. **Vidéos réelles** : l'utilisateur télécharge les extraits et les dépose dans le projet (bouton « 🎬 Extraits » du studio).
   Je les découpe, je choisis les moments, je fais le montage (FFmpeg) : coupes, ralentis, zooms, flèches, cercles sur les joueurs, bandeau de score, voix par-dessus.
2. **Mixte** : vraies images pour les actions, graphiques 3D pour les chiffres, classements, tactiques.
3. **3D** : tout refait en 3D (terrain, mannequins), pour les matchs anciens ou quand on n'a pas d'images.

## Droits : résultat des recherches (2026-11-24)
- **Il n'existe aucun moyen sûr à 100 % d'utiliser des images de match sans licence.** En France, les droits d'exploitation appartiennent aux fédérations et organisateurs (Code du sport L333-1). Le droit aux « brefs extraits » (L333-7) vise les émissions d'information des services de communication, pas clairement une chaîne YouTube. La « courte citation » d'une vidéo est jugée de façon très restrictive (traditionnellement réservée aux textes ; jurisprudence incertaine ; auteur et source obligatoires). Le « fair use » est américain et n'empêche pas Content ID.
- **Sur YouTube** : une revendication Content ID (automatique) bloque la vidéo ou donne ses revenus au détenteur, en général sans toucher la chaîne. Un avertissement (strike) vient d'une demande de retrait légale : il expire après 90 jours, le supprimer ne l'efface pas, et 3 avertissements = chaîne supprimée.
- **Monétisation** (règle « contenu réutilisé ») : un commentaire original important est obligatoire ; elle s'applique à toute la chaîne.
- **Zéro risque = aucune image appartenant à quelqu'un d'autre** : 3D ou tableau tactique 2D faits par nous, photos sous licence libre créditées (Wikimedia Commons), chiffres et faits (libres), notre voix, musique libre de droits (bibliothèque audio YouTube).
- **Risque accepté** (si l'utilisateur choisit les vraies images) : voir les règles ci-dessous ; prévoir revendications fréquentes et un risque d'avertissement.

## DÉCISION 2026-11-24 : vraies images, risque accepté par l'utilisateur
« Personne ne s'intéressera au 3D pour les résumés de football. On va prendre le risque. » → pas de 3D pour les résumés/analyses.
Protocole tiré des 2 tutos analysés (`foot/ANALYSE_CHAINES.md`, section « Méthodes anti-droits ») :
- **Mélanger les sources, du moins risqué au plus risqué** : photos (2-3 s chacune, animées) > vidéos filmées par des fans / entraînements > images TV de match. Les images TV servent seulement au moment clé qu'on analyse.
- **Chaque extrait vidéo : 3 à 7 s, jamais plus de 10 s**, jamais deux extraits TV du même match à la suite sans autre image entre les deux.
- **Notre voix du début à la fin** + ajouts visuels sur chaque extrait (cercle, flèche, étiquette, ralenti, zoom). C'est aussi ce qui garde la monétisation.
- **Masquer les logos diffuseur/ligue** (LaLiga, Canal+, beIN, etc.) sur chaque extrait : recadrage, zoom sur l'action, ou superposition de nos éléments visuels (bandeau F360, étiquette joueur, graphique tactique). Ce n'est PAS pour tromper Content ID (qui reconnaît l'image, pas le logo) mais pour que la vidéo ait l'identité F360 et ne ressemble pas à un re-upload.
- **Musique** : uniquement la bibliothèque audio YouTube (ou une musique dont on garde la licence téléchargée, pour contester une revendication). Jamais de musique à la mode.
- **Son d'origine coupé** à 100 %.
- **Faits vérifiés** : on lit l'article source, on vérifie avec une 2e source sérieuse, on cite. Jamais de « aurait trouvé un accord » sans source nommée.
- **Après la mise en ligne (en privé)** : regarder l'onglet « Restrictions » de YouTube Studio avant de publier. Revendication sur un extrait → le remplacer ou le couper (outil « Couper » de YouTube) plutôt que contester sans raison.
- **Docs Et Faits à l'abri** : F360 idéalement sur un compte Google séparé.
- **Refusé** : télécharger des matchs entiers sur des sites pirates, scripts ChatGPT non vérifiés.

## Droits : ce qu'il faut savoir avec les vraies images
- Les images de match appartiennent aux diffuseurs et aux ligues. YouTube les reconnaît (Content ID) :
  la vidéo peut être revendiquée (les revenus vont alors au détenteur des droits), bloquée dans certains pays, ou recevoir un avertissement.
  3 avertissements = chaîne supprimée. Une seule chaîne Football ne doit jamais mettre en danger le compte de Docs Et Faits.
- Pour limiter le risque (sans le supprimer) :
  - extraits courts (quelques secondes), jamais de longues séquences continues ni le match entier ;
  - toujours notre voix qui commente et analyse par-dessus, avec ajouts visuels (zoom, flèches, ralentis, chiffres) ;
  - recadrer sur l'action analysée (zoom) et masquer les logos diffuseur/ligue avec nos propres éléments visuels (bandeau F360, étiquettes, graphiques) ; NB : cela ne trompe pas Content ID, qui reconnaît l'image elle-même, mais ça donne l'identité F360 ;
  - jamais le son d'origine (commentaires TV) ni la musique ou l'hymne officiels ;
  - mélanger avec des passages en 3D ou en graphiques.
- Noms de joueurs, scores, minutes, statistiques = des faits : autorisés. Toujours vérifiés et sourcés (sites officiels, Transfermarkt, FBref, Wikipédia).
- Photos de joueurs : celles que l'utilisateur fournit, ou sous licence libre (Wikimedia Commons, créditées).

## Outils
- Montage vidéo réelle : FFmpeg (découpe, ralenti, zoom, recadrage, superpositions), à partir de `foot/rushes/<dossier>/`.
- 3D : `projets/doc-kit/foot.html?v=match|but|podium` (terrain officiel 105 x 68 m, buts avec filets, tribunes, mannequins UAL, podium).
- Mannequins `assets/ual/` : Sprint_Loop, Jog_Fwd_Loop, Slide_Loop (tacle), Jump_Loop (célébration), Dance_Loop, Idle_FoldArms_Loop… Pas d'animation de frappe : à trouver (CC0) ou à poser à la main.
- Voix : ElevenLabs, fichier `audio/<nom>.mp3`, comme Docs Et Faits.
