# Catégorie 3 : Démonstration (argent, chiffres) (chaîne Faceless IA créative)

Lire d'abord `formats/faceless.md`. Analyse détaillée : `faceless/ANALYSE_MOTIVATION_DEMO.md`.
Référence : Idéo Stories / Idéo Money (TikTok, 311 k abonnés, 1,4 M J'aime) : « Des histoires qui font réfléchir. Business · Argent · Ambition ».

- **9:16 · 1080x1920 · 1 min à 7 min** (souvent 2 min 30 à 7 min). Voix off posée et chaleureuse, tutoiement.
- Public : Afrique francophone (Ouagadougou, Yaoundé, Brazzaville, Abidjan), montants en **francs CFA**, conversion en € ou $ en petit.

## Le script (recette constante, relevée sur 5 vidéos)
1. **Accroche = une idée reçue ou une question d'argent**, avec un chiffre : « Il faut d'abord construire sa maison, après on investira. Vraiment ? », « Un hectare. 25 millions de francs. Et une question. », « Facebook, TikTok, WhatsApp sont gratuits. Alors, qui paie ? »
2. **La promesse de méthode** : « Faisons le calcul, chiffre par chiffre. », « Et on suit chaque franc. »
3. **Un personnage ordinaire et local** : prénom + âge + ville + métier + somme de départ (« Rasmané a 26 ans. Il vit à Ouagadougou. Il a 500 000 francs d'économies. »). Souvent **deux personnages qui font deux choix** (Exaucé contre Bienvenu, Soumaïla contre Madina).
4. **Un mentor plus âgé** qui donne le déclic en une phrase imagée (Tonton Issa : « Commence petit, marque ton matériel… » ; la grande sœur : « Une maison te protège, mais elle ne te nourrit pas. »).
5. **Le calcul pas à pas, en étapes nommées** (« Étape 1 : le démarrage », « Premier défi : le terrain ») : chaque prix, chaque quantité, chaque total est dit ET affiché. Les chiffres sont réalistes et locaux.
6. **« Voici ce que peu de gens savent » / « le secret »** : l'idée maligne (la ferme où rien ne se perd, l'enchère invisible de la publicité).
7. **Le résultat dans le temps** (« Un an plus tard », « Trois ans plus tard ») avec la comparaison finale entre les deux choix.
8. **« Il faut être juste »** : les risques et les limites, honnêtement (maladie, concurrence, pannes, crédit qui coûte des intérêts).
9. **« Alors, retiens bien ceci »** : 3 à 5 leçons courtes, affichées en liste numérotée.
10. **Question au spectateur** : « Et toi, tu aurais fait comme Exaucé ou comme Bienvenu ? Dis-le en commentaire. »
11. **Fin** : placement de produit (leur appli de gestion, un restaurant partenaire glissé dans l'histoire) + signature « Des histoires, des idées, des déclics. »

## L'image
- **Fond crème** (#f6efe4) avec de **grands cercles beiges** flous, un sol en bande plus claire ; logo de la série en haut à gauche ; **barre de progression orange** en haut.
- **Personnage debout à gauche** (environ un tiers de la hauteur), ombre douce au sol, qui change de geste et d'expression ; le mentor apparaît à droite quand il parle.
- **Étiquettes en pastille** au-dessus des cartes : blanche (lieu, sujet), orange (prénom + âge, « Il faut être juste »), bleu nuit (« Et toi ? »).
- **Cartes blanches arrondies** avec ombre douce : petite étiquette grise en capitales espacées, **grand chiffre en gras**, sous-ligne grise (conversion). Listes de coûts qui se remplissent ligne par ligne, total sur fond bleu nuit, pertes en rouge, gains en vert, **compteurs qui défilent**.
- Accessoires dessinés : téléphone avec l'appli, plan isométrique (variante « Immersion » : la ferme se construit avec des jauges budget restant / surface utilisée), photo réelle d'un lieu partenaire.
- **Sous-titres** : la phrase entière en bleu nuit gras, centrée sous le sol, **le mot prononcé surligné en orange**.
- Petite mention en bas : « PERSONNAGE FICTIF · PRIX RÉELS ET ESTIMÉS ».
- Un nouvel élément apparaît à chaque chiffre dit : l'écran évolue toutes les 1 à 3 s sans jamais changer de décor.

## Chez nous
- **Jamais de personnages en blocs 3D ici** (ils appartiennent à la catégorie Histoire ; décision de l'utilisateur, 2026-11-30). Cette catégorie a sa propre identité.
- **Avatars réalistes détourés, comme la référence, hommes de préférence.** Chaque avatar est fictif et rangé dans `assets/avatars/<nom>/` : une image PNG transparente par pose (base, montre, telephone, surprise, reflechit…) et `avatar.json` (hauteur, centre des pieds). Le kit `faceless/kit/avatar.js` le pose au sol avec une ombre douce et change de pose selon la phrase (court fondu).
- Création d'un avatar : Magnific (formule gratuite : 20 images par jour, détourage limité) → 1 image de base en pied sur fond crème, puis chaque pose générée AVEC l'image de base en référence (même visage, mêmes vêtements) ; détourage Magnific ou en local (rembg, modèle isnet-general-use) ; rognage + mesures (scripts dans l'historique du 2026-11-30).
- Avatar disponible : **Moussa** (homme, ~27 ans, polo vert, chino beige). Le choix définitif du style d'avatar reste à décider avec l'utilisateur.
- **Chiffres vérifiés à la date du script**, sources notées dans la description.
- Modèle : `projets/ex-demonstration/scene.html` (kiosque de bissap à Abidjan, Moussa).

## Script et son (mesurés, 2026-11-30 : `faceless/ANALYSE_SCRIPTS_SONS.md`)
- Phrases de **8 à 11 mots**, un seul chiffre par phrase (50 à 155 nombres par vidéo), tutoiement, 2 à 9 questions.
- **Voix d'homme posée, toujours la même** (signature de la chaîne), **2,6 à 2,8 mots/s**, présente 98-100 % du temps.
- -14 LUFS ; tapis musical très bas ; un « pop » à chaque carte (≈ 60 par minute).
- Fin obligatoire : « Il faut être juste » → « Retiens bien ceci » → « Et toi, tu aurais fait comme X ou comme Y ? Dis-le en commentaire et partage… ».

## Nouvelle référence (lot 20261130-1137)
Idéo Stories, « Un prêt bancaire avec 300 000 F de salaire : chance ou piège ? » (5 min 28). En plus du fond crème, des **décors illustrés réalistes** (agence bancaire, salon de coiffure, chambre le soir) où les avatars sont placés. La conseillère bancaire « sort sa calculatrice » ; carte « Le vrai prix du prêt » (2 000 000 F empruntés, 2 260 000 F remboursés, 260 000 F d'intérêts) ; budget du mois ligne par ligne ; leçon « Retiens bien ceci : demande le coût total, écoute ton budget pas la banque, budget avant de signer ». Accroche : « Un prêt bancaire avec 300 000 francs de salaire. Chance ou piège ? »
