# Quiz (compte à rebours)

## Script
« script » = intro (« 5 questions. Combien tu en trouves ? »), puis pour chaque question : la question, les trois choix (« A… B… C… »), « trois, deux, un », la bonne réponse et UNE phrase d'explication. Fin : « Alors, ton score ? Dis-le en commentaire. »
Faits vrais et vérifiables uniquement.

## Image
- En haut : « Question 2/5 » et une barre de progression.
- La question en 60 px au tiers haut ; dessous, trois boutons A, B, C pleine largeur.
- Compte à rebours : cercle qui se vide autour du chiffre 3-2-1.
- Réponse : le bon bouton passe au vert avec une coche, les deux autres s'assombrissent ; l'explication s'écrit sous les boutons.
- Fin : écran « Ton score ? » avec 5 cases à cocher.

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Tout est dessiné en HTML/CSS/SVG dans `scene.html`, piloté par `window.rendre(t)` uniquement.
- Aucun logo, nom ni interface d'une vraie marque (pas de logo Reddit, X, WhatsApp, iMessage…) : cartes génériques, avatars en initiales, pseudos inventés.
- Grandes marges (6 % mini), une seule police sans empattement grasse, contraste fort, rien de collé aux bords.
- Un changement visuel toutes les 2 à 4 s ; entrées nettes (glissement + léger rebond), jamais de fondu gratuit.
