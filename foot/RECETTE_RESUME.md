# F360 — Recette « résumé de match »

**À lire en entier avant de commencer, et à suivre dans l'ordre.** Elle existe parce que la
1re vidéo (Barça 4-1 Celta, 2026-12-07) a coûté énormément de jetons en tâtonnements et a
contenu une erreur factuelle. Tout ce qui suit est déjà réglé : ne rien re-chercher.

---

## 0. Ce qu'il ne faut PAS faire

| Interdit | Pourquoi |
|---|---|
| Écrire une analyse tactique | Refusé 3 fois. Le format est un **déroulé chronologique**. |
| Interpréter (« le gardien part trop tard », « il ne se passe rien ») | « **Dis ce que tu vois seulement.** » |
| « Arrêtez l'image », « comptez les joueurs » | « Je la vois. » |
| Décrire ce qui est évident à l'écran | Inutile, ça alourdit. |
| Lire une action sur une planche contact réduite | **A causé l'erreur factuelle.** Voir §2. |
| Livrer un fichier sans l'enregistrer en base | La vidéo doit apparaître seule dans *Mes créations*. Voir §6. |
| Re-découper, re-mesurer, re-chercher les réglages | Tout est dans cette fiche. |

---

## 1. Le script (≈ 330 mots pour un résumé de 3 min)

Structure fixe, une ligne par événement, au présent :

1. `<Équipes>, <Ne> journée de Liga, au <stade>. <Score>. Voici le match, action par action.`
2. L'entame : qui a le ballon, comment l'autre est placé.
3. Chaque fait marquant dans l'ordre (penalty, VAR, carton…), annoncé par sa minute.
4. Chaque but : `<Ne> minute, <Ne> but.` puis **ce qu'on voit**, puis le score.
5. La mi-temps.
6. `Score final, … .` puis la liste des buteurs.
7. `Dites-moi en commentaire ce que vous en avez pensé. C'est F360, le football sous tous les angles. Ciao !`

**Voix :** l'utilisateur la génère avec **Google TTS** (gratuit ; ElevenLabs est payant).
Lui donner le texte **avec les noms en phonétique**, prêt à coller :
`Raphinha → Rafinia` · `Adeyemi → Adéyémi` · `Camp Nou → Cam Nou` · `Flick → Flik`
`Swedberg → Svedbeurg`. Garder `voix.txt` avec l'orthographe normale.
Débit Google ≈ 195 mots/minute.

---

## 2. Vérification des images — PROTOCOLE OBLIGATOIRE

**Le bandeau LaLiga donne gratuitement le buteur et la minute.** Ne jamais les deviner, et
ne jamais perdre de temps à les chercher : ils sont écrits à l'écran.
**Ce qui doit être vérifié, c'est uniquement le GESTE**, et seulement en pleine résolution.

```bash
# a) carte du résumé : 2 planches, 1 image / 4 s  → repérer les blocs et lire les bandeaux
ffmpeg -v error -y -ss 0  -t 97 -i "<resume.mp4>" -vf "fps=1/4,scale=480:-1,tile=4x6" -frames:v 1 map_a.jpg
ffmpeg -v error -y -ss 97       -i "<resume.mp4>" -vf "fps=1/4,scale=480:-1,tile=4x6" -frames:v 1 map_b.jpg

# b) POUR CHAQUE BUT : fenêtre serrée, PLEIN CADRE, 4 images/s, vignettes >= 700 px
ffmpeg -v error -y -ss <t-2> -t 4 -i "<resume.mp4>" -vf "fps=4,scale=760:-1,tile=4x4" -frames:v 1 but_<min>.jpg
```

**Règles :**
- Une vignette de moins de 700 px de large **ne permet pas** de dire qui touche le ballon
  ni comment. C'est exactement comme ça que « Raphinha arrive en glissade » a été attribué
  au 3e but alors que la glissade est sur le 4e.
- Un joueur au sol dans le champ **n'est pas forcément le buteur**.
- Si le geste n'est pas lisible, **ne pas l'écrire**. Dire seulement « il frappe et marque ».
- Chercher explicitement : le gardien sort-il ? le ballon passe-t-il **au-dessus** ou
  **au ras du sol** ? le buteur est-il **debout** ou **en glissade** ?
- L'horloge incrustée donne la minute réelle : s'en servir pour recoller les séquences.
- Remplir le tableau des faits vérifiés dans `script.md` **avant** d'écrire la voix.

---

## 3. Caler la voix sur l'image

```bash
~/whisper-env/Scripts/whisper.exe voix.wav --language fr --model small \
  --word_timestamps True --output_format all --output_dir .
```
Le `.srt` donne la fin de chaque phrase → ce sont les frontières des plans (`fin` du plan JSON).
La transcription sert aussi à contrôler la prononciation des noms propres.

---

## 4. Le plan de montage

Écrire un `plan.json` (format décrit en tête de `tools/montage_resume.py`) :
un plan par phrase, coupe toutes les **2 à 5 s**, `vitesse` 0.5–0.6 sur chaque but.
Puis :

```bash
python tools/montage_resume.py <plan.json>
```

Sort du 1920×1080 à 50 fps, habillage F360 posé, son d'origine coupé, voix normalisée à −14 LUFS.

---

## 4bis. Contrôle AVANT de dire que c'est prêt

