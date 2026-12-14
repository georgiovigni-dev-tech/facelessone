# Faux SMS (conversation)

Une vraie histoire courte racontée par messages. Le spectateur lit, la voix lit avec lui.

## Script
1. Le premier message accroche (une question choc ou une phrase incomplète).
2. 10 à 16 messages courts (3 à 12 mots), alternés entre A (droite) et B (gauche), avec 2 ou 3 relances de tension.
3. Une chute en un message : retournement, aveu ou punchline. Rien après.
« script » = les messages dans l'ordre, chacun sur sa ligne, préfixé du prénom (« Léa : … »).

## Image
- Fond plein de téléphone (pas de cadre d'appareil) ; en haut, bandeau avec l'avatar en initiales et le prénom de B.
- Bulles arrondies (rayon 36 px), texte 46 px ; A à droite en couleur d'accent, B à gauche en gris.
- Avant chaque message de B : bulle « … » animée 0,6 s. Chaque bulle entre par le bas avec un rebond ; la conversation remonte quand l'écran est plein (seules les 6 dernières bulles visibles).
- Le rythme suit la voix : un message apparaît quand la voix commence à le lire (répartis selon la longueur du texte).
- Pas de sous-titres : les bulles SONT le texte.

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Tout est dessiné en HTML/CSS/SVG dans `scene.html`, piloté par `window.rendre(t)` uniquement.
- Aucun logo, nom ni interface d'une vraie marque (pas de logo Reddit, X, WhatsApp, iMessage…) : cartes génériques, avatars en initiales, pseudos inventés.
- Grandes marges (6 % mini), une seule police sans empattement grasse, contraste fort, rien de collé aux bords.
- Un changement visuel toutes les 2 à 4 s ; entrées nettes (glissement + léger rebond), jamais de fondu gratuit.
