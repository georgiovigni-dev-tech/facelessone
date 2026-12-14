// Génère les prompts ChatGPT de chaque catégorie dans formats/prompts.json (garde ceux déjà écrits à la main, ex. « enigme »).
// usage : node tools/prompts_categories.js
const fs = require('fs'), F = 'E:/Travail/MontageCl/formats/prompts.json', P = JSON.parse(fs.readFileSync(F, 'utf8'));
const ECRIT = `Règles d'écriture :
- Tutoiement, français simple et oral, phrases courtes.
- Nombres écrits en lettres.
- Pas de parenthèses, pas d'abréviations, pas d'émojis : le texte sera lu par une voix de synthèse.`;
const apresVoix = ["Colle le script (A) dans ElevenLabs (voix d'homme, réglages de la catégorie) et télécharge le fichier audio.",
  "Colle ci-dessous toute la réponse de ChatGPT, dépose la voix, puis clique sur « Créer le projet et préparer la demande »."];
const cat = (sujets, script, apres = apresVoix) => ({ etapes: [
  { id: 'sujets', titre: '1. Trouver des sujets', aide: 'Colle ce prompt dans ChatGPT : il te propose 15 sujets de cette catégorie. Choisis-en un.', texte: sujets },
  { id: 'script', titre: '2. Écrire le script', aide: 'Écris ton sujet dans la case, copie, colle dans ChatGPT : tu obtiens A, B et C.', variable: 'SUJET', exemple: '', texte: script }], apres });

const C = {};
C['histoire-blocs'] = cat(`Tu es un scénariste de vidéos TikTok virales en français.
Propose-moi 15 idées d'histoires « Dans cette ville, [règle absurde] » pour des vidéos de 1 min 30 à 2 min 30, racontées à la première personne.

Règles :
- Une règle impossible mais simple à comprendre en une phrase (exemples du genre : « personne n'a le droit de dormir », « le premier qui se réveille devient roi pour la journée »). Ne recopie pas ces exemples.
- Un héros ordinaire avec un défaut ou un manque, un enjeu personnel (un proche, un animal, beaucoup d'argent), un rival.
- Une solution maligne qui retourne la règle, et une chute surprenante ou drôle.
- Tout public : pas de violence, pas de politique, pas de religion.

Pour chaque idée, donne : l'accroche (« Dans cette ville, … »), le héros (« Moi, c'est …, … »), l'enjeu, le rival, la solution maligne, la chute.`,
`Tu es un scénariste de vidéos TikTok virales en français. Écris le script de voix off d'une histoire racontée à la première personne sur ce sujet : [SUJET]

Structure obligatoire :
1. « Dans cette ville, [règle absurde]. » dès la première phrase.
2. La règle montrée en 4 à 6 exemples rapides et drôles, une demi-phrase chacun.
3. « Mais… » : ce qui rend la règle dure ou le défi impossible.
4. « Moi, c'est [prénom], [métier ou âge]. » et son défaut.
5. L'enjeu personnel, puis le rival.
6. Le plan, avec une progression chiffrée (« Jour un… Jour dix… »).
7. Le moment décisif avec un compte à rebours.
8. La solution maligne qui retourne la règle.
9. La chute : une dernière phrase drôle ou surprenante qui donne envie de revoir.

${ECRIT}
- Durée : 1 min 40 à 2 min 20, soit 350 à 480 mots. Phrases de 5 à 9 mots. Une relance toutes les 10 à 15 secondes.

Donne ensuite, séparément :
A) Le script seul, une phrase par ligne, prêt pour ElevenLabs.
B) Le découpage : une ligne par phrase avec le décor, les personnages, leur expression (joie, peur, sueur, larmes…) et l'action.
C) Le titre de la vidéo (court, percutant) et 3 variantes.`);

