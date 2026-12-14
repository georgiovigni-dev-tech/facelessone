# Histoire façon Reddit

## Script
1. Le titre du post, lu tel quel (question ou aveu : « Suis-je en tort d'avoir… ? »).
2. L'histoire à la 1re personne, phrases courtes, un rebondissement toutes les 15 s.
3. La fin : la décision ou la révélation, puis « Et toi, t'en penses quoi ? ».
Histoire inventée, jamais présentée comme vraie, aucune personne réelle.

## Image
- 0 à 4 s : une carte de post générique (fond blanc arrondi, avatar en initiales, pseudo inventé « u/… » sans logo, titre en gras 52 px, flèches de votes et compteurs) au centre ; elle se replie ensuite.
- Fond de toute la vidéo : animation hypnotique dessinée en code (balles qui roulent sur un parcours, formes géométriques qui tombent et s'empilent, couleurs vives), en mouvement continu, jamais de vraie séquence de jeu vidéo.
- Les sous-titres (ajoutés automatiquement) sont le texte principal : laisser le centre et le quart bas dégagés de tout autre texte.

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Tout est dessiné en HTML/CSS/SVG dans `scene.html`, piloté par `window.rendre(t)` uniquement.
- Aucun logo, nom ni interface d'une vraie marque (pas de logo Reddit, X, WhatsApp, iMessage…) : cartes génériques, avatars en initiales, pseudos inventés.
- Grandes marges (6 % mini), une seule police sans empattement grasse, contraste fort, rien de collé aux bords.
- Un changement visuel toutes les 2 à 4 s ; entrées nettes (glissement + léger rebond), jamais de fondu gratuit.
