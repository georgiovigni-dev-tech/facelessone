# Classement (du 10e au 1er)

## Script
1. Promesse en une phrase (« Voici les 10… et le numéro 1 va te surprendre »).
2. Du 10e au 1er : le rang, le nom, UN chiffre ou une raison (une phrase par rang, deux pour le top 3).
3. Fin : « Tu aurais mis qui en premier ? »
Chiffres plausibles et datés ; ne jamais inventer un chiffre précis présenté comme officiel.

## Image
- À gauche, une colonne de 10 cases numérotées (10 en bas → 1 en haut), vides au départ.
- Le rang en cours s'affiche en grand au centre (numéro géant, nom 70 px, chiffre clé qui compte), puis se range dans sa case.
- Top 3 : couleurs or, argent, bronze ; le numéro 1 arrive avec un éclat et un léger zoom.
- Quart bas libre pour les sous-titres.

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Tout est dessiné en HTML/CSS/SVG dans `scene.html`, piloté par `window.rendre(t)` uniquement.
- Aucun logo, nom ni interface d'une vraie marque (pas de logo Reddit, X, WhatsApp, iMessage…) : cartes génériques, avatars en initiales, pseudos inventés.
- Grandes marges (6 % mini), une seule police sans empattement grasse, contraste fort, rien de collé aux bords.
- Un changement visuel toutes les 2 à 4 s ; entrées nettes (glissement + léger rebond), jamais de fondu gratuit.