C['motivation'] = cat(`Tu es un créateur de vidéos TikTok de motivation sans voix, en « X vs Y », qui font des millions de vues.
Propose-moi 15 comparaisons pour des vidéos de 10 à 60 secondes en boucle.

Règles :
- Un conflit intérieur universel (exemples du genre : motivation contre discipline, perfectionniste contre opportuniste, travailler dur contre travailler malin). Ne recopie pas ces exemples.
- Une mécanique physique simple et visuelle : deux (ou trois) bonshommes font la même tâche côte à côte (pousser un bloc, casser un rocher, monter une échelle, empiler des briques, porter des caisses…), de deux façons différentes.
- La différence de méthode produit une différence de résultat visible, mesurée par un compteur.
- Aucune voix : tout se comprend sans le son, en une seconde.

Pour chaque idée, donne : le titre « X vs Y », la tâche, ce que fait chaque bonhomme, le compteur, la phrase-leçon finale.`,
`Tu es un créateur de vidéos TikTok de motivation sans voix. Écris le plan d'animation d'une vidéo « X vs Y » sur ce sujet : [SUJET]

Contraintes :
- Durée : 15 à 30 secondes, et la fin rejoint le début pour tourner en boucle.
- Écran coupé en 2 couloirs (ou 3), un bonhomme par couloir, vus de profil.
- Textes très courts : un titre de 2 à 6 mots, une étiquette de 2 à 4 mots par couloir, un compteur par couloir, une phrase-leçon finale.
- Aucune voix. Musique calme et régulière.

Donne :
A) Les textes à l'écran : titre de départ, étiquettes des couloirs, nom des compteurs, phrase-leçon finale.
B) Le déroulé seconde par seconde : ce que fait chaque bonhomme, quand chaque compteur monte, les petits gags (étoiles, ampoule, bulle).
C) Pourquoi la comparaison est juste et comprise sans le son, en 3 lignes.`,
["Pas de voix pour cette catégorie : la musique est faite automatiquement.",
 "Colle ci-dessous toute la réponse de ChatGPT, puis clique sur « Créer le projet et préparer la demande »."]);

C['demonstration'] = cat(`Tu es un scénariste de vidéos TikTok sur l'argent pour l'Afrique francophone (montants en francs CFA).
Propose-moi 15 sujets de vidéos de 2 à 4 minutes qui expliquent une question d'argent chiffre par chiffre.

Règles :
- Une idée reçue à bousculer ou une question d'argent concrète (épargne, petit business, crédit, investissement, dépenses du quotidien).
- Un personnage ordinaire avec un prénom, un âge, une ville d'Afrique de l'Ouest ou centrale et une somme de départ ; si possible deux personnages qui font deux choix différents, et un mentor (tonton, tantie, grande sœur).
- Des chiffres réalistes et locaux.

Pour chaque sujet, donne : l'accroche, les personnages, les deux choix, le résultat attendu, la question finale à deux choix.`,
`Tu es un scénariste de vidéos TikTok sur l'argent pour l'Afrique francophone. Écris le script de voix off de ce sujet : [SUJET]

Structure obligatoire :
1. L'accroche : une idée reçue ou une question d'argent, avec un chiffre (« … Vraiment ? »).
2. « Faisons le calcul, chiffre par chiffre. »
3. Le personnage : prénom, âge, ville, métier, somme de départ.
4. Le mentor qui donne le déclic en une phrase imagée.
5. Le calcul pas à pas, en étapes nommées, un seul chiffre par phrase.
6. « Et voici ce que peu de gens savent… » : l'idée maligne.
7. Le résultat dans le temps, et la comparaison entre les deux choix.
8. « Il faut être juste. » : les risques et les limites.
9. « Alors, retiens bien ceci. » : trois à cinq leçons courtes.
10. « Et toi, tu aurais fait comme … ou comme … ? Dis-le en commentaire, et partage cette vidéo avec quelqu'un qui … »

${ECRIT}
- Montants en francs CFA, réalistes. Durée : 2 min 30 à 3 min 30, soit 400 à 560 mots, ton posé et chaleureux.

Donne ensuite, séparément :
A) Le script seul, une phrase par ligne, prêt pour ElevenLabs.
B) Les cartes à afficher : pour chaque chiffre, le titre de la carte et le montant (exemple : « LE COÛT D'UN VERRE · 100 F »).
C) La vérification : refais tous les calculs, et indique les chiffres à vérifier avec une source.`);