```bash
ffmpeg -v error -y -i <final.mp4> \
  -vf "select='eq(n\,220)+eq(n\,1300)+eq(n\,1680)+eq(n\,2760)+eq(n\,3410)+eq(n\,3900)+eq(n\,4120)+eq(n\,5030)',scale=640:-1,tile=4x2" \
  -frames:v 1 -vsync 0 controle.jpg
```
Regarder la mosaïque et vérifier : aucun habillage LaLiga visible, **aucun texte qui déborde
de son cache**, légende la plus longue incluse, le bon geste sur le bon but.
Deux défauts sont déjà partis en livraison faute de ce contrôle.

## 5. Droits (`formats/football.md`)

Déjà appliqué par `montage_resume.py` : extraits courts, son d'origine coupé à 100 %,
tableau de score / logo LaLiga / bandeau buteur / hashtag masqués et remplacés par
l'habillage F360. **Masquer, c'est porter notre identité — pas tromper Content ID.**
Musique : bibliothèque audio YouTube **uniquement** (à fournir par l'utilisateur).

---

## 6. Enregistrer la création — JAMAIS SAUTER

```bash
node tools/enregistrer_creation.mjs --chaine football --format foot-resume \
  --titre "…" --dossier <slug> --video <final.mp4> --audio <voix.mp3>
```
Sans ça la vidéo n'apparaît pas dans *Mes créations* : le studio ne lit que la base et
`sorties/<dossier>.mp4`. Ne jamais demander à l'utilisateur de créer le projet lui-même.

---

## 7. Restent à sa charge

Musique (bibliothèque YouTube) et validation du titre (il vérifie les vues sur YouTube).
La miniature est à produire au format décrit dans `formats/football.md`.

## 0bis. DEUX QUESTIONS À POSER AVANT DE COMMENCER (obligatoire)
Dès que l'utilisateur demande le résumé d'un match, poser ces deux questions AVANT toute recherche :
1. **« Qui est l'homme du match ? »** — ne jamais le deviner moi-même (erreur faite le 2026-12-07 : j'avais choisi Raphinha, c'était Gordon).
2. **« Tu m'envoies la photo du joueur ? »** — l'utilisateur envoie la photo, **déjà détourée** (PNG transparent)
   depuis le 2026-12-07. S'il envoie un JPG sur fond, détourer avec `tools/detourer_joueur.py`. Attendre la réponse. Chercher une photo
   dans le résumé coûte beaucoup de jetons pour un résultat moyen (images TV en 1280x720, pas de gros plan de célébration).

## 8. MINIATURE (obligatoire, à livrer avec chaque résumé)
Chaque résumé de match est livré avec **sa miniature**, au format validé le 2026-12-07
(référence : miniature Barça 4-1 Sabah fournie par l'utilisateur).
Outil : `python tools/miniature_resume.py <dossier>/miniature/miniature.json` (1280x720).
- Blasons : `https://crests.football-data.org/<id>.png` (Barcelone 81, Celta 558) — PNG transparents.
- Fond : une image de stade extraite du résumé (floutée + assombrie + dégradé aux couleurs du domicile).
- Joueur : **photo fournie par l'utilisateur**, détourée (PNG alpha) → contour blanc automatique.
- Livrer aussi **le titre et la description** de la vidéo en même temps que la miniature.

## 9. CADRAGE DES EXTRAITS — RÈGLE ENFREINTE LE 2026-12-07, À NE PLUS REFAIRE
La règle existait déjà dans `formats/foot-resume.md` (« ralenti sur chaque but, **zoom et flèches**
sur les passes et les courses ») et dans `formats/football.md` (« **recadrer sur l'action analysée (zoom)** »,
« jamais deux extraits TV du même match à la suite **sans autre image entre les deux** »).
Je ne l'ai pas appliquée : j'ai gardé le cadre de la caméra TV tel quel (1280x720 agrandi en 1920x1080),
sans zoom ni recadrage, et j'ai enchaîné **115 s d'images TV d'affilée**, soit 97 % de la vidéo.
Résultat : deux revendications Content ID de LaLiga, dont une sur 0:53-1:52, et blocage dans certains territoires.

**À faire sur chaque extrait, sans exception :**
- recadrer / zoomer sur l'action (jamais le plan large TV brut) ;
- un ajout visuel par extrait : cercle sur le joueur, flèche de course, étiquette ;
- 3 à 7 s par extrait, **jamais deux extraits TV à la suite** : intercaler une photo, un graphique ou une carte 3D.

**À dire franchement à l'utilisateur :** ces règles servent l'identité F360 et la monétisation.
Elles **ne suppriment pas** les revendications Content ID — `formats/football.md` le dit deux fois.
La seule chose qui les évite vraiment, c'est de moins utiliser d'images TV.

## 10. QUE LES BUTS — scènes d'entrée INTERDITES (règle 2026-12-07)
Un résumé F360 ne montre **que les buts** et l'action qui les construit.
À supprimer systématiquement, sans demander : entrée des équipes, tunnel, arbitres qui marchent
avec le ballon, alignements, hymnes, poignées de main, compositions d'avant-match,
plans de stade et de public hors célébration de but.
Ce sont les premiers segments revendiqués par Content ID et ils n'apportent rien au spectateur.

## 11. CE QUE LE MONTAGE NE RÈGLE PAS — à redire à l'utilisateur
Zoom, recadrage, flou sur les logos, effet miroir : **aucun** n'empêche une revendication Content ID,
qui reconnaît l'image elle-même. Ils servent l'identité F360 et la monétisation.
Mesuré sur Barça-Celta : après zoom sur tous les plans + règle des 4 s, les revendications
sont passées de « 0:00-0:08 + 0:53-1:52 » à « 0:37-0:44 + 0:53-1:39 + 1:44-1:52 ».
Le début a cessé d'être reconnu, **les buts non**. Seul vrai levier : moins d'images TV.
