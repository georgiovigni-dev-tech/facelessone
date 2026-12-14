# Catégorie 11 · Publicité produit 3D

Chaîne : Faceless IA créative. Lire d'abord `formats/faceless.md`.
Références : lot `20261208-0848-etude` (7 vidéos) — Rolex Submariner, Coke Zero, Monac (parfum),
Dior Sauvage, Energy Air Pods, Apple Christmas, souris NYFTER.

## Ce qui définit la catégorie
Un seul objet, filmé comme un bijou. Pas de personnage, pas de voix, pas de sous-titres,
pas d'histoire. Le produit est le héros et le spectateur doit avoir envie de le toucher.

**C'est la seule catégorie en paysage et sans voix de la chaîne.** Ne jamais lui appliquer les
règles des catégories verticales (sous-titres mot à mot, accroche « Tu… », mascotte).

## Format (mesuré sur les 7 références)
- **16:9**, 1280×720 minimum (viser 1920×1080).
- **13 à 31 secondes.** Moyenne 19 s. Ne jamais dépasser 35 s.
- 24, 25 ou 30 images/s selon la référence : 30 par défaut.

## Les deux écoles — en choisir UNE, ne jamais mélanger
### A · Fond noir, lumière rasante (Rolex, Coke Zero, Monac, Dior, NYFTER)
- Fond noir ou gris très sombre, le produit **sort de l'ombre**.
- Une ou deux sources de lumière dures qui glissent sur l'objet et dessinent ses arêtes.
- Matières : métal brossé, verre, gouttes d'eau, satin froissé.
- Couleurs : noir, gris, un seul accent (le rouge Coca, le vert Rolex).
- Rythme **lent** : 2 à 5 plans pour toute la vidéo (Coke Zero : 2 plans en 16,5 s).

### B · Fond clair, objets qui flottent (Apple Christmas, Energy Air Pods)
- Fond blanc cassé ou dégradé pastel, pas d'ombre dure.
- Les produits **flottent** et tournent lentement, parfois entourés de sphères colorées.
- Couleurs vives et saturées, éclaboussures d'eau figées.
- Rythme **rapide** : jusqu'à un plan par seconde (Energy : 30 coupures en 31 s).

## Le texte
- 2 à 4 mots par écran, **jamais une phrase**. Exemples relevés : `52g LIGHTWEIGHT`,
  `100% PTFE SKATES`, `INTRODUCING NYFTER ELT 4K`.
- Capitales, police fine sans empattement, blanc pur, sans ombre portée.
- Le texte ne bouge pas en même temps que la caméra : il apparaît quand le plan se pose.
- **Fin obligatoire** : le logo seul, centré, sur fond uni, 1,5 à 2 s. Rien d'autre à l'écran.

## Le son
- **Musique seule**, aucune voix. Une nappe qui monte, ou une pulsation sourde.
- Un bruitage par mouvement fort (le bouchon qui se pose, l'eau qui éclabousse).
- Les références sont très inégales : **-7,4 à -22,6 LUFS**. On garde **-14 LUFS**, comme partout.
- Musique générée par `tools/make_music.py` (libre de droits) ou piste libre déposée à la main.

## Limite à connaître avant de promettre une vidéo
Les références sont rendues dans **Blender**, en photoréalisme. Notre pipeline rend du HTML +
Three.js avec Playwright : il tient très bien l'école **B** (fond clair, objets qui flottent,
matières simples), mais il n'atteindra pas le niveau de l'école **A** sur du métal et du verre.
Pour l'école A, soit on assume un rendu stylisé, soit la vidéo passe par Blender.

## Cinq accroches pour démarrer
1. Un flacon noir qui sort de l'ombre pendant qu'une goutte descend sur le verre.
2. Un objet qui tourne sur lui-même dans un éclat d'eau figé en l'air.
3. Trois produits qui tombent un à un sur une table en béton et rebondissent à peine.
4. La pièce qui s'ouvre en deux pour montrer l'intérieur, puis se referme.
5. Le produit tout petit au centre d'un fond vide, qui grossit jusqu'à remplir l'écran.