C['tableau-blanc'] = cat(`Tu es un créateur de vidéos TikTok « tableau blanc » sur l'argent pour l'Afrique francophone.
Propose-moi 15 sujets de vidéos de 60 à 75 secondes.

Règles :
- Un petit montant du quotidien transformé en grosse somme (exemple du genre : « deux mille francs par jour, ça fait combien en un an ? »). Ne recopie pas l'exemple.
- Un conseil simple et applicable tout de suite, et un petit défi pour le spectateur.
- Tout doit pouvoir se dessiner au feutre avec des chiffres et des icônes simples.

Pour chaque sujet, donne : l'accroche chiffrée, le calcul choc, le conseil, le défi.`,
`Tu es un créateur de vidéos TikTok « tableau blanc » sur l'argent. Écris le script de voix off de ce sujet : [SUJET]

Structure : 1) le petit montant et la grosse somme dès la première phrase ; 2) où part cet argent (ce qui est nécessaire, ce qui est en plus) ; 3) le calcul sur un mois, six mois, un an ; 4) le conseil simple ; 5) le défi : « ta dépense à supprimer » ; 6) la question en commentaire et l'invitation à s'abonner.

${ECRIT}
- Durée : 60 à 75 secondes, soit 160 à 200 mots, ton grave et posé. Calculs simples et justes.

Donne ensuite :
A) Le script seul, une phrase par ligne, prêt pour ElevenLabs.
B) Ce que la main dessine à chaque phrase (chiffres, icônes, couleur du feutre : bleu, vert, orange, rouge pour ce qui compte).
C) La vérification de tous les calculs.`);

C['illustration'] = cat(`Tu es un créateur de vidéos TikTok d'éducation financière pour l'Afrique francophone, en illustrations plates.
Propose-moi 15 sujets de vidéos de 60 à 70 secondes.

Règles :
- Soit un piège financier de la vie courante (famille, amis, salaire, dettes), soit une idée de business à petit budget.
- Des situations que tout le monde reconnaît, avec des personnages africains.
- Une solution simple en étapes.

Pour chaque sujet, donne : l'accroche, les exemples concrets, la conséquence, la solution, la phrase morale.`,
`Tu es un créateur de vidéos TikTok d'éducation financière. Écris le script de voix off de ce sujet : [SUJET]

Structure : 1) l'accroche (« Le piège de celui qui… » ou « Tu cherches un business qui… ? ») ; 2) des exemples concrets en une demi-phrase chacun ; 3) la conséquence ; 4) la solution en étapes (« Premièrement… Deuxièmement… ») ; 5) la phrase morale qui se retient ; 6) la question en commentaire.

${ECRIT}
- Durée : 60 à 70 secondes, soit 210 à 240 mots, ton rapide et chaleureux.

Donne ensuite :
A) Le script seul, une phrase par ligne, prêt pour ElevenLabs.
B) Les images : pour chaque phrase, le ou les personnages, les objets, et le mot clé à mettre en couleur.
C) Le titre de la vidéo et 3 variantes.`);

C['neon'] = cat(`Tu es un créateur de vidéos TikTok sur les business simples, en style néon sur fond noir.
Propose-moi 15 sujets de vidéos de 80 à 100 secondes.

Règles :
- Des business qui ne paient pas de mine mais rapportent régulièrement (exemple du genre : la location de chaises en plastique). Ne recopie pas l'exemple.
- Un objet qu'on achète une fois et qui travaille longtemps, ou un service que tout le monde utilise.
- Réalistes en Afrique francophone.

Pour chaque sujet, donne : l'accroche paradoxale, la comparaison qui pique, le mécanisme en une phrase-slogan, la suite pour grandir.`,
`Tu es un créateur de vidéos TikTok motivantes sur les business simples. Écris le script de voix off de ce sujet : [SUJET]

Structure : 1) l'accroche paradoxale (« Les business qui ne sont pas rentables… mais qui rapportent énormément. ») ; 2) le sujet en trois mots ; 3) une comparaison qui pique avec une dépense inutile ; 4) le mécanisme en phrases-slogans ; 5) pourquoi les clients en ont toujours besoin ; 6) « pendant que tu dors, … travaille pour toi » ; 7) « Pas de patron, pas d'horaires… » ; 8) « Enregistre cette vidéo », puis la suite pour grandir et devenir un empire.

${ECRIT}
- Durée : 80 à 100 secondes, soit 280 à 330 mots, ton rapide et motivant, très peu de chiffres.

Donne ensuite :
A) Le script seul, une phrase par ligne, prêt pour ElevenLabs.
B) Pour chaque phrase : l'icône néon à afficher, sa couleur, et les mots clés à colorer.
C) Le titre de la vidéo et 3 variantes.`);

