# Post commenté (façon X)

## Script
1. 0-3 s : la voix lit la publication (1 à 2 phrases, inventée ou paraphrasée, jamais attribuée à une vraie personne).
2. « Est-ce que c'est vrai ? » puis 3 arguments courts, chiffrés si possible.
3. Le verdict en une phrase et une question au spectateur.

## Image
- La carte de publication occupe la moitié haute : avatar en initiales, pseudo inventé (@...), texte 50 px, compteurs (j'aime, partages) qui montent.
- Pendant les arguments, la carte rétrécit en haut et chaque argument entre en dessous en grande étiquette (numéro + 3 à 5 mots).
- Verdict : tampon « VRAI », « FAUX » ou « ÇA DÉPEND » qui s'écrase sur la carte.
- Le quart bas reste libre pour les sous-titres.

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Tout est dessiné en HTML/CSS/SVG dans `scene.html`, piloté par `window.rendre(t)` uniquement.
- Aucun logo, nom ni interface d'une vraie marque (pas de logo Reddit, X, WhatsApp, iMessage…) : cartes génériques, avatars en initiales, pseudos inventés.
- Grandes marges (6 % mini), une seule police sans empattement grasse, contraste fort, rien de collé aux bords.
- Un changement visuel toutes les 2 à 4 s ; entrées nettes (glissement + léger rebond), jamais de fondu gratuit.