C['infographie'] = cat(`Tu es un créateur de vidéos TikTok d'infographie sur l'Afrique (actualité, économie, géographie).
Propose-moi 15 sujets de vidéos de 2 à 2 min 30.

Règles :
- Un fait surprenant sur un lieu précis (pays, région, ville, port, lac, mine…), qui étonne même les gens du pays.
- Il faut un paradoxe ou une idée reçue à retourner.
- Uniquement des faits vérifiables avec des sources sérieuses.

Pour chaque sujet, donne : l'accroche, les 4 à 6 chapitres, le paradoxe, la question finale, et les sources à consulter.`,
`Tu es un créateur de vidéos TikTok d'infographie. Écris le script de voix off de ce sujet : [SUJET]

Structure : 1) le fait choc en une phrase ; 2) quatre à six chapitres courts, chacun avec un titre (le chiffre clé, le paradoxe, sur le terrain, un peu d'histoire, mais aussi…) ; 3) la conclusion qui retourne l'idée reçue ; 4) « Et toi, tu savais que… ? Dis-le en commentaire. »

${ECRIT}
- Durée : 2 min à 2 min 30, soit 300 à 380 mots, ton posé et journalistique.
- Seulement des chiffres vérifiables, avec l'année.

Donne ensuite :
A) Le script seul, une phrase par ligne, prêt pour ElevenLabs.
B) Les cartes à afficher : titre de chapitre, grand chiffre, photo à trouver, et la source sous chaque carte.
C) La liste de toutes les sources (organisme, année) et les chiffres dont tu n'es pas certain.`);

C['liste'] = cat(`Tu es un créateur de vidéos TikTok « liste d'idées » pour l'Afrique francophone.
Propose-moi 15 sujets de listes de 5 idées pour des vidéos de 60 à 75 secondes.

Règles :
- Une promesse chiffrée et rare (exemple du genre : « avec cent mille francs, cinq business que presque personne ne fait »). Ne recopie pas l'exemple.
- Chaque idée doit être concrète, locale et faisable.
- Le sujet doit pouvoir devenir une série.

Pour chaque sujet, donne : l'accroche et les 5 idées en une ligne chacune.`,
`Tu es un créateur de vidéos TikTok « liste d'idées ». Écris le script de voix off de ce sujet : [SUJET]

Structure : 1) la promesse chiffrée et rare ; 2) « Voici cinq idées… » ; 3) chaque idée en trois phrases au maximum (le nom avec « Numéro un… », le client, la raison qui fait revenir le client), avec une touche locale ; 4) la mise en garde ; 5) la phrase à retenir ; 6) « Abonne-toi, la série continue ! »

${ECRIT}
- Durée : 60 à 75 secondes, soit 170 à 210 mots, phrases très courtes, ton dynamique.

Donne ensuite :
A) Le script seul, une phrase par ligne, prêt pour ElevenLabs.
B) Pour chaque idée : le mot géant à afficher et l'émoji ou l'icône qui l'accompagne.
C) Le titre de la vidéo et le titre du prochain épisode de la série.`);

C['corps-3d'] = cat(`Tu es un créateur de vidéos TikTok de vulgarisation sur le corps humain (sport, sommeil, alimentation), basées sur des études scientifiques.
Propose-moi 15 sujets « A ou B ? » pour des vidéos de 45 à 60 secondes.

Règles :
- Deux options du quotidien face à face (exemple du genre : courir avec ou sans musique). Ne recopie pas l'exemple.
- Une vraie étude scientifique publiée pour répondre (auteurs, revue, année).
- Une réponse nuancée et un conseil pratique.

Pour chaque sujet, donne : les deux options, l'étude à citer, la réponse en une phrase, le conseil.`,
`Tu es un créateur de vidéos TikTok de vulgarisation scientifique sur le corps. Écris le script de voix off de ce sujet : [SUJET]

Structure : 1) les deux options face à face (« … ou … ? Même …, mais pas le même … ») ; 2) « Regarde ces deux… » ; 3) la donnée de l'étude (combien d'études ou de personnes, l'année) ; 4) le mécanisme en mots simples ; 5) la limite ; 6) le conseil pratique ; 7) « Team … ou team … ? » et l'invitation à s'abonner.

${ECRIT}
- Durée : 45 à 60 secondes, soit 140 à 180 mots, ton posé et clair.
- Uniquement des affirmations appuyées par l'étude citée.

Donne ensuite :
A) Le script seul, une phrase par ligne, prêt pour ElevenLabs.
B) Les images : ce que font les deux mannequins 3D, les données à afficher, les moments en vue rayons X.
C) La référence complète de l'étude et ce qu'il faut vérifier.`);

for (const k in C) if (!P[k]) P[k] = C[k];
// la demande à Claude est construite par le studio (projet créé, texte et voix enregistrés)
for (const k in P) delete P[k].demande;
fs.writeFileSync(F, JSON.stringify(P, null, 2));
console.log(Object.keys(P).join(' | '));
